import type { Lang } from "../models/i18n";

type GameSection = { title: string; paragraphs: string[] };

/** Shared by the quiz pages and the prerendered HTML. */
export const QUIZ_SECTIONS: Record<Lang, GameSection[]> = {
  en: [
    { title: "How the quiz works", paragraphs: [
      "Each question shows two EU countries. Pick the one you think has the lower price for petrol or diesel, and the answer shows both figures.",
      "Prices are national averages in EUR per litre from the European Commission's Weekly Oil Bulletin, the same figures used in the rankings. They change when a new bulletin is published, so an answer can change from one week to the next."] },
    { title: "Why the answers surprise people", paragraphs: [
      "Crude oil and refined products are bought on markets shared by every country. Excise duty and VAT are set by each government, so much of the gap between two EU countries comes from tax, not from the oil itself.",
      "Petrol and diesel are often taxed differently. A country can be cheap for one and expensive for the other, so check which fuel the question asks about before you pick."] },
    { title: "Why Albania and Kosovo are not in the quiz", paragraphs: [
      "The bulletin covers the 27 EU member states only. Albanian and Kosovo prices come from separate official notices and measure something different, so mixing them into a quiz about like-for-like averages would not be fair."] },
  ],
  sq: [
    { title: "Si funksionon kuizi", paragraphs: [
      "Çdo pyetje tregon dy shtete të BE-së. Zgjidh atë që mendon se e ka më të lirë benzinën ose naftën, dhe përgjigjja tregon të dyja shifrat.",
      "Çmimet janë mesatare kombëtare në euro për litër nga Buletini Javor i Naftës i Komisionit Evropian, të njëjtat shifra që përdor renditja. Ato ndryshojnë kur del buletini i ri, ndaj përgjigjja mund të ndryshojë nga java në javë."] },
    { title: "Pse përgjigjet habisin", paragraphs: [
      "Nafta bruto dhe produktet e rafinuara blihen në tregje të përbashkëta për të gjithë. Akcizën dhe TVSH-në i vendos çdo qeveri, ndaj një pjesë e madhe e diferencës mes dy shteteve të BE-së vjen nga taksat.",
      "Benzina dhe nafta shpesh taksohen ndryshe. Një shtet mund të jetë i lirë për njërën dhe i shtrenjtë për tjetrën, ndaj shiko cilin karburant kërkon pyetja."] },
    { title: "Pse Shqipëria dhe Kosova nuk janë në kuiz", paragraphs: [
      "Buletini mbulon vetëm 27 shtetet e BE-së. Çmimet për Shqipërinë dhe Kosovën vijnë nga njoftime zyrtare të veçanta që matin diçka tjetër, ndaj përzierja e tyre me mesataret e BE-së nuk do të ishte krahasim i drejtë."] },
  ],
};

export const DAILY_SECTIONS: Record<Lang, GameSection[]> = {
  en: [
    { title: "How the Daily Challenge works", paragraphs: [
      "Five new questions appear every day at midnight UTC (01:00 in Tirana in winter, 02:00 in summer). Everyone who plays that day gets the same five, in the same order.",
      "Each question compares the national petrol or diesel price in two EU countries. After you answer, both figures are shown."] },
    { title: "Where the prices come from", paragraphs: [
      "The figures are national averages from the European Commission's Weekly Oil Bulletin, the same ones used in our rankings. The questions change daily, but the prices behind them change only when a new weekly bulletin is published.",
      "Your score and streak are stored only in your browser. No account is needed and nothing is sent to us."] },
    { title: "What a price gap does and does not mean", paragraphs: [
      "Petrol and diesel can point in different directions, and a national average is not the price at a particular pump. Before driving somewhere to fill up, count the detour, the time and the fuel you already have."] },
  ],
  sq: [
    { title: "Si funksionon sfida ditore", paragraphs: [
      "Pesë pyetje të reja dalin çdo ditë në mesnatë UTC (ora 01:00 në Tiranë në dimër, 02:00 në verë). Kushdo që luan atë ditë merr të njëjtat pesë pyetje, me të njëjtën radhë.",
      "Çdo pyetje krahason çmimin kombëtar të benzinës ose naftës në dy shtete të BE-së. Pas përgjigjes shfaqen të dyja shifrat."] },
    { title: "Nga vijnë çmimet", paragraphs: [
      "Shifrat janë mesatare kombëtare nga Buletini Javor i Naftës i Komisionit Evropian, të njëjtat që përdor renditja jonë. Pyetjet ndryshojnë çdo ditë, por çmimet ndryshojnë vetëm kur del buletini i ri javor.",
      "Rezultati dhe ditët radhazi ruhen vetëm në shfletuesin tënd. Nuk duhet llogari dhe asgjë nuk na dërgohet."] },
    { title: "Çfarë tregon dhe çfarë nuk tregon diferenca", paragraphs: [
      "Benzina dhe nafta mund të japin përgjigje të ndryshme, dhe një mesatare kombëtare nuk është çmimi i një pompe të caktuar. Para se të udhëtosh vetëm për karburant, llogarit devijimin, kohën dhe karburantin që ke në serbator."] },
  ],
};
