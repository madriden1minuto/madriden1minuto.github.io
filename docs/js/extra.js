/* Madrid Ahora · NADSTROIKA "Precios y avisos" (v1)
   Módulos independientes encima de app.js: si algo falla aquí, el resto sigue igual.
   1) 🚨 Banner de avisos oficiales (AEMET) — solo aparece si hay avisos en vigor.
   2) 🚗 ¿Puedo entrar con mi coche? (ZBE Madrid) — orientativo, con enlaces oficiales.
   3) ⛽ Gasolineras más baratas cerca — solo si hay datos (data/fuel.json). */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function safe(n,f){try{return f()}catch(e){console.error("[Madrid Ahora] módulo con error:",n,e);window.__errores=(window.__errores||[]).concat(n)}}

/* ---------- textos (6 idiomas) ---------- */
const X={
es:{t_precios:"Precios",al_title:"Aviso oficial",al_more:"Ver en AEMET ↗",al_until:"hasta {h}",al_lvl:{amarillo:"Amarillo",naranja:"Naranja",rojo:"Rojo"},
 z_title:"🚗 ¿Puedo entrar con mi coche?",z_sub:"Zona de Bajas Emisiones de Madrid · elige tu etiqueta DGT",z_none:"Sin etiqueta",
 z_0:"✅ Puedes circular y aparcar en toda la ciudad, también en el Distrito Centro.",
 z_eco:"✅ Puedes circular por toda la ciudad. En el Distrito Centro puedes entrar; para aparcar en la calle mira las condiciones del SER.",
 z_c:"✅ Puedes circular por la ZBE de Madrid.<br>⚠️ <b>Distrito Centro:</b> solo para ir a un aparcamiento público o con autorización (residentes e invitados).<br>⚠️ <b>Plaza Elíptica:</b> comprueba las condiciones.",
 z_b:"✅ Puedes circular por la ZBE de Madrid.<br>⚠️ <b>Distrito Centro:</b> solo para ir a un aparcamiento público o con autorización.<br>⚠️ <b>Plaza Elíptica:</b> comprueba las condiciones.",
 z_a:"❌ En general <b>no</b> puedes circular por la ciudad (multa de 200 €).<br>ℹ️ Excepción transitoria: turismos domiciliados en Madrid que pagan aquí el impuesto de circulación desde el 1/1/2022, nunca en Distrito Centro ni Plaza Elíptica.",
 z_note:"Información orientativa. Las normas tienen excepciones (vehículos de personas con movilidad reducida, profesionales, etc.). Confirma siempre en la web oficial.",
 z_dgt:"Compruébalo con tu matrícula (Madrid 360) ↗",z_madrid:"Normas oficiales (Ayuntamiento) ↗",
 f_title:"⛽ Gasolina más barata cerca",f_sub:"Precio oficial del Ministerio · actualizado {h}",f_95:"Gasolina 95",f_dsl:"Diésel",f_loc:"📍 Usa tu ubicación",f_need:"Pulsa «Dónde estoy» para ver las más baratas cerca de ti. Mientras, las más baratas de la Comunidad:",f_save:"ahorras {e} € en un depósito de 50 l frente a la media",f_avg:"Media en Madrid: {p} €/l",f_km:"a {d}",f_go:"🧭 Cómo llegar",f_src:"Fuente: Ministerio para la Transición Ecológica (Geoportal Gasolineras). Los precios pueden cambiar durante el día."},
en:{t_precios:"Prices",al_title:"Official warning",al_more:"See AEMET ↗",al_until:"until {h}",al_lvl:{amarillo:"Yellow",naranja:"Orange",rojo:"Red"},
 z_title:"🚗 Can I drive in with my car?",z_sub:"Madrid Low Emission Zone · pick your DGT sticker",z_none:"No sticker",
 z_0:"✅ You can drive and park anywhere in the city, including the Centro district.",
 z_eco:"✅ You can drive anywhere in the city. You can enter the Centro district; for street parking check the SER rules.",
 z_c:"✅ You can drive in the Madrid LEZ.<br>⚠️ <b>Centro district:</b> only to reach a public car park or with authorisation (residents and guests).<br>⚠️ <b>Plaza Elíptica:</b> check the conditions.",
 z_b:"✅ You can drive in the Madrid LEZ.<br>⚠️ <b>Centro district:</b> only to reach a public car park or with authorisation.<br>⚠️ <b>Plaza Elíptica:</b> check the conditions.",
 z_a:"❌ In general you <b>cannot</b> drive in the city (fine €200).<br>ℹ️ Temporary exception: cars registered in Madrid paying road tax here since 1/1/2022 — never in Centro or Plaza Elíptica.",
 z_note:"Guidance only. There are exceptions (reduced mobility, professionals, etc.). Always confirm on the official website.",
 z_dgt:"Check with your plate (Madrid 360) ↗",z_madrid:"Official rules (City Council) ↗",
 f_title:"⛽ Cheapest fuel nearby",f_sub:"Official Ministry price · updated {h}",f_95:"Petrol 95",f_dsl:"Diesel",f_loc:"📍 Use my location",f_need:"Tap “Where am I” to see the cheapest near you. Meanwhile, the cheapest in the Region:",f_save:"you save €{e} on a 50 l tank vs the average",f_avg:"Madrid average: €{p}/l",f_km:"{d} away",f_go:"🧭 Directions",f_src:"Source: Ministry for the Ecological Transition (Geoportal Gasolineras). Prices may change during the day."},
ru:{t_precios:"Цены",al_title:"Официальное предупреждение",al_more:"Смотреть на AEMET ↗",al_until:"до {h}",al_lvl:{amarillo:"Жёлтый",naranja:"Оранжевый",rojo:"Красный"},
 z_title:"🚗 Можно ли въехать на моей машине?",z_sub:"Зона низких выбросов Мадрида · выберите наклейку DGT",z_none:"Без наклейки",
 z_0:"✅ Можно ездить и парковаться по всему городу, включая район Centro.",
 z_eco:"✅ Можно ездить по всему городу. В район Centro въезжать можно; для парковки на улице смотрите правила SER.",
 z_c:"✅ Можно ездить по ZBE Мадрида.<br>⚠️ <b>Район Centro:</b> только чтобы доехать до публичной парковки или с разрешением (жители и их гости).<br>⚠️ <b>Plaza Elíptica:</b> проверьте условия.",
 z_b:"✅ Можно ездить по ZBE Мадрида.<br>⚠️ <b>Район Centro:</b> только до публичной парковки или с разрешением.<br>⚠️ <b>Plaza Elíptica:</b> проверьте условия.",
 z_a:"❌ Как правило, ездить по городу <b>нельзя</b> (штраф 200 €).<br>ℹ️ Временное исключение: легковые авто с пропиской в Мадриде, платящие здесь налог с 1/1/2022, но никогда в Centro и Plaza Elíptica.",
 z_note:"Информация справочная. Есть исключения (маломобильные люди, профессионалы и т.д.). Всегда проверяйте на официальном сайте.",
 z_dgt:"Проверить по номеру машины (Madrid 360) ↗",z_madrid:"Официальные правила (Мэрия) ↗",
 f_title:"⛽ Самый дешёвый бензин рядом",f_sub:"Официальная цена Министерства · обновлено {h}",f_95:"Бензин 95",f_dsl:"Дизель",f_loc:"📍 По моему местоположению",f_need:"Нажмите «Где я», чтобы увидеть самые дешёвые рядом. А пока самые дешёвые в регионе:",f_save:"экономия {e} € на баке 50 л по сравнению со средней ценой",f_avg:"Средняя по Мадриду: {p} €/л",f_km:"в {d}",f_go:"🧭 Маршрут",f_src:"Источник: Министерство экологического перехода (Geoportal Gasolineras). Цены могут меняться в течение дня."},
uk:{t_precios:"Ціни",al_title:"Офіційне попередження",al_more:"Дивитися на AEMET ↗",al_until:"до {h}",al_lvl:{amarillo:"Жовтий",naranja:"Помаранчевий",rojo:"Червоний"},
 z_title:"🚗 Чи можна в'їхати моєю машиною?",z_sub:"Зона низьких викидів Мадрида · оберіть наліпку DGT",z_none:"Без наліпки",
 z_0:"✅ Можна їздити й паркуватися по всьому місту, включно з районом Centro.",
 z_eco:"✅ Можна їздити по всьому місту. У район Centro в'їжджати можна; для паркування на вулиці дивіться правила SER.",
 z_c:"✅ Можна їздити по ZBE Мадрида.<br>⚠️ <b>Район Centro:</b> лише щоб доїхати до публічного паркінгу або з дозволом (мешканці та їхні гості).<br>⚠️ <b>Plaza Elíptica:</b> перевірте умови.",
 z_b:"✅ Можна їздити по ZBE Мадрида.<br>⚠️ <b>Район Centro:</b> лише до публічного паркінгу або з дозволом.<br>⚠️ <b>Plaza Elíptica:</b> перевірте умови.",
 z_a:"❌ Зазвичай їздити містом <b>не можна</b> (штраф 200 €).<br>ℹ️ Тимчасовий виняток: легкові авто, зареєстровані в Мадриді, що сплачують тут податок з 1/1/2022, але ніколи в Centro та Plaza Elíptica.",
 z_note:"Довідкова інформація. Є винятки (люди з обмеженою мобільністю, професіонали тощо). Завжди перевіряйте на офіційному сайті.",
 z_dgt:"Перевірити за номером авто (Madrid 360) ↗",z_madrid:"Офіційні правила (Мерія) ↗",
 f_title:"⛽ Найдешевше пальне поруч",f_sub:"Офіційна ціна Міністерства · оновлено {h}",f_95:"Бензин 95",f_dsl:"Дизель",f_loc:"📍 За моїм місцезнаходженням",f_need:"Натисніть «Де я», щоб побачити найдешевші поруч. А поки найдешевші в регіоні:",f_save:"економія {e} € на баку 50 л порівняно із середньою ціною",f_avg:"Середня по Мадриду: {p} €/л",f_km:"за {d}",f_go:"🧭 Маршрут",f_src:"Джерело: Міністерство екологічного переходу (Geoportal Gasolineras). Ціни можуть змінюватися протягом дня."},
ro:{t_precios:"Prețuri",al_title:"Avertizare oficială",al_more:"Vezi pe AEMET ↗",al_until:"până la {h}",al_lvl:{amarillo:"Galben",naranja:"Portocaliu",rojo:"Roșu"},
 z_title:"🚗 Pot intra cu mașina?",z_sub:"Zona cu Emisii Reduse din Madrid · alege eticheta DGT",z_none:"Fără etichetă",
 z_0:"✅ Poți circula și parca în tot orașul, inclusiv în districtul Centro.",
 z_eco:"✅ Poți circula în tot orașul. Poți intra în districtul Centro; pentru parcarea pe stradă verifică regulile SER.",
 z_c:"✅ Poți circula în ZBE Madrid.<br>⚠️ <b>Districtul Centro:</b> doar spre o parcare publică sau cu autorizație (rezidenți și invitați).<br>⚠️ <b>Plaza Elíptica:</b> verifică condițiile.",
 z_b:"✅ Poți circula în ZBE Madrid.<br>⚠️ <b>Districtul Centro:</b> doar spre o parcare publică sau cu autorizație.<br>⚠️ <b>Plaza Elíptica:</b> verifică condițiile.",
 z_a:"❌ În general <b>nu</b> poți circula în oraș (amendă 200 €).<br>ℹ️ Excepție temporară: autoturisme înmatriculate în Madrid care plătesc aici impozitul din 1/1/2022, niciodată în Centro sau Plaza Elíptica.",
 z_note:"Informație orientativă. Există excepții (mobilitate redusă, profesioniști etc.). Confirmă mereu pe site-ul oficial.",
 z_dgt:"Verifică după numărul de înmatriculare (Madrid 360) ↗",z_madrid:"Reguli oficiale (Primăria) ↗",
 f_title:"⛽ Cea mai ieftină benzină în apropiere",f_sub:"Preț oficial al Ministerului · actualizat {h}",f_95:"Benzină 95",f_dsl:"Motorină",f_loc:"📍 Folosește locația mea",f_need:"Apasă „Unde sunt” ca să vezi cele mai ieftine lângă tine. Până atunci, cele mai ieftine din regiune:",f_save:"economisești {e} € la un rezervor de 50 l față de medie",f_avg:"Media în Madrid: {p} €/l",f_km:"la {d}",f_go:"🧭 Cum ajungi",f_src:"Sursa: Ministerul pentru Tranziție Ecologică (Geoportal Gasolineras). Prețurile se pot schimba în cursul zilei."},
zh:{t_precios:"价格",al_title:"官方预警",al_more:"在 AEMET 查看 ↗",al_until:"至 {h}",al_lvl:{amarillo:"黄色",naranja:"橙色",rojo:"红色"},
 z_title:"🚗 我的车能开进去吗？",z_sub:"马德里低排放区 · 选择你的 DGT 环保标签",z_none:"无标签",
 z_0:"✅ 可以在全市行驶和停车，包括 Centro 区。",
 z_eco:"✅ 可以在全市行驶。可以进入 Centro 区；路边停车请查看 SER 规定。",
 z_c:"✅ 可以在马德里低排放区行驶。<br>⚠️ <b>Centro 区：</b>仅限前往公共停车场或持有授权（居民及其访客）。<br>⚠️ <b>Plaza Elíptica：</b>请核实条件。",
 z_b:"✅ 可以在马德里低排放区行驶。<br>⚠️ <b>Centro 区：</b>仅限前往公共停车场或持有授权。<br>⚠️ <b>Plaza Elíptica：</b>请核实条件。",
 z_a:"❌ 一般<b>不能</b>在市内行驶（罚款 200 欧元）。<br>ℹ️ 临时例外：自 2022/1/1 起在马德里登记并缴纳车辆税的轿车，但始终不得进入 Centro 和 Plaza Elíptica。",
 z_note:"仅供参考。规定有例外（行动不便人士、专业人员等）。请始终以官方网站为准。",
 z_dgt:"按车牌查询 (Madrid 360) ↗",z_madrid:"官方规定（市政府）↗",
 f_title:"⛽ 附近最便宜的加油站",f_sub:"部委官方价格 · 更新于 {h}",f_95:"95 汽油",f_dsl:"柴油",f_loc:"📍 使用我的位置",f_need:"点击“我在哪”查看你附近最便宜的。在此之前，这是大区最便宜的：",f_save:"50 升油箱比平均价省 {e} 欧元",f_avg:"马德里平均：{p} 欧元/升",f_km:"距离 {d}",f_go:"🧭 导航",f_src:"来源：生态转型部（Geoportal Gasolineras）。价格可能在一天中变化。"}
};
const L=()=>X[window.LANG]?window.LANG:"es";
function tx(k,v){let s=(X[L()]||X.es)[k];if(s==null)s=X.es[k];if(typeof s==="string"&&v)for(const p in v)s=s.split("{"+p+"}").join(v[p]);return s}
const fmtH=iso=>{try{return new Date(iso).toLocaleString(L()==="zh"?"zh-CN":L(),{weekday:"short",hour:"2-digit",minute:"2-digit",timeZone:"Europe/Madrid"})}catch(e){return ""}};
const BASE=location.pathname.replace(/[^/]*$/,"");
async function getJSON(p){const r=await fetch(BASE+p+"?t="+Date.now(),{cache:"no-store"});if(!r.ok)throw new Error(p+" "+r.status);return r.json()}

