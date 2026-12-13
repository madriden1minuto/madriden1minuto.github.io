/* Stickers Madrid · pack de 8 stickers con tu cara. Todo se procesa en el dispositivo (la foto nunca se sube).
   Flujo: foto → recorte (MediaPipe Selfie) + cara (MediaPipe Face, en marco aislado) → cabeza recortada con pelo
   → estilo (foto bonita o dibujo animado) → borde blanco → 8 plantillas con frase de chat. */
(()=>{
const $=id=>document.getElementById(id);
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const rnd=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

// ---------------- idioma
const LN={es:"Español",en:"English",ru:"Русский",uk:"Українська",ro:"Română",zh:"中文"};
const UI={
es:{back:"← Madrid Ahora",h1:"Tu cara = pack de 8 stickers",lead:"Una foto de tu cara y la web te hace 8 stickers para tus chats: gafas de sol, gorro, bocadillo, «JAJAJA»… En foto real o en dibujo animado.",cam:"📸 Hacer selfie",gal:"🖼️ Elegir foto",tip:"💡 Mejor: cara de frente, buena luz y fondo sencillo.",priv:"🔒 Tu foto no sale de tu móvil: todo se hace en tu dispositivo.",m_foto:"📷 Foto",m_dib:"🎨 Dibujo animado",otro:"🎲 Otros 8",pack:"📦 Descargar el pack",newp:"📸 Otra foto",mytxt:"✏️ Cambia la frase de este sticker",share:"📲 Enviar",dl:"⬇️ Guardar",how:"¿Cómo lo añado a mis stickers?",how_t:"<b>WhatsApp:</b> guarda el sticker → abre un chat → 😊 Stickers → ➕ Crear → elige la imagen.<br><b>Telegram:</b> envía la imagen al bot @Stickers y sigue sus pasos para crear tu pack.",cta:"🔔 Síguenos gratis · Madrid en 1 Minuto",legal:"Hecho con ayuda de IA. Recorte y detección de cara con MediaPipe (Apache 2.0) en tu propio dispositivo. Usa solo fotos tuyas o de personas que te den permiso.",st_read:"📷 Leyendo la foto…",st_cut:"✂️ Recortando (en tu móvil)…",st_face:"🙂 Buscando tu cara…",st_draw:"🎨 Dibujando tus stickers…",st_ready:"¡Listo! Toca uno para enviarlo · 🎲 para otros 8",st_noface:"No encuentro bien la cara: prueba una foto de frente y con luz. Te hago los stickers igualmente.",zip:"stickers-madrid"},
en:{back:"← Madrid Ahora",h1:"Your face = a pack of 8 stickers",lead:"One photo of your face and we make 8 stickers for your chats: sunglasses, hat, speech bubble, «LOL»… As a real photo or a cartoon.",cam:"📸 Take a selfie",gal:"🖼️ Choose a photo",tip:"💡 Best: face to the front, good light, simple background.",priv:"🔒 Your photo never leaves your phone: everything happens on your device.",m_foto:"📷 Photo",m_dib:"🎨 Cartoon",otro:"🎲 8 more",pack:"📦 Download the pack",newp:"📸 Another photo",mytxt:"✏️ Change this sticker's text",share:"📲 Send",dl:"⬇️ Save",how:"How do I add it to my stickers?",how_t:"<b>WhatsApp:</b> save the sticker → open a chat → 😊 Stickers → ➕ Create → pick the image.<br><b>Telegram:</b> send the image to the @Stickers bot and follow the steps to create your pack.",cta:"🔔 Follow free · Madrid en 1 Minuto",legal:"Made with the help of AI. Cut-out and face detection with MediaPipe (Apache 2.0) on your own device. Only use photos of yourself or of people who agree.",st_read:"📷 Reading the photo…",st_cut:"✂️ Cutting out (on your phone)…",st_face:"🙂 Finding your face…",st_draw:"🎨 Drawing your stickers…",st_ready:"Done! Tap one to send it · 🎲 for 8 more",st_noface:"I can't see the face clearly: try a front-facing photo with good light. Here are your stickers anyway.",zip:"madrid-stickers"},
ru:{back:"← Madrid Ahora",h1:"Твоё лицо = пак из 8 стикеров",lead:"Одно фото лица — и сайт делает 8 стикеров для чатов: очки, шапка, бабл, «АХАХА»… Как фото или как мультик.",cam:"📸 Сделать селфи",gal:"🖼️ Выбрать фото",tip:"💡 Лучше всего: лицо прямо, хороший свет, простой фон.",priv:"🔒 Фото не покидает твой телефон: всё делается на устройстве.",m_foto:"📷 Фото",m_dib:"🎨 Мультик",otro:"🎲 Ещё 8",pack:"📦 Скачать пак",newp:"📸 Другое фото",mytxt:"✏️ Поменять текст стикера",share:"📲 Отправить",dl:"⬇️ Сохранить",how:"Как добавить в мои стикеры?",how_t:"<b>WhatsApp:</b> сохрани стикер → открой чат → 😊 Стикеры → ➕ Создать → выбери картинку.<br><b>Telegram:</b> отправь картинку боту @Stickers и следуй шагам, чтобы создать пак.",cta:"🔔 Подписаться бесплатно · Madrid en 1 Minuto",legal:"Сделано с помощью ИИ. Вырезание и поиск лица — MediaPipe (Apache 2.0) прямо на твоём устройстве. Используй только свои фото или фото людей с их согласия.",st_read:"📷 Читаю фото…",st_cut:"✂️ Вырезаю (на твоём телефоне)…",st_face:"🙂 Ищу лицо…",st_draw:"🎨 Рисую стикеры…",st_ready:"Готово! Нажми на стикер, чтобы отправить · 🎲 ещё 8",st_noface:"Плохо вижу лицо: попробуй фото анфас и при хорошем свете. Стикеры всё равно сделал.",zip:"stikery-madrid"},
uk:{back:"← Madrid Ahora",h1:"Твоє обличчя = пак із 8 стікерів",lead:"Одне фото обличчя — і сайт робить 8 стікерів для чатів: окуляри, шапка, бабл, «АХАХА»… Як фото або як мультик.",cam:"📸 Зробити селфі",gal:"🖼️ Вибрати фото",tip:"💡 Найкраще: обличчя прямо, добре світло, простий фон.",priv:"🔒 Фото не залишає твій телефон: усе робиться на пристрої.",m_foto:"📷 Фото",m_dib:"🎨 Мультик",otro:"🎲 Ще 8",pack:"📦 Завантажити пак",newp:"📸 Інше фото",mytxt:"✏️ Змінити текст стікера",share:"📲 Надіслати",dl:"⬇️ Зберегти",how:"Як додати до моїх стікерів?",how_t:"<b>WhatsApp:</b> збережи стікер → відкрий чат → 😊 Стікери → ➕ Створити → вибери зображення.<br><b>Telegram:</b> надішли зображення боту @Stickers і виконай кроки, щоб створити пак.",cta:"🔔 Підписатися безкоштовно · Madrid en 1 Minuto",legal:"Зроблено за допомогою ШІ. Вирізання й пошук обличчя — MediaPipe (Apache 2.0) прямо на твоєму пристрої. Використовуй лише свої фото або фото людей з їхньої згоди.",st_read:"📷 Читаю фото…",st_cut:"✂️ Вирізаю (на твоєму телефоні)…",st_face:"🙂 Шукаю обличчя…",st_draw:"🎨 Малюю стікери…",st_ready:"Готово! Натисни на стікер, щоб надіслати · 🎲 ще 8",st_noface:"Погано бачу обличчя: спробуй фото анфас і при доброму світлі. Стікери все одно зробив.",zip:"stikery-madrid"},
ro:{back:"← Madrid Ahora",h1:"Fața ta = un pachet de 8 stickere",lead:"O poză cu fața ta și site-ul îți face 8 stickere pentru chat: ochelari de soare, căciulă, balon de vorbire, «HAHAHA»… Ca poză reală sau desen animat.",cam:"📸 Fă un selfie",gal:"🖼️ Alege o poză",tip:"💡 Ideal: fața din față, lumină bună, fundal simplu.",priv:"🔒 Poza nu iese din telefonul tău: totul se face pe dispozitiv.",m_foto:"📷 Poză",m_dib:"🎨 Desen animat",otro:"🎲 Alte 8",pack:"📦 Descarcă pachetul",newp:"📸 Altă poză",mytxt:"✏️ Schimbă textul stickerului",share:"📲 Trimite",dl:"⬇️ Salvează",how:"Cum îl adaug la stickerele mele?",how_t:"<b>WhatsApp:</b> salvează stickerul → deschide un chat → 😊 Stickere → ➕ Creează → alege imaginea.<br><b>Telegram:</b> trimite imaginea botului @Stickers și urmează pașii ca să-ți creezi pachetul.",cta:"🔔 Urmărește gratuit · Madrid en 1 Minuto",legal:"Realizat cu ajutorul IA. Decupare și detectarea feței cu MediaPipe (Apache 2.0) pe dispozitivul tău. Folosește doar poze cu tine sau cu persoane care sunt de acord.",st_read:"📷 Citesc poza…",st_cut:"✂️ Decupez (pe telefonul tău)…",st_face:"🙂 Caut fața…",st_draw:"🎨 Desenez stickerele…",st_ready:"Gata! Atinge unul ca să-l trimiți · 🎲 pentru alte 8",st_noface:"Nu văd bine fața: încearcă o poză din față, cu lumină. Ți-am făcut totuși stickerele.",zip:"stickere-madrid"},
zh:{back:"← Madrid Ahora",h1:"你的脸 = 8 张贴纸",lead:"一张脸部照片，网页就为你的聊天生成 8 张贴纸：墨镜、帽子、对话框、“哈哈哈”……真实照片或卡通风格。",cam:"📸 自拍",gal:"🖼️ 选择照片",tip:"💡 最佳：正脸、光线好、背景简单。",priv:"🔒 照片不会离开你的手机：全部在设备上处理。",m_foto:"📷 照片",m_dib:"🎨 卡通",otro:"🎲 再来 8 张",pack:"📦 下载整套",newp:"📸 换一张照片",mytxt:"✏️ 修改这张贴纸的文字",share:"📲 发送",dl:"⬇️ 保存",how:"如何添加到我的贴纸？",how_t:"<b>WhatsApp：</b>保存贴纸 → 打开聊天 → 😊 贴纸 → ➕ 创建 → 选择图片。<br><b>Telegram：</b>把图片发送给 @Stickers 机器人，按步骤创建贴纸包。",cta:"🔔 免费关注 · Madrid en 1 Minuto",legal:"借助 AI 制作。抠图和人脸检测使用 MediaPipe（Apache 2.0），在你自己的设备上运行。请只使用你本人或已同意者的照片。",st_read:"📷 读取照片…",st_cut:"✂️ 正在抠图（在你的手机上）…",st_face:"🙂 正在寻找你的脸…",st_draw:"🎨 正在绘制贴纸…",st_ready:"完成！点一张即可发送 · 🎲 再来 8 张",st_noface:"看不清脸：试试正脸、光线好的照片。贴纸照样给你做好了。",zip:"madrid-stickers"}
};
// frases de chat por plantilla
const CAP={
es:{classic:["¡Qué pasa!","Estoy en ello","Lo flipas","¡Hola!"],bubble:["¿Quedamos?","¿Dónde estás?","¿Vamos?","Voy en 5"],shades:["Mola mazo","Modo finde: ON","De chill"],xmas:["¡Feliz Navidad!","¡Felices fiestas!"],party:["¡Felicidades!","¡De fiesta!"],crown:["Soy lo más","Top 1 de Madrid"],metro:["Voy en Metro","Llego en 5","Sin cobertura"],cana:["¿Una caña?","Pon otra","Vermut time"],love:["Te quiero","Eres lo más"],lol:["JAJAJA","Me parto"],morning:["¡Buenos días!","Café, porfa"],night:["Buenas noches","A dormir"],shock:["¿¿QUÉ??","¡Qué fuerte!","No me lo creo"],ok:["Vale","Hecho","OK"],thanks:["¡Gracias!","Mil gracias"],late:["Llego tarde","Voy corriendo"]},
en:{classic:["What's up!","On it","Mind blown","Hi!"],bubble:["Shall we meet?","Where are you?","Let's go?","There in 5"],shades:["So cool","Weekend mode: ON","Chilling"],xmas:["Merry Christmas!","Happy holidays!"],party:["Congrats!","Party time!"],crown:["I'm the best","No. 1 in Madrid"],metro:["On the Metro","There in 5","No signal"],cana:["Beer?","Another round","Cheers!"],love:["Love you","You're the best"],lol:["LOL","HAHAHA"],morning:["Good morning!","Coffee please"],night:["Good night","Off to bed"],shock:["WHAT?!","No way!","Can't believe it"],ok:["OK","Done","Sure"],thanks:["Thanks!","Thank you so much"],late:["Running late","On my way"]},
ru:{classic:["Привет!","Я в деле","Офигеть","Как дела?"],bubble:["Встретимся?","Ты где?","Идём?","Буду через 5"],shades:["Кайф","Режим выходных","Чилю"],xmas:["С Рождеством!","С праздниками!"],party:["Поздравляю!","Праздник!"],crown:["Я лучший","Топ-1 Мадрида"],metro:["Еду в метро","Буду через 5","Нет связи"],cana:["По пивку?","Ещё по одной","За нас!"],love:["Люблю","Ты лучший"],lol:["АХАХА","Ржу"],morning:["Доброе утро!","Кофе, срочно"],night:["Спокойной ночи","Спать"],shock:["ЧТО?!","Не может быть!","Офигеть"],ok:["Ок","Готово","Договорились"],thanks:["Спасибо!","Огромное спасибо"],late:["Опаздываю","Уже бегу"]},
uk:{classic:["Привіт!","Я в ділі","Нічого собі","Як справи?"],bubble:["Зустрінемось?","Ти де?","Ходімо?","Буду за 5"],shades:["Кайф","Режим вихідних","Чилю"],xmas:["З Різдвом!","Зі святами!"],party:["Вітаю!","Свято!"],crown:["Я найкращий","Топ-1 Мадрида"],metro:["Їду в метро","Буду за 5","Немає зв'язку"],cana:["По пиву?","Ще по одній","За нас!"],love:["Кохаю","Ти найкращий"],lol:["АХАХА","Ржу"],morning:["Доброго ранку!","Кави, терміново"],night:["На добраніч","Спати"],shock:["ЩО?!","Не може бути!","Ого"],ok:["Ок","Готово","Домовились"],thanks:["Дякую!","Щиро дякую"],late:["Запізнююсь","Вже біжу"]},
ro:{classic:["Ce faci?","Mă ocup","Incredibil","Salut!"],bubble:["Ne vedem?","Unde ești?","Mergem?","Ajung în 5"],shades:["Super tare","Mod weekend: ON","Relaxare"],xmas:["Crăciun fericit!","Sărbători fericite!"],party:["Felicitări!","Petrecere!"],crown:["Sunt cel mai tare","Nr. 1 în Madrid"],metro:["Sunt la metrou","Ajung în 5","N-am semnal"],cana:["O bere?","Încă una","Noroc!"],love:["Te iubesc","Ești cel mai tare"],lol:["HAHAHA","Mor de râs"],morning:["Bună dimineața!","Cafea, te rog"],night:["Noapte bună","La somn"],shock:["CE?!","Nu se poate!","Incredibil"],ok:["OK","Gata","S-a făcut"],thanks:["Mersi!","Mulțumesc mult"],late:["Întârzii","Vin în fugă"]},
zh:{classic:["你好呀！","收到","太牛了","在吗？"],bubble:["约吗？","你在哪？","走吗？","5分钟到"],shades:["酷毙了","周末模式","躺平中"],xmas:["圣诞快乐！","节日快乐！"],party:["恭喜！","开派对！"],crown:["我最棒","马德里第一"],metro:["在坐地铁","5分钟到","没信号"],cana:["喝一杯？","再来一轮","干杯！"],love:["爱你","你最棒"],lol:["哈哈哈","笑死"],morning:["早上好！","咖啡续命"],night:["晚安","睡觉了"],shock:["什么？！","不会吧！","太离谱了"],ok:["好的","搞定","没问题"],thanks:["谢谢！","太感谢了"],late:["要迟到了","马上到"]}
};
let LANG="es";try{LANG=localStorage.getItem("lang")||""}catch(e){}
if(!UI[LANG]){const n=(navigator.languages||[navigator.language||"es"]).map(x=>String(x).slice(0,2));LANG=n.find(x=>UI[x])||"es"}
const T=k=>(UI[LANG]||UI.es)[k]??UI.es[k];
function applyLang(){document.documentElement.lang=LANG;document.querySelectorAll("[data-s]").forEach(e=>e.textContent=T(e.dataset.s));document.querySelectorAll("[data-sh]").forEach(e=>e.innerHTML=T(e.dataset.sh));document.querySelectorAll("[data-sp]").forEach(e=>e.placeholder=T(e.dataset.sp))}
$("lang").innerHTML=Object.entries(LN).map(([k,v])=>`<option value="${k}" ${k===LANG?"selected":""}>🌐 ${v}</option>`).join("");
$("lang").onchange=()=>{LANG=$("lang").value;try{localStorage.setItem("lang",LANG)}catch(e){}applyLang();if(HEAD)generate()};
applyLang();
const xmas=()=>{const d=new Date(),m=d.getMonth()+1,dd=d.getDate();return (m===11&&dd>=20)||m===12||(m===1&&dd<=7)};

// ---------------- estado
let W=0,H=0,SRC=null,MASK=null,FACE=null,HEAD=null,mode="foto",variants=[],sel=-1;
const status=t=>$("status").textContent=t;

// ---------------- modelos (en el dispositivo)
let segP=null;
function seg(){if(segP)return segP;segP=(async()=>{const s=new SelfieSegmentation({locateFile:f=>"../vendor/selfie/"+f});s.setOptions({modelSelection:0,selfieMode:false});let res;s.onResults(r=>res&&res(r));await s.initialize();return img=>new Promise(ok=>{res=ok;s.send({image:img})})})();return segP}
let faceReady=null,faceCb={},fid=0;
addEventListener("message",e=>{if(e.origin!==location.origin)return;const d=e.data||{};if(d.id&&faceCb[d.id]){faceCb[d.id](d);delete faceCb[d.id]}});
async function detectFace(canvas){const fr=$("facefr");if(!fr.contentWindow)return null;const bmp=await createImageBitmap(canvas);const id=++fid;
  return new Promise(ok=>{const to=setTimeout(()=>{delete faceCb[id];ok(null)},25000);faceCb[id]=d=>{clearTimeout(to);ok(d.faces&&d.faces[0]||null)};fr.contentWindow.postMessage({id,bmp},location.origin,[bmp])})}

// ---------------- foto
async function loadFile(file){
  if(!file)return;$("step1").hidden=true;$("work").hidden=false;placeholders();status(T("st_read"));
  const url=URL.createObjectURL(file);const img=new Image();img.src=url;await img.decode();
  const k=Math.min(1,900/Math.max(img.naturalWidth,img.naturalHeight));W=Math.round(img.naturalWidth*k);H=Math.round(img.naturalHeight*k);
  SRC=document.createElement("canvas");SRC.width=W;SRC.height=H;SRC.getContext("2d",{willReadFrequently:true}).drawImage(img,0,0,W,H);URL.revokeObjectURL(url);
  MASK=null;FACE=null;HEAD=null;
  status(T("st_face"));
  try{const f=await detectFace(SRC);if(f){const b=f.b;FACE={x:b.xCenter*W,y:b.yCenter*H,w:b.width*W,h:b.height*H,eyes:f.k&&f.k.length>=2?[[f.k[0][0]*W,f.k[0][1]*H],[f.k[1][0]*W,f.k[1][1]*H]]:null}}}catch(e){console.warn("cara",e)}
  status(T("st_cut"));
  try{const run=await seg();const r=await run(SRC);MASK=maskFrom(r.segmentationMask)}catch(e){console.warn("recorte",e)}
  let warn=false;if(!FACE){FACE=guessFace();warn=true}
  await document.fonts.load('64px "Luckiest Guy"').catch(()=>{});
  buildHeads();generate();if(warn)status(T("st_noface"));
}
function maskFrom(m){const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(m,0,0,W,H);const d=x.getImageData(0,0,W,H).data;
  let useA=false;for(let i=3;i<d.length;i+=4*131){if(d[i]<250){useA=true;break}}
  const a=new Float32Array(W*H);for(let i=0;i<W*H;i++)a[i]=(useA?d[i*4+3]:d[i*4])/255;
  const b=blur1(a,W,H,2);for(let i=0;i<b.length;i++)b[i]=clamp((b[i]-.28)/.4,0,1);return b}
function guessFace(){if(MASK){let minY=H,minX=W,maxX=0;for(let y=0;y<H;y+=3)for(let x=0;x<W;x+=3)if(MASK[y*W+x]>.5){if(y<minY)minY=y}
  if(minY<H){const band=Math.min(H-1,minY+Math.round(H*.18));for(let x=0;x<W;x+=2)if(MASK[band*W+x]>.5){if(x<minX)minX=x;if(x>maxX)maxX=x}const w=Math.max(40,(maxX-minX)*.8);return{x:(minX+maxX)/2,y:minY+w*.75,w,h:w*1.15,eyes:null}}}
  const w=Math.min(W,H)*.45;return{x:W/2,y:H*.42,w,h:w*1.2,eyes:null}}

// ---------------- imagen
function blur1(a,w,h,r){const t=new Float32Array(a.length),o=new Float32Array(a.length),n=2*r+1;
  for(let y=0;y<h;y++){let s=0;for(let x=-r;x<=r;x++)s+=a[y*w+clamp(x,0,w-1)];for(let x=0;x<w;x++){t[y*w+x]=s/n;s+=a[y*w+clamp(x+r+1,0,w-1)]-a[y*w+clamp(x-r,0,w-1)]}}
  for(let x=0;x<w;x++){let s=0;for(let y=-r;y<=r;y++)s+=t[clamp(y,0,h-1)*w+x];for(let y=0;y<h;y++){o[y*w+x]=s/n;s+=t[clamp(y+r+1,0,h-1)*w+x]-t[clamp(y-r,0,h-1)*w+x]}}return o}
// cabeza con pelo: máscara de persona × elipse alrededor de la cara
function headRegion(){const f=FACE;const cx=f.x,cy=f.y-f.h*.22,rx=f.w*1.02,ry=f.h*1.22;
  const x0=Math.max(0,Math.floor(cx-rx*1.08)),x1=Math.min(W,Math.ceil(cx+rx*1.08)),y0=Math.max(0,Math.floor(cy-ry*1.08)),y1=Math.min(H,Math.ceil(f.y+f.h*.78));
  return{cx,cy,rx,ry,x0,y0,x1,y1}}
function buildHeads(){
  const R=headRegion(),w=R.x1-R.x0,h=R.y1-R.y0;const sc=Math.min(1.6,440/Math.max(w,h));const hw=Math.round(w*sc),hh=Math.round(h*sc);
  const sd=SRC.getContext("2d",{willReadFrequently:true}).getImageData(R.x0,R.y0,w,h);
  // alfa
  const al=new Float32Array(w*h);let inMask=0,tot=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=x+R.x0,Y=y+R.y0;const e=((X-R.cx)/R.rx)**2+((Y-R.cy)/R.ry)**2;let ew=clamp((1-e)*7,0,1);
    const chin=R.y1-Y;ew*=clamp(chin/(FACE.h*.18),0,1);const m=MASK?MASK[Y*W+X]:1;tot+=ew>.5;inMask+=(ew>.5&&m>.5);al[y*w+x]=ew*(MASK?m:1)}
  if(MASK&&tot&&inMask/tot<.35){for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=x+R.x0,Y=y+R.y0;const e=((X-R.cx)/(R.rx*.92))**2+((Y-(FACE.y-FACE.h*.1))/(R.ry*.86))**2;al[y*w+x]=clamp((1-e)*8,0,1)}}
  for(let i=0;i<w*h;i++)sd.data[i*4+3]=Math.round(al[i]*255);
  const base=document.createElement("canvas");base.width=w;base.height=h;base.getContext("2d").putImageData(sd,0,0);
  const sized=document.createElement("canvas");sized.width=hw;sized.height=hh;const sx=sized.getContext("2d",{willReadFrequently:true});sx.imageSmoothingQuality="high";sx.drawImage(base,0,0,hw,hh);
  const eyes=FACE.eyes?FACE.eyes.map(([ex,ey])=>[(ex-R.x0)*sc,(ey-R.y0)*sc]):[[(FACE.x-FACE.w*.2-R.x0)*sc,(FACE.y-FACE.h*.12-R.y0)*sc],[(FACE.x+FACE.w*.2-R.x0)*sc,(FACE.y-FACE.h*.12-R.y0)*sc]];
  const top=Math.max(0,(R.cy-R.ry-R.y0)*sc);
  HEAD={foto:finish(stylePhoto(sx.getImageData(0,0,hw,hh)),hw,hh),dibujo:finish(styleToon(sx.getImageData(0,0,hw,hh)),hw,hh),w:hw,h:hh,eyes,top,faceW:FACE.w*sc};
}
function stylePhoto(id){const d=id.data;const n=id.width*id.height;
  for(let i=0;i<n;i++){let r=d[i*4],g=d[i*4+1],b=d[i*4+2];const m=(r+g+b)/3;r=m+(r-m)*1.18;g=m+(g-m)*1.18;b=m+(b-m)*1.18;
    r=(r-128)*1.08+132;g=(g-128)*1.08+132;b=(b-128)*1.08+132;d[i*4]=r;d[i*4+1]=g;d[i*4+2]=b}return id}
