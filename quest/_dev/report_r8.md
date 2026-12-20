# PPEL 퀘스트 8회차 제작 보고서

## 1. 바뀐 점

1. [여섯 보스](./shots/r8_lineup.png)를 Three.js로 만들고 다섯 지역의 보스가 각기 다른 동작으로 공격하게 했습니다. 등장할 때 2.5초 동안 유형과 공략법을 띄웁니다.
2. 마법서 다섯 권의 봉인을 모두 푼 뒤 [신세계의 문](./shots/r8_final_gate.png)에서 열화의 군주와 싸웁니다. 검만 쓴 60초 동안 군주의 체력은 7200으로 유지됐습니다.
3. 군주를 쓰러뜨린 뒤에는 네 가지 강조음이 차례로 납니다. 효과음이 겹친 시간은 1.5889초에서 0.054초로 줄었습니다.
4. 처음부터 마지막 화면까지 667.66초가 걸렸고 사망은 0회였습니다. 이 가운데 영상 화면에서 보낸 시간은 326.42초입니다.

## 2. 다섯 지역의 보스

<table>
<tr><th>보스</th><th>유형</th><th>체력 전 → 후</th><th>움직임과 공격</th><th>공격 뒤 빈틈</th></tr>
<tr><td>산화 마왕</td><td>파워형</td><td>1375 → 1375</td><td>초당 3.12 m로 걷고 돌진하지 않음. 내려찍기 피해 1.5배</td><td>1.6초 동안 정지. 받는 피해 1.5배</td></tr>
<tr><td>망각 골렘</td><td>방어형</td><td>2730 → 2730</td><td>초당 1.67 m로 걷고 초당 70도 회전. 전방 120도 방어</td><td>방패를 2초 동안 내림</td></tr>
<tr><td>은폐 안개 정령</td><td>교란형</td><td>3520 → 3020</td><td>초당 1.57 m로 떠다님. 4.5초마다 약 10 m 이동. 분신 둘</td><td>공격 직후 1.5초 노출. 감지 시 8초 노출</td></tr>
<tr><td>잡음 망령</td><td>원거리형</td><td>5920 → 5070</td><td>목표 거리 12.9 m. 6 m 이내에서 8 m 후퇴. 다시 후퇴하기까지 3초</td><td>세 번 발사하고 2초 착지. 검 피해 2배</td></tr>
<tr><td>단선 대마왕</td><td>스피드형</td><td>11100 → 11100</td><td>초당 9.12 m로 접근. 0.3초 돌진. 약 1.4초 간격으로 세 번 공격. 피해 0.6배</td><td>1.2초 휴식. 완벽 회피 시 1.5초 경직</td></tr>
</table>

### 일반 조작으로 잰 전투

왼쪽이 수정 전이고 오른쪽이 수정 후입니다. 전투 시간은 등장 대화를 마친 뒤 첫 전투 화면부터 보스 체력이 0이 될 때까지 브라우저의 소리 시계로 쟀습니다. 접근 속도는 보스가 걸어오거나 떠서 다가온 거리를 그 시간으로 나눴습니다. 돌진과 순간 이동은 뺐습니다. 평균 거리는 게임 시간으로 가중했습니다. 공격 간격은 준비 동작이 시작되는 두 시점의 차이로 경직과 회피가 포함됩니다. 연타는 한 묶음에서 관측한 최대 공격 차례입니다. 완벽 회피를 하면 도중에 끊깁니다.

