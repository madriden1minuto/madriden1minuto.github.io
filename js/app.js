/* Madrid Ahora · lógica de la web.
   Módulos: núcleo · mapa (Leaflet) · listas · luz · gratis · app (PWA) · datos.
   Regla: cada función nueva se añade como módulo y se llama con safe(), para no romper lo que ya funciona. */
{
const $=id=>document.getElementById(id);
// Cada módulo se ejecuta aislado: si uno falla, el resto de la web sigue funcionando.
function safe(name,fn){try{return fn()}catch(e){console.error("[Madrid Ahora] módulo con error:",name,e);window.__errores=(window.__errores||[]).concat(name)}}
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const LCOL={verde:"#2bd37a",amarillo:"#ffb020",rojo:"#ff4d4d"};
const MODES=[["metro","🚇","Metro"],["cercanias","🚆","Cercanías"],["emt","🚌","EMT"],["interurbanos","🚍","m_inter"],["ligero","🚊","m_ligero"]];
const DARK=new Set(["3","5","8","R","C5","C10"]);
let NET=null,LIVE=null,fav=null,day="hoy",view="metro",net="metro",selLine=null;
try{fav=localStorage.getItem("mi_linea")}catch(e){}
const norm=s=>String(s).normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
const HOVER=matchMedia("(hover:hover) and (pointer:fine)").matches;
const SMALL=new Set(["de","del","la","las","los","el","y","e"]);
const nice=s=>String(s).toLowerCase().split(/(\s|-)/).map((w,i)=>(i&&SMALL.has(w))?w:/^[ivx]+$/.test(w)&&w.length>1?w.toUpperCase():w.charAt(0).toUpperCase()+w.slice(1)).join("");
const wide=()=>matchMedia("(min-width:900px)").matches;
function avisosFor(mode,id){return (LIVE?.transport?.avisos||[]).filter(a=>a.mode===mode&&(a.lines||[]).map(x=>x.toUpperCase()).includes(String(id).toUpperCase()))}
function lineOf(mode,id){return NET?.lines.find(l=>l.mode===mode&&l.id===id)}
function badge(mode,id,col,big){const k=DARK.has(id)||col.toLowerCase()==="#ffffff";return `<span class="badge ${k?"k":""} ${mode==="cercanias"?"sq":""}" style="background:${col};${id==="R"?"box-shadow:inset 0 0 0 3px #1d3c8c;":""}${big?"width:52px;height:52px;font-size:22px":""}">${esc(id)}</span>`}
function mini(mode,id){const l=lineOf(mode,id);const col=l?l.color:"#555";const k=DARK.has(id)||col.toLowerCase()==="#ffffff";return `<span class="mini ${k?"k":""} ${mode==="cercanias"?"sq":""}" style="background:${col}">${esc(id)}</span>`}

// ======================= MAPA REAL (Leaflet): ciudad + red de transporte + planes
let LM=null,LMK=null,TR={},STN=[],LINES=[],PULSE=[],LBL=[],HOME={},leafletP=null,mapReady=null;
function stationAlerts(mode,name){const n=norm(name);if(n.length<4)return[];return (LIVE?.transport?.avisos||[]).filter(a=>a.mode===mode&&norm(a.title).includes(n))}
function loadLeaflet(){if(window.L)return Promise.resolve();if(leafletP)return leafletP;
  leafletP=new Promise((ok,ko)=>{const c=document.createElement("link");c.rel="stylesheet";c.href="vendor/leaflet/leaflet.css";document.head.appendChild(c);
    const j=document.createElement("script");j.src="vendor/leaflet/leaflet.js";j.onload=ok;j.onerror=ko;document.head.appendChild(j)});return leafletP}
function ensureMap(){if(mapReady)return mapReady;mapReady=loadLeaflet().then(()=>{
  LM=L.map("lmap",{preferCanvas:true,zoomControl:false,attributionControl:true,minZoom:9,maxZoom:19}).setView([40.4168,-3.7038],12);window.__LMzoom=()=>LM.getZoom();
  L.control.zoom({position:"bottomright"}).addTo(LM);
  const osmA='© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
  // Mapa base: OpenStreetMap (gratis, sin clave). Se oscurece con CSS para el estilo de la web.
  const base=L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:osmA,crossOrigin:true}).addTo(LM);
  $("shell").classList.add("osm");
  base.on("tileload",()=>$("lload").classList.add("off"));
  base.on("tileerror",()=>{});
  setTimeout(()=>$("lload").classList.add("off"),8000);
  LMK=L.layerGroup();
  $("loc").onclick=()=>locate(true);
  ["search","ctl","chips"].forEach(c=>{const el=document.querySelector("#shell ."+c);if(el){L.DomEvent.disableClickPropagation(el);L.DomEvent.disableScrollPropagation(el)}});
  addEventListener("resize",()=>LM.invalidateSize());
  LM.on("zoomend",sizeStations);
}).catch(()=>{$("lload").textContent=t("maperr")});return mapReady}

function lineTip(mode,l,av){return `<b>${mode==="metro"?t("line"):"Cercanías"} ${esc(l.id)}</b>${esc(l.name||"")}<div class="${av.length?"w":"ok"}">${av.length?"⚠️ "+esc(av[0].title):t("noav")}</div>`}
function tipHTML(s){return `<b>${esc(s.name)}</b><div class="bs">${s.lines.map(l=>mini(s.mode,l)).join("")}<span style="color:var(--soft);font-size:12px;margin-left:4px">${s.mode==="metro"?"Metro":"Cercanías"}</span></div>`+
   (s.al.length?s.al.slice(0,2).map(a=>`<div class="w">⚠️ ${esc(a.title)}</div>`).join(""):`<div class="ok">${t("noav_st")}</div>`)}
