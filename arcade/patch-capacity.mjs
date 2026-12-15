// All installed games must explicitly support 15 participants before release.
import {readFileSync,writeFileSync,readdirSync,existsSync} from "node:fs";
function replace(path,from,to){const s=readFileSync(path,"utf8");if(s.split(from).length!==2)throw Error("Unexpected capacity anchor: "+path);writeFileSync(path,s.replace(from,to))}
for(const id of ["tap-race","light-trails"])replace("local-games/"+id+"/src/manifest.ts","maxPlayers: 8,","maxPlayers: 15,");
replace("local-games/tap-race/src/host/RaceStage.ts",' "#b58a5d"];',' "#b58a5d", "#f33e38", "#93c900", "#13bfdc", "#f785b8", "#b2a1fa", "#f5df77", "#d0d6e1"];');
replace("apps/server/src/players/playerManager.ts",'  "#14b8a6"\n];','  "#14b8a6", "#a3e635", "#facc15", "#fb7185", "#22d3ee", "#c4b5fd", "#fb923c", "#94a3b8"\n];');
// New imports cannot silently ship with a lower or higher game limit.
for(const id of readdirSync("local-games")){
 const p="local-games/"+id+"/src/manifest.ts";
 if(!existsSync(p))continue;
 const src=readFileSync(p,"utf8");
 const nativeCap=id==="air-hockey"?2:id==="drift-racer"?4:(id==="flatterfluff"||id==="chaos-kommando")?6:15;
 if(!new RegExp("\\bmaxPlayers:\\s*"+nativeCap+"\\s*,").test(src)||/\bmaxPlayersBySetting\s*:/.test(src))throw Error("15-player audit required: "+id);
}
