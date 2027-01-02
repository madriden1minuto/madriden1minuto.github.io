/* Madrid Ahora · mini tutorial (primera visita y botón «?»). Módulo independiente: si falla, la web sigue igual. */
(()=>{try{
const $=id=>document.getElementById(id);
const wide=()=>matchMedia("(min-width:900px)").matches;
const STEPS=[
  {sel:null},
  {sel:"#shell"},
  {sel:"#shell .search"},
  {sel:"#loc"},
  {sel:"#list-metro .row .star",prep:()=>window.__show&&__show("metro")},
  {sel:()=>wide()?'.tabs [data-v="gratis"]':'nav.bot [data-v="gratis"]'},
  {sel:()=>wide()?'.tabs [data-v="luz"]':'nav.bot [data-v="luz"]'},
  {sel:".stk"},
  {sel:"#langbtn"}
];
let i=0,ov,hole,card;
function build(){ov=document.createElement("div");ov.className="tour";ov.innerHTML='<div class="tour-hole"></div><div class="tour-card" role="dialog" aria-live="polite"></div>';document.body.appendChild(ov);hole=ov.firstChild;card=ov.lastChild;
  ov.addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(!b)return;const a=b.dataset.a;if(a==="next")go(i+1);else if(a==="skip")end();else if(a==="lang"){setLang(b.dataset.l);render()}});
  addEventListener("resize",place);addEventListener("scroll",place,true)}
function target(){const s=STEPS[i];if(!s.sel)return null;const q=typeof s.sel==="function"?s.sel():s.sel;const el=document.querySelector(q);return el&&el.offsetParent!==null?el:null}
function render(){const txt=t("tour")[i]||"",last=i===STEPS.length-1;
  const langs=i===0?`<div class="tour-langs">${Object.entries(LANGS).map(([k,v])=>`<button data-a="lang" data-l="${k}" aria-pressed="${k===LANG}">${v}</button>`).join("")}</div>`:"";
  card.innerHTML=`<div class="tour-txt">${txt}</div>${langs}<div class="tour-foot"><span class="tour-dots">${STEPS.map((_,j)=>`<i class="${j===i?"on":""}"></i>`).join("")}</span><span><button data-a="skip" class="tour-skip">${t("skip")}</button><button data-a="next" class="tour-next">${last?t("done"):i===0?t("next"):t("next")}</button></span></div>`;
  place()}
function place(){if(!ov)return;const el=target();
  if(!el){hole.style.cssText="left:50%;top:50%;width:0;height:0";card.classList.add("center");card.style.cssText="";return}
  card.classList.remove("center");el.scrollIntoView({block:"nearest",inline:"nearest"});const r=el.getBoundingClientRect(),p=6;
  hole.style.cssText=`left:${r.left-p}px;top:${r.top-p}px;width:${r.width+2*p}px;height:${r.height+2*p}px`;
  const cw=Math.min(340,innerWidth-24),ch=card.offsetHeight||170;let top=r.bottom+14;if(top+ch>innerHeight-10)top=r.top-ch-14;if(top<10)top=Math.max(10,innerHeight-ch-16);
  let left=Math.min(Math.max(12,r.left+r.width/2-cw/2),innerWidth-cw-12);card.style.cssText=`left:${left}px;top:${top}px;width:${cw}px`}
function go(n){if(n>=STEPS.length){end();return}i=n;const s=STEPS[i];if(s.prep)try{s.prep()}catch(e){}
  if(!s.sel||target()){render();return}setTimeout(()=>{if(!target()&&s.sel){go(i+1)}else render()},250)}
function end(){try{localStorage.setItem("tour_done","1")}catch(e){}ov&&ov.remove();ov=null}
function start(){if(ov)return;build();go(0)}
window.startTour=start;
document.addEventListener("langchange",()=>{if(ov)render()});
const hb=$("helpbtn");if(hb)hb.onclick=start;
let done=false;try{done=localStorage.getItem("tour_done")==="1"}catch(e){}
const auto=!done&&!/[?&]notour/.test(location.search)&&!location.hash.includes("/");
if(auto)setTimeout(start,1800);
}catch(e){console.error("[tour]",e)}})();