function stPopup(s){return tipHTML(s)+`${s.dist!=null?`<div style="margin-top:6px;color:#7fb4ff;font-weight:700">${t("dist_you",{d:fmtD(s.dist)})}</div>`:""}<div class="pp-b" style="margin-top:8px"><a class="go" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lon}&travelmode=walking">${t("howto")}</a></div>`}
function drawTransport(){
  if(!LM||!NET)return;
  Object.values(TR).forEach(g=>g.remove());PULSE.forEach(p=>p.remove());TR={};STN=[];LINES=[];PULSE=[];
  ["metro","cercanias"].forEach(mode=>{
    const g=L.layerGroup(),pts=[];
    NET.lines.filter(l=>l.mode===mode).forEach(l=>{const av=avisosFor(mode,l.id);
      l.paths.forEach(p=>{const ll=p.pts.map(q=>[q[1],q[0]]);const pl=L.polyline(ll,{color:l.color,weight:mode==="metro"?5:4,opacity:.95,lineCap:"round",lineJoin:"round"});
        if(HOVER)pl.bindTooltip(lineTip(mode,l,av),{sticky:true,direction:"top",className:"ltip",opacity:1});
        pl.on("click",e=>{L.DomEvent.stopPropagation(e);selectLine(mode,l.id,true)});pl._m=mode;pl._l=l.id;LINES.push(pl);g.addLayer(pl)})});
    Object.entries(NET.stations[mode]).forEach(([id,s])=>{const al=stationAlerts(mode,s.name);
      const o={id,mode,name:nice(s.name),lines:s.lines,lat:s.lat,lon:s.lon,al,dist:null};
      const c=L.circleMarker([s.lat,s.lon],{radius:s.lines.length>1?5:3.8,color:"#0b0c10",weight:1.5,fillColor:al.length?"#ffb020":"#ffffff",fillOpacity:1});
      if(HOVER)c.bindTooltip(()=>tipHTML(o),{direction:"top",offset:[0,-5],className:"ltip",opacity:1});
      c.bindPopup(()=>stPopup(o),{maxWidth:270});o.mk=c;STN.push(o);g.addLayer(c);pts.push([s.lat,s.lon]);
      if(al.length){const pm=L.marker([s.lat,s.lon],{icon:L.divIcon({className:"",html:'<i class="pulse-ic"></i>',iconSize:[30,30],iconAnchor:[15,15]}),interactive:false,keyboard:false});pm._m=mode;PULSE.push(pm)}});
    TR[mode]=g;HOME[mode]=L.latLngBounds(pts);
  });
  HOME.todo=HOME.metro.extend?L.latLngBounds([...STN.map(s=>[s.lat,s.lon])]):null;
}
function sizeStations(){if(!LM)return;const z=LM.getZoom(),r=z<=11?1.8:z===12?2.6:z===13?3.4:z===14?4.4:5.5;STN.forEach(o=>o.mk.setRadius(o.lines.length>1?r*1.3:r))}
function applyMode(fitNow){
  if(!LM)return;const gr=view==="gratis";
  $("shell").classList.toggle("tr",!gr);
  if(gr){Object.values(TR).forEach(g=>g.remove());PULSE.forEach(p=>p.remove());clearLabels();LMK.addTo(LM)}
  else{LMK.remove();["metro","cercanias"].forEach(m=>{const on=net==="todo"||net===m;if(!TR[m])return;on?TR[m].addTo(LM):TR[m].remove();PULSE.filter(p=>p._m===m).forEach(p=>on?p.addTo(LM):p.remove())});
    if(fitNow&&!selLine&&HOME[net])LM.fitBounds(HOME[net],{padding:[16,16],animate:false})}
  setTimeout(()=>{LM.invalidateSize();sizeStations()},60);
}
function setNet(n,instant){net=n;document.querySelectorAll("#chips button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.n===n));
  if(!LM||view==="gratis")return;applyMode(false);if(HOME[n])LM.fitBounds(HOME[n],{padding:[16,16],animate:!instant})}
function clearLabels(){LBL.forEach(t=>LM.closeTooltip(t));LBL=[]}
function selectLine(mode,id,fromMap){
  selLine=id?mode+":"+id:null;document.querySelectorAll(".row").forEach(r=>r.classList.toggle("sel",r.dataset.k===selLine));
  $("zall").classList.toggle("on",!!id);if(!LM)return;clearLabels();
  if(id&&net!=="todo"&&net!==mode)setNet(mode,true);
  LINES.forEach(pl=>{const on=!id||(pl._m===mode&&pl._l===id);pl.setStyle({opacity:on?.95:.1,weight:id&&on?7:(pl._m==="metro"?5:4)});if(id&&on)pl.bringToFront()});
  STN.forEach(o=>{const on=!id||(o.mode===mode&&o.lines.includes(id));o.mk.setStyle({opacity:on?1:.1,fillOpacity:on?1:.1});
    if(id&&on){o.mk.bringToFront();const t=L.tooltip({permanent:true,direction:"right",offset:[7,0],className:"slbl",interactive:false}).setContent(esc(o.name));LM.openTooltip(t,[o.lat,o.lon]);LBL.push(t)}});
  if(id){const l=lineOf(mode,id),pts=[];l.paths.forEach(p=>p.pts.forEach(q=>pts.push([q[1],q[0]])));LM.fitBounds(L.latLngBounds(pts),{padding:[30,30]});
    if(fromMap){if(view!==mode)show(mode);openDet(mode,id);document.querySelector(`.row[data-k="${CSS.escape(selLine)}"]`)?.scrollIntoView({behavior:"smooth",block:"nearest"})}}
}
$("zall").onclick=()=>{selectLine(null);LM&&LM.closePopup();setNet(net)};
$("chips").onclick=e=>{const b=e.target.closest("button");if(b){selectLine(null);setNet(b.dataset.n)}};

// --- búsqueda de estaciones
let hits=[],hi=0;
$("q").addEventListener("input",()=>{const q=norm($("q").value.trim());const r=$("res");if(q.length<2){r.classList.remove("on");hits=[];return}
  const seen=new Set();hits=STN.filter(s=>norm(s.name).includes(q)).sort((a,b)=>(norm(a.name).startsWith(q)?0:1)-(norm(b.name).startsWith(q)?0:1)||(a.mode===(net==='todo'?'metro':net)?0:1)-(b.mode===(net==='todo'?'metro':net)?0:1)||a.name.localeCompare(b.name)).filter(s=>{const k=s.mode+norm(s.name);if(seen.has(k))return false;seen.add(k);return true}).slice(0,8);hi=0;
  r.innerHTML=hits.length?hits.map((s,i)=>`<button data-i="${i}" class="${i?"":"act"}"><span>${esc(s.name)}${s.al.length?" ⚠️":""}</span><span class="bs" style="display:flex;gap:3px">${s.lines.slice(0,4).map(l=>mini(s.mode,l)).join("")}</span></button>`).join(""):`<button disabled>Sin resultados</button>`;r.classList.add("on")});
$("q").addEventListener("keydown",e=>{if(!hits.length)return;if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();hi=(hi+(e.key==="ArrowDown"?1:-1)+hits.length)%hits.length;[...$("res").children].forEach((b,i)=>b.classList.toggle("act",i===hi))}if(e.key==="Enter"){e.preventDefault();goStation(hits[hi])}if(e.key==="Escape"){$("res").classList.remove("on")}});
$("res").onclick=e=>{const b=e.target.closest("button[data-i]");if(b)goStation(hits[+b.dataset.i])};
function goStation(s){if(!s||!LM)return;$("res").classList.remove("on");$("q").value=s.name;$("q").blur();selectLine(null);
  if(view==="gratis"||view==="luz")show(s.mode);if(net!=="todo"&&net!==s.mode)setNet(s.mode,true);
  LM.flyTo([s.lat,s.lon],16,{duration:.8});setTimeout(()=>s.mk.openPopup(),850)}
document.addEventListener("click",e=>{if(!e.target.closest(".search"))$("res").classList.remove("on")});

