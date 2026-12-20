# PPEL 퀘스트 9회차 보완 보고서

## 1. 변경 사항

1. 산화 마왕 몸 안에서 실제 키를 눌러도 움직이지 못하던 12건이 모두 0.217초 안에 풀렸습니다.
2. 보스 여섯의 충돌 원 14개에서 3,500건을 시험했습니다. 용사는 최대 0.350초, 전체 인물은 최대 0.383초가 걸렸습니다.
3. 입력이 없어도 몸이 밀려 나오고, 옆으로 움직이거나 바깥으로 구를 수 있습니다.
4. 몸이 이미 겹친 경우만 바꿨습니다. 새로 부딪힐 때의 반동과 공격 판정은 유지했습니다.
5. 봇 A는 영상을 보지 않고 393.40초에 엔딩에 도착했습니다. 사망은 없었습니다.

[게임 카메라로 촬영한 세 보스의 연속 화면](./shots/r9b_unstick.png)

## 2. 멈춘 원인과 고친 방법

기존 코드는 몸이 겹친 깊이만큼 한 번에 밀어냈습니다. 초당 60프레임에서는 한 프레임에 0.35 m보다 많이 이동하면 이동 전 위치로 되돌립니다. 두 규칙이 동시에 적용되면서 깊이 들어간 용사가 같은 곳으로 계속 돌아왔습니다. 입력이 없을 때는 이동 검사를 시작하지 않아 얕은 겹침도 그대로 남았습니다.

이제 프레임을 시작할 때 이미 겹친 몸부터 찾습니다. 보스는 그대로 두고 사람이 비킬 수 있으면 먼저 비킵니다. 기본 속도는 초속 6.3 m로 한 프레임에 0.105 m씩 밀어냅니다. 원 중심에 있으면 바라보는 방향부터 살핍니다. 팔이나 방패가 막으면 최대 48개 방향에서 벽과 주변 원을 함께 살펴 가장 많이 빠져나올 수 있는 쪽을 고릅니다.

이때 겹침을 늘리는 입력 성분은 빼고 옆과 바깥을 향한 입력을 더합니다. 자동 이동과 입력을 합쳐 한 프레임 최대 0.120 m, 구르는 동안에는 초속 11 m에 해당하는 0.18333 m로 제한했습니다. 모든 방향에서 막힐 때만 가까운 곳부터 빈 공간을 찾습니다. 벽을 건너거나 최종 전투 구역을 벗어나는 후보는 제외합니다.

## 3. 겹친 상태에서 빠져나오는 시간

### 산화 마왕 앞에서 실제 키 입력

브라우저의 `__game.teleport`로 시작점을 정하고 각 키를 약 0.8초 동안 눌렀습니다. 수정 전에는 12건 모두 이동 거리가 0 m였습니다. 아래는 수정 후 겹침이 3 cm 이하로 줄어든 시각입니다. 단위는 초입니다.

<table>
<tr><th>시작 깊이 m</th><th>S로 물러나기</th><th>S와 구르기</th><th>W로 다가가기</th></tr>
<tr><td>0.90</td><td>0.133</td><td>0.083</td><td>0.150</td></tr>
<tr><td>1.00</td><td>0.150</td><td>0.100</td><td>0.167</td></tr>
<tr><td>1.15</td><td>0.167</td><td>0.117</td><td>0.183</td></tr>
<tr><td>1.30</td><td>0.183</td><td>0.117</td><td>0.217</td></tr>
</table>

[수정 전 키 입력 기록](./test/r9b_keys_before.json) · [수정 후 키 입력 기록](./test/r9b_keys_after.json)

### 보스와 시작 깊이에 따른 용사 측정

초당 60프레임에서 원마다 다섯 깊이로 시작했습니다. 입력 없음, 물러나기, 다가가기, 옆으로 이동, 바깥으로 구르기를 각각 시험했습니다. 각 행은 해당 보스의 모든 원과 입력 중 가장 오래 걸린 시간과 가장 큰 한 프레임 이동량입니다. 시간은 겹침이 3 cm 이하가 될 때까지 쟀고, 시작 후 1초까지 다시 들어가는지 확인했습니다. 원 중심에서는 용사와 해당 원의 반경을 더한 만큼 겹칩니다.

