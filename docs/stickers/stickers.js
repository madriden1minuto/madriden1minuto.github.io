/* Sticker Madrid · todo se procesa en el dispositivo (la foto nunca se sube).
   Pasos: foto → recorte de la persona (MediaPipe Selfie) → cara (MediaPipe Face) → efecto cabezón
   → estilo dibujo → borde blanco de sticker → frase madrileña → 512×512 PNG transparente. */
(()=>{
const $=id=>document.getElementById(id);
const rnd=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(x,a,b)=>x<a?a:x>b?b:x;

// ---------- frases
const CATS={
  metro:{lab:"🚇 Metro",f:["Voy en Metro, llego en 5","Me bajo en Sol","Hoy la línea me ha fallado","Con el abono hasta el infinito","Qué frío en el andén","Sin cobertura en el túnel","Cambio en Avenida de América"]},
  bar:{lab:"🍺 Cañas",f:["¿Una caña?","¿Unas cañas o qué?","Yo invito… la próxima","Vermut a la una","Bocata de calamares, ¡ya!","Me quedo a la última","¡Pon otra ronda!"]},
  mood:{lab:"😎 Mood",f:["Mola mazo","¡Qué guay!","Ni de coña","Estoy en ello","Vamos, que nos vamos","¡Al loro!","¡Qué pasada!","Modo finde: ON","Lo flipas"]},
  madrid:{lab:"🐻 Madrid",f:["De Madrid al cielo","Madrileño de pura cepa","Hoy no salgo de mi barrio","Domingo de Rastro","Me voy de terraceo","Gato de toda la vida","Aquí, en Madrid, ¿y tú?"]},
  navidad:{lab:"🎄 Navidad",season:["11-20","01-07"],f:["Me ha tocado la lotería (ojalá)","Uvas en Sol, ¿o qué?","Feliz Navidad, Madrid","Turrón y más turrón","Esperando a los Reyes","Cortando el roscón"]},
};
const DECO={metro:["🚇","🚆","⏱️"],bar:["🍺","🍻","🦑"],mood:["😎","🔥","✨","🤘"],madrid:["🐻","🌳","☀️","❤️"],navidad:["🎄","⭐","🎁","🍇"],barrio:["📍","❤️","🏙️"],custom:["✨","🔥","😂"]};
const BARRIOS=["Centro","Lavapiés","Malasaña","Chueca","La Latina","Chamberí","Salamanca","Retiro","Arganzuela","Chamartín","Tetuán","Moncloa","Latina","Carabanchel","Usera","Puente de Vallecas","Villa de Vallecas","Moratalaz","Ciudad Lineal","Hortaleza","Villaverde","Vicálvaro","San Blas","Barajas","Fuencarral","Aluche","Prosperidad","Embajadores","Argüelles","Delicias"];
const BF=["Soy de {b}","{b} power","Orgullo de {b}","Desde {b} con amor","{b} es lo más"];
function seasonOn(c){if(!c.season)return true;const d=new Date(),md=String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");const [a,b]=c.season;return a<=b?(md>=a&&md<=b):(md>=a||md<=b)}

// ---------- estilos
const STYLES={
  comic:{lab:"💥 Cómic"},pop:{lab:"🎨 Pop art"},neon:{lab:"🌃 Neón"},castizo:{lab:"📜 Castizo"},suave:{lab:"🙂 Natural"}
};
const POP=[["#ff2e63","#ffd23f"],["#08d9d6","#ff2e63"],["#ffcf33","#5b2bd3"],["#2bd37a","#ff5ad1"],["#ff7a00","#1d4ed8"]];
const NEON=["#39ff14","#ff3cac","#00e5ff","#ffd300"];
const FONTS=['"Luckiest Guy"','Bangers','Inter'];

// ---------- estado
let SRC=null,MASK=null,FACE=null,W=0,H=0,cat="metro",style=null,boost=0,variants=[],sel=-1,noPhoto=false;
const status=t=>$("status").textContent=t;

// ---------- modelos (se cargan solo aquí, dentro del móvil)
let segP=null,faceP=null;
function seg(){if(segP)return segP;segP=(async()=>{const s=new SelfieSegmentation({locateFile:f=>"../vendor/selfie/"+f});s.setOptions({modelSelection:0,selfieMode:false});let res;s.onResults(r=>res&&res(r));await s.initialize();return img=>new Promise(ok=>{res=ok;s.send({image:img})})})();return segP}
function face(){if(faceP)return faceP;faceP=(async()=>{const f=new FaceDetection({locateFile:x=>"../vendor/face/"+x});f.setOptions({model:"short",minDetectionConfidence:.5});let res;f.onResults(r=>res&&res(r));await f.initialize();return img=>new Promise(ok=>{res=ok;f.send({image:img})})})();return faceP}

// ---------- cargar foto
async function loadFile(file){
  if(!file)return;noPhoto=false;show();status("📷 Leyendo la foto…");
  const url=URL.createObjectURL(file);const img=new Image();img.src=url;await img.decode();
  const k=Math.min(1,720/Math.max(img.naturalWidth,img.naturalHeight));W=Math.round(img.naturalWidth*k);H=Math.round(img.naturalHeight*k);
  SRC=document.createElement("canvas");SRC.width=W;SRC.height=H;SRC.getContext("2d").drawImage(img,0,0,W,H);URL.revokeObjectURL(url);
  MASK=null;FACE=null;
  try{status("✂️ Recortando (en tu móvil)…");const run=await seg();const r=await run(SRC);MASK=maskFrom(r.segmentationMask)}catch(e){console.warn("recorte",e);MASK=null}
  if(!MASK||cover(MASK)<.03){MASK=ellipseMask();status(FACE?"No pude recortar del todo: uso un recorte redondo.":"No veo una persona clara: uso un recorte redondo.")}
  if(!FACE)FACE=guessFace();
  generate();
}
function maskFrom(m){const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");x.drawImage(m,0,0,W,H);const d=x.getImageData(0,0,W,H).data;
  const a=new Float32Array(W*H);let useA=false;for(let i=3;i<d.length;i+=4*97){if(d[i]<250){useA=true;break}}
  for(let i=0;i<W*H;i++)a[i]=(useA?d[i*4+3]:d[i*4])/255;return smoothMask(a)}
function smoothMask(a){const b=boxBlur1(a,W,H,2);for(let i=0;i<b.length;i++)b[i]=clamp((b[i]-.3)/.35,0,1);return b}
function cover(m){let s=0;for(let i=0;i<m.length;i+=7)s+=m[i]>.5;return s/(m.length/7)}
function ellipseMask(){const a=new Float32Array(W*H),cx=W/2,cy=H/2,rx=W*.46,ry=H*.48;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const v=((x-cx)/rx)**2+((y-cy)/ry)**2;a[y*W+x]=clamp((1-v)*12,0,1)}return a}
function guessFace(){let minY=H,minX=W,maxX=0;for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2)if(MASK[y*W+x]>.5){if(y<minY)minY=y;if(x<minX)minX=x;if(x>maxX)maxX=x}
  const w=(maxX-minX)*.42||W*.3;return{x:(minX+maxX)/2||W/2,y:(minY<H?minY:H*.2)+w*.65,w,h:w*1.2}}

// ---------- utilidades de imagen
function boxBlur1(a,w,h,r){const t=new Float32Array(a.length),o=new Float32Array(a.length);
  for(let y=0;y<h;y++){let s=0;for(let x=-r;x<=r;x++)s+=a[y*w+clamp(x,0,w-1)];for(let x=0;x<w;x++){t[y*w+x]=s/(2*r+1);s+=a[y*w+clamp(x+r+1,0,w-1)]-a[y*w+clamp(x-r,0,w-1)]}}
  for(let x=0;x<w;x++){let s=0;for(let y=-r;y<=r;y++)s+=t[clamp(y,0,h-1)*w+x];for(let y=0;y<h;y++){o[y*w+x]=s/(2*r+1);s+=t[clamp(y+r+1,0,h-1)*w+x]-t[clamp(y-r,0,h-1)*w+x]}}return o}
function blurRGB(d,w,h,r){for(let c=0;c<3;c++){const a=new Float32Array(w*h);for(let i=0;i<w*h;i++)a[i]=d[i*4+c];const b=boxBlur1(a,w,h,r);for(let i=0;i<w*h;i++)d[i*4+c]=b[i]}}
const lum=(r,g,b)=>.299*r+.587*g+.114*b;
function hex(h){const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255]}

