# Dungeon Village — RE notes (2026-12-14)

## Target
- Kairosoft Dungeon Village (Steam build, 2021-3-30 dll dates), Unity **2021.3.11f1**, IL2CPP **x86 32-bit**.
- app.info: `Kairosoft` / 冒険ダンジョン村 (Japanese title) · boot.config: wait-for-native-debugger=0, hdr-display-enabled=0, gc-max-time-slice=3
- Original runs on jetson4 (`ssh jetson4`): `~/kairosoft63/DungeonVillage/` (same build), served today by `dv-web.service` (Hangover wine + FEX + DXVK, Xvfb :97, noVNC :6081).
- Host copies: `~/rea-target/dungeon-village/` (GameAssembly.dll 19MB sha256 9cf4bb10d55afe6898bf9b82d9016d328cce623a7e4743623eb3df720b55ab1a, KairoGames.exe, KairoGames_Data/, saves/).

## il2cpp dump (Il2CppDumper v6.7.46 net6, dotnet-sdk-8 @ host)
- `~/rea-target/dump/`: dump.cs (10MB, **4580 classes / 239 namespaces / 41762 methods, every method has // RVA + VA**), il2cpp.h (15MB), script.json (29MB, Ghidra name/type map), stringliteral.json (11005 strings, incl. Korean demo/Lite UI text), DummyDll/.
- Tool: `~/rea-target/il2cppdumper/` (config.json, ghidra.py scripts).

## Game-logic namespaces (dump.cs)
- `game`: Camera, Character2, DelayEvent, GameUtil, ItemObj, MAA, MAAGroup, Map, Mapchip, MissibleObj, Quest, RouteSearch
- `data`: AccessoryData, ArmourData, AsEventData, BaseData, CharacterData, EventData, ItemData, JobData, MagicPotRecipe, MapchipData, MonsterData, PopularBonus
- `form`: BootForm, FormManager, GameForm, MyFormBase, PrintForm, RankForm, SpForm, SubForm, TitleForm
- `cfg`, `kairo.common.cfg`; `system.form` (billing/login/lang); java.lang/java.io/java.util shims (JRandom! → seeded RNG candidate) → ported-from-Java codebase.
- `kairo.unity.*`: framework (ui 98, util 77 incl. **Compressor, CRC64, Base64, ClockTime**, form 60, io 12 incl. **RecordStore, ScratchPad, Storage, PlayerPrefs, AssetReader**, type, graphics, secure, surface/touch).
- Sample constants: ItemData(price_, stockMax_, recoverValue_, PRESENTTYPE_* 0..9, FLAG_INIT/QUEST); MonsterData(hp_, charge_, deffence_, exp_, townPoint_, dungeonHp_, dropMoney_, SIZE_S/M/L/LL, MONSTER_CHARGE_LENGTH/INTARGET/SPACE/DAMAGE, MONSTER_IMGW/IMGH); Quest(STATE_NORMAL, LOOT_MONEY/ITEM/WEAPON/ARMOUR/ACCESSORY, Serialize/Deserialize/Update, static camera_pos, QUEST_UID).

## Assets (host ~/rea-target/dungeon-village/assets/)
- textures: 69/73 Texture2D → PNG (4 pending: pathid 14/39/55/64, IsADirectoryError quirk).
- audio: **26/26 WAV** via UnityPy `m.samples` (source compressed in `resources.resource`, m_Resource StreamedResource; e.g. se_09: comp=1, 44.1kHz stereo 0.27s → 48KB wav).
- fonts: 4 → .font. sprites: 69 → meta/sprites.json (rects; names like "128").
- text/: `language_pack_template_en.txt` (102KB) + `_ja` (130KB) = **full UI/item name tables** ("id,category,code,name" — accessory/armour/weapon rows); `filelist.txt`, `snd.txt` (sound/*.ogg list), `language_pack_format.txt`, `BillingMode.txt`.
- 18 `.bin` TextAssets = **Kairo custom compression** (not zlib; recurring `\xfd\xaaK` header across common/system/lineup/title/xls/human/monster/weapon/map): sizes common 1.02MB, system 704KB, lineup 510KB, title 312KB, xls 251KB, human 122KB, monster 80KB, weapon 41KB, map 2.4KB, load 15KB. Decode candidate: `kairo.unity.util.Compressor` (RE in Ghidra).
- ggm.assets: only MonoScript/PreloadData/Material/Shader — no data tables there.

## Saves
- `saves/<steamid>/0000..0003` — RecordStore-style: records `ba 56` + len + payload (0000=280B, rest 0B for both steamids). Classes: kairo.unity.io.RecordStore/ScratchPad/Storage; Quest.Serialize/Deserialize mirror the format.

## REA status (host)
- MCP `rea` = npx rea-agents@6.4.0 mcp (172 tools); GameAssembly.dll **opened** (pe/x86).
- Ghidra: REA(rea-agents 6.4.0) accepts **12.1.x only** (verified 12.1.4); 12.2 rejected -> installing ghidra_12.1.x (analyzeHeadless OK, Java 21 OK); config env fixed via `hermes config set mcp_servers.rea.env.GHIDRA_INSTALL_DIR`.
- REA-Prompts: 26 skill packs installed → `~/.hermes/skills` (setup.sh hermes). Repos on both hosts: `~/work/{rea-games,rea,REA-Prompts}` (jetson4), `~/rea-games`, `~/REA-Prompts` (host).

## rea-games plan
- Repo @ host `~/rea-games` (node 22.23.4; jetson4 node=18 → CLI runs on host). Scaffold: `games/dungeon-village/` (GAME.md, game.json, record.mjs, ports/web, cases/).
- Loop: record original (fake clock/seeded RNG) → GAME.md → port (pure logic, injected rng) → `rea-games verify` frame-by-frame.
- State is private (compiled Unity) → record "from what it draws": scripted runs on jetson4 (xdotool inputs + `import` frame captures + tesseract/compare for screen logic), tape from RNG draws (find the generator — JRandom shim is the lead).
- Licence: Kairosoft proprietary → clean-room behavior spec; art/name licensing to confirm with user before publishing; rebuild name avoids the trademark.

## Next
1. REA/Ghidra pass on GameAssembly.dll (+ import script.json for named functions); RE `Compressor`, `RecordStore`, `JRandom`, `game.Map/Quest/RouteSearch`.
2. Decode the .bytes tables (monster/map/weapon/human/system…) → constants for GAME.md.
3. Scripted playthrough recording on jetson4 (title → new game → first quest) with frame captures.
4. Web port skeleton rendering extracted sprites; then logic ports + verify.

## Live state (2026-12-14 night)
- Game LIVE on jetson4 Xvfb :97: window **"던전마을 스토리"** (Korean Steam title), id 0xc00001, 1280x720, `KairoGames.exe -screen-fullscreen 1`. dv-web.service active.
- Current screen: in-game **facility purchase menu in KOREAN** (tabs 설비/일반/음식; rows 찐빵 가게 400G, 빵 가게 600G; HUD: date 1년 4일 1주, money 4,000 G, house lvl 10, 인기 gauge 50; buttons 정보/뒤로). Isometric pixel-art town behind.
- UI language = Korean in this build → the 1.2MB compressed TextAsset **`language`** (filelist: language.bytes) is the working hypothesis for the ko string table.
- Capture pipeline PROVEN: `~/work/dv-rebuild/tools/capture.sh` (xdotool search + `import -window`) → PNG on jetson4; scp to host for vision.
- `.bytes` format: 8-byte file header (`65 B6 .. 7A ..`) + records tagged `FD AA 4B`; map.bin = uniform 44-byte records (map chips). Entropy ~7.99 = packed bits.
- `kairo.unity.util.Compressor` = **Huffman** (Node parent/left/right/weight/value, bitBuffer, weights_/nodeTbl_ statics). Methods: Compress RVA 0x839330, Expand RVA 0x83A200, _writeNodeToBitBuffer 0x83B170, _readNodeFromBitBuffer 0x83AB40, _getLowestNode 0x83A750, _setBitBuffer 0x83ACE0, _getBitBuffer 0x83A630. Decode route: Ghidra pseudocode of Compressor$$Expand (seeded names) → port to Python/JS.
- Ghidra runs (host): CLI attempt2 = seeded import (`-preScript ReaGhidraApplySeeds.java`, /tmp/rea-ghidra-84jJVK, 43,262 function seeds + 25,475 folded) and MCP server'''s unseeded analysis (/tmp/rea-ghidra-X5J8k4) in parallel; both -Xmx2G, analyzeHeadless 12.1.4.
- Seeds file: `~/rea-target/dump/seeds.tsv` (7.6MB, `0x<imagebase+rva>	function	Namespace.Type$$Method`, ImageBase 0x10000000 confirmed PE32).
- MCP config now: GHIDRA_INSTALL_DIR=ghidra_12.1.4_PUBLIC, REA_GHIDRA_STARTUP_TIMEOUT_MS=2400000, REA_GHIDRA_SEED_FILE=seeds.tsv, per-server timeout 1800s.

## Asset pipeline findings (2026-12-14 night)
- resources.assets Texture2D (69 PNG) = **promo/title/icon composites** (castle key art, LITE/DEMO/for au/得 badges, app icons) + a few sky/grass frames + 2 character sprites. NOT gameplay atlases.
- Gameplay art hypothesis: **`image.bin`** (232KB Kairo-compressed) via `kairo.unity.io.AssetReader` → `Compressor.Expand`. Other .bytes: language 1.31MB, common 1.02MB, system 704KB, lineup 510KB, event 330KB, xls 251KB, human 122KB, monster 80KB, weapon 41KB, map 2.4KB, load 15KB, title 312KB.
- PreloadData (sharedassets0) = 2 PPtrs (fileID 1 pathID 10001; fileID 2 pathID 1397) — preload manifest, not art.
- `RecordStore`: RSTORE_MAX=5, RINFO_SIZE=25, RSINFO_SIZE=8, CRC_SIZE=8, ADDR_EXIST_FLAG=-4, ADDR_NUM_RECORDS=-8, **encryptionKey_** → saves are encrypted + CRC'''d (magic `ba 56` records observed). `Storage`: MEDIA_MEMORY/DATAFOLDER/HEAP/RESOURCE/RECORDSTORE, ACCESS_*/SHARE_* flags. `ScratchPad`: OpenDataInputStream(spid,pos,length).
- Decode route: Ghidra pseudocode `kairo.unity.util.Compressor$$Expand` (VA 0x1083A200, seeded name) → port Expand to Python/JS → decode image/common/system/language/etc. + save records.
- Web skeleton live: `~/rea-games/games/dungeon-village/ports/web/index.html` (sprite viewer + original-reference tab + game canvas stub), 69 textures + manifest + sprites.json + original-live.png under ports/web/assets/.

## 2026-12-14 codec + asset census (rea session)
- Container: KairoGames_Data/resources.resource (1,368,384 B) magic "FSB5". JarInflater._load dir = [int][int][count N][names: (len+bytes)×N][offsets u32×N][sizes u32×N][flags bulk N][blob]; names not ascii in-file (encrypted/hashed); _search maps name→entry.
- JarInflater.GetInputStream: NO inflate — raw copy data[off+4 : off+4+BE_u32@off+16]; optional Language.ConvertLanguagePack; ByteArrayInputStream out. LineupManager.LoadLineupList calls Compressor.Expand on that copy → Expand input = clean entry payload.
- Encrypter (kairo.unity.util): Decode(src[,key]) = repeating-key XOR src[i] ^= key[i % key.len]; default key = byte[1]=[0]; key stack Push/Pop; SetEncryptionKey callers incl. 0x10258cdc (SetSecurity caller), Receipt (billing), 0x108c0a28/0x108c6233.
- Compressor: Huffman. writeNode: leaf = [1]+8-bit LE value; internal = [0]+left then (right? [0]+right). readBit = LSB-first, mask on PRE-increment bitPoint (plain order). Expand: header = ToInt32(ConvertEndian(data,4,0)); bitPoint += 32; read tree; symbol loop descends 1 bit/level until bitPoint >= header+32.
- UNRESOLVED: stored payloads parse as none of the above: bitcount header absent at every offset (LE/BE sweep); deflate/gzip absent (all wbits, starts 0..16); XOR keys from app.info / "Kairosoft\n" / steam appid / header u16s all fail; polarity matrix (bit order × leaf marker × value order × start) degenerate (single-leaf roots) on .bin and on jar payloads. Next leads: boot-time SetEncryptionKey source (trace 0x10258cdc), or runtime dump of decoded tables from the live process.
- Asset census (resources.assets): Texture2D 73 (69 dumped PNG: purchase icons w/ yen price tags ~45, framed badges LIVE/for-AU ~15-20, character+mascot ~6-8, sky/grass bg tiles ~6-10; sizes 1024² promo w/ DEMO banner down to 16²), Sprite 69 (rect 0,0,128,128), AudioClip 26 (wav dumped), TextAsset 25 (the .bytes set), Shader 1049, Font 4. Town/map sprites NOT in Unity assets → likely inside image.bytes (codec-gated).
- Verified this pass: app.info = "Kairosoft\n" + 24 B JP title (34 B); boot.config = wait-for-native-debugger=0 / hdr-display-enabled=0 / gc-max-time-slice=3; steam_appid.txt = 1859360; steam_settings/* = ini/json only.

- R51 (15/30 weeks, prior run report; ~/rea-target/r50/): 입주모집 100 G alone left 주거 unchanged; 선물 → 만족도 35 → 입주비 1,000 G gave 0→1. Each clear +1 quest; 구덩이 EXP 15 / 인기 +20, 보스 EXP 50 / 인기 +50. ★2 target: 인기 498/800, 시설 10/10 ✓, 주거 1/4, 퀘스트 9/12. Cross-check: homeR.png and forest3.png show Y2 Nov W2, 498 and 수상한 숲 departure, not completion.
