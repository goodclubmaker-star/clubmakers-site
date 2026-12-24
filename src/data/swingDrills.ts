// 스윙공작소 드릴 — 결점별 연습 (홈페이지 /swing-app/drills/ 와 앱이 같은 자료를 쓴다)
// - slug 는 앱 결점 키의 밑줄(_)을 빼기표(-)로 바꾼 것: early_extension → /swing-app/drills/early-extension/
// - 원인 설명은 TPI 스윙 특성 설명을 읽고 쉬운 말로 다시 쓴 것. 결점마다 tpi 에 원문 주소를 둔다
// - videoOnly: 글에는 목적만 있고 동작은 영상에만 나오는 드릴
export type Link = { url: string; label: string };
export type Drill = { id: string; name: string; alias?: string; how: string; link?: Link; videoOnly?: boolean };
export type Film = { id: string; name: string; alias: string; who: string; look: string; steps: [number, string][]; src: string; poster: string };
export type When = 'address' | 'back' | 'down' | 'through' | 'any';
export type Fault = { slug: string; name: string; en: string; when: When; tag: string; what: string; body: string; move?: string; club?: string; clubLink?: Link; films: string[]; drills: string[]; prep: string[]; tpi?: string; note?: string };

/** 자료를 고친 날 (앱과 올리기 도구가 새 자료인지 알아보는 값) */
export const UPDATED = '2026-12-24.1';
const V = 'v1';                                            // 영상을 새로 만들면 올린다(브라우저가 옛 영상을 쓰지 않게)
const film = (id: string, name: string, alias: string, who: string, look: string, steps: [number, string][]): Film =>
  ({ id, name, alias, who, look, steps, src: `/images/drills/${id}.${V}.mp4`, poster: `/images/drills/${id}.${V}.webp` });

/** 3D 골퍼(스윙공작소 앱과 같은 사람)가 보여 주는 드릴. look 은 주황색으로 칠한 볼 곳, steps 의 숫자는 그 설명이 시작되는 초 */
export const FILMS: Film[] = [
  film('ms-24', '발 모았다 내딛기', '스텝 체인지', '내려올 때 하체가 늦는 분', '앞다리와 골반', [[0, '두 발을 모으고 섭니다.'], [0.6, '클럽이 올라가는 동안 앞발을 목표 쪽으로 내딛습니다.'], [1.46, '앞발로 버티며 끝까지 칩니다.']]),
  film('ms-28', '허리 높이에서 멈췄다 치기', '펠빅 펀치', '팔이 먼저 내려오는 분', '골반과 두 다리', [[0, '8번 아이언으로 탑까지 올립니다.'], [2.05, '샤프트가 지면과 나란한 곳에서 멈춥니다.'], [3.05, '다시 들지 말고, 땅을 밀며 바로 칩니다.']]),
  film('ms-26', '벽에 엉덩이 대고 돌기', '버트 어게인스트 월', '임팩트 때 몸이 일어나는 분', '벽에 닿은 엉덩이', [[0, '엉덩이를 벽에 가볍게 대고 어드레스합니다.'], [0.5, '올라갈 때 뒤쪽 엉덩이가 벽에 남습니다.'], [2.1, '내려오며 앞쪽 엉덩이로 벽을 바꿔 댑니다.']]),
  film('ms-17', '팔 사이에 공 끼우기', '엘보우 투게더', '앞팔이 굽고 벌어지는 분', '두 팔 간격', [[0, '두 팔 사이에 작은 공을 끼웁니다.'], [0.5, '공이 빠지지 않게 가슴을 돌려 올립니다.'], [1.8, '팔이 아니라 가슴으로 돌아 보냅니다.']]),
  film('ms-13', '밴드 두르고 버티기', '브레이스 레그 백스윙', '백스윙 때 하체가 밀리는 분', '밴드를 미는 두 다리', [[0, '무릎 위에 밴드를 두르고 섭니다.'], [0.5, '무릎으로 밴드를 밀며 올라갑니다.'], [1.9, '다리가 버티는 만큼만 돌고 멈춥니다.']]),
  film('ms-12', '팔짱 끼고 가슴만 돌리기', '토르소 백스윙 뉴트럴', '백스윙 때 골반이 너무 도는 분', '골반과 허리 앞 막대', [[0, '두 팔을 가슴에 모으고 어드레스합니다.'], [0.5, '가슴을 돌립니다. 막대는 많이 따라 돌지 않게 버팁니다.'], [1.7, '허리가 젖혀지지 않은 채 멈췄다가 돌아옵니다.']]),
];

