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
- Initial archive only (not live stores): `saves/<steamid>/0000..0003` — RecordStore-style: records `ba 56` + len + payload (0000=280B, rest 0B for both steamids). Classes: kairo.unity.io.RecordStore/ScratchPad/Storage; Quest.Serialize/Deserialize mirror the format.

## REA status (host)
- MCP `rea` = npx rea-agents@6.4.0 mcp (172 tools); GameAssembly.dll **opened** (pe/x86).
- Ghidra: REA(rea-agents 6.4.0) accepts **12.1.x only** (verified 12.1.4); 12.2 rejected -> installing ghidra_12.1.x (analyzeHeadless OK, Java 21 OK); config env fixed via `hermes config set mcp_servers.rea.env.GHIDRA_INSTALL_DIR`.
- REA-Prompts: 26 skill packs installed → `~/.hermes/skills` (setup.sh hermes). Repos on both hosts: `~/work/{rea-games,rea,REA-Prompts}` (jetson4), `~/rea-games`, `~/REA-Prompts` (host).

## rea-games plan
- Repo @ host `~/rea-games` (node 22.23.4; jetson4 node=18 → CLI runs on host). Scaffold: `games/dungeon-village/` (GAME.md, game.json, record.mjs, ports/web, cases/).
- Loop: record original (fake clock/seeded RNG) → GAME.md → port (pure logic, injected rng) → `rea-games verify` frame-by-frame.
- State is private (compiled Unity) → record "from what it draws": scripted runs on jetson4 (xdotool inputs + `import` frame captures + tesseract/compare for screen logic), tape from RNG draws (find the generator — JRandom shim is the lead).
- Licence: Kairosoft proprietary → clean-room behavior spec; art/name licensing to confirm with user before publishing; rebuild name avoids the trademark.

## Next (2026-12-16, KST)
1. 무기점 가격 확인(R30); 재고 수량·다른 상점은 미확인.
   - R30 (jetson4 :97, 1280×720, dv300–dv3018): 음식 → 뒤로(1140,680) → 마을, (640,400)×3, (500,450)/(500,420)/(499,634)에서 패널 없음. (620,560)→(620,160) 20px씩 드래그해 시야 이동 → 파란 지붕(585,282) → 촌장님 딸 대화 2장 → 시설 정보 무기점 종류 2 → 상품을 본다(640,621) → 상품 1/2 철검 680G·단검 400G(dv3012/15). 단검 행 → 시설 정보 → 상품 재진입 → 우측 화살표(920,190) → 상품 2/2 공격·마법(dv3016), 철검 행 → 시설 정보 → 뒤로 → 마을. 두 행 모두 7,290G 유지, 재고 수량 표시 없음. 포트 구매·재고는 모의.
