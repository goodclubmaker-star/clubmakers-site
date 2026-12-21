// Adapt Apache-2.0 Draw & Guess for Korean gatherings. Retain upstream notices.
import {readFileSync,writeFileSync} from "node:fs";
const root="local-games/zeichnen-und-erraten/src/";
function patch(path,pairs){let s=readFileSync(root+path,"utf8");for(const [a,b] of pairs){if(s.split(a).length!==2)throw Error("Drawing anchor: "+path+" "+a.slice(0,80));s=s.replace(a,b)}writeFileSync(root+path,s)}
patch("manifest.ts",[
 ["maxPlayers: 20,","maxPlayers: 15,"],
 ['displayName: "Zeichnen & Erraten"','displayName: "그림 맞히기"'],
 ['min: 0,\n        max: 180,','min: 15,\n        max: 180,']
]);
patch("catalogText.ts",[
 ['"displayName": "Draw & Guess"','"displayName": "그림 맞히기"'],
 ['"One player draws on the phone while everyone else guesses the word."','"한 사람이 휴대폰에 그림을 그리면 나머지가 정답을 맞혀요."'],
 ['"Word category"','"제시어 종류"'],['"Choose which words may appear in this round."','"이번 경기의 제시어를 선택하세요."'],
 ['"Category"','"종류"'],['"Family"','"일상"'],['"Family-friendly drawing words."','"일상에서 볼 수 있는 친숙한 단어"'],
 ['"label": "18+",\n              "description": "Adult party words."','"label": "친구 모임",\n              "description": "Adult party words."'],['"Adult party words."','"모임과 겨울에 어울리는 단어"'],
 ['"All"','"전체"'],['"Family and adult words mixed together."','"일상 및 모임 단어 모두"'],
 ['"Round time in seconds (0 = unlimited)"','"제한 시간 (초)"'],['"Choose how long players have to guess."','"정답을 맞힐 시간을 설정하세요."'],
 ['"Drawing"','"그림"']
]);
patch("server/words.ts",[
 ['  return drawingWords.filter','  if (language === "en") {\n    const everyday = ["사과","바나나","자전거","우산","고양이","강아지","펭귄","공룡","기린","코끼리","문어","거북이","나비","해바라기","수박","포도","딸기","파인애플","선인장","로켓","구름","무지개","등대","화산","안경","카메라","피아노","기타","축구공","골프채","시계","연필","신발","기차","비행기","자동차","고래","토끼","달팽이","버섯"];\n    const party = ["산타","루돌프","눈사람","크리스마스 트리","선물 상자","썰매","목도리","장갑","눈송이","붕어빵","케이크","촛불","풍선","트로피","마이크","눈싸움","스키","스케이트","벽난로","쿠키","귤","모닥불","편지","종소리","캐럴"];\n    return category === "standard" ? everyday : category === "adult" ? party : [...everyday,...party];\n  }\n  return drawingWords.filter']
]);
patch("server/index.ts",[
 ['import { drawingWordPool }','import { randomInt } from "node:crypto";\nimport { drawingWordPool }'],
 ['  const index = Math.floor(nextRandomValue(seed) * pool.length);','  const index = randomInt(pool.length);'],
 ['    .normalize("NFKD")','    .normalize("NFC")'],
 ['    .replace(/[^a-z0-9]/g, "");','    .replace(/[^a-z0-9가-힣]/g, "");'],
 ['if (seconds === 0 || (seconds >= 15 && seconds <= 180))','if (seconds >= 15 && seconds <= 180)'],
 ['      if (input.type === "draw:start") {','      if (input.type === "draw:start") {\n        if (!Number.isFinite(input.x) || !Number.isFinite(input.y) || state.strokes.length >= 200 || state.strokes.reduce((n,s)=>n+s.points.length,0)>=3000) return state;'],
 ['      if (input.type === "draw:move") {','      if (input.type === "draw:move") {\n        if (!Number.isFinite(input.x) || !Number.isFinite(input.y) || state.strokes.reduce((n,s)=>n+s.points.length,0)>=3000) return state;'],
 ['    const guess = input.guess.trim();','    if (typeof input.guess !== "string" || input.guess.length>80) return state;\n    const guess = input.guess.trim();'],
 ['    if (!guess) {','    if (!guess || !normalizeGuess(guess)) {'],
 ['drawerFallback: "Drawer",','drawerFallback: "그리는 사람",'],
 ['playerFallback: "Player",','playerFallback: "참가자",'],
 ['language === "en" ? "Correct word guess"','language === "en" ? "정답 맞히기"'],
 ['language === "en" ? "Word successfully drawn"','language === "en" ? "그림 정답 성공"']
]);

patch("server/words.ts",[
 ['(language === "de" || language === "en" || translatedDrawingWord','(language === "de" || translatedDrawingWord'],
 ['(language === "de" || language === "en" ? entry[language] : entry.en)','(language === "de" ? entry.de : entry.en)']
]);


// P56: Zest category is separate; only its words can be selected in that mode.
patch("protocol.ts",[['"standard" | "adult" | "all"','"standard" | "adult" | "all" | "zest"']]);
patch("manifest.ts",[['            id: "all",','            id: "zest",\n            label: "크로스핏 제스트",\n            description: "제스트 친구들과 크로스핏 운동 제시어"\n          },\n          {\n            id: "all",']]);
patch("catalogText.ts",[['            "all": {','            "zest": {\n              "label": "크로스핏 제스트",\n              "description": "크로스핏 동작 · 와드 · 제스트 친구들"\n            },\n            "all": {']]);
patch("server/zeichnenUndErratenConfig.ts",[
 ['value === "standard" || value === "adult" || value === "all"','value === "standard" || value === "adult" || value === "all" || value === "zest"'],
 ['        id: "all",','        id: "zest",\n        label: "크로스핏 제스트",\n        description: "크로스핏 동작과 제스트 모임"\n      },\n      {\n        id: "all",']
]);
patch("server/words.ts",[['  if (language === "en") {','  const zest = ["케틀밸","오버헤드스쿼트","링로우","신희섭","화이트쇼콜라","카렌","프란","버피","월볼","박스점프","데드리프트","스내치","클린앤저크","쓰러스터","풀업","머슬업","더블언더","토투바","핸드스탠드 푸시업","로잉","어썰트바이크","바벨","덤벨","줄넘기","플랭크","에어스쿼트","파워클린","고블릿스쿼트","월워크","초크","타이머","와드","AMRAP","EMOM","머피","크로스핏 제스트"];\n  if (category === "zest") return zest;\n  if (language === "en") {']]);
