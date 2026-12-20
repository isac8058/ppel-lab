인물 11명의 모델과 표정을 새로 만들었고, 완주 시간과 휴대폰 성능을 포함해 6c 시험 기준을 모두 충족했습니다.

## 측정값

1. 시험용 상태 변경이나 장면 건너뛰기 없이 키보드로 진행한 봇이 379.14초에 완주했습니다. 기준은 390초입니다. 피격 5회, 패링 11회, 사망 0회입니다.
2. 첫 화면은 2,627,645바이트입니다. 첫 화면에서 캐릭터 모델과 얼굴 그림을 요청한 횟수는 0회입니다.
3. 전체 배포 파일은 16,701,498바이트입니다. 음악과 게임 그림을 포함했고 연구 영상과 제작 원본은 제외했습니다. 기준은 첫 화면 4.5 MB, 전체 18 MB입니다.
4. 첫 땅 보스와 30초씩 전투할 때 PC 화면은 평균 60.01 fps, 휴대폰 화면은 평균 58.50 fps였습니다. 휴대폰 기준은 45 fps입니다. PC의 Chromium 156에서 PC 화면은 1280 × 720, 휴대폰 화면은 390 × 844로 시험했습니다. 휴대폰 화면은 기기 픽셀 비율을 3으로 놓고 CPU를 4배 느리게 했습니다.
5. 마을과 다섯 땅의 고정 물체 3,467개를 16방향에서 밀었습니다. 55,472회 모두 통과했습니다. 카메라 표본 7,680개 중 지형 안에 들어간 표본은 0개입니다.
6. 불투명한 용사가 차지한 화면 높이는 PC 최대 32.85%, 휴대폰 최대 32.79%였습니다. 반투명으로 바뀌는 도중 점무늬로 비운 비율이 40% 미만인 표본까지 합치면 PC 최대 33.61%, 휴대폰 최대 33.64%였습니다. 35%를 넘은 표본은 0개입니다.
7. 콘솔 오류 0건, 처리되지 않은 예외 0건, 한국어 화면 문장부호 위반 0건입니다.
8. Blender 5.2.3에서 인물 11명의 모델을 검사했습니다. 오류와 경고는 모두 0건이었습니다. GLB 11개와 얼굴 그림을 별도 폴더에서 다시 만들었을 때 배포 파일과 바이트가 모두 같았습니다.

## 캐릭터별 삼각형 수와 용량

삼각형 수는 GLB의 각 메시에서 정점 인덱스 수를 3으로 나눠 더한 값입니다. 게임에서 따로 붙이는 검과 외곽선은 제외했습니다. 모델마다 꼭짓점 색을 담은 재질 한 개를 저장했습니다. 크기는 소품을 포함한 너비 × 깊이 × 높이 순서입니다.

<table>
<tr><th>인물</th><th>파일</th><th>삼각형 수</th><th>바이트</th><th>메시 수</th><th>크기 m</th></tr>
<tr><td>용사</td><td><a href=assets/models/hero.glb>hero.glb</a></td><td>17,902</td><td>410,944</td><td>8</td><td>1.266 × 1.172 × 2.240</td></tr>
<tr><td>현자</td><td><a href=assets/models/sage.glb>sage.glb</a></td><td>19,638</td><td>449,836</td><td>9</td><td>1.651 × 1.215 × 2.164</td></tr>
<tr><td>대장장이</td><td><a href=assets/models/smith.glb>smith.glb</a></td><td>18,494</td><td>424,548</td><td>9</td><td>1.349 × 1.418 × 2.366</td></tr>
<tr><td>안내 헬퍼</td><td><a href=assets/models/helper.glb>helper.glb</a></td><td>17,378</td><td>398,232</td><td>8</td><td>1.280 × 1.252 × 2.390</td></tr>
<tr><td>에너지</td><td><a href=assets/models/fellow0.glb>fellow0.glb</a></td><td>18,510</td><td>425,068</td><td>9</td><td>1.349 × 1.172 × 2.391</td></tr>
<tr><td>마을 안내</td><td><a href=assets/models/fellow1.glb>fellow1.glb</a></td><td>19,638</td><td>449,568</td><td>8</td><td>1.368 × 1.172 × 2.234</td></tr>
<tr><td>바이오센서</td><td><a href=assets/models/fellow2.glb>fellow2.glb</a></td><td>17,914</td><td>411,384</td><td>9</td><td>1.348 × 1.165 × 2.164</td></tr>
<tr><td>AI</td><td><a href=assets/models/fellow3.glb>fellow3.glb</a></td><td>19,294</td><td>441,168</td><td>8</td><td>1.346 × 1.136 × 2.190</td></tr>
<tr><td>벚꽃</td><td><a href=assets/models/fellow4.glb>fellow4.glb</a></td><td>18,726</td><td>430,336</td><td>9</td><td>1.456 × 1.172 × 2.384</td></tr>
<tr><td>메모리</td><td><a href=assets/models/fellow5.glb>fellow5.glb</a></td><td>19,618</td><td>449,252</td><td>8</td><td>1.476 × 1.173 × 2.167</td></tr>
<tr><td>잉크 보급</td><td><a href=assets/models/fellow6.glb>fellow6.glb</a></td><td>15,532</td><td>358,824</td><td>10</td><td>1.300 × 1.254 × 2.395</td></tr>
</table>