// cabezón: lupa sobre la cara (mapeo inverso)
function warp(s){const sd=SRC.getContext("2d").getImageData(0,0,W,H).data,out=new ImageData(W,H),o=out.data,ma=new Float32Array(W*H);
  const R=Math.max(FACE.w,FACE.h)*(1.05+s*.55),cx=FACE.x,cy=FACE.y-FACE.h*.05;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){let sx=x,sy=y;const dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy);
    if(d<R&&d>0){const t=d/R,sc=Math.pow(t,s);sx=cx+dx*sc;sy=cy+dy*sc}
    const X=clamp(Math.round(sx),0,W-1),Y=clamp(Math.round(sy),0,H-1),j=Y*W+X,i=y*W+x;
    o[i*4]=sd[j*4];o[i*4+1]=sd[j*4+1];o[i*4+2]=sd[j*4+2];o[i*4+3]=255;ma[i]=MASK[j]}
  return{img:out,mask:ma}}

// estilos tipo dibujo sobre los píxeles de la persona
function stylize(id,st){const d=id.data,w=id.width,h=id.height;
  const sm=new Uint8ClampedArray(d);const tmp={data:sm};blurRGB(sm,w,h,st.k==="suave"?1:2);
  const L=new Float32Array(w*h);for(let i=0;i<w*h;i++)L[i]=lum(sm[i*4],sm[i*4+1],sm[i*4+2]);
  const E=new Float32Array(w*h);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;
    const gx=-L[i-w-1]-2*L[i-1]-L[i+w-1]+L[i-w+1]+2*L[i+1]+L[i+w+1],gy=-L[i-w-1]-2*L[i-w]-L[i-w+1]+L[i+w-1]+2*L[i+w]+L[i+w+1];E[i]=Math.hypot(gx,gy)}
  const thr=st.k==="suave"?150:st.k==="neon"?70:95,lv=st.k==="pop"?3:st.k==="suave"?10:5,q=255/(lv-1);
  const pa=st.pal?st.pal.map(hex):null,ne=st.neon?hex(st.neon):null;
  for(let i=0;i<w*h;i++){let r=sm[i*4],g=sm[i*4+1],b=sm[i*4+2];const l=L[i];
    if(st.k==="pop"){const t=l/255;const c=t<.33?[25,20,40]:t<.66?pa[0]:pa[1];r=c[0];g=c[1];b=c[2]}
    else if(st.k==="neon"){const t=l*.55;r=t*.55;g=t*.6;b=t*.85}
    else if(st.k==="castizo"){const t=l;r=clamp(t*1.07+28,0,255);g=clamp(t*.9+18,0,255);b=clamp(t*.68,0,255);r=Math.round(r/q)*q;g=Math.round(g/q)*q;b=Math.round(b/q)*q}
    else{const m=(r+g+b)/3,sat=st.k==="suave"?1.25:1.55;r=clamp(m+(r-m)*sat,0,255);g=clamp(m+(g-m)*sat,0,255);b=clamp(m+(b-m)*sat,0,255);
      if(st.k!=="suave"){r=Math.round(r/q)*q;g=Math.round(g/q)*q;b=Math.round(b/q)*q}}
    if(E[i]>thr){if(ne){r=ne[0];g=ne[1];b=ne[2]}else{const k=st.k==="suave"?.55:.12;r*=k;g*=k;b*=k}}
    d[i*4]=r;d[i*4+1]=g;d[i*4+2]=b}
  return id}

