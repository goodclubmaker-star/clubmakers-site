import assert from "node:assert/strict";
import { io } from "socket.io-client";
const socket = io("http://127.0.0.1:3000", { transports: ["websocket"], autoConnect: false });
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
  console.log("PASS production QR origin, room code, two game manifests");
} finally { socket.close(); }