// ======================= LISTAS
function openDet(mode,id){document.querySelectorAll(`#list-${mode} .det`).forEach(x=>x.classList.remove("on"));const d=$("d-"+mode+"-"+id);if(d)d.classList.add("on")}
function drawList(mode){
  const el=$("list-"+mode);let ls=NET.lines.filter(l=>l.mode===mode);
  const order=x=>{const n=parseInt(String(x).replace(/\D/g,""));return isNaN(n)?99:n};
  ls.sort((a,b)=>(avisosFor(mode,b.id).length>0)-(avisosFor(mode,a.id).length>0)||order(a.id)-order(b.id)||String(a.id).localeCompare(b.id));
  el.innerHTML=ls.map(l=>{const av=avisosFor(mode,l.id),key=mode+":"+l.id;
    return `<button class="row ${selLine===key?"sel":""}" data-l="${esc(l.id)}" data-k="${esc(key)}">${badge(mode,l.id,l.color)}<span class="nm"><b>${mode==="metro"?t("line")+" "+esc(l.id):"Cercanías "+esc(l.id)}</b><span>${esc(l.name||"")}</span></span><span style="display:flex;align-items:center"><span class="st ${av.length?"w":"ok"}">${av.length?av.length+" "+(av.length>1?t("avisos"):t("aviso")):t("normal")}</span><span class="star ${fav===key?"on":""}" data-star="${esc(key)}" role="button" aria-label="Marcar como mi línea">★</span></span></button>
    <div class="det" id="d-${mode}-${esc(l.id)}">${av.length?`<ul>${av.map(a=>`<li>⚠️ ${esc(a.title)} · <a href="${esc(a.url)}" target="_blank" rel="noopener">${t("off_av")}</a></li>`).join("")}</ul>`:t("noav_now")}</div>`}).join("");
  el.onclick=e=>{const s=e.target.closest("[data-star]");if(s){e.stopPropagation();fav=fav===s.dataset.star?null:s.dataset.star;try{fav?localStorage.setItem("mi_linea",fav):localStorage.removeItem("mi_linea")}catch(err){}drawList("metro");drawList("cercanias");drawFav();return}
    const r=e.target.closest(".row");if(!r)return;const id=r.dataset.l;const d=$("d-"+mode+"-"+id);const was=d.classList.contains("on");
    document.querySelectorAll(`#list-${mode} .det`).forEach(x=>x.classList.remove("on"));
    if(!was){d.classList.add("on");selectLine(mode,id);if(!wide())$("mapwrap").scrollIntoView({behavior:"smooth",block:"start"})}else{selectLine(null);setNet(net)}};
}
function drawFav(){const el=$("fav");if(!fav||!NET){el.className="fav empty";el.innerHTML=t("favhint");el.onclick=null;return}
  const [mode,id]=fav.split(":");const l=lineOf(mode,id);if(!l){el.className="fav empty";return}
  const av=avisosFor(mode,id);el.className="fav";
  el.innerHTML=`${badge(mode,id,l.color,1)}<div><small>${t("myline")}</small><b style="color:${av.length?"var(--amber)":"var(--green)"}">${av.length?t("has_av"):t("noav")}</b><p>${av.length?esc(av[0].title):(mode==="metro"?t("line")+" ":"Cercanías ")+esc(id)}</p></div>`;
  el.onclick=()=>{show(mode);setTimeout(()=>{openDet(mode,id);selectLine(mode,id)},50)}}
function drawModes(){const lv=LIVE?.transport?.levels||{};$("modes").innerHTML=MODES.map(([k,e,n])=>`<div class="mode" title="${t(n)}: ${esc(lv[k]||"sin dato")}"><b>${e}</b><span>${t(n)}</span><i style="background:${LCOL[lv[k]]||"#3a3e49"}"></i></div>`).join("")}
function drawOther(){const av=(LIVE?.transport?.avisos||[]).filter(a=>a.mode==="emt"||a.mode==="interurbanos");
  $("other").innerHTML=`<b>${t("buses",{n:av.length})}</b>${av.slice(0,12).map(a=>`<a href="${esc(a.url)}" target="_blank" rel="noopener">${a.mode==="emt"?"EMT":t("interurb")} · ${esc(a.title)} ↗</a>`).join("")||t("noav")}`}

// ======================= LUZ
function drawLuz(){
  const L=LIVE?.luz||{},d=day==="hoy"?L.today:L.tomorrow,el=$("luz");
  if(!d){el.innerHTML=`<p>${day==="hoy"?t("l_nod_t"):t("l_nod_m")}</p>`;return}
  const v=d.prices,min=Math.min(...v),max=Math.max(...v),avg=v.reduce((a,b)=>a+b)/24,iMin=v.indexOf(min),iMax=v.indexOf(max);
  const now=new Date(),h=day==="hoy"?now.getHours():iMin;
  const f=x=>x.toFixed(3).replace(".",",");
  const lv=x=>x<=avg*.85?["#2bd37a",t("cheap"),t("tip_cheap")]:x>=avg*1.12?["#ff4d4d",t("exp"),t("tip_exp")]:["#ffb020",t("mid"),t("tip_mid")];
  const C=lv(v[h]),pct=Math.round((v[h]-min)/(max-min||1)*100);
  const W=480,H=150,x=i=>6+i*(W-12)/23,y=q=>H-12-(q-min*.9)/(max-min*.9||1)*(H-30);
  const path=v.map((q,i)=>(i?"L":"M")+x(i).toFixed(1)+" "+y(q).toFixed(1)).join(" ");
  let best=0,bs=1e9;for(let i=6;i<=21;i++){const s=v[i]+v[i+1]+v[i+2];if(s<bs){bs=s;best=i}}
  el.innerHTML=`<div class="now"><div class="ring" style="background:conic-gradient(${C[0]} ${Math.max(8,pct)}%,#262a33 0)"><div><b>${f(v[h])}</b><small>€/kWh</small></div></div>
   <div><h4 style="color:${C[0]}">${day==="hoy"?t("now")+" · ":t("tomorrow")+" · "}${C[1]}</h4><p>${day==="hoy"?`${h}:00–${h+1}:00 · `:t("cheapest_h")+" · "}${C[2]}</p></div></div>
   <svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="${t("chart")}"><defs><linearGradient id="gl" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffb020" stop-opacity=".35"/><stop offset="1" stop-color="#ffb020" stop-opacity="0"/></linearGradient></defs>
    <path d="${path} L${x(23)} ${H} L${x(0)} ${H} Z" fill="url(#gl)"/><path d="${path}" fill="none" stroke="#ffb020" stroke-width="2.5"/>
    <circle cx="${x(iMin)}" cy="${y(min)}" r="6" fill="#2bd37a" stroke="#14161c" stroke-width="3"/><circle cx="${x(iMax)}" cy="${y(max)}" r="6" fill="#ff4d4d" stroke="#14161c" stroke-width="3"/>
    ${day==="hoy"?`<line x1="${x(h)}" x2="${x(h)}" y1="0" y2="${H}" stroke="#fff" stroke-opacity=".5" stroke-dasharray="3 4"/>`:""}</svg>
   <div class="ax"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>24h</span></div>
   <div class="pair"><div><small>${t("cheapest")}</small><b>${iMin}–${iMin+1} h</b><span>${f(min)} €/kWh</span></div><div><small>${t("priciest")}</small><b>${iMax}–${iMax+1} h</b><span>${f(max)} €/kWh</span></div></div>
   <div class="next">${v.map((q,i)=>(day!=="hoy"||i>=h)?`<div style="box-shadow:inset 0 -3px 0 ${lv(q)[0]}"><b>${i}h</b><span>${f(q)}</span></div>`:"").join("")}</div>
   <div class="tipluz">${t("tip3",{a:best,b:best+3})}</div>
   <p class="note">${t("pvpc")} · ${esc(d.date)}</p>`;
}
$("d-hoy").onclick=()=>{day="hoy";$("d-hoy").setAttribute("aria-pressed","true");$("d-man").setAttribute("aria-pressed","false");drawLuz()};
$("d-man").onclick=()=>{day="man";$("d-man").setAttribute("aria-pressed","true");$("d-hoy").setAttribute("aria-pressed","false");drawLuz()};



