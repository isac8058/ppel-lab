# PPEL 퀘스트 2회차 수정 완료

**학술지의 임팩트 팩터가 마법서의 마법력이 되도록 수정했습니다.** 논문마다 마법의 세기와 표지 등급이 달라지고, 두 권을 모으면 가방과 끝 화면에 마법력 합계 35.2가 표시됩니다.

PC와 휴대폰 모사 화면 모두 자동 플레이 시험을 통과했습니다. 콘솔 오류와 처리되지 않은 예외는 0건입니다.

[전설 마법서](./shots/r2_pc_04_book.png) · [희귀 마법서](./shots/r2_pc_11_shield.png) · [획득 순간](./shots/r2_pc_03c_legendary.png) · [가방](./shots/r2_phone_12_bag.png) · [끝 화면](./shots/r2_pc_17_end.png) · [실행 안내](./README.md)

![전설 마법서 전하 화살](./shots/r2_pc_04_book.png)

![희귀 마법서 축전 방패](./shots/r2_pc_11_shield.png)

## 1. 수정한 파일 목록

1. [src/magic.js](./src/magic.js)에서 IF로 전하 화살 피해와 축전 방패 효과를 계산합니다.
2. [src/items.js](./src/items.js)에서 마법서 원본을 읽고 등급과 모은 마법력을 계산합니다.
3. [src/ui.js](./src/ui.js)에 등급별 표지와 획득 효과를 추가하고 가방과 끝 화면에 마법력을 표시했습니다.
4. [src/quests.js](./src/quests.js)에서 마법서를 얻으면 획득 화면이 먼저 뜨도록 했습니다.
5. [src/data/regions.js](./src/data/regions.js)에 지역별 마법 식별자를 지정했습니다.
6. [src/data/strings.js](./src/data/strings.js)에 요청하신 한국어 대사와 영어 번역을 넣었습니다.
7. [src/main.js](./src/main.js)에서 게임을 시작할 때 마법서 원본을 불러옵니다.
8. [src/combat.js](./src/combat.js)에서 실제 피격 피해에 방패 감소율을 적용합니다.
9. [src/game.css](./src/game.css)에 금박 글자와 등급별 색상, 빛 입자, 휴대폰 배치를 추가했습니다.
10. [test/playtest.py](./test/playtest.py)에 마법력 표시와 실제 전투 수치 시험을 추가했습니다.
11. [README.md](./README.md)에 마법력 계산법과 새 데이터 형식, 시험 방법을 적었습니다.

[data_spellbooks.json](./data_spellbooks.json)은 원본 그대로입니다. 작업 전후 파일 해시가 같습니다.

### 마법서별 적용 수치

**전하 화살**

· Adv. Composites and Hybrid Materials 2026년 논문  
· 전설 등급 · 금빛 표지와 빛 입자  
· 마법력 21.8 (IF)  
· 피해 배율 3.18배  
· 레벨 1 피해 25, 레벨 3 피해 38  
· 한국어와 영어 연구 영상 및 자막 제공

**축전 방패**

· Chemical Engineering Journal 2024년 논문  
· 희귀 등급 · 푸른 표지  
· 마법력 13.4 (IF)  
· 피해 감소율 60.1%  
· 사용 시 HP 20 회복  
· 영상 칸을 없애고 논문 카드를 크게 표시

![마법서 획득 순간](./shots/r2_pc_03c_legendary.png)

## 2. 모델 제작 방법

첫 회차에 Blender 5.2로 제작한 GLB 모델을 유지했습니다. 이번 수정에는 캐릭터와 지형 모델을 새로 만들 필요가 없었습니다.

마법서 표지와 획득 효과는 SVG와 CSS로 제작했습니다. 전설은 금빛, 영웅은 보랏빛, 희귀는 푸른빛입니다. 외부 이미지와 추가 모델 파일은 사용하지 않았습니다.

## 3. 자동 플레이 시험

실행 명령입니다.

```powershell
D:\Python312\python.exe test/playtest.py
```

최종 실행 출력 전문입니다.