// ---------- componer un sticker
function phraseFor(v){return v.text}
function makeSticker(v,cv){
  const c=cv.getContext("2d");c.clearRect(0,0,512,512);
  const textTop=v.layout==="top",TXT=v.text;const textH=TXT?128:0;
  let person=null;
  if(!noPhoto){
    const {img,mask}=warp(clamp(v.s+boost,0,.92));
    // recortar a la persona
    let x0=W,y0=H,x1=0,y1=0;for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2)if(mask[y*W+x]>.5){if(x<x0)x0=x;if(y<y0)y0=y;if(x>x1)x1=x;if(y>y1)y1=y}
    if(x1<=x0){x0=0;y0=0;x1=W-1;y1=H-1}
    const pad=8;x0=Math.max(0,x0-pad);y0=Math.max(0,y0-pad);x1=Math.min(W-1,x1+pad);y1=Math.min(H-1,y1+pad);
    const cw=x1-x0,ch=y1-y0;
    for(let i=0;i<W*H;i++)img.data[i*4+3]=Math.round(mask[i]*255);
    const full=document.createElement("canvas");full.width=W;full.height=H;full.getContext("2d").putImageData(img,0,0);
    const availW=440,availH=512-textH-40,sc=Math.min(availW/cw,availH/ch);
    const pw=Math.max(1,Math.round(cw*sc)),ph=Math.max(1,Math.round(ch*sc));
    person=document.createElement("canvas");person.width=pw;person.height=ph;const px=person.getContext("2d");px.imageSmoothingQuality="high";px.drawImage(full,x0,y0,cw,ch,0,0,pw,ph);
    const id=px.getImageData(0,0,pw,ph);const a=new Uint8ClampedArray(pw*ph);for(let i=0;i<pw*ph;i++)a[i]=id.data[i*4+3];
    stylize(id,v.st);for(let i=0;i<pw*ph;i++)id.data[i*4+3]=a[i];px.putImageData(id,0,0);
  }
  c.save();c.translate(256,256);c.rotate(v.rot);c.translate(-256,-256);
  const py=textTop?textH+18:22;
  if(person){const ox=Math.round((512-person.width)/2),oy=py+Math.round((512-textH-40-person.height)/2);
    // borde blanco de sticker + sombra
    const sil=document.createElement("canvas");sil.width=512;sil.height=512;const sx=sil.getContext("2d");
    sx.drawImage(person,ox,oy);sx.globalCompositeOperation="source-in";sx.fillStyle=v.st.k==="neon"?"#0b0c10":"#fff";sx.fillRect(0,0,512,512);
    c.shadowColor="rgba(0,0,0,.35)";c.shadowBlur=14;c.shadowOffsetY=4;
    const R=10;for(let a=0;a<24;a++){const t=a/24*Math.PI*2;c.drawImage(sil,Math.cos(t)*R,Math.sin(t)*R);if(a===0){c.shadowColor="transparent"}}
    if(v.st.k==="neon"){c.save();c.shadowColor=v.st.neon;c.shadowBlur=18;c.drawImage(sil,0,0);c.restore()}
    c.drawImage(person,ox,oy)}
  else{ // sin foto: insignia grande
    const col=v.badge;c.fillStyle=col;c.beginPath();c.arc(256,py+150,138,0,Math.PI*2);c.fill();
    c.lineWidth=14;c.strokeStyle="#fff";c.stroke();c.font=`${v.emojiBig?150:120}px ${v.font},sans-serif`;c.textAlign="center";c.textBaseline="middle";c.fillStyle="#fff";
    c.fillText(v.big,256,py+158)}
  // decoración
  if(v.deco){c.font="64px system-ui,Apple Color Emoji,Segoe UI Emoji,sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(v.deco,v.decoX,textTop?textH+40:46)}
  c.restore();
  // frase
  if(TXT){drawText(c,TXT,v,textTop?16:512-textH-8,textH)}
  // firma pequeña
  c.font="700 13px Inter,sans-serif";c.textAlign="right";c.textBaseline="alphabetic";c.lineWidth=3;c.strokeStyle="rgba(0,0,0,.6)";c.strokeText("Madrid en 1 Minuto",500,textTop?505:20);c.fillStyle="rgba(255,255,255,.85)";c.fillText("Madrid en 1 Minuto",500,textTop?505:20);
}
function drawText(c,t,v,y,h){
  const words=t.split(" ");let size=v.font==="Inter"?52:62,lines;
  const fam=v.font==="Inter"?"900 SIZEpx Inter,sans-serif":`SIZEpx ${v.font},Impact,sans-serif`;
  for(;size>=26;size-=2){c.font=fam.replace("SIZE",size);lines=[];let cur="";for(const w of words){const tt=cur?cur+" "+w:w;if(c.measureText(tt).width>470&&cur){lines.push(cur);cur=w}else cur=tt}lines.push(cur);
    if(lines.length<=2&&lines.every(l=>c.measureText(l).width<=470)&&lines.length*size*1.05<=h)break}
  c.save();c.translate(256,y+h/2);c.rotate(v.trot);c.textAlign="center";c.textBaseline="middle";c.lineJoin="round";
  const lh=size*1.02,y0=-(lines.length-1)*lh/2;
  if(v.banner){const bw=Math.min(500,Math.max(...lines.map(l=>c.measureText(l).width))+44),bh=lines.length*lh+22;c.fillStyle=v.banner;c.strokeStyle="#111";c.lineWidth=6;roundRect(c,-bw/2,-bh/2,bw,bh,18);c.fill();c.stroke()}
  lines.forEach((l,i)=>{const yy=y0+i*lh;c.lineWidth=v.banner?0:12;c.strokeStyle="#111";if(!v.banner)c.strokeText(l,0,yy);c.fillStyle=v.tcol;c.fillText(l,0,yy)});
  c.restore()}