const T = 'https://www.titleist.com', P = 'https://www.mytpi.com/improve-my-game/swing-characteristics', G = 'https://golf.com/instruction';
const v = (url: string, label = '영상'): Link => ({ url, label });
const D: Drill[] = [
  // ── 자세
  { id: 'ms-01', name: '골반 가운데 찾기', alias: '펠빅 틸트', how: '어드레스 자세에서 골반을 앞뒤로 천천히 기울입니다. 허리가 꺾이지도 말리지도 않은 가운데에서 멈춥니다.', link: v(`${P}/s-posture`, 'TPI 글') },
  { id: 'ms-07', name: '고관절로 접기', alias: '힙 바 힌지', how: '클럽을 고관절 앞에 대고 그 선에서 몸을 접습니다. 허리가 아니라 고관절로 숙이는 자세를 익힙니다.', link: v(`${P}/c-posture`, 'TPI 글') },
  { id: 'ms-08', name: '등 뒤에 클럽 세우기', how: '클럽을 등 뒤에 세워 머리, 등, 꼬리뼈에 댑니다. 세 곳이 떨어지지 않게 고관절부터 숙입니다.' },
  { id: 'bp-14', name: 'W자로 팔 벌려 돌기', alias: 'W-턴', how: '팔을 W 모양으로 벌려 등을 편 채 상체를 돌립니다. 등이 굽지 않은 회전을 익힙니다.', link: v(`${P}/c-posture`, 'TPI 글') },
  { id: 'ms-18', name: '배에 힘 주고 백스윙', alias: '퓨빅 본 투 립 케이지', how: '두덩뼈와 갈비뼈 사이를 가깝게 둔 채 백스윙합니다. 허리가 젖혀지는 것을 막습니다.', link: v(`${P}/reverse-spine-angle`, 'TPI 글') },
  { id: 'bp-19', name: '숙인 각도대로 어깨 돌리기', alias: '스윕 더 더스트', how: '숙인 자세를 지킨 채, 어깨가 그 각도대로 돌게 백스윙합니다.', link: v(`${P}/flat-shoulder-plane`, 'TPI 글') },
  { id: 'ms-21', name: '앞 어깨 낮게 두고 돌기', alias: '리드 힙 하이 숄더 로우', how: '앞쪽 골반은 살짝 높게, 앞 어깨는 낮게 두고 돌립니다.', link: v(`${P}/flat-shoulder-plane`, 'TPI 글') },
  { id: 'n01', name: '의자 드릴', how: '의자를 써서 뒤쪽 무릎 굽힘을 지키며 백스윙합니다. 하체가 버티는 만큼 상체가 감깁니다.', link: v('https://www.todays-golfer.com/tips-and-tuition/swing-drills/video-tips/2010/november/create-resistance-home-drill', '글') },
  // ── 얼리 익스텐션
  { id: 'n04', name: '스틱 따라 엉덩이 빼기', alias: '힙 45 드릴', how: '두 발 사이에 스틱을 45도로 놓습니다. 탑에 이르기 직전 앞발 앞쪽을 누르고, 벨트 버클을 스틱을 따라 뒤로 뺍니다.', link: v(`${G}/struggle-early-extension-drill-can-help`, '글과 영상') },
  { id: 'n06', name: '뒷발 밑에 접시 깔기', alias: '미끄럼판 드릴', how: '뒷발 밑에 종이 접시나 미끄럼판을 깝니다. 절반쯤 내려와 멈추고, 뒷발을 뒤로 밉니다. 골반이 공 쪽으로 나가지 않습니다.', link: v('https://www.titleist.co.uk/videos/instruction/torque-force-slider-drill', '영상 2분') },
  { id: 'n23', name: '버클을 뒤꿈치로', how: '벨트 버클이 뒷발 뒤꿈치를 보게 하며 내려옵니다. 엉덩이는 뒤에, 가슴은 아래에 남습니다.', link: v(`${T}/videos/instruction/9-ball-motor-training-drill`, '영상 7분') },
  { id: 'n24', name: '다리에 밴드 두르고 치기', how: '밴드를 다리에 두르고, 끝까지 팽팽하게 지키며 칩니다. 몸이 일어나기 어렵습니다.', link: v(`${G}/practice-training-aid-cure-early-extension/`, '글과 영상') },
  { id: 'n25', name: '클럽 메고 돌기', how: '클럽을 어깨에 메고 뒷발을 뒤로 뺍니다. 목표 쪽으로 끝까지 돌며 앞다리로 섭니다.', link: v(`${G}/three-exercises-cure-early-extension-play-smart/?amp=1`, '글과 영상') },
  { id: 'ms-25', name: '공 쪽에 울타리 두기', alias: '피켓 펜스', how: '공 쪽에 울타리가 있다고 생각하고 스윙합니다. 공에 가까워지지 않고 돌며 체중을 옮깁니다.', link: v(`${P}/early-extension`, 'TPI 글') },
  // ── 내려오는 길
  { id: 'ms-33', name: '문 만들어 지나가기', alias: '게이트 드릴', how: '바닥에 스틱 두 개로 헤드보다 조금 넓은 문을 만들고 공을 가운데 둡니다. 오른손 골퍼는 문이 목표보다 살짝 오른쪽을 보게 놓습니다. 느린 스윙부터, 스틱에 닿지 않게 지나갑니다.', link: v('https://mygolfspy.com/news-opinion/instruction/fix-your-golf-swing-path-fast-3-drills-that-actually-work/', '글') },
  { id: 'ms-32', name: '몸 열고 서서 치기', alias: '트레비노 드릴', how: '몸을 목표보다 40도쯤 열고 서서 공은 원래 목표로 보냅니다. 작은 스윙부터 반 힘으로 합니다.', link: v('https://www.golfsmartacademy.com/golf-tips/trevino-drill/', '글') },
  { id: 'n10', name: '탑에서 멈췄다 내려오기', how: '탑에서 가슴과 클럽을 함께 완전히 멈춥니다. 몸이 목표 쪽으로 가고 팔이 따라오게 내려옵니다.', link: v(`${G}/pause-backswing-improve-ball-striking`, '글') },
  { id: 'n11', name: '손 벌려 잡기', how: '두 손을 벌려 잡고 스윙합니다. 내려올 때 헤드가 손 뒤에 남는 느낌을 익힙니다.', link: v(`${T}/videos/instruction/fix-your-driver-slice`, '영상 2분') },
  { id: 'n09', name: '스틱 두 개로 안쪽 길 만들기', how: '스틱 두 개로 하체부터 내려오고 안쪽에서 들어오는 길을 익힙니다.', link: v(`${T}/instruction/foolproof-drill-to-cure-your-slice`, '영상 1분'), videoOnly: true },
  { id: 'n08', name: '체중 먼저 보내기', alias: '로프와 앞으로 접기', how: '체중이 먼저 가고 몸이 따라가는 순서를 익힙니다.', link: v(`${T}/videos/instruction-use-pressure-to-swing-in-sequence`, '영상 2분'), videoOnly: true },
  // ── 하체가 밀릴 때
  { id: 'n02', name: '뒷다리로 받치고 돌기', how: '뒷발 안쪽에 체중을 두고, 버티는 뒷다리 위에서 몸을 감습니다.', link: v(`${T}/videos/instruction/dont-sway-for-a-more-powerful-golf-swing`, '영상 39초') },
  { id: 'ms-36', name: '뒷다리 안쪽에 싣고 버티기', alias: '트레일 레그 로드', how: '뒷다리 안쪽에 체중을 실어 버티며 백스윙합니다. 몸이 옆으로 밀리지 않게 합니다.' },
  { id: 'ms-20', name: '앞쪽 골반 살짝 높이기', alias: '리드 힙 하이', how: '앞쪽 골반을 뒤쪽보다 살짝 높게 두고 어드레스합니다. 옆으로 밀리거나 상체가 목표 쪽으로 기우는 것을 막습니다.' },
  { id: 'ms-23', name: '앞다리로만 치기', alias: '리드 레그 온리 스윙', how: '앞다리에 체중을 두고 작게 스윙합니다. 앞다리가 단단히 버티는 느낌을 익힙니다.', link: v(`${P}/hanging-back`, 'TPI 글') },
  { id: 'ms-37', name: '앞다리에 미리 싣고 치기', alias: '리드 레그 로드', how: '앞다리에 체중을 미리 실어 두고 스윙합니다. 앞다리로 버티며 도는 느낌을 익힙니다.', link: v('https://titleist.com/videos/instruction/lead-leg-loaded-drill', '영상 2분') },
  { id: 'n13', name: '슬라이드 멈추기', how: '내려올 때와 임팩트에서 골반이 옆으로 밀리는 것을 막습니다.', link: v(`${T}/videos/instruction/stop-sliding`, '영상 1분'), videoOnly: true },
  { id: 'n14', name: '밀지 말고 돌기', how: '하체가 옆으로 밀리는 대신 제자리에서 도는 연습입니다.', link: v(`${T}/videos/titleist-collaborations/ryan-hager-eliminate-lower-body-slide`, '영상 6분'), videoOnly: true },
  // ── 척추가 기울 때
  { id: 'ms-40', name: '울타리 너머로 손 뻗기', alias: '리치 오버 더 펜스', how: '백스윙에서 울타리 너머로 손을 뻗듯 합니다. 옆으로 밀리지 않고 척추 각을 지킵니다.', link: v(`${P}/reverse-spine-angle`, 'TPI 글') },
  { id: 'n27', name: '공 쪽으로 앞팔 뻗기', alias: '턴 앤 스트레치', how: '클럽을 뒷손에 들고, 공을 보며 앞팔을 공 쪽으로 뻗습니다. 척추가 목표 반대쪽으로 기웁니다.', link: v('https://meandmygolf.com/?p=203029', '글') },
  { id: 'n26', name: '스틱 두 개로 척추 각 보기', how: '스틱 두 개로 탑에서 척추가 목표 반대쪽으로 기우는 자세를 익힙니다.', link: v(`${T}/videos/instruction/reverse-spine-angle-solution`, '영상 1분'), videoOnly: true },
  // ── 체중이 뒤에 남을 때
  { id: 'ms-38', name: '걸어 들어가며 치기', alias: '해피 길모', how: '걸어 들어가며 칩니다. 체중이 목표 쪽으로 옮겨 가는 흐름을 익힙니다. 주변을 비우고 작게 시작하세요.', link: v('https://golfwrx.com/530036/watch-the-happy-gilmore-running-swing-drill-from-shawn-clement/') },
  { id: 'n12', name: '내딛고 딱 멈추기', how: '앞발을 뒷발 뒤에 두었다가 앞으로 내딛고, 절반 내려왔을 때 딱 멈춥니다. 멈추는 힘이 클럽으로 넘어갑니다.', link: v(`${T}/videos/instruction/rhythm-and-braking-drill-for-irons`, '영상 7분') },
  { id: 'n07', name: '비틀고 밀기', how: '뒷발을 비트는 동작과 앞발로 미는 동작을 하나로 이어, 자세를 지키며 돕니다.', link: v(`${T}/videos/instruction/how-foot-pressure-creates-torque-in-your-golf-swing`, '영상 6분') },
  // ── 손과 팔
  { id: 'ms-39', name: '오토바이 손잡이 돌리기', alias: '모터사이클 드릴', how: '내려오기 시작할 때 뒷손으로 오토바이 손잡이를 거꾸로 감듯 손마디를 땅 쪽으로 돌립니다. 몸도 함께 돌려야 합니다.', link: v('https://www.mytpi.com/articles/swing/put-a-little-gas-in-your-game', 'TPI 글') },
  { id: 'n31', name: '거꾸로 잡고 휙', how: '드라이버를 거꾸로 잡고 그립 쪽을 휙 소리가 크게 나게 휘두릅니다. 때리려는 힘이 빠집니다.', link: v(`${T}/instruction/power-and-kinematic-sequence`, '영상 3분') },
  { id: 'ms-29', name: '두 번 내렸다 치기', alias: '펌프 드릴', how: '탑에서 허리 높이까지 두 번 내렸다 올린 뒤 끝까지 칩니다. 내려오는 길과 때를 익힙니다.', link: v('https://www.golfdigest.com/story/improve-your-iron-consistency-with-one-of-butch-harmons-favorite-drills', '글과 영상') },
  { id: 'n29', name: '치고 멈추기', how: '치고 바로 멈춰, 헤드가 지나가는 느낌과 손목 모양을 확인합니다.', link: v(`${T}/videos/instruction/how-to-release-the-club-head`, '영상 7분'), videoOnly: true },
  { id: 'n30', name: '실내 래그 드릴', how: '내려올 때 손목과 팔꿈치 각이 일찍 풀리지 않게 하는 실내 연습입니다.', link: v(`${T}/videos/instruction/an-indoor-drill-create-more-lag`, '영상 1분'), videoOnly: true },
  { id: 'ms-31', name: '앞팔만으로 치기', alias: '리드 암 온리', how: '앞팔만으로 짧은 스윙을 합니다. 임팩트를 지나며 팔이 접히지 않고 돌아가는 느낌을 익힙니다.', link: v(`${P}/chicken-winging`, 'TPI 글') },
  { id: 'n16', name: '앞팔에 밴드 두르기', how: '밴드를 앞팔과 등 뒤에 두르고 4분의 3 스윙을 70~80% 힘으로 합니다. 팔이 몸에서 떨어지면 밴드가 당깁니다.', link: v(`${G}/steal-drill-walker-cup-player-jase-summy`, '글') },
  { id: 'n15', name: '바큇살 드릴', how: '몸통으로 도는 느낌을 익혀, 팔과 손으로 치는 것을 줄입니다.', link: v(`${T}/instruction/titleist-tips-spoke-drill-for-better-contact`, '영상 1분'), videoOnly: true },
  // ── 회전과 템포
  { id: 'n17', name: '앞발로 밴드 밟고 올리기', how: '밴드를 앞발로 밟고 앞팔에 걸어 백스윙합니다. 팔만 들리지 않고 몸이 함께 돕니다.', link: v(`${G}/jase-summy-trains-balance-why-it-works`, '글') },
  { id: 'n19', name: '밴드 감고 풀기', how: '밴드를 가슴 앞에 팽팽히 잡습니다. 앞발을 뒤로 빼 백스윙 10번, 뒷발을 뒤로 빼 다운스윙 10번 합니다.', link: v(`${G}/fitness/three-exercises-every-golfer-should-do/?amp=1`, '글과 영상') },
  { id: 'n20', name: '밴드 뒤팔 펀치', how: '뒤에 묶은 밴드를 뒤팔로 잡고, 목표 쪽으로 돌며 주먹을 뻗습니다.', link: v(`${G}/three-exercises-cure-early-extension-play-smart/?amp=1`, '글과 영상') },
  { id: 'n21', name: '밴드 노 젓기', how: '앞에 묶은 밴드를 뒷손으로 당기고, 앞으로 돌며 앞손으로 당깁니다.', link: v(`${G}/three-exercises-cure-early-extension-play-smart/?amp=1`, '글과 영상') },
  { id: 'ms-11', name: '한 무릎 꿇고 공 던지기', alias: '소프트 토스', how: '한쪽 무릎을 꿇어 골반을 잡아 두고, 가벼운 공을 상체 회전으로 던집니다.', link: v('https://www.mytpi.com/articles/fitness/4-steps-to-more-rotational-power', 'TPI 글') },
  { id: 'n05', name: '골반 여는 연습', alias: '힙 드릴', how: '임팩트 때 골반이 45도쯤 열리도록 골반 쓰는 법을 익힙니다.', link: v('https://titleist.com/videos/instruction/hip-drill-for-more-powerful-golf-shots', '영상 1분'), videoOnly: true },
  // ── 몸 풀기
  { id: 'bp-01', name: '클럽 대고 골반 기울이기', how: '클럽을 골반에 대고 골반을 앞뒤로 천천히 기울입니다. 허리 아래쪽 움직임을 부드럽게 합니다.' },
  { id: 'bp-03', name: '고관절 앞 늘리기', how: '한쪽 무릎을 꿇고 골반을 말아 넣어, 뒤쪽 다리 고관절 앞을 늘립니다.' },
  { id: 'bp-05', name: '등 위쪽 열기', how: '등 위쪽과 가슴, 어깨를 함께 늘려 상체 회전을 준비합니다.' },
  { id: 'bp-07', name: '기도 자세로 등 옆 늘리기', how: '클럽이나 벽에 손을 얹고 엉덩이를 뒤로 빼며 가슴을 낮춥니다. 등 옆과 어깨를 늘립니다.' },
  { id: 'bp-08', name: '벽에 팔 대고 가슴 늘리기', how: '팔꿈치를 어깨 높이에서 90도로 굽혀 벽에 대고, 가슴과 어깨 앞을 늘립니다.' },
  { id: 'bp-12', name: '두 팔 반대쪽으로 뻗기', how: '두 팔을 몸 반대쪽으로 뻗어 등 옆을 늘립니다.' },
  { id: 'bp-13', name: '한 발 앞에 두고 상체 돌리기', how: '한 발을 앞에 두고 하체를 고정합니다. 가슴에 클럽을 대고 상체만 좌우로 돌립니다.' },
  { id: 'bp-17', name: '한 발로 서서 골반 돌리기', how: '클럽이나 벽으로 균형을 잡고 한 발로 서서, 골반만 좌우로 돌립니다.' },
  { id: 'bp-18', name: '상체 두고 골반만 돌리기', how: '클럽으로 몸을 받치고, 상체는 그대로 둔 채 골반만 좌우로 돌립니다.' },
  { id: 'bp-20', name: '풍차 돌리기', how: '숙인 자세에서 두 팔을 풍차처럼 돌리며 상체를 회전합니다.' },
  { id: 'bp-21', name: '무릎 굽혀 종아리 늘리기', how: '무릎을 굽힌 채 뒤꿈치를 붙이고 발목을 앞으로 밉니다.' },
  { id: 'bp-22', name: '붙잡고 깊이 앉기', how: '기둥이나 클럽을 잡고, 뒤꿈치를 붙인 채 깊이 앉습니다.' },
  { id: 'bp-23', name: '한 발로 서서 상체 돌리기', how: '한 발로 서서 하체를 고정하고 상체만 좌우로 돌립니다.' },
  { id: 'bp-25', name: '탁구 치듯 손목 돌리기', how: '앞손으로 포어핸드 탑스핀을 치듯 손목을 돌립니다. 임팩트를 지나며 손목이 풀리는 동작을 익힙니다.' },
];
export const DRILLS: Record<string, Drill> = Object.fromEntries(D.map((d) => [d.id, d]));