<table>
<tr><th>유형</th><th>전투 초</th><th>접근 m/s</th><th>거리 m</th><th>공격 간격 초</th><th>준비 초</th><th>연타 수</th></tr>
<tr><td>파워형</td><td>38.45 → 26.58</td><td>4.711 → 3.12</td><td>2.984 → 2.759</td><td>4.531 → 5.3</td><td>0.777 → 1.1</td><td>1 → 1</td></tr>
<tr><td>방어형</td><td>39.76 → 33.27</td><td>4.653 → 1.67</td><td>2.704 → 2.929</td><td>4.337 → 4.675</td><td>0.777 → 0.79</td><td>1 → 1</td></tr>
<tr><td>교란형</td><td>33.09 → 25.72</td><td>4.714 → 1.041</td><td>2.84 → 3.297</td><td>4.512 → 3.569</td><td>0.802 → 0.53</td><td>1 → 1</td></tr>
<tr><td>원거리형</td><td>40.31 → 13.28</td><td>4.676 → 4.129</td><td>2.694 → 11.85</td><td>4.374 → 1.125</td><td>0.777 → 0.67</td><td>1 → 3</td></tr>
<tr><td>스피드형</td><td>57.7 → 41.9</td><td>4.646 → 9.12</td><td>2.627 → 2.583</td><td>3.773 → 3.545</td><td>0.777 → 0.35</td><td>1 → 2</td></tr>
</table>

기존 시험처럼 대화 입력부터 승리 대화가 뜰 때까지 잰 값도 남겼습니다. 땅 순서로 수정 전 39.21 · 40.49 · 33.83 · 41.06 · 58.45초, 수정 후 27.31 · 33.96 · 26.45 · 14.06 · 42.65초입니다.

두 보스의 측정값 중 큰 값이 작은 값의 1.3배를 넘은 항목 수입니다. 시간은 비교에서 빼고 접근 속도부터 연타 수까지 다섯 항목을 비교했습니다.

<table>
<tr><th>비교</th><th>항목 수</th><th>비교</th><th>항목 수</th></tr>
<tr><td>파워형 · 방어형</td><td>2</td><td>방어형 · 원거리형</td><td>4</td></tr>
<tr><td>파워형 · 교란형</td><td>3</td><td>방어형 · 스피드형</td><td>4</td></tr>
<tr><td>파워형 · 원거리형</td><td>5</td><td>교란형 · 원거리형</td><td>4</td></tr>
<tr><td>파워형 · 스피드형</td><td>4</td><td>교란형 · 스피드형</td><td>3</td></tr>
<tr><td>방어형 · 교란형</td><td>3</td><td>원거리형 · 스피드형</td><td>5</td></tr>
</table>

[유형별 시험](./test/r8_verify.log)에서 망치가 박힌 동안 이동 거리는 0 m였습니다. 같은 공격으로 골렘의 앞에서 25, 뒤에서 100, 방패를 내린 뒤 앞에서 100의 피해를 줬습니다. 안개 분신의 피해는 0이었습니다. 멈춰 선 용사를 상대로 잡음 망령은 12초 평균 12.87 m를 유지했습니다. 단선 대마왕은 완벽 회피 뒤 1.5초 비틀거렸습니다. [연속 공격 시험](./test/r8_verify.log)에서 잡음 망령은 0.02초와 1.07초, 2.12초에 쐈습니다. 단선 대마왕은 0.02초와 1.43초, 2.85초에 베었습니다.

## 3. 정면 윤곽의 겹친 넓이

같은 정투영 카메라로 찍은 [앞모습](./shots/r8_lineup.png)에서 투명도 채널 값이 100을 넘는 부분을 검은색으로 채웠습니다. 너비와 높이 비율을 유지한 채 키를 480화소로 맞춰 가로 중심과 아래 끝을 맞췄습니다. 두 윤곽이 겹친 넓이를 합친 넓이로 나눈 IoU입니다. 새 보스의 비교 대상이 없던 칸은 신설로 표시했습니다.