<table>
<tr><th>보스</th><th>시작 깊이 m</th><th>횟수</th><th>최장 시간 초</th><th>구르기 외 최대 이동 m</th><th>구르기 최대 이동 m</th></tr>
<tr><td>산화 마왕</td><td>0.05</td><td>15</td><td>0.017</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>산화 마왕</td><td>0.20</td><td>15</td><td>0.033</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>산화 마왕</td><td>0.50</td><td>15</td><td>0.083</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>산화 마왕</td><td>1.00</td><td>15</td><td>0.167</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>산화 마왕</td><td>원 중심</td><td>15</td><td>0.333</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>망각 골렘</td><td>0.05</td><td>15</td><td>0.017</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>망각 골렘</td><td>0.20</td><td>15</td><td>0.033</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>망각 골렘</td><td>0.50</td><td>15</td><td>0.100</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>망각 골렘</td><td>1.00</td><td>15</td><td>0.200</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>망각 골렘</td><td>원 중심</td><td>15</td><td>0.300</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>은폐 안개 정령</td><td>0.05</td><td>5</td><td>0.017</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>은폐 안개 정령</td><td>0.20</td><td>5</td><td>0.033</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>은폐 안개 정령</td><td>0.50</td><td>5</td><td>0.083</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>은폐 안개 정령</td><td>1.00</td><td>5</td><td>0.167</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>은폐 안개 정령</td><td>원 중심</td><td>5</td><td>0.167</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>잡음 망령</td><td>0.05</td><td>15</td><td>0.017</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>잡음 망령</td><td>0.20</td><td>15</td><td>0.033</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>잡음 망령</td><td>0.50</td><td>15</td><td>0.083</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>잡음 망령</td><td>1.00</td><td>15</td><td>0.167</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>잡음 망령</td><td>원 중심</td><td>15</td><td>0.350</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>단선 대마왕</td><td>0.05</td><td>5</td><td>0.017</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>단선 대마왕</td><td>0.20</td><td>5</td><td>0.033</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>단선 대마왕</td><td>0.50</td><td>5</td><td>0.083</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>단선 대마왕</td><td>1.00</td><td>5</td><td>0.167</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>단선 대마왕</td><td>원 중심</td><td>5</td><td>0.217</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>열화의 군주</td><td>0.05</td><td>15</td><td>0.017</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>열화의 군주</td><td>0.20</td><td>15</td><td>0.033</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>열화의 군주</td><td>0.50</td><td>15</td><td>0.083</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>열화의 군주</td><td>1.00</td><td>15</td><td>0.167</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>열화의 군주</td><td>원 중심</td><td>15</td><td>0.250</td><td>0.120</td><td>0.18333</td></tr>
</table>

### 동료와 졸개, 마을 사람

용사 외 인물에게도 같은 다섯 방향과 속도를 적용했습니다. 구르기가 없는 인물의 구르기 칸은 같은 속도로 몸을 밀어 본 시험입니다. 시작 깊이 1 m가 두 반경의 합보다 큰 경우에는 가능한 가장 깊은 위치인 원 중심에서 시작했습니다.

<table>
<tr><th>인물</th><th>횟수</th><th>최장 시간 초</th><th>구르기 외 최대 이동 m</th><th>구르기 속도 최대 이동 m</th></tr>
<tr><td>용사</td><td>350</td><td>0.350</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>동료</td><td>350</td><td>0.350</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>슬라임</td><td>350</td><td>0.367</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>박쥐</td><td>350</td><td>0.333</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>버섯</td><td>350</td><td>0.383</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>드론</td><td>350</td><td>0.350</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>늑대</td><td>350</td><td>0.367</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>주민</td><td>350</td><td>0.333</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>현자</td><td>350</td><td>0.350</td><td>0.120</td><td>0.18333</td></tr>
<tr><td>대장장이</td><td>350</td><td>0.350</td><td>0.120</td><td>0.18333</td></tr>
</table>

수정 전 3,500건 중 2,380건이 움직이지 못했습니다. 수정 후 멈춤과 3 cm 초과 재진입은 모두 0건입니다. 여러 원이 겹치는 방향을 포함해 용사와 가장 큰 소환 졸개인 버섯을 12개 방향에서 초당 20프레임과 60프레임으로 더 시험했습니다. 추가 13,440건의 최장 시간은 0.500초였습니다.