// dibujo animado: filtro Kuwahara (pinceladas planas) + colores reducidos + contorno
function styleToon(id){const w=id.width,h=id.height,d=id.data,n=w*h,r=4;
  const I=k=>{const a=new Float64Array((w+1)*(h+1));for(let y=0;y<h;y++){let s=0;for(let x=0;x<w;x++){s+=k(y*w+x);a[(y+1)*(w+1)+x+1]=a[y*(w+1)+x+1]+s}}return a};
  const L=new Float32Array(n);for(let i=0;i<n;i++)L[i]=.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2];
  const IR=I(i=>d[i*4]),IG=I(i=>d[i*4+1]),IB=I(i=>d[i*4+2]),IL=I(i=>L[i]),IL2=I(i=>L[i]*L[i]);
  const S=(A,x0,y0,x1,y1)=>A[y1*(w+1)+x1]-A[y0*(w+1)+x1]-A[y1*(w+1)+x0]+A[y0*(w+1)+x0];
  const out=new Uint8ClampedArray(d);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let best=1e18,br=0,bg=0,bb=0;
    for(let q=0;q<4;q++){const x0=clamp(q&1?x:x-r,0,w),x1=clamp(q&1?x+r+1:x+1,0,w),y0=clamp(q&2?y:y-r,0,h),y1=clamp(q&2?y+r+1:y+1,0,h);const c=(x1-x0)*(y1-y0);if(!c)continue;
      const m=S(IL,x0,y0,x1,y1)/c,v=S(IL2,x0,y0,x1,y1)/c-m*m;if(v<best){best=v;br=S(IR,x0,y0,x1,y1)/c;bg=S(IG,x0,y0,x1,y1)/c;bb=S(IB,x0,y0,x1,y1)/c}}
    const i=(y*w+x)*4;out[i]=br;out[i+1]=bg;out[i+2]=bb}
  // colores vivos y planos
  const q=255/6;for(let i=0;i<n;i++){let rr=out[i*4],gg=out[i*4+1],bb=out[i*4+2];const m=(rr+gg+bb)/3;rr=m+(rr-m)*1.45;gg=m+(gg-m)*1.45;bb=m+(bb-m)*1.45;
    out[i*4]=Math.round(clamp(rr*1.05+8,0,255)/q)*q;out[i*4+1]=Math.round(clamp(gg*1.05+8,0,255)/q)*q;out[i*4+2]=Math.round(clamp(bb*1.05+8,0,255)/q)*q}
  // contorno
  const L2=new Float32Array(n);for(let i=0;i<n;i++)L2[i]=.299*out[i*4]+.587*out[i*4+1]+.114*out[i*4+2];
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;const gx=-L2[i-w-1]-2*L2[i-1]-L2[i+w-1]+L2[i-w+1]+2*L2[i+1]+L2[i+w+1],gy=-L2[i-w-1]-2*L2[i-w]-L2[i-w+1]+L2[i+w-1]+2*L2[i+w]+L2[i+w+1];
    if(Math.hypot(gx,gy)>120){out[i*4]*=.18;out[i*4+1]*=.18;out[i*4+2]*=.2}}
  for(let i=0;i<n;i++)out[i*4+3]=d[i*4+3];return new ImageData(out,w,h)}
