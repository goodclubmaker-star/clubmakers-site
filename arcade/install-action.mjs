import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from "node:fs";
const dir="/tmp/nangman/action/";
const known=JSON.parse(readFileSync("config/known-games.json","utf8"));
const variants=[
 ["nangman-stack","stack","탑 쌓기","움직이는 블록을 맞춰 높은 탑 만들기","#dbb46b","grid"],
 ["nangman-lemon","lemon","레몬 짜기","게이지의 황금 구간에서 누르기","#e6c655","star"],
 ["nangman-fire","fire","불꽃 만들기","문지르기·흔들기·입김으로 불꽃 완성","#ee8051","bolt"],
 ["nangman-lines","lines","줄 지우기","빈칸을 채워 가로·세로 줄 지우기","#6fc2a5","grid"]
];
for(const [id,mode,title,description,accent,icon] of variants){
 const base="local-games/"+id,packageName="@open-party-lab/game-"+id;
 for(const sub of ["src/server","src/host","src/controller"])mkdirSync(base+"/"+sub,{recursive:true});
 const manifest={id,displayName:title,description,minPlayers:1,maxPlayers:15,hostView:id,controllerView:id,controllerLayout:"choice",supportsTeams:false,estimatedRoundDurationMs:35000,ownsScreens:["round_intro","result"],broadcast:{reliableState:true},visual:{accent,icon,eyebrow:"아케이드"}};
 let m=JSON.stringify(manifest,null,2).replace('"maxPlayers": 15','maxPlayers: 15');
 writeFileSync(base+"/src/manifest.ts",'import type {GameManifest} from "@open-party-lab/game-core";\nexport const mode:string='+JSON.stringify(mode)+';\nexport const manifest='+m+' as const satisfies GameManifest;\n');
 for(const sub of ["server","host","controller"])copyFileSync(dir+sub+".ts",base+"/src/"+sub+"/index.ts");
 writeFileSync(base+"/package.json",JSON.stringify({name:packageName,version:"0.1.0",private:true,type:"module",scripts:{build:"tsc -p tsconfig.json"},exports:Object.fromEntries(["server","host","controller"].map(s=>["./"+s,{types:"./dist/"+s+"/index.d.ts",import:"./dist/"+s+"/index.js"}])),peerDependencies:{"@open-party-lab/game-core":"0.1.0"},peerDependenciesMeta:{"@open-party-lab/game-core":{optional:true}},devDependencies:{typescript:"^5.7.3"}},null,2));
 writeFileSync(base+"/tsconfig.json",JSON.stringify({compilerOptions:{target:"ES2022",module:"NodeNext",moduleResolution:"NodeNext",strict:true,skipLibCheck:true,declaration:true,rootDir:"src",outDir:"dist",lib:["ES2022","DOM"]},include:["src"]}));
 known.push({id,package:packageName,defaultLocalPath:base,alternateLocalPaths:[]});
}
writeFileSync("config/known-games.json",JSON.stringify(known,null,2));