<table>
<tr><th>첫 보스</th><th>둘째 보스</th><th>수정 전</th><th>수정 후</th></tr>
<tr><td>산화 마왕</td><td>망각 골렘</td><td>0.7334</td><td>0.5081</td></tr>
<tr><td>산화 마왕</td><td>은폐 안개 정령</td><td>0.7790</td><td>0.2905</td></tr>
<tr><td>산화 마왕</td><td>잡음 망령</td><td>0.7512</td><td>0.4667</td></tr>
<tr><td>산화 마왕</td><td>단선 대마왕</td><td>0.7748</td><td>0.2448</td></tr>
<tr><td>산화 마왕</td><td>열화의 군주</td><td>신설</td><td>0.4061</td></tr>
<tr><td>망각 골렘</td><td>은폐 안개 정령</td><td>0.7278</td><td>0.4529</td></tr>
<tr><td>망각 골렘</td><td>잡음 망령</td><td>0.6588</td><td>0.2793</td></tr>
<tr><td>망각 골렘</td><td>단선 대마왕</td><td>0.6966</td><td>0.3667</td></tr>
<tr><td>망각 골렘</td><td>열화의 군주</td><td>신설</td><td>0.5309</td></tr>
<tr><td>은폐 안개 정령</td><td>잡음 망령</td><td>0.7139</td><td>0.1618</td></tr>
<tr><td>은폐 안개 정령</td><td>단선 대마왕</td><td>0.7734</td><td>0.3441</td></tr>
<tr><td>은폐 안개 정령</td><td>열화의 군주</td><td>신설</td><td>0.3165</td></tr>
<tr><td>잡음 망령</td><td>단선 대마왕</td><td>0.6723</td><td>0.1393</td></tr>
<tr><td>잡음 망령</td><td>열화의 군주</td><td>신설</td><td>0.2563</td></tr>
<tr><td>단선 대마왕</td><td>열화의 군주</td><td>신설</td><td>0.3090</td></tr>
</table>

15쌍 모두 0.55 미만입니다. 가장 많이 겹친 쌍은 망각 골렘과 열화의 군주로 0.5309입니다.

## 4. 열화의 군주

군주는 마을과 분리한 신세계의 문 앞에서 싸웁니다. 첫 인장은 산화입니다. 나머지 넷은 판마다 섞어 저장합니다. 군주가 한 번 공격할 때 주는 피해는 해당 지역 보스의 58%입니다. 체력 7200을 1200씩 여섯 칸으로 나눴습니다. 인장 다섯 칸을 비우면 [심장부](./shots/r8_final_core.png)가 열립니다.

<table>
<tr><th>인장</th><th>화면에서 보이는 변화</th><th>인장을 깨는 방법</th></tr>
<tr><td>산화</td><td>주황색 녹 갑옷이 검을 튕김</td><td>MnO₂ 산소 포획 한 발을 맞힘</td></tr>
<tr><td>망각</td><td>푸른 파동이 매초 HP 2와 MP 3을 줄이고 다른 네 단추를 잠금</td><td>CuO 멤리스터 기억으로 HP와 MP 복구</td></tr>
<tr><td>은폐</td><td>초록 안개 속에서 같은 모습 넷이 나타남</td><td>그래핀 감지로 진짜를 찾음</td></tr>
<tr><td>잡음</td><td>잡음 핵 셋이 돌고 바닥에 잡음 구역이 생김</td><td>유도탄을 한 번 쏘아 핵 셋을 모두 없앰</td></tr>
<tr><td>단선</td><td>어두워지고 MP가 0으로 유지됨</td><td>걷거나 굴러 충전한 뒤 벚꽃 마찰전기 사용</td></tr>
</table>