/* ---------- 0) pestaña «Precios» ---------- */
function relabelTab(){document.querySelectorAll('[role=tab][data-v=luz]').forEach(b=>{const sp=b.querySelector("span"),em=b.querySelector("em");if(sp)sp.textContent="💶";if(em){em.removeAttribute("data-i");em.textContent=tx("t_precios")}})}

/* ---------- 1) avisos oficiales ---------- */
let AL=null;
function drawAlerts(){
  let el=$("alertas");
  const now=Date.now(),items=((AL&&AL.items)||[]).filter(x=>Date.parse(x.to)>now);
  if(!items.length){if(el)el.remove();return}
  if(!el){el=document.createElement("div");el.id="alertas";el.className="alertas";el.setAttribute("role","alert");const top=document.querySelector("header.top");top.after(el)}
  const a=items[0],lv=(a.level||"amarillo");
  const head=(L()!=="es"&&a.en)?a.en:a.es;
  const more=items.length>1?` <span class="almore">+${items.length-1}</span>`:"";
  el.className="alertas lv-"+lv;
  el.innerHTML=`<span class="alic">${lv==="rojo"?"🟥":lv==="naranja"?"🟧":"🟨"}</span><div><b>${esc(tx("al_title"))} · ${esc((tx("al_lvl")||{})[lv]||lv)}${more}</b><span>${esc(head)} · ${esc(tx("al_until",{h:fmtH(a.to)}))}</span></div><a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(tx("al_more"))}</a>`;
}

