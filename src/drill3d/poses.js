// 자세 값. pelvis/torso 의 turn·bend·side 는 K-Vest 화면과 같은 부호(닫힘 -, 열림 +). 골반·상체의 어드레스/탑/임팩트는 장비에 인쇄되는 프로 기준 가운데값.
export const BALL=[.03,.0214,.79];
const foot=(o={})=>({L:{x:.225,z:0,yaw:18,heel:0,...o.L},R:{x:-.225,z:0,yaw:-6,heel:0,...o.R}});
const K=(pl,to,cl,ft,x={})=>({pelvis:pl,torso:to,feet:foot(ft),arms:{kind:'club',...cl},look:BALL,...x});
export const P1=K({turn:2,bend:20,side:2,x:0,y:.912,z:-.105},{turn:12,bend:40,side:14},{p:[.02,.762,.200],d:[-.02,-.806,.592],c:[1,0,0],lead:.935,ground:.94});
export const P2=K({turn:-9,bend:19.5,side:-1,x:-.005,y:.903,z:-.10},{turn:-26,bend:33,side:-9},{p:[-.30,.80,.28],d:[-.97,-.03,.12],c:[0,-.42,.91],lead:.975});
export const P3=K({turn:-26,bend:18.5,side:-5,x:-.005,y:.900,z:-.10},{turn:-58,bend:21,side:-28},{p:[-.45,1.13,.13],d:[.12,.92,-.36],c:[.1,.28,.95],lead:.975,poleR:[-.1,-1,-.35]});
export const P4=K({turn:-38,bend:17,side:-8.5,x:.004,y:.892,z:-.10},{turn:-80,bend:8.5,side:-42},{p:[-.30,1.45,-.12],d:[.88,.26,-.20],c:[.1,.42,.90],lead:.985,poleR:[-.1,-1,-.15],poleL:[.2,-.8,.3]},{L:{heel:3}});
export const P5=K({turn:2,bend:17,side:1,x:.050,y:.893,z:-.095},{turn:-43,bend:22,side:-15},{p:[-.40,1.10,.08],d:[.30,.84,-.45],c:[.2,.40,.89],lead:.985,poleR:[-.1,-1,-.1]});
export const P6=K({turn:22,bend:11.5,side:7,x:.076,y:.897,z:-.085},{turn:-10,bend:30,side:8},{p:[-.17,.80,.20],d:[-.985,.03,-.02],c:[0,-.50,.86],lead:.985,poleR:[-.1,-.9,-.3]},{R:{heel:4}});
export const P7=K({turn:42,bend:5,side:13.5,x:.090,y:.904,z:-.065},{turn:30,bend:35.5,side:28.5},{p:[.125,.78,.205],d:[-.135,-.80,.585],c:[1,0,0],lead:.985,ground:.94},{R:{heel:17}});
export const P8=K({turn:60,bend:2,side:12,x:.105,y:.908,z:-.05},{turn:60,bend:25,side:30},{p:[.42,.86,.20],d:[.96,-.04,.16],c:[0,.36,-.93],trail:.985,poleL:[.5,-.8,-.3]},{R:{heel:30}});
export const P9=K({turn:80,bend:0,side:8,x:.115,y:.910,z:-.045},{turn:92,bend:9,side:21},{p:[.46,1.18,-.02],d:[-.05,.90,-.40],c:[-.45,-.32,-.83],trail:.975,poleL:[.4,-1,.1]},{R:{heel:48}});
export const P10=K({turn:97,bend:-4,side:3,x:.120,y:.914,z:-.04},{turn:118,bend:-5,side:9},{p:[.04,1.47,-.20],d:[-.74,-.16,-.55],c:[-.5,-.45,.65],trail:.93,poleL:[.6,-1,.2],poleR:[-.5,-.6,.6]},{R:{heel:66,tip:1}},{look:[3,.9,.3],headFollow:.1,headTurn:.35});
