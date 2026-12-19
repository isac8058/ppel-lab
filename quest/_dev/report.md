**PPEL 퀘스트 첫 시험판을 완성했습니다.** 마을에서 임수만 교수를 만나 마법서를 받고, 숲에서 사냥과 무기 강화를 거쳐 부식 마왕을 물리친 뒤 교수에게 돌아오는 과정까지 구현했습니다.

PC와 휴대폰 화면 모두 자동 플레이 시험을 통과했습니다. 콘솔 오류와 처리되지 않은 예외는 0건입니다.

[시작 화면 보기](./shots/pc_01_title.png) · [마을 보기](./shots/pc_02_village.png) · [마법서 보기](./shots/pc_04_book.png) · [보스전 보기](./shots/pc_16_boss.png) · [실행 안내](./README.md)

![PPEL 퀘스트 시작 화면](./shots/pc_01_title.png)

작업 폴더에서 아래 명령을 실행하면 됩니다.

```powershell
Set-Location D:\render\ppel_quest_1219
python -m http.server 8765 --bind 127.0.0.2
```

브라우저에서 http://127.0.0.2:8765/ 를 엽니다.

## 1. 만든 파일 목록

### 게임 코드

| 파일 | 설명 |
|---|---|
| [index.html](./index.html) | 게임 입구와 three.js 모듈 경로 |
| [src/main.js](./src/main.js) | 시작, 입력 처리와 게임 실행 루프 |
| [src/world.js](./src/world.js) | 지형, 마을, 숲, 제단, 늪과 카메라 |
| [src/player.js](./src/player.js) | 캐릭터 동작과 레벨 상승 |
| [src/enemies.js](./src/enemies.js) | 몬스터 행동과 보스 공격 |
| [src/combat.js](./src/combat.js) | 연속 베기, 피해, 넉백과 부활 |
| [src/magic.js](./src/magic.js) | 전하 화살과 축전 방패 |
| [src/items.js](./src/items.js) | 무기 단계, 재료 획득과 강화 |
| [src/quests.js](./src/quests.js) | 퀘스트 단계와 대화 진행 |
| [src/ui.js](./src/ui.js) | HUD, 지도, 대화, 가방과 연구 영상 |
| [src/game.css](./src/game.css) | PC와 휴대폰 화면 배치 |
| [src/icons.js](./src/icons.js) | 마법서 문양과 조작 아이콘 |
| [src/data/regions.js](./src/data/regions.js) | 지역 좌표와 몬스터 배치 데이터 |
| [src/data/strings.js](./src/data/strings.js) | 한국어와 영어 화면 문구 |
| [src/save.js](./src/save.js) | 자동 저장과 이어 하기 |
| [src/audio.js](./src/audio.js) | 효과음 재생과 음소거 |
| [tools/blender/cast.py](./tools/blender/cast.py) | 캐릭터와 검 제작 및 GLB 내보내기 |
| [test/playtest.py](./test/playtest.py) | 두 화면 자동 플레이와 성능 측정 |
| [README.md](./README.md) | 실행법, 조작, 지역 추가 방법과 음원 출처 |

### three.js 실행 파일

| 파일 | 설명 |
|---|---|
| `vendor/three.module.js` | three.js r187 렌더러 |
| `vendor/three.core.js` | three.js 기본 자료형과 장면 처리 |
| `vendor/addons/loaders/GLTFLoader.js` | GLB 모델 불러오기 |
| `vendor/addons/utils/BufferGeometryUtils.js` | GLTFLoader의 형상 처리 |
| `vendor/addons/utils/SkeletonUtils.js` | GLTFLoader의 모델 복제 처리 |
| `vendor/LICENSE` | three.js 라이선스 |

실행 중 `node_modules`나 CDN을 참조하지 않습니다.

### 모델 파일

모두 `assets/models/`에 있습니다.