// ======================= LUZ · vista amplia para ordenador y tableta
let dayBig="hoy";
function drawLuzBig(){
  const el=$("luzbig");if(!el)return;const L2=LIVE?.luz||{},T=L2.today,M=L2.tomorrow,d=dayBig==="hoy"?T:M;
  const f=x=>x.toFixed(3).replace(".",","),f2=x=>x.toFixed(2).replace(".",",");
  const seg=`<div class="lb-seg"><button data-d="hoy" aria-pressed="${dayBig==="hoy"}">${t("today")}</button><button data-d="man" aria-pressed="${dayBig!=="hoy"}" ${M?"":"disabled title='"+t("publish")+"'"}>${t("tomorrow")}${M?"":" (20:15)"}</button></div>`;
  if(!d){el.innerHTML=`<div class="lb-h"><h2>${t("lb_title")}</h2>${seg}</div><div class="lb-card">${t("lb_nod")}</div>`;return}
  const v=d.prices,min=Math.min(...v),max=Math.max(...v),avg=v.reduce((a,b)=>a+b)/24,iMin=v.indexOf(min),iMax=v.indexOf(max);
  const N=mNow(),h=dayBig==="hoy"?Math.floor(N.min/60):iMin;
  const lv=x=>x<=avg*.85?"#2bd37a":x>=avg*1.12?"#ff4d4d":"#ffb020";
  const lab=x=>x<=avg*.85?t("cheap"):x>=avg*1.12?t("exp"):t("mid");
  let best=0,bs=1e9;for(let i=(dayBig==="hoy"?Math.max(6,h):6);i<=21;i++){const s3=v[i]+v[i+1]+v[i+2];if(s3<bs){bs=s3;best=i}}
  const pct=Math.round((v[h]-min)/(max-min||1)*100);
  // gráfico de barras
  const W=1000,H=240,bw=W/24;const y=q=>H-24-(q-min*.85)/(max-min*.85||1)*(H-50);
  let bars="";v.forEach((q,i)=>{const past=dayBig==="hoy"&&i<h;bars+=`<rect x="${i*bw+3}" y="${y(q)}" width="${bw-6}" height="${H-24-y(q)}" rx="5" fill="${lv(q)}" opacity="${past?.3:i===h&&dayBig==="hoy"?1:.8}"/>`+(i%3===0?`<text x="${i*bw+bw/2}" y="${H-6}" text-anchor="middle" font-size="13" fill="#8b8f9c">${i}h</text>`:"")});
  const ya=y(avg);bars+=`<line x1="0" x2="${W}" y1="${ya}" y2="${ya}" stroke="#fff" stroke-opacity=".35" stroke-dasharray="4 6"/><text x="${W-4}" y="${ya-6}" text-anchor="end" font-size="13" fill="#cfd2da">${t("avg")} ${f(avg)}</text>`;
  if(dayBig==="hoy"&&M){const m2=M.prices;bars+=`<path d="${m2.map((q,i)=>(i?"L":"M")+(i*bw+bw/2)+" "+y(q)).join(" ")}" fill="none" stroke="#7fb4ff" stroke-width="2.5" stroke-dasharray="2 5"/>`}
  if(dayBig==="hoy")bars+=`<text x="${h*bw+bw/2}" y="${y(v[h])-8}" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">${t("now_lc")}</text>`;
  const cmp=(dayBig==="hoy"&&M)?(()=>{const a2=M.prices.reduce((a,b)=>a+b)/24,p=Math.round((a2/avg-1)*100);return `<div class="lb-card"><small>${t("tom_vs")}</small><b style="color:${p>0?"#ff4d4d":"#2bd37a"}">${p>0?"+":""}${p}%</b><span>${t("avg_tom",{x:f(a2)})}</span></div>`})():`<div class="lb-card"><small>${t("avg_day")}</small><b>${f(avg)}</b><span>${t("notax")}</span></div>`;
  el.innerHTML=`<div class="lb-h"><div><h2>${t("lb_title")} ${dayBig==="hoy"?t("lb_today"):t("lb_tom")}</h2><span>${t("pvpc")} · ${esc(d.date)}</span></div>${seg}</div>
   <div class="lb-top">
     <div class="lb-card lb-now"><div class="ring" style="background:conic-gradient(${lv(v[h])} ${Math.max(8,pct)}%,#262a33 0)"><div><b>${f(v[h])}</b><small>€/kWh</small></div></div><div><small>${dayBig==="hoy"?`${t("now")} · ${h}:00–${h+1}:00`:t("cheapest_h")}</small><h3 style="color:${lv(v[h])}">${lab(v[h])}</h3><span>${v[h]<=avg*.85?t("tip_cheap"):v[h]>=avg*1.12?t("tip_exp"):t("tip_mid")}</span></div></div>
     <div class="lb-card"><small>${t("cheapest")}</small><b>${iMin}–${iMin+1} h</b><span>${f(min)} €/kWh</span></div>
     <div class="lb-card"><small>${t("priciest")}</small><b>${iMax}–${iMax+1} h</b><span>${f(max)} €/kWh</span></div>
     ${cmp}
   </div>
   <div class="lb-chart"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${t("chart")}">${bars}</svg></div>
   <div class="lb-grid">${v.map((q,i)=>`<div class="lb-t ${dayBig==="hoy"&&i<h?"past":""} ${dayBig==="hoy"&&i===h?"now":""}" style="box-shadow:inset 0 -4px 0 ${lv(q)}"><b>${i}h</b><span>${f(q)}</span></div>`).join("")}</div>
   <div class="lb-tips">
     <div class="lb-card"><small>${t("best3")}${dayBig==="hoy"?t("left_today"):""}</small><b>${best}:00 – ${best+3}:00</b><p>${t("best3_p",{x:f(bs/3)})}</p></div>
     <div class="lb-card"><small>${t("wash")}</small><b>${dayBig==="hoy"?t("wash_now",{a:f2(v[h]),h:best,b:f2(v[best])}):`${f2(min)} € – ${f2(max)} €`}</b><p>${t("wash_p")}</p></div>
   </div>`;
  el.querySelectorAll(".lb-seg button").forEach(b=>b.onclick=()=>{if(b.disabled)return;dayBig=b.dataset.d;drawLuzBig()});
}
setInterval(()=>{if(view==="luz"&&wide())safe("luz amplia",drawLuzBig)},60000);

