// Minimal Korean adaptation of pinned Apache-2.0 Imposter. Original game logic retained.
import {readFileSync,writeFileSync} from "node:fs";
const root="local-games/imposter/src/";
function patch(p,a,b){const path=root+p,s=readFileSync(path,"utf8");if(s.split(a).length!==2)throw Error("Imposter anchor "+p+": "+a);writeFileSync(path,s.replace(a,b))}
patch("manifest.ts","maxPlayers: 20,","maxPlayers: 15,");
patch("manifest.ts",'scoreScope: "game"','scoreScope: "room"');
patch("server/index.ts",'const pending = state.phase === "playing";','');
patch("server/index.ts",'points: (state.gameScores[player.id] ?? 0) + (pending ? deltas[player.id] ?? 0 : 0)','points: deltas[player.id] ?? 0');
// No participant camera/photos in this event configuration.
patch("server/index.ts",'const avatarDone = Object.fromEntries(players.filter(({ id }) => profileAvatars[id] || previous?.avatarDone[id]).map(({ id }) => [id, true]));','const avatarDone = Object.fromEntries(players.map(({ id }) => [id, true]));');
patch("server/index.ts",'avatars: { ...avatars }, avatarDone,','avatars: {}, avatarDone,');
patch("server/index.ts",'    const avatars = { ...previous?.avatars, ...profileAvatars };','');
patch("server/index.ts",'    const profileAvatars = Object.fromEntries(players.flatMap((player) =>\n      "avatar" in player && typeof player.avatar === "string" && player.avatar\n        ? [[player.id, player.avatar]] : []));','');
patch("server/index.ts",'.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").replace(/[^a-z0-9]/g, "")','.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").normalize("NFC").replace(/[^a-z0-9가-힣]/g, "")');
patch("server/index.ts",'if (!guess || guess.length > 100) return state;','if (!guess || guess.length > 100 || !normalizeGuess(guess)) return state;');
patch("server/words.ts",'export function getWords(language: SupportedLanguage, pool: unknown): WordPack[] {',`export function getWords(language: SupportedLanguage, pool: unknown): WordPack[] {
  if (String(language) === "en") {
    const groups: [string,string,string[]][] = [
      ["음식","음식",["붕어빵","떡볶이","김밥","비빔밥","만두","라면","치킨","케이크","귤","수박"]],
      ["동물","동물",["펭귄","고양이","강아지","기린","코끼리","토끼","돌고래","거북이"]],
      ["물건","생활용품",["우산","안경","카메라","연필","시계","냉장고","헤드폰","편지"]],
      ["장소","장소",["도서관","영화관","놀이공원","공항","기차역","미술관","골프장","시장"]],
      ["겨울","계절",["눈사람","산타","루돌프","썰매","목도리","크리스마스 트리","눈송이","선물 상자"]],
      ["취미","여가",["골프","등산","사진","피아노","기타","캠핑","달리기","그림"]]
    ];
    return groups.flatMap(([category,hint,words],i)=>words.map((word,j)=>({id:"ko-"+i+"-"+j,category,word,hints:[{id:"ko-hint-"+i,label:hint}],adult:false})));
  }`);