| 파일 | 설명 | 삼각형 수 |
|---|---|---:|
| `hero.glb` | 붉은 망토를 입은 용사 | 2,088 |
| `sage.glb` | 안경과 로브를 착용한 임수만 교수 | 1,976 |
| `smith.glb` | 망치를 든 대장장이 | 1,456 |
| `slime.glb` | 녹 슬라임 | 280 |
| `bat.glb` | 산화 박쥐 | 398 |
| `king.glb` | 부식 마왕 | 1,458 |
| `sword0.glb` | 나무 검 | 154 |
| `sword1.glb` | 구리 검 | 194 |
| `sword2.glb` | 은나노선 검 | 218 |
| `sword3.glb` | 그래핀 검 | 218 |

### 효과음 파일

`assets/sfx/`에 CC0 효과음 8개를 복사했습니다.

| 파일 | 사용처 |
|---|---|
| `whoosh.ogg` | 검 휘두르기 |
| `kenney-impact-impactpunch-heavy-000.ogg` | 피격 |
| `kenney-impact-impactsoft-heavy-001.ogg` | 구르기 |
| `kenney-digital-phaserup1.ogg` | 마법 |
| `kenney-digital-powerup1.ogg` | 레벨 상승 |
| `kenney-digital-twotone1.ogg` | 무기 강화 |
| `kenney-digital-pepsound1.ogg` | 재료와 마법서 획득 |
| `kenney-sci-lowfrequency-explosion-000.ogg` | 보스 등장 |

