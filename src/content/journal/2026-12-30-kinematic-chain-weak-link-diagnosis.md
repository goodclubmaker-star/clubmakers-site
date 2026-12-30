---
title: "키네마틱 시퀀스 그래프, 끊긴 연결고리를 찾는 법"
description: "프로와 아마추어의 분절별 각속도 이득과 감속을 비교해, 골반·흉곽·팔·클럽 가운데 어느 연결고리가 약한지 찾는 순서를 정리했습니다. 관절 일과 에너지 전달 연구, 개선 근거와 한계를 함께 다룹니다."
pubDate: 2026-12-30T00:00:00+09:00
category: series
series: swing-mechanics
seriesNo: 1
seriesPart: "PART 1. 역학의 기초"
tags: ["키네마틱 시퀀스", "키네마틱 체인", "골프 바이오메카닉스", "각속도", "관절 토크", "에너지 전달", "헤드스피드"]
cover: "/images/journal/2026-12-30-kinematic-chain-weak-link-diagnosis/01-deficit.jpg"
naverMobile: true
draft: false
---

키네마틱 시퀀스 그래프에서 먼저 볼 것은 봉우리의 순서가 아니라 분절 사이의 속도 이득과 감속입니다. 프로 19명과 아마추어 19명을 비교한 연구에서 가장 크게 벌어진 값은 팔의 감속이었습니다. 아마추어가 57% 작았습니다.

## 프로와 아마추어는 어느 고리에서 갈리나

