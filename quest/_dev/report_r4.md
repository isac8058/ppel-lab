# PPEL 퀘스트 4회차 제작 완료

**마법서 다섯 권의 봉인을 풀지 않고 6분 13.70초에 완주했습니다.** 3회차보다 4.22초 빨라졌습니다. 쓰러진 횟수는 0회이고 최종 레벨은 11입니다.

다섯 보스의 고유 공격과 대응 마법, 연구실 구성원 일곱 명의 헬퍼 기능을 구현했습니다. PC와 휴대폰 화면 시험을 모두 통과했습니다.

[실행 안내](./README.md) · [제작 보고서](./report_r4.md) · [헬퍼 배정표](./src/data/helpers.js) · [헬퍼 대화](./shots/r4_pc_helper3.png) · [보스전](./shots/r4_pc_attack1.png) · [끝 화면](./shots/r4_pc_ending.png)

게임을 실행하려면 작업 폴더에서 아래 명령을 실행한 뒤 [한국어 게임](http://127.0.0.2:8765/?lang=ko)을 엽니다.

```powershell
D:\Python312\python.exe test/serve.py
```

## 1. 추가하거나 수정한 파일

1. `src/data/helpers.js` · 일곱 명의 이름과 직함, 사진, 담당 지역과 대사 종류
2. `src/companions.js` · 헬퍼 배치와 동행, 공격과 회복
3. `src/data/regions.js` · 보스별 고유 공격과 체력
4. `src/data/strings.js` · 지정한 한국어 문구와 영어 번역
5. `src/signatures.js` · 다섯 고유 공격의 범위와 상태 변화, 입자 효과
6. `src/enemies.js` · 공격 경고와 고유 공격 실행
7. `src/combat.js` · 상태별 피해 계산과 보스 처치 뒤 헬퍼 대사
8. `src/magic.js` · 대응 마법과 자가발전 사용 조건
9. `src/player.js` · 3초 전 상태 기록과 이동 거리, 갑옷과 은폐 표시
10. `src/quests.js` · 교수 대화와 헬퍼의 마법서 전달
11. `src/life.js` · 첫 책을 받기 전 AI 정령의 길 안내
12. `src/world.js` · 성소의 책과 대화 및 전투 시점
13. `src/main.js` · 지역 이동과 헬퍼 상태 갱신
14. `src/save.js` · 지역별 회복 여부와 자가발전량 저장
15. `src/ui.js` · 초상 대화 창과 이름표, 마법서와 끝 화면
16. `src/game.css` · PC와 휴대폰 화면 배치
17. `tools/blender/fellows.py` · 헬퍼 모델 일곱 개 제작
18. `test/battles.js` · 보스와 마법, 헬퍼의 수치 시험
19. `test/playtest.py` · 실제 입력 시간 시험과 두 화면 검사
20. [README.md](./README.md) · 실행법과 헬퍼 배정 변경 방법
21. [report_r4.md](./report_r4.md) · 시험 출력 전문과 캡처 38장 목록

`data_spellbooks_r3.json`과 헬퍼 사진 원본은 변경하지 않았습니다.

## 2. 모델 제작 방법

Blender 5.2.3 LTS에서 기존 캐릭터와 같은 로우폴리 방식으로 GLB 일곱 개를 만들었습니다. 연구실 가운 위에 장비를 입히고 머리 색과 가운 장식 색을 다르게 했습니다.

1. `fellow0.glb` · Qasim Raza · 인쇄 노즐 지팡이
2. `fellow1.glb` · Heejung Shin (신희정) · 회로 방패
3. `fellow2.glb` · Dr. Habibulla Imran · 센서 등불
4. `fellow3.glb` · Aqila Che Ab Rahman · 세 갈퀴 지팡이
5. `fellow4.glb` · Omkar Patil · 벚꽃 지팡이
6. `fellow5.glb` · Swarali Joshi · 차원문 지팡이
7. `fellow6.glb` · Rafiq Muheeb · 회복 지팡이

각 모델은 재질 하나를 사용하며 팔과 다리, 도구가 따로 움직입니다. 일곱 모델의 삼각형은 총 13,138개입니다.

Blender 형상 검사 오류와 경고는 모두 0건입니다. 모델별 크기와 부위별 삼각형 수는 보고서 2항에 적었습니다.

## 3. 자동 시험 명령과 출력 전문

### 시간 시험

순간 이동, 경험치 지급, 재료 지급, 보스 HP 변경 없이 실제 키 입력과 게임의 차원문으로 진행했습니다.

```powershell
$env:PPEL_TEST_PORT='8798'
D:\Python312\python.exe -u test/playtest.py timing
```

```text
Chromium 156.0.8078.4
pc 1280x720 DPR 1
village 2.54 s
energy 71.31 s including boss 40.32 s level 3
memory 70.48 s including boss 41.07 s level 5
biosensor 73.25 s including boss 43.79 s level 7
ai 70.18 s including boss 40.71 s level 9
harvest 85.92 s including boss 59.20 s level 11
final return dialogue 0.02 s
total 373.70 s limit 390 s game clock 373.65 s deaths 0
pc peak draws 142
pc Korean punctuation 0
pc console errors 0 uncaught 0
ANGLE (NVIDIA, NVIDIA GeForce RTX 5080 (0x00002C02) Direct3D11 vs_5_0 ps_5_0, D3D11)
normal URL test API absent
initial bytes 4741939
total bytes without MP4 6439738
PASS
```

### 구간별 시간

지역별 시간에는 보스전이 포함됩니다.

1. 마을과 교수 만남 2.54초
2. 유연 에너지 71.31초 · 산화 마왕 40.32초
3. 인쇄형 메모리 70.48초 · 망각 골렘 41.07초
4. 바이오센서 73.25초 · 은폐 안개 정령 43.79초
5. AI 70.18초 · 잡음 망령 40.71초
6. 에너지 하베스팅 85.92초 · 단선 대마왕 59.20초
7. 마지막 귀환 뒤 교수 대화 0.02초

**전체 373.70초로 제한 시간보다 16.30초 빨랐습니다.**

### 영상과 PC 및 휴대폰 화면 시험

```powershell
$env:PPEL_TEST_PORT='8799'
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
fps armor 100 to 30 with oxidation 15 HP loss 2 x 5 cure on cast armor off 6s then 30 OK
fps oblivion MP 41.76 to 20.88 rewind 3s HP 155 MP 36.33 buff restored OK
fps mist 100 to 25 sensing weak spot 100 OK
fps noise arrow 26 to 13 bolts 25 x 3 field cleared OK
fps power cut 6s MP 0 lightning 40 walk 6s roll charges regen resumes OK
fps 5 helpers gift follow damage 3.6 of 9 on mobs and bosses heal 39 to 69 once per region OK
fps 2 village helpers directions and full HP MP OK
fps village 10s 60.00 fps draws 134
fps energy 10s 60.00 fps draws 61
fps memory 10s 60.00 fps draws 64
fps biosensor 10s 60.00 fps draws 62
fps ai 10s 60.00 fps draws 62
fps harvest 10s 60.00 fps draws 70
fps 5 portraits roles lines gifts boss dialogue tips and 7 credits OK
fps five books KO EN posters DOI tracks resume OK
fps peak draws 120
fps Korean punctuation 0
fps console errors 0 uncaught 0
phone 390x844 DPR 3
phone Lv 10 sealed [26, 0, 0, 25, 40] expected [26, 0, 0.0, 25, 40] IF 0.0
phone Lv 10 unsealed [83, 23, 39.5, 65, 107] expected [83, 23, 39.5, 65, 107] IF 85.0
phone MP cooldown crit x2 revive gold cap 12 OK
phone armor 100 to 30 with oxidation 15 HP loss 2 x 5 cure on cast armor off 6s then 30 OK
phone oblivion MP 41.76 to 20.88 rewind 3s HP 155 MP 36.33 buff restored OK
phone mist 100 to 25 sensing weak spot 100 OK
phone noise arrow 26 to 13 bolts 25 x 3 field cleared OK
phone power cut 6s MP 0 lightning 40 walk 6s roll charges regen resumes OK
phone 5 helpers gift follow damage 3.6 of 9 on mobs and bosses heal 39 to 69 once per region OK
phone 2 village helpers directions and full HP MP OK
phone village 10s 60.00 fps draws 110
phone energy 10s 60.00 fps draws 61
phone memory 10s 60.00 fps draws 64
phone biosensor 10s 60.00 fps draws 62
phone ai 10s 60.00 fps draws 62
phone harvest 10s 60.00 fps draws 70
phone 5 portraits roles lines gifts boss dialogue tips and 7 credits OK
phone 10 controls and meter bounds no overlaps full charge cast during cut OK
phone five books KO EN posters DOI tracks resume OK
phone peak draws 99
phone Korean punctuation 0
phone console errors 0 uncaught 0
ANGLE (NVIDIA, NVIDIA GeForce RTX 5080 (0x00002C02) Direct3D11 vs_5_0 ps_5_0, D3D11)
normal URL test API absent
initial bytes 4741939
total bytes without MP4 6439738
PASS
```

### 고유 공격과 대응 마법 시험

1. **산화 마왕** · 검 피해가 100에서 30으로 줄었고 용사가 산화되면 15로 줄었습니다. 마법을 쓰자 산화가 풀렸고 명중 뒤 6초 동안 검 피해가 100으로 돌아왔습니다.
2. **망각 골렘** · MP가 41.76에서 20.88로 줄고 좋은 효과가 사라졌습니다. 되감기로 3초 전 HP 155와 MP 36.33, 감지 효과가 돌아왔습니다.
3. **은폐 안개 정령** · 은폐 상태에서 피해가 100에서 25로 줄었습니다. 감지를 쓰자 약점이 빛나고 피해가 100으로 돌아왔습니다.
4. **잡음 망령** · 잡음 구역에서 일반 마법 피해가 26에서 13으로 줄었습니다. 유도탄은 한 발에 25씩 세 번 피해를 주고 잡음 구역을 지웠습니다.
5. **단선 대마왕** · MP 회복이 6초 동안 멈췄습니다. MP 0에서도 벚꽃 마찰전기로 피해 40을 줬습니다.

### 헬퍼 시험

지역 헬퍼 다섯 명 모두 마법서를 건넨 뒤 용사를 따라왔습니다.

용사 기본 공격력이 9일 때 일반 적과 보스에게 각각 3.6의 피해를 줬습니다. 최대 HP 100에서 HP 40일 때는 회복하지 않았고 39가 되자 69로 올렸습니다. 다시 30으로 내려가도 두 번째 회복은 없었습니다.

마을 헬퍼 두 명의 안내와 HP 및 MP 전체 회복도 통과했습니다.

### 영상 시청 시험

첫 영상의 재생 위치를 64.80초로 옮겨 끝냈을 때 봉인이 유지됐습니다. 66초를 정상 속도로 끝까지 재생하자 마법력이 해방됐습니다.

레벨 1의 첫 마법 피해가 8에서 25로 올랐습니다. 영상 재생 중에는 게임 시계가 멈췄고 이어 하기에서도 시청 기록이 유지됐습니다.

## 4. 성능과 내려받기 크기

**PC와 휴대폰 모사 화면 모두 마을과 다섯 지역에서 10초 평균 60.00 fps**를 기록했습니다.

장소별 최대 그리기 호출 수입니다.

1. 마을 · PC 134회 · 휴대폰 화면 110회
2. 유연 에너지 · 두 화면 각각 61회
3. 인쇄형 메모리 · 두 화면 각각 64회
4. 바이오센서 · 두 화면 각각 62회
5. AI · 두 화면 각각 62회
6. 에너지 하베스팅 · 두 화면 각각 70회

전투를 포함한 시간 시험의 최대 그리기 호출은 142회였습니다.

· 첫 내려받기 **4.74 MB** · 기준 5 MB 이하

· 전체 **6.44 MB** · MP4 제외 · 기준 10 MB 이하

· 한국어 문장부호 위반 **0건**

· 콘솔 오류 **0건**

· 처리되지 않은 예외 **0건**

휴대폰 시험은 RTX 5080 PC의 Chromium에서 390 × 844 화면과 기기 배율 3, 터치 입력을 모사했습니다. 실제 휴대폰 성능은 별도로 측정하지 않았습니다.

## 5. 캡처 목록과 확인 내용

`shots/r4_`로 시작하는 **38장을 직접 열어 확인했습니다.** 글자 겹침과 잘림, 빈 화면은 발견되지 않았습니다.

### 지역별 헬퍼 대화

1. Qasim Raza · 박사과정 · [PC](./shots/r4_pc_helper1.png) · [휴대폰](./shots/r4_phone_helper1.png)
2. Heejung Shin (신희정) · 학부생 · [PC](./shots/r4_pc_helper2.png) · [휴대폰](./shots/r4_phone_helper2.png)
3. Dr. Habibulla Imran · ACS Nano 제1저자 대사 · [PC](./shots/r4_pc_helper3.png) · [휴대폰](./shots/r4_phone_helper3.png)
4. Aqila Che Ab Rahman · 박사과정 · [PC](./shots/r4_pc_helper4.png) · [휴대폰](./shots/r4_phone_helper4.png)
5. Omkar Patil · Nano Energy 제1저자 대사 · [PC](./shots/r4_pc_helper5.png) · [휴대폰](./shots/r4_phone_helper5.png)

### 보스 고유 공격

1. 산화의 숨결과 산소 갑옷 · [PC](./shots/r4_pc_attack1.png) · [휴대폰](./shots/r4_phone_attack1.png)
2. 망각의 파동과 MP 감소 · [PC](./shots/r4_pc_attack2.png) · [휴대폰](./shots/r4_phone_attack2.png)
3. 은폐 안개와 반투명해진 정령 · [PC](./shots/r4_pc_attack3.png) · [휴대폰](./shots/r4_phone_attack3.png)
4. 잡음 폭풍과 피해 감소 구역 · [PC](./shots/r4_pc_attack4.png) · [휴대폰](./shots/r4_phone_attack4.png)
5. 전원 차단과 자가발전 막대 · [PC](./shots/r4_pc_attack5.png) · [휴대폰](./shots/r4_phone_attack5.png)

### 마법서 다섯 권

1. MnO₂ 산소 포획 · [PC](./shots/r4_pc_book1.png) · [휴대폰](./shots/r4_phone_book1.png)
2. 탄소 저항 기억 · [PC](./shots/r4_pc_book2.png) · [휴대폰](./shots/r4_phone_book2.png)
3. 나뭇가지 그래핀 감지 · [PC](./shots/r4_pc_book3.png) · [휴대폰](./shots/r4_phone_book3.png)
4. 페로브스카이트 PVDF 증폭 · [PC](./shots/r4_pc_book4.png) · [휴대폰](./shots/r4_phone_book4.png)
5. 벚꽃 마찰전기 · [PC](./shots/r4_pc_book5.png) · [휴대폰](./shots/r4_phone_book5.png)

### 마을과 전투 뒤 화면

1. [마을](./shots/r4_pc_village.png) · 마을 헬퍼 두 명과 차원문 돌
2. 지역 회복과 헬퍼 · [PC](./shots/r4_pc_recovery.png) · [휴대폰](./shots/r4_phone_recovery.png)
3. 가방과 봉인 표시 · [PC](./shots/r4_pc_bag.png) · [휴대폰](./shots/r4_phone_bag.png)
4. [휴대폰 조작부](./shots/r4_phone_buttons.png) · 마법 버튼 다섯 개와 자가발전 막대
5. 이번 여정을 도운 사람들 · [PC 한 줄](./shots/r4_pc_ending.png) · [휴대폰 두 줄](./shots/r4_phone_ending.png)

## 6. 세부 설정과 시험 범위

1. 첫 마법서도 지역 헬퍼에게 받도록 교수의 다섯째 대사에서 책을 직접 건네는 표현을 바꿨습니다. 임팩트 팩터 설명은 유지했습니다.
2. 헬퍼 배정은 브리프의 임시안입니다. 제1저자 대사는 해당 구성원과 논문이 일치할 때만 나옵니다.
3. 헬퍼 공격 간격은 1.24초로 정했습니다. 은폐 안개는 7초 동안 피해를 75% 줄입니다.
4. 탄소 저항 기억은 MP 12가 있어야 시전할 수 있고 시전 뒤 MP도 3초 전 값으로 돌아옵니다. 벚꽃 마찰전기는 재사용 간격 10초를 유지했습니다.
5. 보스 HP는 지역 순서대로 1640, 3150, 3980, 6950, 12940으로 정했습니다. 마지막 보스전은 59.20초로 3회차 구간 목표보다 0.80초 짧았습니다.
6. 두 화면의 빠른 시험에서는 위치와 보스 HP를 조정했습니다. 시간 시험과 영상 시험에서는 진행 수치와 위치를 바꾸지 않았습니다.

최종 시험에서 막힌 명령은 없습니다. 결과 파일의 읽기 권한과 문서의 내부 링크도 확인했습니다.

홈페이지 저장소 변경과 배포는 하지 않았습니다.

## 7. 다음 지역을 더할 때 고칠 파일과 데이터 형식

1. 논문 정본의 다음 판에 책과 영상 정보를 추가합니다.
2. `src/data/regions.js`에 지역을 추가합니다. `attacks`의 첫 항목이 고유 공격입니다.

```js
{
  card: 'memory',
  spell: 'memory_rewind',
  boss: 'golem',
  hp: 3150,
  kind: 'bat',
  color: 0x8ac6ff,
  attacks: ['oblivion', 'grid', 'wall']
}
```

3. `src/data/helpers.js`에 헬퍼를 배정합니다.

```js
{
  id: 'qasim',
  name: 'Qasim Raza',
  roleKo: '박사과정',
  roleEn: 'Ph.D. Student',
  photo: 'assets/helpers/qasim_raza_v2.jpg',
  region: 'energy',
  line: 'normal',
  model: 'fellow0'
}
```

4. `src/signatures.js`와 `src/enemies.js`에 고유 공격을 추가합니다.
5. `src/combat.js`, `src/magic.js`, `src/player.js`에 대응 효과를 추가합니다.
6. `src/data/strings.js`에 승인된 문구를 넣고 UI와 입력을 추가합니다.
7. `test/battles.js`와 `test/playtest.py`에 새 지역의 시험값을 추가합니다.

**현재 다섯 지역의 담당자만 바꿀 때는 [헬퍼 배정표](./src/data/helpers.js)에서 두 사람의 `region` 값을 서로 바꾸면 됩니다.** 다른 게임 코드를 수정할 필요가 없습니다.