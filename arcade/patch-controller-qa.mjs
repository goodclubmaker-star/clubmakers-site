// Preserve upstream game logic: improve touch ergonomics and observable server feedback.
import {readFileSync,writeFileSync} from "node:fs";
function patch(p,a,b){const s=readFileSync(p,"utf8");if(s.split(a).length!==2)throw Error("Controller QA anchor: "+p+" "+a);writeFileSync(p,s.replace(a,b))}
const root="apps/controller/src/controller-ui/";
patch(root+"common/BigButton.tsx",'        minHeight: 220,','        minHeight: 220,\n        touchAction: "manipulation",\n        userSelect: "none",\n        WebkitUserSelect: "none",');
patch(root+"layouts/TapMashLayout.tsx",'      <div\n        style={{\n          borderRadius: "999px",','      <div\n        role="progressbar"\n        aria-label="경기 진행도"\n        aria-valuemin={0}\n        aria-valuemax={Math.max(1, model.progress.max)}\n        aria-valuenow={Math.max(0, Math.min(model.progress.current, Math.max(1, model.progress.max)))}\n        style={{\n          borderRadius: "999px",');
patch("local-games/tap-race/src/controller/index.ts",'en: { oneTap: "tap", taps: "taps", button: "TAP", helper: "Tap as fast as you can." }','en: { oneTap: "회", taps: "회", button: "연타!", helper: "최대한 빠르게 누르세요." }');
patch("local-games/tap-race/src/controller/index.ts",'en: ["Round intro", "Countdown", "Playing", "Locked", "Finished", "Waiting"]','en: ["경기 준비", "카운트다운", "진행 중", "입력 종료", "경기 종료", "대기"]');

patch(root+"layouts/models.ts",'export interface TapMashLayoutModel {\n','export interface TapMashLayoutModel {\n  signalTone?: "neutral" | "stop" | "go" | "complete";\n');
patch(root+"layouts/TapMashLayout.tsx",'        style={{ opacity: model.disabled ? 0.55 : 1 }}','        data-signal={model.signalTone}\n        style={{ opacity: model.disabled && !model.signalTone ? 0.55 : 1, ...(model.signalTone ? { background: { neutral: "#42534e", stop: "#9e2934", go: "#167346", complete: "#374d45" }[model.signalTone], color: "#ffffff" } : {}) }}');
patch(root+"layouts/TapMashLayout.tsx",'{model.subtitle ? <span style={{ color: "var(--text-muted)" }}>','{model.subtitle ? <span role={model.signalTone ? "status" : undefined} style={{ color: "var(--text-muted)" }}>');

// Existing upstream HoldButton already releases on pointer cancel, lost capture, blur, pagehide and disabled.
patch(root+"common/HoldButton.tsx",'      aria-pressed={active}','      aria-pressed={active}\n      data-steering={direction}');
const catalog="local-games/light-trails/src/catalogText.ts";
const original=readFileSync(catalog,"utf8"),begin=original.indexOf("  en: {"),end=original.indexOf("\n  es: {",begin);
if(begin<0||end<0)throw Error("Light Trails English locale anchor");
let block=original.slice(begin,end);
for(const [from,to] of Object.entries({"Arena":"경기장","Reactor":"장애물 경기장","Two barriers plus phase and boost pickups.":"장애물 두 개와 능력 아이템","Classic":"기본 경기장","Open floor with gaps in the trails.":"빈 공간과 궤적 사이 틈","Collapse":"좁아지는 경기장","The field shrinks three times. Watch for the new boundary.":"경기장이 세 번 좁아집니다. 경계선을 확인하세요.","Hold left or right":"왼쪽 또는 오른쪽을 누르세요","Hold to steer":"누르고 있는 동안 방향을 바꿉니다.","Left":"왼쪽","Right":"오른쪽","Phase · Cross trails":"통과 · 궤적 통과 가능","Boost · More speed":"부스트 · 속도 증가","Racing":"경기 중","Victory":"승리!","You survived!":"생존 성공!","Draw":"무승부","Eliminated":"탈락","Time is up · Draw":"시간 종료 · 무승부","Hit the boundary":"경계 충돌","Hit a trail":"궤적 충돌","Head-on crash":"정면 충돌","Time is up":"시간 종료","Hit a barrier":"장애물 충돌","Outside the arena":"경기장 밖","Next round":"다음 경기","Get ready":"준비하세요"}))block=block.split(JSON.stringify(from)).join(JSON.stringify(to));
block=block.replace(' wins\`','님 승리\`').replace(' ready\`','명 준비\`');
writeFileSync(catalog,original.slice(0,begin)+block+original.slice(end));