```text
Chromium 156.0.8078.4
pc 1280x720 DPR 1
pc village 10s   60.00 fps   draws 65
pc ko legendary 마법력 21.8 (IF) MP4 subtitles and pause OK
pc forest 10s   60.00 fps   draws 49
pc sword XP 8   arrow XP 16   third slime Lv 2 XP 4
pc Lv 3 arrow one hit 53 to 15   damage 38 expected 38
pc ko rare 마법력 13.4 (IF) paper only OK
pc forge 1 2   grimoires 2 / 10   power 35.2
pc shield 60.1%   healed 20   rush 31 to 12   hit 1000 to 399
pc peak draws 105
pc Korean punctuation 0
pc en legendary Magic power 21.8 (IF) MP4 subtitles and pause OK
pc en rare Magic power 13.4 (IF) paper only OK
pc boss 0   graphene 3   ending and resume OK
pc console errors 0 uncaught 0
phone 390x844 DPR 3
phone village 10s   60.00 fps   draws 56
phone ko legendary 마법력 21.8 (IF) MP4 subtitles and pause OK
phone forest 10s   60.00 fps   draws 43
phone sword XP 8   arrow XP 16   third slime Lv 2 XP 4
phone Lv 3 arrow one hit 53 to 15   damage 38 expected 38
phone ko rare 마법력 13.4 (IF) paper only OK
phone forge 1 2   grimoires 2 / 10   power 35.2
phone shield 60.1%   healed 20   rush 31 to 12   hit 1000 to 399
phone peak draws 101
phone Korean punctuation 0
phone en legendary Magic power 21.8 (IF) MP4 subtitles and pause OK
phone en rare Magic power 13.4 (IF) paper only OK
phone boss 0   graphene 3   ending and resume OK
phone console errors 0 uncaught 0
ANGLE (NVIDIA, NVIDIA GeForce RTX 5080 (0x00002C02) Direct3D11 vs_5_0 ps_5_0, D3D11)
normal URL test API absent
initial bytes 3082873
PASS
```

### 추가 시험에서 확인한 내용

1. 전하 화살 한 발에 산화 박쥐의 HP가 53에서 15로 줄었습니다. 실제 피해 38이 공식값과 같습니다.
2. 축전 방패를 켜면 HP가 20 회복됐습니다. 부식 마왕의 돌진 피해는 31에서 12로 줄었습니다.
3. 복사한 게임 상태에서 피해 1000을 적용한 시험에서는 399를 받았습니다. 감소율 60.1%가 반올림 전 계산에도 적용됩니다.
4. 등급 기준 10, 15, 20과 방패 감소율 상한 80%를 확인했습니다.
5. 첫째 마법서의 한국어와 영어 영상 재생, 자막과 게임 일시 정지가 정상입니다.
6. 둘째 마법서에서 이전 영상과 포스터를 요청하지 않았습니다.
7. 가방에서 책을 다시 열거나 저장 기록을 불러와도 합계는 35.2입니다.
8. 한국어 화면 글자에서 금지 기호 0건입니다. 논문 제목과 DOI 원문은 검사 예외로 처리했습니다.

## 4. 성능 측정

**PC 1280 × 720**

· 마을 평균 60.00 fps, 그리기 호출 65회  
· 숲 평균 60.00 fps, 그리기 호출 49회  
· 전체 최대 호출 105회

**휴대폰 390 × 844**

· 마을 평균 60.00 fps, 그리기 호출 56회  
· 숲 평균 60.00 fps, 그리기 호출 43회  
· 전체 최대 호출 101회

각 장소에서 10초씩 측정했습니다. 두 화면 모두 그리기 호출 목표인 150회 이내입니다.

휴대폰 수치는 RTX 5080 시험 PC에서 터치 입력과 기기 배율 3을 모사한 값입니다. 실제 휴대폰 성능은 따로 측정하지 않았습니다.

### 첫 내려받기 크기

· `index.html` 655바이트  
· `vendor` 2,305,329바이트  
· `src` 94,870바이트  
· 모델 607,428바이트  
· 효과음 72,986바이트  
· `data_spellbooks.json` 1,605바이트

**합계 3,082,873바이트로 약 3.08 MB입니다.** 연구 영상을 제외하고 목표인 8 MB 이내입니다.

## 5. 시험 캡처

[shots 폴더](./shots/)에 PC 24장과 휴대폰 24장, 총 48장을 저장했습니다. 모두 직접 열어 글자 겹침과 잘림, 빈 화면이 없는지 확인했습니다.

![모은 마법력 35.2](./shots/r2_pc_12_bag.png)

![여정에서 모은 마법력](./shots/r2_pc_17_end.png)

아래 각 파일 이름 앞에 `r2_pc_` 또는 `r2_phone_`이 붙습니다.