// ======================= GRATIS (mapa real + actividades oficiales)
const MUSEOS=[
 {t:"Museo del Prado",p:"Paseo del Prado s/n",lat:40.41378,lon:-3.69212,u:"https://www.museodelprado.es/visita-museo",
  w:{MO:[["18:00","20:00"]],TU:[["18:00","20:00"]],WE:[["18:00","20:00"]],TH:[["18:00","20:00"]],FR:[["18:00","20:00"]],SA:[["18:00","20:00"]],SU:[["17:00","19:00"]],FEST:[["17:00","19:00"]]},nota:"mu_prado"},
 {t:"Museo Reina Sofía",p:"Calle Santa Isabel 52",lat:40.40807,lon:-3.69445,u:"https://www.museoreinasofia.es/visita/horarios",
  w:{MO:[["19:00","21:00"]],WE:[["19:00","21:00"]],TH:[["19:00","21:00"]],FR:[["19:00","21:00"]],SA:[["19:00","21:00"]],SU:[["12:30","14:30"]]},nota:"mu_reina"},
 {t:"Museo Thyssen-Bornemisza",p:"Paseo del Prado 8",lat:40.41599,lon:-3.69490,u:"https://www.museothyssen.org/visita",
  w:{MO:[["12:00","16:00"]]},nota:"mu_thyssen"},
 {t:"Museo Arqueológico Nacional",p:"Calle Serrano 13",lat:40.42390,lon:-3.68930,u:"https://www.man.es",
  w:{SA:[["14:00","20:00"]],SU:[["09:30","15:00"]]},nota:"mu_man"},
 {t:"Palacio Real",p:"Calle de Bailén s/n",lat:40.41795,lon:-3.71432,u:"https://www.patrimonionacional.es/visita/palacio-real-de-madrid",
  w:{MO:[["16:00","18:00"]],TU:[["16:00","18:00"]],WE:[["16:00","18:00"]],TH:[["16:00","18:00"]]},summer:{MO:[["17:00","19:00"]],TU:[["17:00","19:00"]],WE:[["17:00","19:00"]],TH:[["17:00","19:00"]]},nota:"mu_palacio"}
];
const FEST=new Set(["01-01","01-06","05-01","05-02","05-15","08-15","10-12","11-01","11-09","12-06","12-08","12-25"]);
const ESPECIAL=new Set(["12-24","12-25","12-31","01-01","01-06","05-01"]);
const DOW=["SU","MO","TU","WE","TH","FR","SA"];
function mNow(){const f=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Madrid",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23",weekday:"short"}).formatToParts(new Date());const o={};f.forEach(x=>o[x.type]=x.value);
  return{date:`${o.year}-${o.month}-${o.day}`,min:(+o.hour)*60+(+o.minute),dow:{Sun:"SU",Mon:"MO",Tue:"TU",Wed:"WE",Thu:"TH",Fri:"FR",Sat:"SA"}[o.weekday]}}
