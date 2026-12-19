# PPEL 퀘스트 3회차 제작 완료

**마법서 다섯 권을 모두 봉인한 상태에서 6분 17.92초에 여정을 마쳤습니다.** 자동 플레이 기준인 6분 30초를 통과했습니다. 쓰러진 횟수는 0회이며 최종 레벨은 11입니다.

[실행 안내](./README.md) · [제작 보고서와 캡처 50장](./report_r3.md) · [마을 화면](./shots/r3_pc_village.png) · [휴대폰 화면](./shots/r3_phone_buttons.png) · [끝 화면](./shots/r3_pc_ending.png)

게임을 열려면 작업 폴더에서 아래 명령을 실행한 뒤 [한국어 게임](http://127.0.0.2:8765/?lang=ko)을 엽니다.

```powershell
D:\Python312\python.exe test/serve.py
```

## 1. 추가하거나 수정한 파일

기존 폴더 구성을 유지하고 지역 자료와 영상 시청 기록 등을 별도 파일로 나눴습니다.

1. `src/config.js` · 영상 경로와 홈페이지 주소, 연락처, 기본 언어 설정
2. `src/data/regions.js` · 다섯 지역의 배치와 적 구성, 보스 체력
3. `src/data/strings.js` · 지정한 한국어 대사와 영어 대사
4. `src/main.js` · 지역 이동과 입력 처리, 게임 시계
5. `src/world.js` · 지역별 지형과 회복 연출
6. `src/life.js` · 주민과 도우미 로봇, AI 정령과 길 안내
7. `src/player.js` · 새 모델과 검 장착, 레벨 상한 12
8. `src/enemies.js` · 보스별 공격 세 가지와 바닥 경고
9. `src/combat.js` · 연속 공격과 치명타, 입구 부활
10. `src/items.js` · 정본의 마법서와 IF 합계, 검 강화
11. `src/magic.js` · 다섯 마법의 공식과 효과
12. `src/watch.js` · 실제 영상 재생 구간과 봉인 해제
13. `src/quests.js` · 성소와 차원문, 마지막 교수 대화
14. `src/save.js` · 진행 상황과 시청 기록 저장
15. `src/ui.js` · 시작 화면과 마법서, 가방과 끝 화면
16. `src/icons.js` · 마법과 자물쇠 그림
17. `src/game.css` · PC와 휴대폰 화면 배치
18. `src/audio.js` · 봉인 해제 효과음
19. `assets/sfx/kenney-digital-powerup3.ogg` · 지정된 CC0 음원에서 가져온 효과음
20. `tools/blender/cast.py` · 기존 모델 제작 함수 재사용
21. `tools/blender/regions.py` · 새 모델 아홉 개 제작
22. `test/serve.py` · 영상 구간 요청을 지원하는 로컬 서버
23. `test/playtest.py` · 실제 입력 시간 시험과 영상 시험, 두 화면 자동 검사
24. [README.md](./README.md) · 실행 방법과 조작법, 홈페이지 연결 방법
25. [report_r3.md](./report_r3.md) · 변경 사항과 시험 출력 전문, 캡처별 설명

`data_spellbooks_r3.json`은 원본 그대로 유지했습니다. 이전 마법서 자료와 축전 방패는 게임에서 불러오지 않습니다.

## 2. 모델 제작 방법

Blender 5.2.3 LTS에서 기존 캐릭터와 같은 로우폴리 방식으로 새 GLB 아홉 개를 만들었습니다. 꼭짓점에 색을 넣고 움직이는 부위의 회전 중심을 나눴습니다. 각 모델은 재질 하나를 사용합니다.

1. `mxene.glb` · 짙은 청록색 MXene 검
2. `helper.glb` · 물을 주고 짐을 나르는 도우미 로봇
3. `drone.glb` · 잡음 드론
4. `mushroom.glb` · 독안개 버섯
5. `wolf.glb` · 단선 늑대
6. `golem.glb` · 망각 골렘
7. `mist.glb` · 독안개 정령
8. `wraith.glb` · 잡음 망령
9. `tyrant.glb` · 단선 대마왕

지형과 인쇄 회로, 반응하는 꽃과 버섯, AI 정령의 안내선은 three.js r187에서 그립니다. 지역을 처음 방문할 때 지형을 만들고 다시 방문하면 재사용합니다.

보스를 물리치면 4초 동안 회로에 불이 들어오고 식물의 색이 돌아옵니다. 도우미 로봇과 귀환 차원문도 나타납니다.

## 3. 자동 시험 명령과 출력 전문

### 시간 시험

순간 이동이나 경험치 지급, 재료 지급, 보스 체력 변경 없이 실제 키 입력과 게임의 차원문으로 진행했습니다. 영상은 재생하지 않았습니다.

```powershell
$env:PPEL_TEST_PORT='8787'
D:\Python312\python.exe -u test/playtest.py timing
```

```text
Chromium 156.0.8078.4
pc 1280x720 DPR 1
village 4.38 s
energy 70.83 s including boss 40.67 s level 3
memory 71.48 s including boss 40.62 s level 5
biosensor 71.27 s including boss 40.35 s level 7
ai 70.85 s including boss 40.01 s level 9
harvest 89.10 s including boss 60.99 s level 11
final return dialogue 0.01 s
total 377.92 s limit 390 s game clock 377.87 s deaths 0
pc peak draws 128
pc Korean punctuation 0
pc console errors 0 uncaught 0
ANGLE (NVIDIA, NVIDIA GeForce RTX 5080 (0x00002C02) Direct3D11 vs_5_0 ps_5_0, D3D11)
normal URL test API absent
initial bytes 3775818
total bytes without MP4 5157351
PASS
```

**구간별 소요 시간**

지역 시간에는 해당 보스전이 포함됩니다.

1. 마을과 교수 만남 4.38초
2. 유연 에너지 70.83초 · 부식 마왕 40.67초
3. 인쇄형 메모리 71.48초 · 망각 골렘 40.62초
4. 바이오센서 71.27초 · 독안개 정령 40.35초
5. AI 70.85초 · 잡음 망령 40.01초
6. 에너지 하베스팅 89.10초 · 단선 대마왕 60.99초
7. 마지막 귀환 후 교수 대화 0.01초

전체 377.92초로 기준보다 12.08초 빨랐습니다. 일반 적 25마리와 보스 다섯을 물리쳤습니다.

### 영상과 PC 및 휴대폰 화면 시험

```powershell
$env:PPEL_TEST_PORT='8765'
D:\Python312\python.exe -u test/playtest.py fps phone film
```

```text
Chromium 156.0.8078.4
film 1280x720 DPR 1
film seek to 64.80 s stayed sealed
film 1x 66.00 s ended clock paused unlock saved arrow 8 to 25 expected 25
film peak draws 120
film Korean punctuation 0
film console errors 0 uncaught 0
fps 1280x720 DPR 1
fps Lv 10 sealed [26, 0, 0, 25, 40] expected [26, 0, 0.0, 25, 40] IF 0.0
fps Lv 10 unsealed [83, 23, 39.5, 65, 107] expected [83, 23, 39.5, 65, 107] IF 85.0
fps MP cooldown crit x2 revive gold cap 12 OK
fps village 10s 60.00 fps draws 120
fps energy 10s 60.00 fps draws 54
fps memory 10s 60.00 fps draws 57
fps biosensor 10s 60.00 fps draws 55
fps ai 10s 60.00 fps draws 55
fps harvest 10s 60.00 fps draws 63
fps five books KO EN posters DOI tracks resume OK
fps peak draws 120
fps Korean punctuation 0
fps console errors 0 uncaught 0
phone 390x844 DPR 3
phone Lv 10 sealed [26, 0, 0, 25, 40] expected [26, 0, 0.0, 25, 40] IF 0.0
phone Lv 10 unsealed [83, 23, 39.5, 65, 107] expected [83, 23, 39.5, 65, 107] IF 85.0
phone MP cooldown crit x2 revive gold cap 12 OK
phone village 10s 60.00 fps draws 96
phone energy 10s 60.00 fps draws 54
phone memory 10s 60.00 fps draws 57
phone biosensor 10s 60.00 fps draws 55
phone ai 10s 60.00 fps draws 55
phone harvest 10s 60.00 fps draws 63
phone five books KO EN posters DOI tracks resume OK
phone peak draws 99
phone Korean punctuation 0
phone console errors 0 uncaught 0
ANGLE (NVIDIA, NVIDIA GeForce RTX 5080 (0x00002C02) Direct3D11 vs_5_0 ps_5_0, D3D11)
normal URL test API absent
initial bytes 3775818
total bytes without MP4 5157351
PASS
```

**다섯 마법의 공식 비교**

레벨 10에서 두 화면 모두 실제 수치가 공식과 일치했습니다. 앞 숫자는 봉인 상태이며 뒤 숫자는 해방 상태입니다.

1. 전하 화살 피해 26 → 83
2. 기억 되감기 추가 회복량 0 → 23
3. 감지의 눈 치명타 확률 0% → 39.5% · 치명타 피해 2배
4. 예측 유도탄 한 발 피해 25 → 65
5. 마찰 번개 피해 40 → 107

**영상 시청 시험**

첫 영상의 재생 위치를 64.80초로 옮겨 끝냈을 때 봉인이 유지됐습니다. 66초 영상을 정상 속도로 끝까지 재생하자 마법력 21.8이 해방됐습니다.

레벨 1에서 녹 슬라임에게 가한 전하 화살 피해가 8에서 25로 올랐습니다. 영상 재생 중에는 게임 시계가 멈췄고 이어 하기에서도 시청 기록이 유지됐습니다.

별도 저장 기록을 사용한 일반 주소 시험에서는 끝 화면 합계 85.0과 다시 하기 초기화도 확인했습니다.

## 4. 성능과 내려받기 크기

**PC와 휴대폰 화면 모두 마을과 다섯 지역에서 10초 평균 60.00 fps**를 기록했습니다.

각 장소의 측정 중 최대 그리기 호출 수입니다.

1. 마을 · PC 120회 · 휴대폰 화면 96회
2. 유연 에너지 · 두 화면 각 54회
3. 인쇄형 메모리 · 두 화면 각 57회
4. 바이오센서 · 두 화면 각 55회
5. AI · 두 화면 각 55회
6. 에너지 하베스팅 · 두 화면 각 63회

전투를 포함한 PC 시간 시험에서는 최대 128회였습니다.

· 첫 내려받기 **3.78 MB** · 기준 5 MB 이하

· 전체 **5.16 MB** · MP4 제외 · 기준 10 MB 이하

· 한국어 문장부호 검사 **0건**

· 콘솔 오류 **0건**

· 처리되지 않은 예외 **0건**

휴대폰 시험은 RTX 5080 PC의 Chromium에서 390 × 844 화면과 기기 배율 3, 터치 입력을 모사했습니다. 실제 휴대폰의 성능은 별도로 측정하지 않았습니다.

## 5. 캡처 목록과 확인 내용

`shots/r3_`로 시작하는 **50장을 직접 열어 확인했습니다.** 글자 겹침과 잘림, 빈 화면은 발견되지 않았습니다. 휴대폰 조작부의 겹침은 좌표로도 검사했습니다.

### 마을과 진행 화면

1. [시작 화면](./shots/r3_pc_title.png) · 약 10분 안내와 일반 홈페이지 버튼
2. [교수 대화](./shots/r3_pc_professor.png) · 첫 마법서 설명
3. [마법서 획득](./shots/r3_pc_acquired.png) · 전설 등급과 마법력 21.8
4. [마을](./shots/r3_pc_village.png) · 도우미 로봇과 AI 정령
5. [지역 선택](./shots/r3_pc_map.png) · 마을 둘레의 다섯 지역과 잠금 표시
6. [검 강화](./shots/r3_pc_mxene.png) · MXene 검과 공격력 증가
7. [가방](./shots/r3_pc_bag.png) · 마법서 다섯 칸과 봉인 상태
8. [끝 화면](./shots/r3_pc_ending.png) · 걸린 시간과 마법력 합계, 버튼 세 개

### 다섯 지역

1. 유연 에너지 · [회복 전](./shots/r3_pc_1_before.png) · [부식 마왕](./shots/r3_pc_1_boss.png) · [회복 뒤](./shots/r3_pc_1_after.png) · 가을 숲과 전극 기둥
2. 인쇄형 메모리 · [회복 전](./shots/r3_pc_2_before.png) · [망각 골렘](./shots/r3_pc_2_boss.png) · [회복 뒤](./shots/r3_pc_2_after.png) · 동굴의 결정과 격자 공격
3. 바이오센서 · [회복 전](./shots/r3_pc_3_before.png) · [독안개 정령](./shots/r3_pc_3_boss.png) · [회복 뒤](./shots/r3_pc_3_after.png) · 호수 안개와 초록빛 나무
4. AI · [회복 전](./shots/r3_pc_4_before.png) · [잡음 망령](./shots/r3_pc_4_boss.png) · [회복 뒤](./shots/r3_pc_4_after.png) · 신호 구슬과 돌탑의 회로
5. 에너지 하베스팅 · [회복 전](./shots/r3_pc_5_before.png) · [단선 대마왕](./shots/r3_pc_5_boss.png) · [회복 뒤](./shots/r3_pc_5_after.png) · 벚꽃과 귀환 차원문

### 마법서 다섯 권

1. [전하 화살](./shots/r3_pc_book1.png) · 전설 21.8
2. [기억 되감기](./shots/r3_pc_book2.png) · 희귀 11.6
3. [감지의 눈](./shots/r3_pc_book3.png) · 영웅 15.8
4. [예측 유도탄](./shots/r3_pc_book4.png) · 영웅 19.0
5. [마찰 번개](./shots/r3_pc_book5.png) · 영웅 16.8

### 영상과 휴대폰

1. [영상 재생](./shots/r3_film_playing.png) · 연구 영상과 자막
2. [봉인 해제](./shots/r3_film_unlocked.png) · 마법력 21.8
3. [이어 하기](./shots/r3_film_saved.png) · 저장된 마법력 합계
4. [휴대폰 마법 버튼](./shots/r3_phone_buttons.png) · 마법 다섯 개와 공격, 구르기 버튼 배치
5. [휴대폰 보스전](./shots/r3_phone_boss.png) · 공격 경고와 AI 정령 안내
6. [휴대폰 가방](./shots/r3_phone_bag.png) · 두 열로 배치한 다섯 권
7. [휴대폰 끝 화면](./shots/r3_phone_end.png) · 세로로 배치한 버튼

나머지 휴대폰 화면과 지역별 성능 시험 캡처를 포함한 50장의 파일명과 개별 설명은 [보고서 5항](./report_r3.md)에 적었습니다.

## 6. 브리프와 다르게 정한 내용과 시험 범위

1. 마을은 처음 방문한 사람이 대사를 읽고 조작을 익힐 시간을 고려했습니다. 봇은 대사를 바로 넘겨 4.38초가 걸렸습니다. 전체 10분까지 3분 42.08초가 남습니다. 처음 하는 사람의 실제 소요 시간은 별도로 측정하지 않았습니다.
2. 단선 대마왕은 다섯 번째 지역의 마지막 투기장에 배치했습니다. 보스 HP는 지역 순서대로 1640, 3060, 4540, 6320, 12460으로 정했습니다.
3. 지역마다 일반 적 다섯 마리와 보스를 물리치면 두 레벨이 오릅니다. 보스 재료는 자동으로 줍고 대장장이에게 한 번 말을 걸면 검을 강화합니다.
4. 두 화면의 빠른 시험에서는 위치와 보스 HP를 조정했습니다. 시간 시험과 실제 영상 시험에서는 진행 수치와 위치를 바꾸지 않았습니다.
5. 이전 판의 둘째 마법서와 검 단계가 달라 저장 키를 `ppel.quest.v3`로 분리했습니다. 이전 기록은 보존했습니다.
6. 기본 서버의 영상 구간 요청 문제를 해결하기 위해 `test/serve.py`를 추가했습니다. 최종 시험에서 막힌 명령은 없습니다.

홈페이지 저장소와 첫 방문 선택 화면은 변경하지 않았습니다. `homeUrl`은 `../index.html?view=classic`이며 `contactUrl`은 비워 두었습니다.

홈페이지의 `quest/`에 넣을 때는 `src/config.js`의 `videoBase`에 `../Video/research/v8/`을 지정하면 됩니다.

## 7. 다음 지역을 더할 때 고칠 파일과 데이터 형식

1. 다음 판의 정본에 논문 식별자와 지역, 마법, 저널, 연도, IF, 논문 원제, DOI, 언어별 영상 제목과 `stem`을 추가합니다.
2. `src/data/regions.js`에 아래 형식으로 지역을 추가하고 지역 각도와 일반 적 HP 배열을 늘립니다.

```js
{
  card: 'memory',
  spell: 'memory_rewind',
  boss: 'golem',
  hp: 3060,
  kind: 'bat',
  color: 0x8ac6ff,
  attacks: ['grid', 'quake', 'wall']
}
```

3. `src/world.js`와 `src/life.js`에 지형과 회복 연출을 추가합니다.
4. `src/player.js`와 `src/enemies.js`에 모델과 공격을 추가합니다.
5. `src/items.js`와 `src/magic.js`에 검과 마법 공식을 추가합니다.
6. `src/quests.js`와 `src/data/strings.js`에서 진행 순서와 대사를 바꿉니다.
7. `src/main.js`, `src/ui.js`, `src/game.css`, `src/icons.js`에서 새 입력과 버튼을 배치합니다.
8. `src/save.js`의 저장 호환성과 `test/playtest.py`의 시간 예산 및 예상값을 갱신합니다.

**이번 회차의 자동 시험은 모두 통과했습니다.** 게임과 보고서, 캡처는 작업 폴더 안에 저장했으며 파일 읽기 권한과 문서의 내부 링크도 확인했습니다.