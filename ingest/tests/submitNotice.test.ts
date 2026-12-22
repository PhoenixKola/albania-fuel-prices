import assert from "node:assert/strict";
import { test } from "node:test";
import { submit } from "../submitNotice";

const date = "2026-12-17";
const input = {reviewed:true, source:"https://minti.rks-gov.net/news/cmimet-e-derivateve-te-naftes-per-daten-17-12-2026/",
  evidence:"https://minti.rks-gov.net/wp-content/uploads/2026/12/example.jpg",effective:date+" 10:00", diesel:"1.54",petrol:"1.33",gas:"0.80"};
const get = async (url: string) => url === input.source
  ? Buffer.from('<h1>17.12.2026</h1><meta property="og:image" content="' + input.evidence + '" />')
  : Buffer.from([255,216,255,0]);

test("ordinary manual refresh needs no inputs, approval binds the current ministry evidence",async()=>{
  assert.equal(await submit({},[],date),null);
  for (const change of [{reviewed:false},{evidence:input.evidence+"x"},{effective:"2026-12-16"},{diesel:"0"}])
    await assert.rejects(submit({...input,...change},[],date,get));
  const rows = await submit(input,[],date,get);
  assert.equal(rows?.[0].document?.sha256.length,64);
  assert.equal(rows?.[0].prices.gas,"0.80");
  await assert.rejects(submit(input,rows!,date,get));
});
test("Albania requires two distinct approved sources and keeps the reported tier",async()=>{
  const al = {...input,source:"https://rtsh.al/story",evidence:"https://shqiptarja.com/article",diesel:"181",petrol:"161",gas:"66"};
  await assert.rejects(submit({...al,evidence:al.source},[],date));
  const rows = await submit(al,[],date);
  assert.equal(rows?.[0].tier,"reported-ceiling");
  assert.equal(rows?.[0].currency,"ALL");
});
test("Albania entries after the board closed are saved as reported pump prices",async()=>{
  const day = "2026-12-22";
  const al = {reviewed:true,source:"https://ata.gov.al/2026/12/22/cmimet-karburanteve/",evidence:"https://rtsh.al/story",effective:day,diesel:"176",petrol:"158",gas:"64"};
  const rows = await submit(al,[],day);
  assert.equal(rows?.[0].tier,"reported-pump");
  assert.equal(rows?.[0].sources[0].publisher,"ATA");
  await assert.rejects(submit({...al,evidence:"https://ata.gov.al/2026/12/22/other/"},[],day));
});
