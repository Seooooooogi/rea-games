# CODEC.md — Kairo `.bytes` container: what is proven, what is open

Status as of this pass (dungeon-village, Steam 1859360, Unity/IL2CPP).

## Proven

- Reader/writer pair is **self-consistent**: a Python port of `Compressor._writeNodeToBitBuffer`/`_writeByte` (LSB-first packing, leaf = `[1]+8bit`, internal = `[0]+left+[0→right]`) round-trips synthetic text through the matching reader at polarity **(bitMsb=0, leafMarker=1, valueLsb=1)** — 279/280 bytes prefix-identical (tail off-by-one at the bit budget).
- Bit layout facts from p-code: `_getBitBuffer` skips a 4-byte header (`bitPoint_ += 0x20`); `_writeBit`/`_writeByte` pack **LSB-first**; tree serialisation is pre-order with right-child present-marker.
- File structure: every `.bytes` starts with an 8-byte header `65 B6 ..` (`language`/`filelist` carry `7A ..`); the 4 bytes at `[4:8]` read as a little-endian bit count are the only header candidate consistent with `_writeByte`'s `StreamUtil::WriteInt(…, 4, 0)`.
- **Key material exists**: boot function `FUN_10258cdc` does `InitializeArray(int[] @ VA 0x110F4FE8)` → per-int LE byte expansion → `Encrypter::SetEncryptionKey`; a second 30-byte array `@ VA 0x110F3B3C` goes to `SetSecurity(arr, 1)`. `Encrypter::Decode` = repeating XOR over `key[i % len]`.
- Jar container: `resources.resource` = FSB5 v1 (`JarInflater::_load`: 3× ReadInt, name/offset/size tables; `GetInputStream` = raw copy of `BE u32 @ off+16` bytes from `off+4`), **no deflate**.

## Open (why tables are still unread)

- With key = first 8 header bytes and start 0, polarity (msb=1, leaf=1, valLsb=1) parses **real multi-leaf trees** (23 leaves on `map`, 41–45 on `language/common/image`) but the trees come out **incomplete** (missing right children → decode yields 0–1 bytes). Flipping the right-present marker to 1 collapses everything to a single leaf. So neither marker polarity yields a complete tree over the whole file.
- Leading suspects, untested:
  1. **Chunked/block streams**: each block carries its own tree (and maybe its own key); a single whole-file tree parse misreads block 2 onwards. The recurring 23/41-leaf "trees" would be block-1 trees.
  2. Key = only the **middle** header bytes (`d[2:8]`, `d[4:8]`) rather than all 8.
  3. Tree stored **after** the symbol stream (writer emits symbols first on some path).
- Scoring caveat: binary tables (`common`, `map`, `monster`) are not printable text; judge by tree completeness (leaves ≥ 10, no None children) and record-stride repetition, not printability. `language.bin` is the printable control case.

## Findings this pass (chunked-marker route)

- The `65 B6` markers are **structural, not noise**: map.bin 49 occurrences vs 0.0 random-expected, common.bin 576 vs 15.6, language.bin 2.
- Using them as block boundaries ([8B header][block bits]) parses **real trees** (leaves 18–42) but the symbol output is single-value runs: common.bin "decodes" to 106 MB with 36,000,000 × `0x48` and 10,000,000 × `0x54` — exact round counts = padding artifacts, ratio 104× is fake.
- Sweeps over start bit 32/64/96/128 × 16 polarities × header-key XOR × pre/post-order: no configuration yields structured content. The markers bound something real, but the tree/symbol alignment inside a block is still wrong.
- Cpp2IL route **blocked on this binary**: `LibCpp2ILInitializationException → OverflowException: address 0x8 < image base 0x10000000` at `PE.MapVirtualAddressToRaw` (metadata loads fine, v29; latest release is 2022.0.7, no newer fix). `monodis` installed as the IL fallback; Il2CppDumper signatures (`dump.cs`, DummyDll) already cover the signature layer.
- Remaining decisive moves: ① runtime capture — diff a decoded `byte[]` buffer from the live process against the stored bytes to read the transform directly (string corpus already pulled: 2,088 lines); ② re-derive the writer bit arithmetic exactly from `_writeNodeToBitBuffer` p-code instead of trusting the round-trip polarity set.

## Route ① results (PushEncryptionKey / Decode call-site map)

- No direct `E8` calls into `Encrypter` Push/Pop — they are reached through delegate thunks (`0x111281Ex` block = jump table of the Encrypter methods). Direct callers found by scanning `.text` for `E8 rel32` into the method VAs (25 sites), then mapped to names with the Il2CppDumper seed table:
  - `RecordStore$$ReadRecord` (0x10727EF0) calls `Decode(src)` + `Decode(src,key)` — **save-file path**.
  - `AssetReader$$GetData` (0x10717B70) calls `Decode(src)` at 0x10717DFD — **table path**, and it is **name-gated**: the name is tested with `String.Equals(…, DAT_110fdfa4)`, `Enumerable.Contains<char>(…, '/')`, `String.EndsWith(…, DAT_111037bc)` and `String.EndsWith(…, DAT_11103688)`; only the suffix-matching assets get decoded (lines 70–96 of `_AssetReader_GetData.txt`). So some stored assets are plaintext and some are encrypted — `filelist.bin` being plaintext fits the gate excluding it.
  - Other `Decode(src,key)` sites sit in the 0x108Cxxxx region (jar/resource loaders) and 0x10242B4C/0x10242F26 (Encode/Decode pair in the receipt/lineup area).
- `GetData` passes **no key** (`Decode(iVar6, 0)`) → the table key is the global `key_` = the boot key from `InitializeArray(int[] @ VA 0x110F4FE8)` LE expansion.
- Boot-key variants re-swept (raw blob, every 4-byte stride `blob[k::4]`, windows `blob[0:64]/[4:68]/[8:72]`) × start {0,8} × 16 polarities on language/map/test: still degenerate (best = 1–2 byte runs). The key is not the missing piece either.
- Net: algorithm proven self-consistent, key candidates exhausted offline, chunk markers structural but unaligned. The remaining offline lever = read the two suffix strings (`DAT_111037bc`, `DAT_11103688`) from metadata to know which assets are encrypted; the runtime lever = dump the post-Decode buffer at 0x10717DFD by hooking the live process.

## Routes ①/② reopen (this pass)

