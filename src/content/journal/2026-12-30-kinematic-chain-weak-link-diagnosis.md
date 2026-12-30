---
title: "키네마틱 시퀀스 그래프, 끊긴 연결고리를 찾는 법"
description: "프로와 아마추어의 분절별 각속도 이득과 감속을 비교해, 골반·흉곽·팔·클럽 가운데 어느 연결고리가 약한지 찾는 순서를 정리했습니다. 관절 일과 에너지 전달 연구, 개선 근거와 한계를 함께 다룹니다."
pubDate: 2026-12-30T00:00:00+09:00
updatedDate: 2026-12-31T00:00:00+09:00
category: series
series: swing-mechanics
seriesNo: 33
seriesPart: "PART 7. 키네마틱 그래프의 이상 패턴"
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

반면 최고 속도에 이르는 평균 시각은 두 집단이 통계로 다르지 않았습니다. 봉우리의 시각만 봐서는 두 집단을 가르기 어렵다는 뜻입니다.

## 순서보다 크기를 먼저 보는 이유

숙련 골퍼끼리 비교해도 비슷합니다. [Madrid 등(2020)](https://www.mdpi.com/2076-3417/10/17/5728)은 핸디캡 3 이하 남성 66명에서 정점의 시각과 크기가 드라이버 헤드스피드와 얼마나 관련되는지 나눠 봤습니다.

![숙련 골퍼 66명의 헤드스피드와 정점 시각, 정점 크기의 상관 비교, 크기의 상관이 더 큼](/images/journal/2026-12-30-kinematic-chain-weak-link-diagnosis/04-time-vs-size.jpg)

| 헤드스피드와의 상관 | 골반선 | 어깨선 | 팔 |
|---|---|---|---|
| 정점의 시각 | -0.01 | 0.18 | 0.08 |
| 정점의 크기 | 0.45 | 0.46 | 0.55 |
| 정점 이후 줄어든 양 | 0.48 | 0.15 | 0.10 |

시각은 셋 다 통계로 의미가 없었고, 크기는 셋 다 의미가 있었습니다. 줄어든 양은 골반만 의미가 있었습니다. 줄어든 양은 많이 줄수록 양수가 되도록 부호를 바꿔 적었습니다.

순서를 버리자는 말은 아닙니다. 정상급 14명을 잰 [Lee 등(2026)](https://doi.org/10.1177/17479541261429479)에서는 다운스윙이 골반 → 몸통 → 팔 → 클럽 순서일 때 헤드스피드가 약 7.5km/h 높았습니다. 뚜렷하게 느린 두 순서는 모두 몸통이 가장 먼저였습니다.

다만 그 순서가 나온 스윙은 42번 중 13번뿐이었고, 느린 두 순서는 4번과 3번이었습니다. 순서는 몸통이 가장 먼저인지 보는 데 쓰고, 고리의 세기는 크기로 봅니다. 순서의 자세한 결과는 [키네마틱 시퀀스 글](/journal/2026-12-30-kinematic-sequence-golf-swing-order/)에 있습니다.

## 감속은 원인인가 결과인가

앞 분절이 느려지는 이유를 두고 두 가지 설명이 있습니다. 몸이 일부러 멈춘다는 설명과, 뒤 분절이 앞 분절을 뒤로 밀어 느려진다는 설명입니다.

던지기와 차기를 분석한 [Putnam(1993)](https://www.sciencedirect.com/science/article/abs/pii/002192909390084R)은 뒤쪽을 꼽았습니다. 앞 분절의 감속은 대부분 뒤 분절의 움직임이 앞 분절에 미친 영향이라는 것입니다.

투수 16명을 분석한 [Naito(2021)](https://doi.org/10.1242/jeb.227207)는 근육의 역할을 더했습니다. 어깨 관절의 근육 토크가 통로가 되어 몸통의 에너지를 팔로 넘기고, 그 과정에서 몸통이 느려집니다. 몸통의 감속은 어깨가 제대로 일한 흔적인 셈입니다.

골프에서도 골반의 감속은 헤드스피드와 관련이 있었습니다. 앞의 Madrid 연구에서 골반이 많이 느려진 골퍼일수록 드라이버 헤드스피드가 빨랐습니다. 상관은 약 0.48입니다.

팔의 감속은 드라이버 헤드스피드와 뚜렷한 관계가 없었습니다. 키를 보정한 속도에서만 약한 관계가 나왔습니다. 프로와 아마추어를 가르는 신호가 숙련자들 사이의 차이까지 설명하지는 않습니다.

그래서 감속은 진단의 단서로 쓰되 연습의 목표로 삼지 않습니다. 골반을 억지로 멈추는 것은 결과를 흉내 내는 일일 수 있습니다.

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
- **근거 1**: 프로 3명의 [사례 연구](https://commons.nmu.edu/cgi/viewcontent.cgi?article=1254&context=isbs)에서 클럽이 받은 일 213J 가운데 손목 토크의 몫은 약 15%였습니다. 나머지는 손이 클럽을 당기는 힘에서 왔습니다.
- **근거 2**: 2차원 모의실험에서 손목 토크를 늦게 더하면 헤드스피드가 약 9% 늘었습니다([Sprigings와 Neal, 2000](https://www.researchgate.net/publication/286849524_An_Insight_into_the_Importance_of_Wrist_Torque_in_Driving_the_Golfball_A_Simulation_Study)). 이른 때가 아니라 다운스윙 후반이라는 조건이 붙습니다.

## 어느 고리부터 고치나

앞 고리부터 봅니다. 뒤 고리의 이득은 앞 고리의 상태에 영향을 받기 때문입니다.

1. 절대 속도와 이득을 나눠 적습니다.
2. 이득이 작은 고리 가운데 가장 앞의 것을 고릅니다.
3. 그 앞 분절이 느려지는지 확인합니다.
4. 힘의 부족, 범위의 부족, 시점의 문제로 원인을 나눕니다.
5. 원인 하나에 개입 하나를 정하고 같은 조건으로 다시 잽니다.

## 훈련은 실제로 어느 고리를 바꿨나

훈련 전후의 분절 속도를 표로 보고한 연구 두 편을 먼저 봅니다. 그 표에서 속도 이득을 다시 계산하면 어느 고리가 달라졌는지 볼 수 있습니다.

[Bull과 Bridge(2012)](https://www.golfsciencejournal.org/api/v1/articles/4948-the-effect-of-an-8-week-plyometric-exercise-program-on-golf-swing-kinematics.pdf)는 핸디캡 5 미만 남성 16명을 무작위로 나눴습니다. 훈련군은 점프와 4kg 메디신볼 던지기를 8주 동안 주 2회 했습니다.

| 고리(°/s) | 훈련군 전 → 후 | 비교군 전 → 후 |
|---|---|---|
| 골반 최고 속도 | 490 → 513 | 443 → 457 |
| 골반 → 흉곽 이득 | 255 → 257 | 275 → 277 |
| 흉곽 → 팔 이득 | 123 → 160 | 187 → 174 |
| 팔 → 손 이득 | 615 → 632 | 533 → 496 |

가장 많이 달라진 곳은 흉곽에서 팔로 가는 고리입니다. 훈련군은 이득이 30% 늘었고 비교군은 줄었습니다. 팔과 손의 최고 속도 증가는 통계로도 의미가 있었습니다.

[Parker 등(2017)](https://pmc.ncbi.nlm.nih.gov/articles/PMC5725976/)의 9주 연구도 같은 방향입니다. 숙련 골퍼 20명 가운데 서서 몸을 돌리는 등속성 훈련을 더한 집단은 흉곽 → 팔 이득이 319에서 358로 늘었습니다. 평소 훈련을 이어 간 집단은 304에서 322였습니다.

![두 훈련 연구에서 흉곽에서 팔로 가는 속도 이득의 훈련 전후 비교](/images/journal/2026-12-30-kinematic-chain-weak-link-diagnosis/03-training-gain.jpg)

두 연구 모두 골반 → 흉곽 이득은 거의 그대로였습니다. 회전 파워 훈련이 모든 고리를 고르게 키우지는 않는다는 뜻으로 읽을 수 있습니다.

헤드스피드까지 이어졌는지는 분명하지 않습니다. Bull 연구는 클럽을 재지 않았습니다. Parker 연구에서 헤드스피드는 두 집단 모두 1m/s도 늘지 않았고, 저자들도 향상으로 보지 않았습니다.

초보자에게는 무거운 도구를 휘두르는 훈련이 있습니다. [안종성(2025)](https://ijass.sports.re.kr/v.37/1/35/935)은 구력 1년 이하 남성 24명을 둘로 나눠 4주 동안 비교했습니다. 5kg 클럽벨을 더한 집단은 스윙만 한 집단보다 골반, 몸통, 손목의 최고 속도가 더 좋아졌습니다.

같은 저자의 [12주 연구](https://kjss.sports.re.kr/assets/pdf/395/journal-29-1-63.pdf)에서는 골반의 정점 시점도 집단에 따라 다르게 변했습니다. 두 연구 모두 초보자가 대상이고 무작위 배정이 적혀 있지 않아, 숙련 골퍼에게 넓히기는 어렵습니다.

## 원인별 개선 방법과 근거의 세기

| 원인 | 개입 | 근거의 세기 |
|---|---|---|
| 빠르게 내는 회전력 부족 | 메디신볼 던지기, 점프 | 중간: 팔 고리의 변화를 직접 잼 |
| 전신의 힘 부족 | 저항 훈련 6~12주 | 중간: 헤드스피드 연구 여럿, 고리는 안 잼 |
| 고관절 범위 부족 | 폼롤러, 동적 스트레칭 | 약함: 즉시 효과만 확인 |
| 시점과 협응 | 무거운 클럽벨 휘두르기 | 약함: 초보자 연구 두 편, 무작위 배정 미기재 |

**신체 훈련 전체.** 33개 연구, 798명을 모은 [Johansen 등(2026)](https://repository.mdx.ac.uk/item/368zvz)에서 훈련군은 비교군보다 헤드스피드가 평균 1.05m/s, 캐리가 9.33m 더 늘었습니다. 저자들은 근거의 확실성을 낮음으로 평가했습니다.

**저항 훈련.** [Brazier 등의 문헌고찰](https://repository.essex.ac.uk/43284/1/brazier-et-al-2025-the-effect-of-physical-training-on-hitting-performance-in-sport-a-systematic-review.pdf)에 실린 골프 연구에서 훈련군의 헤드스피드는 대부분 1.5\~5% 늘었습니다. 줄어든 연구와 15% 늘었다는 연구도 하나씩 있습니다. 한 연구의 인원은 10\~39명입니다.

**힘과 유연성.** 20편을 종합한 [Brennan 등(2024)](https://pmc.ncbi.nlm.nih.gov/articles/PMC11239735)에서 헤드스피드와 가장 관련이 큰 것은 점프 충격량이었습니다. 유연성은 유의한 관련이 없었습니다.

**고관절.** 성인 남성 22명의 [교차 시험](https://pmc.ncbi.nlm.nih.gov/articles/PMC10379059)에서 폼롤러와 스트레칭 뒤 스윙 중 앞쪽 고관절의 안쪽 회전이 1.2° 늘었습니다. 헤드스피드는 재지 않았습니다.

**효과가 없던 연구도 있습니다.** [Langdown 등(2022)](https://oro.open.ac.uk/82552/1/OHS%20and%20golf%20swing%20kinematics%20-%20Author%20details%20-%20Final%20accepted%20ORO.pdf)은 37명 가운데 21명에게 교정 운동과 근력 운동을 8주 동안 시켰습니다. 맨몸 스쿼트 자세는 좋아졌지만 스윙 자세와 헤드스피드는 달라지지 않았습니다.

몸의 검사 결과가 좋아지는 것과 스윙이 바뀌는 것은 다른 일입니다. 약한 고리에 맞는 훈련인지, 스윙으로 옮겨졌는지를 따로 재야 합니다.

## 이 진단의 한계

- **순서 자체가 논쟁 중입니다.** Madrid와 Lee의 결과는 상관과 관찰이라 원인을 말해 주지 않습니다. Lee 연구는 14명이 세 번씩 친 결과이고, 표에 오기로 보이는 값도 있습니다. Takagi의 연구에서는 골반부터 어깨까지의 파워가 거의 동시에 정점에 이르렀습니다. 차례로 터져야만 효율적이라고 단정할 수 없습니다.
- **프로의 값은 정답이 아닙니다.** Cheetham의 두 집단은 실력과 헤드스피드가 함께 달라, 무엇 때문에 생긴 차이인지 나눌 수 없습니다. 한 사람당 스윙도 하나였습니다.
- **관절 일은 직접 잰 값이 아닙니다.** 신체 질량과 관절 중심을 가정한 모델의 계산값입니다. Nesbit 연구는 4명, 한 스윙씩입니다.
- **장비가 다르면 비교할 수 없습니다.** 회전축을 정하는 방법과 필터에 따라 각속도와 시점이 바뀝니다.
- **훈련 연구의 이득은 다시 계산한 값입니다.** 집단 평균의 차이로 구했고, 이득 자체의 통계 검정은 원문에 없습니다. 두 연구의 집단은 각각 8명과 10명이고, Parker 연구는 참가자가 집단을 골랐습니다.
- **고리에 맞춰 처방한 연구는 없습니다.** 약한 고리를 먼저 진단하고 그에 맞는 훈련을 나눠 준 연구는 찾지 못했습니다. 이 글의 순서는 검증이 필요한 가설입니다.

## 자주 묻는 질문

### 키네마틱 시퀀스에서 가장 먼저 볼 것은 무엇인가요

분절 사이의 속도 이득입니다. 최고 속도만 보면 앞 분절이 느려서 생긴 부족과 그 고리 자체의 부족을 구분할 수 없습니다.

### 골반이 멈춰야 헤드스피드가 나오나요

골반이 많이 느려진 숙련 골퍼일수록 헤드스피드가 빨랐습니다. 하지만 뒤 분절로 힘을 넘긴 결과일 수 있어, 일부러 멈추는 연습의 근거로 쓰기는 어렵습니다.

### 어떤 훈련이 팔로 가는 힘을 키우나요

8주 동안 점프와 메디신볼 던지기를 한 골퍼들은 흉곽에서 팔로 가는 속도 이득이 30% 늘었습니다. 다만 8명의 결과이고 헤드스피드는 재지 않았습니다.

### 손목 힘을 키우면 비거리가 늘어나나요

관절 일을 계산한 연구에서 손목의 몫은 6% 안팎이었습니다. 모의실험에서는 손목 토크가 다운스윙 후반에 더해질 때 헤드스피드가 약 9% 늘었습니다. 크기보다 시점이 중요합니다.

## 참고문헌

- Cheetham PJ 등(2008). Comparison of Kinematic Sequence Parameters between Amateur and Professional Golfers. Science and Golf V, 30-36.
- Madrid MV 등(2020). Association between the On-Plane Angular Motions of the Axle-Chain System and Clubhead Speed in Skilled Male Golfers. Applied Sciences 10(17):5728.
- Lee J, Ehrlich J, Cain C(2026). The effects of different kinematic sequences of the elite golf swing on clubhead speed. Int J Sports Sci Coach. doi:10.1177/17479541261429479
- Nesbit SM, Serrano M(2005). Work and power analysis of the golf swing. J Sports Sci Med 4:520-533.
- Nesbit SM, McGinnis R(2009). Kinematic analyses of the golf swing hub path. J Sports Sci Med 8:235-246.
- Takagi T(2018). Joint motions affecting the energy transfer to the club during the golf swing. ISBS Proceedings 36:972-975.
- Sprigings EJ, Neal RJ(2000). An Insight into the Importance of Wrist Torque in Driving the Golfball. J Appl Biomech 16(4):356-366. 초록만 확인했습니다.
- Putnam CA(1993). Sequential motions of body segments in striking and throwing skills. J Biomech 26(Suppl 1):125-135. 초록만 확인했습니다.
- Naito K(2021). Time-varying motor control strategy for proximal-to-distal sequential energy distribution. J Exp Biol 224(20):jeb227207.
- Okamoto A(2017). The contribution of joint torque to the acceleration of the clubhead during the downswing phase in golf. ISBS Proceedings 35:1016-1019.
- Bull M, Bridge MW(2012). The Effect of an 8-Week Plyometric Exercise Program on Golf Swing Kinematics. Int J Golf Sci 1:42-53.
- Parker J 등(2017). Effects of nine weeks isokinetic training on power, golf kinematics, and driver performance in pre-elite golfers. BMC Sports Sci Med Rehabil 9:21.
- An J(2025). The Effect of Reactive Neuromuscular Training on Golf Swing Kinematic Sequence. Int J Appl Sports Sci 37(1):35-45.
- 안종성(2018). 관성 과부하 원리를 접목한 12주간의 반응 신경계 훈련에 따른 골프 스윙 협응 패턴의 변화. 체육과학연구 29(1):63-75.
- Langdown BL 등(2022). The influence of an eight-week strength and corrective exercise intervention on the overhead deep squat and golf swing kinematics. J Strength Cond Res.
- Watson A 등(2026). Ground Reaction Force and Centre of Pressure During the Golf Swing. Sports Medicine 56:1191-1212.
- Brennan A 등(2024). Associations Between Physical Characteristics and Golf Clubhead Speed. Sports Medicine 54:1553-1577.
- Johansen M 등(2026). Effects of physical training interventions on golf shot performance. Sports Medicine. doi:10.1007/s40279-026-02531-3. 초록만 확인했습니다.
- Brazier TA 등(2026). The effect of physical training on hitting performance in sport. Int J Sports Sci Coach 21(2):1246-1257.
- Hamada Y 등(2023). Immediate Effects of Foam Roller and Stretching to the Lead Hip on Golfers Swing. Healthcare 11(14):2001.
- Barzyk P, Gruber M(2024). Motor learning in golf. Front Sports Act Living 6:1324615.

차이 비율, 훈련 연구의 속도 이득, 그래프는 논문의 수치로 새로 계산하고 그렸습니다.