실제 동료 따라오기와 주민 순찰, 졸개 추적 코드를 적용한 별도 630건은 최대 0.350초가 걸렸습니다. 보스를 제외한 두 몸을 같은 중심에 놓은 54건은 최대 0.100초였습니다. 벽 두 면과 보스가 모든 방향을 막은 별도 한 건에서는 앞서 설명한 빈 공간 이동을 썼습니다. 이때 겹침 0.470 m에서 간격 0.098 m로 바뀌었습니다. 이 예외 이동은 위 표의 속도 측정과 구분했습니다.

[기본 시험 전](./test/r9b_before.json) · [기본 시험 후](./test/r9b_after.json) · [방향별 추가 시험](./test/r9b_stress_cases.json) · [인물과 벽 시험](./test/r9b_actors.json) · [촬영 시점별 좌표](./test/r9b_frames.json)

## 4. 9회차 시험 비교

### 걷기와 구르기

여덟 방향에서 걷기와 구르기를 정면과 비스듬한 방향으로 각각 시험했습니다. 초당 20프레임과 60프레임에서 용사 중심이 상대 원에 들어간 횟수, 3 cm를 넘게 겹친 횟수, 몸을 가로질러 반대편으로 나간 횟수를 순서대로 적었습니다.

<table>
<tr><th>대상</th><th>경로 수</th><th>9회차</th><th>9회차 보완</th></tr>
<tr><td>산화 마왕</td><td>64</td><td>0 · 0 · 0</td><td>0 · 0 · 0</td></tr>
<tr><td>망각 골렘</td><td>64</td><td>0 · 0 · 0</td><td>0 · 0 · 0</td></tr>
<tr><td>은폐 안개 정령</td><td>64</td><td>0 · 0 · 0</td><td>0 · 0 · 0</td></tr>
<tr><td>잡음 망령 착지</td><td>64</td><td>0 · 0 · 0</td><td>0 · 0 · 0</td></tr>
<tr><td>단선 대마왕</td><td>64</td><td>0 · 0 · 0</td><td>0 · 0 · 0</td></tr>
<tr><td>열화의 군주</td><td>64</td><td>0 · 0 · 0</td><td>0 · 0 · 0</td></tr>
<tr><td>길 위의 적 다섯 종류</td><td>320</td><td>0 · 0 · 0</td><td>0 · 0 · 0</td></tr>
<tr><td>주민</td><td>64</td><td>0 · 0 · 0</td><td>0 · 0 · 0</td></tr>
<tr><td>합계</td><td>768</td><td>0 · 0 · 0</td><td>0 · 0 · 0</td></tr>
<tr><td>추가 인물과 소환 졸개</td><td>576</td><td>0 · 0 · 0</td><td>0 · 0 · 0</td></tr>
</table>

<table>
<tr><th>항목</th><th>9회차</th><th>9회차 보완</th></tr>
<tr><td>프레임 사이 최대 겹침</td><td>2.26 cm</td><td>2.26 cm</td></tr>
<tr><td>벽과 보스 사이 탈출</td><td>200건 중 200건</td><td>200건 중 200건</td></tr>
<tr><td>탈출 최장 시간</td><td>0.55초</td><td>0.55초</td></tr>
<tr><td>정면 구르기 반동</td><td>0.25 m</td><td>0.25 m</td></tr>
<tr><td>빈 길의 구르기</td><td>0.45초 동안 4.95 m</td><td>0.45초 동안 4.95 m</td></tr>
<tr><td>완벽 회피 시간</td><td>PC 0.20초 · 휴대폰 0.25초</td><td>PC 0.20초 · 휴대폰 0.25초</td></tr>
<tr><td>검의 공격 판정 시각</td><td>70 · 70 · 110 ms</td><td>70 · 70 · 110 ms</td></tr>
<tr><td>돌진과 착지 중 통과</td><td>각각 0건</td><td>각각 0건</td></tr>
<tr><td>망령 중심 바로 아래에서 한 프레임 최대 이동</td><td>0.2675 m</td><td>0.2675 m</td></tr>
<tr><td>떠 있는 망령 아래로 이동</td><td>통과 가능</td><td>통과 가능</td></tr>
<tr><td>골렘 방패 정면과 등 뒤의 피해</td><td>25 · 100</td><td>25 · 100</td></tr>
<tr><td>분신 소멸</td><td>두 종류 각각 한 번</td><td>두 종류 각각 한 번</td></tr>
<tr><td>지상 적의 도약 높이</td><td>0.73 m</td><td>0.73 m</td></tr>
</table>