- ② name-gate literals: `stringliteral.json` (11,005 entries, each with its literal-blob VA) contains `'filelist'` (bare), `'save.bin'`, `'list.bin'`, `'news.bin'`, `'.png.bytes'`, `'xls.bytes'`, `'KairoLibrary.resource.langpack.bytes'`, `'collation.cjkKOlv2.bin'` — so the gate's operands are real in the literal set and the `Equals(…)` early-return fits `filelist` being plaintext. Token decode stalled: the `.data` words (`0xA00005D7`, `0xA00045D7`, `0xC00111D9`, `0x6001264F`) are not plain literal indices (high tags 0xA0/0xC0/0x60 with low halves beyond the 11,005 range), and the metadata literal table at `(0x14C080, 2016)` is not a walkable `[u32 len][utf16]` chain nor an offset table. Exact suffix strings stay unresolved offline; the functional consequence is unchanged: most `.bytes` assets pass through Decode+Expand, `filelist` does not.
- ① runtime key check: searched the live process (pid 633642, all rw regions ≤400 MB) for `language.bin ^ bootkey` heads (0/2048) and for the plaintext head → **0 hits**. So the boot key is not verifiable in memory and/or the decoded buffer was released after parsing. A true hook needs a debugger that can break on guest code inside FEX (host gdb sees host addresses only) — recorded as a limitation of the runtime route.
- Status: codec frozen again with three documented live ends left: FEX-aware breakpoint at 0x10717DFD, metadata token→literal mapping, or an Android Mono build's `Assembly-CSharp.dll`.

## Closing pass of this run

- ② token probe: `stringliteral.json` sorted by address gives literal[1495]='<STYLE=', literal[4313]='スタート', literal[9807]='HashSet capacity is too big.' — the low halves of the `.data` gate words are **not** literal indices in address order. Token→literal mapping stays unresolved; ② closed again.
- Android/Java route: blocked by bot walls — apkcombo and d.apkpure.com serve Cloudflare challenges to both curl and the headless browser ("Just a moment..."), uptodown's first DOWNLOAD button is an ad tile, happymod serves its own installer apk. No APK obtained; the Mono/Java source route stays open only behind a human-picked mirror.
- ① FEX breakpoint: host gdb on jetson4 sees ARM host code; guest x86 addresses live in FEX JIT translations, so a break at 0x10717DFD needs FEX's guest→host address map. Recorded as a toolchain limitation, not abandoned silently.
- Save files: `saves/<steamid>/0000` = 280 B = **35 × 8-byte records**, magic `BA 56` every 8 bytes, no `65 B6` and no `FD AA 4B` tags → the save container is a different framing (RecordStore Encode/Decode path), not the table codec. Payloads look partly structured (`01 00 10 01`) and partly key-scrambled (`5D 2D 88 6B`); a full save decode is left as its own small task (35 fixed-size records = a table, not a stream).
- Save pass 2 (this run): the live game saves **straight to a slot** — bottom-left button, no slot picker, confirmation box 메시지 / "게임 세이브 완료" / 확인. Two families exist on disk: the 280 B record table (steamid …7930) and **24 KB town saves** (steamid …8409388: 0000=295 B, 0001=24,164 B, 0003=24,438 B). The 24 KB family has **no magic at all** (`65 B6`/`BA 56`/`FD AA 4B` = 0 hits); its head repeats `[2C D2 BE][type][4-byte payload]` for a while, then the content shifts (byte-wise diff between the two 24 KB saves diverges at offset 4 and the payload-delta histogram is dominated by ±419,430,400-class values = misalignment, not fields). Periodic-XOR key recovery from a known state delta (week 2→3, money 4000→5480, pop 50→70 between the 00:34 and 01:15 saves) found no consistent residue set at any period 1–64. Verdict: the 24 KB save is a serialized blob whose writer lives in RecordStore (source-level knowledge needed) — same prerequisite as the table codec (runtime hook or a Mono/Java build).

## Route ② closing pass (this run)

- Live metadata located in guest memory: sanity `0xFAB11BAF` at guest VA **0x43B0000**, header byte-identical to the file copy (v29, same 16 u32s) → guest memory is identity-mapped and readable at known VAs (the region covering 0x10717DFD is `rw-p`).
- But the code mapping is **not executable at guest VA** (rw-p) and FEX's exec regions (0x73981000…) are JIT translations with no exposed guest→host map → a host-gdb breakpoint at 0x10717DFD stays impossible; the runtime-hook route needs FEX's translation map.
- Live-key search: the two boot blobs (`keyblob_286210876`, `keyblob_286216168`, 48-byte heads) appear **0 times** in all readable guest regions → the active `key_` is not either boot blob.
- Steam-id derived keys swept (utf8/utf16/md5/sha1/sha256/md5hex of both steam ids) × start {0,8,32} × 16 polarities on language/map: **0 candidates** (no ≥8-leaf, ≥40-byte parses).
- 24 KB save re-checked as fixed 8-byte records: 3,020 records, 2,505/3,020 type-aligned between the 00:34 and 01:15 saves, 855 differing, and **no record with payload delta 1480** (the money change) → payloads are encrypted per record, not plaintext.
- Mirrors still blocked: uptodown `/android/versions` returns the same JS shell (no `dn.` links), apkpure/apkcombo Cloudflare, happymod installer-only.
- Verdict: the encryption key is **runtime-derived (likely per-session random)** — absent from the binary, from the boot blobs, from memory, and from every id-derived candidate. Offline decode of tables and saves is therefore closed; only a runtime hook (FEX translation map) or a build with a static key (Mono/Java) can yield it.

## Live-end attempt ⑨ (save sampling)
- Run: `ENGINE=fex` + `HODLL=libwow64fex.dll` — 32-bit wine under FEX (WINEPREFIX ~/.wine-dv); no FEX config dir, no exposed guest→host map.
- Method: whole-rw-region page-hash snapshot around a live save (snap → save click → snap → diff): 273 changed pages / 226 MB captured; on-disk save = 280 B (35×8 record family, magic `BA 56`).
- Result: the save plaintext↔ciphertext pair was **not resident** in the changed pages — `save280` bytes absent from the diff; `BA 56` appears 189× in memory but only as short 8-spaced runs (no 35-record window); marker-aligned windows (money/houses/popularity/income u32, all offsets ±280, xor/sub) yielded no repeating key. The save buffer is transient (freed before the second snapshot) or lives outside the scanned regions.
- Guest-code int3 patch at 0x10717DFD untested: code pages are host-mapped r-xp but FEX JIT may already have translated the block (no self-modifying-code invalidation observed), so a patch would not necessarily take effect.
- Status: live end stays open; the static map (call sites, name gate, writer/reader p-code) remains the deliverable.

