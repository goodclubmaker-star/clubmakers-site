import assert from "node:assert/strict";
import { io } from "socket.io-client";
const login = await fetch("http://127.0.0.1:3000/nangman-admin", {method:"POST", body:new URLSearchParams({secret:process.env.NANGMAN_ADMIN_SECRET}), redirect:"manual"});
assert.equal(login.status,303);
const cookie=login.headers.get("set-cookie").split(";")[0];
const socket = io("http://127.0.0.1:3000", { transports: ["websocket"], autoConnect: false, extraHeaders:{cookie} });
try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error("hello timeout")), 10000);
    socket.once("server:hello", () => { clearTimeout(timer); resolve(); });
    socket.connect();
  });
  const result = await new Promise((resolve, reject) =>
    socket.timeout(10000).emit("room:create", { hostName: "CI", language: "en" },
      (error, data) => error ? reject(error) : resolve(data)));
  assert.equal(result.ok, true);
  const room = result.data.room;
  const join = new URL(room.joinUrl);
  const origin = new URL(process.env.PUBLIC_CONTROLLER_ORIGIN);
  assert.equal(join.origin, origin.origin);
  assert.equal(join.pathname.replace(/\/$/, ""), "/controller");
  assert.equal(new URLSearchParams(join.hash.slice("#join?".length)).get("room"), room.code);
  assert.notEqual(room.code, "DEBU");
  assert.ok(room.availableGames.some(g => g.id === "tap-race"));
  assert.ok(room.availableGames.some(g => g.id === "light-trails"));
  assert.equal(room.availableGames.find(g => g.id === "tap-race").displayName,"연타 달리기");
  assert.equal(room.availableGames.find(g => g.id === "light-trails").displayName,"빛의 궤적");
  assert.equal(room.availableGames.find(g => g.id === "zeichnen-und-erraten")?.displayName,"그림 맞히기");
  for(const id of ["nangman-reaction","nangman-ten","nangman-rps","nangman-parity","nangman-direction","nangman-color","nangman-bingo","nangman-numbers","nangman-odd","nangman-mole","nangman-stack","nangman-lemon","nangman-fire","nangman-lines"]) assert.ok(room.availableGames.some(g=>g.id===id),"missing "+id);
  assert.equal(room.availableGames.length,17);
  assert.ok(!room.availableGames.some(g=>g.id==="nangman-memory"));
  assert.ok(!room.availableGames.some(g=>['imposter','buzzwort','pantomime'].includes(g.id)));
  assert.ok(room.availableGames.every(g=>g.maxPlayers===15 && !g.maxPlayersBySetting));
  console.log("PASS production QR origin, room code, Korean game catalog and 15-player limits");
} finally { socket.close(); }