/* ---------- 2) ZBE ---------- */
const TAGS=[["0","0","z_0"],["eco","ECO","z_eco"],["c","C","z_c"],["b","B","z_b"],["a","","z_a"]];
let zsel=null;try{zsel=localStorage.getItem("zbe_tag")}catch(e){}
function zbeHTML(){
  const btns=TAGS.map(([k,lab])=>`<button class="ztag z-${k}" data-z="${k}" aria-pressed="${zsel===k}">${k==="a"?esc(tx("z_none")):lab}</button>`).join("");
  const res=zsel?`<div class="zres">${tx(TAGS.find(x=>x[0]===zsel)[2])}</div>`:"";
  return `<div class="xcard" id="zbe"><h4>${esc(tx("z_title"))}</h4><small>${esc(tx("z_sub"))}</small><div class="ztags">${btns}</div>${res}<p class="xnote">${esc(tx("z_note"))}</p><div class="xlinks"><a href="https://madrid.es/go/zbe" target="_blank" rel="noopener">${esc(tx("z_madrid"))}</a><a href="https://www.madrid360.es" target="_blank" rel="noopener">${esc(tx("z_dgt"))}</a></div></div>`;
}

/* ---------- 3) gasolina ---------- */
let FU=null,fkind="g95";try{fkind=localStorage.getItem("fuel_kind")||"g95"}catch(e){}
function me(){const m=window.__me;return (m&&isFinite(m[0]))?m:null}
function km(a,b){const R=6371,r=Math.PI/180,dl=(b[0]-a[0])*r,dn=(b[1]-a[1])*r,x=Math.sin(dl/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(x))}
function fuelHTML(){
  if(!FU||!FU.st||!FU.st.length)return "";
  const k=fkind==="dsl"?"d":"g",avg=FU.avg&&FU.avg[k];
  const pos=me();let list=FU.st.filter(s=>s[k]>0);
  if(pos){list.forEach(s=>s._d=km(pos,[s.lat,s.lon]));const near=list.filter(s=>s._d<=7);list=(near.length>=3?near:list.sort((a,b)=>a._d-b._d).slice(0,25))}
  list=list.slice().sort((a,b)=>a[k]-b[k]).slice(0,5);
  const rows=list.map(s=>{const save=avg?Math.max(0,(avg-s[k])*50):0;const d=s._d!=null&&pos?` · ${esc(tx("f_km",{d:s._d<1?Math.round(s._d*1000)+" m":s._d.toFixed(1).replace(".",",")+" km"}))}`:"";
    return `<div class="frow"><div class="fp">${s[k].toFixed(3).replace(".",",")}<small>€/l</small></div><div class="fi"><b>${esc(s.n)}</b><span>${esc(s.a)}, ${esc(s.m)}${d}</span>${save>=1?`<em>💰 ${esc(tx("f_save",{e:save.toFixed(2).replace(".",",")}))}</em>`:""}</div><a class="fgo" href="https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lon}" target="_blank" rel="noopener" aria-label="${esc(tx("f_go"))}">🧭</a></div>`}).join("");
  const seg=`<div class="seg fseg"><button data-fk="g95" aria-pressed="${fkind!=="dsl"}">${esc(tx("f_95"))}</button><button data-fk="dsl" aria-pressed="${fkind==="dsl"}">${esc(tx("f_dsl"))}</button></div>`;
  const need=pos?"":`<p class="xnote">${esc(tx("f_need"))}</p>`;
  return `<div class="xcard" id="fuel"><h4>${esc(tx("f_title"))}</h4><small>${esc(tx("f_sub",{h:fmtH(FU.updated)}))}${avg?" · "+esc(tx("f_avg",{p:avg.toFixed(3).replace(".",",")})):""}</small>${seg}${need}<div class="flist">${rows}</div><p class="xnote">${esc(tx("f_src"))}</p></div>`;
}

