---
name: verify
description: PPEL 홈페이지(index.html)와 퀘스트 게임(quest/), Ink Runner(game.html)를 고친 뒤 끝났다고 말하기 전에 돌리는 점검. 화면, 스타일, 스크립트, 게임, 이미지, 영상 경로를 바꿨으면 반드시 사용.
---

# 홈페이지와 게임 점검

고친 뒤 끝났다고 말하기 전에 아래 순서로 돌리고, 돌린 명령과 마지막 RESULT 줄을 그대로 보고에 붙인다.

1. 기본 점검. 저장소 맨 위 폴더에서 돌린다. 20초쯤 걸린다.
   ```
   node .claude/skills/verify/site-check.mjs --out <캡처 폴더>
   ```
   PC 화면, 움직임 줄이기 화면, 휴대폰 화면, 퀘스트 첫 화면을 열어 구역, 링크, 가로 넘침, 스크립트 오류, 빠진 파일, 빌드 도장을 보고, 움직임 줄이기 설정에서도 첫 화면이 움직이는지와 퀘스트 시작 버튼이 뜨는지 본다. 마지막 줄이 RESULT PASS여야 한다. Video 폴더를 받지 않은 사본에서만 --skip-video를 붙이고, 붙였다고 보고에 적는다.
2. 캡처를 직접 열어 본다. 스크립트가 통과해도 글자 겹침, 잘림, 빈 그림은 잡지 못한다. 고친 구역은 그 구역까지 내려간 캡처를 PC 폭과 휴대폰 폭으로 따로 찍어 고치기 전과 견준다.
3. 바꾼 곳에 따라 더 본다.
   1. index.html과 assets/home은 빌드 결과물이라 여기서 손으로 고치지 않는다(CLAUDE.md). 새로 빌드해 넣은 판이면 한국어와 영어, 밝은 화면과 어두운 화면을 보고 빌드 도장(vYYYY.MM.DD-N)이 올라갔는지 본다.
   2. quest. 묶인 결과물이라 여기서 손으로 고치지 않는다(CLAUDE.md). 원본과 시험 도구는 연구실 PC에 있다. 새로 묶어 넣은 판이면 시작 단추(#story)를 눌러 바뀐 장면까지 실제로 들어가 보고, 연구실 PC에서 다섯 땅을 끝까지 돌린 결과를 PR에 적는다.
   3. game.html. `node tests/game-smoke.mjs`를 돌린다. 1분쯤 걸리고 마지막 줄이 SMOKE TEST PASSED여야 한다. 홈페이지의 게임 카드 두 장도 함께 본다.
4. tests 폴더의 equipment-smoke.mjs, design-polish.cjs, research-film-state.cjs, research-films-static.cjs, research-captions.cjs는 홈페이지가 새 구조로 바뀌기 전의 옛 화면을 읽으므로 돌리지 않는다. 2026-12-29 main(638079a)에서도 실패하며 새 고장이 아니다.
5. main에 병합하면 1분쯤 뒤 공개 홈페이지에 바로 나간다. 병합은 연구실 책임자가 그 PR을 승인한 뒤에만 한다.
6. 못 돌린 점검은 못 돌렸다고 적고 이유를 붙인다. 돌리지 않은 것을 통과로 적지 않는다.
