/* Modo de prueba: con ?prueba=1 las aprobaciones se guardan como técnicas de prueba, nunca como de la dueña. */
const TEST_MODE=/[?&]prueba=1(&|$)/.test(location.search);
if(TEST_MODE&&document.body)document.body.insertAdjacentHTML("afterbegin",'<div class="warn" id="testbar" style="margin:0;border-radius:0;text-align:center">Modo de prueba: las aprobaciones que se hagan aquí son técnicas, no de la dueña.</div>');
/* ---------- Banco inteligente de ideas y hooks ---------- */
const AUDS=[["decoradoras","Decoradoras"],["tiendas de fiestas","Tiendas de fiestas"],["revendedores","Revendedores"],["clientes finales","Clientes finales"]];
const refHTML=r=>`<li>${esc(r.label||r.kind)} ${linkA(r.url,"original")}</li>`;
function ideaForm(x,preset={}){const isNew=!x;x=x||Object.assign({id:uid(),hook:"",objective:"educar",audience:"decoradoras",productId:"",topic:"",format:"reel",refs:[],why:"",evidence:"",missing:"",script:"",shots:"",cta:"",status:"guardada",priority:"media",notes:"",createdAt:nowISO(),source:"manual"},preset);
  const cats=[...S.catalog].sort((a,b)=>a.title.localeCompare(b.title));
  dlgOpen(isNew?"Nueva idea":"Editar idea",`<label>Hook (primera frase o texto en pantalla)<input name="hook" value="${esc(x.hook)}" required></label>
   <div class="grid" style="grid-template-columns:1fr 1fr 1fr"><label>Objetivo<select name="objective">${optList(IDEA_OBJ,x.objective)}</select></label><label>Público<select name="audience">${optList(AUDS,x.audience)}</select></label><label>Formato<select name="format">${optList(TYPES,x.format)}</select></label>
   <label>Producto real<select name="productId"><option value="">— Sin producto —</option>${cats.map(p=>`<option value="${esc(p.id)}" ${p.id===x.productId?"selected":""}>${esc(p.title)}</option>`).join("")}</select></label><label>Tema<input name="topic" value="${esc(x.topic)}"></label><label>Prioridad<select name="priority">${optList(PRI,x.priority)}</select></label></div>
   <label>Guion propuesto<textarea name="script" rows="4">${esc(x.script)}</textarea></label>
   <div class="grid" style="grid-template-columns:1fr 1fr"><label>Tomas o fotos necesarias<textarea name="shots" rows="3">${esc(x.shots)}</textarea></label><label>CTA<textarea name="cta" rows="3">${esc(x.cta)}</textarea></label>
   <label>Por qué puede funcionar con nuestro público<textarea name="why" rows="3">${esc(x.why)}</textarea></label><label>Datos que la respaldan<textarea name="evidence" rows="3">${esc(x.evidence)}</textarea></label></div>
   <label>Datos que faltan por confirmar<input name="missing" value="${esc(x.missing)}"></label>
   ${(x.refs||[]).length?`<div><b style="font-size:.8rem">Referencias</b><ul class="ev">${x.refs.map(refHTML).join("")}</ul></div>`:""}
   <label>Agregar enlace de referencia<input name="refurl" type="url" placeholder="https://…"></label>
   <label>Estado<select name="status">${optList(IDEA_ST,x.status)}</select></label>`,async f=>{
    ["hook","objective","audience","format","productId","topic","priority","script","shots","cta","why","evidence","missing","status"].forEach(k=>x[k]=fv(f,k));
    const ru=fv(f,"refurl");if(ru)x.refs=[...(x.refs||[]),{kind:"enlace",label:"Referencia",url:ru}];
    await saveDoc("ideabank",x);toast("Idea guardada");if((location.hash||"")==="#banco")route();else location.hash="#banco"},{wide:true})}
