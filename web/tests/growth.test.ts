import assert from "node:assert/strict";
import test from "node:test";
import { matchWatch, validWatch, monthlyBudget, type Watch } from "../src/utils/growth";
import { languagePairs } from "../src/config/growth";
import { albaniaAlternates, pairedAlbaniaPath } from "../src/config/localizedAlbania";
import type { RegionalNotice } from "../../ingest/v2/regional";
import { onRequest } from "../functions/api/count/[event].js";

test("monthly costs reject invalid distances, consumption and prices", () => {
  assert.deepEqual(monthlyBudget(1000,7,181), {litres:70,cost:12670});
  for (const n of [-1,0,NaN,Infinity,100001]) {
    assert.equal(monthlyBudget(n,7,1),null);
    assert.equal(monthlyBudget(12,n,1),null);
    assert.equal(monthlyBudget(12,7,n),null);
  }
});
test("watches respect effective local time, exact grade, market and expiry", () => {
  const row: RegionalNotice = {market:"XK", date:"2026-12-17",time:"10:00",daily:true,scope:"retail",currency:"EUR",unit:"L",prices:{diesel:"1.40",gasoline:"1.23"},tier:"authority-announcement",reviewedOn:"2026-12-17",sources:[]};
  const rule: Watch = {market:"XK", fuel:"diesel",below:1.41};
  const now = new Date("2026-12-17T09:00Z");
  assert.equal(matchWatch(rule,[row],now)?.amount,1.4);
  assert.equal(matchWatch(rule,[row],new Date("2026-12-17T08:59Z")),null);
  assert.equal(matchWatch(rule,[row],new Date("2026-12-17T23:00Z")),null);
  assert.equal(matchWatch({...rule,below:1.4},[row],now),null);
  assert.equal(matchWatch({...rule,fuel:"gasoline95"},[row],now),null);
  assert.equal(matchWatch({...rule,market:"AL"},[row],now),null);
  assert.equal(validWatch({...rule,below:Infinity}),false);
  const al: RegionalNotice = {...row,daily:false,market:"AL",currency:"ALL",prices:{diesel:"181"}};
  assert.equal(matchWatch({market:"AL",fuel:"diesel",below:182},[al],new Date("2026-12-21T12:00Z")),null);
});
test("translated routes have reciprocal alternates", () => {
  for (const [en,sq] of languagePairs) {
    assert.equal(pairedAlbaniaPath(en),sq);
    assert.equal(pairedAlbaniaPath(sq),en);
    assert.deepEqual(albaniaAlternates(en),albaniaAlternates(sq));
  }
});
test("action endpoint only counts allowlisted same-origin actions and respects opt-outs", () => {
  const counts: unknown[] = [];
  const origin = "https://karburantisot.com";
  function send(event:string, headers:Record<string,string>={}, query="") {
    const request = new Request(origin+"/api/count/"+event+query,{method:"POST",headers:{Origin:origin,...headers}});
    return onRequest({request,params:{event},env:{EVENTS:{writeDataPoint:(v:unknown)=>counts.push(v)}}}).status;
  }
  assert.equal(send("trip"),204);
  assert.equal(send("trip",{DNT:"1"}),204);
  assert.equal(send("trip",{"Sec-GPC":"1"}),204);
  assert.equal(send("trip",{Origin:"https://example.com"}),400);
  assert.equal(send("unknown"),400);
  assert.equal(send("trip",{},"?price=1"),400);
  assert.deepEqual(counts,[{indexes:["trip"],blobs:["trip"],doubles:[1]}]);
});
