import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { ensureSchema, reserve, longQuota, keysFor, effectiveExpiry, sweepExpired, TTL_MS, LONG_TTL_MS } from "../../lib/nangman-postcard.js";
class MemoryD1 {
  constructor() { this.sqlite = new DatabaseSync(":memory:"); }
  prepare(sql) {
    const db = this.sqlite;
    const make = args => ({
      async run() { return {meta:{changes:Number(db.prepare(sql).run(...args).changes)}}; },
      async all() { return {results:db.prepare(sql).all(...args)}; },
      async first() { return db.prepare(sql).get(...args) ?? null; },
    });
    return {...make([]), bind:(...args)=>make(args)};
  }
}
const now=Date.UTC(2026,11,4), day=86400000;
const row=(i,account=null,at=now,opensAt=null)=>({idHash:"id"+i,manageHash:"m",ipHash:"ip"+i,bytes:10,opensAt,longAccount:account,expiresAt:(opensAt??at)+(account?LONG_TTL_MS:TTL_MS)});
test("10 long term per account per UTC month; ordinary unlimited by stamps",async()=>{
  const DB=new MemoryD1(), env={DB}; await ensureSchema(DB);
  for(let i=0;i<10;i++) assert.equal(await reserve(env,row(i,"a"),now),true);
  assert.equal(await reserve(env,row(10,"a"),now),false);
  assert.equal((await longQuota(DB,"a",now)).remaining,0);
  assert.equal(await reserve(env,row(11),now),true);
  assert.equal(await reserve(env,row(12,"b"),now),true);
  const next=Date.UTC(2027,0,1);
  assert.equal(await reserve(env,row(13,"a",next),next),true);
  assert.equal((await longQuota(DB,"a",next)).remaining,9);
});
test("long retention starts at opening; purge does not free used quota; failed upload removal does",async()=>{
  const DB=new MemoryD1(),deleted=[],env={DB,AUDIO:{async delete(k){deleted.push(...k)}}}; await ensureSchema(DB);
  const opens=now+300*day;
  await reserve(env,row(1,"a",now,opens),now);
  const saved=DB.sqlite.prepare("SELECT * FROM nangman_postcards WHERE id_hash='id1'").get();
  assert.equal(effectiveExpiry(saved),opens+LONG_TTL_MS);
  assert.match(keysFor("id1",saved).meta,/^nangman-postcard-long\//);
  assert.equal(await sweepExpired(env,opens+10*day),0);
  assert.equal(await sweepExpired(env,opens+LONG_TTL_MS),1);
  assert.equal(deleted.length,2);
  assert.equal((await longQuota(DB,"a",now)).remaining,9);
  await reserve(env,row(2,"a"),now);
  DB.sqlite.prepare("DELETE FROM nangman_postcards WHERE id_hash='id2'").run();
  assert.equal((await longQuota(DB,"a",now)).remaining,9);
});