function roundRect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}

// ---------- variantes
const LINE_COLS=["#2ca5dd","#e0292f","#ffd000","#b65518","#8fd400","#98989b","#ee7518","#ec82b1","#a60084","#005aa9","#009b3a","#a49800"];
function randomVariant(){
  const custom=$("txt").value.trim(),b=$("barrio").value;
  let text,dk;
  if(custom){text=custom;dk="custom"}else if(cat==="barrio"&&b){text=rnd(BF).replace("{b}",b);dk="barrio"}else{const C=CATS[cat]||CATS.metro;text=rnd(C.f);dk=cat}
  const sk=style||rnd(Object.keys(STYLES));const st={k:sk};if(sk==="pop")st.pal=rnd(POP);if(sk==="neon")st.neon=rnd(NEON);
  const font=rnd(FONTS),tcol=sk==="neon"?st.neon:rnd(["#ffffff","#ffcf33","#ffffff","#7df9ff"]);
  const banner=Math.random()<.35?rnd(["#ffcf33","#ff2e63","#2bd37a","#ffffff","#08d9d6"]):null;
  return{text,font,tcol:banner?"#111":tcol,banner,st,s:.45+Math.random()*.3,rot:(Math.random()-.5)*.12,trot:(Math.random()-.5)*.08,layout:Math.random()<.3?"top":"bottom",
    deco:Math.random()<.6?rnd(DECO[dk]||DECO.custom):null,decoX:Math.random()<.5?70:442,badge:rnd(LINE_COLS),big:rnd(DECO[dk]||DECO.custom),emojiBig:true}}
