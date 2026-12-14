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
