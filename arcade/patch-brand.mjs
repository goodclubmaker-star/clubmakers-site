// Use the workshop's existing assets. Keep active game play unobstructed.
import {readFileSync,writeFileSync} from "node:fs";
function patch(p,a,b){let s=readFileSync(p,"utf8");if(s.split(a).length!==2)throw Error("Brand anchor "+p);writeFileSync(p,s.replace(a,b))}
const root="apps/host/src/";
patch(root+"shell/hostShell.ts",'<span class="opl-brand">NA</span>','<span class="opl-brand"><img src="/host/brand/logo.svg" alt="낭만공작소" width="34" height="34"></span>');
patch(root+"app/hostedLanding.ts",'<span aria-hidden="true">NA</span> 낭만오락실','<img src="/host/brand/logo.svg" alt="낭만공작소" width="36" height="36" style="vertical-align:middle"> 낭만오락실');
patch(root+"app/appBootstrap.ts",'  mountHostShell(hostClient);','  mountHostShell(hostClient);\n  mountNangmanBrand(hostClient);');
patch(root+"app/appBootstrap.ts",'import { mountHostShell }','import { mountNangmanBrand } from "./nangmanBrand.js";\nimport { mountHostShell }');
