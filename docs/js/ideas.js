/* Madrid Ahora · NADSTROIKA «¿Qué te gustaría ver?»
   Las ideas van a una Google Sheet del canal (Apps Script). Sin URL configurada, el bloque no aparece. */
(function(){
"use strict";
const ENDPOINT=""; // URL /exec del Apps Script «Madrid en 1 Minuto · Ideas»
if(!ENDPOINT)return;
const T={
es:{t:"💡 ¿Qué te gustaría ver en Madrid Ahora?",s:"Cuéntanos tu idea. La leemos y, si se puede, la hacemos.",ph:"Ej.: horarios de piscinas municipales…",b:"Enviar idea",ok:"¡Gracias! 🙌 Tu idea ya está con nosotros.",err:"No se pudo enviar. Inténtalo más tarde.",n:"Sin nombre ni teléfono: solo guardamos el texto."},
en:{t:"💡 What would you like to see on Madrid Ahora?",s:"Tell us your idea. We read them all and build what we can.",ph:"E.g.: public swimming pool hours…",b:"Send idea",ok:"Thanks! 🙌 We've got your idea.",err:"Couldn't send. Please try later.",n:"No name or phone: we only keep the text."},
ru:{t:"💡 Что бы вы хотели видеть в Madrid Ahora?",s:"Напишите идею. Мы читаем всё и делаем, если это возможно.",ph:"Напр.: расписание городских бассейнов…",b:"Отправить идею",ok:"Спасибо! 🙌 Идея у нас.",err:"Не удалось отправить. Попробуйте позже.",n:"Без имени и телефона: сохраняем только текст."},
uk:{t:"💡 Що б ви хотіли бачити в Madrid Ahora?",s:"Напишіть ідею. Ми читаємо все й робимо, якщо це можливо.",ph:"Напр.: розклад міських басейнів…",b:"Надіслати ідею",ok:"Дякуємо! 🙌 Ідея в нас.",err:"Не вдалося надіслати. Спробуйте пізніше.",n:"Без імені й телефону: зберігаємо лише текст."},
ro:{t:"💡 Ce ți-ar plăcea să vezi în Madrid Ahora?",s:"Spune-ne ideea ta. Le citim pe toate și o facem dacă se poate.",ph:"Ex.: programul piscinelor municipale…",b:"Trimite ideea",ok:"Mulțumim! 🙌 Am primit ideea.",err:"Nu s-a putut trimite. Încearcă mai târziu.",n:"Fără nume sau telefon: păstrăm doar textul."},
zh:{t:"💡 你希望在 Madrid Ahora 看到什么？",s:"告诉我们你的想法，我们都会看，能做的就做。",ph:"例如：市立游泳池开放时间…",b:"发送想法",ok:"谢谢！🙌 我们收到了。",err:"发送失败，请稍后再试。",n:"不收集姓名或电话，只保存文字。"}};
const tx=k=>((T[window.LANG]||T.es)[k]);
let sent=false;
function draw(){
  let box=document.getElementById("ideas");
  if(!box){box=document.createElement("section");box.id="ideas";box.className="xcard ideas";const ref=document.querySelector(".stk");if(!ref)return;ref.before(box)}
  const keep=(document.getElementById("ideatxt")||{}).value||"";
  if(sent){box.innerHTML=`<h4>${tx("t")}</h4><p class="ideaok">${tx("ok")}</p>`;return}
  box.innerHTML=`<h4>${tx("t")}</h4><small>${tx("s")}</small><textarea id="ideatxt" maxlength="500" rows="3" placeholder="${tx("ph")}"></textarea><input id="ideaweb" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px"><div class="ideabar"><span class="xnote">${tx("n")}</span><button id="ideabtn">${tx("b")}</button></div>`;
  if(keep)document.getElementById("ideatxt").value=keep;
}
document.addEventListener("click",async e=>{
  if(!e.target.closest||!e.target.closest("#ideabtn"))return;
  const ta=document.getElementById("ideatxt"),v=(ta.value||"").trim();if(v.length<3){ta.focus();return}
  const btn=document.getElementById("ideabtn");btn.disabled=true;
  const view=(document.querySelector('[role=tab][aria-selected=true]')||{}).dataset?.v||"";
  try{await fetch(ENDPOINT,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({idea:v,lang:window.LANG,sec:view,web:document.getElementById("ideaweb").value})});sent=true;draw()}
  catch(_){btn.disabled=false;btn.textContent=tx("err")}
});
document.addEventListener("langchange",()=>{try{draw()}catch(e){}});
function start(){try{draw()}catch(e){console.error(e);window.__errores=(window.__errores||[]).concat("ideas")}}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