const addDays=(d,n)=>{const x=new Date(d+"T12:00:00Z");x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const dowOf=d=>DOW[new Date(d+"T12:00:00Z").getUTCDay()];
const hm=t=>{const [a,b]=t.split(":");return (+a)*60+(+b)};
const fmtMin=m=>m<60?`${m} min`:`${Math.floor(m/60)} h${m%60?" "+(m%60)+" min":""}`;
function museoWins(m,date){const md=date.slice(5);if(ESPECIAL.has(md))return null;const mo=+date.slice(5,7),summer=mo>=4&&mo<=9;
  const w=(summer&&m.summer)?m.summer:m.w;const key=FEST.has(md)&&w.FEST?"FEST":dowOf(date);return w[key]||[]}
function evDay(e,date){if(date<e.a||date>e.b||e.x.includes(date))return false;if(e.d.length)return e.d.includes(dowOf(date));return e.a===e.b?date===e.a:true}
let gfUser=false,holdView=false,askedLoc=false,RADIO=7000,GR=null,gf="ahora",kids=false,season=false,ME=null,gshow=60,pendingId=null;
const SEASONS=[
 {lab:"🎄 Navidad",from:"11-20",to:"01-07",re:/navid|belén|belen|nacimiento|cabalgata|reyes magos|nochevieja|campanadas|villancic|zambomb|portal de bel/i},
 {lab:"🎭 Carnaval",from:"02-01",to:"03-10",re:/carnaval|sardina/i},
 {lab:"🌸 San Isidro",from:"05-08",to:"05-17",re:/san isidro|chotis|pradera|chulap/i},
 {lab:"🏳️‍🌈 Orgullo",from:"06-25",to:"07-08",re:/orgullo|pride|lgtb/i},
 {lab:"☀️ Veranos de la Villa",from:"07-01",to:"08-31",re:/veranos de la villa/i}];
function activeSeason(){const md=mNow().date.slice(5);return SEASONS.find(S=>S.from<=S.to?(md>=S.from&&md<=S.to):(md>=S.from||md<=S.to))}
const isSeason=(e,S)=>S&&S.re.test(e.t+" "+(e.s||"")+" "+e.p);
async function initGratis(){
  await ensureMap();if(!LM){$("gcount").textContent="No se pudo cargar el mapa.";return}
  applyMode();
  if(!GR){try{GR=await window.getData("gratis")}catch(e){GR={items:[]}}}
  safe("gratis",drawGratis);
  // sin ubicación (o fuera de Madrid): encuadra Madrid; con ubicación: tu radio de 7 km
  if(!holdView&&!pendingId&&(!ME||FAR))LM.setView([40.4168,-3.7038],12,{animate:false});
  if(!ME&&!askedLoc){askedLoc=true;locate(false)}else if(LM._rad&&!FAR)LM.fitBounds(LM._rad.getBounds(),{padding:[10,10]});
}
let FAR=false;
function locate(user){if(!navigator.geolocation){if(user)alert("Tu navegador no permite ubicación.");return}
  $("loc").innerHTML="📍 <span class=lt>"+t("locating")+"</span>";
  navigator.geolocation.getCurrentPosition(p=>{ME=[p.coords.latitude,p.coords.longitude];window.__me=ME;try{dispatchEvent(new Event("melocated"))}catch(e){}
    FAR=dist(ME,[40.4168,-3.7038])>35000;$("loc").innerHTML="📍 <span class=lt>"+(FAR?t("outmad"):t("here"))+"</span>";
    if(LM._me)LM._me.remove();if(LM._rad)LM._rad.remove();
    LM._me=L.marker(ME,{icon:L.divIcon({className:"",html:'<div class="me"></div>',iconSize:[18,18],iconAnchor:[9,9]}),zIndexOffset:1000,keyboard:false}).addTo(LM);
    LM._rad=L.circle(ME,{radius:RADIO,color:"#3b82f6",weight:1,opacity:.5,fillOpacity:.04,interactive:false});
    STN.forEach(s=>s.dist=dist(ME,[s.lat,s.lon]));
    if(view==="gratis"){if(!FAR){LM._rad.addTo(LM);if(!holdView)LM.fitBounds(LM._rad.getBounds(),{padding:[10,10]})}const op=holdView;drawGratis();if(op){const o=GLIST.find(x=>x.mk&&x.mk.isPopupOpen&&x.mk.isPopupOpen());if(!o)holdView=false}}
    else if(!FAR){const vis=STN.filter(s=>net==="todo"||s.mode===net).sort((a,b)=>a.dist-b.dist)[0];
      if(vis){LM.fitBounds(L.latLngBounds([ME,[vis.lat,vis.lon]]).pad(.6));setTimeout(()=>vis.mk.openPopup(),400)}}
  },()=>{$("loc").innerHTML="📍 <span class=lt>"+t("where")+"</span>";if(user){$("loc").innerHTML="📍 <span class=lt>"+t("noperm")+"</span>";setTimeout(()=>$("loc").innerHTML="📍 <span class=lt>"+t("where")+"</span>",2500)}},{enableHighAccuracy:true,timeout:12000,maximumAge:120000})}
function dist(a,b){const R=6371e3,r=Math.PI/180,dl=(b[0]-a[0])*r,dn=(b[1]-a[1])*r,x=Math.sin(dl/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(x))}
const fmtD=m=>m<1000?Math.round(m/10)*10+" m":(m/1000).toFixed(1).replace(".",",")+" km";
function gratisItems(){
  const N=mNow(),today=N.date,out=[];
  let days=[today];
  if(gf==="manana")days=[addDays(today,1)];
  if(gf==="finde"){const dw=N.dow;if(dw==="SA")days=[today,addDays(today,1)];else if(dw==="SU")days=[today];else{const k={MO:5,TU:4,WE:3,TH:2,FR:1}[dw];days=[addDays(today,k),addDays(today,k+1)]}}
  // museos
  const S=season?activeSeason():null;
  if(!kids&&!S)MUSEOS.forEach(m=>days.forEach(d=>{const ws=museoWins(m,d);
    if(ws===null){if(d===today&&gf!=="ahora")out.push({mu:1,m,lab:t("special"),cls:"tw",ord:5000,day:d});return}
    ws.forEach(([a,b])=>{const A=hm(a),B=hm(b);
      if(d===today){if(N.min>=A&&N.min<B)out.push({mu:1,m,lab:t("free_now",{m:fmtMin(B-N.min)}),cls:"tg",ord:-1,day:d,now:1});
        else if(N.min<A&&gf!=="ahora")out.push({mu:1,m,lab:t("free_today",{a,b}),cls:"ts",ord:A,day:d});
        else if(N.min<A&&A-N.min<=120)out.push({mu:1,m,lab:t("free_in",{m:fmtMin(A-N.min),a}),cls:"ts",ord:A,day:d})}
      else if(gf==="manana")out.push({mu:1,m,lab:`${a}–${b}`,cls:"ts",ord:A,day:d});
      else if(gf==="finde")out.push({mu:1,m,lab:`${d===days[0]&&days.length>1?t("sat"):t("sun")} ${a}–${b}`,cls:"ts",ord:A+(d!==days[0]?2000:0),day:d})})}));
  // actividades
  (GR?.items||[]).forEach(e=>{if(/^\s*(anulad|suspendid|aplazad|cancelad)/i.test(e.t))return;if(kids&&!e.n)return;if(S&&!isSeason(e,S))return;
    days.forEach((d,di)=>{if(!evDay(e,d))return;const T=e.h&&/^\d{1,2}:\d{2}$/.test(e.h)&&e.h!=="00:00"&&e.h!=="0:00"?hm(e.h):null;
      if(gf==="ahora"){if(d!==today||T===null)return;const dt=T-N.min;if(dt<-60||dt>120)return;
        out.push({e,lab:dt<=0?t("started",{h:e.h}):t("starts_in",{m:fmtMin(dt)}),cls:dt<=0?"tg":"ts",ord:dt,day:d,now:dt<=0})}
      else{if(d===today&&T!==null&&T<N.min-90)return;
        const pre=gf==="finde"?(d===days[0]&&days.length>1?t("sat")+" ":t("sun")+" "):"";
        out.push({e,lab:pre+(T!==null?e.h:t("allday")),cls:T!==null?"ts":"",ord:(T??1300)+di*2000,day:d})}})});
  // quitar duplicados de actividades largas en finde (mostrar una vez)
  const seen=new Set(),res=[];out.forEach(o=>{const k=(o.mu?o.m.t:o.e.id)+(o.e&&!o.e.h?"":o.day);if(seen.has(k))return;seen.add(k);res.push(o)});
  res.forEach(o=>{o.id=o.mu?"m"+MUSEOS.indexOf(o.m):o.e.id;const la=o.mu?o.m.lat:o.e.lat,lo=o.mu?o.m.lon:o.e.lon;o.ll=[la,lo];o.dist=ME&&!FAR?dist(ME,o.ll):null});
  if(ME&&!FAR){const near=res.filter(o=>o.dist<=RADIO);res.length=0;res.push(...near)}
  res.sort((a,b)=>ME?((a.mu&&a.now?-1e9:0)+a.dist)-((b.mu&&b.now?-1e9:0)+b.dist)||a.ord-b.ord:a.ord-b.ord||(b.mu||0)-(a.mu||0));
  return res;
}
function popup(o){const ttl=o.mu?o.m.t:o.e.t,pl=o.mu?o.m.p:(o.e.p+(o.e.dir?" · "+o.e.dir:"")),u=o.mu?o.m.u:o.e.u,kind=o.mu?t("museum"):o.e.k;
  const txt=encodeURIComponent(`${t("share_txt")}\n${ttl} — ${o.lab}\n📍 ${o.mu?o.m.p:o.e.p}\n👉 https://madriden1minuto.github.io/#gratis/${o.id}`);
  const col=o.cls==="tg"?"rgba(43,211,122,.15);color:#2bd37a":o.cls==="tw"?"rgba(255,176,32,.15);color:#ffb020":"rgba(127,180,255,.14);color:#7fb4ff";
  return `<b>${esc(ttl)}</b><span style="color:var(--soft);font-size:12.5px">${esc(kind)} · ${esc(pl)}</span><br><span class="pp-st" style="background:${col}">🆓 ${esc(o.lab)}${o.dist!=null?" · "+fmtD(o.dist):""}</span>${o.mu?`<div style="font-size:12.5px;color:#cfd2da;margin-bottom:8px">${esc(t(o.m.nota))}</div>`:(o.e.s?`<div style="font-size:12.5px;color:#cfd2da;margin-bottom:8px">${esc(o.e.s)}${o.e.s.length>=180?"…":""}</div>`:"")}
   <div class="pp-b"><a class="go" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${o.ll[0]},${o.ll[1]}">${t("howto")}</a><a target="_blank" rel="noopener" href="${esc(u)}">${t("info")}</a><a target="_blank" rel="noopener" href="https://wa.me/?text=${txt}">${t("sharebtn")}</a></div>`}
function gTip(o){const ttl=o.mu?o.m.t:o.e.t,pl=o.mu?o.m.p:o.e.p,kind=o.mu?t("museum"):o.e.k,d=o.mu?t(o.m.nota):(o.e.s||"");
  return `<b>${esc(ttl)}</b><span style="color:var(--soft)">${esc(kind)} · ${esc(pl)}</span><div class="${o.cls==="tg"?"ok":o.cls==="tw"?"w":"bl"}">🆓 ${esc(o.lab)}${o.dist!=null?" · "+fmtD(o.dist):""}</div>${d?`<div class="ds">${esc(d.length>110?d.slice(0,110)+"…":d)}</div>`:""}`}
let GLIST=[];
function drawGratis(){
  if(!LM)return;
  const S=activeSeason(),sb=$("seasonbtn");const sc=S?(GR?.items||[]).filter(e=>isSeason(e,S)).length:0;
  if(S&&sc>=5){sb.hidden=false;sb.textContent=S.lab}else{sb.hidden=true;season=false;sb.setAttribute("aria-pressed","false")}
  let autoNote="";
  GLIST=gratisItems();
  if(GLIST.length<3&&gf==="ahora"&&!gfUser&&!season){const nowL=GLIST,late=mNow().min>=20*60;let more=[];for(const f of (late?["manana","hoy"]:["hoy","manana"])){gf=f;more=gratisItems().filter(x=>!nowL.some(y=>y.id===x.id));if(more.length)break}
    GLIST=nowL.concat(more);
    if(more.length){autoNote=t("auto_note",{lab:gf==="hoy"?t("lab_today"):t("lab_tom")});document.querySelectorAll("#gf button:not([data-f=kids]):not([data-f=season])").forEach(x=>x.setAttribute("aria-pressed",x.dataset.f===gf))}else gf="ahora"}
  LMK.clearLayers();if(LM._ruta){LM._ruta.remove();LM._ruta=null}
  $("ruta").hidden=!(season&&ME&&!FAR&&GLIST.length>=2);
  GLIST.forEach((o,i)=>{const c=o.mu?"#ffcf33":o.now||o.cls==="tg"?"#2bd37a":"#7fb4ff";
    const mk=L.circleMarker(o.ll,{radius:o.mu?9:6.5,color:"#0b0c10",weight:2,fillColor:c,fillOpacity:.95}).bindPopup(popup(o),{maxWidth:wide()?300:260,autoPanPadding:[20,70]});if(HOVER)mk.bindTooltip(gTip(o),{direction:"top",offset:[0,-6],className:"ltip",opacity:1});mk.addTo(LMK);o.mk=mk});
  const n=GLIST.length,lab={ahora:t("lab_now"),hoy:t("lab_today"),manana:t("lab_tom"),finde:t("lab_wk")}[gf];
  $("gcount").textContent=(autoNote?autoNote+" · ":"")+(n?t("count",{n,lab})+(kids?t("for_kids"):"")+(ME&&!FAR?t("within"):""):t("none",{lab}));
  const L2=GLIST.slice(0,gshow);
  $("glist").innerHTML=L2.map((o,i)=>{const ttl=o.mu?o.m.t:o.e.t,pl=o.mu?o.m.p:o.e.p,em=o.mu?"🏛️":(o.e.k.split(" ")[0]);
    return `<button class="gi" data-i="${i}"><span class="em">${em}</span><span><b>${esc(ttl)}</b><span class="pl">${esc(pl)}</span></span><span class="tm ${o.cls}">${esc(o.lab)}${o.dist!=null?`<small>${fmtD(o.dist)}</small>`:""}</span></button>`}).join("")+(n>gshow?`<button class="more" id="gmore">${t("more",{n:n-gshow})}</button>`:"");
  if(pendingId){const id=pendingId;pendingId=null;openPlan(id)}
  $("glist").onclick=e=>{if(e.target.id==="gmore"){gshow+=60;drawGratis();return}const b=e.target.closest(".gi");if(!b)return;const o=GLIST[+b.dataset.i];
    if(!wide())$("mapwrap").scrollIntoView({behavior:"smooth",block:"start"});LM.setView(o.ll,Math.max(LM.getZoom(),16));setTimeout(()=>o.mk.openPopup(),250)};
}
$("gf").onclick=e=>{const b=e.target.closest("button[data-f]");if(!b)return;const f=b.dataset.f;
  if(f==="season"){season=!season;b.setAttribute("aria-pressed",season)}
  else if(f==="kids"){kids=!kids;b.setAttribute("aria-pressed",kids)}else{gf=f;gfUser=true;gshow=60;document.querySelectorAll("#gf button:not([data-f=kids])").forEach(x=>x.setAttribute("aria-pressed",x.dataset.f===f))}
  drawGratis()};
setInterval(()=>{if(view==="gratis")drawGratis()},60000);
function openPlan(id){holdView=true;
  let o=GLIST.find(x=>x.id===id);
  if(!o){for(const f of ["hoy","manana","finde"]){const keep=gf;gf=f;const L2=gratisItems();gf=keep;o=L2.find(x=>x.id===id);if(o){gf=f;document.querySelectorAll("#gf button:not([data-f=kids]):not([data-f=season])").forEach(x=>x.setAttribute("aria-pressed",x.dataset.f===f));drawGratis();o=GLIST.find(x=>x.id===id)||o;break}}}
  if(!o){const e=(GR?.items||[]).find(x=>x.id===id);if(!e)return;o={e,id,lab:t("checkdates"),cls:"ts",ll:[e.lat,e.lon],dist:ME?dist(ME,[e.lat,e.lon]):null}}
  if(!o.mk){o.mk=L.circleMarker(o.ll,{radius:8,color:"#0b0c10",weight:2,fillColor:"#7fb4ff",fillOpacity:.95}).bindPopup(popup(o),{maxWidth:280}).addTo(LMK)}
  if(!wide())$("mapwrap").scrollIntoView({behavior:"smooth",block:"start"});
  LM.setView(o.ll,16);setTimeout(()=>o.mk.openPopup(),300)}
$("ruta").onclick=()=>{if(!ME)return;let left=GLIST.slice(0,5).map(o=>o),cur=ME,order=[];
  while(left.length){left.sort((a,b)=>dist(cur,a.ll)-dist(cur,b.ll));const n=left.shift();order.push(n);cur=n.ll}
  if(LM._ruta)LM._ruta.remove();LM._ruta=L.polyline([ME,...order.map(o=>o.ll)],{color:"#ffcf33",weight:4,dashArray:"6 8",opacity:.9}).addTo(LM);
  LM.fitBounds(LM._ruta.getBounds(),{padding:[30,30]});
  const last=order[order.length-1].ll,wp=order.slice(0,-1).map(o=>o.ll.join(",")).join("|");
  window.open(`https://www.google.com/maps/dir/?api=1&origin=${ME.join(",")}&destination=${last.join(",")}${wp?"&waypoints="+encodeURIComponent(wp):""}&travelmode=walking`,"_blank","noopener")};

// ======================= NAVEGACIÓN
function show(v){view=v;document.querySelectorAll("[data-v]").forEach(x=>x.setAttribute("aria-selected",x.dataset.v===v));document.querySelectorAll(".view").forEach(s=>s.classList.toggle("on",s.id==="v-"+v));
  document.body.classList.toggle("v-luz",v==="luz");document.body.classList.toggle("v-gratis",v==="gratis");
  if(LM)try{LM.invalidateSize(false)}catch(e){} // el mapa vuelve a ser visible: recalcula su tamaño antes de encuadrar
  const tr=v==="metro"||v==="cercanias";
  if(v==="gratis")initGratis();
  else ensureMap().then(()=>{if(!LM)return;if(tr&&net!=="todo"&&net!==v){selectLine(null);setNet(v,!wide())}else applyMode(!selLine)});
  try{history.replaceState(null,"","#"+v)}catch(e){}}
document.querySelectorAll("nav.bot,.tabs").forEach(n=>n.onclick=e=>{const b=e.target.closest("button[data-v]");if(b){show(b.dataset.v);if(!wide())window.scrollTo({top:0,behavior:"smooth"})}});
$("share").href="https://wa.me/?text="+encodeURIComponent("Metro, Cercanías y luz en Madrid, en tiempo real 👉 https://madriden1minuto.github.io/");

// ======================= IDIOMA
function setLang(L){if(!I18N[L])return;window.LANG=L;document.documentElement.lang=L;try{localStorage.setItem("lang",L)}catch(e){}
  $("langcode").textContent=L.toUpperCase();applyI18n();$("langmenu").hidden=true;
  if(NET&&LIVE){safe("estado",drawModes);safe("lista metro",()=>drawList("metro"));safe("lista cercanías",()=>drawList("cercanias"));safe("autobuses",drawOther);safe("mi línea",drawFav);safe("luz",drawLuz);safe("luz amplia",drawLuzBig);if(LM){safe("mapa transporte",()=>{const k=selLine;drawTransport();applyMode(false);if(k){const [m,i]=k.split(":");const c=LM.getCenter(),z=LM.getZoom();selectLine(m,i);LM.setView(c,z,{animate:false})}})}}
  if(view==="gratis"&&GR)safe("gratis",drawGratis);
  document.dispatchEvent(new CustomEvent("langchange"))}
window.setLang=setLang;window.__show=v=>show(v);
$("langmenu").innerHTML=Object.entries(LANGS).map(([k,v])=>`<button data-l="${k}">${v}</button>`).join("");
$("langbtn").onclick=e=>{e.stopPropagation();const m=$("langmenu");m.hidden=!m.hidden;m.querySelectorAll("button").forEach(b=>b.setAttribute("aria-current",b.dataset.l===LANG))};
$("langmenu").onclick=e=>{const b=e.target.closest("button[data-l]");if(b)setLang(b.dataset.l)};
document.addEventListener("click",e=>{if(!e.target.closest("#langmenu,#langbtn"))$("langmenu").hidden=true});
$("langcode").textContent=LANG.toUpperCase();applyI18n();

// ======================= APP (pantalla de inicio)
if("serviceWorker" in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
const standalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;let deferredI=null;
addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredI=e;if(!standalone)$("inst").hidden=false});
if(/iphone|ipad|ipod/i.test(navigator.userAgent)&&!standalone){$("inst").hidden=false;$("insttxt").textContent=t("ios_inst");$("instbtn").textContent=t("how");$("insttxt").dataset.i="ios_inst";$("instbtn").dataset.i="how"}
$("instbtn").onclick=async()=>{if(deferredI){deferredI.prompt();await deferredI.userChoice;deferredI=null;$("inst").hidden=true}else alert(t("ios_alert"))};