function ideaPrompt(srcs,n,format,prod){const cat=S.catalog.map(p=>({id:p.id,titulo:p.title,tipo:p.type||"",url:p.url||""}));
  return`Eres estratega de contenido de Balloon Store (distribuidor de globos en México: Anagram, Kaleidoscope y látex Sensacional; público: decoradoras, tiendas de fiestas y revendedores; sitio balloonstoreco.com).
Propón exactamente ${n} ideas de contenido ADAPTADAS a Balloon Store a partir de las FUENTES. Reglas:
- No copies hooks, textos ni diseños de otras cuentas: adapta la mecánica o el aprendizaje.
- Usa solo productos del CATÁLOGO (por id). No inventes precios, existencias, medidas ni promociones.
- Cada idea debe citar los ids de las fuentes que la originan y explicar con datos de esas fuentes por qué puede funcionar. Si no hay datos, dilo en "faltan".
- Formato preferido: ${format||"el que mejor convenga (reel, carrusel o story)"}.${prod?`\n- Producto principal: ${prod}.`:""}
- Español de México, tono cercano y profesional.
Responde SOLO un JSON: {"ideas":[{"hook":"","objetivo":"educar|atraer|interactuar|vender","publico":"decoradoras|tiendas de fiestas|revendedores|clientes finales","formato":"reel|carrusel|story","producto_id":"","tema":"","guion":"","tomas":"","cta":"","por_que":"","datos":"","faltan":"","fuentes":["id"]}]}

FUENTES:
${JSON.stringify(srcs)}

CATÁLOGO:
${JSON.stringify(cat)}`}
function ideaSources(){const d=diagnose(latestSnap());const out=[];
  [...d.bien,...d.mejorar,...d.debil].forEach((f,i)=>out.push({id:"dx"+i,tipo:"hallazgo de mis métricas",titulo:f.title,detalle:f.detail,confianza:f.conf,label:f.title,url:(f.evidence[0]||{}).url||""}));
  S.inspo.filter(x=>["por_analizar","adaptar","en_produccion"].includes(inspSt(x))).forEach(x=>out.push({id:"in_"+x.id,tipo:"inspiración guardada",titulo:x.title||"",creador:x.creator,categoria:x.collection||x.category,notas:x.notes,analisis:x.analysis?{hook:x.analysis.hook,estructura:x.analysis.estructura,tecnica:x.analysis.tecnica}:undefined,label:(x.creator||x.title||"Inspiración")+" · "+x.category,url:x.url,ref:{kind:"inspiracion",id:x.id}}));
  S.competitors.forEach(c=>(c.observations||[]).forEach(o=>out.push({id:"ob_"+o.id,tipo:"observación de competencia",cuenta:"@"+c.handle,hook:o.hook,tema:o.theme,estilo:o.style,metricas:o.metrics,adaptar:o.adapt,label:`@${c.handle} · ${fmtDT(o.date)}`,url:o.url})));
  return out}
