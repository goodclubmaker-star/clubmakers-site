// Apply exact, fail-closed patches to the pinned upstream checkout.
import { readFileSync, writeFileSync, copyFileSync } from "node:fs";
const root = "apps/server/src/";
copyFileSync("/tmp/nangman/admin.ts", root+"network/socket/nangmanAdmin.ts");
function patch(file, pairs) {
  const path = root+file;
  let s = readFileSync(path,"utf8");
  for (const [from,to] of pairs) {
    if (s.split(from).length !== 2) throw Error("Unexpected upstream source: "+file+" "+from.slice(0,100));
    s=s.replace(from,to);
  }
  writeFileSync(path,s);
}
patch("network/http/createHttpServer.ts",[
  ['import { randomUUID } from "node:crypto";','import { randomUUID } from "node:crypto";\nimport { adminLogin, handleTournament } from "../socket/nangmanAdmin.js";'],
  ['    if (request.method === "OPTIONS") {','    if (url.pathname === "/nangman-admin") {\n      void adminLogin(request,response).catch(() => { if (!response.headersSent) response.writeHead(400); response.end(); });\n      return;\n    }\n    if (url.pathname.startsWith("/debug/")) { response.writeHead(404); response.end(); return; }\n    if (request.method === "OPTIONS") {']
]);
patch("network/socket/registerSocketHandlers.ts",[
  ['import { normalizeLanguage,','import { isAdmin } from "./nangmanAdmin.js";\nimport { normalizeLanguage,'],
  ['    if (socket.data.role === "host") {\n      return true;\n    }\n\n    return (\n      socket.data.role === "controller" && roomManager.hasHostControl(room, socket.data.playerId)\n    );','    return socket.data.role === "host" && room.hostSocketIds.has(socket.id) && isAdmin(socket.handshake.headers.cookie);'],
  ['    socket.use((_event, next) => {','    let inputTokens = 40, inputAt = Date.now(), joinTokens = 8, joinAt = Date.now();\n    socket.use((event, next) => {\n      const t=Date.now();\n      if (event[0] === "game:input") {\n        inputTokens=Math.min(40,inputTokens+(t-inputAt)*0.03); inputAt=t;\n        if(inputTokens<1) { next(new Error("input rate limit")); return; } inputTokens--;\n      }\n      if (event[0] === "room:join" || event[0] === "room:create" || event[0] === "session:resume") {\n        joinTokens=Math.min(8,joinTokens+(t-joinAt)*0.0005); joinAt=t;\n        if(joinTokens<1) { next(new Error("join rate limit")); return; } joinTokens--;\n      }'],
  ['    on("room:create", (payload, ack) => {','    on("room:create", (payload, ack) => {\n      if (!isAdmin(socket.handshake.headers.cookie)) { ack(ackError("관리자 로그인이 필요합니다.")); return; }'],
  ['      const player = playerManager.setReady(room, payload.playerId, payload.isReady);','      if (socket.data.role !== "controller" || socket.data.roomCode !== room.code || socket.data.playerId !== payload.playerId || room.players.get(payload.playerId)?.socketId !== socket.id || typeof payload.isReady !== "boolean") {\n        stateBroadcaster.emitError(socket,"player/forbidden","본인만 준비 상태를 변경할 수 있습니다."); return;\n      }\n      const player = playerManager.setReady(room, payload.playerId, payload.isReady);'],
  ['    on("host-control:request", (payload, ack) => {','    on("host-control:request", (payload, ack) => {\n      if (!isAdmin(socket.handshake.headers.cookie)) { ack(ackError("관리자 전용 기능입니다.")); return; }'],
  ['    on("host-control:resolve", (payload, ack) => {','    on("host-control:resolve", (payload, ack) => {\n      if (!isAdmin(socket.handshake.headers.cookie)) { ack(ackError("관리자 전용 기능입니다.")); return; }'],
  ['    on("host-control:release", (payload, ack) => {','    on("host-control:release", (payload, ack) => {\n      if (!isAdmin(socket.handshake.headers.cookie)) { ack(ackError("관리자 전용 기능입니다.")); return; }'],
  ['      const existingPlayer = [...room.players.values()].find((player) => player.deviceId === payload.deviceId);','      if (playerName.length > 32 || typeof payload.deviceId !== "string" || payload.deviceId.length < 16 || payload.deviceId.length > 128 || room.players.size >= 15 && ![...room.players.values()].some(p => p.deviceId === payload.deviceId)) { ack(ackError("참가 정보를 확인해 주세요. 게임방은 최대 15명입니다.")); return; }\n      const existingPlayer = [...room.players.values()].find((player) => player.deviceId === payload.deviceId);\n      if (existingPlayer && existingPlayer.socketId !== socket.id) { ack(ackError("저장된 재접속 세션으로 다시 입장해 주세요.")); return; }'],
  ['    on("game:input", (payload) => {','    on("game:input", (payload) => {\n      if (socket.data.roomCode !== payload.roomCode || !socket.data.playerId) return;'],
  ['      if (socket.data.role !== "host" || socket.data.roomCode !== room.code || !room.hostSocketIds.has(socket.id)) {','      if (socket.data.role !== "host" || socket.data.roomCode !== room.code || !room.hostSocketIds.has(socket.id) || !isAdmin(socket.handshake.headers.cookie)) {']
]);
// Socket.IO forwards middleware errors through the socket error event. Consume them.
patch("network/socket/registerSocketHandlers.ts",[
  ['    const on = createGuardedOn(socket);','    const on = createGuardedOn(socket);\n    socket.on("error", () => {});']
]);
patch("rooms/roomCode.ts",[
  ['const roomCodeAlphabet','import { randomInt } from "node:crypto";\nconst roomCodeAlphabet'],
  ['Math.floor(Math.random() * roomCodeAlphabet.length)','randomInt(roomCodeAlphabet.length)']
]);