## Cross-build confirmation ⑫ (Android IL2CPP dump)
- Source: `dl.apkvision.org/dungeon-village/dungeon-village-v2.5.3-apkvision.apk` (129 MB listing, 30.7 MB download; headless click-through past the WP download gate). IL2CPP build: `lib/armeabi-v7a/libil2cpp.so` + `global-metadata.dat`, no Assembly-CSharp.dll.
- Dump: Il2CppDumper with `DOTNET_ROLL_FORWARD=Major` (host has dotnet 8 only); interactive ReadKey crash at the very end, after outputs were written — outputs valid.
- Same class family on both builds: `kairo.unity.util.Compressor` (weights_/nodeTbl_/bits_/nullbits_/bitPoint_/bitBuffer_ + Compress/Expand/_writeNodeToBitBuffer/_readNodeFromBitBuffer/_getLowestNode/_setBitBuffer/_getBitBuffer/_writeBit/_writeByte/_readBit/_readByte) and `kairo.unity.util.Encrypter` (key_/storedKey_/keyStack_ + Set/Push/Pop/Backup/RestoreKey + Encode/Decode overloads) → the Windows Huffman/Encrypter analysis transfers verbatim.
- New constants from `kairo.unity.io.RecordStore`: RSTORE_MAX 5, RINFO_SIZE 25, RSINFO_SIZE 8, CRC_SIZE 8, ADDR_EXIST_FLAG -4, ADDR_NUM_RECORDS -8 → the 24 KB town save is a record store with 8-byte record-info slots (matches the 35×8 record family observed on disk); the 280 B save is the header/short form.
- Container gate strings (stringliteral.json): regex `'(.bytes|$)'`, `.bytes`, `.png.bytes`, `KairoLibrary.resource.langpack.bytes`, `__SecurityData`, `__foldout-header` → the `.bytes` container carries a `__SecurityData` block (crcTable + encrypt flag, cf. `AssetReader.SetSecurity(long[] crcTable, bool encrypt)`) and a `__foldout-header`; the Windows name-gate suffixes are the same family. The 4-byte container header (`65 B6` / `7A`) now reads as the security/foldout preamble rather than a key blob.
- Still native-only: method bodies (dump.cs = signatures); a body-level read would need REA on the ARM libil2cpp.so.

## ARM cross-build body read ⑮ (libil2cpp.so via REA/Ghidra)
- Opened `dvandroid/lib/armeabi-v7a/libil2cpp.so` (arm, sha256 92a9b57d…); C# names are not symbols here and the Windows seeds.tsv seeds land outside initialized memory (0/43262 applied), so probes are address-based from the Il2CppDumper RVAs.
- `Expand` (0xE37E34 → FUN_00e37afc): writes `*(int*)(stream + 0x1c) = 4` — **bitPoint starts at 4**, confirming the 4-byte header skip independently of the Windows build; tree build loop runs `while (marker at +0x1c == 4)`; expansion consumes node fields at **+0xC/+0x10/+0x14/+0x18** = left/right/weight/value, matching `Compressor.Node` offsets (parent 0x8) from the dump → field layout double-confirmed.
- Sentinel: a trailing `marker == 3` is rewritten to 1 before exit (stream terminator handling).
- `Decode(src, key)` (0xE3C724 → FUN_00e3c690): derives an **8-element key array** through a delegate call (vtable slot 0x17c) and bounds-throws below length 8 → **key length 8**; a conditional branch (`storedKey[0x5c] != 0`) runs the byte-pair swap loop (FUN_00e3c5dc) on that key array → **endianness flip applied to the key**, not to the payload. The payload cipher loop lives behind the delegate (KairoLibrary side), still unopened.
- Net effect: stream-level codec facts (header skip, node layout, marker loop) are now cross-build confirmed; the key is 8 bytes with a conditional reversal; the remaining unknowns are the delegate cipher body and the container `__SecurityData` payload.

## Save record framing — #6 (supersedes the stride/tag hypotheses)

For PC saves only. The earlier ⑱/⑲/㉒/㉓/㉖, type catalog and manual-slot slice counts below are history, not a disk schema. This also corrects the R50 field map: **1064 is the low word of a long**, 956 is a byte length, and points are now located. Offsets below are decimal from decoded file start; indices are zero-based. Evidence: host Ghidra x86 GameAssembly.dll, image base 0x10000000, IL2CPP script.json and dump.cs. No game process or original save was modified.

### One file, one RecordStore envelope

RecordStore.WriteRecord 0x10728a10 wraps one byte array; 0x10728b80 derives the filename, allocates payload length + 8, copies CRC64.GetValue as BE64 to 0, payload to 8, then transforms the complete buffer. ReadRecord 0x10727ef0 reverses the transform, reads the long, copies length − 8 from offset 8 and compares the recomputed value before returning the payload. Empty slots are not framed records. GetRecordInfoSize 0x10727510 returns 33 but these files do not start with a 25+8 directory. No recorded type, ID or total-length word before the payload, no per-child checksum or footer. XGameSaveManager overrides are not the field serializer.