function genIdeasDlg(){const srcs=ideaSources();
  if(!srcs.length){toast("Primero guarda inspiraciones, observaciones o datos de Metricool");return}
  dlgOpen("Generar ideas con evidencia",`<p class="src">Claude solo usa las fuentes que marques. Las ideas se guardan como “Nueva”: nada pasa al calendario sin que lo apruebes.</p>
   <div style="max-height:300px;overflow:auto;display:grid;gap:4px">${srcs.map(s=>`<label class="row" style="font-weight:400;font-size:.82rem;align-items:flex-start"><input type="checkbox" name="src" value="${esc(s.id)}" ${s.id.startsWith("dx")&&+s.id.slice(2)<3?"checked":""} style="width:auto"> <span><b>${esc(s.tipo)}</b>: ${esc(s.label)}</span></label>`).join("")}</div>
   <div class="grid" style="grid-template-columns:1fr 1fr 1fr"><label>Cuántas ideas<select name="n">${[1,2,3,4,5].map(n=>`<option ${n===3?"selected":""}>${n}</option>`).join("")}</select></label><label>Formato<select name="format"><option value="">Cualquiera</option>${optList(TYPES,"")}</select></label>
   <label>Producto<select name="prod"><option value="">Que Claude elija del catálogo</option>${S.catalog.map(p=>`<option value="${esc(p.title)}">${esc(p.title)}</option>`).join("")}</select></label></div><p class="src" id="gi_st"></p>`,async f=>{
    const ids=[...f.querySelectorAll('[name="src"]:checked')].map(i=>i.value);if(!ids.length){toast("Marca al menos una fuente");return false}
    const chosen=srcs.filter(s=>ids.includes(s.id)).map(({label,ref,...s})=>s);const smp=await getSample();if(!smp){toast("Claude no está disponible en esta vista");return false}
    const st=$("#gi_st",f);st.innerHTML=`<span class="spin"></span>Generando…`;
    try{const data=await smp.json(ideaPrompt(chosen,+fv(f,"n"),fv(f,"format"),fv(f,"prod")),{modelTier:"default",cache:false});const arr=(data&&data.ideas)||[];let n=0;
      for(const g of arr.slice(0,5)){const refs=(g.fuentes||[]).map(id=>srcs.find(s=>s.id===id)).filter(Boolean).map(s=>s.ref?{...s.ref,label:s.label,url:s.url}:{kind:s.id.startsWith("dx")?"propio":"competencia",label:s.label,url:s.url});
        const pid=S.catalog.some(p=>p.id===g.producto_id)?g.producto_id:"";
        await saveDoc("ideabank",{id:uid(),hook:String(g.hook||""),objective:IDEA_OBJ.some(o=>o[0]===g.objetivo)?g.objetivo:"educar",audience:String(g.publico||"decoradoras"),format:TYPES.some(t=>t[0]===g.formato)?g.formato:"reel",productId:pid,topic:String(g.tema||""),script:String(g.guion||""),shots:String(g.tomas||""),cta:String(g.cta||""),why:String(g.por_que||""),evidence:String(g.datos||""),missing:[String(g.faltan||""),g.producto_id&&!pid?"El producto sugerido no está en el catálogo.":""].filter(Boolean).join(" "),refs,status:"nueva",priority:"media",source:"Claude con fuentes elegidas",createdAt:nowISO()});n++}
      toast(`${n} idea(s) nuevas para revisar`);route()}catch(e){st.textContent=(AI_ERR&&AI_ERR[e&&e.code])||"Claude no respondió ("+((e&&e.code)||"error")+")";return false}},{saveLabel:"Generar",wide:true})}
async function ideaToPost(x){dlgOpen("Llevar al calendario",`<p>Se creará una publicación en <b>borrador</b> con el hook, guion, CTA, referencias y evidencia de esta idea.</p>
   <div class="grid" style="grid-template-columns:1fr 1fr"><label>Formato<select name="type">${optList(TYPES,x.format||"carrusel")}</select></label><label>Fecha<input name="date" type="date" value="${esc(addD(today(),1))}"></label></div>`,async f=>{
    const type=fv(f,"type");const prod=catById(x.productId);
    const it=newItem({type,title:x.hook||x.topic||"Idea",status:"borrador",date:fv(f,"date"),hook:x.hook,script:x.script,cta:x.cta,caption:[x.hook,x.cta].filter(Boolean).join("\n\n"),objective:x.objective,audience:x.audience,productId:x.productId||"",
      ideaId:x.id,why:x.why,evidence:x.evidence,missingData:x.missing,refs:x.refs||[],pubStatus:"pendiente",log:[{at:nowISO(),what:"Creada desde el banco de ideas"}],notes:x.shots?"Tomas: "+x.shots:""});
    if(type==="carrusel"||type==="story")it.design=await starterDesign(it,prod);
    await addItem(it);x.status="produccion";x.itemId=it.id;await saveDoc("ideabank",x);S.fichaId=it.id;location.hash="#ficha"},{saveLabel:"Crear publicación"})}