1. `01_title.png` 시작 화면과 언어 선택
2. `02_village.png` 마을 광장과 임수만 교수
3. `03_sage.png` 교수 첫 대화
4. `03b_if.png` 임팩트 팩터와 마법력에 관한 교수 대사
5. `03c_legendary.png` 전설 마법서 획득과 마법력 21.8
6. `04_book.png` 금빛 표지와 영문 논문 제목, 첫 연구 영상
7. `05_sword.png` 나무 검으로 슬라임 공격
8. `06_arrow.png` 전하 화살 발사와 IF 표시
9. `07_level.png` 레벨 2 상승
10. `08_copper.png` 구리 검 강화
11. `09_silver.png` 은나노선 검 강화
12. `10_altar.png` 고대 제단과 마법서
13. `10b_rare.png` 희귀 마법서 획득과 방패 안내
14. `11_shield.png` 푸른 표지와 마법력 13.4, 확대된 논문 카드
15. `12_bag.png` 등급별 테두리와 합계 35.2, 잠긴 여덟 칸
16. `13_lord.png` 부식 마왕 등장
17. `14_rush.png` 돌진 경고
18. `15_magic.png` 축전 방패와 부채꼴 공격
19. `15b_acid.png` 산성 웅덩이
20. `16_boss.png` 보스 체력 감소와 슬라임 소환
21. `16b_defeat.png` 보스 처치와 레벨 상승
22. `16c_return.png` 교수에게 돌아온 뒤의 대화
23. `17_end.png` 이번 여정에서 모은 마법력 35.2
24. `18_explore.png` 그래핀 검을 장착한 자유 탐험

[휴대폰 전설 마법서](./shots/r2_phone_04_book.png) · [휴대폰 희귀 마법서](./shots/r2_phone_11_shield.png) · [휴대폰 획득 순간](./shots/r2_phone_10b_rare.png) · [휴대폰 가방](./shots/r2_phone_12_bag.png) · [휴대폰 끝 화면](./shots/r2_phone_17_end.png)

## 6. 브리프와 다르게 정한 사항과 시험 범위

1. 첫 회차와 같은 시험 주소 `127.0.0.2:8765`를 사용했습니다. 직접 실행한 서버는 시험 뒤 종료했습니다.
2. 전하 화살의 실제 피해 시험에서는 레벨 3 산화 박쥐를 대상으로 삼았습니다. 레벨 1 슬라임은 화살 한 발에 쓰러져 HP 차이만으로 전체 피해를 측정하기 어렵기 때문입니다.
3. 지정한 수정 파일 외에 `main.js`, `combat.js`, `game.css`를 수정했습니다. 각각 원본 데이터 로딩, 실제 피격 계산, 표지와 획득 효과에 필요한 변경입니다.
4. 둘째 마법서의 이전 영상과 포스터 파일은 보존하고 게임의 참조만 제거했습니다.
5. 기존 저장 기록의 마법서 번호를 유지했습니다. 첫 회차에서 얻은 둘째 마법서도 새 논문과 마법력으로 열립니다.
6. 수정 파일과 캡처 59개의 읽기 권한을 확인했습니다.
7. 최종 시험에서 막힌 명령과 미완료 항목은 없습니다. 홈페이지 저장소와 원드라이브를 변경하지 않았으며 외부 업로드도 하지 않았습니다.

## 7. 다음 지역을 추가하는 방법

이번 회차부터 마법서의 정본은 [data_spellbooks.json](./data_spellbooks.json)입니다.

지역 데이터는 [src/data/regions.js](./src/data/regions.js)에 다음 형식으로 둡니다.

```js
{
  card: 'energy-storage',
  name: 'grove',
  altar: [45, -19],
  arena: [0, -78],
  books: ['charge_arrow', 'capacitor_shield']
}
```

마법서마다 `region`은 지역의 `card`와 맞추고 `spell`은 `books` 배열의 식별자와 맞춥니다.

1. `data_spellbooks.json`에 홈페이지 원문에 따른 논문 정보와 IF를 추가합니다. 영상이 없는 논문은 영상 관련 항목에 `null`을 씁니다.
2. `regions.js`에 새 지역과 마법 식별자를 등록합니다.
3. `items.js`에서 여러 지역의 마법서를 함께 불러오도록 확장합니다.
4. `magic.js`와 `combat.js`에 새 마법의 계산식과 전투 효과를 추가합니다.
5. `quests.js`와 `strings.js`에 획득 조건과 대사를 추가합니다.
6. `ui.js`와 `save.js`에서 새 마법서 칸과 지역별 진행 기록을 관리합니다.

등급별 표지와 마법력 합산 방식은 다음 지역에서도 그대로 사용할 수 있습니다.