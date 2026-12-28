export const SQ_TRIP = "/sq/llogaritesi-i-karburantit";
export const SQ_STATIONS = "/sq/pikat-e-karburantit";
export const SQ_KOSOVO = "/sq/cmimet-e-karburanteve-kosove";
export const SQ_BOARD = "/sq/bordi-i-transparences";
export const PLANNER = "/fuel-planner";
export const SQ_PLANNER = "/sq/buxheti-i-karburantit";
export const fuelPages = [
  { path: "/sq/cmimi-i-naftes-sot", fuel: "diesel", slot: "diesel", label: "Naftë", question: "Sa është nafta sot në Shqipëri?", subject: "i naftës", title: "Çmimi i naftës sot në Shqipëri", description: "Shih njoftimin e fundit për naftën në lekë për litër, ndryshimin nga publikimi i mëparshëm dhe koston e një furnizimi prej 50 litrash.", note: "Për një udhëtim me makinë me naftë, përdor konsumin mesatar të makinës në rrugë të ngjashme. Në një rrugë malore konsumi mund të ndryshojë nga ai në autostradë.", litres: 50 },
  { path: "/sq/cmimi-i-benzines-sot", fuel: "gasoline", slot: "gasoline95", label: "Benzinë", question: "Sa është benzina sot në Shqipëri?", subject: "i benzinës", title: "Çmimi i benzinës sot në Shqipëri", description: "Sa kushtojnë 40 litra benzinë? Shih çmimin e fundit të publikuar me datë dhe burim, dhe si të dallosh benzinën me oktan të përcaktuar.", note: "Nëse njoftimi thotë vetëm benzinë, ai nuk përcakton oktanin. Përpara se të krahasosh dy pika, kontrollo që të dyja tabelat tregojnë të njëjtin oktan.", litres: 40 },
  { path: "/sq/cmimi-i-gazit-sot", fuel: "gas", slot: "lpg", label: "Gaz", question: "Sa është gazi sot në Shqipëri?", subject: "i gazit", title: "Çmimi i gazit sot në Shqipëri", description: "Kontrollo çmimin e publikuar të gazit për litër, buxhetin për 30 litra dhe dallimin mes gazit të paspecifikuar dhe LPG-së për automjete.", note: "Kur lloji nuk specifikohet, kjo shifër nuk vërteton çmimin e LPG-së për automjete. Mos e krahaso çmimin për litër me atë të bombolave që shiten sipas peshës.", litres: 30 },
] as const;

export const growthPages = [
  ...fuelPages,
  { path: SQ_KOSOVO, title: "Çmimet e karburanteve në Kosovë", description: "Çmimet maksimale të publikuara nga ministria për naftë, benzinë dhe gaz në euro për litër. Kontrollo datën dhe orën e hyrjes në fuqi." },
  { path: SQ_BOARD, title: "Bordi i Transparencës u mbyll: çmimet tavan historike", description: "Bordi i Transparencës u mbyll më 18 dhjetor 2026. Shih vendimet e fundit, çmimet tavan historike dhe si të kontrollosh çmimin në pompë në tregun e lirë." },
  { path: SQ_TRIP, title: "Llogaritësi i karburantit për udhëtim", description: "Llogarit litrat dhe koston e rrugës në lekë e euro sipas kilometrave, konsumit dhe shteteve ku udhëton. Përfshi edhe kthimin." },
  { path: SQ_STATIONS, title: "Pikat e karburantit afër meje", description: "Gjej stacione karburanti me vendndodhjen e telefonit ose kërko sipas qytetit në Shqipëri. Shih largësitë dhe oraret e listuara." },
  { path: SQ_PLANNER, title: "Buxheti mujor dhe njoftimet për karburant", description: "Llogarit shpenzimet mujore për karburant, ruaj një kufi çmimi në këtë pajisje dhe ndaj çmimet e datuara të Shqipërisë ose Kosovës." },
  { path: PLANNER, title: "Monthly fuel budget and price alerts", description: "Estimate monthly driving costs, watch a price threshold in your browser and share dated fuel notices for Albania and Kosovo." },
];
export const languagePairs = [
  ["/trip-cost-calculator", SQ_TRIP], ["/stations", SQ_STATIONS],
  ["/fuel-prices/kosovo", SQ_KOSOVO], [PLANNER, SQ_PLANNER],
];
export const isGrowthPage = (path: string) => growthPages.some(page => page.path === path);