export const FAULTS: Fault[] = [
  { slug: 'early-extension', name: '얼리 익스텐션', en: 'Early Extension', when: 'down', tag: '엉덩이가 공 쪽으로 나옴', tpi: `${P}/early-extension`, films: ['ms-26', 'ms-28'],
    what: '내려올 때 엉덩이가 공 쪽으로 나오면서 몸이 일어나는 동작입니다. 팔과 클럽이 지나갈 자리가 좁아져, 오른손 골퍼라면 오른쪽으로 밀리는 공과 왼쪽으로 감기는 공이 번갈아 나옵니다.',
    body: '발목이나 고관절이 뻣뻣해 깊이 앉기 어려울 때, 앞쪽 고관절이 잘 돌아가지 않을 때, 엉덩이와 배 힘이 약할 때 잘 나옵니다.',
    drills: ['n23', 'n04', 'n06', 'n24', 'n25', 'ms-25'], prep: ['bp-22', 'bp-21'] },
  { slug: 'over-the-top', name: '위에서 덮어 치기', en: 'Over the Top', when: 'down', tag: '클럽이 바깥에서 들어옴', tpi: `${P}/over-the-top`, films: ['ms-24', 'ms-28'],
    what: '내려올 때 클럽이 바깥쪽에서 안쪽으로 들어오는 것입니다. 페이스가 길과 맞으면 왼쪽으로 당겨지고, 열려 있으면 슬라이스가 납니다(오른손 골퍼 기준).',
    body: '고관절이 뻣뻣하거나 엉덩이와 배 힘이 약해, 하체와 상체를 따로 쓰기 어려울 때 잘 나옵니다.', move: '하체가 아니라 상체부터 내려오기 시작할 때 나옵니다.',
    drills: ['ms-33', 'ms-32', 'n10', 'n11', 'n09', 'n08'], prep: ['bp-17', 'bp-18'] },
  { slug: 'sway', name: '스웨이', en: 'Sway', when: 'back', tag: '백스윙 때 뒤로 밀림', tpi: `${P}/sway`, films: ['ms-13'],
    what: '백스윙 때 하체가 목표 반대쪽으로 밀리는 것입니다. 체중이 뒷발 바깥으로 빠져, 내려올 때 다시 옮겨 오기 어렵습니다.',
    body: '뒤쪽 고관절이 안으로 잘 돌아가지 않을 때, 등이 뻣뻣할 때, 엉덩이 옆 힘이 약할 때 잘 나옵니다.',
    drills: ['n02', 'n01', 'ms-36', 'ms-20'], prep: ['bp-17', 'bp-12'] },
  { slug: 'slide', name: '슬라이드', en: 'Slide', when: 'down', tag: '내려올 때 앞으로 밀림', tpi: `${P}/slide`, films: [],
    what: '내려올 때 하체가 목표 쪽으로 지나치게 밀리는 것입니다. 하체가 버텨 주지 못해 상체의 힘과 속도가 새어 나갑니다.',
    body: '앞쪽 고관절이 안으로 잘 돌아가지 않을 때, 하체와 상체를 따로 돌리기 어려울 때, 엉덩이 옆 힘이 약할 때 잘 나옵니다.',
    drills: ['ms-23', 'ms-37', 'n13', 'n14'], prep: ['bp-17', 'bp-23'] },
  { slug: 'casting', name: '캐스팅 · 얼리 릴리즈', en: 'Casting / Early Release', when: 'down', tag: '손목이 일찍 풀림', tpi: `${P}/casting`, films: ['ms-28', 'ms-24'],
    what: '내려오기 시작할 때 손목 각도가 일찍 풀리는 것입니다. 거리가 줄고 스핀이 많아집니다.',
    body: '하체를 잘 쓰지 못해 팔로 던지게 될 때, 고관절이나 발목이 뻣뻣할 때, 손목이 잘 움직이지 않을 때 잘 나옵니다.',
    club: '손이 일찍 풀리는 분은 피팅에서 샤프트의 팁 강도와 무게, 토크를 함께 봅니다. 어떤 기준으로 보는지는 용어사전에 적어 두었습니다.', clubLink: { url: '/glossary/early-release/', label: '용어사전 · 얼리 릴리즈' },
    drills: ['ms-39', 'n31', 'ms-29', 'n11', 'n29', 'n30'], prep: ['bp-25', 'bp-18'] },
  { slug: 'chicken-wing', name: '치킨 윙', en: 'Chicken Winging', when: 'through', tag: '앞팔이 굽고 벌어짐', tpi: `${P}/chicken-winging`, films: ['ms-17'],
    what: '공을 치고 나갈 때 앞팔 팔꿈치가 굽고 벌어지는 것입니다. 팔이 펴지지 못해 힘이 빠지고, 공이 뜨면서 스핀이 많아집니다.',
    body: '하체가 먼저 움직이지 못해 팔로 메울 때, 앞쪽 어깨가 바깥으로 잘 돌아가지 않을 때 잘 나옵니다.', move: '위에서 덮어 치는 길과 함께 나오는 경우가 많습니다.',
    drills: ['ms-31', 'n16', 'ms-39', 'n15'], prep: ['bp-25', 'bp-08'] },
  { slug: 'hanging-back', name: '행잉 백', en: 'Hanging Back', when: 'down', tag: '체중이 뒷발에 남음', tpi: `${P}/hanging-back`, films: ['ms-24'],
    what: '내려올 때 체중이 앞발로 넘어가지 못하고, 임팩트 때까지 뒷발에 남는 것입니다.',
    body: '앞쪽 고관절과 발목이 뻣뻣할 때, 앞다리가 버티지 못할 때, 하체 힘이 약해 팔로 치게 될 때 잘 나옵니다.', move: '백스윙 때 앞발에 실린 체중이 내려오면서 거꾸로 뒤로 갈 때, 공을 너무 뒤에 둘 때도 나옵니다.',
    drills: ['ms-23', 'ms-38', 'n12', 'n07', 'n06'], prep: ['bp-21', 'bp-17'] },
  { slug: 'reverse-spine', name: '리버스 스파인', en: 'Reverse Spine Angle', when: 'back', tag: '탑에서 목표 쪽으로 기움', tpi: `${P}/reverse-spine-angle`, films: ['ms-12', 'ms-13'],
    what: '백스윙 탑에서 상체가 목표 쪽으로 기우는 것입니다. 허리에 부담이 큰 결점입니다.', note: '허리가 아프시면 연습보다 진료가 먼저입니다.',
    body: '등이 뻣뻣하거나 뒤쪽 고관절이 잘 돌아가지 않을 때, 배와 엉덩이 힘이 약할 때 잘 나옵니다.', move: '백스윙 때 하체가 옆으로 밀리거나 허리가 젖혀질 때 나옵니다.',
    drills: ['ms-40', 'ms-18', 'n27', 'n26'], prep: ['bp-07', 'bp-01'] },
  { slug: 'loss-posture', name: '자세 무너짐', en: 'Loss of Posture', when: 'back', tag: '몸의 각도가 달라짐', tpi: `${P}/loss-of-posture`, films: ['ms-12'],
    what: '어드레스에서 만든 몸의 각도가 스윙하는 동안 크게 달라지는 것입니다. 타이밍과 균형이 흔들립니다.',
    body: '깊이 앉기 어려울 때, 하체와 상체를 따로 돌리기 어려울 때, 배와 엉덩이 힘이 약할 때 잘 나옵니다.',
    drills: ['bp-19', 'n01'], prep: ['bp-12', 'bp-20'] },
  { slug: 'flat-shoulder', name: '플랫 숄더', en: 'Flat Shoulder Plane', when: 'back', tag: '어깨가 눕혀져 돎', tpi: `${P}/flat-shoulder-plane`, films: ['ms-12'],
    what: '백스윙 탑에서 어깨가 숙인 각도보다 눕혀져 도는 것입니다. 클럽이 제자리를 벗어나, 내려올 때 손이나 몸으로 맞추게 됩니다.',
    body: '등이 뻣뻣해 상체를 따로 돌리기 어려울 때, 고관절과 어깨가 잘 움직이지 않을 때, 배와 엉덩이 힘이 약할 때 잘 나옵니다.',
    drills: ['bp-19', 'ms-21'], prep: ['bp-13', 'bp-12'] },
  { slug: 'c-posture', name: 'C자세', en: 'C-Posture', when: 'address', tag: '어드레스에서 등이 굽음', tpi: `${P}/c-posture`, films: [],
    what: '어드레스에서 어깨가 앞으로 처지고 등이 둥글게 굽은 자세입니다. 등이 굽으면 상체를 돌리기 어렵고, 스윙하는 동안 자세를 지키기도 힘듭니다.',
    body: '등 위쪽이 잘 펴지지 않을 때, 가슴과 등 옆이 뻣뻣할 때 잘 나옵니다.', move: '골반은 그대로 두고 윗몸만 굽혀 공에 다가갈 때 나옵니다.',
    club: '클럽이 너무 짧아도 등이 굽습니다. 손가락 쪽으로 얕게 쥐는 그립도 함께 봅니다.',
    drills: ['ms-07', 'ms-08', 'bp-14'], prep: ['bp-07', 'bp-05'] },
  { slug: 's-posture', name: 'S자세', en: 'S-Posture', when: 'address', tag: '어드레스에서 허리가 꺾임', tpi: `${P}/s-posture`, films: ['ms-12'],
    what: '어드레스에서 허리가 지나치게 꺾인 자세입니다. 허리에 부담이 가고 배 힘을 쓰기 어렵습니다.', note: '허리가 아프시면 연습보다 진료가 먼저입니다.',
    body: '고관절 앞과 허리가 뻣뻣하고, 배와 엉덩이 힘이 약할 때 잘 나옵니다.', move: '고관절로 숙이는 법이 익숙하지 않거나, 엉덩이를 뒤로 빼라는 말을 지나치게 따를 때 나옵니다.',
    drills: ['ms-01', 'ms-07', 'ms-18'], prep: ['bp-01', 'bp-03'] },
  { slug: 'turn-tempo', name: '회전과 템포', en: 'Turn & Tempo', when: 'any', tag: '몸이 덜 돌거나 빨라짐', films: [],
    what: '앱에서 결점 이름이 나오지 않아도, 몸통이 덜 돌거나 템포가 흔들릴 때 하는 연습입니다.',
    body: '등과 고관절이 뻣뻣하면 몸 대신 팔이 먼저 갑니다. 회전을 부드럽게 만든 뒤 순서를 익히는 편이 빠릅니다.',
    drills: ['n19', 'n17', 'n20', 'n21', 'ms-11', 'n31', 'n05'], prep: ['bp-13', 'bp-18'] },
];

/** 목록에서 묶는 순서 — 스윙이 흘러가는 차례대로 */
export const GROUPS: { when: When; label: string }[] = [
  { when: 'address', label: '어드레스' },
  { when: 'back', label: '백스윙' },
  { when: 'down', label: '내려올 때' },
  { when: 'through', label: '치고 나갈 때' },
  { when: 'any', label: '결점이 없어도' },
];

/** 클럽 칸의 기본 문장 (결점마다 따로 적은 것이 없을 때) */
export const CLUB_TEXT = '길이와 라이각, 샤프트가 몸에 맞지 않으면 연습으로 고쳐도 다시 돌아옵니다. 연습해도 같은 결점이 반복되면 클럽도 확인해 보세요.';

export const BASE = '/swing-app/drills/';
export const faultUrl = (slug: string) => `${BASE}${slug}/`;
export const getFilm = (id: string) => FILMS.find((f) => f.id === id)!;