GLB 11개는 총 4,649,160바이트입니다. 가장 큰 파일은 현자 모델로 449,836바이트이며, 개별 상한은 900 KB입니다. 얼굴 아틀라스는 512 × 512 WebP 한 장으로 74,372바이트입니다.

## 설정 그림과 게임 모델

1. Codex 내장 이미지 생성 도구로 인물마다 한 장씩 총 11장을 만들었습니다. 한 장에 정면과 비스듬한 모습, 뒷모습과 웃는 얼굴을 담았습니다. [생성 문구](art_src/r6/gen/prompts.md)와 원본 PNG는 `art_src/r6/gen`에 두었습니다. 원본 이름은 위 표의 모델 이름과 같고 확장자는 `.png`입니다.
2. 용사는 [기존 설정 그림](art_src/r6/gem_hero_sheet.jpg)의 금발과 잎 머리핀, 푸른 망토와 흰 갑옷을 이어갔습니다. 게임에서는 강화 단계에 맞는 기존 검을 들고, 옷과 손 모양을 비교하는 화면에서는 검을 숨겼습니다.
3. 새 그림을 보며 Blender에서 머리 모양과 옷의 겹을 만들고, 회로 테두리와 잉크 소품을 붙였습니다. 헬퍼는 땅과 역할에 맞춰 머리색과 소품을 달리했습니다. 인물 사진은 모델 제작에 쓰지 않았습니다.
4. 얼굴은 생성 그림의 눈과 홍조를 참고해 캔버스에 그렸습니다. 눈동자 색은 인물마다 다릅니다. 표정 다섯 개는 같은 그림에서 UV 좌표를 옮겨 표시합니다. 약 4초 간격의 눈 깜빡임 두 번과 시전 및 피격 표정을 시험했습니다.
5. 짧은 거리의 그림자는 모델을 만들 때 꼭짓점 색에 넣었습니다. 게임에서는 빛의 방향에 따라 분홍빛 피부 그림자와 옷의 명암을 부드럽게 바꾸고, 머리카락에는 보는 각도에 따라 밝은 띠가 움직이게 했습니다. 잉크 보급 헬퍼의 후드는 머리카락과 분리해 천에 광택이 생기지 않게 했습니다.

## 캡처

6회차와 새 모델을 같은 구도와 조명으로 비교했습니다. 왼쪽이 6회차이고 오른쪽이 6c입니다.

![용사 비교](shots/r6c_compare_hero.png)

![헬퍼 비교](shots/r6c_compare_team.png)

1. [설정 그림 11장](shots/r6c_concepts.png) · [기존 설정 그림과 용사 모델](shots/r6c_vs_sheet.png)
2. [용사의 세 방향](shots/r6c_hero.png) · [표정 다섯 개](shots/r6c_faces.png) · [검을 든 모습](shots/r6c_blades.png)
3. [헬퍼 일곱 명](shots/r6c_team.png) · [헬퍼 뒷모습](shots/r6c_back.png) · [현자와 대장장이](shots/r6c_mentors.png) · [안내 헬퍼](shots/r6c_guide.png)
4. [달리기와 전투 동작](shots/r6c_motion.png) · [PC 마을](shots/r6c_pc_village.png) · [PC 전투](shots/r6c_pc_battle.png) · [PC 검 적중](shots/r6c_pc_swing.png)
5. [휴대폰 마을](shots/r6c_phone_village.png) · [휴대폰 전투](shots/r6c_phone_battle.png) · [휴대폰 검 적중](shots/r6c_phone_swing.png)

## 바꾼 파일

1. `tools/blender/chibi.py`에서 곡면과 머리카락을 만들고 관절의 회전 중심을 정합니다. `tools/blender/faces.js`에서 표정 다섯 개를 그립니다.
2. `assets/models`에 위 표의 GLB 11개를 저장하고 `assets/art/faces.webp`를 교체했습니다.
3. `src/portraits.js`에 인물용 재질과 외곽선을 추가했습니다. `src/player.js`에서 새 비율에 맞춰 관절과 표정을 조정했습니다.
4. `test/gallery.js`와 `test/r6c.py`에 인물별 촬영과 동작 검사를 추가했습니다. `test/r6.py`에 망토와 외곽선의 반투명 검사를 반영하고, 기존 6회차 인물 캡처를 덮어쓰지 않도록 했습니다. `test/playtest.py`에 6c 시험과 전체 18 MB 기준을 반영했습니다.
5. `art_src/r6/gen`에 설정 그림과 생성 문구를, `shots`에 위 캡처를 저장했습니다. [README.md](README.md)에 제작법과 시험 명령을 적었습니다.