1. 인장이 생길 때 맞는 마법의 대기 시간을 없앱니다. 단선 외에는 필요한 MP도 채웁니다. 4초가 지나면 그 땅의 동료가 공략법을 말하고 해당 단추가 깜빡입니다.
2. 인장이 깨진 뒤 6초 동안 피해를 줄 수 있습니다. 시간이 지나면 남은 체력에 같은 인장이 다시 생깁니다. 한 칸을 넘긴 피해는 다음 칸에 들어가지 않습니다. 쓰러지면 완료한 칸은 유지하고 진행 중인 칸부터 다시 시작합니다.
3. 인장마다 졸개 네 마리가 한 번 나옵니다. 화면에 여덟 마리까지만 나오므로 남은 졸개가 네 마리 이하가 될 때까지 다음 무리가 기다립니다. 마지막 한 칸은 검과 마법 모두 통합니다.
4. 기존 지역에서는 책을 받은 뒤 봉인 상태에서도 IF를 0으로 계산해 마법과 반격을 쓸 수 있습니다. 최종전은 각 영상에서 실제로 본 구간의 합이 90% 이상이고 재생이 끝나야 입장할 수 있습니다. 책이 잠겨 있으면 현자가 해당 책 이름을 말하고 책을 펼칩니다. 이전에 엔딩을 본 저장은 유지합니다. 다섯 땅만 마친 저장은 현자와 대화한 뒤 문으로 갑니다.
5. [조합 시험](./test/r8_verify.log)에서 맞는 조합 5개는 모두 한 번에 깨졌습니다. 나머지 20개와 봉인된 마법 5개는 피해를 주지 못했습니다. 책을 하나씩 잠근 다섯 경우 모두 입구에서 해당 책을 안내했습니다.

### 순서를 바꾼 다섯 판

완주 중 마을에 돌아온 시점의 저장을 사용했습니다. 시험 주소의 기본 순서는 고정입니다. 아래 다섯 판에는 실제로 순서를 섞는 함수에 서로 다른 난수 씨앗을 넣고 저장의 순서만 바꿨습니다. 전투는 키 입력으로 진행했습니다. 대기는 인장이 있는 동안 마법 대기 시간이나 MP 때문에 맞는 마법을 못 쓰는 가장 긴 구간입니다. 발사 뒤 명중까지의 시간도 포함합니다.

<table>
<tr><th>씨앗</th><th>인장 순서</th><th>전투 초</th><th>사망</th><th>최장 대기 초</th><th>무리 수</th><th>최대 졸개</th><th>평균 fps</th></tr>
<tr><td>37</td><td>산화 → 잡음 → 망각 → 단선 → 은폐</td><td>45.05</td><td>0</td><td>0.88</td><td>5</td><td>4</td><td>59.5</td></tr>
<tr><td>930</td><td>산화 → 망각 → 단선 → 은폐 → 잡음</td><td>45.34</td><td>0</td><td>1.18</td><td>5</td><td>4</td><td>59.6</td></tr>
<tr><td>1638</td><td>산화 → 은폐 → 망각 → 잡음 → 단선</td><td>43.26</td><td>0</td><td>0.80</td><td>5</td><td>6</td><td>59.5</td></tr>
<tr><td>1927</td><td>산화 → 은폐 → 잡음 → 망각 → 단선</td><td>45.52</td><td>0</td><td>1.37</td><td>5</td><td>6</td><td>59.5</td></tr>
<tr><td>2411</td><td>산화 → 단선 → 은폐 → 잡음 → 망각</td><td>46.22</td><td>0</td><td>1.07</td><td>5</td><td>4</td><td>59.5</td></tr>
</table>

[휴대폰 모의 화면](./shots/r8_phone_final.png)에서 씨앗 2888로 한 판을 더 진행했습니다. 완주 중 저장한 자료에서 시작해 실제 전투 47.12초 동안 평균 49.03 fps였고 사망은 0회였습니다. [휴대폰 전투 기록](./test/r8_seed2888.json)

## 5. 엔딩 소리

[수정 전 소리](./shots/r8_ending_before.wav) · [수정 후 소리](./shots/r8_ending_after.wav) · [파형과 음량 및 소리별 시간](./shots/r8_ending_audio.png)

<table>
<tr><th>시점</th><th>새로 시작한 효과음</th><th>앞에서 이어진 소리 포함</th><th>두 소리 이상 겹침</th><th>주변음과 발소리</th><th>최고값 dBFS</th></tr>
<tr><td>수정 전</td><td>9</td><td>10</td><td>1.5889초</td><td>1</td><td>−2.293</td></tr>
<tr><td>수정 후</td><td>4</td><td>6</td><td>0.054초</td><td>0</td><td>−2.542</td></tr>
</table>