XOR all bytes, including the last partial block, with repeating `2c d2 be 33 01 00 10 01`. Decoded [0,8) = zero-extended BE64 of the R50 reflected **even-bit** CRC over [8,EOF): start and finish XOR ffffffff, XOR byte into low bits, eight right shifts per byte with edb88320 XOR when the pre-shift low bit is **zero**. Not zlib CRC32. Checksums and exact recursive consumption passed on 20 nonempty files (14 distinct decoded contents): dv7 root/before, r40disk/saved and copies of r47/r49 run/saves/*388/000? on jetson4. This tests framing, not every inner game object.

### Property is the serializer

Property.ToByteArray 0x108550d0 → Write 0x10855430; Load 0x10853ca0 → Read 0x108544d0. A BE32 group count (5), then **interleaved** `(BE32 kind, BE32 element count, elements)` in writer order 0 through 4, even for empty groups. The 8-byte descriptor is per group, not per value. No padding or integer deltas. No VersionCodeMark or Translate dictionary needed on this path.

|kind|elements|
|---|---|
|0|BE32 byte length then nested Property, starting again at group count, no inner CRC|
|1|signed BE32 integers|
|2|signed BE64 longs|
|3|BE32 byte length then string bytes; Korean samples decode directly as UTF-8 after file XOR|
|4|BE32 byte length then opaque binary, repeated per element|

Variable lengths count bytes, excluding the length word. The writer has a −1 null-buffer path, distinct from zero bytes. The edited-name 08 is inside the length, not a universal delimiter. R40 `00 13` is only the low half of `00 00 00 13` at 206 in meta and 1092 in town. R40 saved 0000 counts `(0,17,4,12,4)`; the 12 strings end at 305, then kind 4 and four length words reach 329.

Town counts `(1,16,3,1,25)`. At 20 the length 956 covers [24,980), a child with counts `(0,228,0,0,0)`; child ints occupy [44,956). Outer int, long and string descriptors at 980, 1052, 1084. Let N = BE32 at 1092. Skip N bytes from 1096 to find kind 4/count 25; start at 1104+N, advance by `4+length` for each non-null blob. All 25 end exactly at EOF. No 8-byte alignment requirement.

AppData.SaveGame 0x102602d0 stores the UserData byte array in binary index 21 (IL2CPP array +0x64, data starts +0x10). U = first byte after its length. UserData.Serialize 0x102e4290 and Deserialize 0x102cbe60 agree on this BE32 prefix (dump.cs UserData fields 0x10–0x38): points, popularity, popularity stock, popularity maximum, selected quest reference (−1 if absent), monster rank, medals, current stars, dungeon last appearance, joined-quest count then IDs. The reader stages the quest reference at +0xa8. Later object internals are not claimed. The maximum at U+12 often equals popularity; the order, not a coincidental numeric match, distinguishes it. R40 saved 0002 has 50 current vs 0 maximum.

### Cross-check against the HUD

|file / decoded SHA-256 prefix / HUD|date ints at 992,996,1000|money BE64 at 1060|U (length) / points|popularity U+4|stars U+28|
|---|---|---|---|---|---|
|dv7/0001 / 491b16dea5e4c7a4 / r37start.png|0,5,0 → 1/6/1|6110|14716 (1970) / 26|14720:70|14744:0 (disk only in this frame)|
|r49/run 0003 / 0c94ac74abf4cd5e / R47 base.png comparison|0,11,1 → 1/12/2 **not** 1/12/3|14460|16482 (1982) / 37|16486:120|16510:0|
|r47/run 0001 / 5776807ebfd15050 / R47 townR.png|1,4,2 → 2/5/3|10690|16229 (1992) / 24|16233:302|16257:1|

GetGameStartWeekNum 0x102dc530 computes `(int[1]*12+int[2])*4+int[3]`. Add one per component for HUD. dv7 and R47 townR match independently. The older 0003 matches R47 base money, points, popularity and stars but **not week**; not evidence of a simultaneous save. R47 0001 high money bytes `00 00 00 00`, low `00 00 29 c2`; older 0003 low `00 00 38 7c`. Unaligned whole-file scans for each of 6110/14460/10690 gave one BE16 at 1066, one BE32 at 1064 and no LE16/32. Group 2 proves the actual width. 120 has 11 BE32 hits and 302 has two (16233,16241); 0/1 have many. Field order and blob boundaries resolve those ambiguities.

Port delta: `serializeSave`/`parseSave` exchange logical v2 rows (0x33/36/22/30/32/2B, LE16 money, target rank rather than earned stars). The snapshot does not supply the nested 228 ints, all 25 object streams or the paired meta store. Replacing v2 with a fabricated partial town would lose data and break legacy storage. No port change, disk importer or claim of a writable round trip.

## 8-byte-period sweep ⑱ (save records + containers) — superseded for saves
- Pulled `language.bin` (1,308,020 B) and two live 24 KB saves (`save24k_0001` 23,856 B, `save24k_0003` 24,128 B) from jetson4 for a fresh sweep.
- **The raw save is record-structured with no decryption needed for the framing**: 8-byte records, magic `2C D2 BE` at slots 0–2 with 93% mode share; payload slots 3–7 carry high mode shares (82–94%) = a mostly-empty town, i.e. sparse plain bytes under a positional key.
- Per-slot mode analysis (zero-plain assumption) yields candidate key bytes `[00 00 00 33 01 00 10 01]`, but the resulting payload still holds large bytes (`…76 ba 45`), so the true key is not purely positional-zero — it likely varies per record type or per field.
- 8-periodic XOR with boot-blob slices lifts the save score 0.25 → 0.49 (best key slice `b24 = 79 15 01 c0 79 82 00 60`, start 4/12) and the decoded stream shows a 55× recurring 8-byte block — alignment is right, key values wrong.
- `language.bin` scores 0.388 with no XOR at all (top lift only 0.429) — the table container is already largely plain/UTF-16-shaped, consistent with a pass-through name-gated reader.

## Per-type keys ⑲ (record-type store)
- Type histogram of `save24k_0001` re-confirms the mixed store: type 51 ×2458, 50 ×138, 40 ×63, 204/62 ×32, 49 ×31, 82 distinct types.
- Per-type zero-plain recovery gives constant payload keys per type (e.g. type 51 → `[01 00 10 01]`, mode shares 0.95/0.89/0.94/0.88): the sparse majority decodes to all-zero payload = empty-town records, while data-bearing records keep non-zero payloads (record 1 → `19 76 aa 44`, tile/coordinate-shaped).
- Cross-check on the 280 B save (35 records, magic `BA 56 00`): same per-type scheme with different containers — type 0 ×13 carries the `[01 00 10 01]`-shaped key over data like `5d 2d 88 6b`; **type 4 ×5 decodes to plaintext ASCII `34 30 20 31` = "40 1"** with no XOR at all → the store mixes plaintext text types with XORed numeric types.
- Net model: save = per-type record store; each type carries its own constant payload key (or none); container magic is per-store (`BA 56` vs `2C D2 BE`).

## Save parser prototype ㉒ (tools/saveparse.py)
- Framing `8-byte records = [magic 3][type 1][payload 4]` parses all three stores: `save24k_0001` 2,982 records / 82 types, `save24k_0003` 3,016 / 96, `save280` 35 / 15.
- Per-type constant keys recovered by the zero-plain mode rule (threshold 0.5): the dominant type family (51/50/40/49/62 → keys `01 00 10 01`, `01 01 10 00`) plus specials (204 → `fe ff 10 01`, 129 → `8d e3 91 83`).
- **Re-encode identity OK on all three files** — the framing+key model is lossless at the byte level.
- Semantic scan: the 24 KB payloads carry no HUD numbers (no 6,060/80/26 in u16/u32 LE); hits are small-int coincidences (week=1 ×130, 20 ×18). The type-51 population (×2,458 ≈ grid cells) reads as map/tile data, so the town split is: **24 KB = map grid, 280 B = meta store** (type 4 ×5 plain ASCII `34 30 20 31` = "40 1"; type 0 ×13 carries data like `5c 2d 98 6a`).
- Conclusion: the save codec is solved at the record level; what remains is field semantics (which type carries money/date/name), not encryption.

## Meta-store field semantics ㉓ (save dir 0000)
- The slot dir holds a fourth file: `0000` = 295 B (same mtime as the live `0003`), same `2C D2 BE` record magic.
- It carries a **variable-length record** the 8-byte stores never show: magic variant `2C D2 BF` with an extended payload (`a0 fe ff ef fe d3 2d 41 cc …`) — a string-shaped record with unknown encoding.
- Plain scans across all four stores (0000/0001/0003/280): no UTF-16LE/BE, cp949 or euc-kr village/hero names, no money u16 (6,060/4,260/5,760/4,440), no popularity/points u16, no (y,m,w) triples, no ASCII runs ≥4 in 0000.
- Net: the HUD meta (name/date/money) is not plaintext in any save file; the `2C D2 BF` record is the only string-shaped candidate and its encoding is unresolved. Field semantics stay open; the record-level codec (㉒) remains the solved layer.

## Meta-store framing ㉖/ (save0000 variable-length records)
- `save0000` (295 B) is not 8-byte framed: record starts sit at 0,8,…,48,**64**,72,88,…,144,**208**,264,280,288 → variable-length records with three magic variants: `2C D2 BE` (standard), `2C D2 BA` (short ASCII-numeric payloads, e.g. `36 36 20 01` = "66 ", `31 30 20 01` = "10 "), `2C D2 BF` (ff-pattern padding `a0 fe ff ef fe`).
- One 64-byte high-entropy blob sits at offset 144 — the compressed/encoded meta payload; the trailing 7 bytes are a truncated record.
- Decoding matrix on the payloads (cp949/euc-kr/utf-16 LE+BE/sjis/latin1, single-byte XOR) yields nothing name-like → the village/hero strings are inside the 64 B blob, i.e. behind the Compressor, not behind a simple key.

## Meta source ㉗ (per-steam-id 0000)
- `saves/` holds two steam-id dirs; `76561197960287930/0000` = 280 B `BA 56` — the same meta shape as the pulled `save280.bin`, with 0001–0003 empty. So **`saves/<steamid>/0000` is the per-account meta store** and the 24 KB files are the town data; no registry/cloud copies exist on the host (no steam userdata for 1859360, no wine AppData).
- The live account's 0000 has grown to 295 B with the variable-length records above, confirming 0000 accumulates meta over saves.

## Encrypter delegate chain ㉜ (ARM)
- `find_xrefs_to_name(FUN_00e3c690)` → single site `0x19E8D0C`, `not_in_procedure`: a **pointer table** — LE words `00E3C690, 00E3C7AC, 00E3C9A0, 00E3C9CC, 00E3C9DC, 00E3CA00, 00E3C5DC, 00E3CA7C` = the Encrypter method cluster (delegate/vtable block).
- `FUN_00e3c7ac` = encode-side wrapper: fills an array through delegate slot **0x17c**, then a conditional flag (`…+0x3f`) picks a second vtable call slot **0x1d4** on a singleton object from `FUN_011a9a14`.
- `FUN_011a9a14` = singleton getter; its constructor `FUN_0119f550` runs base ctor with type token **0xFDE9** and stores a 1-byte mode flag at object +0x1C — the same flag family as the conditional branch above.
- The cipher loop itself is vtable slot 0x1d4 of that class: one metadata hop further (class layout of the 0xFDE9 token), not resolved in this session. Bodies saved: `cipher_arm.txt`, `cipherobj_arm.txt`.

## 64 B blob alternative encodings ㉝
- MSB-first Huffman, bit-reversed bytes, nibble-swapped bytes and xor-FF all fail or degenerate; RLE max run = 1 (no run-length structure); delta decode printable 0.237 (high entropy).
- Combined with ㉙ (single-leaf degenerate trees): the 64 B meta blob is opaque binary — encrypted/compressed, behind the 0x1d4 cipher, not a plain alternative codec.

## Type catalog ㉔ (tools/type-catalog.{json,md})
- Magic-start scan census: `save24k_0001` 2,358 records / 51 types, `save24k_0003` 2,352 / 56, `save280` 26 / 9, `save0000` 24 / 9.
- Per type: count, recovered constant key hex, per-slot mode shares, sample payload — the table the port's `serializeSave` type set (0x33/0x36/0x22/0x30/0x32/0x2B) is drawn from.

## 0xFDE9 class layout ㉕ (partial)
- `FUN_011a3dd4` = generic base ctor: byte +0x11 = 1, generic object ctor `FUN_01148c24(obj, 0)`, then for token ≥ 0 a virtual dispatch at slot **0xe4**; the negative-token path builds two sub-objects (+0x14/+0x18) via `FUN_01191ce0`/`FUN_0118f52c`.
- The cipher's vtable slot 0x1d4 entry lives behind the runtime vtable pointer that `FUN_01148c24` installs from metadata — one metadata hop further than this session's address probes. Chain mapped end-to-end (pointer table → wrapper 0x17c/0x1d4 → singleton → ctor 0xFDE9 → base ctor 0xe4); the final function pointer stays open. Body saved: `basector_arm.txt`.

## Mirror vs original census ㉙ (tools/store-compare.md)
- Mirror types vs original counts: `0x33` dominates the town stores (×2083 / ×2076) and is the first record of `save0000` (×13) — same type and same position as the mirror's first record; `0x30` ×4/5/2, `0x32` ×32/32/1, `0x2B` ×1/1, `0x36` ×3/3/1 all exist in the originals.
- `0x22` (popularity) appears **only** in the meta store (`save0000` ×2), never in the 24 KB town stores — corroborating the meta/town split the port mirror encodes.
- Structural gap recorded: originals carry ~2,35x records (map-grid population); the mirror carries the 9-record meta slice.

## vtable 0x1d4 realization ㉘ (android dump + slot arithmetic)
- Ran Il2CppDumper on the Android pair (`libil2cpp.so` + `global-metadata.dat`, rollForward=Major in the runtimeconfig; the run prints Done! then crashes on the trailing Console.Read — harmless): fresh `dump.cs`/`script.json`/`stringliteral.json` under `/home/rokey/rea-target/il2cppdumper/`.
- Android `Encrypter` (TypeDefIndex 1522) is **all static** (Set/Push/Pop/Backup/Restore/Encode/Decode ×3 overloads + .ctor/.cctor) → no virtuals of its own; the vtable slots 0xe4/0x17c/0x1d4 (= 57/95/117) belong to delegate/cipher classes outside Encrypter.
- Slot↔offset arithmetic (`offset / 4 == metadata Slot`) checks out on mscorlib classes (System.Type slots 57/95/117 = get_IsClass / GetMethods(flags) / MakeArrayType(rank)), so the three offsets are virtual slots under a zero vtable base.
- The cipher singleton's class pointer resolves into the 0x2000xxxx runtime metadata heap (`0x19AF9AC` → `200034E5/EF/F1/F5`), not static .data — static resolution stops there; naming the cipher class needs a runtime metadata read. Next experiment.

## Runtime metadata heap + kairo namespace ㉛
- `kairo.unity.util` in the Android dump = `Base64 (1507) / ArrayUtil (1513) / BitUtil (1514) / ClockTime (1516) / Compressor (1518) / EncodeUtil (1521) / Encrypter (1522)` — no Cipher/Crypt class in the namespace.
- The byte-pair swap loop analyzed earlier = **`EncodeUtil.ConvertEndian`** (TypeDefIndex 1521, with `ByteAryToUShort(data, endian)` beside it), i.e. an endianness helper, not the cipher.
- The cipher singleton's constructor is absent from the dump (0x119F550 between `AddByte` entries) → its class is a runtime/internal type (stream-decorator family); slot 117 most plausibly a stream read/write virtual. Named family fixed; the final function pointer stays runtime-only.

## Save pipeline class map ㉠ (android script.json)
- `kairo.unity.io` = **XGameSaveManager** (Initialize/Write/Read/Exists/GetSize/Delete/GetFiles/OnSuspend/OnResume + .ctor/.cctor), **RecordStore** (AddRecord/WriteRecord/ReadRecord/RemoveAll/ReadAllRecords/WriteAllRecords/Backup/Restore/ExistBackup), **AssetReader** (GetData/SetSecurity/_open/_getData + per-closure c__DisplayClass ctors).
- `kairo.unity.util` adds **StreamUtil** with the translate delegates as metadata lambdas: `<ReadTranslate>b__79_0` and `<WriteTranslate>b__80_0`, plus VersionObject/FinalDeserialize helpers — these are the delegate targets behind the 0x17c vtable slot; the 0x1d4 slot sits on the StreamUtil-family stream object the singleton getter returns.
- `kairo.unity.secure` = the X-serializer types (XString/XByte/XProperty …), not a cipher; the cipher itself stays behind Encrypter + the Translate delegates.

## Meta-store movement ledger ㉞
- Two 295 B `0000` snapshots (save0000.bin old pull vs x0.bin current): identical magic offsets (24 records at 0/8/16/…/288) → same record structure; only **12 payload bytes move, across 6 records** (offsets 4–7, 51, 55, 75, 215–216, 251–253) between sessions — the meta store updates a handful of session fields in place; 18 records are fixed.
- Exit/idle write test: SIGTERM→relaunch cycle leaves `0000` byte-identical (x0==x1); 90 s idle hold identical (t0==t1) → neither exit nor week tick writes; the rewrites observed across the campaign land on the boot/load boundary.

## Translate lambda bodies ㉧ (ARM, dump RVA → enclosing procedures)
- `<ReadTranslate>b__79_0` (dump RVA 0xE7247C) resolves inside `FUN_00e72308` and `<WriteTranslate>b__80_0` (0xE728F8) inside `FUN_00e727A8`: both walk three byte arrays (`FUN_00e4b558`/`FUN_00e4b0f4` bounds-checked iterators) and, per byte, call `(**(code **)(*param_1 + 0xf4))(param_1, (char)(array + 0x10 + i), *(param_1 + 0xf8))`.
- vtable offset 0xf4 = slot 61 on the target object, with the object's +0xf8 field passed as a third argument — the **per-byte cipher dispatch** sits at slot 61 of the stream/delegate class the Translate lambda is bound to. The delegate chain is now: Encode/Decode wrapper → slot 0x17c (key derive) → slot 0x1d4 (object transform) → per-byte slot 0xf4 via the Translate lambdas.

## Live-memory vtable hunt ㉨ (negative, n=2)
- Windows guest VAs: GameAssembly.dll image base = 0x75FA0000 (maps), code r-xp at +0x1000; Translate lambda VAs = 0x7680E660 / 0x7680E980 (script.json RVAs + base).
- Full rw-region scan of the live process for those words: 2 hits, both in a static function table (adjacent lambda pointers), identical before and after an in-town save — the bound delegate/stream object is NOT resident on the heap at idle or right after the save write, so the live route misses the window.
- script.json carries no Slot field; the per-byte offset 0xf4 therefore still rests on the base-0 vtable assumption (same caveat as ㉘). Next step is static: order the virtuals of the StreamUtil/VersionObject chain in dump.cs and recompute which virtual sits at 0xf4 before trusting "slot 61".

## Static slot-0xf4 carrier hunt ㉩ + mid-write scan ㉫ (both negative)
- il2cpp.h (Windows): `StreamUtil_VersionObject` vtable = 5 entries (Equals/Finalize/GetHashCode/ToString/Dispose), single field `stream_`; delegate VTables run ≈13–20 slots. Neither can carry offset 0xf4 (slot 61) → the per-byte dispatch object is NOT a named C# class here.
- ARM .so scan for the 15 Encrypter method RVAs: 15 hits forming ONE contiguous 4-byte-span method-pointer table at 0x19D8108–0x19D813C (metadata order ctor→…→Decode(sbyte)), preceded in the same table region by Compressor/EncodeUtil entries — a per-class method table / fixup block, not an object vtable; index 61 from any plausible table start lands outside the Encrypter span. So the 0xf4 carrier stays a native/internal vtable (KairoLibrary side): static naming closes negative.
- ㉫ mid-write live scan: the delegate/stream object appears only during the Write call (millisecond window) — idle and post-save scans both found only the static table (n=3 negatives); without a FEX guest-code breakpoint the window is uncatchable. Chain stands: Translate lambdas → per-byte vtable 0xf4 dispatch on a native stream object.

Live-memory retry (2026-12-15, n=4, corrected): the Windows x86 `GameAssembly.dll` (sha256 `9cf4bb10…`, pulled to `~/rea-target/`) confirms the translate lambdas live at **0xE7247C / 0xE728F8** (`StreamUtil.<>c$$<ReadTranslate>b__79_0` / `<WriteTranslate>b__80_0`), NOT at 0x86E660/0x86E980 — the earlier ㉨ "delegate hits" matched a coincidental code-address table in the wine heap, not the delegates. Re-scanning with the correct targets over 0x76000000–0x78000000 yields **zero** hits: IL2CPP delegates store a MethodInfo* pointer, not the code address, so a code-address scan can never find them. The [heap] klass scan that produced "slot61" candidates resolves to ASCII bytes (name fields), i.e. false positives of an unconstrained +0xF4 offset. Verdict: the per-byte dispatch offset 0xF4 on the stream object stands (decompiled lambdas), but the object instance and the slot-61 function identity stay open; the offline vtable route needs a class-address anchor (klass of the stream/cipher type) before another live scan is worth spending.

## Next single experiment

~~Block mode~~ — **run and dead**: per-block `[4B bitcount][tree][symbols]` with byte-aligned restart fails at the FIRST block header for every combination (raw/xor8 key × LE/BE bitcount × skip 0/8 × (0,1,0)/(1,1,0) polarities → `badhdr`, 0 blocks). Remaining suspects: tree stored after the symbol stream; the 23/41-leaf "trees" are block-1 of a stream whose block table lives somewhere else (jar directory flags?); or the whole `.bytes` is wrapped by the Encrypter with a per-file key derived at load time (not present in the file). Decisive move left: **runtime capture** — let the running game decode one table (lineup/language) and dump the decoded buffer from process memory, then diff against the stored bytes to read the transformation directly.

## Read (Ghidra, 2026-12-16)

`StreamUtil$$Read` (provider 0x108639e0) is the full-read primitive: `count == -1` returns 0 as a sentinel; otherwise a loop calls the stream's vtable **0x114** slot as `read(stream, buffer, 0, remaining, vtable 0x118 arg)` and accumulates until the requested count is met, returning the buffer. A negative result with bytes still missing builds a five-part diagnostic string (including `Int32__ToString` of the requested count and of the bytes read so far) and throws `java_io_EOFException` — so short reads fail loudly with a logged count pair rather than silently truncating. Pseudocode: `codec-read.c`.

Consequence: the codec's byte intake is a strict full-read contract over vtable 0x114/0x118 (read + sink arg), complementing ReadVersion's 0x11c/0x120 post-read pair; the port's save reader can mirror the sentinel and the loud-EOF behavior directly.

## WriteTranslate (Ghidra, 2026-12-16)

`StreamUtil$$WriteTranslate` (provider 0x10868430) is the write-side mirror of ReadTranslate: same `length < 0x80` guard, same `Regex__IsMatch` + three `StartsWith` exclusions and the same four `String__Replace` token pairs, but the dictionary outcome inverts — a token already in `Dictionary<char, object>` returns early, and an unknown token is **interned**: its length goes through `Int32__ToString` + `String__Concat` into `Log__Info` (a logged miss), then `set_Item(token, token)` registers it in both dictionary halves; the tail enumerates the dictionary into a `StringBuilder` (separator prefix when non-empty, then per-entry `Concat(key, delim, value)`) and hands the delimited token list to the writer after a Steamworks `TestIfPlatformSupported` probe. Pseudocode: `codec-writetranslate.c`.

Consequence: the translate layer is a **token internment table serialized as delimited pairs** — write registers and serializes tokens, read resolves them (into Color32 palette entries). Save payloads carrying token placeholders therefore round-trip through this table rather than a cipher.

## ReadTranslate (Ghidra, 2026-12-16)

`StreamUtil$$ReadTranslate` (provider 0x10862f70) decompiles to a **color-token substitution**, not a byte cipher: a one-shot class-init thunk block, then UI-thread/Steamworks plumbing (`IApplication__RunOnUiThread`, a `ISteamMatchmakingPingResponse_ServerFailedToRespond` struct ctor) around the transform; the transform itself is guarded by `param_1 != 0 && length < 0x80`, runs `Regex__IsMatch` plus three `String__StartsWith` exclusions, chains four `String__Replace` pairs (token A→B→C→D→E), looks the result up in a `Dictionary<char, object>` (`ContainsKey`), and on a hit resolves `Dictionary<object, Color32>__get_Item` and reverses two of the replaces before returning. Pseudocode: `codec-readtranslate.c`.

Consequence: the "translate" layer of the save codec maps **palette/color tokens through dictionaries into Color32 values** (with a sub-128-length guard and prefix exclusions), so recorded save strings carrying token placeholders decode through this chain — the port's plain-string save fields stay port-derived until a tokenized payload is observed.

## ReadVersion (Ghidra, 2026-12-16; corrected against dump.cs)

`StreamUtil$$ReadVersion` (0x108637b0) checks `VersionCodeMark.Length + 4 <= Available()` (+0xe4), calls `Mark(3)` (+0xf4), and compares three input bytes against the static byte array. On a match it reads four bytes and accepts `ByteAryToInt(bytes, 1, 0)` only for `-1 < v < 0x3e9`. Mismatch or invalid code goes through `Reset()` (+0x11c) and defaults to zero. See `codec-readversion.c`. This is a marker check and one bounded integer, not evidence of a 1001-entry list.

## WriteVersion (Ghidra, 2026-12-16)

`StreamUtil$$WriteVersion(OutputStream, int)` (0x10868c90 = PE ImageBase 0x10000000 + RVA 0x868c90) emits **a marker and one code**. It writes nonempty `VersionCodeMark` (static +0x10) through +0xfc, calls `WriteInt(stream, code, 0)` without a range check, then returns a `VersionObject` with null `stream_` (+8). At 0x10866a80, `WriteInt` calls `IntToByteAry(code, true)` and dispatches each byte through +0xf4. No pre-write seek. Pseudocode and REA evidence ID: `codec-writeversion.c`.

The x86 `dump.cs` slots resolve the earlier slot-61 ambiguity: +0xe4/+0xf4/+0xfc/+0x11c correspond to slots 5/7/8/12 (8-byte method/metadata pairs). Slot 7 is `InputStream.Mark(int)` but `OutputStream.Write(int)`; output slot 8 is `Write(byte[])`. `InputStream$$PushVersion` (0x108482e0) pushes onto the stack at +0x18 and sets Version at +0x1c on **read** only. Neither `XGameSaveManager$$Write` overload establishes disk I/O: 0x1072df60 initializes metadata only; 0x101c9750 is a shared return stub despite its Steamworks label.

## Manual slot capture (jetson4, 2026-12-16 01:44:20 UTC)

Page 1 manual card → 이어하기 → dismiss dialogue/rank prompts → 세이브 → 게임 세이브 완료 (6,110 G). An earlier input during dialogue changed no files. Across the successful click only `0000` and `0001` changed SHA-256 and mtime; `0002`–`0004` stayed fixed. Both SCP copies matched the post-click hashes. First 16 bytes, grouped by the prototype's stride:

```
0000  2c d2 be 33 3f 96 78 da | 2c d2 be 36 01 00 10 01
0001  2c d2 be 33 33 6f 72 f2 | 2c d2 be 36 01 00 10 01
```

`tools/saveparse.py::parse` partitions from zero as `[3 bytes][type][4 bytes]`, not a validated record directory. Meta `0000` (309 → 309 B, SHA-256 `a3646f13…`) has 38 complete slices ending at 0x130 exclusive, then `2c d2 be 33 01` through EOF (0x135 exclusive). Town `0001` (24,503 → 24,216 B, `24f16327…`) has 3,027 slices, last `[0x5e90,0x5e98)`, 89 distinct fourth bytes. `2c d2 be` starts 19/38 and 2,344/3,027 complete slices respectively, not all of them. Neither file contains `ba 56` or ASCII `RSTORE`. Re-encoding matches the town file but drops the meta tail; reversibility does not prove decryption, field meanings, or where Expand runs.

Consequence: `logic.mjs::parseSave` returned `__bad` for both raw Buffers. Its input is a logical record array or `{v,recs}`, not the disk container. No captured constant contradicts that model; keep the port and its v2 gate unchanged.

## Body audit #4 — captured disk bytes vs logical rows

Run `python3 tools/savebody.py ~/rea-target NEW_DIR` from this game directory (normal Python, assertions on). Local dumps: `/home/rokey/rea-target/dv-body4-verified/` with source-relative paths. Scope: dv7 before/after, R40 before/saved/loaded, five R45 data sets; nonempty 0000/1/2 only. Repeated copies are not independent evidence.

XOR byte i with `2c d2 be 33 01 00 10 01` at i mod 8, including header and partial tail. This is the modal block, NOT literal bytes 0–7. Full checksum passes 27/27 (18 distinct contents); flipping the last decoded bit fails every time. By 0000/1/2: fixed 10/10/7 passes; modal aligned block per 256 bytes 7/0/0, per 1024 bytes 10/10/6, per 32768 bytes (whole file here) 10/10/7. A partial region shorter than 8 uses the fixed key. No regional key needed.

Checksum: decoded [0,8) big-endian zero-extended 32-bit value over decoded [8,EOF), no trailer exclusion. Init and final XOR ffffffff; XOR each input byte into the low byte, then eight times shift right one and XOR edb88320 **if the prior LSB was zero**. Not standard CRC-32. The only intersecting sweep hit (dv7 0000/1 + R40 saved 0000/2) was BE at +4. Tested reflected A001/8408/EDB88320/82F63B78 and the even-bit variant, zero/all-one seeds and final XORs, raw and decoded, starts 0/8/16/25/33, trims 0/8, both byte orders in first 33 and last 8. Examples: dv7 3e9668db/326f62f3; R40 683605f3/40bf623e. Local PE disassembly with dump/script.json RVAs + 0x10000000: RecordStore.ReadRecord call at 0x1072813f → CRC64.GetValue 0x108383a0 after offset-8 copy, compares both halves. MakeCrcTable 0x10838450 skips XOR on odd entries (0x108384bd); XOR 0x1db710640 before shift equals the above after shift. Class name does not imply a conventional CRC64.

Field map (decimal byte offsets, BE32 unless noted):

- 8,12 = 5,0. Meta: 140 = 12; from 144 walk twelve length-prefixed byte strings then 24 bytes remain. Fourth length at 206, text at 210 (0xD2); next two strings are decimal amounts. dv7 first amount 6060→6110 agrees with 0001; R40/R45 second 5000 agrees with 0002.
- Town: 16,20,24 = 1,956,5; 956,964,972,980 = 2,3,4,1 in dv7 after and R40 saved 0002. Money at 1064, name length at 1092, bytes at 1096 (0x448). For all six edited names both stores contain the exact UTF-8 plus 08 inside the declared length; dv7 default 모험 마을 has no 08. Not a universal terminator. The remainder, meaning of 956 and a 25-byte directory are not established.
- R40 saved and R45 × three files: decoded fourth bytes at stride eight start `00 05 00 11 00 03 12 2c 00` (meta) or `00 05 01 05 00 e4 00 00 00` (town). Against old v2 date 33, money 36, popularity 22, points/events 30, rank 32 and four name 2B positions: each 0/18, total 0/162. After extension 0/182. No complete type sequence at any phase (stride 1 or 8); parseSave rejects 18/18 decoded buffers. These are positional hypothesis tests, not counts of real records. No points mapping established.
- CAPTURED contradiction: four 4-byte chunks lost names beyond 16 bytes; direct serializeSave→parseSave on edited names passed only 2/6. Append overflow 2B chunks, retaining v2 prefix and legacy parser: 6/6. This does not implement disk import/export or change the separate setName UI cap.