### 동료와 마을 사람

첫째 땅에서 24.5초 동안 1,471개 시점을 기록했습니다. 같은 지점을 연속 두 프레임에 걸쳐 디딘 발을 살피기 위해 지면과의 높이 차가 두 프레임 모두 2.2 cm 이내인 발의 수평 이동량을 쟀습니다.

<table>
<tr><th>항목</th><th>9회차</th><th>9회차 보완</th></tr>
<tr><td>최고 속도 m/s</td><td>7.60</td><td>7.60</td></tr>
<tr><td>최대 가속도 크기 m/s²</td><td>16.00</td><td>16.00</td></tr>
<tr><td>가속도 20 m/s² 초과 프레임</td><td>0</td><td>0</td></tr>
<tr><td>초당 최대 회전각</td><td>480도</td><td>480도</td></tr>
<tr><td>초당 600도 초과 프레임</td><td>0</td><td>0</td></tr>
<tr><td>초속 0.8 m 초과 시 몸과 속도의 최대 각도 차</td><td>0.001도 미만</td><td>0.001도 미만</td></tr>
<tr><td>위 각도 차가 20도 초과인 프레임</td><td>0</td><td>0</td></tr>
<tr><td>두 프레임 연속 발을 디딘 표본 수</td><td>1,389</td><td>1,389</td></tr>
<tr><td>발의 평균 미끄러짐 cm</td><td>0.000</td><td>0.000</td></tr>
<tr><td>발의 최대 미끄러짐 cm</td><td>0.000</td><td>0.000</td></tr>
<tr><td>카메라 회전 중 동료 이동 m</td><td>0.000</td><td>0.000</td></tr>
<tr><td>세 차례 정지까지 걸린 시간 초</td><td>0.367 · 0.250 · 0.483</td><td>0.367 · 0.250 · 0.483</td></tr>
<tr><td>전체 경로에서 두 사람의 간격 m</td><td>1.02~5.57</td><td>1.02~5.57</td></tr>
<tr><td>두 번 구르기 전 간격</td><td>1.02~2.91 m</td><td>1.02~2.91 m</td></tr>
<tr><td>두 번째 구르기 뒤 4.5 m 안으로 복귀</td><td>약 0.47초</td><td>약 0.47초</td></tr>
<tr><td>마지막 정지 구간 최대 간격</td><td>2.15 m</td><td>2.15 m</td></tr>
<tr><td>주민이 돌아서는 시간</td><td>매회 0.517초</td><td>매회 0.517초</td></tr>
<tr><td>주민의 한 프레임 최대 회전각</td><td>5.83도</td><td>5.83도</td></tr>
<tr><td>주민의 한 프레임 회전각 30도 초과</td><td>0건</td><td>0건</td></tr>
</table>

### 밀려남

초당 20프레임과 60프레임에서 총거리가 같았습니다. 두 판 모두 0.20초 동안 속도가 줄었고 벽에 닿으면 멈췄습니다.

<table>
<tr><th>대상</th><th>9회차 이동 거리 m</th><th>9회차 보완 이동 거리 m</th></tr>
<tr><td>용사</td><td>0.46 · 0.73</td><td>0.46 · 0.73</td></tr>
<tr><td>슬라임</td><td>0.27 · 0.61</td><td>0.27 · 0.61</td></tr>
<tr><td>박쥐와 늑대</td><td>0.08 · 0.28</td><td>0.08 · 0.28</td></tr>
<tr><td>망각 골렘</td><td>0.046</td><td>0.046</td></tr>
</table>

[경로와 동작 원자료](./test/r9b_r9.json) · [통과 횟수와 동료 측정](./test/r9b_results.json) · [시험 기록](./test/r9b_verify.log)

### 영상 없이 진행한 봇 A

시작 단추를 누른 순간부터 작별 화면까지 실제 시간을 쟀습니다. 다섯 땅의 보스는 첫 전투 화면부터 체력이 0이 된 화면까지, 열화의 군주는 최종전 조작을 시작한 때부터 쓰러질 때까지입니다. 단위는 초입니다. 보스별 허용 시간은 8회차의 110 %입니다.

