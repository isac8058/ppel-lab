# PPEL Quest (game view)

Three.js r187 browser game, vendored in `vendor/` (no CDN, no build step).
Development files (playtest, Blender model scripts, briefs and build reports) are in `_dev/`; the working copy was `D:\render\ppel_quest_1219` on the Dell PC.
Research videos are read from `../Video/research/v8/` (set in `src/config.js`).
Spellbook data (journal, year, IF, DOI) is `data_spellbooks_r3.json`, copied from the homepage paper list.
Helper assignment is `src/data/helpers.js`.

## 5회차 (v2026.12.19-4)

1. 타격감, 후처리 그래픽, 검 다섯 단계 모델과 강화 연출, 필살기 만화 연출, 콤보와 완벽 회피와 보스 경직과 보물 상자, 입문 평가와 입문 증서, 마지막 연락처 장면.
2. 음악 assets/music 다섯 곡은 ACE Music V1 Flash로 만들었다. 첫 화면 선택 창의 테마 두 곡은 저장소 assets/quest/theme-game.mp3, theme-classic.mp3.
3. 그림 assets/art 다섯 장은 GPT 이미지 생성으로 만들어 webp로 줄였다. 원본 png는 저장소에 넣지 않았다.
4. 첫 땅 벽 통과는 길을 막는 적이 남아 있으면 경기장 문을 지날 수 없게 고쳤다. 자세한 것은 _dev/report_r5.md.

## 6회차 (v2026.12.20-1)

1. 메모리 마법서를 Swarali Joshi의 Advanced Composites and Hybrid Materials 2026 논문(CuO 복합 멤리스터, doi 10.1007/s42114-026-02184-w)으로 바꿨다. 이 논문의 연구 영상은 아직 없어 메모리 영상(memory)을 메모리 땅 연구 영상으로 표시해 쓴다.
2. 모든 땅의 산, 바위, 절벽 충돌과 카메라 충돌, 카메라가 당겨질 때 위로 올라가기와 용사 반투명.
3. 필살기 연타(보통 4타, 강한 판 8타), 위치 효과음(PannerNode HRTF), 오래 남는 검 궤적, 공격 예고, 피격 피해 증가, 막기와 패링(최대 HP 12 % 회복, 반격 2.5배).
4. 캐릭터 11명을 GPT 이미지 생성 설정 그림을 보고 Blender로 다시 만들었다. 얼굴 아틀라스는 assets/art/faces.webp. 자세한 것은 _dev/report_r6.md, report_r6b.md, report_r6c.md.

## 7회차 (v2026.12.20-4)

1. 사람 인물 11명을 3D 모델에서 손그림 카툰으로 바꿨다. 카메라를 향하는 평면 위에서 부위를 움직이는 컷아웃 방식이고(src/cutout.js), 그림은 assets/art/cast의 webp와 같은 이름의 좌표 json이다. 몬스터, 보스, 검은 3D 그대로다.
2. 임수만 교수를 40대 남성으로 다시 그렸다(교수님 지시). 짧은 검은 머리에 관자놀이가 조금 희고, 둥근 안경, 짧은 콧수염, 청록색 코트와 바지.
3. 설정 그림, 표정 그림, 연구실과 마법 기합 그림 24장은 Codex 내장 이미지 생성으로 만들었다. 대화창 얼굴, 첫 장면, 마법 기합 그림도 바꿨다.
4. 인물 GLB 11개는 assets/models에 남겨 두었지만 게임에서 받지 않는다. 자세한 것은 _dev/report_r7.md.

## 6회차 움직임 보완 (v2026.12.20-5)

1. 걸음과 달리기를 이동 거리에 맞춘 보폭으로 고쳐 발이 미끄러지거나 벌어지지 않게 했다(인물 11명).
2. 세 번 베기를 용사가 보는 앞쪽에서 휘두르고, 궤적과 공격 범위와 적중 불꽃을 같은 자리에 맞췄다.
3. 막기와 패링을 없애고 완벽 회피(닿기 직전 0.2초, 휴대폰 0.25초)에 최대 HP 5 % 회복을 붙였다. 자세한 것은 _dev/report_r6d.md.

## 6회차 움직임 전면 보완 (v2026.12.20-6)

1. 구르기를 공중제비가 아니라 웅크려 구르는 모습으로 고쳤다(src/roll.js). 길이와 무적 시간은 그대로다.
2. 보스전마다 졸개가 세 번(시작 3초 뒤, 보스 HP 66 %와 33 %) 나오고, 필살기 한 번에 범위 안의 졸개가 모두 쓰러진다. 필살기는 전투 20초에 차고, 찬 뒤 8초와 16초를 더 들고 있으면 2단계(1.5배, 10타)와 3단계(2배, 12타)가 된다.
3. 사람 인물 11명을 보이지 않는 3D 뼈대로 움직이게 바꿨다(src/skeleton.js). 걷기와 달리기, 평소 대기, 맞기, 시전, 쓰러짐을 새로 만들고 적과 보스의 예비 동작과 이동도 다듬었다(src/creature.js).
4. 적이 8 m 안에 있으면 용사가 발을 벌려 몸을 낮추고 앞으로 숙인 채 검을 들어 겨눈다(교수님 지시). 세 번 베기는 발을 내디디며 온몸이 함께 나가고, 달릴 때는 검을 뒤로 비스듬히 끈다. 자세한 것은 _dev/report_r6e.md, report_r6f.md, report_r6g.md, report_r6h.md.

## 8회차 보스 유형과 최종 보스 (v2026.12.20-7)

1. 다섯 땅의 보스를 유형별로 나눴다. 산화 마왕은 파워형, 망각 골렘은 방어형, 은폐 안개 정령은 교란형, 잡음 망령은 원거리형, 단선 대마왕은 스피드형이다. 모델을 새로 만들었고(src/bosses) 보스가 나올 때 이름과 유형과 한 줄 안내가 뜬다.
2. 다섯 땅을 되찾으면 마을의 신세계의 문에서 최종 보스 열화의 군주와 싸운다(src/seals.js, src/arena.js). 인장 다섯 개(산화, 망각, 은폐, 잡음, 단선)를 각각 맞는 마법으로 깨야 피해가 들어간다. 첫 인장 뒤의 순서는 판마다 섞인다.
3. 영상을 보지 않아도 끝까지 갈 수 있다. 영상을 본 마법으로 인장을 깨면 그 칸 체력이 150 더 깎인다.
4. 보스를 잡는 순간과 엔딩의 소리를 차례로 하나씩 나게 정리했다(src/audio.js).
5. 쓰지 않는 인물 GLB 11개를 지웠다. 자세한 것은 _dev/report_r8.md, report_r8b.md.
