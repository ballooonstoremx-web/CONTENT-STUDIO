/* ================= Fase 2 · Biblioteca confiable, investigación con evidencia e inteligencia de contenido (2 dic 2026) =================
   Reglas: nada se inventa. Cada hallazgo dice si está COMPROBADO (dato con fuente y fecha) o es una HIPÓTESIS.
   Solo se proponen productos que existen en el catálogo importado de Shopify. Nada se publica desde aquí. */

/* ---------- Biblioteca: HEIC por extensión, huella SHA-256, sin duplicados y aviso de archivos grandes ---------- */
const MAX_CLOUD=20*1024*1024;
const isHeicName=n=>/\.(heic|heif)$/i.test(n||"");
/* Completa huella y medidas de una foto ya guardada (fotos subidas antes desde Biblioteca). El archivo no se toca. */
async function ensureMediaMeta(m){if(!m||!/^image\//.test(m.mime||"image/"))return false;let ch=false;
  if(!m.w&&m.width){m.w=m.width;m.h=m.height;ch=true}
  if(!m.sha256||!m.w){let b=null;try{b=await Store.getBlob(m.ref)}catch(e){}
    if(b){if(!m.sha256){m.sha256=await sha256Hex(b);ch=true}
      if(!m.w){try{const bm=await createImageBitmap(b);m.w=bm.width;m.h=bm.height;if(bm.close)bm.close();ch=true}catch(e){}}}}
  if(ch)await Store.save("media",m);return ch}
uploadFiles=async function(files){
  const ok=[];for(let f of files){if(!/^(image|video)\//.test(f.type||"")){if(isHeicName(f.name))f=new File([f],f.name,{type:"image/heic",lastModified:f.lastModified});else continue}ok.push(f)}
  if(ok.length<files.length)toast("Solo se aceptan fotos y videos");
  const box=$("#upl");let done=0,dup=0,local=0;
  for(const f of ok){if(box)box.textContent=`Subiendo ${done+dup+1} de ${ok.length}: ${f.name}`;
    try{const sha=await sha256Hex(f).catch(()=>"");const twin=sha&&S.media.find(m=>m.sha256===sha);
      if(twin){dup++;toast(`${f.name} ya estaba en la Biblioteca (${twin.name}): no se duplicó`);continue}
      const tmp=URL.createObjectURL(f);const meta=await probe(f,tmp);URL.revokeObjectURL(tmp);
      const ref=await Store.putBlob(f);if(ref.localOnly)local++;
      const m={id:uid(),name:f.name,mime:f.type,size:f.size,tags:[],ref,sha256:sha,createdAt:new Date().toISOString(),...meta};if(m.width&&!m.w){m.w=m.width;m.h=m.height}
      await Store.save("media",m);S.media.push(m);done++}
    catch(e){toast("No se subió "+f.name+": "+(e.message||e.code||e))}}
  toast(`${done} archivo(s) guardado(s)${dup?` · ${dup} repetido(s) sin duplicar`:""}${local?` · ${local} de más de 20 MB quedó solo en este navegador`:""}`);if((location.hash||"#panel")==="#biblioteca")route()};

/* ---------- Comprobado vs. hipótesis ---------- */
const EV={ok:["Comprobado","s-terminado"],pub:["Dato público anotado","s-idea"],hip:["Hipótesis","s-revision"]};
const evChip=k=>`<span class="chip ${EV[k][1]}" title="${k==="ok"?"Dato medido con fuente y fecha":k==="pub"?"Cifra vista en una publicación pública y anotada a mano con su fuente":"Sin datos suficientes: probarlo antes de darlo por cierto"}">${EV[k][0]}</span>`;

/* ---------- Banco de 21 estructuras de hooks (redacción propia; {producto} solo del catálogo real) ---------- */
const HOOK_STRUCT=[
 {n:1,id:"error",name:"Error común",fam:"Afirmación",tpl:"El error que más vemos al usar {producto}",use:"Educar; muestra el error y la solución con material real."},
 {n:2,id:"antes",name:"Antes y después",fam:"Afirmación",tpl:"{ocasion}: así estaba el espacio y así quedó",use:"Inspirar; mismo encuadre, espacio vacío y decorado."},
 {n:3,id:"pregunta",name:"Pregunta directa",fam:"Pregunta",tpl:"¿Sabes qué globos combinan mejor con {producto}?",use:"Atraer; respóndela en los primeros segundos."},
 {n:4,id:"si",name:"Condicional",fam:"Condicional (Si…)",tpl:"Si decoras {ocasion}, guarda esta idea",use:"Segmentar al público correcto desde la primera frase."},
 {n:5,id:"mito",name:"Mito y realidad",fam:"Contraste",tpl:"Lo que casi nadie sabe de {producto}",use:"Educar; el dato debe estar en la ficha del producto."},
 {n:6,id:"lista",name:"Lista numerada",fam:"Afirmación",tpl:"3 formas de usar {producto} en {ocasion}",use:"Carrusel o Reel con una idea por toma."},
 {n:7,id:"pasos",name:"Paso a paso",fam:"Afirmación",tpl:"Cómo armar un arreglo con {producto}, paso a paso",use:"Tutorial grabado con producto real."},
 {n:8,id:"resultado",name:"Resultado primero",fam:"Afirmación",tpl:"Así queda {producto} montado; te enseño cómo",use:"Muestra el final en el segundo 1 y luego el proceso."},
 {n:9,id:"cliente",name:"Pregunta de una clienta",fam:"Pregunta",tpl:"Nos preguntaron: «{pregunta}»",use:"Solo con una pregunta real registrada."},
 {n:10,id:"compara",name:"Comparación",fam:"Contraste",tpl:"{producto} o {producto2}: cuál conviene para {ocasion}",use:"Dos productos reales del catálogo; sin precios."},
 {n:11,id:"detras",name:"Detrás de cámaras",fam:"Afirmación",tpl:"Así preparamos un pedido de {producto}",use:"Bodega y empaque reales."},
 {n:12,id:"nuevo",name:"Novedad en el catálogo",fam:"Anuncio",tpl:"Ya está en nuestro catálogo: {producto}",use:"Solo si el producto está en el catálogo; nunca hablar de existencias."},
 {n:13,id:"pov",name:"Punto de vista",fam:"POV",tpl:"POV: te piden {ocasion} para mañana",use:"Tono espontáneo; el producto manda."},
 {n:14,id:"truco",name:"Truco que ahorra tiempo",fam:"Afirmación",tpl:"El truco que usamos para montar {producto} más rápido",use:"El truco debe probarse en video real."},
 {n:15,id:"check",name:"Lista de revisión",fam:"Condicional (Si…)",tpl:"Antes de tu próxima {ocasion}, revisa esto",use:"Carrusel guardable."},
 {n:16,id:"reventa",name:"Para revender",fam:"Condicional (Si…)",tpl:"Si vendes globos, {producto} se presta para {ocasion}",use:"Dirigido a tiendas y revendedores; sin precios."},
 {n:17,id:"detalle",name:"Detalle que nadie ve",fam:"Contraste",tpl:"Un detalle de {producto} en el que casi nadie se fija",use:"Primer plano real del producto."},
 {n:18,id:"guarda",name:"Pide guardar",fam:"Afirmación",tpl:"Guarda esto para tu próxima {ocasion}",use:"Cierre o portada de carrusel útil."},
 {n:19,id:"comenta",name:"Invita a comentar",fam:"Pide comentar",tpl:"¿Para qué evento usarías {producto}? Te leemos",use:"Pregunta abierta; en tus datos pedir comentarios rinde poco, úsalo poco."},
 {n:20,id:"reto",name:"Reto con tiempo real",fam:"Afirmación",tpl:"Montamos {producto} en {minutos} minutos",use:"Solo con el tiempo medido en el video."},
 {n:21,id:"temporada",name:"Temporada",fam:"Anuncio",tpl:"Ideas para {ocasion} con {producto}",use:"Fechas clave de México; productos del catálogo."}];
const HOOK_FILL=(h,{p,p2,oc,q,min})=>h.tpl.replace("{producto2}",p2?p2.title:"[elige un segundo producto del catálogo]").replace("{producto}",p?p.title:"[elige un producto del catálogo]")
  .replace("{ocasion}",oc||"tu próximo evento").replace("{pregunta}",q||"[pregunta real de una clienta]").replace("{minutos}",min||"[minutos medidos]");
const HOOK_NEEDS=h=>({cliente:"Una pregunta real registrada",compara:"Dos productos reales del catálogo",reto:"El tiempo medido en el video",mito:"El dato en la ficha del producto",truco:"Probar el truco en video real",nuevo:"Confirmar que el producto sigue en el catálogo"}[h.id]||"");
/* Qué dicen tus Reels de cada familia de hook (retención a 3 s medida por Metricool) */
function hookFamilyStats(){const sn=latestSnap();const reels=contentsOf(sn).filter(c=>c.kind==="reel"&&c.reach>0);const base=med(reels.map(c=>c.viewRate));
  const g={};groupStats(reels,hookType).forEach(x=>g[x.key]=x);return{g,base,sn}}
function hookStructHTML(){const{g,base,sn}=hookFamilyStats();const cats=[...S.catalog].sort((a,b)=>a.title.localeCompare(b.title,"es"));
  return`<section class="panel" id="hk_bank" style="margin-top:18px"><div class="row" style="justify-content:space-between;align-items:end"><div><div class="eyebrow">21 estructuras adaptables</div><h2>Banco de estructuras de hooks</h2>
   <p class="src" style="max-width:70ch">Elige un producto real y una ocasión: cada estructura se llena con ese producto. «Comprobado» solo cuando tus Reels con ese tipo de arranque tienen datos de Metricool (3 o más); si no, es una hipótesis para probar.</p></div></div>
   <div class="row flt" style="margin:10px 0"><select id="hk_p" aria-label="Producto"><option value="">Producto del catálogo…</option>${cats.map(p=>`<option value="${esc(p.id)}">${esc(p.title)}</option>`).join("")}</select>
    <select id="hk_p2" aria-label="Segundo producto"><option value="">Segundo producto (comparación)…</option>${cats.map(p=>`<option value="${esc(p.id)}">${esc(p.title)}</option>`).join("")}</select>
    <select id="hk_oc" aria-label="Ocasión"><option value="">Ocasión…</option>${optList(OCCASIONS,"")}</select></div>
   ${cats.length?"":`<p class="warn">Importa el catálogo para llenar las estructuras con productos reales.</p>`}
   <div class="bank" id="hk_list">${HOOK_STRUCT.map(h=>{const s=g[h.fam];const ok=s&&s.n>=3&&s.viewRate!=null;
     return`<article class="icard" data-hk="${h.id}"><div class="row" style="justify-content:space-between"><span class="chip">${h.n}. ${esc(h.name)}</span>${evChip(ok?"ok":"hip")}</div>
      <div class="hook" data-hkt>${esc(HOOK_FILL(h,{}))}</div><p class="src" style="margin:0">${esc(h.use)}</p>
      <p class="src" style="margin:0">${ok?`Tus Reels tipo «${esc(h.fam)}»: retención a 3 s ${pct(s.viewRate)} (mediana de ${s.n}; cuenta: ${pct(base)}) · Metricool ${esc(fmtDT(sn.fetchedAt))}`:`Sin datos suficientes de tus Reels tipo «${esc(h.fam)}».`}</p>
      ${HOOK_NEEDS(h)?`<p class="src" style="margin:0"><b>Requiere:</b> ${esc(HOOK_NEEDS(h))}</p>`:""}<div class="row"><button type="button" data-hksave="${h.id}">Guardar como idea</button></div></article>`}).join("")}</div></section>`}
function bindHookStruct(main){const box=$("#hk_bank",main);if(!box)return;const cur=()=>({p:catById($("#hk_p",box).value),p2:catById($("#hk_p2",box).value),oc:$("#hk_oc",box).value});
  const paint=()=>{const c=cur();$$("[data-hk]",box).forEach(el=>{const h=HOOK_STRUCT.find(x=>x.id===el.dataset.hk);$("[data-hkt]",el).textContent=HOOK_FILL(h,c)})};
  ["hk_p","hk_p2","hk_oc"].forEach(id=>$("#"+id,box).onchange=paint);
  $$("[data-hksave]",box).forEach(b=>b.onclick=async()=>{const h=HOOK_STRUCT.find(x=>x.id===b.dataset.hksave);const c=cur();if(!c.p){toast("Elige primero un producto real del catálogo");return}
    if(h.id==="compara"&&!c.p2){toast("Elige el segundo producto del catálogo");return}
    const{g}=hookFamilyStats();const s=g[h.fam];const ok=s&&s.n>=3&&s.viewRate!=null;
    const idea={id:uid(),hook:HOOK_FILL(h,c),objective:"educar",audience:"decoradoras",format:"reel",productId:c.p.id,topic:c.oc||"",script:"",shots:"",cta:"",
      why:`Estructura «${h.name}»: ${h.use}`,evidence:ok?`Tus Reels con arranque tipo «${h.fam}»: retención a 3 s ${pct(s.viewRate)} (mediana de ${s.n} Reels, Metricool).`:"",
      missing:[ok?"":"Hipótesis: esta estructura no está probada con tus datos.",HOOK_NEEDS(h)].filter(Boolean).join(" "),hookStructure:h.id,evidenceLevel:ok?"comprobado":"hipotesis",
      refs:[],status:"nueva",priority:"media",source:"Banco de estructuras de hooks",createdAt:nowISO()};
    await saveDoc("ideabank",idea);toast("Idea guardada en el banco como «Nueva»");route()})}

/* ---------- Preguntas reales de clientes → ideas ---------- */
const QCHAN=[["whatsapp","WhatsApp"],["dm","Mensaje directo"],["comentario","Comentario"],["tienda","En tienda"],["correo","Correo"],["otro","Otro"]];
const normQ=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z0-9ñ ]+/g," ").replace(/\s+/g," ").trim();
const questions=()=>S.ideabank.filter(x=>x.question&&x.question.text);
function questionsHTML(){const qs=questions();const by={};qs.forEach(x=>{const k=normQ(x.question.text);(by[k]=by[k]||[]).push(x)});
  return`<section class="panel" id="q_box" style="margin-top:18px"><div class="eyebrow">Ideas basadas en preguntas reales</div><h2>Preguntas de clientes</h2>
   <p class="src" style="max-width:70ch">Anota preguntas que de verdad te hicieron (WhatsApp, mensajes, comentarios, tienda). Cada una se guarda con su canal y fecha y se convierte en una idea «Comprobada» como necesidad real; el contenido de la respuesta debe salir de la ficha del producto.</p>
   <form id="q_form" class="grid" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr));margin-top:8px;align-items:end">
    <label style="grid-column:1/-1">Pregunta, tal como la hicieron<input name="q" required placeholder="Ej.: ¿cuántos globos necesito para un arco de 3 metros?"></label>
    <label>Canal<select name="ch">${optList(QCHAN,"whatsapp")}</select></label><label>Fecha<input type="date" name="d" value="${today()}"></label>
    <label>Quién pregunta<select name="aud">${optList(AUDS,"decoradoras")}</select></label>
    <label>Producto relacionado<select name="p"><option value="">— Ninguno —</option>${[...S.catalog].sort((a,b)=>a.title.localeCompare(b.title,"es")).map(p=>`<option value="${esc(p.id)}">${esc(p.title)}</option>`).join("")}</select></label>
    <button class="primary" type="submit">Guardar pregunta e idea</button></form>
   ${Object.keys(by).length?`<div class="list" style="margin-top:12px">${Object.values(by).sort((a,b)=>b.length-a.length).map(arr=>{const x=arr[0];return`<div class="idea"><div><b>«${esc(x.question.text)}»</b><div class="src">${arr.length>1?`Preguntada ${arr.length} veces · `:""}${esc(label(QCHAN,x.question.channel))} · ${esc(fmtDT(x.question.date))} · ${esc(label(IDEA_ST,x.status))}</div></div>${evChip("ok")}</div>`}).join("")}</div>`:`<p class="src">Todavía no hay preguntas registradas.</p>`}</section>`}
function bindQuestions(main){const f=$("#q_form",main);if(!f)return;f.onsubmit=async e=>{e.preventDefault();const q=fv(f,"q");if(q.length<6){toast("Escribe la pregunta completa");return}
  const p=catById(fv(f,"p"));const same=questions().filter(x=>normQ(x.question.text)===normQ(q)).length;
  await saveDoc("ideabank",{id:uid(),hook:`Nos preguntaron: «${q}»`,objective:"educar",audience:fv(f,"aud"),format:"reel",productId:p?p.id:"",topic:q,script:"",shots:"",cta:"",
    why:`Pregunta real de ${label(AUDS,fv(f,"aud"))} por ${label(QCHAN,fv(f,"ch"))}${same?` (ya registrada ${same} vez/veces antes)`:""}.`,
    evidence:`Pregunta registrada el ${fv(f,"d")} (${label(QCHAN,fv(f,"ch"))}).`,missing:"La respuesta debe salir de la ficha del producto o de tu experiencia; no inventes medidas ni cantidades.",
    question:{text:q,channel:fv(f,"ch"),date:fv(f,"d"),audience:fv(f,"aud")},hookStructure:"cliente",evidenceLevel:"comprobado",refs:[],status:"nueva",priority:same?"alta":"media",source:"Pregunta real de cliente",createdAt:nowISO()});
  toast(same?"Pregunta repetida: la idea queda con prioridad alta":"Pregunta guardada como idea");route()}}

/* ---------- Repetir / mejorar / dejar de publicar (solo con datos reales de Metricool) ---------- */
function contentVerdicts(sn){const cs=contentsOf(sn).filter(c=>c.reach>0);if(cs.length<6)return{cs,rows:[]};const baseR=med(cs.map(c=>c.reach)),baseI=med(cs.map(iRate));const rows=[];
  const dims=[["Formato",c=>c.format],["Tema",themesOf],["Tipo de hook",c=>c.kind==="reel"?hookType(c):null],["Horario",c=>{const h=hourOf(c);const b=BUCKETS.find(([,a,z])=>h>=a&&h<z);return b?b[0]:null}]];
  for(const[dim,fn]of dims)for(const g of groupStats(cs,fn)){if(g.key==="Sin clasificar"||g.key==="Sin texto")continue;const rR=baseR?g.reach/baseR:null,rI=baseI&&g.rate!=null?g.rate/baseI:null;
    let v="mejorar";if(g.n<3)v="datos";else if(rR>=1.25&&(rI==null||rI>=0.9))v="repetir";else if(rR<=0.6&&(rI==null||rI<1))v="dejar";
    rows.push({dim,key:g.key,n:g.n,reach:g.reach,rate:g.rate,rR,rI,v,ev:[...g.items].sort((a,b)=>b.reach-a.reach).slice(0,2).map(c=>evid(c))})}
  return{cs,rows,baseR,baseI}}
const VERD={repetir:["Repetir","s-terminado"],mejorar:["Mejorar","s-idea"],dejar:["Dejar de publicar (o replantear)","s-revision"],datos:["Faltan datos","s-borrador"]};
function verdictsHTML(){const sn=latestSnap();const r=contentVerdicts(sn);
  if(!r.rows.length)return`<section class="panel" id="vd_box" style="margin-top:18px"><h2>Qué repetir, mejorar o dejar</h2><p class="src">Hacen falta al menos 6 publicaciones con alcance en los datos de Metricool. Actualiza «Mis resultados».</p></section>`;
  const order=["repetir","mejorar","dejar","datos"];
  return`<section class="panel" id="vd_box" style="margin-top:18px"><div class="eyebrow">Con datos reales de Metricool · ${esc(fmtDT(sn.fetchedAt))} · ${r.cs.length} publicaciones</div><h2>Qué repetir, mejorar o dejar</h2>
   <p class="src" style="max-width:75ch">Regla: <b>Repetir</b> si el grupo tiene 3 o más piezas con alcance mediano ≥ 1.25 veces el de tu cuenta (${nf(r.baseR)}) sin perder interacción. <b>Dejar o replantear</b> si queda en 0.6 veces o menos y con menos interacción. El resto, <b>Mejorar</b>. Con menos de 3 piezas: faltan datos (hipótesis). No se relaciona con ventas: Metricool no lo mide por publicación.</p>
   ${order.map(v=>{const rs=r.rows.filter(x=>x.v===v);if(!rs.length)return"";return`<h3 style="margin-top:12px"><span class="chip ${VERD[v][1]}">${VERD[v][0]}</span></h3><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Grupo</th><th>Piezas</th><th>Alcance mediano</th><th>vs. tu cuenta</th><th>Interacción</th><th>Evidencia</th></tr></thead><tbody>
    ${rs.sort((a,b)=>(b.rR||0)-(a.rR||0)).map(x=>`<tr><td><b>${esc(x.dim)}:</b> ${esc(x.key)}</td><td class="n">${x.n}</td><td class="n">${nf(x.reach)}</td><td class="n">${x.rR!=null?nf(x.rR)+"×":"—"}</td><td class="n">${pct(x.rate)}</td><td>${x.ev.map(e=>`${linkA(e.url,"ver")}`).join(" · ")} ${evChip(x.n>=3?"ok":"hip")}</td></tr>`).join("")}</tbody></table></div>`}).join("")}</section>`}

/* ---------- Competencia: patrones de hooks con evidencia (sin copiar textos) ---------- */
function compHookPatterns(){const rows=[];
  for(const c of S.competitors){const items=(c.metricool&&c.metricool.items)||[];const m=med(items.map(p=>p.interactions||0));
    items.forEach(p=>rows.push({acct:"@"+c.handle,fam:hookType({caption:p.caption}),url:p.url,date:p.date,kind:p.kind,mult:m?(p.interactions||0)/m:null,lvl:"ok",src:`Metricool · ${fmtDT(c.metricool.fetchedAt)}`}));
    (c.observations||[]).filter(o=>o.hook).forEach(o=>rows.push({acct:"@"+c.handle,fam:hookType({caption:o.hook}),url:o.url,date:o.date,kind:o.format,mult:null,lvl:o.metrics?"pub":"hip",src:o.metrics?`${o.metricsSource||"Observación"} · ${fmtDT(o.date)}`:"Observación sin métricas"}))}
  const g={};rows.forEach(r=>{if(r.fam==="Sin texto")return;(g[r.fam]=g[r.fam]||[]).push(r)});
  return Object.entries(g).map(([fam,rs])=>{const ms=rs.map(r=>r.mult).filter(x=>x!=null);const accts=[...new Set(rs.map(r=>r.acct))];
    return{fam,n:rs.length,accts,medMult:ms.length?med(ms):null,lvl:ms.length>=3&&accts.length>=2?"ok":rs.some(r=>r.lvl!=="hip")?"pub":"hip",ex:[...rs].sort((a,b)=>(b.mult||0)-(a.mult||0)).slice(0,3)}}).sort((a,b)=>(b.medMult||0)-(a.medMult||0)||b.n-a.n)}
function compPatternsHTML(){const ps=compHookPatterns();const fresh=S.competitors.filter(c=>c.metricool).map(c=>c.metricool.fetchedAt).sort().pop();
  return`<section class="panel" id="cp_pat" style="margin-top:16px"><div class="eyebrow">Investigación de competencia · ${fresh?`datos de Metricool del ${esc(fmtDT(fresh))}`:"sin datos de Metricool"}</div><h2>Patrones de hooks de la competencia</h2>
   <p class="src" style="max-width:75ch">Se agrupan por <b>tipo de arranque</b>, no por texto: sirven para entender qué mecánica funciona, nunca para copiar. «Comprobado» = 3 o más piezas medidas por Metricool en 2 o más cuentas (múltiplo = interacciones ÷ mediana de esa cuenta). «Dato público anotado» = cifra vista y registrada a mano con su fuente. Lo demás es hipótesis.</p>
   ${ps.length?`<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Tipo de hook</th><th>Piezas</th><th>Cuentas</th><th>Múltiplo mediano</th><th>Nivel</th><th>Referencias</th><th></th></tr></thead><tbody>
    ${ps.map(p=>`<tr><td><b>${esc(p.fam)}</b></td><td class="n">${p.n}</td><td>${esc(p.accts.join(", "))}</td><td class="n">${p.medMult!=null?nf(p.medMult)+"×":"—"}</td><td>${evChip(p.lvl)}</td>
     <td>${p.ex.map(r=>`${linkA(r.url,r.acct+" · "+fmtDT(r.date))}`).join("<br>")}</td><td><button type="button" data-cpidea="${esc(p.fam)}">Idea para Balloon Store</button></td></tr>`).join("")}</tbody></table></div>`
    :`<p class="src">Sin datos todavía. Pulsa «Importar desde Metricool» (requiere competidores configurados en Metricool) o registra observaciones con su enlace, fecha y hook.</p>`}</section>`}
function bindCompPatterns(main){$$("[data-cpidea]",main).forEach(b=>b.onclick=()=>{const p=compHookPatterns().find(x=>x.fam===b.dataset.cpidea);if(!p)return;
  const st=HOOK_STRUCT.filter(h=>h.fam===p.fam).map(h=>h.name).join(", ");
  ideaForm(null,{hook:"",topic:"",format:"reel",refs:p.ex.map(r=>({kind:"competencia",label:`${r.acct} · ${fmtDT(r.date)}`,url:r.url})),
    why:`Patrón de la competencia: arranque tipo «${p.fam}»${st?` (estructuras del banco: ${st})`:""}. Escribe un hook propio con un producto real.`,
    evidence:p.medMult!=null?`${p.n} piezas de ${p.accts.join(", ")}; múltiplo mediano ${nf(p.medMult)}× sobre la mediana de cada cuenta (Metricool).`:`${p.n} referencia(s) anotadas.`,
    missing:p.lvl==="ok"?"No comprobado todavía con tu propia cuenta.":"Hipótesis: el patrón no tiene métricas suficientes.",evidenceLevel:p.lvl==="ok"?"comprobado":"hipotesis"})})}

/* ---------- Integración en las pantallas existentes (no se duplican funciones) ---------- */
{const prevBanco=VIEWS.banco;VIEWS.banco=main=>{prevBanco(main);main.insertAdjacentHTML("beforeend",questionsHTML()+hookStructHTML());bindQuestions(main);bindHookStruct(main);
  $$(".icard",main).forEach(card=>{const b=$("[data-bed]",card);const x=b&&S.ideabank.find(i=>i.id===b.dataset.bed);if(x&&x.evidenceLevel){const row=$(".row",card);if(row)row.insertAdjacentHTML("beforeend",evChip(x.evidenceLevel==="comprobado"?"ok":"hip"))}})}}
{const prevDx=VIEWS.diagnostico;VIEWS.diagnostico=main=>{prevDx(main);main.insertAdjacentHTML("beforeend",verdictsHTML())}}
{const prevCp=VIEWS.competencia;VIEWS.competencia=main=>{prevCp(main);main.insertAdjacentHTML("beforeend",compPatternsHTML());bindCompPatterns(main)}}

/* ================= Meta de crecimiento: +1,000 seguidores netos (16–31 dic 2026) =================
   Solo lectura de datos que Content HQ ya guarda de Metricool (instantáneas diarias «ig-AAAA-MM-DD»): no se inventa nada.
   Configuración en settings «meta-seguidores» (sin colección nueva). Se actualiza con «Actualizar desde Metricool». */
const GOAL_DEF={id:"meta-seguidores",kind:"growthGoal",target:1000,start:"2026-12-16",end:"2026-12-31",plan:{reels:3,posts:1}};
const growthGoal=()=>({...GOAL_DEF,...(S.settings.find(s=>s.id==="meta-seguidores")||{})});
const igSnaps=()=>[...S.metrics].filter(m=>m.network==="instagram").sort((a,b)=>String(a.fetchedAt).localeCompare(String(b.fetchedAt)));
function growthDaily(){const days={};for(const sn of igSnaps())for(const d of(sn.daily||[])){const k=String(d.date).slice(0,10);if(k)days[k]={...(days[k]||{}),...Object.fromEntries(Object.entries(d).filter(([,v])=>v!=null))}}
  return Object.entries(days).map(([date,d])=>({...d,date})).sort((a,b)=>a.date.localeCompare(b.date))}
/* Resultado de una pieza a las 24 y 72 h: la primera instantánea tomada al menos 24/72 h después de publicarse */
function pieceAt(c,hours){const t=new Date(c.date).getTime()+hours*36e5;for(const sn of igSnaps()){if(new Date(sn.fetchedAt).getTime()<t)continue;
  const f=[...(sn.reels||[]),...(sn.posts||[])].find(x=>x.url===c.url);if(f)return{reach:f.reach,views:f.views,saves:f.saves,shares:f.shares,at:sn.fetchedAt}}return null}
function growthModel(){const g=growthGoal(),daily=growthDaily(),t=today();const withF=daily.filter(d=>d.followers!=null);
  const before=withF.filter(d=>d.date<g.start).pop(),last=withF[withF.length-1]||null;const base=g.base??(before?before.followers:null);
  const inRange=daily.filter(d=>d.date>=g.start&&d.date<=g.end);const gained=inRange.reduce((s,d)=>s+(d.gained||0),0),lost=inRange.reduce((s,d)=>s+(d.lost||0),0);
  const net=base!=null&&last&&last.date>=g.start?last.followers-base:gained-lost;
  const daysLeft=Math.max(0,daysBetween(t>g.start?t:g.start,g.end)+1);const need=Math.max(0,g.target-net);
  const last7=daily.filter(d=>d.date>addD(t,-8)&&d.gained!=null);const pace7=last7.length?last7.reduce((s,d)=>s+(d.gained||0)-(d.lost||0),0)/last7.length:null;
  const sn=latestSnap();const pieces=contentsOf(sn).filter(c=>String(c.date).slice(0,10)>=g.start&&String(c.date).slice(0,10)<=g.end);
  const elapsed=t<g.start?0:Math.min(daysBetween(g.start,t)+1,daysBetween(g.start,g.end)+1);
  const stale=last?daysBetween(last.date,t):null;
  return{g,base,last,net,gained,lost,need,daysLeft,perDay:daysLeft?need/daysLeft:null,pace7,daily:inRange.length?inRange:daily.slice(-14),
    reels:pieces.filter(c=>c.kind==="reel"),posts:pieces.filter(c=>c.kind!=="reel"),planReels:elapsed*g.plan.reels,planPosts:elapsed*g.plan.posts,
    totalReels:(daysBetween(g.start,g.end)+1)*g.plan.reels,totalPosts:(daysBetween(g.start,g.end)+1)*g.plan.posts,pieces,stale,sn}}
function growthCardHTML(){const m=growthModel();const pctv=m.net!=null?Math.max(0,Math.min(100,m.net/m.g.target*100)):0;
  return`<a class="panel" href="#crecimiento" id="gr_card" style="display:block;text-decoration:none;color:inherit;margin-bottom:14px"><div class="eyebrow">Meta +${nf(m.g.target)} seguidores · ${fmtShort(m.g.start)}–${fmtShort(m.g.end)}</div>
   <div class="row" style="justify-content:space-between;align-items:baseline"><b style="font-size:1.8rem">${m.net!=null?(m.net>=0?"+":"")+nf(m.net):"—"}</b><span class="src">faltan ${nf(m.need)} · ${m.perDay!=null?nf(Math.ceil(m.perDay))+"/día":"—"}</span></div>
   <div class="prog" style="margin-top:6px"><div style="width:${pctv}%;background:var(--pink)"></div></div>${m.stale!=null&&m.stale>2?`<p class="err" style="margin:8px 0 0;padding:6px 10px">Metricool no tiene seguidores desde el ${fmtShort(m.last.date)}.</p>`:""}</a>`}
VIEWS.crecimiento=main=>{const m=growthModel();const f=n=>n==null?"—":nf(n);
  const row=c=>{const a=pieceAt(c,24),b=pieceAt(c,72);return`<tr><td>${linkA(c.url,(c.kind==="reel"?"Reel":fmtOf(c))+" · "+fmtDT(c.date))}<br><span class="src">${esc(firstLine(c.caption).slice(0,60))}</span></td>
    <td class="n">${a?f(a.reach):"—"}</td><td class="n">${a?f((a.saves||0)+(a.shares||0)):"—"}</td><td class="n">${b?f(b.reach):"—"}</td><td class="n">${b?f((b.saves||0)+(b.shares||0)):"—"}</td><td class="n">${f(c.reach)}</td></tr>`};
  const win=[...m.pieces].sort((a,b)=>b.reach-a.reach).slice(0,3);const vd=contentVerdicts(m.sn).rows||[];
  const rep=vd.filter(x=>x.v==="repetir").sort((a,b)=>(b.rR||0)-(a.rR||0)).slice(0,2),stop=vd.filter(x=>x.v==="dejar").slice(0,2);
  main.innerHTML=head("Crecimiento","Meta: +"+nf(m.g.target)+" seguidores netos entre el "+fmtShort(m.g.start)+" y el "+fmtShort(m.g.end)+". Datos de Metricool; nada se estima.",`<button id="gr_mc" class="primary">Actualizar desde Metricool</button>`)+`<p class="src" id="gr_mc_st"></p>
  ${m.stale!=null&&m.stale>2?`<div class="err" style="margin-bottom:12px"><b>Metricool no tiene datos de seguidores desde el ${esc(fmtDT(m.last.date))}.</b> Revisa en Metricool que la cuenta de Instagram siga conectada (Configuración › Conexiones). Hasta entonces, el avance no se puede medir.</div>`:""}
  <div class="kpis">${ring(Math.max(0,m.net||0),m.g.target,BRAND.colors.pink,m.net!=null?(m.net>=0?"+":"")+nf(m.net):"—","seguidores netos")}${ring(m.need,m.g.target,BRAND.colors.yellow,nf(m.need),"faltan para la meta")}
   ${ring(m.pace7!=null?Math.max(0,m.pace7):0,Math.max(1,m.perDay||1),BRAND.colors.blue,m.pace7!=null?nf(Math.round(m.pace7*10)/10):"—","netos/día (últimos 7)")}${ring(m.perDay||0,Math.max(1,m.perDay||1),BRAND.colors.navy,m.perDay!=null?nf(Math.ceil(m.perDay)):"—","netos/día necesarios")}
   ${ring(m.reels.length,Math.max(1,m.planReels),BRAND.colors.green,`${m.reels.length}/${m.planReels}`,"Reels publicados / previstos")}${ring(m.posts.length,Math.max(1,m.planPosts),BRAND.colors.green,`${m.posts.length}/${m.planPosts}`,"posts publicados / previstos")}</div>
  <p class="src">Base: ${m.base!=null?nf(m.base)+" seguidores (último dato antes del "+fmtShort(m.g.start)+")":"sin dato de seguidores antes del inicio"} · último dato: ${m.last?nf(m.last.followers)+" el "+fmtDT(m.last.date):"—"} · ganados ${nf(m.gained)}, perdidos ${nf(m.lost)} en el periodo. Plan total: ${m.totalReels} Reels y ${m.totalPosts} posts.</p>
  <section class="panel" style="margin-top:14px"><h2>Evolución diaria</h2><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Día</th><th>Seguidores</th><th>Ganados</th><th>Perdidos</th><th>Alcance de la cuenta</th></tr></thead><tbody>
   ${m.daily.map(d=>`<tr><td>${fmtShort(d.date)}</td><td class="n">${f(d.followers)}</td><td class="n">${f(d.gained)}</td><td class="n">${f(d.lost)}</td><td class="n">${f(d.reach)}</td></tr>`).join("")||`<tr><td colspan="5" class="src">Sin datos.</td></tr>`}</tbody></table></div>
   <p class="src">Visitas al perfil: Metricool ya no ofrece esta métrica. Seguidores por Reel: Metricool no los reporta; solo los publica por post del feed.</p></section>
  <section class="panel" style="margin-top:14px"><h2>Resultados por pieza</h2><p class="src">24 h y 72 h = primera actualización de Metricool tomada al menos 24 o 72 horas después de publicar. Si no se actualizó a tiempo, queda «—».</p>
   <div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Pieza</th><th>Alcance 24 h</th><th>Guard.+comp. 24 h</th><th>Alcance 72 h</th><th>Guard.+comp. 72 h</th><th>Alcance hoy</th></tr></thead><tbody>${m.pieces.map(row).join("")||`<tr><td colspan="6" class="src">Aún no hay publicaciones en el periodo.</td></tr>`}</tbody></table></div></section>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr));margin-top:14px">
   <section class="panel"><h2>Ganadores del periodo</h2><ol>${win.map(c=>`<li>${linkA(c.url,firstLine(c.caption).slice(0,50)||"Pieza")} · alcance ${nf(c.reach)}</li>`).join("")||"<li class='src'>Sin datos todavía.</li>"}</ol></section>
   <section class="panel"><h2>Próximas acciones</h2><ul>${rep.map(x=>`<li><b>Repetir</b> ${esc(x.dim.toLowerCase())} «${esc(x.key)}»: ${nf(x.rR)}× tu alcance mediano (${x.n} piezas)</li>`).join("")}${stop.map(x=>`<li><b>Dejar o replantear</b> ${esc(x.dim.toLowerCase())} «${esc(x.key)}» (${x.n} piezas)</li>`).join("")}${rep.length||stop.length?"":"<li class='src'>Faltan datos para recomendar.</li>"}</ul>
    <p class="src">Son relaciones en tus datos, no causas comprobadas.</p></section></div>`;
  mcButton(main,"gr_mc",async st=>{await mcRefresh(st,120);route()})};
/* Enlace «Crecimiento» en el grupo Revisar (el menú «Más» del iPhone se arma con estos mismos enlaces) */
{const grp=[...$$("nav.rail .grp")].find(g=>/Revisar/.test(g.textContent));const sec=grp&&$(".sec",grp);
 if(sec&&!$('[data-r="crecimiento"]',grp))sec.insertAdjacentHTML("afterend",'<a href="#crecimiento" data-r="crecimiento" title="Meta de +1,000 seguidores">Crecimiento</a>')}
{const pi=VIEWS.inicio;VIEWS.inicio=main=>{pi(main);const h=$(".m-hello",main);(h||main.firstElementChild||main).insertAdjacentHTML(h?"afterend":"beforebegin",growthCardHTML())}}
{const ph=VIEWS.hoy;VIEWS.hoy=main=>{ph(main);const k=$(".kpis",main);if(k)k.insertAdjacentHTML("beforebegin",growthCardHTML())}}
