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