// Same-origin browser transport. Native/CLI clients without Origin are still
// subject to server-side authorization and throttling; Origin is not identity.
patch("network/socket/createIo.ts",[
  ['import type {\n  ClientToServerEvents,','import { allowBrowserOrigin } from "./nangmanAdmin.js";\nimport type {\n  ClientToServerEvents,'],
  ['        origin: true,','        origin: (origin, cb) => cb(null, allowBrowserOrigin(origin)),'],
  ['      connectionStateRecovery: {','      allowRequest: (req, cb) => cb(null, allowBrowserOrigin(req.headers.origin)),\n      maxHttpBufferSize: 100_000,\n      connectionStateRecovery: {']
]);
patch("network/socket/registerSocketHandlers.ts",[
  ['import { isAdmin }','import { isAdmin, allowAdmission }'],
  ['        if(joinTokens<1) { next(new Error("join rate limit")); return; }','        if(joinTokens<1 || !allowAdmission(socket.handshake.address)) { next(new Error("join rate limit")); return; }'],
  ['      if (socket.data.roomCode !== payload.roomCode || !socket.data.playerId) return;','      if (socket.data.roomCode !== payload.roomCode || !socket.data.playerId) return;\n      if (roomManager.getRoom(payload.roomCode)?.players.get(socket.data.playerId)?.socketId !== socket.id) return;'],
  ['      if (socket.data.role !== "controller" || socket.data.playerId !== payload.playerId) {\n        stateBroadcaster.emitError(\n          socket,\n          "player/forbidden",\n          text.ownCharacterOnly','      if (socket.data.role !== "controller" || socket.data.roomCode !== room.code || socket.data.playerId !== payload.playerId || room.players.get(payload.playerId)?.socketId !== socket.id) {\n        stateBroadcaster.emitError(\n          socket,\n          "player/forbidden",\n          text.ownCharacterOnly'],
  ['      if (socket.data.role !== "controller" || socket.data.playerId !== payload.playerId) {\n        ack(ackError(text.ownCharacterOnly));','      if (socket.data.role !== "controller" || socket.data.roomCode !== room.code || socket.data.playerId !== payload.playerId || room.players.get(payload.playerId)?.socketId !== socket.id) {\n        ack(ackError(text.ownCharacterOnly));']
]);

// Tournament API is admin-only, same-origin and independent of the game engine.
patch("network/http/createHttpServer.ts",[
 ['    if (url.pathname === "/nangman-admin") {','    if (url.pathname.startsWith("/nangman-tournament/")) {\n      void handleTournament(request,response,url.pathname.slice("/nangman-tournament/".length)).catch(() => { if (!response.headersSent) response.writeHead(400); response.end(); });\n      return;\n    }\n    if (url.pathname === "/nangman-admin") {']
]);

patch("network/http/createHttpServer.ts",[
 ['import { adminLogin, handleTournament }','import { startHost } from "../socket/nangmanAdmin.js";\nimport { adminLogin, handleTournament }'],
 ['    if (url.pathname.startsWith("/nangman-tournament/")) {','    if(request.method==="GET" && ["/","/index.html","/host","/host/"].includes(url.pathname))startHost(request,response);\n    if (url.pathname.startsWith("/nangman-tournament/")) {']
]);
patch("network/socket/registerSocketHandlers.ts",[
 ['import { isAdmin, allowAdmission }','import { canHost, claimRoom } from "./nangmanAdmin.js";\nimport { isAdmin, allowAdmission }'],
 ['      roomManager.attachHostSocket(room, socket.id, hostName);','      roomManager.attachHostSocket(room, socket.id, hostName);\n      if(!requestedRoomCode&&!reusableHeat)claimRoom(socket.handshake.headers.cookie,room.code);'],
 ...["request","resolve","release"].map(action=> {
   const prefix='    on("host-control:'+action+'", (payload, ack) => {\n      if (!';
   return [prefix+'isAdmin(socket.handshake.headers.cookie)',prefix+'canHost(socket.handshake.headers.cookie,payload.roomCode)'];
 })
]);
