const en = {
  "app.name": "MovingHub",
  "home.tagline": "Find verified movers in Nairobi. Compare offers, chat, and agree directly.",
  "home.howItWorks": "Post your move, get offers from verified movers, chat and agree on a price. You pay the mover directly: MovingHub never handles payment for the move.",
  "calc.title": "What will my move cost?",
  "calc.houseSize": "What are you moving?",
  "calc.distance": "Distance (km)",
  "calc.floors": "Floors without a lift (pickup + drop-off)",
  "calc.date": "Moving date",
  "calc.addons": "Extras",
  "calc.result": "Typical price: KSh {low} – {high}",
  "calc.vehicle": "Suggested vehicle: {vehicle}",
  "calc.note": "A guide only. The final price is what you agree with your mover.",
  "lang.switch": "Kiswahili",
  "size.single_items": "A few items",
  "size.bedsitter": "Bedsitter",
  "size.studio": "Studio",
  "size.br1": "1 bedroom",
  "size.br2": "2 bedrooms",
  "size.br3": "3 bedrooms",
  "size.br4_plus": "4+ bedrooms",
  "size.office_small": "Small office",
  "size.office_large": "Large office",
  "addon.packing": "Packing",
  "addon.cleaning": "Cleaning",
  "addon.tv_mount": "TV mounting",
  "addon.dstv_reinstall": "DSTV reinstall",
  "vehicle.pickup_1t": "Pickup (1 t)",
  "vehicle.canter_3t": "Canter (3 t)",
  "vehicle.truck_5t": "Truck (5 t)",
  "vehicle.truck_7t": "Truck (7 t)",
  "vehicle.truck_10t": "Truck (10 t)",
};

export type MessageKey = keyof typeof en;

// shortcut: Swahili drafted without a native review; get it checked before launch.
const sw: Record<MessageKey, string> = {
  "app.name": "MovingHub",
  "home.tagline": "Pata wahamishaji waliothibitishwa Nairobi. Linganisha bei, ongea nao, na mkubaliane moja kwa moja.",
  "home.howItWorks": "Weka maelezo ya kuhama, pokea bei kutoka kwa wahamishaji waliothibitishwa, ongea nao na mkubaliane bei. Unamlipa mhamishaji moja kwa moja: MovingHub haishughulikii malipo ya kuhama.",
  "calc.title": "Kuhama kwangu kutagharimu kiasi gani?",
  "calc.houseSize": "Unahamisha nini?",
  "calc.distance": "Umbali (km)",
  "calc.floors": "Ghorofa bila lifti (kuchukua + kushusha)",
  "calc.date": "Tarehe ya kuhama",
  "calc.addons": "Huduma za ziada",
  "calc.result": "Bei ya kawaida: KSh {low} – {high}",
  "calc.vehicle": "Gari linalofaa: {vehicle}",
  "calc.note": "Huu ni mwongozo tu. Bei ya mwisho ni ile mtakayokubaliana na mhamishaji.",
  "lang.switch": "English",
  "size.single_items": "Vitu vichache",
  "size.bedsitter": "Bedsitter",
  "size.studio": "Studio",
  "size.br1": "Chumba 1 cha kulala",
  "size.br2": "Vyumba 2 vya kulala",
  "size.br3": "Vyumba 3 vya kulala",
  "size.br4_plus": "Vyumba 4 au zaidi",
  "size.office_small": "Ofisi ndogo",
  "size.office_large": "Ofisi kubwa",
  "addon.packing": "Kufunga mizigo",
  "addon.cleaning": "Usafi",
  "addon.tv_mount": "Kuweka TV ukutani",
  "addon.dstv_reinstall": "Kuweka DSTV upya",
  "vehicle.pickup_1t": "Pickup (tani 1)",
  "vehicle.canter_3t": "Canter (tani 3)",
  "vehicle.truck_5t": "Lori (tani 5)",
  "vehicle.truck_7t": "Lori (tani 7)",
  "vehicle.truck_10t": "Lori (tani 10)",
};

export const LOCALES = ["en", "sw"] as const;
export type Locale = (typeof LOCALES)[number];
export const messages: Record<Locale, Record<MessageKey, string>> = { en, sw };

export const t = (locale: Locale, key: MessageKey, vars: Record<string, string | number> = {}) =>
  messages[locale][key].replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));