원본 파일과 복사본의 내용이 일치합니다. 음원 제공처의 CC0 표기도 확인했습니다. [qubodup](https://freesound.org/people/qubodup/sounds/60013/) · [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) · [Kenney Digital Audio](https://kenney.nl/assets/digital-audio) · [Kenney Sci-fi Sounds](https://kenney.nl/assets/sci-fi-sounds)

## 2. 모델 제작 방법

**Blender 5.2.3 LTS에서 직접 제작한 GLB 모델을 사용했습니다.**

몸통과 팔다리, 무기 등의 회전 중심을 따로 두어 걷기와 공격, 피격, 쓰러짐을 three.js에서 움직입니다. 교수님은 실제 얼굴을 본뜨지 않고 안경과 지팡이를 갖춘 현자로 만들었습니다.

![마을과 임수만 교수](./shots/pc_02_village.png)

모델 10개 모두 형상 검사를 통과했습니다. 제작 중 발견한 망토와 안경 등의 겹친 면을 수정했습니다. 검 네 자루는 손잡이를 회전 중심으로 두어 장식 끝이 모델 원점보다 0.293 m 아래에 있습니다.

모델 전체 용량은 607,428바이트입니다.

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
pc ko 1 MP4 playback and pause OK
pc forest 10s   60.00 fps   draws 49
pc sword 8   arrow 16   third slime Lv 2 XP 4
pc ko 2 MP4 playback and pause OK
pc forge 1 2   grimoires 2 / 10
pc peak draws 105
pc Korean punctuation 0
pc en 1 MP4 playback and pause OK
pc en 2 MP4 playback and pause OK
pc boss 0   graphene 3   ending and resume OK
pc console errors 0 uncaught 0
phone 390x844 DPR 3
phone village 10s   60.00 fps   draws 56
phone ko 1 MP4 playback and pause OK
phone forest 10s   60.00 fps   draws 43
phone sword 8   arrow 16   third slime Lv 2 XP 4
phone ko 2 MP4 playback and pause OK
phone forge 1 2   grimoires 2 / 10
phone peak draws 101
phone Korean punctuation 0
phone en 1 MP4 playback and pause OK
phone en 2 MP4 playback and pause OK
phone boss 0   graphene 3   ending and resume OK
phone console errors 0 uncaught 0
ANGLE (NVIDIA, NVIDIA GeForce RTX 5080 (0x00002C02) Direct3D11 vs_5_0 ps_5_0, D3D11)
normal URL test API absent
initial bytes 3069550
PASS
```

별도 동작 시험에서도 다음 항목을 확인했습니다.

· 몬스터 처치 30초 뒤 재등장  
· 레벨 10 도달과 최대 HP 208, 최대 MP 94  
· 축전 방패의 체력 회복과 피해 감소  
· 용사 사망 시 금화 10% 차감과 광장 부활  
· 한국어 대사와 끝 화면 문구 14줄의 원문 일치  
· 일반 주소에서 시험용 조작 기능 비공개  

## 4. 성능 측정

| 시험 화면 | 마을 평균 | 숲 평균 | 마을 호출 | 숲 호출 | 전체 최대 호출 |
|---|---:|---:|---:|---:|---:|
| PC 1280×720 | 60.00 fps | 60.00 fps | 65 | 49 | 105 |
| 휴대폰 390×844 | 60.00 fps | 60.00 fps | 56 | 43 | 101 |

각 장소에서 10초씩 측정했습니다. 두 화면 모두 그리기 호출 목표인 150회 이내입니다.

**휴대폰 수치는 RTX 5080 시험 PC에서 터치 기기와 화면 배율 3을 모사한 값입니다. 실제 휴대폰 성능은 별도로 측정하지 않았습니다.**

### 첫 내려받기 크기

| 항목 | 바이트 |
|---|---:|
| index.html | 655 |
| vendor | 2,305,329 |
| src | 83,152 |
| 모델 | 607,428 |
| 효과음 | 72,986 |
| **합계** | **3,069,550** |

약 **3.07 MB**로 목표인 8 MB 이내입니다. 브리프에 지정한 파일 범위로 계산했으며 연구 영상은 제외했습니다.

나무와 바위는 InstancedMesh로 그립니다. 휴대폰에서는 렌더링 배율을 최대 1.5로 제한하고 그림자 해상도를 1024로 낮췄습니다.

## 5. 시험 캡처

[shots 폴더](./shots/)에 PC 21장과 휴대폰 21장, 총 42장을 저장했습니다.

![첫째 마법서](./shots/pc_04_book.png)

![숲 전투](./shots/pc_05_sword.png)

![부식 마왕 전투](./shots/pc_16_boss.png)

각 파일은 아래 이름 앞에 `pc_` 또는 `phone_`이 붙습니다.

| 캡처 이름 | 확인한 장면 |
|---|---|
| `01_title.png` | 게임 제목과 시작, 언어 선택 |
| `02_village.png` | 광장과 연구 탑, 교수 이름표 |
| `03_sage.png` | 교수 첫 대화 |
| `04_book.png` | 전하 화살과 첫 논문 제목, DOI, 포스터 |
| `05_sword.png` | 나무 검으로 슬라임 공격 |
| `06_arrow.png` | 전하 화살 발사와 MP 감소 |
| `07_level.png` | 레벨 2 상승과 빛기둥 |
| `08_copper.png` | 구리 검 강화와 다음 비용 |
| `09_silver.png` | 은나노선 검 강화 완료 |
| `10_altar.png` | 고대 제단과 떠 있는 마법서 |
| `11_shield.png` | 축전 방패와 둘째 논문 카드 |
| `12_bag.png` | 획득한 책 두 권과 잠긴 여덟 칸 |
| `13_lord.png` | 부식 마왕 등장 대사와 HP 900 |
| `14_rush.png` | 돌진 전 붉은 경고 범위 |
| `15_magic.png` | 축전 방패와 부채꼴 공격 |
| `15b_acid.png` | 산성 웅덩이 세 개와 지속 피해 |
| `16_boss.png` | 보스 체력 감소와 슬라임 소환 |
| `16b_defeat.png` | 보스 처치 대사와 레벨 상승 |
| `16c_return.png` | 교수에게 돌아온 뒤의 대화 |
| `17_end.png` | 시험판 끝 화면과 홈페이지 버튼 |
| `18_explore.png` | 그래핀 검을 장착한 자유 탐험 |

필수 장면을 직접 열어 확인했습니다. 검토 중 발견한 나무의 시야 가림과 휴대폰 전리품 글자 겹침을 수정했습니다.

[휴대폰 시작 화면](./shots/phone_01_title.png) · [휴대폰 마법서](./shots/phone_04_book.png) · [휴대폰 보스전](./shots/phone_14_rush.png) · [휴대폰 끝 화면](./shots/phone_17_end.png)

## 6. 브리프와 다르게 정한 사항과 시험 범위

1. **시험 서버 주소**

   `127.0.0.1:8765`를 다른 서비스가 사용하고 있어 아래 명령으로 같은 포트의 별도 로컬 주소를 사용했습니다.

   ```powershell
   python -m http.server 8765 --bind 127.0.0.2
   ```

   기존 서비스는 건드리지 않았습니다. 시험이 끝난 뒤 직접 띄운 서버만 종료했습니다.

2. **레벨 상승 시험**

   슬라임 두 마리의 경험치는 16이고 첫 레벨 상승에 필요한 경험치는 20입니다. 지정한 수치를 유지하고 세 번째 슬라임까지 직접 공격해 레벨 2를 확인했습니다.

3. **그래핀 검 지급 시점**

   보스 처치 뒤 교수에게 돌아가 마지막 대화를 마치면 받도록 했습니다. 교수님 대사에 맞춘 진행 방식입니다.

4. **성능 참고 자료**

   지정하신 `skills/ref-threejs-performance/SKILL.md`는 작업 폴더와 확인한 로컬 스킬 경로에서 찾지 못했습니다. 제공된 seven 개의 three.js 스킬에 있는 성능 안내와 r187 렌더러의 실제 측정값을 사용했습니다.

5. **시험 범위**

   자동 시험에서는 먼 거리 이동과 강화 재료 지급, 보스의 마지막 체력 조정에 시험 기능을 사용했습니다. 사냥과 마지막 공격은 실제 입력으로 진행했습니다. 일반 플레이로 처음부터 끝까지 걸리는 15분 안팎의 소요 시간과 실제 휴대폰 성능은 아직 측정하지 않았습니다.

6. 홈페이지 저장소와 원드라이브를 변경하지 않았습니다. 배포와 외부 업로드도 하지 않았습니다. 최종 자동 시험에 남은 실행 오류는 없습니다.

## 7. 다음 지역을 추가하는 방법

지역 배치 데이터는 [src/data/regions.js](./src/data/regions.js)에 있습니다.

현재 첫 지역의 데이터 형식은 다음과 같습니다.

```js
{
  card: 'energy-storage',
  name: 'grove',
  altar: [45, -19],
  arena: [0, -78],
  radius: 23,
  books: [
    { order: 1, spell: 0, tracks: true },
    { order: 2, spell: 1 }
  ],
  mobs: [
    ['slime', 1, 0, 31],
    ['bat', 3, 0, -15]
  ],
  boss: ['king', 7, 0, -78, 900],
  pillars: [[-5, 36], [5, 36]],
  path: [[0, 83], [0, 31], [0, -75]],
  fork: [[1, 8], [45, -19]]
}
```

다음 지역을 만들 때는 아래 파일을 확장하면 됩니다.

| 파일 | 추가할 내용 |
|---|---|
| `data/regions.js` | 지역별 좌표, 논문 순서와 몬스터 배치 |
| `world.js` | 새 지형과 지역 사이 이동 경로 |
| `enemies.js` | 새 몬스터와 보스 행동 |
| `magic.js` | 새 마법의 수치와 효과 |
| `quests.js` | 다음 지역의 목표와 보상 |
| `data/strings.js` | 한국어와 영어 대사 |
| `ui.js` | 새 마법서 칸과 지도 표시 |
| `save.js` | 현재 지역과 지역별 보스 처치 기록 |

현재는 첫 지역을 선택하도록 설정했습니다. 다음 제작에서는 지역 선택과 이동을 추가하고, 이미 마련한 마법서 열 칸 가운데 나머지 여덟 칸을 차례로 열면 됩니다.