// borde blanco de pegatina integrado
function finish(id,w,h){const P=18;const c=document.createElement("canvas");c.width=w+2*P;c.height=h+2*P;const x=c.getContext("2d");
  const face=document.createElement("canvas");face.width=w;face.height=h;face.getContext("2d").putImageData(id,0,0);
  const sil=document.createElement("canvas");sil.width=w;sil.height=h;const s=sil.getContext("2d");s.drawImage(face,0,0);s.globalCompositeOperation="source-in";s.fillStyle="#fff";s.fillRect(0,0,w,h);
  for(let a=0;a<32;a++){const t=a/32*Math.PI*2;x.drawImage(sil,P+Math.cos(t)*12,P+Math.sin(t)*12)}
  for(let a=0;a<16;a++){const t=a/16*Math.PI*2;x.drawImage(sil,P+Math.cos(t)*6,P+Math.sin(t)*6)}
  x.drawImage(face,P,P);return{cv:c,P}}

// ---------------- dibujo de pegatinas
const SKIN=["#ffcf33","#ff5ad1","#2bd37a","#08d9d6","#ff7a00","#7c5cff","#ff2e63"];
function hasLatinOnly(t){return !/[^\u0000-ɏ\s]/.test(t)}
function caption(c,text,y,opt={}){const latin=hasLatinOnly(text);let size=opt.size||(latin?66:58);const maxW=opt.maxW||470;
  const fam=s=>latin?`${s}px "Luckiest Guy","Arial Black",Impact,sans-serif`:`900 ${s}px Inter,"PingFang SC","Microsoft YaHei","Noto Sans CJK SC","Arial Black",sans-serif`;
  let lines;for(;size>=28;size-=2){c.font=fam(size);lines=wrap(c,text,maxW);if(lines.length<=2&&lines.every(l=>c.measureText(l).width<=maxW))break}
  c.save();c.translate(opt.x||256,y);c.rotate(opt.rot||0);c.textAlign="center";c.textBaseline="middle";c.lineJoin="round";
  const lh=size*1.02,y0=-(lines.length-1)*lh/2;
  lines.forEach((l,i)=>{const yy=y0+i*lh;if(!opt.plain){c.lineWidth=size*.3;c.strokeStyle="#111";c.strokeText(l,0,yy)}c.fillStyle=opt.color||"#fff";c.fillText(l,0,yy)});
  c.restore()}
