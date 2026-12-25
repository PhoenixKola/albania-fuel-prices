import assert from "node:assert/strict";
import { test } from "node:test";
import { validateMintiReadings, importMintiNotice, mergeRegionalNotices, type MintiReading } from "../v2/mintiOcr";
import type { RegionalLead } from "../v2/regional";

const lead: RegionalLead = { url: "https://minti.rks-gov.net/news/cmimet-e-derivateve-te-naftes-per-daten-19-12-2026/", date: "2026-12-19" };
const url = "https://minti.rks-gov.net/wp-content/uploads/2026/12/notice.jpg";
const word = (text:string,x:number,y:number,confidence=94) => [5,1,1,1,1,1,x,y,50,25,confidence,text].join("\t");
const page = (diesel = "1.53", confidence = 94, date = "19/12/2026"): MintiReading => ({
  layout: { text: "Republika e Kosoves NJOFTIM MINTI cmimet maksimale cmimet hyjne ne fuqi ne ora 10:00", tsv: [word("Nafta",265,480),word("Benzina",265,570),word("Gazi",265,660)].join("\n") },
  prices: { text:"", tsv: [word(diesel,690,480,confidence),word("\u20ac/liter",785,480),word("1.34",690,570),word("\u20ac/liter",785,570),word("0.80",690,660),word("\u20ac/liter",785,660)].join("\n") },
  date: {text:date,tsv:word(date,486,404)},
});

test("OCR accepts agreeing dated, aligned per-litre values and rejects uncertain extraction",()=>{
  const a=page(), b=page();
  assert.deepEqual(validateMintiReadings(lead,a,b),{time:"10:00",prices:{diesel:"1.53",gasoline:"1.34",gas:"0.80"}});
  assert.throws(()=>validateMintiReadings(lead,a,page("1.54")),/disagree/);
  assert.throws(()=>validateMintiReadings(lead,page("1.53",60),b),/unreadable/);
  assert.throws(()=>validateMintiReadings(lead,page("1.53",94,"18/12/2026"),b),/date/);
  assert.throws(()=>validateMintiReadings(lead,{...a,layout:{...a.layout,tsv:a.layout.tsv.replace("Nafta","Benzina")}},b),/label/);
  const mixed={...a,prices:{...a.prices,tsv:a.prices.tsv.replaceAll("\u20ac/liter","USD/liter")}};
  assert.throws(()=>validateMintiReadings(lead,mixed,mixed),/currency/);
});
test("OCR recovers a garbled time line and a borderline date only when the other readings back them up",()=>{
  const garbled=(crop?:string):MintiReading=>{const p=page();return {...p,layout:{...p.layout,text:p.layout.text.replace("10:00","1 00")},...(crop&&{time:{text:crop,tsv:""}})};};
  const line="\u00c7mimet hyjn\u00eb n\u00eb fuqi n\u00eb ora 10:00\n";
  assert.equal(validateMintiReadings(lead,garbled(line),garbled(line)).time,"10:00");
  assert.throws(()=>validateMintiReadings(lead,garbled(),garbled()),/time is unreadable/);
  assert.throws(()=>validateMintiReadings(lead,garbled(line),garbled()),/time is unreadable/);
  assert.throws(()=>validateMintiReadings(lead,garbled(line),garbled(line.replace("10:00","16:00"))),/disagree/);
  assert.throws(()=>validateMintiReadings(lead,{...page(),time:{text:line.replace("10:00","16:00"),tsv:""}},page()),/time readings disagree/);
  const dated=(text:string,confidence:number):MintiReading=>({...page(),date:{text,tsv:word(text,486,404,confidence)}});
  assert.equal(validateMintiReadings(lead,dated("19/12/2026",74),dated("1911212026",96)).time,"10:00");
  assert.throws(()=>validateMintiReadings(lead,dated("19/12/2026",74),dated("1811212026",96)),/date/);
  assert.throws(()=>validateMintiReadings(lead,dated("19/12/2026",74),dated("1911212026",70)),/date/);
  assert.throws(()=>validateMintiReadings(lead,dated("19/12/2026",50),dated("1911212026",96)),/date/);
  assert.throws(()=>validateMintiReadings(lead,dated("1911212026",96),dated("1911212026",96)),/date/);
});
test("accepted OCR rows persist across refreshes, manual entries take precedence and mismatched official dates fail",async()=>{
  const getText=async()=>'<h1>19.12.2026</h1><meta property="og:image" content="'+url+'" />';
  const getBuffer=async()=>Buffer.from("image");
  const result=await importMintiNotice(lead,lead.date,getText,getBuffer,async()=>validateMintiReadings(lead,page(),page()));
  assert.equal(result.document?.method,"ocr-validated");
  assert.deepEqual(mergeRegionalNotices([], [result],lead.date),[result]);
  const reviewed={...result,prices:{...result.prices,diesel:"1.52"},document:{url,sha256:result.document!.sha256}};
  assert.deepEqual(mergeRegionalNotices([reviewed],[result],lead.date),[reviewed]);
  await assert.rejects(importMintiNotice({...lead,date:"2026-12-18"},lead.date,getText,getBuffer),/dated URL/);
});