수정 전에는 마지막 타격에서 hit과 snap과 cut이 함께 났고 보상음 get과 level, 문의 hum도 동시에 시작했습니다. hum은 약 3.99초 이어졌습니다. 문을 여는 unlock과 마을 귀환 get도 이어서 났습니다. 분수 소리와 대화 글자 소리는 이 구간에서 기록되지 않았습니다. 기존 음악 final과 victory가 겹쳤고 newworld가 시작될 때까지 victory가 이어졌습니다.

수정 후에는 이전 음악을 0.055초, 이전 효과음을 0.054초에 걸쳐 줄였습니다. newworld는 마지막 타격에서 0.501초 뒤 한 번 시작했습니다. 강조음은 위치 음향과 잔향 없이 가운데에서 들립니다. 음악은 강조음이 나는 동안 설정값의 30%로 줄고 0.8초에 걸쳐 돌아옵니다. 강조음끼리 겹친 시간은 0초입니다.

<table>
<tr><th>소리</th><th>식별자</th><th>시작 초</th><th>끝 초</th><th>크기</th></tr>
<tr><td>마지막 타격</td><td>heavy</td><td>0.035</td><td>0.417</td><td>0.92</td></tr>
<tr><td>문 열림</td><td>unlock</td><td>0.760</td><td>1.791</td><td>0.49</td></tr>
<tr><td>증서</td><td>level</td><td>5.541</td><td>6.494</td><td>0.56</td></tr>
<tr><td>이메일</td><td>spell</td><td>6.529</td><td>6.952</td><td>0.42</td></tr>
</table>

브라우저에서 최종 압축기를 지난 스테레오 신호를 기록했습니다. 효과음 수와 겹침은 출력 경로에서 각 음원이 재생된 시각을 기준으로 셌습니다. [수정 전 기록](./test/r8_sound_before.json)과 [수정 후 기록](./test/r8_sound_after.json)에 음원별 화면과 위치 음향 여부, 음악 크기가 있습니다.

## 6. 전체 측정

<table>
<tr><th>항목</th><th>측정값</th><th>기준과 비교</th></tr>
<tr><td>처음부터 마지막 화면까지</td><td>667.66초</td><td>430초 초과</td></tr>
<tr><td>영상 화면을 제외한 시간</td><td>341.24초</td><td>영상 화면 326.42초</td></tr>
<tr><td>게임 안에서 잰 시간</td><td>227.19초</td><td>영상과 연출 등 일시 정지 구간 제외</td></tr>
<tr><td>사망과 완벽 회피</td><td>0회와 16회</td><td>사망 0회 목표</td></tr>
<tr><td>다섯 지역 전투</td><td>가장 큰 시간 비율 83.7%</td><td>수정 전의 110% 이하</td></tr>
<tr><td>잡음 망령과의 평균 거리</td><td>11.85 m</td><td>9 m 이상</td></tr>
<tr><td>두 유형 사이에 차이가 30%를 넘은 항목</td><td>2개 이상</td><td>10쌍 모두 2개 이상</td></tr>
<tr><td>열화의 군주 고정 순서</td><td>45.73초</td><td>40~60초</td></tr>
<tr><td>콘솔 오류와 처리되지 않은 예외</td><td>각 0건</td><td>통과</td></tr>
<tr><td>HTTP 400 이상 응답</td><td>0건</td><td>통과</td></tr>
<tr><td>한국어 화면의 금지 문장부호</td><td>0건</td><td>통과</td></tr>
<tr><td>첫 화면</td><td>2,542,232 바이트</td><td>수정 전 2,689,069 바이트. 4.5 MB 이하</td></tr>
<tr><td>영상 MP4를 뺀 전체</td><td>13,200,980 바이트</td><td>18 MB 이하</td></tr>
<tr><td>지역 전투 평균 fps</td><td>PC 59.96 · 휴대폰 모의 53.06</td><td>각 30초</td></tr>
<tr><td>최종전 첫 인장 평균 fps</td><td>PC 59.70 · 휴대폰 모의 59.10</td><td>각 30초</td></tr>
<tr><td>졸개 여덟 마리 평균 fps</td><td>휴대폰 모의 51.37</td><td>45 이상</td></tr>
<tr><td>벽과 카메라</td><td>밀기 55472회 · 카메라 8400회</td><td>관통 0회 · 시야 차단 0회</td></tr>
<tr><td>기존 시험</td><td>6d · 6e · 6f · 6g · 6h</td><td>통과</td></tr>
</table>