function wrap(c,t,maxW){const words=t.split(" ");const out=[];let cur="";for(const w of words){const tt=cur?cur+" "+w:w;if(c.measureText(tt).width>maxW&&cur){out.push(cur);cur=w}else cur=tt}out.push(cur);
  if(out.length===1&&c.measureText(out[0]).width>maxW&&!/\s/.test(t)&&t.length>4){const m=Math.ceil(t.length/2);return[t.slice(0,m),t.slice(m)]}return out}
function emoji(c,e,x,y,s,rot=0){c.save();c.translate(x,y);c.rotate(rot);c.font=`${s}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;c.textAlign="center";c.textBaseline="middle";c.fillText(e,0,0);c.restore()}
// cabeza: devuelve la transformación para colocar accesorios
function head(c,cx,top,size,rot=0){const H2=HEAD[mode],k=size/Math.max(HEAD.w,HEAD.h);const w=H2.cv.width*k,h=H2.cv.height*k;
  c.save();c.translate(cx,top+h/2);c.rotate(rot);c.shadowColor="rgba(0,0,0,.35)";c.shadowBlur=16;c.shadowOffsetY=6;c.drawImage(H2.cv,-w/2,-h/2,w,h);c.restore();
  const P=H2.P*k;const map=([x,y])=>{const px=x*k+P-w/2,py=y*k+P-h/2;return[cx+px*Math.cos(rot)-py*Math.sin(rot),top+h/2+px*Math.sin(rot)+py*Math.cos(rot)]};
  return{k,w,h,rot,map,eyes:HEAD.eyes.map(map),topY:map([HEAD.w/2,HEAD.top])[1],cx,bottom:top+h}}
function glasses(c,hd){const [a,b]=hd.eyes;const d=Math.hypot(b[0]-a[0],b[1]-a[1]),ang=Math.atan2(b[1]-a[1],b[0]-a[0]),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
  c.save();c.translate(mx,my);c.rotate(ang);const L=d*.62,Hh=d*.42;c.fillStyle="#0d0d12";c.strokeStyle="#111";c.lineWidth=d*.08;
  [-1,1].forEach(s=>{c.beginPath();c.ellipse(s*d*.5,0,L*.55,Hh*.62,0,0,Math.PI*2);c.fill();c.save();c.clip();c.fillStyle="rgba(255,255,255,.25)";c.beginPath();c.ellipse(s*d*.5-L*.2,-Hh*.25,L*.18,Hh*.12,-.5,0,Math.PI*2);c.fill();c.restore()});
  c.beginPath();c.moveTo(-d*.12,-Hh*.12);c.quadraticCurveTo(0,-Hh*.35,d*.12,-Hh*.12);c.stroke();c.restore()}
function santa(c,hd){const w=hd.w*.66,x=hd.cx,y=hd.topY+hd.h*.2;c.save();c.translate(x,y);c.rotate(hd.rot-.18);
  c.fillStyle="#e11d2a";c.beginPath();c.moveTo(-w/2,0);c.quadraticCurveTo(-w*.1,-w*.85,w*.55,-w*.55);c.quadraticCurveTo(w*.15,-w*.35,w/2,0);c.closePath();c.fill();
  c.fillStyle="#fff";c.beginPath();c.ellipse(0,0,w*.56,w*.13,0,0,Math.PI*2);c.fill();c.beginPath();c.arc(w*.58,-w*.55,w*.11,0,Math.PI*2);c.fill();c.restore()}
function party(c,hd){const w=hd.w*.34,x=hd.cx+hd.w*.1,y=hd.topY+hd.h*.16;const col=rnd(SKIN);c.save();c.translate(x,y);c.rotate(hd.rot+.28);
  c.fillStyle=col;c.beginPath();c.moveTo(-w/2,0);c.lineTo(0,-w*1.25);c.lineTo(w/2,0);c.closePath();c.fill();c.lineWidth=5;c.strokeStyle="#111";c.stroke();
  c.fillStyle="#fff";for(let i=1;i<4;i++){c.beginPath();c.arc((Math.random()-.5)*w*.4,-w*i*.28,w*.07,0,Math.PI*2);c.fill()}
  c.fillStyle="#ffcf33";c.beginPath();c.arc(0,-w*1.28,w*.14,0,Math.PI*2);c.fill();c.restore()}
function crown(c,hd){const w=hd.w*.56,x=hd.cx,y=hd.topY+hd.h*.18;c.save();c.translate(x,y);c.rotate(hd.rot);c.fillStyle="#ffcf33";c.strokeStyle="#111";c.lineWidth=6;
  c.beginPath();c.moveTo(-w/2,0);c.lineTo(-w/2,-w*.38);c.lineTo(-w/4,-w*.16);c.lineTo(0,-w*.5);c.lineTo(w/4,-w*.16);c.lineTo(w/2,-w*.38);c.lineTo(w/2,0);c.closePath();c.fill();c.stroke();
  ["#ff2e63","#08d9d6","#ff2e63"].forEach((col,i)=>{c.fillStyle=col;c.beginPath();c.arc((i-1)*w*.28,-w*.07,w*.06,0,Math.PI*2);c.fill()});c.restore()}
function bubble(c,x,y,w,h,tailX,tailY,fill){c.save();c.fillStyle=fill;c.strokeStyle="#111";c.lineWidth=7;c.beginPath();const r=34;
  c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.lineTo(x+w*.42,y+h);c.lineTo(tailX,tailY);c.lineTo(x+w*.25,y+h);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();c.fill();c.stroke();c.restore()}
function train(c,x,y,s,col){c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=col;c.strokeStyle="#111";c.lineWidth=6;
  c.beginPath();c.moveTo(-90,60);c.lineTo(-90,-40);c.quadraticCurveTo(-90,-80,-40,-80);c.lineTo(40,-80);c.quadraticCurveTo(90,-80,90,-40);c.lineTo(90,60);c.closePath();c.fill();c.stroke();
  c.fillStyle="#bfe6ff";c.beginPath();c.roundRect?c.roundRect(-66,-62,132,58,12):c.rect(-66,-62,132,58);c.fill();c.stroke();
  c.fillStyle="#fff7b0";[-55,55].forEach(px=>{c.beginPath();c.arc(px,28,11,0,Math.PI*2);c.fill();c.stroke()});
  c.strokeStyle="rgba(255,255,255,.9)";c.lineWidth=7;[[-130,-20],[-140,10],[-128,40]].forEach(([a,b])=>{c.beginPath();c.moveTo(a,b);c.lineTo(a-40,b);c.stroke()});c.restore()}

const TPL={
  classic:(c,t)=>{head(c,256,14,350,(Math.random()-.5)*.12);caption(c,t,452,{rot:(Math.random()-.5)*.08,color:rnd(["#fff","#ffcf33","#fff"])})},
  bubble:(c,t)=>{bubble(c,170,18,326,170,215,240,rnd(["#fff","#ffcf33","#7df9ff"]));caption(c,t,103,{x:333,maxW:290,size:56,color:"#111",plain:true});head(c,170,170,330,-.05)},
  shades:(c,t)=>{const hd=head(c,256,14,350,(Math.random()-.5)*.1);glasses(c,hd);caption(c,t,452,{color:"#ffcf33"})},
  hat:(c,t)=>{const hd=head(c,256,70,350,(Math.random()-.5)*.1);xmas()?santa(c,hd):party(c,hd);caption(c,t,458)},
  crown:(c,t)=>{const hd=head(c,256,70,350,0);crown(c,hd);emoji(c,"✨",70,110,60);emoji(c,"✨",450,190,46);caption(c,t,458,{color:"#ffcf33"})},
  metro:(c,t)=>{train(c,360,330,1.05,rnd(["#2ca5dd","#e0292f","#ffd000","#8fd400","#ee7518","#a60084","#005aa9"]));head(c,180,24,300,-.08);caption(c,t,460)},
  cana:(c,t)=>{head(c,200,24,330,-.06);emoji(c,"🍺",395,270,150,.18);caption(c,t,452)},
  love:(c,t)=>{head(c,256,40,360,0);["❤️","💕","❤️"].forEach((e,i)=>emoji(c,e,[70,450,420][i],[90,80,300][i],[64,52,48][i],(i-1)*.3));caption(c,t,456,{color:"#ff5ad1"})},
  lol:(c,t)=>{head(c,256,20,350,(Math.random()<.5?-1:1)*.16);emoji(c,"😂",80,330,80,-.3);emoji(c,"😂",440,110,66,.3);caption(c,t,452,{color:"#ffcf33"})},
  morning:(c,t)=>{emoji(c,"☀️",420,90,110);head(c,230,40,360,-.04);emoji(c,"☕",80,360,76);caption(c,t,456,{color:"#ffcf33"})},
  night:(c,t)=>{head(c,256,40,360,.12);emoji(c,"💤",430,110,80);emoji(c,"🌙",80,90,70);caption(c,t,456,{color:"#b9c7ff"})},
  shock:(c,t)=>{head(c,256,20,350,0);emoji(c,"❗",70,120,90,-.3);emoji(c,"❗",445,120,90,.3);caption(c,t,452,{color:"#ff4d4d"})},
  ok:(c,t)=>{head(c,220,30,350,-.05);emoji(c,"👍",410,300,140,.15);caption(c,t,452,{color:"#2bd37a"})},
  thanks:(c,t)=>{head(c,256,40,360,0);emoji(c,"🙏",420,320,110);emoji(c,"✨",80,100,60);caption(c,t,456)},
  late:(c,t)=>{head(c,256,30,360,.06);emoji(c,"⏰",80,120,90,-.2);emoji(c,"💨",440,330,90);caption(c,t,456,{color:"#ffcf33"})},
};
const CAPKEY={hat:()=>xmas()?"xmas":"party"};
function capFor(k){const C=CAP[LANG]||CAP.es;const key=CAPKEY[k]?CAPKEY[k]():k;return rnd(C[key]||C.classic)}
function generate(){
  if(!HEAD)return;$("selbox").hidden=true;sel=-1;status(T("st_draw"));
  const must=["classic","shades","bubble"],rest=shuffle(Object.keys(TPL).filter(k=>!must.includes(k)));
  const keys=shuffle(must.concat(rest.slice(0,5)));if(xmas()&&!keys.includes("hat"))keys[7]="hat";
  variants=keys.map(k=>({k,text:capFor(k),seed:Math.random()}));
  const g=$("grid");g.innerHTML="";
  variants.forEach((v,i)=>{const cv=document.createElement("canvas");cv.width=512;cv.height=512;g.appendChild(cv);
    setTimeout(()=>{try{draw(v,cv)}catch(e){console.error(e)}if(i===variants.length-1)status(T("st_ready"))},20+i*25);cv.onclick=()=>choose(i)})}
function draw(v,cv){const c=cv.getContext("2d");c.clearRect(0,0,512,512);const r=Math.random;Math.random=mulberry(v.seed*1e9);try{TPL[v.k](c,v.text)}finally{Math.random=r}}
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function choose(i){sel=i;[...$("grid").children].forEach((x,j)=>x.classList.toggle("on",j===i));$("txt").value=variants[i].text;draw(variants[i],$("big"));$("selbox").hidden=false;$("selbox").scrollIntoView({behavior:"smooth",block:"center"})}
function placeholders(){$("grid").innerHTML=Array.from({length:8},()=>'<div class="ph"></div>').join("")}

// ---------------- acciones
$("txt").oninput=()=>{if(sel<0)return;variants[sel].text=$("txt").value.trim()||capFor(variants[sel].k);draw(variants[sel],$("big"));draw(variants[sel],$("grid").children[sel])};
const toBlob=cv=>new Promise(ok=>cv.toBlob(ok,"image/png"));
$("dl").onclick=async()=>{const b=await toBlob($("big"));const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=`${T("zip")}-${sel+1}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
$("share").onclick=async()=>{const b=await toBlob($("big"));const f=new File([b],`${T("zip")}.png`,{type:"image/png"});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]})}catch(e){}}else $("dl").click()};
$("pack").onclick=async()=>{const cvs=[...$("grid").querySelectorAll("canvas")];if(!cvs.length)return;
  const files=await Promise.all(cvs.map(async(cv,i)=>new File([await toBlob(cv)],`${T("zip")}-${i+1}.png`,{type:"image/png"})));
  if(navigator.canShare&&navigator.canShare({files})){try{await navigator.share({files});return}catch(e){}}
  if(window.JSZip){const z=new JSZip();files.forEach(f=>z.file(f.name,f));const b=await z.generateAsync({type:"blob"});const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=`${T("zip")}.zip`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}};
