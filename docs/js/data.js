/* Madrid Ahora · capa de datos.
   Los robots publican los datos frescos en la rama «data» del repositorio (sin volver a publicar la web).
   La web los lee de ahí; si no responde, usa la copia que va dentro de la web (data/…). Nunca se queda en blanco. */
(function(){
const RAW="https://raw.githubusercontent.com/madriden1minuto/madriden1minuto.github.io/data/";
function withTimeout(p,ms){return Promise.race([p,new Promise((_,r)=>setTimeout(()=>r(new Error("timeout")),ms))])}
async function j(url){const r=await withTimeout(fetch(url,{cache:"no-store"}),7000);if(!r.ok)throw new Error(url+" "+r.status);const t=await r.text();if(!t.trim())throw new Error(url+" vacío");return JSON.parse(t)}
const ts=d=>Date.parse((d&&d.updated)||"")||0;
window.getData=async function(name){
  const slot=Math.floor(Date.now()/6e4);
  const [fresh,local]=await Promise.allSettled([j(RAW+name+".json?m="+slot),j("data/"+name+".json?m="+slot)]);
  const a=fresh.status==="fulfilled"?fresh.value:null,b=local.status==="fulfilled"?local.value:null;
  if(a&&b)return ts(b)>ts(a)?b:a;
  if(a||b)return a||b;
  throw new Error("sin datos: "+name);
};
})();