[Cheetham 등(2008)](https://www.researchgate.net/publication/252236426_Comparison_of_Kinematic_Sequence_Parameters_between_Amateur_and_Professional_Golfers)은 두 집단의 다운스윙을 240Hz 전자기 센서로 쟀습니다. 헤드스피드는 109mph와 88mph였습니다.

| 최고 각속도(°/s) | 프로 | 아마추어 |
|---|---|---|
| 골반 | 477 | 395 |
| 흉곽 | 727 | 583 |
| 팔 | 980 | 763 |
| 클럽 | 2,254 | 1,790 |

네 값 모두 프로가 높습니다. 이 표만으로는 어디가 문제인지 알 수 없습니다. 앞 분절이 느리면 뒤 분절도 따라서 느려지기 때문입니다.

그래서 앞 분절보다 얼마나 더 빨라졌는지를 봅니다. 이것이 속도 이득(speed gain)입니다. 앞 분절의 부족분을 뺀, 그 고리만의 몫에 가깝습니다.

| 연결고리 | 프로 | 아마추어 | 차이 |
|---|---|---|---|
| 골반 최고 속도 | 477 | 395 | -17% |
| 골반 → 흉곽 이득 | 250 | 188 | -25% |
| 흉곽 → 팔 이득 | 253 | 185 | -27% |
| 팔 → 클럽 이득 | 1,274 | 1,027 | -19% |

![아마추어가 프로보다 낮은 비율을 연결고리별로 비교한 그래프, 팔 감속이 57퍼센트로 가장 큼](/images/journal/2026-12-30-kinematic-chain-weak-link-diagnosis/01-deficit.jpg)

감속은 더 크게 갈립니다. 흉곽의 평균 감속은 2.6과 1.6, 팔은 7.0과 3.0(k°/s²)이었습니다. 프로는 모두 임팩트 전에 골반이 느려졌지만, 아마추어는 그렇지 않은 사람이 있었습니다.

반면 최고 속도에 이르는 평균 시각은 두 집단이 통계로 다르지 않았습니다. 봉우리의 순서만 봐서는 두 집단을 가르기 어렵다는 뜻입니다.

## 왜 감속이 중요한가

앞 분절이 느려지는 것은 힘이 빠지는 현상이 아닙니다. 뒤 분절을 끌어 가속하면 앞 분절은 반대 방향의 토크를 받습니다. 감속은 그 상호작용이 남긴 흔적일 수 있습니다.

숙련 골퍼 66명을 잰 [Madrid 등(2020)](https://www.mdpi.com/2076-3417/10/17/5728)에서도 골반과 팔의 속도 감소가 큰 골퍼가 헤드스피드가 빨랐습니다. 같은 연구에서 엑스팩터 스트레치와 손목 코킹 범위는 헤드스피드와 뚜렷한 관계가 없었습니다.

다만 감속이 원인인지 결과인지는 각속도만으로 알 수 없습니다. 근육이 일부러 멈춘 것과 뒤 분절에 끌려 느려진 것이 그래프에서는 같은 모양입니다.

## 각속도 뒤에 있는 힘을 본다

원인을 가르려면 운동역학(kinetics)이 필요합니다. 관절이 낸 토크에 각속도를 곱하면 파워, 그것을 시간으로 더하면 일이 됩니다.

[Nesbit과 Serrano(2005)](https://www.jssm.org/volume04/iss4/cap/jssm-04-520.pdf)는 골퍼 4명의 관절 일을 역동역학으로 계산했습니다. 핸디캡 0인 골퍼는 다운스윙 동안 몸 전체에서 1,452J의 일을 했고, 클럽에 전달된 것은 355J로 24.5%였습니다.

![핸디캡 0 골퍼의 다운스윙 관절 일 비율, 척추 43, 고관절 29, 상지 25, 무릎과 발목 4퍼센트](/images/journal/2026-12-30-kinematic-chain-weak-link-diagnosis/02-joint-work.jpg)

척추와 고관절이 약 72%를 냈습니다. 손목은 두 쪽을 합쳐 6% 정도였습니다. 클럽이 가장 빠르다고 손목이 가장 많이 일한 것은 아닙니다.

[Takagi(2018)](https://commons.nmu.edu/cgi/viewcontent.cgi?article=1414&context=isbs)는 반대로 클럽 쪽에서 거슬러 계산했습니다. 숙련 골퍼 16명에서 클럽에 들어간 에너지의 몫은 이렇게 나뉘었습니다.

| 움직임 | 일 | 비율 |
|---|---|---|
| 골반 회전 | 148.2J | 45% |
| 허리 관절 회전 | 78.4J | 24% |
| 어깨 관절 회전 | 71.3J | 22% |
| 손목 회전 | 27.1J | 8% |

계산 방법이 달라 두 연구의 숫자를 직접 견줄 수는 없습니다. 그래도 클럽 에너지의 큰 몫이 몸의 중심부에서 온다는 방향은 같습니다.

## 연결고리별 진단표

아래 신호는 위 연구에서 가져왔고, 원인 후보와 확인 방법은 역학 원리에서 끌어낸 추론입니다. 이 진단표 자체를 검증한 연구는 찾지 못했습니다.

### 고리 1. 지면 → 골반

- **신호**: 골반의 최고 속도부터 낮습니다.
- **원인 후보**: 양발의 지면반력이 만드는 회전 모멘트가 작거나, 고관절이 내는 일이 부족합니다.
- **확인**: 힘판으로 앞발의 수평 힘과 모멘트를 봅니다. 힘판이 없으면 점프 높이와 고관절 근력으로 힘의 여유를 봅니다.
- **근거**: 숙련 골퍼 63명에서 앞발의 뒤쪽 힘과 드라이버 헤드스피드의 상관은 0.46이었습니다([Watson 등 2026의 정리](https://pmc.ncbi.nlm.nih.gov/articles/PMC13198453/)).

### 고리 2. 골반 → 흉곽

- **신호**: 골반 속도는 충분한데 흉곽의 이득이 작습니다. 골반의 감속도 약합니다.
- **원인 후보**: 허리와 등이 내는 토크가 작거나, 상체가 골반과 함께 돌아 힘을 낼 거리가 짧습니다.
- **확인**: 골반을 고정한 상체 회전 범위와, 앉아서 던지는 메디신볼 속도를 나눠 봅니다. 범위가 부족한지 힘이 부족한지 갈립니다.

### 고리 3. 흉곽 → 팔

- **신호**: 흉곽까지는 정상인데 팔의 이득이 작고 흉곽이 느려지지 않습니다.
- **원인 후보**: 팔이 흉곽에 붙어 함께 돌거나, 어깨 관절의 토크가 늦게 나옵니다.
- **확인**: 어깨 관절의 상대 각도를 시간에 따라 봅니다. 흉곽 각속도와 팔 각속도의 차이가 언제 벌어지는지가 핵심입니다.

### 고리 4. 팔 → 클럽

- **신호**: 팔 속도는 높은데 클럽의 이득이 작고 팔의 감속이 약합니다.
- **원인 후보**: 손목 각도가 일찍 풀려 이미 이득을 써 버렸거나, 손이 지나는 길의 반지름이 줄지 않습니다.
- **확인**: 손목 각도와 손의 경로를 함께 봅니다. [Nesbit과 McGinnis(2009)](https://www.jssm.org/volume08/iss2/cap/jssm-08-235.pdf)는 네 골퍼 모두 손의 경로가 원이 아니고 반지름이 계속 바뀐다고 보고했습니다.
- **근거**: 2차원 모의실험에서 손목 토크를 늦게 더하면 헤드스피드가 약 9% 늘었습니다([Sprigings와 Neal, 2000](https://www.researchgate.net/publication/286849524_An_Insight_into_the_Importance_of_Wrist_Torque_in_Driving_the_Golfball_A_Simulation_Study)). 이른 때가 아니라 다운스윙 후반이라는 조건이 붙습니다.

## 어느 고리부터 고치나

앞 고리부터 봅니다. 뒤 고리의 이득은 앞 고리의 상태에 영향을 받기 때문입니다.

1. 절대 속도와 이득을 나눠 적습니다.
2. 이득이 작은 고리 가운데 가장 앞의 것을 고릅니다.
3. 그 앞 분절이 느려지는지 확인합니다.
4. 힘의 부족, 범위의 부족, 시점의 문제로 원인을 나눕니다.
5. 원인 하나에 개입 하나를 정하고 같은 조건으로 다시 잽니다.

## 개선 방법과 근거의 세기

| 원인 | 개입 | 지금까지의 근거 |
|---|---|---|
| 힘 부족 | 전신 저항 훈련 6~12주 | 여러 대조 연구, 규모 작음 |
| 빠르게 내는 힘 부족 | 점프, 메디신볼 던지기 | 헤드스피드와 관련 큼, 훈련 연구는 적음 |
| 고관절 범위 부족 | 폼롤러와 동적 스트레칭 | 즉시 효과만 확인 |
| 시점과 협응 | 순서 연습, 피드백 | 풀스윙 근거 부족 |

**힘.** [Brazier 등의 문헌고찰](https://repository.essex.ac.uk/43284/1/brazier-et-al-2025-the-effect-of-physical-training-on-hitting-performance-in-sport-a-systematic-review.pdf)에 실린 골프 연구에서 훈련군의 헤드스피드 변화는 대부분 1.5\~5% 증가였습니다. 줄어든 연구와 15% 늘었다는 연구도 하나씩 있습니다. 한 연구의 인원은 10\~39명입니다.

**빠른 힘.** 20편을 종합한 [Brennan 등(2024)](https://pmc.ncbi.nlm.nih.gov/articles/PMC11239735)에서 점프 충격량은 헤드스피드와 가장 관련이 컸습니다. 유연성은 유의한 관련이 없었습니다.

**고관절.** 성인 남성 22명의 [교차 시험](https://pmc.ncbi.nlm.nih.gov/articles/PMC10379059)에서 폼롤러와 스트레칭 뒤 스윙 중 앞쪽 고관절의 안쪽 회전이 1.2° 늘었습니다. 헤드스피드는 재지 않았습니다.

**협응.** 골프 운동학습 연구 52편을 모은 [문헌고찰](https://pmc.ncbi.nlm.nih.gov/articles/PMC10899359/)은 대부분 초보자의 단순한 퍼팅을 다뤘습니다. 특정 드릴이 특정 고리의 이득을 키운다는 직접 근거는 아직 찾지 못했습니다.

## 이 진단의 한계

- **순서 자체가 논쟁 중입니다.** Takagi의 연구에서는 골반부터 어깨까지의 파워가 거의 동시에 정점에 이르렀습니다. 차례로 터져야만 효율적이라고 단정할 수 없습니다.
- **프로의 값은 정답이 아닙니다.** Cheetham의 두 집단은 실력과 헤드스피드가 함께 달라, 무엇 때문에 생긴 차이인지 나눌 수 없습니다. 한 사람당 스윙도 하나였습니다.
- **관절 일은 직접 잰 값이 아닙니다.** 신체 질량과 관절 중심을 가정한 모델의 계산값입니다. Nesbit 연구는 4명, 한 스윙씩입니다.
- **장비가 다르면 비교할 수 없습니다.** 회전축을 정하는 방법과 필터에 따라 각속도와 시점이 바뀝니다.
- **관련과 원인은 다릅니다.** 감속이 큰 골퍼가 빨랐다고 해서 일부러 골반을 멈추면 빨라진다는 뜻은 아닙니다.

## 자주 묻는 질문

### 키네마틱 시퀀스에서 가장 먼저 볼 것은 무엇인가요

분절 사이의 속도 이득입니다. 최고 속도만 보면 앞 분절이 느려서 생긴 부족과 그 고리 자체의 부족을 구분할 수 없습니다.

### 골반이 멈춰야 헤드스피드가 나오나요

임팩트 전에 골반이 느려지는 모습은 프로에게서 뚜렷합니다. 하지만 힘을 넘긴 결과일 수 있어, 일부러 멈추는 연습의 근거로 쓰기는 어렵습니다.

### 손목 힘을 키우면 비거리가 늘어나나요

관절 일을 계산한 연구에서 손목의 몫은 6% 안팎이었습니다. 모의실험에서는 손목 토크가 다운스윙 후반에 더해질 때 헤드스피드가 약 9% 늘었습니다. 크기보다 시점이 중요합니다.

## 참고문헌

- Cheetham PJ 등(2008). Comparison of Kinematic Sequence Parameters between Amateur and Professional Golfers. Science and Golf V, 30-36.
- Madrid MV 등(2020). Association between the On-Plane Angular Motions of the Axle-Chain System and Clubhead Speed in Skilled Male Golfers. Applied Sciences 10(17):5728.
- Nesbit SM, Serrano M(2005). Work and power analysis of the golf swing. J Sports Sci Med 4:520-533.
- Nesbit SM, McGinnis R(2009). Kinematic analyses of the golf swing hub path. J Sports Sci Med 8:235-246.
- Takagi T(2018). Joint motions affecting the energy transfer to the club during the golf swing. ISBS Proceedings 36:972-975.
- Sprigings EJ, Neal RJ(2000). An Insight into the Importance of Wrist Torque in Driving the Golfball. J Appl Biomech 16(4):356-366. 초록만 확인했습니다.
- Watson A 등(2026). Ground Reaction Force and Centre of Pressure During the Golf Swing. Sports Medicine 56:1191-1212.
- Brennan A 등(2024). Associations Between Physical Characteristics and Golf Clubhead Speed. Sports Medicine 54:1553-1577.
- Brazier TA 등(2026). The effect of physical training on hitting performance in sport. Int J Sports Sci Coach 21(2):1246-1257.
- Hamada Y 등(2023). Immediate Effects of Foam Roller and Stretching to the Lead Hip on Golfers Swing. Healthcare 11(14):2001.
- Barzyk P, Gruber M(2024). Motor learning in golf. Front Sports Act Living 6:1324615.

차이 비율과 그래프는 논문의 수치로 새로 계산하고 그렸습니다.