// ======================= DATOS
let first=true;
async function load(){
  try{const [n,l]=await Promise.all([fetch("data/network.json",{cache:"no-cache"}).then(r=>r.json()),window.getData("live")]);NET=n;LIVE=l}catch(e){$("upd").textContent=t("offline");return}
  const u=new Date(LIVE.updated),mins=Math.round((Date.now()-u)/60000);
  $("upd").textContent=u.toLocaleTimeString("es-ES",{hour:"2-digit",minute:"2-digit",timeZone:"Europe/Madrid"})+(mins>30?t("ago",{n:mins}):"");
  $("live").classList.toggle("stale",mins>30||!!LIVE.transport?.stale);
  safe("estado",drawModes);safe("lista metro",()=>drawList("metro"));safe("lista cercanías",()=>drawList("cercanias"));safe("autobuses",drawOther);safe("mi línea",drawFav);safe("luz",drawLuz);safe("luz amplia",drawLuzBig);
  await ensureMap();if(!LM)return;const keepSel=selLine;safe("mapa transporte",drawTransport);if(ME)STN.forEach(s=>s.dist=dist(ME,[s.lat,s.lon]));
  applyMode(first);if(keepSel&&!first){const [m,i]=keepSel.split(":");const c=LM.getCenter(),z=LM.getZoom();selectLine(m,i);LM.setView(c,z,{animate:false})}
  first=false;
}
const [h0,h1]=location.hash.slice(1).split("/");if(h0==="gratis"&&h1){pendingId=decodeURIComponent(h1);gf="hoy";document.querySelectorAll("#gf button:not([data-f=kids])").forEach(x=>x.setAttribute("aria-pressed",x.dataset.f==="hoy"))}
if(["metro","cercanias","luz","gratis"].includes(h0)){view=h0;if(h0==="metro"||h0==="cercanias")net=h0;show(h0)}
load();setInterval(load,5*60*1000);
}