<table>
<tr><th>구간</th><th>8회차</th><th>9회차</th><th>9회차 보완</th><th>허용 시간</th></tr>
<tr><td>전체</td><td>411.72</td><td>399.99</td><td>393.40</td><td>430.00</td></tr>
<tr><td>산화 마왕</td><td>33.01</td><td>34.72</td><td>34.13</td><td>36.311</td></tr>
<tr><td>망각 골렘</td><td>36.97</td><td>37.55</td><td>38.66</td><td>40.667</td></tr>
<tr><td>은폐 안개 정령</td><td>31.89</td><td>30.11</td><td>29.71</td><td>35.079</td></tr>
<tr><td>잡음 망령</td><td>39.45</td><td>28.10</td><td>24.55</td><td>43.395</td></tr>
<tr><td>단선 대마왕</td><td>56.17</td><td>55.12</td><td>55.12</td><td>61.787</td></tr>
<tr><td>열화의 군주</td><td>54.70</td><td>54.39</td><td>54.32</td><td>60.170</td></tr>
</table>

<table>
<tr><th>항목</th><th>9회차</th><th>9회차 보완</th></tr>
<tr><td>영상 요청과 사망</td><td>각각 0회</td><td>각각 0회</td></tr>
<tr><td>피격 횟수</td><td>8</td><td>10</td></tr>
<tr><td>완벽 회피 횟수</td><td>28</td><td>24</td></tr>
<tr><td>전체 장면 재생 시간</td><td>68.00초</td><td>67.98초</td></tr>
<tr><td>조작 중 검사한 프레임</td><td>20,370</td><td>19,986</td></tr>
<tr><td>가까운 몸을 검사한 횟수</td><td>108,608</td><td>107,977</td></tr>
<tr><td>3 cm 초과 겹침 프레임</td><td>0</td><td>0</td></tr>
<tr><td>모든 몸의 최대 겹침</td><td>0.005 mm 미만</td><td>0.005 mm 미만</td></tr>
<tr><td>60 fps 환산 한 프레임 최대 이동</td><td>0.350 m</td><td>0.350 m</td></tr>
<tr><td>한 프레임 이동 한도 초과</td><td>0</td><td>0</td></tr>
<tr><td>돌진 프레임</td><td>24</td><td>25</td></tr>
<tr><td>순간 이동 횟수</td><td>2</td><td>2</td></tr>
<tr><td>착지 상태 프레임</td><td>301</td><td>282</td></tr>
<tr><td>전투 중 동료 간격을 잰 프레임</td><td>8,710</td><td>8,712</td></tr>
<tr><td>보스와 동료의 최소 간격</td><td>2.501 m</td><td>2.5001 m</td></tr>
<tr><td>동료가 2.5 m 안에 들어간 프레임</td><td>0</td><td>0</td></tr>
<tr><td>동료가 용사와 보스 사이를 막은 프레임</td><td>0</td><td>0</td></tr>
<tr><td>유형 차이가 30 % 넘는 항목이 두 개 이상인 보스 쌍</td><td>10쌍 중 10쌍</td><td>10쌍 중 10쌍</td></tr>
<tr><td>잡음 망령과 용사의 평균 거리</td><td>10.684 m</td><td>9.651 m</td></tr>
</table>

[봇 A 완주](./test/r9b_A.log) · [보스별 시간 판정](./test/r9b_botcheck.log) · [프레임별 접촉 집계](./test/r9b_A_contacts.json) · [전투 기록](./test/r8b_r9b_A.json)

### 성능과 이전 회차 시험

Chromium 156과 GeForce RTX 5080을 썼습니다. PC는 1280 × 720입니다. 휴대폰은 390 × 844에 기기 배율 3과 CPU 4배 감속을 적용한 모의 화면입니다. 용량은 9회차와 같이 별도 영상 파일을 제외했습니다.

