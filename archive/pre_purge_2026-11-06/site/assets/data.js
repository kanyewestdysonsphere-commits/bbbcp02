/* LegalConsult.md — static data the pages need without a server.
   LC_CATALOG: the fallback price list, a copy of server/catalog.json (GET /api/catalog replaces it when it answers).
   LC_DEADLINES: the main statutory dates, from server/kb/fiscal.json (draft, not yet confirmed by the consultant).
   Prices are "[—]" until the owner sets them. Edit the words in 03_docs/COPY_RO.md first. */
/* copy of server/catalog.json (the owner edits that file; re-copy it here for the static demo) */
window.LC_CATALOG={"currency_md": "MDL","currency_ro": "RON","items": [{"id": "intrebare-ai","title": "Primul răspuns la întrebarea fiscală","country": "MD+RO","for": "ambele","price_label": "Gratuit","price": 0,"free": true,"what_you_get": "Un răspuns clar, cu sursa: ce e problema, care e termenul, ce acte păstrați. Un consultant îl validează."},
  {"id": "calendar-termene","title": "Calendarul termenelor","country": "MD+RO","for": "ambele","price_label": "Gratuit","price": 0,"free": true,"what_you_get": "Termenele declarațiilor și plăților care vă privesc, într-un singur loc."},
  {"id": "consultatie","title": "Consultație cu un consultant","country": "MD+RO","for": "ambele","price_label": "[—]","price": null,"free": false,"what_you_get": "Un consultant uman analizează situația dvs. și vă spune în scris ce aveți de făcut."},
  {"id": "md-cet18","title": "Declarația CET18, depusă pentru dvs.","country": "MD","for": "persoana","price_label": "[—]","price": null,"free": false,"what_you_get": "Pregătim și depunem declarația CET18 la SFS, cu împuternicirea dvs., și vă trimitem confirmarea."},
  {"id": "ro-d212","title": "Declarația unică D212, depusă pentru dvs.","country": "RO","for": "persoana","price_label": "[—]","price": null,"free": false,"what_you_get": "Pregătim și depunem Declarația unică D212 prin SPV, cu împuternicirea dvs., și vă trimitem recipisa."},
  {"id": "declaratie-firma","title": "O declarație a firmei, depusă pentru dvs.","country": "MD+RO","for": "firma","price_label": "[—]","price": null,"free": false,"what_you_get": "Pregătim și depunem o declarație a firmei (de exemplu D300, D101, TVA12, VEN12), cu împuternicire, și vă trimitem confirmarea."},
  {"id": "md-tva-inreg","title": "Înregistrarea ca plătitor de TVA (MD)","country": "MD","for": "firma","price_label": "[—]","price": null,"free": false,"what_you_get": "Verificăm dacă trebuie, pregătim cererea și o depunem la SFS."},
  {"id": "ro-tva-inreg","title": "Înregistrarea în scopuri de TVA (RO)","country": "RO","for": "firma","price_label": "[—]","price": null,"free": false,"what_you_get": "Verificăm dacă trebuie, pregătim cererea și o depunem la ANAF."},
  {"id": "md-efactura","title": "Configurarea e-Factura (MD)","country": "MD","for": "firma","price_label": "[—]","price": null,"free": false,"what_you_get": "Configurăm accesul la SIA e-Factura și emitem cu dvs. prima factură."},
  {"id": "ro-efactura","title": "Configurarea RO e-Factura","country": "RO","for": "firma","price_label": "[—]","price": null,"free": false,"what_you_get": "Configurăm accesul în SPV și RO e-Factura și verificăm cu dvs. prima factură trimisă."},
  {"id": "raspuns-notificare","title": "Răspuns la o notificare ANAF / SFS","country": "MD+RO","for": "ambele","price_label": "[—]","price": null,"free": false,"what_you_get": "Citim notificarea, vă spunem ce înseamnă și redactăm răspunsul către autoritate."},
  {"id": "imputernicire","title": "Împuternicirea (mandatul) pentru SPV / Cabinetul SFS","country": "MD+RO","for": "ambele","price_label": "[—]","price": null,"free": false,"what_you_get": "Pregătim împuternicirea și o înregistrăm, ca să putem depune declarațiile pentru dvs."},
  {"id": "contabilitate-lunara","title": "Contabilitate lunară (abonament)","country": "MD+RO","for": "firma","price_label": "[—]","price": null,"free": false,"what_you_get": "Ținem evidența lunară, calculăm salariile și depunem declarațiile lunare ale firmei."}]};