const copy={
 "A tie: nobody is exposed. The Imposter escapes.":"동점입니다. 라이어가 살아남았습니다.",
 "The group accused the wrong person. The Imposter escapes.":"다른 사람을 지목했습니다. 라이어 승리!",
 "The Imposter guessed the word and steals the win.":"라이어가 제시어를 맞혀 역전했습니다.",
 "The crew exposed the Imposter. Their word guess was wrong.":"라이어를 찾아냈습니다. 시민 승리!",
 "The Imposter did not guess the word. The crew wins.":"라이어가 제시어를 맞히지 못했습니다.",
 "The Imposter left the round. The crew wins.":"라이어가 나갔습니다. 시민 승리!",
 "No valid votes. The Imposter escapes.":"유효한 투표가 없습니다. 라이어 승리!",
 "Your player photo":"참가자 사진","You are the Imposter":"당신은 라이어입니다","You are crew":"당신은 시민입니다","Who is bluffing?":"누가 라이어일까요?","The votes are in":"투표 완료","Your last chance":"마지막 기회","One last guess":"마지막 추측","Round resolved":"경기 종료","You can join in with the next word.":"다음 경기부터 참여할 수 있어요.","Take a selfie or continue without a photo. Your picture appears on the shared screen.":"사진 없이 진행할 수 있습니다.","Say one related word out loud. Do not say the secret word. Then confirm below.":"제시어를 직접 말하지 말고 관련 단어를 말한 뒤 확인하세요.","Vote submitted. You can change your choice until everyone has voted.":"투표 완료. 모두 투표하기 전까지 변경할 수 있어요.","Share clues and discuss. Then tap the player you suspect. One secret vote; no self-votes.":"서로 이야기하고 의심되는 사람에게 비밀 투표하세요. 자기 자신은 선택할 수 없어요.","Type the secret word. You have one guess and 30 seconds.":"30초 안에 제시어를 한 번 추측하세요.","The Imposter has one chance to guess. Keep the word to yourself.":"라이어에게 마지막 기회가 있습니다. 제시어를 말하지 마세요.","Watch the shared screen.":"TV 화면을 보세요.","Ready for the next word":"다음 경기 준비","Next round":"다음 경기","Secret word":"비밀 제시어","Your hint":"나의 힌트","Continue without photo":"사진 없이 계속","Clue given →":"힌트 말했어요 →",
 "ROUND":"경기","ONE OF YOU IS BLUFFING":"이 중 한 사람은 라이어","Trust your instinct.":"직감을 믿어 보세요.","Watch your phone. Keep your role secret.":"휴대폰에서 역할을 확인하고 비밀로 유지하세요.","Who is the Imposter?":"누가 라이어일까요?","Share clues, discuss and vote on your phone.":"힌트를 나누고 토론한 뒤 휴대폰으로 투표하세요.","Two clue rounds. One secret vote. Find the bluff.":"힌트 두 바퀴, 비밀 투표 한 번.","YOUR PLAYER PHOTOS":"참가자 사진","Give the bluff a face.":"참가자 확인","Take a selfie on your phone or continue without a photo.":"사진 없이 계속할 수 있어요.","CLUE ROUND":"힌트 차례","Say one related word. Do not reveal the secret word. Confirm on your phone.":"제시어와 관련된 단어를 말하고 휴대폰에서 확인하세요.","SECRET VOTE":"비밀 투표","Discuss, then vote on your phone. The results stay hidden until everyone has voted.":"토론한 뒤 투표하세요. 모두 투표할 때까지 결과는 비밀입니다.","THE VOTE":"투표 결과","A tie.":"동점입니다.","Nobody is exposed. The Imposter escapes.":"아무도 지목되지 않았습니다. 라이어 승리!","Your votes have been counted. Was your instinct right?":"투표를 집계했습니다. 예상이 맞았을까요?","THE LAST CHANCE":"마지막 기회","One word guess on the phone. Keep the answer secret until then.":"라이어가 휴대폰에서 한 번 추측합니다. 정답은 비밀!","THE IMPOSTER WINS":"라이어 승리","THE CREW WINS":"시민 승리","Imposter":"라이어","submitted":"완료","Word guess":"추측한 단어","Players and game points":"참가자와 점수","Your turn":"내 차례","pt":"점","Game points · Imposter +2 / Crew +1":"이번 경기 점수 · 라이어 +2 / 시민 +1","Next: ready up on your phone":"다음 경기: 휴대폰에서 준비","Keep your role secret.":"역할은 비밀로 유지하세요."
};
for(const p of ["server/index.ts","controller/index.ts","host/index.ts"]){
 const path=root+p;let s=readFileSync(path,"utf8");
 for(const [a,b] of Object.entries(copy))s=s.split(JSON.stringify(a)).join(JSON.stringify(b));
 const templates=[['is speaking. Listen closely.','님 차례입니다. 잘 들어보세요.'],[', your turn.','님 차례입니다.'],[' is suspected.','님이 지목됐습니다.'],[' is the Imposter.','님이 라이어입니다.'],[' ready for the next word','명 다음 경기 준비']];
 for(const [a,b] of templates)s=s.split(a).join(b);
 writeFileSync(path,s);
}
const catalog=root+"catalogText.ts";
let src=readFileSync(catalog,"utf8");
const start=src.indexOf('  "en": {'),end=src.indexOf("\n  es:",start);
if(start<0||end<0)throw Error("Imposter catalog locale missing");
let en=src.slice(start,end);
for(const [a,b] of Object.entries({"Imposter":"라이어 게임","Find the bluffing player through clues and a vote.":"힌트와 비밀 투표로 라이어 찾기","Set up Imposter":"라이어 게임 설정","Words":"제시어","Family":"일상","Family-friendly words.":"한국어 일상 단어","18+":"모임","Sex, erotic themes, strong language, relationships and nightlife.":"한국어 모임 단어","All":"전체","Family and adult words mixed together.":"한국어 전체 단어","Give a hint":"라이어에게 힌트 주기","The Imposter receives a related clue, for example condom → sex.":"라이어에게 관련 분류 힌트를 줍니다.","Confirm each clue":"힌트 차례 확인","Off: discuss freely and vote directly. On: two clue rounds, with confirmation after each clue.":"끔: 자유 토론 후 투표. 켬: 한 명씩 두 바퀴 힌트를 말합니다.","Bluff":"친구 게임"}))en=en.split(JSON.stringify(a)).join(JSON.stringify(b));
writeFileSync(catalog,src.slice(0,start)+en+src.slice(end));