/* ---------- montaje: móvil dentro de la pestaña, ordenador/tablet en la vista amplia ---------- */
function host(){const wide=matchMedia("(min-width:900px)").matches;return wide?$("luzbig"):$("v-luz")}
function drawPrecios(){
  let box=$("precios");
  if(!box){box=document.createElement("div");box.id="precios";box.className="precios"}
  box.innerHTML=fuelHTML()+zbeHTML();
  const h=host();if(h&&box.parentNode!==h)h.appendChild(box);
}
function keepMounted(){const h=$("luzbig");if(!h)return;new MutationObserver(()=>{const b=$("precios");const t=host();if(t&&b&&b.parentNode!==t)t.appendChild(b);else if(t&&!b)safe("precios",drawPrecios)}).observe(h,{childList:true})}

document.addEventListener("click",e=>{
  const z=e.target.closest&&e.target.closest("[data-z]");if(z){zsel=z.dataset.z;try{localStorage.setItem("zbe_tag",zsel)}catch(_){}safe("zbe",drawPrecios);return}
  const f=e.target.closest&&e.target.closest("[data-fk]");if(f){fkind=f.dataset.fk;try{localStorage.setItem("fuel_kind",fkind)}catch(_){}safe("gasolina",drawPrecios)}
});
document.addEventListener("langchange",()=>{safe("pestaña precios",relabelTab);safe("avisos",drawAlerts);safe("precios",drawPrecios)});
window.addEventListener("melocated",()=>safe("precios",drawPrecios));
matchMedia("(min-width:900px)").addEventListener?.("change",()=>safe("precios",drawPrecios));

async function load(){
  try{AL=await getJSON("data/alerts.json")}catch(e){AL=null}
  try{FU=await getJSON("data/fuel.json")}catch(e){FU=null}
  safe("avisos",drawAlerts);safe("precios",drawPrecios);
}
function start(){safe("pestaña precios",relabelTab);safe("precios",drawPrecios);safe("precios-montaje",keepMounted);load();setInterval(load,5*60*1000)}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