2. 우측 집 아이콘 = 마을 포인트. 10→22의 적립 원인은 미확인.
   - R31 (jetson4 :97, 1280×720, /home/rokey/rea-target/*.png): 진행 중 마을에서 던전 안내를 닫고 길 튜토리얼 종료 후 측정. 관리(137,310)는 상태창이 아니라 마을 랭크업/이벤트 개최(k15). 이벤트 개최(414,389) 안내(ka4)가 화면 오른쪽 위의 마을 포인트를 사용한다고 명시하고, 청소 활동 가격 20 옆과 HUD에 같은 아이콘(ka6, 개최 안 함). 정보 → 모험가 목록은 방문 3명(kb2), 첫 농민 Lv.2 HP 24와 우측 35가 동시 표시(k16). 건물 수·인구·HP가 아니며 입주모집은 부지 건설만 관찰, 실제 입주는 미시험. 기존 10→22를 건설이나 매주 고정 지급으로 해석하지 않음.

     | 프레임 | 조작 | 1년 월/주 | G | ΔG | 포인트 | ΔP |
     |---|---|---|---:|---:|---:|---:|
     | k10 | 마을 기준 | 7/3 | 8940 | — | 35 | — |
     | k11 | 길 1칸(kw 완료) | 7/3 | 8930 | -10 | 35 | 0 |
     | k12 | 길 1칸 추가 | 7/3 | 8920 | -10 | 35 | 0 |
     | k13 | 배치 종료 | 7/3 | 8920 | 0 | 35 | 0 |
     | k14 | 입주모집 1개(ka2 완료) | 7/3 | 8820 | -100 | 35 | 0 |
     | k15 | 관리 | 7/3 | 8820 | 0 | 35 | 0 |
     | k16 | 모험가 정보 | 7/3 | 8820 | 0 | 35 | 0 |
     | kb7 | 마을 복귀 후 | 7/3 | 8870 | +50 | 35 | 0 |
     | kb8 | 무건설 주차 경과 | 7/4 | 9170 | +300 | 35 | 0 |
3. 슬롯 컨텍스트 — 1/2의 선택된 수동 저장 카드 1회로 재현. 반복 클릭은 필요 없음.
   - R32 (jetson4 :97, 1280×720, /home/rokey/rea-target/l*.png): 기존 마을 대화(l10) → 타이틀 재기동(정지 화면 1회 재시도) → 시작(660,570) → 2/2(l12) → ◀(390,188) → 1/2(l13). AUTO 7,250G 아래 수동 6,060G의 아이콘(450,470)을 사용해 팝업 항목과 겹치지 않게 했다. 초기 l15/l17은 뒤로 입력과 표시 지연이 섞여 재측정. u1→v0의 AUTO 직행은 과거 관측이며 이번에는 마을 진입 금지로 AUTO 미클릭. z20–22로 수동 카드 동작을 추론하지 않음.

     | 시험 | 입력 차이 | 관측 결과 | 근거 |
     |---|---|---|---|
     | a | 수동 1회 | 이어하기/처음부터/삭제하기 | l13→l14, l16a→b |
     | b | 타이틀 복귀·시작 후 수동 2회, --delay 125 (명령 256ms) | 같은 메뉴 유지 | l14c→d, l15r0→r1–3 |
     | c | 수동 → 뒤로 → ▶ → 2/2 빈 슬롯 | 메뉴 → 닫힘 → 처음부터 설정, 시작 안 함 | l16a–d→l16 |
     | d | 수동 → sleep 2 → 같은 위치 | 2회 후 4초·11초에는 메뉴 없음, 중간 상태 미측정 | l17r0–2 |
     | f | 수동 click 1 click 1 (명령 207ms) | 같은 메뉴 유지 | l18, l18b |

     두 카드가 다른 페이지라 c는 직접 연속 입력이 아니다. 시간은 입력 명령 기준이며 게임이 인식한 클릭 수·임계값은 미확인.
4. 마을 복귀 확인 — 산길 위쪽 파란 경계에서 지도 안을 오른쪽 위로 반복 드래그. 별도 장소 전환이 아니라 연속 시야 이동으로 보인다.
   - R33 (jetson4 :97, 1280×720, /home/rokey/rea-target/m20–m30o.png): 처음부터 설정에서 재기동 → 시작 → 2/2 AUTO → 마을. 대화·배치 없는 일반 지도에서 좌클릭을 누른 채 주축 20px씩 --sync, 단계 간 55ms, 시작·끝 200ms 유지 후 해제. ↙=(920,155)→(340,555), ↗=반대. w20과 비슷한 산등성이·파란 경계 및 j0 유형의 산길을 기준으로 비교했다. 파란 영역이 실제 바다인지, 튜토리얼이나 배치 중에도 같은지는 미확인. logic.mjs에는 지도 카메라·위치 상태가 없고 questScreen은 별도 UI라 포트 변경 없음.

     | 프레임 | 입력 | 직전 대비 지형·시야 변화 |
     |---|---|---|
     | m20→21→21b | y400, x300→900, 이어 910→310 | 건물 오른쪽 이동·좌하단 파란 경계 노출 → 원래 구도 근처 |
     | m22→23 | (640,400) 휠 4·5 각 10회 | 입주모집 주변 확대 → 축소, 마을 유지 |
     | m24/24b/25/25b/26/26b/27/28 | ← → ↑ ↓ PgUp PgDn Space Enter 각각 | 지형 이동 없음. m24b부터 유지비 알림이 있어 키 무효로 일반화하지 않음 |
     | m29 | (1270,400) 3초 | 지형 이동 없음 |
     | m30/a/b | ↙ 3회 | 교차로 → 산등성이·파란 경계 → 파란 배경만 |
     | m30c/d/e | ↗ 3회 | 산길·빨간 몬스터 → 울타리 입구 → 파란 지붕·해바라기 복귀 |
     | m30f/g/h/i | ↙ 2회, ↗ 2회 | 퀘스트 대화 표시·닫힘 동안 지형 고정 → 반대쪽 경계로 이탈 |
     | m30j/k/l/m | ↙ 4회 | 건물 → 울타리·동굴 → 산길 → 파란 경계 |
     | m30n/o | ↗ 2회 | 동굴·전투 → 건물·울타리 복귀. 시작점에 따라 횟수 다름 |
5. income drip — R34: 주차 전환 시 고정 지급설과 불일치. 개별 수입 발생 조건·시설 수 계수 미확정.
   - R34 (2026-12-16, jetson4 :97, AUTO 2/2, 증거 ~/rea-target/dungeon-village/R34/): A 로드 후 → 대화 진행·장부 확인 → 길 1칸 → B. 각 구간 무입력, HUD 5 Hz 차이 검출, 시각은 첫 검출 기준(UTC, drip30/log·drip40/log). 전부 1년 12월, 마을 포인트 94. Δ는 직전 표본 대비.

     | 초 | A n30–36 주 / G / Δ | B n40–46 주 / G / Δ |
     |---:|---|---|
     | 0 | 1 / 15830 / — | 1 / 16120 / — |
     | 60 | 1 / 16130 / +300 | 2 / 16625 / +505 |
     | 120 | 1 / 16130 / 0 | 3 / 17025 / +400 |
     | 180 | 1 / 16130 / 0 | 3 / 18005 / +980 |
     | 300 | 1 / 16130 / 0 | 4 / 18005 / 0 |
     | 450 | 1 / 16130 / 0 | 4 / 18005 / 0 |
     | 600 | 1 / 16130 / 0 | 4 / 18005 / 0 |

     A 시작 00:55:15.014. drgo(00:55:02, 1주 15730)→시작 사이 +100(시점 불명, 표 밖). +9.410초 +300→16130(1주 유지). n31–36은 깡충이 대화창으로 파일 동일. drb4→5(01:09:13 완료 화면) 길 −10→16120, 1주 유지.

     B 시작 01:09:49.505. 초:ΔG→잔액(명시한 전환 외 주차 유지): 5.623:+300→16420, 9.414:1→2주 Δ0, 12.818:+80→16500, 25.811:+125→16625, 78.023:2→3주 Δ0, 97.810:+400→17025, 141.814:+300→17325, 171.625:+80→17405, 173.812:+300→17705, 178.017:+300→18005, 191.418:3→4주 Δ0. n44–46은 연말 훈장 대화창으로 파일 동일.

     정보→수입 정보 1/2(월간), 단위 G. 모험가·상점·기타 및 몬스터 지출 모두 0. drlate3는 B 종료 뒤 훈장수여식 진행 후 잔액 동일 시점.

     | 근거 | 시설 수입 | 몬스터 수입 | 시설 지출 | 수익 |
     |---|---:|---:|---:|---:|
     | drledA 길 전 | 300 | 100 | 0 | 400 |
     | drledB 길 직후 | 300 | 100 | 10 | 390 |
     | drlate3 4주 | 1900 | 385 | 10 | 2275 |

     이 구간 ΔG = Δ시설 수입 + Δ몬스터 수입 − Δ시설 지출. B +1885 = 1600(4×300+400) + 285(2×80+125). 합계와 맞는 분류이지 개별 발생 원인을 직접 본 것은 아님. 관리→마을 랭크업(drrank/B) 월간 수입은 양쪽 3150/5000으로 장부와 다름. m10의 1700−1300=400도 순액만 같음. f20–23 +80과 호환되나 분당 정액·길 효과는 대화 정지와 진행도 차이로 분리 불가. f3→g2 +1400은 구간 합계로만 취급, logic.mjs elapsed의 s.income ?? 1400은 미검증 기본값으로 유지.
6. 한글 표시·결정 확인. 실제 한글 IME 조합과 디스크 저장 후 로드는 미확인.
   - R35 (jetson4 :97, XKB us, 1280×720, /tmp/o*.png → /home/rokey/rea-target/): 시작 → 2/2 빈 슬롯 → 처음부터 → 마을 이름(760,437), Wine 창 windowfocus, 각 행 결정(752,475). 비우기는 필드 끝 클릭 후 BackSpace×12. 이전 `모험 마을???`와 달리 이번 지연 입력은 물음표 두 개. 붙여넣기는 한글 자체를 표시하므로 글꼴 누락이나 문자 제한으로 단정하지 않음. 게임 시작·슬롯 저장 없이 설정창 재진입까지만 검증. 포트 DOM input/Enter/Escape/blur 및 24 UTF-8 바이트 컷 유지(원본 상한 추정 안 함).

     | 입력 | 입력창 | 결정 후 설정/메시지 | 캡처 |
     |---|---|---|---|
     | 선택 상태 `xdotool type 테스트마을` | 모험 마을 | 모험 마을 (변화 없음) | o30→31→32 |
     | 끝 클릭 후 같은 입력 `--delay 150` | 모험 마을?? | 모험 마을?? | o31a→32a |
     | `key Hangul` 단독 | 모험 마을?? | 모험 마을?? (변화 없음) | o33h→34h |
     | 비우고 `Multi_key apostrophe e` | é | é | o33→34 |
     | 비우고 `dead_acute e` | é | é | o33d→34d |
     | 비우고 `type abc123` | abc123 | abc123 (재진입 동일) | o35→36→36r |
     | abc123 선택 후 xclip CLIPBOARD 읽기 확인 → Ctrl+V | 테스트마을 | 테스트마을 | o37→38 |
     | 비우고 같은 붙여넣기 | 테스트마을 | 테스트마을 | o37a→38a |
     | 비우고 기본 속도 `type 테스트마을` | 빈칸 | 이름을(를) 입력하여 주십시오 (거절) | o31b→32b |
     | 경고 확인 후 재붙여넣기, 모험가 이름에서 뒤로 → 마을 이름 재진입 | 테스트마을 (재진입) | 설정 테스트마을 | o38r→38k(모험가)→39f→39m |
7. 코덱 잔여 siblings — WriteVersion/Compressor Expand运行时 캡처(해상 테이블 diff).

## Next queue (post-R42, 2026-12-16)
A. 전투 일반식 — 다회 원정 표본(R43). B. ★1 랭크업 달성 → 별업 귀결(R44). C. 이름 길이 상한 실측(R45). D. 상점 재고 무표시 정합 + assets 동봉 단일파일 번들(R46).

## Next queue (post-R36, 2026-12-16)
Next #1–#7 전소 — 상점 내부 `4c32fa6` / villagePoints `fb0245c` / 슬롯 트리거 `df4c89f` / 복귀 드래그 `f8203a0` / income 표 `f1cd0a5` / IME 경로 `2bf93a7` / WriteVersion+세이브 `84bd9e7` (전부 priv/fork push, 매 라운드 verify 33/33 + regression green). 다음 축 후보:
1. 발전 town 동선 — 퀘스트 맵·상점 재고·이벤트 카운터 소스(주 Roll 반복 캡처 체인).
   - R37 (2026-12-16, jetson4 :97, 1280×720, /home/rokey/rea-target/): 타이틀 재진입 없이 기존 세이브 완료창부터 7회 전환. 1년 6월 1~4주 G/포인트 6110/26(r37start, 같은 주 p30 6510/26) → 6910/26(r37b) → 7260/26 → 7610/6, 7월 1~4주 6320/22 → 6370/22 → 7150/22 → 7520/22(p31~36은 6월 3주부터, r37hud 합본). 기존 시설군·NPC 이동, 신축 미확인. 관리(137,279)→랭크(415,278) 0/2 → 이벤트(415,360) 청소(515,296) 개최(515,563) 26→6, 인기 70→80 → 재진입 1/2(6월 3주, r37rank/ev2~6/rank2); k계열과 달라 증가 시점은 미확정. 6월 2주 모험은 선물만, 7월 2주 던전 안내 뒤 3주 모험(137,198)→퀘스트(411,198)→첫 줄(491,298)은 모집, 뒤로→전환(80,647)은 구덩이 탐험 지도(구덩이 약 640,358, 상자 2, 1400G, 공략 미실행; r37adv/adv2/quest/quest2/map/back). 7월 4주 확대 후 무기점(950,270)→안내 2장→상품(634,592)→▶(916,158)→정보(82,644)→▶(842,224): 7060G/31, 종류 2, 철검 680G·단검 400G, 상품·장비 정보 양쪽 모두 재고 수량 없음(r37facility/goods/stats/info/info2).
2. 전투 공식 — HP 바 전투 재진입(몬스터 클릭이 대화 큐로만 재무장한 상태의 우회).
   - R38 (2026-12-16, jetson4 :97, /home/rokey/rea-target/): 수동 이어하기 6월 1주는 선물만(r38b). 재시작 후 AUTO→7월 4주 모험→퀘스트→첫 줄→뒤로→전환→공략한다(640,571)→모집(635,555) 7,520→6,120 G, 22pt 유지→3명→개시→개시한다(s40–60). 구덩이 클릭은 실행 중 안내→참가자. 전 논밭 HP 26(r38i1); 하단 적과 21% 교전·섬광→23% 적 사라지는 중(dv38series/132,168,172), 5,260 G 유지. 금 강산 HP 0(73~97% 표본, r38unit/hp/hp2), 다른 인물이라 차감 계산 불가. 8월 4주 승리 EXP 10→인기 +20→성과→필드 EXP +10, 인기 80→100, 닫기 전후 5,260 G·같은 주(r38win/bonus/loot/after/after2). 적 HP·타격량·턴 지시·패배 미확인, 단일 원정으로 일반 보상식 불명. GAME.md R38 표, 포트 무변경.
3. 엔딩 조건 — 랭크 업 최대 별 도달 체인.
   - R39 (2026-12-16, jetson4 :97, /home/rokey/rea-target/r39/): AUTO 카드 1년 8월 3주(slot2) → 로드 후 8월 4주(auto) 원정 결과·한 모험 방문(notice) 뒤 r0 기준 15회 전환(w01~15, 매주 관리→마을 랭크업). 전부 파란 별 5칸 동일, ★1은 목표, 획득 별 증가 없음. 주별 인기/포인트/이벤트 횟수: 8월 4주 100/34/1 → 9월 1주 100/34/1→110/14/2, 2~4주 각 110/14/2 → 10월 1~4주 각 110/26/2 → 11월 1~4주 각 110/39/2 → 12월 1주 110/57/2→120/37/3, 2~3주 각 120/37/3. 청소 2회(w01ev·w13ev): 결과 +10(check·winmsg), 직후 2/2 ○·3/2 ○인데 인기 표시는 아직 100·110(check2·winter2), 이후 지도 110·120(flipmap·wintermap). 9월 1주 이벤트만 ×→○, 해당 시야에 신축·신규 NPC·칭호 안내 미확인. 마지막 인기 120/300 ×, 월간 2,420→3,830/5,000G ×, 빵 가게 ×, 신청하다 버튼. 승급·최대 별 효과·엔딩 미관측. GAME.md의 near는 포트 표시 검증만, 로직 변경 없음.
4. IME 실증 — 붙여넣기 경로의 디스크 저장 왕복(savefile 내 이름 바이트).
   - R40 (2026-12-16, jetson4 :97, 격리 복사본 ~/work/dv-rebuild/r40disk/run, 증거 /home/rokey/rea-target/r40disk/): 2/2 빈 슬롯 → 마을 이름 전체 선택 → Ctrl+V 별빛두레마을 → 결정 → 게임 스타트 → 세이브 완료 → 클립보드 교체·프로세스 재실행 → 시작 → 수동 카드 한 번 → 이어하기 → 정보 → 마을 정보. 원본 세이브 SHA-256 불변. 18 B 한 건으로 24 B 상한 판정 불가, 포트 변경 없음.

   | R40 검증 | 판정 | 근거 |
   |---|---|---|
   | 화면 왕복 | 예 | accepted → cards → village 모두 별빛두레마을. 1년 4월 1주 5,000 G, 기본 HUD에는 이름 없음. |
   | 저장 직후 → 로드 후 | 0000 + 0002 | 마커 이후 0000 310→329 B(로드 후 해시 변경), 0002 0→22,578 B(로드 후 동일). 2/2 수동이라 R36의 0001과 다름. |
   | 원시 UTF-8 | 아니오 | saved·loaded 양쪽 0000·0002 전체에서 `eb b3 84 eb b9 9b eb 91 90 eb a0 88 eb a7 88 ec 9d 84` 및 `ba 56` 각 0건. 둘 다 `2c d2 be 33` 시작. |
   | XOR 후 UTF-8 | 예 | 파일 시작 기준 `raw[i] ^ mask[i % 8]`, mask = 최빈 정렬 블록 `2c d2 be 33 01 00 10 01`. 저장·로드 모두 0000@0xD2, 0002@0x448 각 1건(직전 `00 13`), 저장 전 0건. `python3 check.py before saved loaded`. saveparse.py의 타입별 추정과 별개로 이름만 확인, 전체 코덱·CRC 미검증. |
5. income 조건 — R34 표의 발생 조건(주 Roll 외 Δ 출처).
   - R41 (2026-12-16, jetson4 :97, ~/rea-target/dungeon-village/R41/): 격리 복사본에서 같은 1/2 수동 카드(1년 6월 1주 6110G)를 매번 다시 로드. ledA·ledB0 둘 다 6510G, 시설 700·몬스터 50·지출 0. 무입력 시점은 아래와 같고 변화 프레임은 50/·60/에 시작 후 ms로 저장. Δ는 직전 표본 대비, 날짜는 월/주. 두 시작 잔액·주 내 진행도 다름: 시설 효과의 인과 비교 불가.

     | 초 | A 신축 없음 t50–53 | B 꽃 가게 1채 t60–63 |
     |---:|---|---|
     | 0 | 6/2 6990 | 6/2 6110 |
     | 60 | 6/2 7790 (+800) | 6/2 6270 (+160) |
     | 120 | 6/3 9340 (+1550) | 6/3 6970 (+700) |
     | 300 | 7/2 9700 (+360) | 7/2 6480 (−490) |

     주차만 바뀐 첫 관측 초 A 62.299/130.016/199.399/266.886, B 65.735/135.575/206.943/277.354 모두 Δ0. 양쪽 끝 던전 안내. A 6월 4주 10340→9000, 50/0187052 유지비 1340·수입 4580·경비 1340·합계 3240. B pick4→t59 6610→6110, ledB 시설 지출 500, 몬스터 150. t60 시공 중→t61 개점 후.
   - R41 A 안내(t55→d2, d5→d6)와 관리→청소 활동 결과 닫기(t56→57) 각각 7월 2주 9700→9700. 39→19pt, 인기 70→80. ledAend→t58 월간 시설 300·몬스터 100·지출 0 그대로. 과거 대화와 동반된 +300을 닫기 보상으로 일반화 불가.
   - R41 B t64부터 수입 정보로 정지→복귀→HUD 변화 직전/직후→메뉴→장부 재확인(p1–4, s1–3 각 baseline/before/after/menu/ledger). 자동 전투라 수동 종료 버튼이나 적별 단가는 확인 못함. 아래 변화 외 상점 등 나머지 행 불변.

     | 구간 | 잔액 G | 장부 변화 |
     |---|---|---|
     | 7월 3주 p1, p2(t65→66) | 6530→6630→6680 | 몬스터 100→200→250 (+100,+50) |
     | 7월 4주 p3 | 6680→5220 | 시설 경비 960 + 모험가 경비 500 |
     | p4 | 5220→5620 | 시설 수입 600→1000 (+400). 결산 상자는 수입 850/경비 1460 그대로, 월간 수익 −610→−210 |
     | 8월 2주 s1, s2, s3 | 6470→6770→6820→7120 | 시설 +300(menu에서 확인), 몬스터 +50, 여관 입장·휴식중과 시설 +300 동시. 시설 700→1000→1300, 몬스터 150→200. 상점 0, 독립 판매 미확인 |

     혼합 판정. 장부 분류는 맞지만 단일 정액표가 아니므로 포트 수정 없음.
6. 포트측 마감 — 릴리스 문서/서빙, RE_NOTES git 편입, 스킬 갱신.

## Rebuild status (2026-12-16, KST) — rounds 14–29

- Gates unchanged and re-proven each round: verify 33/33 (70 inputs / 103 recorded states), regression all stages green, fixtures 8종/56 checks, repo tests 607 pass / 0 fail. Remotes synced through `b6079a6` when the user is present; unattended turns commit locally and queue the push.
- Port layers closed this block: hero-name modal (R14), 일반 tab table 여관/무기점/방어구점 1,000 + 꽃 가게 500 (R15), live ledger box 수입 1,700G/경비 1,300G/합계 400G (R16), month-roll newsletter `메시지/모두의 모험통신` (R17), combat-on-map re-classification (R18), placement rotate/⊘/회전 (R19), diamond tile (R20), placePending confirm sub-state (R21), association rep `칭호` dialogue queue (R22), rank panel zero-change confirmation (R23), plot/crop indicator + week-roll growth (R24/R25), Level Up world label on unit sprite (R27), food tab 찐빵 400/빵 600 (R28).
- Codec axis now four anchors deep: ReadVersion (version-list scan, vtable 0xf4 seek = slot 61 confirmed), Read (full-read over vtable 0x114/0x118, loud EOFException), ReadTranslate (Color32 token substitution), WriteTranslate (token internment + delimited serialization) — pseudocode files in `games/dungeon-village/codec-*.c`.
- Original-side open list after R29: shop interior prices, counter 10→22 semantics, slot context trigger, village-location return, income drip formula, Hangul IME glyphs, WriteVersion/Expand runtime capture.
- Capture discipline kept: pinned 1280×720 frames, vision-read per capture chain, byte-identical frames recorded as frozen states rather than misses; every phrasing variant (지겠습니까/지었습니까/짓겠습니까) logged as its own sub-state.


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


## Rebuild status (2026-12-15, KST)

- Audit source: games/dungeon-village/RELEASE.md, tag dv-rebuild-1.0 on fork dv-rebuild. 33/33 regression fixtures (70 inputs / 103 snapshots); 0 complete original HUD comparisons certified. Historical observations are not full trace matches.
- Original evidence: qa97/SHA256SUMS and labels.png. AUTO entered town directly. Occupied manual card: 이어하기 loaded 1년 6월 1주 / 6,060 G; 처음부터 prompted for overwrite (declined). Empty-slot setup and village-name input were separate historical observations.
- Idle write observed independently of boot and load: 0000 + 0003 at 09:35:22.690266612 UTC. Trigger unknown; do not infer week-tick causality. Historical manual save rewrote 0000 + 0001.
- Codec: record framing + per-type keys + re-encode identity (solved); payload cipher chain mapped to the per-byte vtable 0xf4 dispatch on a native stream object (Translate lambdas → 0x17c → 0x1d4 → 0xf4); offline key hunt closed (runtime-derived key); live vtable hunt negative n=3 (millisecond window).
- Capture round A findings:
- Capture round A (2026-12-15 14:32 UTC, jetson4 :97): save-slot page 1/2 = AUTO `모험 마을` 1년 8월 4주 7,250 G + manual `모험 마을` 1년 6월 1주 6,060 G + context 이어하기/처음부터/삭제하기 + ver 2.56 (qa97 y0/y1); town HUD `1년 4월 1주 / 5,000 G / 10 / 인기 50` + 세이브/메뉴 (t0); side menu five rows with NEW badge + 사이트/뒤로 (m0); 모험 row → `선물하기` flyout (e0). All four agree with the port layers.
- Idle-write resolved: ~67 min idle produced no save write (0000 frozen at 13:24, boundary write 0003 at 09:35:22) — saves are boundary/explicit writes, not an idle timer. AUTO trigger question closes as "auto at save boundary".
- Slot 61 axis corrected: rva = slot value − BASE (0x75FA0000). 0x7680ad10 → 0x86ad10 present in script.json = `LinkedList.Enumerator<UIRenderDevice.DeviceToFree>$$get_Current`; the other six values land on URP/engine enumerators (0x86ab38, 0x8534ec, 0x8533e4, 0x86dc68, 0x889270) — the captured vtable row is Unity engine objects, not the game StreamUtil family. Slot-61 body stays open under the corrected axis.
- Save semantics observed (14:33:02 UTC): the in-town 세이브 button is an explicit write — header 0000 rewritten (312 B) and a new slot file 0004 (22,578 B) appeared at the click; the slot list page is reached from the title route only. The continue/load click path from the slot page landed on a new-game town twice, so the context-action order stays open with this evidence.
- Original event reward confirmed: the 촌장님 딸 dialogue ("모험가는 마을의 상점에서 전투 준비를 하고 몬스터 퇴치에 나섭니다.", window title 대화장) closed with money 5,000 → 5,300 G and the week ticking 1년 4월 1주 → 1년 4월 2주 — the +300 reward and the week roll on dialogue close match the port model.
- Hypothesis ledger after round 12 (confirmed / unconfirmed / rejected): load-menu order = partly confirmed (in-town 세이브 = explicit write at 14:33:02 with header 0000 + new slot 0004; slot list = title route; the original continue-context click still lands on a new-game town twice → open). Quest map = unconfirmed (developed town needed). Shop original prices/stock = unconfirmed (port prices are fixture-side, kept separate). Codec body = unconfirmed with the corrected axis: the captured vtable row resolves to URP/engine enumerators (0x86ad10 = LinkedList.Enumerator<UIRenderDevice.DeviceToFree>$$get_Current), so slot 61 leaves the codec evidence base — rejected as game-stream vtable. Hangul IME = port-side closed (composition start/update/end + input events commit per event, Enter/Escape/blur close, byte-cut 24 UTF-8, name round-trips through save and reload).
- Round 12 play-through: three consecutive cycles of event (+10 popularity, points spent at launch, clamped ≥0) → shop buy (−100, stock decrements, no negative balance) → week roll all agree; save writes dv-save + dv-save-rec with saveFail false; title → slot card → 이어하기 → town returns the identical snapshot, and a reload reproduces it byte-for-byte (money/stock/date/popularity/name/screen all equal).
- Setup form evidence (g0/f61/k0/n0 chain): the original new-game form carries THREE fields — 마을 이름, 모험가 이름 (`한 모험`), 성별 arrows (남/여 cycling observed across captures) — and the village name edits through a `마을 이름` modal with 뒤로/결정. Port gap closed: modal buttons + cancel baseline. drawNewGame already carried all three original fields — 마을 이름 (name-edit anchor), 모험가 이름 (`한 모험` default at 570,270) and the 성별 arrows (cycleGender both sides) — so the only setup gap was the modal, now closed; the hero-name edit route stays unconfirmed.
- Codec anchors (script.json, corrected axis): the captured vtable row is a fixup block inside URP/engine enumerators (all seven values fall in enumerator method ranges), so slot 61 leaves the codec base; the stream family now has concrete anchors — kairo.unity.util.StreamUtil.VersionObject$$ctor 0xe7180c, FinalDeserialize delegate 0xe722c4, ReadTranslate/WriteTranslate lambdas 0xe7247c/0xe728f8 — 116 StreamUtil/XGameSave/AssetReader methods total. Next probe reads those RVAs' vtable carriers from a live save object, not the old row.
- Read primitive decoded (07:05 UTC, Ghidra 0x108639e0): `Read(stream, buffer, count)` — count −1 sentinel returns 0; loop over vtable 0x114 `read(stream, buffer, 0, remaining, vtable 0x118 arg)` accumulating to full count; short read = five-part diagnostic (requested vs read-so-far via Int32__ToString) → `java_io_EOFException`. Strict full-read contract; Pseudocode codec-read.c.
- Food tab resolved (07:02 UTC, j20–j22): placement exit + ten-click drain finally opens the construction panel — 설비 tab re-confirms 길 10/철거 0/입주모집 100/해바라기 200/`---`, and 음식 = 찐빵 가게 400 G + 빵(뽕) 가게 600 G (NEW) + `---`×3 at HUD 5,840 G / 22. Port carries both food rows; build pays 400 exactly.
- Placement variant + Level Up label (06:59–07:01 UTC, h20–h23 / i10–i13): a third placement phrasing appears — `어디에 짓겠습니까` (h21/i11, diamond + ⊘ + 회전/뒤로, money 5,840 after another income tick) — alongside the earlier 지겠습니까/지었습니까 forms; the built blue-roofed structure lands on the map, and the floating **`Level Up`** label — re-anchored by i10 — floats over a UNIT sprite (the farmer at ~(890,125)), not over a facility; the shop interior still opens nowhere (placement mode swallows the building clicks).
- WriteVersion (Ghidra 0x10868c90): VersionCodeMark via OutputStream.Write(byte[]) +0xfc then unchecked WriteInt (+0xf4 writes bytes); no seek/list. Correction to prior ReadVersion notes: input +0xf4 = Mark(3), not seek; only read bounds 0..1000 and PushVersion updates the input stack. XGameSave Write overloads metadata-only/no-op. See codec-writeversion.c.
- Manual save (01:44:20 UTC, jetson4): one completion, 0000 309 B (38×8 + 5), 0001 24,503 → 24,216 B (3,027×8), 0002–4 stable. Both start 2c d2 be 33, no ba 56; prototype slices, not decrypted records. Host copies ~/rea-target/dv7/{0000,0001}; see CODEC.md.
- WriteTranslate decoded (00:45 UTC, Ghidra 0x10868430): write-side mirror — same guard/regex/replace chain; known token returns early, unknown token is interned (Log__Info miss + set_Item into both dictionary halves), then the dictionary is serialized through a StringBuilder (separator + per-entry Concat) to the writer after a Steamworks platform probe. Translate layer = delimited token-pair internment table, not a cipher. Pseudocode in codec-writetranslate.c.
- ReadTranslate decoded (00:40 UTC, Ghidra 0x10862f70): color-token substitution — length<0x80 guard, Regex IsMatch + 3 StartsWith exclusions, 4 chained String.Replace token pairs, Dictionary<char,object> ContainsKey, then Dictionary<object,Color32> get_Item + 2 reverse replaces; UI-thread/Steamworks plumbing wraps it. The translate layer maps palette tokens to Color32, not bytes — pseudocode in codec-readtranslate.c.
- Plot growth + income drip + food tab flaky (00:37–00:38 UTC, f20–f23 / g20–g22): the plot digit reads 5 over the crop tile where earlier captures read 4 — the indicator GROWS across the session (week roll correlation), and money dripped +80 G (5,660→5,740) with no player action = passive income tick. The rank modal's monthly-income row reads 1700G current in f23 (vs 1,000G in f20/f21) = live ledger value in the condition row, matching the port's state-driven drawRank. The 음식 tab resisted three click sequences (rank modal intercept, then side-menu highlight without the panel) — construction-panel entry is flaky under Wine click timing; food tab stays open.
- Slot context trigger + plot indicator (00:35 UTC, z20–z22): right-click on a slot card is a no-op (z20 stays on the title scroll), and the double left click on the filled card loads straight into town again (`1년 6월 1주 / 5,260 G`, resume-boot semantics re-confirmed) — so the 이어하기/처음부터/삭제하기 context menu trigger remains open with its single historical observation (y0). The loaded town carries a new map element: a yellow digit (`4`) plus a blue progress bar floating above the farmer sprite = a plot/crop indicator layer, unmodelled in the port.
- Rank panel capture-confirmed (00:33 UTC, y20–y22): the `마을 랭크업` modal shows `모험 마을` + a five-star row, `★1 의 랭크업 조건`, and the four conditions with CURRENT/target pairs and red × — 마을 인기 50/300, 월간 수입 1,000G/5,000G, 이벤트 개최 횟수 0/2, `빵 가게(을)를 건설` — plus 확인. The port's drawRank already renders exactly this set (stars by s.rank, current values from state, ✓/× markers), so the rank panel closes with no port change; the 1,000G monthly figure also explains the earlier ledger readings (수입 1,700G weekly vs 월간 1,000G current).
- Association NPC + title line (00:31 UTC, x20–x23): wheel clicks released the frozen placement frame into a new dialogue queue — speaker `마을협회 대신` (Village Association representative): `안녕하세요. 저는 모험가에게 전국의 마을을 소개하는 마을협회의 대신입니다.` then `모험 마을에는 아직 칭호가 없군요...` — so a title (칭호) mechanic exists and the association rep is its NPC; the (250,430) mound click advances this dialogue rather than opening a quest map.
- Placement sub-states (00:29 UTC, w20–w23): `어디에 지겠습니까` + red ⊘ on coastal hills (w20) and `어디에 지었습니까` frozen (t11/u10–u12) are two placement sub-states (placement question vs confirm question), not tile-validity phrasings; drag (300→900) moved the map to a coastal view but did not return to the village location.
- Placement confirm (00:28 UTC, u10–u12): clicks on a grass tile at (500,420) left the frame byte-identical across three captures — the placement confirm did not register a built structure inside the capture window, so confirm semantics (click-to-place vs confirm button) stay open with the invalid-tile rejections (t11/t12) recorded.
- Placement diamond (00:27 UTC, t10–t12): blue diamond tile outline in placement mode; prompt `어디에 지겠습니까` on valid tiles vs `어디에 지었습니까` + red ⊘ on invalid (hills/water); right-hand counter 10→22 and date rolled to 1년 6월 1주 / 5,660 G in the same step — the counter jump (residents?) semantics unexplained.
- Placement UI (00:24–00:26 UTC, q10–s13): `일반` row click = orange selection highlight; double row click = placement mode with carried building under cursor + red ⊘ invalid marker + `회전` button + prompt `어디에 지었습니까`; `뒤로` exits unbuilt. Single row click at (640,430)/(640,420) selects; the earlier (640,430) "no purchase" was a selection-only step, not a miss.
- Combat-on-map (00:23 UTC, o10–p12): monster engagement shows per-sprite HP bars on the field (no battle scene) and pays +50 G (5,580→5,630); edge drag (900→300) and arrow keys moved nothing — location switching beyond the single observed second-location visit stays open; armour-shop row click at (640,430) registered no purchase.
- Month-roll newsletter (00:21 UTC, n10/n11): week rolls crossed into 5월 with funds 5,580 G and an HP bar over the player sprite; the month boundary raised the `메시지` modal `모두의 모험통신 / 이 발행되었습니다` + 확인. Monster click after the queue drained moved no battle — combat entry still unobserved.
- Ledger + XP evidence (00:19–00:20 UTC, j0–j3 / m10–m13): the second map location is reached by the scroll step (`화면을 ⚘// ⚗ 로 스크롤하여 다음 장소를 선택합니다.` then a mountain-path field with a red monster blob beside the player sprite). On that map the ledger panel reads 수입 1,700G / 경비 1,300G / 합계 400G (weekly live figures, `합계` spelling — the port's static b11 box `수입 1,580/경비 2,320/총계 740` is replaced by the m10 figures), and a `+0` experience popup floats over the sprite next to the dialogue `몬스터를 쓰러뜨리면 모험가는 경험치를 얻고, 마을에는 돈이 들어옵니다.` (촌장님 딸). Clicking the monster re-arms the dialogue queue instead of opening a battle, so the battle entry (HP-bar combat screen) is still unobserved; the armour shop was not built on this chain (row click at (640,430) did not register a purchase — money stayed 6,600 G).
- Build-chain evidence (00:13 UTC, f10–f13 / g10–g15): after the tutorial queue drained, a construction purchase landed — money 5,000→4,900 G (−100 = 입주모집 price) with a week roll — and clicking the built plot opened the `시설 정보` modal (sub-header `입주모집`, preview thumbnail, body `현재 입주희망자는 없습니다`, action button `입주희망자`, bottom tab `입주모집`). The map then carries the built structure beside a waterwheel gauge marked 50. The character status bar (bottom centre) reads a name field (`전 논발`) + `HP 22` + sword icon (n4's truncated label resolved). Re-observation: the tutorial dialogue queue RE-ARMS after menu activity (g10 shows the 상점/몬스터 lines again), so the construction panel needs the queue drained before every entry — f13's panel was reachable only once the queue was empty.
- Facility table confirmed original: the 건설 panel (d1) shows tabs 설비/일반(NEW)/음식(NEW) with rows 길 10 G / 철거 0 G / 입주모집 100 G / 해바라기 200 G / `---` placeholder — the port's facilities list matches value-for-value, now capture-confirmed rather than derived.
- Still open: 방어구점 row price + built-shop entry (the tutorial's `일반` build target), the scroll/location-selection step (`화면을 ⚘/⚗ 로 스크롤하여 다음 장소를 선택합니다.` + speech bubble `어디에 있겠습니까`), and the context-menu trigger on slot cards.
- Codec body RECOVERED at dispatch level (Ghidra session, provider address = 0x10000000 + script.json rva): `StreamUtil$$ReadVersion` (0x108637b0) decompiles to a version-tag reader — vtable 0xe4 = position getter with a remaining-bytes bound (`iVar6 + 4 <= remaining`), vtable 0xf4 = seek called as `seek(stream, 3, arg)` BEFORE `Read(stream, 3, 0)` (the ㉧ chain's slot 61 = offset 0xf4 CONFIRMED as the stream seek/position setter), a byte-array version-list scan comparing `buf[i+0x10]` entries, then `Read(stream, 4, 0)` → `EncodeUtil$$ByteAryToInt(bytes, 1, 0)` bounded to `-1 < v < 0x3e9` (1001 entries), vtable 0x11c/0x120 pair after the read, and `java_io_InputStream__PushVersion(stream, version, 0)` + a Steamworks platform test wrapping the stream into a callback struct. Pseudocode saved to `rea-target/dungeon-village/codec-readversion.c`. Consequence: the original carries a VERSION LIST (up to 1001 entries) with an index picked by ByteAryToInt, not the port's single `v` int with a >2 refusal — the port refusal stays port-derived; the named-procedure inventory (Read/ReadTranslate/WriteTranslate/ReadVersion/WriteVersion + 90 siblings) is now addressable by name for the next pass.
- Continue-order retry (00:04 UTC): title = 시작/최고 점수; 시작 → slot page (AUTO card `모험 마을 1년 4월 2주 5,700 G` + 빈 슬롯). Filled-card click → direct town load (`1년 4월 3주 / 5,700 G`) — no context step; loaded town = boot-loaded town semantics (card metadata display-only, confirmed) with a +1 week step on load. Context menu (이어하기/처음부터/삭제하기) observed once after an additional card click → repeat-click trigger, exact rule open.
- Row sweep (14:59 UTC, row0–row4): side rows act directly and close the menu before any capture — no flyout except 모험→선물하기 (e0); the 정보 step pays the +300 event reward (row4 capture shows 5,300 G after a 5,000 G sweep), 관리 opens the bottom-centre status panel (n4, `전 농방 … HP 22`). The original event entry is therefore a DIRECT row action with no intermediate list, which re-classifies the port's eventMenuOpen/clickEventList sub-structure as a port-derived tail (already flagged as such) rather than a missing original layer.
- Week progression in the fresh town: dialogue close rolls the week (1년 4월 1주→2주); the row sweep did not roll weeks (date constant 4월 2주 across row captures while money moved once) — weeks move on dialogue/event completion, not on row clicks.
- Modal-exit retry resolved (14:55 UTC): the `마을 이름` modal exits through 결정 at (752,475) (vision-read on the pinned 1280×720 frame); the earlier negatives were coordinate misses. Chain after exit: 게임 스타트 (642,660) → fresh town (`1년 4월 1주 / 5,000 G / 10 / 인기 50`, 촌장님 딸 `안녕하세요.` 대화창) → week rolls to 1년 4월 2주 on dialogue close → 관리 row opens a bottom-centre status panel (`전 농방 … HP 22`, cut off) instead of an event list. Original event-entry route and developed-town quest/shop captures stay open; the port's 관리→event-submenu routing stays port-derived.
- Name-modal exit route (negative probe, 14:52 UTC): the original `마을 이름` modal survived every input tried — 결정 clicks at two scaled positions (704,410)/(733,427), a field click + Return, Escape, and clicks behind it (게임 스타트, 메뉴) — across x0–x3/m1–m2/r1/q3–q5 captures with no close and no HUD change. The exit route stays open; the developed-town chain (quest map, shop prices) sits behind it, so those captures remain blocked on this probe.
- Open: quest-map capture and shop original prices need a developed town (week progression via events); the load-menu click path (manual slot row → new-game town) needs a context-action order check.
- Open after rounds 7–11 (port-side closed): name-edit loop, result dismissal, options panel, sound persistence, slot-card recovery markings, loading input lock, placement cursor, rank notice window, side-row panel routing, save recovery + version boundary, gift confirm/cancel, ending tag, shop affordance. Original-side open: quest-map capture, shop original prices, combat formula, ending conditions, Hangul IME (`???` glyphs), AUTO trigger, slot 61 vtable body + dump axis. Port-side open: cross-call dv-opt persistence, side-menu re-entry artifact, result delta constant. Historical quest/recruit/result, rank, side menu and event observations remain in GAME.md.
- R43 (jetson4 :97, 양쪽 ~/rea-target/dvobs/ 206 PNG): 이전 보고의 참가비·인원과 승리창 재판독 결과. 정산 Δ는 클리어→보상 전후 HUD 차이이며 별도 G 보상 문구가 아니다.
  - 구덩이①: 참가비 1,400 G · 3명 · EXP +5 · 인기 +20 · 정산 Δ0 G · 주 유지 (1년 9월 1주 4,560 G, win5→bonus→bonus2→post0).
  - 몬스터 군단: 1,500+250 G · 4명 · EXP +34 · 인기 +25 · 정산 Δ0 G · 주 유지 (1년 10월 4주 3,790 G, bf26→bbonus→bpost2→bx1).
  - 구덩이②: 1,400+250 G · 3→4명 · 정산 미확인(ci4까지).
  - R38 구덩이 EXP 10과도 달라 고정 보상식 기각. HP 공식 미확정, 포트 무변경.
- R44 (jetson4 :97, 양쪽 ~/rea-target/r44/*.png): R39와 다른 진행 상태. 12회 주 전환, 매주 관리→마을 랭크업 표본. 전부 ★1 목표·파란 별 5칸, 월간 2,420/5,000 G ×. 표는 주중 해당 캡처의 보유금이며 주말 잔액이 아니다.

  | 연·월 | 주 순서 | 보유 G | 인기 /300 | 이벤트 /2 | 빵 가게 | 근거 |
  |---|---|---|---|---|---|---|
  | 1년 12월 | 3→4 | 80→760 | 135→165 | 0→1 | ×→○ | r0, built |
  | 2년 1월 | 1→2→3→4 | 760→2,410→910→1,010 | 165→185→185→185 | 1 | ○ | a1, j2, j3, j4 |
  | 2년 2월 | 1→2→3→4 | −390→−265→335→665 | 215 | 2 | ○ | mr2, feb2, feb3b, feb4 |
  | 2년 3월 | 1→2→3 | −620→320→1,520 | 225 | 3 | ○ | springrank, march2, march3 |

  12월 4주 관리→이벤트 개최(415,440; 360은 상점) 청소 96→76pt, 인기 +10(e7–9). 연말 훈장수여식 중지(수여 안 함, skip→p0). R43 구덩이② 후속 승리 4명 EXP 10·인기 +20, 80 G 유지(p1–7). 유지비 1,720 G와 3,000 G 획득(zoom) 후 건설→음식 2행 빵 가게 1,360→760 G(food→tile→tile1), 타일 클릭으로 건설, 별도 확인창 없이 공사 중 ○(exit1, built). 1월 2주 인기 185(a2map; +20 원인 미확정), 말랑이 대량 발생 1,600 G·4명(qfee, qs4, qs7)→2월 1주 승리 EXP 20·인기 +30, −490 G 유지(fcombat2, fwin, fafter). 인기 215에서 화제 이벤트·마라톤 해금·깡충이 출현(pop1, visitor, f2a)은 승급 아님. 마라톤 115→55pt, 체력 상승, 2/2(mar, marathon3, mr2). 겨울 청소 재개 불가(e9, jaev, fev)→봄 청소 96→76pt, +10(sc2–4). 1·2월 4주 장부 시설/몬스터 1,320/530, 820/835 G(led, febled)는 랭크창 수치와 구분. 인기·월간 미달로 신청 안 함. 승급 비용·축하·해금·★2 미확인, 포트 무변경.

- R45 (2026-12-16, C, jetson4 :97): 격리본 ~/work/dv-rebuild/r45/run에서 매번 2/2 빈 슬롯 → 처음부터 → 마을 이름 전체 선택 → xclip -selection clipboard(읽기 확인) → Ctrl+V → 결정 → 게임 스타트 → 수동 저장 → 클립보드 교체 → 프로세스 재실행 → 2/2 수동 카드 → 이어하기 → 정보 → 마을 정보. 원본 세이브 SHA-256 불변. /home/rokey/rea-target/r45/{2,3,8,9,10}/의 paste → confirmed(2·3은 accepted) → village 화면을 result.png로 대조하고 data/0000@0xD2를 R40 XOR로 확인. 가나다는 9 B라 6 B 대조군 가나를 추가했다.

  | 입력 | UTF-8 B | 필드→결정→재로드(글자) | 저장·재로드 값 |
  |---|---:|---|---|
  | 가나 | 6 | 2→2→2 | 가나 |
  | 가나다 | 9 | 3→3→3 | 가나다 |
  | 가나다라마바사아 | 24 | 8→8→8 | 가나다라마바사아 |
  | 가나다라마바사아자 | 27 | 9→9→9 | 가나다라마바사아자 |
  | 가나다라마바사아자차 | 30 | 10→10→10 | 가나다라마바사아자차 |

  원본은 한글 10자(30 B)까지 잘림 없음. 24 B 상한은 반증됐지만 실제 상한과 제한 단위는 미확정. 포트 setName의 24 B 컷은 27·30 B 입력에서 가나다라마바사아까지만 남기는 포트 자체 규칙으로 유지.

- R46 (2026-12-16, 포트 검증): R30·R37에 맞춰 무기점 재고 수량만 숨김. 모의 구매·품절 판정 유지. Chrome에서 소스 HTTP, 단일 HTML만 둔 HTTP, 오프라인 file:// 모두 타이틀→슬롯→이어하기→마을→openQuest 훅→전환 성공. 상품 행은 철검 680 G·단검 400 G, 재고 문구 및 콘솔 오류 없음. 번들 내 assets 168개 바이트 대조 일치, 파비콘도 내장. 원본 추가 관측 아님.

- R57 (jetson4 :97, ~/rea-target/dungeon-village/r57/, 5년 2월 1주→7월 1주): R56 저장 완료창에서 복귀(재로드 아님). pre −11,475 G, 인기 1,169, 월간 9,001. R56 +3,795 G는 20주 누적. 도장 자금 부족(attempt)으로 기존 #1 300 G(more_0)만 확인. 4월 4주 재시도(try2_0 월간 9,001), 1,030→230 G(site3), 시설 14→15. 신축 #2와 기존 #1을 구별했다. 랭크와 일람은 순차 판독.

  |시점(월/주)|랭크 월간 G|Δ vs 9001|도장 #2 일람 G|랭크 Δ − #2|근거|
  |---|---:|---:|---:|---:|---|
  |① 시공 직후 4/4|9001|0|0|0|read1, lastrow_0 (#1 900)|
  |② 월말 통과 5/1|9001|0|미판독|—|w12, l12는 개관 화면(+20 표시), may 인기 1217|
  |③ 한 주 뒤 5/2|9001|0|240|−240|w13, row13_7 (#1 1200)|

  어느 시점에도 변화 없음. #2 일람은 월 고정 지급액이 아니다. beforeMay 장부 시설 6615 + 몬스터 950 + 기타 2100 − 건설 800 = 8865. 4·5·6월 정산 수입/경비/합계는 7565/7110/455, 7710/6310/1400, 6900/6310/590(w12t56, w16t90, w20t94). 4월 정산 수입은 시설+몬스터와 일치하나 랭크와 다름. R52a 레스토랑 시공 직후 7340, R52c 3년 8/4→9/1 7340→9001(+1661), R52f 도장 #1 시공 전. R55 7/4→8/1 잔고 −3430→−9350에도 9001, R56도 하락 없음. 최고 기록 가설과 양립하지만 이번 정산이 모두 9001 미만이라 갱신식 미결. 35000까지 25999 G, 필요 동수 환산 불가.

  인기(매주 첫 패널 pre, w01–20; 전부 월간 9001): 2월 1169/1169/1169/1169 → 3월 1169/1184/1184/1185 → 4월 1185/1196/1196/1197 → 5월 1197/1238/1239/1239 → 6월 1240/1255/1255/1256 → 7월 1주 1256→1276(art2). 겨울 잔여 0, 봄 3회 소진, 여름 2회 사용. 3/1 순찰 41→11pt +15(patres_0), 4/1 청소 36→16 +10(clean_4), 5/1 그림 전시회 40→0 +20(art_2), 6/1 순찰 39→9 +15(pat2_2), 7/1 그림 전시회 41→1 +20(art2_2). 결과 합 +80, 전체 +107. 보스·원정 없음. save5/10/15/20 및 final 저장 완료. 최종 −2420 G, 개최 34/15, 레스토랑 ○, 인기 224 부족, ★2 유지.

- R56 (jetson4 :97, ~/rea-target/dungeon-village/r56/): R55 저장 완료창에서 복귀해 pre 확인(재로드 아님). 원정·증축 없이 20주. 3주 만에 시설 누계 0→4,445 G, 랭크는 월이 넘어가도 9,001/35,000 고정. 월간 장부는 1주 표본마다 0으로 돌아갔다. 모험가·상점·기타 수입은 전부 0. 시설과 몬스터만 합쳐도 장부 수입이 설명되지만 9,001은 재현되지 않음. 방문자별 결제·과거 최고치·갱신 시점은 미확인. 1월 4주 6,310 G는 R55 유지비 5,920보다 390 많지만 현금 음수라 투자하지 않았다. 표는 랭크(pre,w01–20) 직후 장부(l0,check,l2–20) 누계 G. 메뉴 전환 중 잔고 변동 가능.

  |연/월|주|시설|몬스터|합|랭크 월간|인기|
  |---|---:|---:|---:|---:|---:|---:|
  |4/9|1|0|0|0|9001|1133|
  |4/9|2|1650|0|1650|9001|1134|
  |4/9|3|3695|0|3695|9001|1135|
  |4/9|4|4445|0|4445|9001|1135|
  |4/10|1|0|0|0|9001|1135|
  |4/10|2|1550|750|2300|9001|1152|
  |4/10|3|2525|875|3400|9001|1153|
  |4/10|4|3220|1050|4270|9001|1153|
  |4/11|1|0|0|0|9001|1153|
  |4/11|2|695|300|995|9001|1153|
  |4/11|3|2820|450|3270|9001|1154|
  |4/11|4|4170|725|4895|9001|1154|
  |4/12|1|0|0|0|9001|1155|
  |4/12|2|1275|275|1550|9001|1159|
  |4/12|3|2045|600|2645|9001|1159|
  |4/12|4|3120|925|4045|9001|1159|
  |5/1|1|0|0|0|9001|1159|
  |5/1|2|1370|0|1370|9001|1159|
  |5/1|3|4490|250|4740|9001|1159|
  |5/1|4|5885|425|6310|9001|1159|
  |5/2|1|0|0|0|9001|1159|

  순찰 38→8pt 인기 +15(gain_0). 바베큐 파티 66→26pt 만족 상승, 결과창 1155 유지→복귀 후 1158(+3 표시, 잔고도 +600이라 단독 효과 미확정, bbqres/after). 다 함께 훈련 61→1pt 근력 상승, 복귀 후에도 인기 1159(+0, trres/aftertr). 청소 27→7pt +10(clean/last). 전시회 미개최. 연말 훈장수여식 1개 남은 상태에서 중지(no/stop/year). 적자라 보스 출발·EXT·클리어 표본 없음. save5/10/15/20 및 final 저장 완료창 확인. 5년 2월 1주 −11,475 G(시작 대비 +3,795), 인기 1,169/1,500(+36), 개최 29/15, 레스토랑 ○, ★2 유지.

- R55 (jetson4 :97, 격리 r47/run, ~/rea-target/dungeon-village/r55/): ★3 미달. 실행 중인 4년 5월 4주 보스 등장 대화에서 시작해 첫 패널 pre 확인. 이어하기 카드 시점은 미검증. R54 말보다 늦고 시설 13(찐빵 #5 포함, town_3)이므로 R54 내내 현금만 쌓았다고 단정하지 않는다. 시설 일람은 월간 장부가 아니다. 다음은 표시 수익 G(fac_0/2/3, endfac_0 → jun_9/10/11, more_7). # 순서, — 미건설.

  |시설|5월 4주|6월 2주|
  |---|---:|---:|
  |찐빵 가게 #1~5|1530 / 1530 / 2045 / 345 / 1905|1350 / 1350 / 1865 / 525 / 1725|
  |여관 #1~2|3840 / —|4500 / 240|
  |무기점 #1~2|560 / 400|400 / 160|
  |방어구점 #1|960|1200|
  |빵 가게 #1|640|800|
  |꽃 가게 #1|150|270|
  |레스토랑 #1|840|1200|
  |검술 도장 #1|1200|960|
  |일람 합계|15945|16545|
  |월간 시설 + 몬스터 (지출 0)|3135 + 350|1200 + 175|

  월간 income/junend, 연간 july→aug: 시설 수입 22410·몬스터 4250 불변, 시설 지출 23070→26890(+3820), 모험가 12270→14370(+2100), 기타 7350 불변. 7월 한 달 총수입 0에 유지 지출 5920, 8월에도 잔고 −5920. 랭크의 9001은 당월 순익이 아니며 최고치 갱신 규칙은 미확인. 원정 중 수입 단절과 고정비가 재투자를 막았다. 5월 일람 최댓값 여관 #1 기준으로 #2에 1000, 길 10 투자(inn_0/place/road2). 검술 도장 800 대비 여관 표시액이 높지만 회수기간 미확인. 이후 2000 유보 시 최대 490만 가용, 저가 찐빵 추가 매입은 하지 않음. 월말 정산 뒤 유보액 자체가 깨짐.

  보스 대결! 둘째예용 2700 + 강 철갑 추가 500, 5인 출발(adv_3/boss_2/party/depart/go). 7월 순찰 55→25pt +15(pat/patres), 전시회 미실행. 8월 4주 3개월 연장 2500 G·다운 16·몬스터 1. 자동 대화 입력이 중지한다를 선택(w12d0~5, 취소 금지 위반). 승리 EXP·인기 보상 미확인. 5번째 입주비·★4 미확인. 다음에는 자동 대화 진행을 끄고 연장 창을 수동 확인할 것. save5/save10/final 세이브 완료 표시 확인, 재로드 검증 아님.

  |패널|4년 월/주|잔고 G|인기|월간 G|개최|레스토랑|
  |---|---|---:|---:|---:|---:|---|
  |pre|5/4|9800|1138|9001|24|○|
  |w01|6/1|720|1138|9001|24|○|
  |w02|6/2|2095|1158|9001|24|○|
  |w03|6/3|2490|1158|9001|24|○|
  |w04|6/4|2490|1148|9001|24|○|
  |w05|7/1|-3430|1148|9001|24|○|
  |w06|7/2|-3430|1163|9001|25|○|
  |w07|7/3|-3430|1163|9001|25|○|
  |w08|7/4|-3430|1153|9001|25|○|
  |w09|8/1|-9350|1153|9001|25|○|
  |w10|8/2|-9350|1153|9001|25|○|
  |w11|8/3|-9350|1153|9001|25|○|
  |w12|8/4|-9350|1143|9001|25|○|
  |w13|9/1|-15270|1133|9001|25|○|

- R54 (jetson4 :97, ~/rea-target/dungeon-village/r54/, 25회 전환, 4년 5월 2주 정지): ★3 사슬 계속 — 자금 6,490 G · 월간 9,001/35,000 G(25주 동안 랭크창 수치 증가 없음 — 수익 시설 투자 정체) · 인기 954→1,136/1,500 · 개최 24/15 ✓ · 레스토랑 ○. 신규 보상 표본: 비석 조사 EXP 10·인기 +20, 깊은 동굴 EXP 25·인기 +20, 순찰 +15 재확인. 5번째 입주비·보스 보상 분기 미확인. ★3 미달·★4 미확인. 자식이 최종 저장·커밋 없이 종료 → 이 단락은 라운드 보고서 인용(마지막 저장 이후 진행분은 원본 세이브에 없을 수 있음, 이어하기 시 지점 확인 필요). 포트 무변경.
- R51f-port (포트, 직접 구현): ★3 조건 세트(1,500/35,000 G/15/레스토랑)·monthlyIncome 행 목표값 렌더(★1 5,000·★3 35,000)·rankUp 의식 일반화(ceremonyStar; ★2는 R51e c1–c13 원문 인용 렌더)·★2 수상 해금(weightTrainingUnlocked/magicPotUnlocked = rank≥3)·moveIn 액션(입주비 [1000,1500,1500] 실측 사다리, 만족도 미모델로 비용 게이트만)·원정 진행 중 취소 인기 −10(questCancel)·증명 훅 __act/__patch. 원정 해결 시 퀘스트+1·인기+20(R51c)은 q1 녹화 상태와 충돌하여 로직 미적용·주석만. 미해: 레스토랑 행 가격·입주비 4단계 이후·보스 지도 보상 분기. 브라우저 증명: slots→이어하기→town, ★2 충족 patch → 랭크업하기! 클릭 → rank 3·ceremony(원문 4행)·확인 → 해금 4종 true → ★3 패널 `810 / 1500` `7,340G / 35,000G` `15 / 15` `레스토랑(을)를 건설`, 콘솔 오류 0. 게이트: 33/33·70·103, repo 608 pass·8 skip·0 fail, bundle --check up-to-date.

- R48 (jetson4 :97, 전투 zoom 표본, 관찰 원파일 host /home/rokey/dv-observations/results.txt): A 동굴 탐험 — 자동 모집 3명(2명 출발 미확보), 모집비 1,700 G, 승리 EXP +5·인기 +20, 정산 Δ0 G, 전체 Δ −1,750 G(월말 유지비 포함), 오 랑캐 HP 0 판독. 지도 전투 mapkill0–7: 확대 교전 후 적 소멸, 한 모험 HP 34 관찰, 적 HP 숫자 미확인; 처치 표시 50 G(6→5 마릿수 감소 시), 전투 전체 +600 = 12×50 일치 — 지도 몹 처치 단가 50 G 확정(말랑이). B 말랑이 대량 12마리 — 4명, 1,600+300 G, EXP +24·인기 +30, 정산 Δ0 G, 잔여 12→10→9→6→5→4→2 추적. 말랑이 HP 16 가설: 가득 찬 선형 바에서 노랑=이번 피해량일 때만 최대 16(직접 표시값 아님, 타격 8 관찰). 피팅: 말랑이 퀘스트 EXP = 2×시작 마릿수 — 본 라운드 12→24·R44 10→20 2/2 부합(인기 +30 동일); 단 R43 군단 34/+25는 인원만으로 설명 불가, 퀘스트 단계 공변으로 인과 미확정. 동굴 EXP +5는 적 수 불명이라 식 미추출. 포트 무변경(표본 표 수준).
- R47 (jetson4 :97, 격리 실행, ~/rea-target/r47/): R44와 다른 마을 상태. 중단 전 로컬 138개는 PNG 137장과 weeks.py. 파일명순 판독 후 날짜와 저장 시각으로 정렬. 원격 w06~08도 회수했고, w08과 같은 랭크창(live)에서 재개. 아래 월간은 장부 순익이 아니라 랭크창 수치. 같은 주의 화살표는 표본 순서, 각 열의 갱신 시점은 다를 수 있다.

  | 전환 | 년/월/주 | 자금 G | 월간 G | 인기 | 개최 | 시설·관측 근거 |
  |---:|---|---:|---:|---:|---:|---|
  | 0 | 1/12/3 | 14460→13860→13960→14060→14160 | 3830 | 120 | 3 | base 빵 ×, aim·placed −600, r00 빵 ○ |
  | 1 | 1/12/4 | 14160→14560→14660→14160→12620 | 3830 | 120→140→150 | 3 | r01, check, flower3, ft5→6 건설 −500(꽃 가게 가격), r02 |
  | 2 | 2/1/1 | 13520→13920→14340→14640 | 3830 | 170 | 3 | pre, jan, in2 중복 위치 거절, i4 |
  | 3 | 2/1/2 | 14960 | 3830 | 170 | 3 | w03 |
  | 4 | 2/1/3 | 15940→16840 | 3830 | 170 | 3 | w04, preview |
  | 5 | 2/1/4 | 16920→17320→16320→16920→14980→13480→13900 | 3830→5300 | 170→171 | 3 | w05, pay→wc 공사 −1000, jb2 시설 7, jrank, saveq, qa 군단 모집, ql |
  | 6 | 2/2/1 | 13900 | 5300 | 172 | 3 | w06 |
  | 7 | 2/2/2 | 14725 | 5300 | 192 | 3 | w07 |
  | 8 | 2/2/3 | 15400→15800→16250 | 5300 | 192 | 3 | w08, z4 개최 불가, w09m68 군단 승리 +25 표시 |
  | 9 | 2/2/4 | 16250→14850 | 5300 | 192→217 | 3 | w09 아직 192, zb 반영, zf→zg 구덩이 모집 |
  | 10 | 2/3/1 | 13750 | 5300 | 217 | 3→4 | w10→tuliprank. 마라톤 100→40pt, 청소 대신 상점 진입으로 튤립 건설권 구매 40→10pt(설치 아님) |
  | 11 | 2/3/2 | 13850 | 5300 | 217 | 4 | w11 |
  | 12 | 2/3/3 | 13850 | 5300 | 217 | 4 | w12 |
  | 13 | 2/3/4 | 14450 | 5300 | 217 | 4 | w13→w14m20 구덩이 승리 +20 |
  | 14 | 2/4/1 | 13910→12310 | 5300 | 237 | 4 | w14, apfee→appaid 말랑이 모집 |
  | 15 | 2/4/2 | 12310 | 5300 | 237 | 4 | w15 |
  | 16 | 2/4/3 | 12560→12810 | 5300 | 237 | 4 | w16→w17m50 말랑이 승리 +30 |
  | 17 | 2/4/4 | 12810→11310 | 5300 | 267 | 4 | w17, myfee→mypaid 군단 모집 |
  | 18 | 2/5/1 | 9565→9865 | 5300 | 267→277 | 4→5 | w18, mayev→maywin 청소 44→24pt, mayafter2 |
  | 19 | 2/5/2 | 10240→10690 | 5300 | 277→302 | 5 | w19, w20m77 군단 승리 +25, w20m86→92 화제 이벤트 |
  | 20 | 2/5/3 | 10690 | 5300 | 302 | 5 | w20 4개 ○, rr14 첫 금별, townR 시설 7 |
  | 21 | 2/5/4 | 11730 | — | 302 | — | currentR 24pt, 말랑이 대량 발생(w21d0~8), 금별 1 |
  | 22 | 2/6/1 | 10030 | — | 302 | — | w22 60pt, 금별 1·시설 7·주거 0·퀘스트 5 유지 |

  장부: ledger0 시설 2000·몬스터 100, l1 시설 2700·몬스터 500·지출 2220+720. 1월 4주 jl 시설 3960+몬스터 340, jl2 시설 4960+몬스터 340=5300, 지출 2360+580, 순익 2360. jrank는 총수입과 일치하며 이후 더 낮은 월에도 유지되는지는 별도 확인 필요. 시설 일람 ‘수익’(js→js3)은 찐빵 #1 0→120, 여관 #1 900→960, 무기점 #1 1200→1360, 방어구점 #1 720→480, 빵 #1 840→680. 승급 직후 incR→incR6(휠로 아래 두 행 확인)은 같은 순서로 420·2040·1840·400·1040 G, 꽃 가게 #1 420 G, 무기점 #2 960 G. 일람 수익을 월간 시설 총수입이나 방문당 고정액으로 해석할 근거는 없다.

  w19 ‘신청하다’ → w20 ‘랭크업하기!’로 변경. (640,592)는 시설 설명을 열었고 닫은 뒤 (625,606)에서 성공. rr2~5 촌장님 딸 축하·수상식 안내 → rr6~8 왕궁 → rr9~14 금별 1개와 ‘★1로 랭크업했습니다!’·만세 → rr15~16 축하 이벤트 → giftR1~4 마을협회 대신이 1성 칭호와 시설·이벤트 추가 안내 → awarda 배치변경 해금. beforeRank→rr14→visitorrank 모두 10690 G·24pt·인기 302, 관측 차감 없음. +25는 앞선 군단 보상. 이어 전사 오 랑캐 방문(visitor), townR 모험가 5명. 승급과 방문의 인과는 미확정. buildR 배치변경 300 G는 사용 가격, genR·foodR 새 상업시설 행 없음. manR NEW→evR 그림 전시회 40pt, saveR 완료.

  visitorrank: 금별 1+파란 별 4, ★2는 다음 목표(인기 302/800, 시설 7/10, 주거 0/4, 퀘스트 5/12 모두 ×). townR 이벤트 개최 누계 5 유지. 기존 웹 로직을 브라우저에서 w20 수치로 checkRank 1회 실행하면 rank 1→2는 목표 번호와 맞지만 eventsHeld 5→0은 누계와 다르다. 포트 미수정, 기존 검증 통과와 실기 일치는 별개.

  5월 3주 11410 G에서 모두의 모험통신 ‘첫 칭호를 얻다’ 3페이지(w21m17·20·23·26). 이후 2주간 ★2 조건창에서는 월간·개최가 사라져 —로 표기(0이 아님). 5월 4주 자동 판독이 대화 10회 제한에 걸렸지만 마지막 입력으로 열린 랭크창을 currentR로 회수. 재시작 없이 22회 전환.

- R47b (웹 포트, 신규 실기 관측 없음): rank는 다음 목표. rankUp/checkRank에서 개최 누계를 보존하고 첫 칭호 주차와 배치변경·그림 전시회 해금 여부를 기록한다. rr2~5 원문이 없어 축하·수상식 안내는 임시 요약. __set 브라우저 검사에서 신청하다→랭크업하기! 클릭, rank 2와 비용 0, 안내 닫기, ★2 조건 302/800·7/10·0/4·5/12 및 월간·개최 —, 패널 닫기를 확인했다.

- 코덱 바디 #4: tools/savebody.py로 dv7/R40/R45 고정 8 B XOR 및 짝수 LSB CRC(복원 [8,EOF), BE64 저장) 27/27 확인(고유 18). 8 B 타입 가설 0/162, 포인트 미확정. 두 저장소에서 이름 길이·본문 확인, v2 이름 초과 청크 보존으로 직접 왕복 2/6→6/6. CODEC.md Body audit 참조.

- R49 (2026-12-17, jetson4 :97, ~/work/dv-rebuild/r49/run 격리, 원본 세이브 SHA-256 9/9 불변): 마을 이름 한글 13·14자(39·42 B)는 결정·저장 성공. 15·20·30·40자(45·60·90·120 B)는 필드에 전부 들어가지만 결정에서 거부(‘내용을 짧게 해 주십시오.’ 또는 편집창 복귀). 접두사로 잘라 저장하지 않는다. 거부 후 뒤로→저장→재실행→마을 정보는 기존 ‘모험 마을’. 14자+A(43 B)도 거부, ASCII A 15자는 허용하고 B 28자는 거부해 공통 바이트 상한은 아니다. /home/rokey/rea-target/r49/{13,14,15,20,30,40}/ 화면 및 check.py: R40 XOR 후 0000 전체에서 ‘가나다’는 성공 두 건만 0xD2, 0002@0x448과 일치. 입력창 폭과 재로드 별 아이콘이 끝 글자를 가려 화면만으로 잘림을 판정하지 않았다. 포트는 CAPTURED_VILLAGE_HANGUL=14, 초과 시 결정 거부·기존 값 보존. 그 밖의 혼합·타 문자 24 B 예산과 영웅 24 B 컷은 포트 규칙. Chrome browser.mjs에서 결정 클릭·저장 직렬화 왕복 확인, 33/33 및 회귀·fixture 통과.

- 코덱 #6 (호스트 Ghidra, CODEC.md): RecordStore 파일당 CRC 1개(복호화 [0,8) BE64, [8,EOF) 짝수 비트 CRC), Property 5종 재귀 파싱 20/20 EOF 일치(14종). 자금 BE64@1060, 날짜 BE32@992/996/1000(+1), binary[21] 시작 U에서 포인트/인기/현재 별 +0/+4/+28. dv7 0001 ↔ R47 0001: 1/6/1 6110G 인기70 ↔ 2/5/3 10690G 인기302. R49 0003 ↔ R47 0001 별 0→1; R49 0003은 R47 base보다 한 주 전이라 동일 시점 아님. v2 논리 행과 디스크 형식은 별개. 전체 객체 복원 근거가 없어 포트·스냅샷 유지.

- R51 (15/30 weeks, prior run report; ~/rea-target/r50/): 입주모집 100 G alone left 주거 unchanged; 선물 → 만족도 35 → 입주비 1,000 G gave 0→1. Each clear +1 quest; 구덩이 EXP 15 / 인기 +20, 보스 EXP 50 / 인기 +50. ★2 target: 인기 498/800, 시설 10/10 ✓, 주거 1/4, 퀘스트 9/12. Cross-check: homeR.png and forest3.png show Y2 Nov W2, 498 and 수상한 숲 departure, not completion.

- R51b (prior report, ~/rea-target/r52/, 359 files; +12 weeks → 3년 2월 2주): 입주비 1,000 G → 1,500 G (고정값 아님), 이풍작 만족도 45 확보. 수상한 숲 원정 조작 중 취소 → 인기 −10. 이후 몬스터 무리 퇴치 → 동굴 탐험 → 몬스터 무리 퇴치 완료. 퀘스트 9→10→12 추정(마지막 랭크 패널 미확인), 주거 1→2/4, 인기 498→669/800, 시설 10/10.
- R51c (prior report, ~/rea-target/r51c/, 3년 4월 1주 정지): 시작 랭크 패널 인기 669/800 · 시설 10/10 ✓ · 주거 2/4 · 퀘스트 12/12 ✓ (퀘스트 충족). 이풍작 입주비 1,500 G 지불 완료(주거 3은 패널 재확인 필요), 금강산 만족도 30 확보(다음 입주 후보). 도중 인기 732 관측, 그림 전시회 인기 +20 확인(원정비 없음). ★2 미달성, 남은 조건 추정 주거 +1 · 인기 +48–68.
- R51d (이전 보고, ~/rea-target/r51c-finish/): 3년 6월 1주 금강산 만족도 38 → 입주비 1,500 G 지불 → 주거 4/4 거주지 완성 확인. 인기 778에서 그림 전시회 +20 확인. 이후 청소 활동 진행 중 한도 종료(★2 승급 버튼 상태 미확인). 원정 취소 없음. pop.jpg의 인기 808(+30 표기)은 전시회 단독 증가량이 아님.

- R51e (실기, ~/rea-target/r51e-rank/, 3년 6월 1주): pre.png 인기 808/800 · 시설 10/10 · 주거 4/4 · 퀘스트 12/12 모두 충족 → 랭크업하기! 원정 취소·추가 전시회 없음. 촌장님 딸 “축하합니다. 마을 랭크업 조건이 달성되었습니다!!” → “자 수상식 회장에 가볼까요!!” → 별 전달 “아싸!” → 금별 1→2 “★2로 랭크업했습니다!” → “만세” → “모험 마을의 랭크업에 모두가 매우 기뻐합니다!!” (uphold, c1–c7, stars, c8–c13). 1,126 G·135pt 그대로. return.png 웨이트 트레이닝 추가·새 시설 입고(이름 미표시). 마을협회 대신 “안녕하세요.” → “눈부신 발전에 감동했습니다!!” → “모험 마을에 2성의 칭호를 드립니다. 새로운 시설과 이벤트가 추가되니 마을 발전에 힘써 주세요.” → “기념으로 이것을 받아 주세요!!” → “여기요”, 마법 단지 도입 실행 가능(gift.png). post.png 및 보상 후 persist.png에서 금별 2개와 ★3 조건 재확인: 마을 인기 808/1,500 × · 월간 수입 7,340/35,000 G × · 이벤트 개최 횟수 15/15 ○ · 레스토랑(을)를 건설 ×. 세션 내 재열람이며 재시작 검증 아님.
- R52a (jetson4 :97, ~/rea-target/dungeon-village/r52-play/, 3년 6월 1–2주): ★2 유지 세션. 건설 설비→일반→음식→설비 순환(build/sb/general/food/next), 설비 스크롤바 하단에서 튤립, 일반 마지막 검술 도장. 음식은 처음 2종뿐. Lv.3 펌프킨 상회 시설 구입 6번째 레스토랑 NEW 120pt(fac/f1/f2/rbuy) → 135→15pt, 1,426 G 불변(bought) → 음식 3행 1,000 G(rf) → 1채 시공 426 G(confirm), 같은 자리 중복은 거절(pay). rank1 × → 공사 중 rankbuilt ○, 인기 808·월간 7,340 G 불변. 마을 정보(ledger) 주거 4·시설 11·퀘스트 12·개최 15, 시설 수입 일람(inc2) 레스토랑 #1 0 G. NEW는 이 세션의 표식으로 승급 단독 해금 근거가 아님.
- R52b (ev/ev2, 여름 1 남음): 바베큐 파티 40·마라톤 대회 60 뒤 NEW 다 함께 훈련 60·웨이트 트레이닝 60·순찰 활동 30·마법 단지 도입 100pt. 모두 가격 표시, ○ 표시는 보이지 않음. 다 함께 훈련 안내(t3), 순찰 활동 알림(l3) 별도 관찰. 웨이트·단지는 건설 행이 아님.
- R52c (같은 세션, 3년 6월 1주→11월 1주, 20회 전환): 매주 첫 랭크 표본(start, rank1, w02–w20). 월간은 랭크 수입. 주거/퀘스트는 메뉴·마을 정보에서 직접 읽은 주만 기재(— 미판독, 0 아님). 같은 주 추가 표본은 아래 참조. sav.png에서 게임 세이브 완료 확인, 재시작하지 않음.

  | 전환 | 월/주 | 자금 G | 월간 G | 인기 | 주거 | 퀘스트 클리어 |
  |---:|---|---:|---:|---:|---:|---:|
  | 0 | 6/1 | 1126 | 7340 | 808 | — | — |
  | 1 | 6/2 | 1426 | 7340 | 808 | 4 | 12 |
  | 2 | 6/3 | 1420 | 7340 | 828 | 4 | — |
  | 3 | 6/4 | 1420 | 7340 | 829 | 4 | — |
  | 4 | 7/1 | -1918 | 7340 | 849 | — | — |
  | 5 | 7/2 | 601 | 7340 | 849 | — | — |
  | 6 | 7/3 | 3678 | 7340 | 850 | — | — |
  | 7 | 7/4 | 4578 | 7340 | 850 | 4 | 13 |
  | 8 | 8/1 | -1113 | 7340 | 851 | — | — |
  | 9 | 8/2 | 1281 | 7340 | 851 | — | — |
  | 10 | 8/3 | 3706 | 7340 | 876 | — | — |
  | 11 | 8/4 | 6357 | 7340 | 877 | — | — |
  | 12 | 9/1 | 4118 | 9001 | 877 | 4 | 14 |
  | 13 | 9/2 | 4730 | 9001 | 943 | — | — |
  | 14 | 9/3 | 6635 | 9001 | 945 | — | — |
  | 15 | 9/4 | 10425 | 9001 | 951 | — | — |
  | 16 | 10/1 | 6665 | 9001 | 951 | — | — |
  | 17 | 10/2 | 8710 | 9001 | 951 | — | — |
  | 18 | 10/3 | 10405 | 9001 | 951 | — | — |
  | 19 | 10/4 | 13055 | 9001 | 952 | — | — |
  | 20 | 11/1 | 10140 | 9001 | 954 | 4 | 14 |

- R52d (퀘스트): 6월 4주 구덩이 탐험 EXP 20·인기 +20(now/win2), 다음 주 849. 7월 4주 몬스터 파티를 퇴치 2,500 G(4,578→2,078), 4인 출발(quests/party2/team/go) → 8월 2주 EXP 52·인기 +25, 처치 0/4/2/1(w10m14/20/23) → 다음 주 876. 보스 지도 분기와 다섯 번째 입주 비용·상한은 미확인.
- R52e (가을 이벤트): 9월 1주 전시회 40pt +20, 청소 활동 20pt +10, 순찰 활동 30pt +15(autumn/art3/art4/clean3/more/patrol2). 91→51→31→1pt, 인기 877→922(+45 표기, dojo), 이후 test12에서 923·개최 18회. 강 철갑 방문(steel)은 입주 판정 아님.
- R52f (검술 도장과 수익): 9월 1주 4,455→3,655 G 시공 후 통로 경고(do4/do5), 배치변경 4,330→4,030 G(move1), 9월 2주 개관 소식(w14m44/47). 시설 수입 일람 레스토랑 #1 6/2·7/4·9/1·11/1 각각 0·360·480·0 G, 검술 도장 #1 11/1 1,140 G(inc2/inc7/inc12/inc20). 월간 장부 시설 수입은 9/1 337 G·11/1 0 G(cash12/cash20), 두 주 모두 랭크 9,001 G. 시설별 표시를 월간 기여액으로 환산할 근거 없음. 최종 info20 모험가 8·주거 4·시설 12·퀘스트 14·개최 18, w20 레스토랑 ○, 73pt.