/* every: 'month' = day d of each month · 'year' = day d of month m · 'quarter' = day d after each quarter · 'rolling' = no fixed date */
window.LC_DEADLINES=[
  {id:'md-tva',c:'MD',for:'firma',form:'TVA12',what:'Declarația de TVA',every:'month',d:25,note:'Pentru luna trecută.',q:'Ce trebuie să fac pentru declarația de TVA în Moldova?'},
  {id:'md-ipc21',c:'MD',for:'firma',form:'IPC21',what:'Salarii: impozit și contribuții',every:'month',d:25,note:'Pentru luna trecută.',q:'Ce depun lunar pentru salarii în Moldova?'},
  {id:'md-chirie',c:'MD',for:'persoana',form:'7 %',what:'Impozitul pe chirie',every:'month',d:25,note:'Pentru luna curentă.',q:'Am dat un apartament în chirie în Moldova. Ce plătesc?'},
  {id:'md-ven12',c:'MD',for:'firma',form:'VEN12',what:'Declarația anuală a firmei',every:'year',m:3,d:25,note:'Pentru anul trecut.',q:'Ce trebuie să știu despre VEN12?'},
  {id:'md-cet18',c:'MD',for:'persoana',form:'CET18',what:'Declarația de venit a persoanei',every:'year',m:4,d:30,note:'Pentru anul trecut.',q:'Trebuie să depun declarația CET18?'},
  {id:'ro-d300',c:'RO',for:'firma',form:'D300',what:'Decontul de TVA',every:'month',d:25,note:'Lunar sau trimestrial.',q:'Când depun D300 în România?'},
  {id:'ro-d112',c:'RO',for:'firma',form:'D112',what:'Salarii: impozit și contribuții',every:'month',d:25,note:'Pentru luna trecută.',q:'Ce trebuie să știu despre D112?'},
  {id:'ro-d100',c:'RO',for:'firma',form:'D100',what:'Impozitul pe profit sau micro',every:'quarter',d:25,note:'După fiecare trimestru.',q:'Când plătesc impozitul trimestrial în România?'},
  {id:'ro-d212',c:'RO',for:'persoana',form:'D212',what:'Declarația unică',every:'year',m:5,d:25,note:'Pentru anul trecut. PFA, chirii, investiții.',q:'Trebuie să depun Declarația unică D212?'},
  {id:'ro-d101',c:'RO',for:'firma',form:'D101',what:'Declarația anuală de profit',every:'year',m:6,d:25,note:'Pentru anul trecut.',q:'Ce trebuie să știu despre D101?'},
  {id:'ro-efact',c:'RO',for:'firma',form:'e-Factura',what:'Trimiterea facturii',every:'rolling',note:'În 5 zile lucrătoare de la emitere.',q:'În cât timp trimit factura în e-Factura?'}
];

/* the next date of a deadline, from `now` (local time, end of day counts as still open) */
window.LC_nextDate=function(x,now){
  now=now||new Date(); const t=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  const at=(y,m,d)=>new Date(y,m,d);
  if(x.every==='month'){let d=at(t.getFullYear(),t.getMonth(),x.d);if(d<t)d=at(t.getFullYear(),t.getMonth()+1,x.d);return d;}
  if(x.every==='year'){let d=at(t.getFullYear(),x.m-1,x.d);if(d<t)d=at(t.getFullYear()+1,x.m-1,x.d);return d;}
  if(x.every==='quarter'){for(const m of [0,3,6,9,12]){const d=at(t.getFullYear(),m,x.d);if(d>=t)return d;}}
  return null;
};