Chromium 156과 GeForce RTX 5080에서 측정했습니다. PC 화면은 1280 × 720입니다. 휴대폰은 390 × 844에 화소 배율 3을 적용했습니다. 부하 시험에서 CPU 처리 속도를 4분의 1로 낮췄습니다. 전투 시간은 시작부터 실제로 얻은 장비와 마법서로 쟀습니다. 별도의 성능 시험에서는 같은 장소를 반복해 비교할 수 있도록 보스전으로 바로 들어갔습니다.

[완주 기록](./test/r8_route.log) · [프레임별 기록](./test/r8_after.json) · [성능](./test/r8_perf.log) · [벽과 카메라](./test/r8_wall.log) · [이전 회차 시험](./test/r8_regress.log)

## 7. 설계 선택과 남은 기준

1. 첫 플레이는 영상을 포함해 667.66초였습니다. 430초보다 237.66초 길었습니다. 한국어 영상 다섯 편을 합치면 325.2초입니다. 기존 영상 규칙은 1배속보다 빠르게 재생하면 1배속으로 되돌립니다. 보고한 완주 기록에서는 영상을 1배속으로 끝까지 봤습니다. 실제 첫 이용자의 10분 안팎 완주와 최종전 2분 이내 여부는 사용자 시험이 필요합니다.
2. 다섯째 땅의 싸움터를 최종전에 따로 사용했습니다. 마을에서 문으로 들어가면 주민과 동료가 없는 싸움터로 이동합니다. 지형과 벽은 유지하고 군주가 한 화면에 들어오도록 최종전 카메라 거리와 시선을 조절했습니다.
3. 교란형은 조정 전 36.48초가 걸려 체력을 14.2% 줄였습니다. 빠르게 움직이는 잡음 망령과 거리를 두고 싸우면 88.34초가 걸렸습니다. 체력을 14.4% 줄이고 봉인을 푼 유도탄에 3.6배 피해를 받게 했습니다. 다른 적에게 주는 유도탄 피해와 논문 IF는 유지했습니다. 두 보스 모두 체력 조정 폭은 15% 이내입니다.
4. 수정 전에는 다섯째 보스를 쓰러뜨리고 바로 마을로 돌아가면 엔딩이 시작됐습니다. 수정 전 기록은 당시의 기본 봇처럼 영상을 건너뛴 상태입니다. 수정 후에는 다섯 권을 모두 풀었습니다. 두 기록에서 마법의 IF 적용 조건이 다르므로 시간 차이에는 마법 피해 차이도 들어 있습니다.
5. 6f 시험을 처음 실행할 때 기존 시험이 아래의 캡처 다섯 장을 같은 이름으로 다시 저장했습니다. 이전 그림의 별도 사본은 찾지 못했습니다. 이후에는 이전 시험의 캡처를 `test/r8check/`로 보냈습니다.
6. 소리 기록은 브라우저의 출력 묶음마다 받았습니다. 기록 구간과 WAV의 길이는 수정 전 11.811초와 11.723초, 수정 후 9.251초와 9.184초입니다. 겹침은 브라우저의 음원 시각으로, 최고값은 WAV의 두 채널에서 쟀습니다.

## 8. 파일

### 고친 파일