$("cam").onchange=e=>loadFile(e.target.files[0]);
// cámara en directo (funciona en ordenador, tableta y móvil); si no hay permiso, se usa la cámara del sistema
let stream=null,facing="user";
async function openCam(){try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:facing,width:{ideal:1280},height:{ideal:1280}},audio:false});
    const v=$("vid");v.srcObject=stream;v.classList.toggle("back",facing!=="user");$("camov").hidden=false;await v.play().catch(()=>{})}
  catch(e){console.warn("cámara",e);closeCam();$("cam").click()}}
function closeCam(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}$("camov").hidden=true}
$("cambtn").onclick=()=>{if(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)openCam();else $("cam").click()};
$("camx").onclick=closeCam;
$("camflip").onclick=()=>{facing=facing==="user"?"environment":"user";if(stream){stream.getTracks().forEach(t=>t.stop())}openCam()};
$("snap").onclick=()=>{const v=$("vid");if(!v.videoWidth)return;const c=document.createElement("canvas");c.width=v.videoWidth;c.height=v.videoHeight;const x=c.getContext("2d");
  if(facing==="user"){x.translate(c.width,0);x.scale(-1,1)}x.drawImage(v,0,0);closeCam();
  c.toBlob(b=>loadFile(new File([b],"selfie.jpg",{type:"image/jpeg"})),"image/jpeg",.92)};$("gal").onchange=e=>loadFile(e.target.files[0]);
$("newphoto").onclick=()=>{$("step1").hidden=false;$("work").hidden=true;$("cam").value="";$("gal").value="";scrollTo({top:0,behavior:"smooth"})};
$("otro").onclick=generate;
$("mode").onclick=e=>{const b=e.target.closest("button[data-m]");if(!b)return;mode=b.dataset.m;[...$("mode").children].forEach(x=>x.setAttribute("aria-pressed",x===b));
  if(HEAD){variants.forEach((v,i)=>draw(v,$("grid").children[i]));if(sel>=0)draw(variants[sel],$("big"))}};
setTimeout(()=>{seg().catch(()=>{})},1200);
window.__stickers={ok:true,test:f=>loadFile(f)};
})();