VIEWS.banco=main=>{const fl=S.bankFilter||{st:"",obj:""};S.bankFilter=fl;S.bankSel=S.bankSel||new Set();
  const list=S.ideabank.filter(x=>(!fl.st?x.status!=="descartada":x.status===fl.st)&&(!fl.obj||x.objective===fl.obj)).sort((a,b)=>({alta:0,media:1,baja:2}[a.priority]-{alta:0,media:1,baja:2}[b.priority])||String(b.createdAt).localeCompare(String(a.createdAt)));
  main.innerHTML=head("Banco de ideas y hooks","Elige qué merece producirse. Cada idea guarda su origen, la evidencia y los datos que faltan.",`<button id="bk_comb" ${S.bankSel.size<2?"disabled":""}>Combinar (${S.bankSel.size})</button><button id="bk_ai">Generar con evidencia</button><button id="bk_add" class="primary">Nueva idea</button>`)+
  `<div class="row flt" style="margin-bottom:12px"><select id="bk_st"><option value="">Activas</option>${optList(IDEA_ST,fl.st)}</select><select id="bk_obj"><option value="">Todos los objetivos</option>${optList(IDEA_OBJ,fl.obj)}</select><span class="src">${list.length} idea(s)</span></div>
  <div class="bank">${list.map(x=>{const p=catById(x.productId);return`<article class="icard ${S.bankSel.has(x.id)?"sel":""}"><div class="row" style="justify-content:space-between"><label class="row" style="font-size:.7rem;font-weight:700"><input type="checkbox" data-bsel="${x.id}" ${S.bankSel.has(x.id)?"checked":""} style="width:auto"> Elegir</label><span class="chip">${esc(label(IDEA_ST,x.status))}</span></div>${x.testApproval&&!x.approvedAt?`<p class="warn" style="margin:0;font-size:.78rem"><b>Aprobación técnica de prueba</b> (${esc(x.testApproval.by)}, ${fmtDT(x.testApproval.at)}). No es tu aprobación: revisa la idea y apruébala tú si estás de acuerdo.</p>`:""}
   <div class="hook">${esc(x.hook||x.topic||"(sin hook)")}</div>
   <dl class="kv"><dt>Objetivo</dt><dd>${esc(label(IDEA_OBJ,x.objective))}</dd><dt>Público</dt><dd>${esc(x.audience)}</dd><dt>Formato</dt><dd>${esc(label(TYPES,x.format))}</dd><dt>Producto</dt><dd>${p?esc(p.title):"—"}</dd><dt>Prioridad</dt><dd class="pri-${x.priority}">${esc(label(PRI,x.priority))}</dd></dl>
   ${x.why?`<p style="margin:0;font-size:.8rem"><b>Por qué:</b> ${esc(x.why.slice(0,220))}</p>`:""}${x.evidence?`<p class="src" style="margin:0"><b>Datos:</b> ${esc(x.evidence.slice(0,220))}</p>`:""}${x.missing?`<p class="src" style="margin:0"><b>Falta confirmar:</b> ${esc(x.missing)}</p>`:""}
   ${(x.refs||[]).length?`<ul class="ev">${x.refs.slice(0,3).map(refHTML).join("")}</ul>`:""}<div class="src">${esc(x.source||"")} · ${fmtDT(x.createdAt)}</div>
   <div class="row"><button data-bed="${x.id}">Editar</button>${x.status!=="aprobada"&&x.status!=="produccion"?`<button data-bap="${x.id}">Aprobar</button>`:""}${x.status==="aprobada"&&!x.pack?`<button class="primary" data-bpost="${x.id}">Al calendario</button>`:""}${["aprobada","produccion"].includes(x.status)&&!x.pack?`<button data-bpack="${x.id}">Todos los formatos</button>`:""}${x.itemId&&item(x.itemId)?`<button data-bopen="${x.itemId}">Ver publicación</button>`:""}${x.status!=="descartada"?`<button data-bdis="${x.id}">Descartar</button>`:`<button data-brest="${x.id}">Recuperar</button>`}</div></article>`}).join("")||`<div class="empty">Sin ideas todavía. Crea una a mano, conviértela desde Inspiración o Competencia, o genera con evidencia.</div>`}</div>`;
  $("#bk_st",main).onchange=e=>{fl.st=e.target.value;route()};$("#bk_obj",main).onchange=e=>{fl.obj=e.target.value;route()};
  $("#bk_add",main).onclick=()=>ideaForm(null);$("#bk_ai",main).onclick=genIdeasDlg;
  const X=id=>S.ideabank.find(x=>x.id===id);
  $$("[data-bsel]",main).forEach(c=>c.onchange=()=>{c.checked?S.bankSel.add(c.dataset.bsel):S.bankSel.delete(c.dataset.bsel);route()});
  $$("[data-bed]",main).forEach(b=>b.onclick=()=>ideaForm(X(b.dataset.bed)));
  $$("[data-bap]",main).forEach(b=>b.onclick=async()=>{const x=X(b.dataset.bap);x.status="aprobada";if(TEST_MODE)x.testApproval={by:"Claude (modo de prueba)",type:"Aprobación técnica de prueba",at:nowISO(),note:"No es una aprobación de la dueña."};else x.approvedAt=nowISO();await saveDoc("ideabank",x);await saveDoc("learnings",{id:uid(),kind:TEST_MODE?"prueba técnica":"decisión",text:TEST_MODE?`Aprobación técnica de prueba (no es de la dueña): ${x.hook||x.topic}`:`Idea aprobada: ${x.hook||x.topic}`,source:"Banco de ideas",createdAt:nowISO()});toast(TEST_MODE?"Aprobación técnica de prueba (no cuenta como tuya)":"Idea aprobada");route()});
  $$("[data-bdis]",main).forEach(b=>b.onclick=async()=>{const x=X(b.dataset.bdis);x.status="descartada";await saveDoc("ideabank",x);route()});
  $$("[data-brest]",main).forEach(b=>b.onclick=async()=>{const x=X(b.dataset.brest);x.status="guardada";await saveDoc("ideabank",x);route()});
  $$("[data-bpost]",main).forEach(b=>b.onclick=()=>ideaToPost(X(b.dataset.bpost)));
  $$("[data-bpack]",main).forEach(b=>b.onclick=()=>packDlg(X(b.dataset.bpack)));
  $$("[data-bopen]",main).forEach(b=>b.onclick=()=>{S.fichaId=b.dataset.bopen;location.hash="#ficha"});
  $("#bk_comb",main).onclick=async()=>{const xs=[...S.bankSel].map(X).filter(Boolean);if(xs.length<2)return;
    const m={id:uid(),hook:xs.map(x=>x.hook).filter(Boolean).join(" / "),objective:xs[0].objective,audience:xs[0].audience,format:xs[0].format,productId:xs.find(x=>x.productId)?.productId||"",topic:[...new Set(xs.map(x=>x.topic).filter(Boolean))].join(" + "),
      script:xs.map(x=>x.script).filter(Boolean).join("\n\n— — —\n\n"),shots:xs.map(x=>x.shots).filter(Boolean).join("\n"),cta:xs[0].cta,why:xs.map(x=>x.why).filter(Boolean).join("\n"),evidence:xs.map(x=>x.evidence).filter(Boolean).join("\n"),missing:xs.map(x=>x.missing).filter(Boolean).join(" "),
      refs:xs.flatMap(x=>x.refs||[]),status:"guardada",priority:"media",source:"Combinación de "+xs.length+" ideas",combinedFrom:xs.map(x=>x.id),createdAt:nowISO()};
    await saveDoc("ideabank",m);S.bankSel.clear();ideaForm(m)}};