<table>
<tr><th>항목</th><th>9회차</th><th>9회차 보완</th></tr>
<tr><td>일반 전투 PC</td><td>59.95 fps</td><td>59.96 fps</td></tr>
<tr><td>일반 전투 휴대폰</td><td>51.78 fps</td><td>54.52 fps</td></tr>
<tr><td>졸개 여덟 마리와 단선 대마왕 휴대폰</td><td>46.46 fps</td><td>47.00 fps</td></tr>
<tr><td>최종전 PC</td><td>59.70 fps</td><td>59.84 fps</td></tr>
<tr><td>최종전 휴대폰</td><td>59.54 fps</td><td>59.70 fps</td></tr>
<tr><td>졸개 여덟 마리와 최종전 PC</td><td>60.00 fps</td><td>60.00 fps</td></tr>
<tr><td>졸개 여덟 마리와 최종전 휴대폰</td><td>59.40 fps</td><td>59.40 fps</td></tr>
<tr><td>첫 화면 바이트</td><td>2,565,035</td><td>2,568,332</td></tr>
<tr><td>전체 바이트</td><td>13,231,130</td><td>13,234,427</td></tr>
<tr><td>콘솔 오류와 처리하지 못한 예외</td><td>각각 0건</td><td>각각 0건</td></tr>
<tr><td>HTTP 400 이상 응답</td><td>0</td><td>0</td></tr>
<tr><td>한국어 화면 금지 문장부호</td><td>0</td><td>0</td></tr>
<tr><td>벽 밀기</td><td>55,472회 중 관통 0건</td><td>55,472회 중 관통 0건</td></tr>
<tr><td>카메라</td><td>8,400회 중 내부 진입 0건</td><td>8,400회 중 내부 진입 0건</td></tr>
<tr><td>인물 위치 검사</td><td>7,950회</td><td>7,950회</td></tr>
<tr><td>r6d · r6e · r6f · r6g · r6h</td><td>통과</td><td>통과</td></tr>
<tr><td>r8 · r8b</td><td>통과</td><td>통과</td></tr>
<tr><td>r9</td><td>통과</td><td>통과</td></tr>
</table>

[일반 전투와 최종전 부하](./test/r9b_perf.log) · [졸개 여덟 마리](./test/r9b_crowd.log) · [최종전](./test/r9b_duel.log) · [벽과 카메라](./test/r9b_wall.log) · [6회차](./test/r9b_reg.log) · [8회차](./test/r9b_legacy.log)

9회차와 같은 원을 썼습니다. 위 겹침 수치는 충돌 원 사이의 거리입니다. 움직이는 망치 끝과 꼬리 등 모델의 전체 윤곽과 원이 5 cm 넘게 다른 부분은 [9회차 보고서 7절](./report_r9.md)에 적은 대로입니다.

## 5. 수정한 파일과 시험 방법

1. 게임에서는 [src/bodies.js](./src/bodies.js)만 수정했습니다. 프레임 시작 시 겹침을 줄이고 남은 이동 범위 안에서 조작을 반영합니다.
2. [README.md](./README.md)의 9회차 절에 한 줄을 덧붙였습니다.
3. 겹침 시험에 `test/r9b.mjs`, `test/r9bactors.mjs`, `test/r9b.py`를 추가했습니다. 캡처는 `test/r9bshots.py`로 만들었습니다.
4. `test/r9.js`의 동료 측정에도 프레임 시작 처리를 넣었습니다. `test/r9.py`, `test/r9verify.py`, `test/r9load.py`, `test/r9bot.py`는 보완판 시험을 별도로 실행하고 기록하도록 수정했습니다.
5. 보고서는 `report_r9b.md`이고 새 캡처는 `shots/r9b_unstick.png`입니다. 이전 캡처와 9회차 측정 기록은 유지했습니다. 홈페이지에는 올리지 않았습니다.

### 실행 명령

게임 폴더에서 PowerShell로 실행합니다. 보완 전의 두 기록은 보존하고 현재 코드만 시험합니다. 완주 기록을 새 이름으로 남기려면 마지막 세 줄에 있는 실행 이름을 함께 바꿉니다.

```powershell
node --no-warnings test/r9b.mjs
node --no-warnings test/r9b.mjs stress
node --no-warnings test/r9bactors.mjs
python -B test/r9b.py keys
python -B test/r9b.py shots
python -B test/r9b.py regress
python -B test/r9verify.py --r9b
node --no-warnings test/wall.mjs
python -B test/playtest.py regress r6d r6e r6f r6g r6h poses stats rig rollcheck grades rules metrics
python -B test/playtest.py r8 logic oldcombat edge8b artcheck
python -B test/playtest.py regress r6f crowd
python -B test/playtest.py r8 perf8
python -B test/r9b.py load
$env:R9_RUN = 'b_next'
python -B -u test/playtest.py timing trace artcheck guardlog r9 2>&1 | Out-File -Encoding utf8 test/r9b_next.log
python -B test/r9bot.py b_next
```