function generate(){
  variants=[0,1,2,3].map(randomVariant);sel=-1;$("selbox").hidden=true;
  const g=$("grid");g.innerHTML="";status("🎨 Dibujando 4 stickers…");
  setTimeout(()=>{variants.forEach((v,i)=>{const cv=document.createElement("canvas");cv.width=512;cv.height=512;cv.setAttribute("aria-label","Sticker "+(i+1));
    try{makeSticker(v,cv)}catch(e){console.error(e)}cv.onclick=()=>choose(i,cv);g.appendChild(cv)});
    status(noPhoto?"Elige tu favorito 👇 o pulsa 🎲":"¡Listo! Elige tu favorito 👇 · 🎲 para otros 4")},30)}
function choose(i,cv){sel=i;[...$("grid").children].forEach((x,j)=>x.classList.toggle("on",j===i));const b=$("big");b.getContext("2d").clearRect(0,0,512,512);b.getContext("2d").drawImage(cv,0,0);$("selbox").hidden=false;$("selbox").scrollIntoView({behavior:"smooth",block:"center"})}

// ---------- guardar / compartir
function blob(){return new Promise(ok=>$("big").toBlob(ok,"image/png"))}
$("dl").onclick=async()=>{const b=await blob();const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="sticker-madrid.png";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
$("share").onclick=async()=>{const b=await blob();const f=new File([b],"sticker-madrid.png",{type:"image/png"});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],text:"Hecho en https://madriden1minuto.github.io/stickers/ 🐻"})}catch(e){}}
  else $("dl").click()};

