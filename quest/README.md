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
