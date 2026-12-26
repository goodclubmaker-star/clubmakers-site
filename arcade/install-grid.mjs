import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from "node:fs";
const dir="/tmp/nangman/grid/";
const known=JSON.parse(readFileSync("config/known-games.json","utf8"));
const variants=[
 ["nangman-bingo","bingo","낭만 빙고","친구들과 돌아가며 숫자를 선택 · 먼저 한 줄 완성!","#68c6a4","grid"],
 ["nangman-numbers","numbers","숫자 사냥","섞인 1~16 숫자를 순서대로 누르기","#55b7b0","grid"],
 ["nangman-odd","odd","다른 색 찾기","16칸 중 색이 다른 하나를 찾기","#d76ba0","sparkles"],
 ["nangman-mole","mole","두더지 잡기","나타난 두더지를 빠르게 누르기","#b89458","hand"]
];
for(const [id,mode,title,description,accent,icon] of variants){
 const base="local-games/"+id,packageName="@open-party-lab/game-"+id;
 for(const sub of ["src/server","src/host","src/controller"])mkdirSync(base+"/"+sub,{recursive:true});
 const manifest={id,displayName:title,description,minPlayers:1,maxPlayers:15,hostView:id,controllerView:id,controllerLayout:"choice",supportsTeams:false,estimatedRoundDurationMs:mode==="bingo"?165000:35000,ownsScreens:["round_intro","result"],broadcast:{reliableState:true},visual:{accent,icon,eyebrow:mode==="bingo"?"행운":"격자 게임"}};
 let m=JSON.stringify(manifest,null,2).replace('"maxPlayers": 15','maxPlayers: 15');
 writeFileSync(base+"/src/manifest.ts",'import type {GameManifest} from "@open-party-lab/game-core";\nexport const mode:string='+JSON.stringify(mode)+';\nexport const manifest='+m+' as const satisfies GameManifest;\n');
 for(const sub of ["server","host","controller"])copyFileSync((mode==="bingo"?"/tmp/nangman/bingo/":dir)+sub+".ts",base+"/src/"+sub+"/index.ts");
 writeFileSync(base+"/package.json",JSON.stringify({name:packageName,version:"0.1.0",private:true,type:"module",scripts:{build:"tsc -p tsconfig.json"},exports:Object.fromEntries(["server","host","controller"].map(s=>["./"+s,{types:"./dist/"+s+"/index.d.ts",import:"./dist/"+s+"/index.js"}])),peerDependencies:{"@open-party-lab/game-core":"0.1.0"},peerDependenciesMeta:{"@open-party-lab/game-core":{optional:true}},devDependencies:{typescript:"^5.7.3"}},null,2));
 writeFileSync(base+"/tsconfig.json",JSON.stringify({compilerOptions:{target:"ES2022",module:"NodeNext",moduleResolution:"NodeNext",strict:true,skipLibCheck:true,declaration:true,rootDir:"src",outDir:"dist",lib:["ES2022","DOM"]},include:["src"]}));
 known.push({id,package:packageName,defaultLocalPath:base,alternateLocalPaths:[]});
}
writeFileSync("config/known-games.json",JSON.stringify(known,null,2));