1. 게임 본문은 `src/`의 audio.js · combat.js · companions.js · creature.js · display.js · enemies.js · game.css · life.js · magic.js · main.js · player.js · quests.js · save.js · signatures.js · ui.js · world.js입니다.
2. 지역 수치와 화면 문장은 `src/data/regions.js`와 `src/data/strings.js`에 있습니다.
3. 시험은 `test/`의 art.py · battles.js · checks.py · playtest.py · rules.js · wall.mjs입니다. 실행 방법은 [README.md](./README.md)에 있습니다.
4. 6f 시험에서 다시 저장한 파일은 `shots/`의 r6f_charge.png · r6f_pc_clear.png · r6f_pc_minions.png · r6f_phone_clear.png · r6f_phone_minions.png입니다.

### 새 파일

1. `src/seals.js`와 `src/bosses/`의 parts.js · king.js · golem.js · mist.js · wraith.js · tyrant.js · decay.js입니다. 각 지역에 들어갈 때 해당 보스를 불러오고 신세계의 문에 들어갈 때 군주를 불러옵니다.
2. `test/`의 r8.py · r8audio.py · r8bot.py · r8check.js · r8log.py · r8metrics.py · r8shots.py · r8stage.js · r8step.js · r8trace.js · r8views.js · r8views.py입니다. 측정 자료는 같은 폴더의 `r8_*.json`과 `r8_*.log`에 있습니다.
3. `report_r8.md`와 다음 캡처 및 녹음입니다. 네 방향과 동작 띠는 같은 모형을 게임 안에서 자세별로 찍은 그림입니다. 전투 기록은 별도의 일반 조작에서 얻었습니다.

1. [r8_decay_views.png](./shots/r8_decay_views.png)
2. [r8_ending.png](./shots/r8_ending.png)
3. [r8_ending_after.wav](./shots/r8_ending_after.wav)
4. [r8_ending_audio.png](./shots/r8_ending_audio.png)
5. [r8_ending_before.wav](./shots/r8_ending_before.wav)
6. [r8_final_core.png](./shots/r8_final_core.png)
7. [r8_final_gate.png](./shots/r8_final_gate.png)
8. [r8_final_kill.png](./shots/r8_final_kill.png)
9. [r8_final_seal1.png](./shots/r8_final_seal1.png)
10. [r8_final_seal2.png](./shots/r8_final_seal2.png)
11. [r8_final_seal3.png](./shots/r8_final_seal3.png)
12. [r8_final_seal4.png](./shots/r8_final_seal4.png)
13. [r8_final_seal5.png](./shots/r8_final_seal5.png)
14. [r8_final_wrong.png](./shots/r8_final_wrong.png)
15. [r8_golem_guard.png](./shots/r8_golem_guard.png)
16. [r8_golem_views.png](./shots/r8_golem_views.png)
17. [r8_intro_cards.png](./shots/r8_intro_cards.png)
18. [r8_king_power.png](./shots/r8_king_power.png)
19. [r8_king_views.png](./shots/r8_king_views.png)
20. [r8_lineup.png](./shots/r8_lineup.png)
21. [r8_mist_trick.png](./shots/r8_mist_trick.png)
22. [r8_mist_views.png](./shots/r8_mist_views.png)
23. [r8_phone_boss.png](./shots/r8_phone_boss.png)
24. [r8_phone_final.png](./shots/r8_phone_final.png)
25. [r8_tyrant_speed.png](./shots/r8_tyrant_speed.png)
26. [r8_tyrant_views.png](./shots/r8_tyrant_views.png)
27. [r8_wraith_ranged.png](./shots/r8_wraith_ranged.png)
28. [r8_wraith_views.png](./shots/r8_wraith_views.png)

### 옮긴 파일

[기존 요청 기록](./test/r8_before.json)과 수정 뒤의 요청 기록에서 인물 GLB 요청은 모두 0건이었습니다. 인물은 기존 WebP와 JSON을 사용합니다. `assets/models/`에서 `art_src/models_unused/`로 옮긴 11개 파일의 합은 4,649,160 바이트입니다.

hero.glb · helper.glb · sage.glb · smith.glb · fellow0.glb · fellow1.glb · fellow2.glb · fellow3.glb · fellow4.glb · fellow5.glb · fellow6.glb

작업 폴더에만 반영했습니다. 홈페이지에는 게시하지 않았습니다.