// ---------- interfaz
function show(){$("step1").hidden=true;$("work").hidden=false}
$("cam").onchange=e=>loadFile(e.target.files[0]);$("gal").onchange=e=>loadFile(e.target.files[0]);
$("newphoto").onclick=()=>{$("step1").hidden=false;$("work").hidden=true;scrollTo({top:0,behavior:"smooth"})};
$("nophoto").onclick=()=>{noPhoto=true;show();$("cabezon").hidden=true;generate()};
$("otro").onclick=generate;
$("cabezon").onclick=()=>{boost=Math.min(.35,boost+.12);generate()};
const cats=$("cats");Object.entries(CATS).filter(([,c])=>seasonOn(c)).forEach(([k,c])=>cats.insertAdjacentHTML("beforeend",`<button data-c="${k}" aria-pressed="${k===cat}">${c.lab}</button>`));
cats.insertAdjacentHTML("beforeend",`<button data-c="barrio" aria-pressed="false">📍 Mi barrio</button>`);
cats.onclick=e=>{const b=e.target.closest("button");if(!b)return;cat=b.dataset.c;$("txt").value="";[...cats.children].forEach(x=>x.setAttribute("aria-pressed",x===b));if(cat==="barrio"&&!$("barrio").value)$("barrio").focus();if(SRC||noPhoto)generate()};
BARRIOS.forEach(b=>$("barrio").insertAdjacentHTML("beforeend",`<option>${b}</option>`));
$("barrio").onchange=()=>{cat="barrio";[...cats.children].forEach(x=>x.setAttribute("aria-pressed",x.dataset.c==="barrio"));if(SRC||noPhoto)generate()};
let tt;$("txt").oninput=()=>{clearTimeout(tt);tt=setTimeout(()=>{if(SRC||noPhoto)generate()},600)};
const sts=$("styles");sts.insertAdjacentHTML("beforeend",`<button data-s="" aria-pressed="true">🎲 Mezcla</button>`);Object.entries(STYLES).forEach(([k,s])=>sts.insertAdjacentHTML("beforeend",`<button data-s="${k}" aria-pressed="false">${s.lab}</button>`));
sts.onclick=e=>{const b=e.target.closest("button");if(!b)return;style=b.dataset.s||null;[...sts.children].forEach(x=>x.setAttribute("aria-pressed",x===b));if(SRC||noPhoto)generate()};
// precargar modelos en segundo plano
setTimeout(()=>{seg().catch(()=>{})},1500);
window.__stickers={ok:true};
})();
