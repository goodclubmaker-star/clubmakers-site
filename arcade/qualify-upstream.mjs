// Isolated source qualification; never registers a candidate in the production image.
import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
const [id,listPath]=process.argv.slice(2);
const candidate=JSON.parse(readFileSync(listPath,"utf8")).find(c=>c.id===id);
assert.ok(candidate,"unknown candidate");
const dir="local-games/"+id;
const actual=execFileSync("git",["-C",dir,"rev-parse","HEAD"],{encoding:"utf8"}).trim();
assert.equal(actual,candidate.ref);
assert.match(readFileSync(dir+"/LICENSE","utf8"),/Apache License\s+Version 2\.0/);
const path=dir+"/src/manifest.ts";
const source=readFileSync(path,"utf8");
const anchor=new RegExp("\\bmaxPlayers:\\s*"+candidate.originalMax+"\\b","g");
assert.equal([...source.matchAll(anchor)].length,1,"original cap must match reviewed manifest");
assert.ok(!/\bmaxPlayersBySetting\s*:/.test(source),"conditional cap needs review");
writeFileSync(path,source.replace(anchor,"maxPlayers: 15"));
// Reuse upstream's real socket catalog smoke, with 15 participants instead of minimum.
const smokePath="scripts/smoke-all-games.mjs";
let smoke=readFileSync(smokePath,"utf8");
const from="const playerCount = Math.max(1, Math.min(game.minPlayers, game.maxPlayers));";
assert.equal(smoke.split(from).length,2);
smoke=smoke.replace(from,"if(game.maxPlayers!==15) throw Error('15-player manifest required'); const playerCount = 15;");
const catalog="const games = created.data.room.availableGames;";
assert.equal(smoke.split(catalog).length,2);
smoke=smoke.replace(catalog,catalog+"\n  if(games.length!==1 || games[0].id!=="+JSON.stringify(id)+") throw Error('candidate catalog mismatch');");
writeFileSync("scripts/nangman-qualify-15.mjs",smoke);
console.log("Pinned source and Apache-2.0 verified; only cap and test harness adjusted:",id);
