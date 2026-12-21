import type { Lang } from "../models/i18n";

type ArticleText = { title: string; description: string; html: string };

export type InsightArticle = {
  slug: string;
  seoTitle?: string;
  datePublished: string;
  dateModified?: string;
  readMinutes: number;
  text: Record<Lang, ArticleText>;
};

const section = (title: string, ...body: string[]) =>
  `<section class="contentSection"><h2 class="contentHeading">${title}</h2>${body.map((part) => part.startsWith("<") ? part : `<p class="contentBody">${part}</p>`).join("")}</section>`;
const table = (head: string[], rows: string[][]) =>
  `<div class="contentTableWrap"><table class="contentTable"><thead><tr>${head.map((cell) => `<th scope="col">${cell}</th>`).join("")}</tr></thead><tbody>${rows.map(([first, ...rest]) => `<tr><th scope="row">${first}</th>${rest.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const list = (...items: string[]) => `<ul class="contentList">${items.map((item) => `<li>${item}</li>`).join("")}</ul>`;

export const INSIGHT_ARTICLES: InsightArticle[] = [
  {
    slug: "how-albania-fuel-retail-market-works",
    seoTitle: "How Albania Fuel Prices Work After the Price Board",
    datePublished: "2026-08-05", dateModified: "2026-12-21", readMinutes: 4,
    text: {
      en: {
        title: "How Albania's fuel prices work now that the price board has ended",
        description: "What changed on 18 December 2026, what the old price ceilings meant, how to convert lek and euro prices, and where to find a price you can rely on.",
        html: [
          section("What changed in December 2026",
            "Until mid-December 2026, Albania's Transparency Board set maximum retail prices for petrol, diesel and gas. On 18 December 2026 the Council of Ministers ended the special market situation that the Board's decisions were based on, so there is no newer ceiling to publish.",
            "The last ceilings we recorded are dated 15 December 2026: 181 lek per litre for diesel, 161 for petrol and 66 for gas. They came from press reports, not from an official text we could check ourselves. The <a href=\"/fuel-prices/albania\">Albania page</a> keeps them as a dated reference and says so."),
          section("What a ceiling did and did not tell you",
            "A ceiling was the most a station could charge. It was not an average, and it never showed which station was cheapest.",
            "Without it, the only price that counts is the one posted at the pump. The <a href=\"/stations\">station finder</a> shows where stations are, but no public source in Albania reports what each one charges today."),
          section("Converting between lek and euro",
            "Albanian pumps show lek and most neighbours show euros. Divide the lek price by the number of lek per euro. With a made-up rate of 100 lek per euro, 181 lek per litre is €1.81. If the rate moved to 98, the same pump price would be about €1.85, although nothing changed at the station.",
            "Banks and card companies add their own margin. If a card terminal offers to charge you in your home currency, paying in the local currency is usually cheaper."),
          section("What to use today",
            list("For a trip budget, open the <a href=\"/trip-cost-calculator\">trip calculator</a>. It starts from the last recorded ceiling and lets you type in the price you see at the pump.",
              "For a comparison with neighbours, use the <a href=\"/fuel-prices/greece\">Greece</a> page (weekly EU figures) and the <a href=\"/fuel-prices/kosovo\">Kosovo</a> page (notices from the ministry).",
              "For how each figure is collected, read the <a href=\"/methodology\">methodology</a>.")),
          section("Why we do not explain every price move",
            "The price at the pump combines the cost of the product, transport, taxes, the exchange rate and the station's margin. Our figures show the final price, not the share of each part, so we do not claim to know why a particular price went up or down."),
        ].join(""),
      },
      sq: {
        title: "Si funksionojnë çmimet e karburantit në Shqipëri pas mbylljes së bordit",
        description: "Çfarë ndryshoi më 18 dhjetor 2026, çfarë tregonin çmimet tavan, si kthehen lekët në euro dhe ku gjendet një çmim i besueshëm.",
        html: [
          section("Çfarë ndryshoi në dhjetor 2026",
            "Deri në mes të dhjetorit 2026, Bordi i Transparencës caktonte çmimet maksimale me pakicë për benzinën, naftën dhe gazin. Më 18 dhjetor 2026 Këshilli i Ministrave i dha fund situatës së veçantë të tregut mbi të cilën mbështeteshin vendimet e Bordit, ndaj nuk ka një tavan më të ri për t'u publikuar.",
            "Tavanet e fundit që kemi regjistruar mbajnë datën 15 dhjetor 2026: 181 lekë për litër për naftën, 161 për benzinën dhe 66 për gazin. Ato vijnë nga raportime në shtyp, jo nga një tekst zyrtar që e kemi verifikuar vetë. <a href=\"/sq/cmimet-e-karburanteve-ne-shqiperi\">Faqja e Shqipërisë</a> i mban si referencë me datë dhe e thotë qartë."),
          section("Çfarë tregonte dhe çfarë nuk tregonte tavani",
            "Tavani ishte shuma më e lartë që mund të kërkonte një pikë. Nuk ishte mesatare dhe nuk tregonte kurrë cila pikë ishte më e lirë.",
            "Pa të, i vetmi çmim që vlen është ai i shfaqur në pompë. <a href=\"/stations\">Harta e pikave</a> tregon ku ndodhen, por asnjë burim publik në Shqipëri nuk raporton sa kërkon secila sot."),
          section("Kthimi mes lekut dhe euros",
            "Pompat në Shqipëri tregojnë lekë, ndërsa shumica e fqinjëve euro. Pjesëto çmimin në lekë me numrin e lekëve për një euro. Me një kurs të supozuar prej 100 lekësh për euro, 181 lekë për litër janë 1,81 €. Nëse kursi bie në 98, i njëjti çmim në pompë bëhet rreth 1,85 €, edhe pse në pikë nuk ka ndryshuar asgjë.",
            "Bankat dhe kompanitë e kartave shtojnë marzhin e tyre. Nëse terminali të ofron pagesë në monedhën e vendit tënd, pagesa në monedhën vendase zakonisht del më lirë."),
          section("Çfarë të përdorësh sot",
            list("Për buxhetin e udhëtimit, hap <a href=\"/sq/llogaritesi-i-karburantit\">llogaritësin</a>. Ai nis nga tavani i fundit i regjistruar dhe të lejon të shkruash çmimin që sheh në pompë.",
              "Për krahasim me fqinjët, përdor faqet e <a href=\"/fuel-prices/greece\">Greqisë</a> (shifra javore të BE-së) dhe të <a href=\"/sq/cmimet-e-karburanteve-kosove\">Kosovës</a> (njoftime të ministrisë).",
              "Për mënyrën si mblidhet çdo shifër, lexo <a href=\"/methodology\">metodologjinë</a>.")),
          section("Pse nuk e shpjegojmë çdo lëvizje çmimi",
            "Çmimi në pompë përfshin koston e produktit, transportin, taksat, kursin e këmbimit dhe marzhin e pikës. Shifrat tona tregojnë çmimin përfundimtar, jo peshën e secilës pjesë, ndaj nuk pretendojmë se e dimë pse u rrit ose u ul një çmim i caktuar."),
        ].join(""),
      },
    },
  },
  {
    slug: "cross-border-fill-up-math",
    seoTitle: "Is It Worth Crossing the Border for Fuel? 50 L Math",
    datePublished: "2026-08-05", dateModified: "2026-12-21", readMinutes: 4,
    text: {
      en: {
        title: "Is it worth crossing the border to fill up?",
        description: "How far you can drive for cheaper fuel before the detour eats the saving, with a break-even table for a 50-litre tank.",
        html: [
          section("The calculation",
            "Multiply the price difference by the litres you will buy. Then subtract the fuel you burn on the extra kilometres. What is left is your saving, before tolls, parking and your time.",
            "Example: your usual pump charges €1.80 per litre and the one across the border €1.70. On 50 litres the difference is €5.00. If the detour adds 20 km in total and your car uses 7 litres per 100 km, the extra driving burns 1.4 litres, or €2.52. You keep €2.48."),
          section("How far is too far",
            "The table shows how many extra kilometres, there and back, use up the whole saving on 50 litres. It assumes 7 L/100 km and fuel at €1.80 per litre.",
            table(["Price difference", "Saving on 50 L", "Break-even detour"], [["€0.05/L", "€2.50", "20 km"], ["€0.10/L", "€5.00", "40 km"], ["€0.15/L", "€7.50", "60 km"], ["€0.20/L", "€10.00", "79 km"]]),
            "If you are crossing the border anyway, the detour is close to zero and even a small difference is a real saving. If you would drive there only for fuel, the difference has to be large."),
          section("Compare the same thing on both sides",
            list("<strong>Same fuel.</strong> Petrol can be cheaper on one side and diesel on the other.",
              "<strong>Same currency.</strong> Convert lek to euro at today's rate before comparing.",
              "<strong>Same kind of price.</strong> A weekly EU average, a ministry notice and a pump price measure different things. Use the two pump prices you can really reach."),
            "For the wider picture, check the dated figures for <a href=\"/fuel-prices/greece\">Greece</a>, <a href=\"/fuel-prices/kosovo\">Kosovo</a> and <a href=\"/fuel-prices/albania\">Albania</a>."),
          section("Do it with your own numbers",
            "The <a href=\"/fuel-detour-calculator\">detour calculator</a> does this sum with your tank, consumption and distance, and gives a plain answer. For a full journey through several countries, use the <a href=\"/trip-cost-calculator\">trip calculator</a>.",
            "Fill the car's own tank, not spare cans. Countries limit how much fuel you may carry in containers, so check the rules before you bring any."),
        ].join(""),
      },
      sq: {
        title: "A ia vlen të kalosh kufirin për karburant?",
        description: "Sa larg mund të shkosh për karburant më të lirë para se devijimi ta hajë kursimin, me tabelë për një serbator 50 litra.",
        html: [
          section("Llogaritja",
            "Shumëzo diferencën e çmimit me litrat që do të blesh. Pastaj zbrit karburantin që djeg në kilometrat shtesë. Ajo që mbetet është kursimi, para taksave rrugore, parkimit dhe kohës.",
            "Shembull: pompa jote e zakonshme kërkon 1,80 € për litër dhe ajo përtej kufirit 1,70 €. Për 50 litra diferenca është 5,00 €. Nëse devijimi shton gjithsej 20 km dhe makina harxhon 7 litra për 100 km, rruga shtesë djeg 1,4 litra, ose 2,52 €. Të mbeten 2,48 €."),
          section("Sa larg është tepër larg",
            "Tabela tregon sa kilometra shtesë, vajtje-ardhje, e hanë të gjithë kursimin për 50 litra. Supozohet konsum 7 L/100 km dhe karburant 1,80 € për litër.",
            table(["Diferenca e çmimit", "Kursimi për 50 L", "Devijimi maksimal"], [["0,05 €/L", "2,50 €", "20 km"], ["0,10 €/L", "5,00 €", "40 km"], ["0,15 €/L", "7,50 €", "60 km"], ["0,20 €/L", "10,00 €", "79 km"]]),
            "Nëse e kalon kufirin gjithsesi, devijimi është pothuajse zero dhe edhe një diferencë e vogël është kursim i vërtetë. Nëse shkon vetëm për karburant, diferenca duhet të jetë e madhe."),
          section("Krahaso të njëjtën gjë në të dyja anët",
            list("<strong>I njëjti karburant.</strong> Benzina mund të jetë më e lirë në njërën anë dhe nafta në tjetrën.",
              "<strong>E njëjta monedhë.</strong> Ktheji lekët në euro me kursin e sotëm para krahasimit.",
              "<strong>I njëjti lloj çmimi.</strong> Mesatarja javore e BE-së, njoftimi i ministrisë dhe çmimi në pompë matin gjëra të ndryshme. Përdor dy çmimet e pompave ku mund të shkosh vërtet."),
            "Për pamjen më të gjerë, shiko shifrat me datë për <a href=\"/fuel-prices/greece\">Greqinë</a>, <a href=\"/sq/cmimet-e-karburanteve-kosove\">Kosovën</a> dhe <a href=\"/sq/cmimet-e-karburanteve-ne-shqiperi\">Shqipërinë</a>."),
          section("Llogarite me numrat e tu",
            "<a href=\"/fuel-detour-calculator\">Llogaritësi i devijimit</a> e bën këtë llogari me serbatorin, konsumin dhe distancën tënde dhe jep një përgjigje të qartë. Për një udhëtim nëpër disa shtete, përdor <a href=\"/trip-cost-calculator\">llogaritësin e udhëtimit</a>.",
            "Mbush serbatorin e makinës, jo bidona. Shtetet kufizojnë sa karburant mund të mbash në enë, ndaj kontrollo rregullat para se të marrësh."),
        ].join(""),
      },
    },
  },
  {
    slug: "diesel-petrol-lpg-real-cost-albania",
    seoTitle: "Petrol, Diesel or LPG in Albania: Cost per 100 km",
    datePublished: "2026-08-05", dateModified: "2026-12-21", readMinutes: 4,
    text: {
      en: {
        title: "Petrol, diesel or LPG: what 100 km costs in Albania",
        description: "Fuel cost per 100 km and per year for petrol, diesel and gas, using the last recorded Albanian prices and consumption you can change.",
        html: [
          section("Price per litre is only half the answer",
            "LPG is cheapest per litre, but a car burns more litres of it. Diesel can cost more per litre than petrol and still be cheaper to drive. To compare fairly, multiply the price by what the car uses per 100 km."),
          section("Cost per 100 km",
            "The prices are the last ceilings recorded in Albania, dated 15 December 2026. The consumption figures are assumptions for a similar mid-size car, so replace them with your own.",
            table(["Fuel", "Price", "Consumption", "Per 100 km", "15,000 km a year"], [["Petrol", "161 lek/L", "7.0 L", "1,127 lek", "169,050 lek"], ["Diesel", "181 lek/L", "5.5 L", "996 lek", "149,325 lek"], ["LPG (gas)", "66 lek/L", "8.4 L", "554 lek", "83,160 lek"]]),
            "With these assumptions, diesel saves about 19,700 lek a year over petrol, and gas about 85,900. Pump prices today may be higher or lower, because Albania no longer sets a ceiling."),
          section("When does an LPG conversion pay back?",
            "Divide the price of the conversion by the saving per kilometre. In the table, gas saves about 573 lek per 100 km over petrol. A conversion that costs, say, 60,000 lek would pay for itself after about 10,500 km. Ask the workshop for its real price and include the regular checks on the gas system."),
          section("What the table leaves out",
            list("Servicing, insurance and tax, which can differ by engine type.",
              "The price you pay for the car itself and what it is worth later.",
              "How you drive. Short city trips suit diesel badly, and motorway driving raises consumption for every fuel.",
              "Whether gas is easy to find on the roads you use. Check the <a href=\"/stations\">station finder</a> and call ahead.")),
          section("Try your own car",
            "Read your average consumption from the trip computer, then put it into the <a href=\"/trip-cost-calculator\">trip calculator</a> with the price at your usual pump. See the <a href=\"/fuel-prices/albania\">Albania page</a> for the notices behind the prices above."),
        ].join(""),
      },
      sq: {
        title: "Benzinë, naftë apo gaz: sa kushtojnë 100 km në Shqipëri",
        description: "Kostoja për 100 km dhe për një vit me benzinë, naftë dhe gaz, sipas çmimeve të fundit të regjistruara në Shqipëri.",
        html: [
          section("Çmimi për litër është vetëm gjysma e përgjigjes",
            "Gazi është më i lirë për litër, por makina djeg më shumë litra. Nafta mund të kushtojë më shumë për litër se benzina dhe prapë të dalë më lirë në rrugë. Për krahasim të drejtë, shumëzo çmimin me sa harxhon makina për 100 km."),
          section("Kostoja për 100 km",
            "Çmimet janë tavanet e fundit të regjistruara në Shqipëri, me datë 15 dhjetor 2026. Konsumi është supozim për një makinë të ngjashme mesatare, ndaj zëvendësoje me tëndin.",
            table(["Karburanti", "Çmimi", "Konsumi", "Për 100 km", "15.000 km në vit"], [["Benzinë", "161 lekë/L", "7,0 L", "1.127 lekë", "169.050 lekë"], ["Naftë", "181 lekë/L", "5,5 L", "996 lekë", "149.325 lekë"], ["Gaz (LPG)", "66 lekë/L", "8,4 L", "554 lekë", "83.160 lekë"]]),
            "Me këto supozime, nafta kursen rreth 19.700 lekë në vit kundrejt benzinës, dhe gazi rreth 85.900. Çmimet sot në pompë mund të jenë më të larta ose më të ulëta, sepse Shqipëria nuk cakton më tavan."),
          section("Kur shlyhet kalimi në gaz?",
            "Pjesëto koston e instalimit me kursimin për kilometër. Sipas tabelës, gazi kursen rreth 573 lekë për 100 km kundrejt benzinës. Një instalim që kushton, për shembull, 60.000 lekë do të shlyhej pas rreth 10.500 km. Pyet servisin për çmimin real dhe llogarit edhe kontrollet e rregullta të impiantit."),
          section("Çfarë nuk përfshin tabela",
            list("Servisin, sigurimin dhe taksat, që mund të ndryshojnë sipas motorit.",
              "Çmimin e vetë makinës dhe sa do të vlejë më vonë.",
              "Mënyrën si nget. Rrugët e shkurtra në qytet nuk i përshtaten naftës, dhe autostrada e rrit konsumin për çdo karburant.",
              "Sa lehtë gjendet gazi në rrugët që përdor. Shiko <a href=\"/stations\">hartën e pikave</a> dhe telefono më parë.")),
          section("Provoje me makinën tënde",
            "Lexo konsumin mesatar nga kompjuteri i makinës dhe vendose në <a href=\"/sq/llogaritesi-i-karburantit\">llogaritësin</a> me çmimin e pompës sate. Njoftimet pas çmimeve më sipër gjenden te <a href=\"/sq/cmimet-e-karburanteve-ne-shqiperi\">faqja e Shqipërisë</a>."),
        ].join(""),
      },
    },
  },
];

export const INSIGHTS_INDEX: Record<Lang, { title: string; intro: string; read: string; minutes: (n: number) => string; more: string; links: [string, string][] }> = {
  en: {
    title: "Fuel price guides for Albania",
    intro: "Three practical guides with worked examples: how Albanian fuel prices work now, when crossing a border for fuel pays off, and what petrol, diesel and LPG really cost per kilometre.",
    read: "Read the guide", minutes: (n) => `${n} min read`, more: "More to read",
    links: [["/market-report", "Weekly EU market report"], ["/how-fuel-prices-work", "How fuel prices work"], ["/europe-fuel-comparison", "Why prices differ across Europe"], ["/road-trip-fuel-guide", "Road trip fuel guide"], ["/methodology", "How we collect prices"]],
  },
  sq: {
    title: "Udhëzues për çmimet e karburantit në Shqipëri",
    intro: "Tre udhëzues praktikë me shembuj të llogaritur: si funksionojnë tani çmimet në Shqipëri, kur ia vlen të kalosh kufirin për karburant dhe sa kushtojnë vërtet benzina, nafta dhe gazi për kilometër.",
    read: "Lexo udhëzuesin", minutes: (n) => `${n} min lexim`, more: "Lexo edhe",
    links: [["/market-report", "Raporti javor i tregut të BE-së"], ["/how-fuel-prices-work", "Si formohen çmimet"], ["/europe-fuel-comparison", "Pse ndryshojnë çmimet në Evropë"], ["/road-trip-fuel-guide", "Karburanti në udhëtime të gjata"], ["/methodology", "Si i mbledhim çmimet"]],
  },
};

export function getPublishedArticles(): InsightArticle[] {
  return INSIGHT_ARTICLES;
}

export function getArticle(slug: string): InsightArticle | undefined {
  return INSIGHT_ARTICLES.find((article) => article.slug === slug);
}
