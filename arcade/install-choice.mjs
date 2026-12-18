import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from "node:fs";
const dir="/tmp/nangman/choice/";
const known=JSON.parse(readFileSync("config/known-games.json","utf8"));
const variants=[
 ["nangman-rps","rps","가위바위보","컴퓨터와 3번의 가위바위보 대결","#d59a55","hand"],
 ["nangman-parity","parity","홀짝 계산기","덧셈 결과의 홀짝을 고르세요","#69a6d6","question"],
 ["nangman-direction","direction","왼쪽 오른쪽","규칙에 따라 화살표 방향 선택","#80ae74","bolt"],
 ["nangman-color","color","색깔 풍선","글자 뜻 대신 실제 색깔을 고르세요","#e37da2","sparkles"]
];
for(const [id,mode,title,description,accent,icon] of variants){
 const base="local-games/"+id,packageName="@open-party-lab/game-"+id;
 for(const sub of ["src/server","src/host","src/controller"])mkdirSync(base+"/"+sub,{recursive:true});
 const manifest={id,displayName:title,description,minPlayers:1,maxPlayers:15,hostView:id,controllerView:id,controllerLayout:"choice",supportsTeams:false,estimatedRoundDurationMs:35000,ownsScreens:["round_intro","result"],broadcast:{reliableState:true},visual:{accent,icon,eyebrow:"선택 게임"}};
 let m=JSON.stringify(manifest,null,2).replace('"maxPlayers": 15','maxPlayers: 15');
 writeFileSync(base+"/src/manifest.ts",'import type {GameManifest} from "@open-party-lab/game-core";\nexport const mode:string='+JSON.stringify(mode)+';\nexport const manifest='+m+' as const satisfies GameManifest;\n');
 for(const sub of ["server","host","controller"])copyFileSync(dir+sub+".ts",base+"/src/"+sub+"/index.ts");
 writeFileSync(base+"/package.json",JSON.stringify({name:packageName,version:"0.1.0",private:true,type:"module",scripts:{build:"tsc -p tsconfig.json"},exports:Object.fromEntries(["server","host","controller"].map(s=>["./"+s,{types:"./dist/"+s+"/index.d.ts",import:"./dist/"+s+"/index.js"}])),peerDependencies:{"@open-party-lab/game-core":"0.1.0"},peerDependenciesMeta:{"@open-party-lab/game-core":{optional:true}},devDependencies:{typescript:"^5.7.3"}},null,2));
 writeFileSync(base+"/tsconfig.json",JSON.stringify({compilerOptions:{target:"ES2022",module:"NodeNext",moduleResolution:"NodeNext",strict:true,skipLibCheck:true,declaration:true,rootDir:"src",outDir:"dist",lib:["ES2022","DOM"]},include:["src"]}));
 known.push({id,package:packageName,defaultLocalPath:base,alternateLocalPaths:[]});
}
writeFileSync("config/known-games.json",JSON.stringify(known,null,2));
