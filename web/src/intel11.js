};

/* ================= Comparar versiones + Estilos de edición automática (30 nov 2026) ================= */
const EDIT_STYLES_DEFAULT=[
 {key:"viral_organico",name:"Viral orgánico",base:"A2",use:"Varios productos que se revelan uno tras otro. Busca alcance y reproducciones completas.",hook:"Si amas decorar {tema}, espera a ver el último 🎄",traits:["Movimiento desde el segundo 1","Cambios con aceleración, sincronizados con la música","Texto nativo mínimo, sin logotipo","Loop sin costura"]},
 {key:"asmr",name:"Satisfying / ASMR",base:"A3",use:"Cuando el sonido real del producto es interesante. Busca repeticiones y guardados.",hook:"🔊",traits:["Velocidad real","Sonido original limpio, sin música","Sin textos que distraigan","Loop"]},
 {key:"pov",name:"Tendencia POV",base:"A4",use:"Productos muy visuales y tono espontáneo. Busca alcance y compartidos.",hook:"pov: encontraste los globos más bonitos de {tema} ✨",traits:["Cortes rápidos con vibración de mano","Tipografía POV con degradado","El producto manda sobre los gráficos","Loop"]}];
function editStyles(){const d=S.settings.find(s=>s.id==="edit-styles");return d&&Array.isArray(d.styles)&&d.styles.length?d.styles:EDIT_STYLES_DEFAULT}
const cmpReports=()=>S.settings.filter(r=>r.kind==="comparativa").sort((a,b)=>String(b.createdAt||"").localeCompare(String(a.createdAt||"")));
VIEWS.comparar=main=>{
  const reps=cmpReports();if(!reps.length){main.innerHTML=head("Comparar versiones","")+`<div class="panel empty">Todavía no hay comparativas.</div>`;return}
  if(!reps.some(r=>r.id===S.cmpRep))S.cmpRep=reps[0].id;const rep=reps.find(r=>r.id===S.cmpRep);
  const vs=Array.isArray(rep.versions)?rep.versions:[];const rec=vs.find(v=>v.recommended);
  const crit=[["retencion","Retención"],["curiosidad","Curiosidad"],["compartidos","Compartidos"],["comentarios","Comentarios"],["conversion","Conversión"]];
  main.innerHTML=head(esc(rep.title||"Comparar versiones"),esc(rep.subtitle||""),`<button class="primary" id="cv_play">Reproducir todas desde 0</button><button id="cv_3s">Solo primeros 3 s</button><button id="cv_mute">Activar sonido</button>`)+
  (reps.length>1?`<div class="chips">${reps.map(r=>`<button data-rep="${esc(r.id)}" class="${r.id===rep.id?"on":""}">${esc(r.title)}</button>`).join("")}</div>`:"")+
  (rec?`<div class="insight" style="margin-bottom:14px"><div class="eyebrow">Recomendada para publicar hoy</div><h2 style="margin:4px 0">${esc(rec.label)}</h2><p style="margin:0">${esc(rep.recommendation||"")}</p></div>`:"")+
  `<div class="media-grid" style="grid-template-columns:repeat(auto-fill,minmax(210px,1fr))">${vs.map((v,i)=>{const it=v.itemId?item(v.itemId):null;return`<article class="mcard${v.recommended?" sel":""}"><div class="thumb" style="aspect-ratio:9/16"><video muted playsinline loop preload="metadata" data-vid="${i}"></video></div>
   <div class="body"><div class="row" style="justify-content:space-between"><b>${esc(v.label)}</b>${v.recommended?'<span class="chip s-terminado">Recomendada</span>':""}</div>
   <span style="color:var(--muted)">${v.duration?esc(v.duration)+" s":""}${v.firstMotion?` · primer movimiento: ${esc(v.firstMotion)}`:""}</span>
   <span class="chip ${v.overlapOk?"s-terminado":"s-revision"}" title="Porcentaje del área del texto que cae sobre el globo quieto (límite 2 %)">Texto sobre globo: ${esc(v.overlapPct)} %</span>
   <div class="row" style="gap:6px"><button data-dl="${i}">Descargar</button>${v.noMusicId?`<button data-dlnm="${i}">Sin música</button>`:""}${it?`<button data-item="${i}">${it.approved?"Aprobada ✓":"Aprobar"}</button>`:""}</div></div></article>`}).join("")}</div>
  <div class="panel" style="margin-top:14px"><div class="eyebrow">Estimaciones, no métricas reales</div><h2>Potencial estimado (1 a 10)</h2><div style="overflow-x:auto;margin-top:8px"><table class="tbl"><thead><tr><th>Versión</th>${crit.map(([,l])=>`<th>${l}</th>`).join("")}</tr></thead><tbody>${vs.map(v=>`<tr><td><b>${esc(v.label)}</b></td>${crit.map(([k])=>{const s=v.scores&&+v.scores[k];return`<td>${s?`<div class="cmpbar" style="min-width:90px"><i style="width:${Math.max(0,Math.min(10,s))*10}%"></i><span>${s}</span></div>`:"—"}</td>`}).join("")}</tr>`).join("")}</tbody></table></div><p class="ai-help" style="margin:8px 0 0">${esc(rep.scoreNote||"")}</p></div>
  ${rep.first3sMediaId?`<div class="panel" style="margin-top:14px"><h2>Primeros 3 segundos</h2><p class="ai-help">${esc(rep.first3sNote||"")}</p><div id="cv_f3" style="margin-top:8px"></div></div>`:""}
  ${(rep.insights||[]).length?`<div class="panel" style="margin-top:14px"><h2>Lo que dicen tus Reels históricos</h2><ul style="margin:8px 0 0;padding-left:20px">${rep.insights.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`:""}`;
  $$("[data-rep]",main).forEach(b=>b.onclick=()=>{S.cmpRep=b.dataset.rep;route()});
  const vids=$$("video[data-vid]",main);
  vs.forEach((v,i)=>{const m=mediaById(v.mediaId);if(m)Store.url(m.ref).then(u=>{if(u&&vids[i])vids[i].src=u}).catch(()=>{})});
  let tmr;const playAll=lim=>{clearTimeout(tmr);vids.forEach(v=>{try{v.currentTime=0;const p=v.play();if(p)p.catch(()=>{})}catch(e){}});if(lim)tmr=setTimeout(()=>vids.forEach(v=>v.pause()),lim*1000)};
  $("#cv_play",main).onclick=()=>playAll(0);$("#cv_3s",main).onclick=()=>playAll(3);
  $("#cv_mute",main).onclick=e=>{const on=vids.some(v=>v.muted);vids.forEach(v=>v.muted=!on);e.target.textContent=on?"Silenciar":"Activar sonido"};
  const dl=async id=>{const m=mediaById(id);const b=m&&await Store.getBlob(m.ref).catch(()=>null);if(b)saveFile(m.name,b);else toast("Archivo no disponible")};
  $$("[data-dl]",main).forEach(b=>b.onclick=()=>dl(vs[+b.dataset.dl].mediaId));
  $$("[data-dlnm]",main).forEach(b=>b.onclick=()=>dl(vs[+b.dataset.dlnm].noMusicId));
  $$("[data-item]",main).forEach(b=>b.onclick=async()=>{const it=item(vs[+b.dataset.item].itemId);if(!it){toast("No se encontró la tarjeta");return}it.approved=!it.approved;it.approvedAt=it.approved?new Date().toISOString():"";await touch(it,true);toast(it.approved?"Marcada como aprobada. Nada se publica automáticamente.":"Aprobación quitada");route()});
  const f3=$("#cv_f3",main);if(f3){const m=mediaById(rep.first3sMediaId);if(m)Store.url(m.ref).then(u=>{if(u)f3.innerHTML=`<img src="${u}" alt="Primeros 3 segundos de cada versión" style="width:100%;border-radius:12px">`}).catch(()=>{})}
};
VIEWS.estilos=main=>{
  const st=editStyles();const vids=S.media.filter(m=>(m.mime||"").startsWith("video")&&!(m.tags||[]).some(t=>t==="reel-final"||t==="sin-musica")).sort((a,b)=>String(a.createdAt)<String(b.createdAt)?1:-1);
  const reqs=S.requests.filter(r=>r.kind==="autoedit").sort((a,b)=>String(a.requestedAt)<String(b.requestedAt)?1:-1);
  main.innerHTML=head("Estilos de edición automática","Plantillas creadas a partir de los Reels de Navidad del 30 nov. Sube a Biblioteca un video donde muestres productos uno tras otro, elige los estilos y pide la edición. Claude detecta los productos, corta, sincroniza con la música y entrega cada estilo con y sin música. Nada se publica sin tu aprobación.")+
  `<div class="series">${st.map(s=>`<article class="scard"><span class="chip" style="align-self:start">Basado en ${esc(s.base)}</span><h3>${esc(s.name)}</h3><p style="margin:0;font-size:.88rem">${esc(s.use)}</p><ul style="margin:0;padding-left:18px;font-size:.84rem">${(s.traits||[]).map(t=>`<li>${esc(t)}</li>`).join("")}</ul><p class="ai-hook" style="font-size:1rem">“${esc(s.hook)}”</p></article>`).join("")}</div>
  <form class="panel grid" id="es_form" style="margin-top:14px"><h2>Pedir una edición</h2>
   ${vids.length?`<label>Video de la Biblioteca<select id="es_vid">${vids.map(m=>`<option value="${m.id}">${esc(m.name)}${m.duration?" · "+(+m.duration).toFixed(1)+" s":""}</option>`).join("")}</select></label>`:`<p class="warn" style="margin:0">No hay videos sin editar en la Biblioteca. <a href="#biblioteca">Sube tu video</a>.</p>`}
   <fieldset class="fmts"><legend>Estilos</legend>${st.map(s=>`<label class="ck"><input type="checkbox" data-es="${esc(s.key)}" checked> ${esc(s.name)}</label>`).join("")}</fieldset>
   <div class="f2"><label>Tema<input id="es_tema" value="Navidad"></label><label>Gancho propio (opcional)<input id="es_hook" placeholder="Si lo dejas vacío se usa el del estilo"></label><label>Pregunta final (opcional)<input id="es_final" placeholder="ej. ¿Cuál es tu favorito? 👇"></label></div>
   <p id="es_sug" class="ai-help" style="margin:0"></p>
   <div class="row"><button class="primary" ${vids.length?"":"disabled"}>Pedir edición automática</button></div></form>
  <div class="panel" style="margin-top:14px"><h2>Pedidos de edición (${reqs.length})</h2><div class="list" style="margin-top:8px">${reqs.map(r=>`<div class="idea"><div><b>${esc(r.mediaName)}</b><div class="cat-meta">${esc((r.styleNames||r.styles||[]).join(", "))} · ${esc(r.tema||"")} · ${esc(String(r.requestedAt||"").slice(0,10))}</div>${r.note?`<div class="cat-meta">${esc(r.note)}</div>`:""}</div><span class="chip ${r.status==="listo"?"s-terminado":"s-idea"}">${r.status==="listo"?"Listo":"Pendiente"}</span></div>`).join("")||'<p style="color:var(--muted)">Sin pedidos.</p>'}</div>
  ${reqs.some(r=>r.status!=="listo")?`<p class="warn" style="margin:10px 0 0">Para procesar los pendientes, pídele a Claude Code: “procesa mis pedidos de edición de Content HQ”. Los videos editados llegan a Biblioteca y a Pendiente de aprobación.</p>`:""}</div>`;
  const sel=$("#es_vid",main);const sug=()=>{const m=sel&&mediaById(sel.value);if(!m)return;const d=+m.duration||0;
    $("#es_sug",main).textContent=d&&d<8?"Video corto: con pocos productos suele funcionar mejor el estilo POV.":d>45?"Video largo: Claude toma solo los cambios de producto; el resultado durará entre 13 y 22 s.":"Sugerencia: Viral orgánico para publicar; ASMR si el sonido real es bueno; POV para probar alcance."};
  if(sel){sel.onchange=sug;sug()}
  $("#es_form",main).onsubmit=async e=>{e.preventDefault();const m=sel&&mediaById(sel.value);if(!m){toast("Elige un video");return}
    const keys=$$("[data-es]",main).filter(c=>c.checked).map(c=>c.dataset.es);if(!keys.length){toast("Elige al menos un estilo");return}
    if(!(m.ref&&m.ref.kind==="asset")){toast("Este video está solo en este navegador (más de 20 MB). Súbelo más ligero para que Claude pueda editarlo.");return}
    const doc={id:"edit-"+uid(),kind:"autoedit",mediaId:m.id,mediaName:m.name,assetId:m.ref.id,styles:keys,styleNames:keys.map(k=>(st.find(s=>s.key===k)||{}).name||k),tema:$("#es_tema",main).value.trim()||"Navidad",hook:$("#es_hook",main).value.trim(),final:$("#es_final",main).value.trim(),status:"pendiente",requestedAt:new Date().toISOString()};
    await Store.save("requests",doc);S.requests.push(doc);toast("Pedido guardado");route()};
};

/* ================= Publicar video (flujo predeterminado) ================= */
const pubPolicy=()=>S.settings.find(s=>s.id==="publish-policy")||{id:"publish-policy",autoPublish:false};
function reelFiles(it){
  const v=cmpReports().flatMap(r=>Array.isArray(r.versions)?r.versions:[]).find(x=>x.itemId===it.id)||{};
  return{video:mediaById(it.finalMediaId||v.mediaId),noMusic:mediaById(it.noMusicMediaId||v.noMusicId),cover:mediaById(it.coverMediaId)}}
const NETS=[["instagram","Instagram"],["facebook","Facebook"],["tiktok","TikTok"]];
const autoTxt=()=>{const a=S.settings.find(x=>x.id==="automatizacion");return a&&a.activa?"Revisión automática: "+a.horario+" (última: "+(a.ultimaRevision?String(a.ultimaRevision).slice(0,16).replace("T"," "):"aún no")+").":"Revisión automática: no activa."};
VIEWS.publicar=main=>{
  const pol=pubPolicy();
  const originals=S.media.filter(m=>(m.mime||"").startsWith("video")&&!(m.tags||[]).some(t=>t==="reel-final"||t==="sin-musica")).sort((a,b)=>String(a.createdAt)<String(b.createdAt)?1:-1);
  const reqs=S.requests.filter(r=>r.kind==="autoedit"&&r.objetivo).sort((a,b)=>String(a.requestedAt)<String(b.requestedAt)?1:-1);
  const reels=S.items.filter(i=>i.type==="reel"&&!i.example);
  const toReview=reels.filter(i=>!i.publicacion&&!i.noPublicar&&reelFiles(i).video&&i.status!=="terminado").sort((a,b)=>String(b.updatedAt||"").localeCompare(String(a.updatedAt||"")));
  const published=reels.filter(i=>i.publicacion).sort((a,b)=>String(b.publicacion.publicadoEn||"").localeCompare(String(a.publicacion.publicadoEn||"")));
  const pr=i=>i.publishRequest;
  const prTxt=p=>p.status==="hecho"?"Publicado":p.mode==="now"?"Aprobado: publicar ahora":"Aprobado: programar "+String(p.at||"").replace("T"," ");
  main.innerHTML=head("Publicar video","De tu video original a un Reel publicado. Claude analiza, edita sin tocar los diseños de los globos, escribe el copy, elige el horario y te muestra todo antes de publicar.",`<a class="btn" href="#estilos">Estilos de edición</a>`)+
  `<div class="insight" style="margin-bottom:14px"><div class="eyebrow">Atajo en Claude Code</div><p style="margin:4px 0 0">Adjunta tu video en una conversación y escribe <b>“Optimiza este video para hacerlo viral y publícalo”</b> (o <b>“…para ventas”</b>). Si lo subes aquí, escribe <b>“procesa mis pedidos de Content HQ”</b>.</p></div>
  <div class="panel"><div class="row" style="justify-content:space-between;align-items:center"><div><h2 style="margin:0">Aprobación antes de publicar</h2><p style="margin:4px 0 0;font-size:.85rem;color:var(--muted)">${pol.autoPublish?"<b>Desactivada:</b> Claude publica sin preguntarte cuando le pidas un video. Sin publicidad pagada.":"<b>Activada:</b> nada se publica hasta que presiones “Publicar ahora” o “Programar”, o se lo confirmes a Claude."}</p></div>
   <label class="ck" style="flex-direction:row;gap:8px;align-items:center"><input type="checkbox" id="pp_auto" ${pol.autoPublish?"checked":""}> Publicar sin pedirme aprobación</label></div></div>
  <ol class="steps" style="padding-left:0;list-style:none">
  <li class="panel"><div class="eyebrow">Paso 1</div><h2>Subir video</h2><p class="ai-help" style="margin:4px 0 8px">Video vertical original, sin editar (máx. 20 MB aquí; si pesa más, adjúntalo directo en Claude Code).</p>
   <div class="row"><button class="primary" id="pv_pick">Elegir video</button><input type="file" id="pv_file" accept="video/*" hidden><span id="pv_up" class="ai-help"></span></div>
   ${originals.length?`<label style="margin-top:10px">Video a optimizar<select id="pv_vid">${originals.map(m=>`<option value="${m.id}">${esc(m.name)}${m.duration?" · "+(+m.duration).toFixed(1)+" s":""}</option>`).join("")}</select></label>`:""}</li>
  <li class="panel"><div class="eyebrow">Paso 2</div><h2>Optimizar</h2>
   <div class="f2"><label>Tema<input id="pv_tema" value="Navidad"></label><label>Gancho propio (opcional)<input id="pv_hook" placeholder="Si lo dejas vacío, Claude elige el mejor según tus resultados"></label></div>
   <div class="row" style="margin-top:10px"><button class="primary" data-goal="viral" ${originals.length?"":"disabled"}>Optimizar para viralidad</button><button data-goal="ventas" ${originals.length?"":"disabled"}>Optimizar para ventas</button></div>
   <p class="ai-help" style="margin:8px 0 0"><b>Viralidad:</b> alcance y reproducciones completas (estilo del Reel del 30 nov). <b>Ventas:</b> mismo ritmo y cierre con tu marca y “Escríbenos por WhatsApp”.</p>
   ${reqs.length?`<div class="list" style="margin-top:10px">${reqs.slice(0,6).map(r=>`<div class="idea"><div><b>${esc(r.mediaName)}</b><div class="cat-meta">${r.objetivo==="ventas"?"Ventas":"Viralidad"} · ${esc(r.tema||"")} · ${esc(String(r.requestedAt||"").slice(0,10))}</div></div><span class="chip ${r.status==="listo"?"s-terminado":"s-idea"}">${r.status==="listo"?"Listo":"Pendiente"}</span></div>`).join("")}</div>`:""}
   ${reqs.some(r=>r.status!=="listo")?`<p class="warn" style="margin:10px 0 0">${autoTxt()} Si tienes prisa, escribe en Claude Code: “procesa mis pedidos de Content HQ”.</p>`:""}</li>
  <li class="panel"><div class="eyebrow">Pasos 3 a 5</div><h2>Previsualizar, publicar o programar</h2>
   ${toReview.length?`<div class="media-grid" style="grid-template-columns:repeat(auto-fill,minmax(230px,1fr));margin-top:8px">${toReview.map(i=>{const p=pr(i);return`<article class="mcard" data-pi="${esc(i.id)}"><div class="thumb" style="aspect-ratio:9/16"><video controls playsinline preload="metadata"></video></div><div class="body">
     <b>${esc(i.title)}</b><p style="margin:0;font-size:.82rem;white-space:pre-wrap;max-height:9em;overflow:auto">${esc(i.caption||"")}</p>${i.firstComment?`<p class="ai-help" style="margin:0">Primer comentario: ${esc(i.firstComment)}</p>`:""}
     ${p?`<span class="chip s-terminado">${esc(prTxt(p))}</span>${p.status!=="hecho"?`<button data-cancel>Cancelar</button>`:""}`:`<fieldset class="fmts"><legend>Redes</legend>${NETS.map(([k,l])=>`<label class="ck"><input type="checkbox" data-net="${k}" checked> ${l}</label>`).join("")}</fieldset>
     <div class="row"><button class="primary" data-now>Publicar ahora</button></div><label>Programar para<input type="datetime-local" data-at value="${esc(i.suggestedAt||"")}"></label><div class="row"><button data-sched>Programar</button>${reelFiles(i).noMusic?`<button data-nm>Bajar sin música</button>`:""}</div>`}
     </div></article>`}).join("")}</div>`:`<p style="color:var(--muted)">No hay Reels esperando tu revisión. Aparecen aquí cuando Claude termina de editarlos.</p>`}
   <p class="ai-help" style="margin:8px 0 0">Los botones guardan tu aprobación. ${autoTxt()} Claude la ejecuta en Metricool y registra aquí los enlaces. Nunca se activa publicidad pagada.</p></li>
  <li class="panel"><div class="eyebrow">Pasos 6 y 7</div><h2>Analizar resultados</h2>
   ${published.length?published.map(i=>{const p=i.publicacion,s=i.seguimiento||{};const cps=Object.keys(s).filter(k=>!["nota","programado"].includes(k)&&s[k]&&typeof s[k]==="object");
    return`<div class="panel" style="margin-top:10px"><h3 style="margin:0">${esc(i.title)}</h3><p class="cat-meta" style="margin:4px 0">${esc(p.estado||"")}${p.publicadoEn?" · "+esc(String(p.publicadoEn).replace("T"," ").slice(0,16)):""}</p>
     <div class="row" style="gap:6px">${NETS.map(([k,l])=>p[k]&&p[k].enlace?`<a class="btn" href="${esc(p[k].enlace)}" target="_blank" rel="noopener">${l}</a>`:p[k]?`<span class="chip">${l}: ${esc(p[k].estado||"")}</span>`:"").join("")}</div>
     ${cps.length?`<div style="overflow-x:auto;margin-top:8px"><table class="tbl"><thead><tr><th>Revisión</th><th>Datos reales (Metricool)</th></tr></thead><tbody>${cps.map(k=>`<tr><td><b>${esc(k)}</b></td><td style="font-size:.78rem">${esc(Object.entries(s[k]).map(([a,b])=>a+": "+(typeof b==="object"?JSON.stringify(b):b)).join(" · ")).slice(0,600)}</td></tr>`).join("")}</tbody></table></div>`:`<p class="ai-help" style="margin:6px 0 0">Primeras métricas en camino. Revisiones programadas: ${esc((s.programado||[]).join(", ")||"—")}</p>`}
     ${i.aprendizaje&&i.aprendizaje.conclusiones?`<p style="margin:8px 0 0;font-size:.85rem"><b>Aprendizaje:</b> ${esc(i.aprendizaje.conclusiones)}</p>`:""}</div>`}).join(""):`<p style="color:var(--muted)">Aún no hay Reels publicados desde aquí.</p>`}</li></ol>`;
  $("#pp_auto",main).onchange=async e=>{const on=e.target.checked;
    if(on&&!confirm("Con esto, Claude publicará tus Reels sin pedirte aprobación cada vez que se lo pidas. ¿Activar?")){e.target.checked=false;return}
    const d={...pubPolicy(),autoPublish:on,updatedAt:new Date().toISOString(),updatedBy:"owner"};await Store.save("settings",d);S.settings=S.settings.filter(s=>s.id!=="publish-policy").concat(d);toast(on?"Publicación automática activada":"Se pedirá tu aprobación antes de publicar");route()};
  $("#pv_pick",main).onclick=()=>$("#pv_file",main).click();
  $("#pv_file",main).onchange=async e=>{const f=e.target.files[0];if(!f)return;if(!f.type.startsWith("video")){toast("Elige un video");return}
    $("#pv_up",main).textContent="Subiendo "+f.name+"…";
    try{const tmp=URL.createObjectURL(f);const meta=await probe(f,tmp);URL.revokeObjectURL(tmp);const ref=await Store.putBlob(f);
      const m={id:uid(),name:f.name,mime:f.type,size:f.size,tags:["original"],ref,createdAt:new Date().toISOString(),...meta};await Store.save("media",m);S.media.push(m);toast("Video guardado");route()}
    catch(err){$("#pv_up",main).textContent="";toast("No se subió: "+(err.message||err))}};
  $$("[data-goal]",main).forEach(b=>b.onclick=async()=>{const m=mediaById($("#pv_vid",main).value);if(!m)return;
    if(!(m.ref&&m.ref.kind==="asset")){toast("Este video quedó solo en este navegador (más de 20 MB). Adjúntalo directo en Claude Code.");return}
    const goal=b.dataset.goal;const doc={id:"edit-"+uid(),kind:"autoedit",objetivo:goal,mediaId:m.id,mediaName:m.name,assetId:m.ref.id,styles:[goal==="ventas"?"ventas":"viral_organico"],styleNames:[goal==="ventas"?"Optimizado para ventas":"Viral orgánico"],tema:$("#pv_tema",main).value.trim()||"Navidad",hook:$("#pv_hook",main).value.trim(),final:"",status:"pendiente",requestedAt:new Date().toISOString()};
    await Store.save("requests",doc);S.requests.push(doc);toast("Pedido guardado");route()});
  $$("[data-pi]",main).forEach(card=>{const it=item(card.dataset.pi);const f=reelFiles(it);const v=$("video",card);
    if(f.video)Store.url(f.video.ref).then(u=>{if(u)v.src=u}).catch(()=>{});if(f.cover)Store.url(f.cover.ref).then(u=>{if(u)v.poster=u}).catch(()=>{});
    const nets=()=>$$("[data-net]",card).filter(c=>c.checked).map(c=>c.dataset.net);
    const approve=async(mode,at)=>{const n=nets();if(!n.length){toast("Elige al menos una red");return}
      it.approved=true;it.approvedAt=new Date().toISOString();it.publishRequest={mode,at:at||"",networks:n,approvedBy:"owner",status:"pendiente",requestedAt:new Date().toISOString(),tz:"America/Mexico_City"};
      await touch(it,true);toast(mode==="now"?"Aprobado. Claude lo publica en cuanto proceses tus pedidos.":"Programación aprobada");route()};
    const now=$("[data-now]",card);if(now)now.onclick=()=>approve("now");
    const sc=$("[data-sched]",card);if(sc)sc.onclick=()=>{const at=$("[data-at]",card).value;if(!at||new Date(at)<new Date()){toast("Elige una fecha y hora futura");return}approve("schedule",at)};
    const cc=$("[data-cancel]",card);if(cc)cc.onclick=async()=>{delete it.publishRequest;it.approved=false;it.approvedAt="";await touch(it,true);toast("Aprobación cancelada");route()};
    const nm=$("[data-nm]",card);if(nm)nm.onclick=async()=>{const b=await Store.getBlob(f.noMusic.ref).catch(()=>null);if(b)saveFile(f.noMusic.name,b);else toast("Archivo no disponible")};
  });
};

/* ================= Aprendizaje acumulado ================= */
VIEWS.aprendizaje=main=>{
  const r=S.settings.find(s=>s.id==="aprendizaje-resumen");
  if(!r){main.innerHTML=head("Aprendizaje","")+`<div class="panel empty">Todavía no hay resumen. Claude lo genera con tus datos reales de Metricool.</div>`;return}
  const D={categoria:"Categoría de producto",cta:"Llamado a la acción",dia:"Día de publicación",franja:"Horario",estilo:"Estilo de edición (Reels de Content HQ)"};
  const lvl=n=>n.startsWith("señal positiva")?"s-terminado":n.startsWith("señal negativa")?"s-revision":"";
  const own=S.items.filter(i=>i.type==="reel"&&i.publicacion).sort((a,b)=>String(b.publicacion.publicadoEn||"").localeCompare(String(a.publicacion.publicadoEn||"")));
  main.innerHTML=head("Aprendizaje","Historial acumulado de tus Reels con datos reales de Metricool. Claude lo consulta antes de elegir gancho, estilo y horario. Las plantillas nunca cambian por una sola publicación.")+
  `<div class="insight" style="margin-bottom:14px"><div class="eyebrow">Actualizado ${esc(r.generado||"")} · ${esc(r.reels_analizados)} Reels</div><p style="margin:4px 0 0">Alcance típico (mediana): <b>${esc(r.alcance_mediana_general)}</b> personas · vista de más de 3 s: <b>${esc(r.vista_mas_3s_mediana)} %</b> · tiempo medio: <b>${esc(r.tiempo_medio_mediana_s)} s</b></p>
   ${r.retencion_vs_alcance?`<p style="margin:6px 0 0">Cuando más de la mitad pasa de los 3 s, el alcance típico es <b>${esc(r.retencion_vs_alcance["alcance_mediana_si_vista3s>=50"])}</b>; cuando menos del 40 % pasa, es <b>${esc(r.retencion_vs_alcance["alcance_mediana_si_vista3s<40"])}</b>. Los primeros 3 segundos son lo más importante.</p>`:""}</div>
  <div class="panel"><h2>Lo que ya es un patrón</h2><p class="ai-help" style="margin:4px 0 8px">Solo cuenta como patrón si se repite en 3 Reels o más.</p><ul style="margin:0;padding-left:20px">${(r.senales||[]).map(s=>`<li>${esc(s)}</li>`).join("")||"<li>Aún no hay patrones claros.</li>"}</ul></div>
  <div class="panel" style="margin-top:14px"><h2>Propuestas para las plantillas</h2><ul style="margin:8px 0 0;padding-left:20px">${(r.propuestas_de_plantilla||[]).map(s=>`<li>${esc(s)}</li>`).join("")}</ul><p class="ai-help" style="margin:8px 0 0">Orgánico frente a pagado: ${esc(typeof r.organico_vs_pagado==="string"?r.organico_vs_pagado:JSON.stringify(r.organico_vs_pagado))}</p></div>
  ${Object.entries(D).map(([k,l])=>{const g=(r.dimensiones||{})[k]||[];if(!g.length)return"";return`<div class="panel" style="margin-top:14px"><h2>${l}</h2><div style="overflow-x:auto;margin-top:8px"><table class="tbl"><thead><tr><th>Grupo</th><th>Reels</th><th>Alcance (mediana)</th><th>vs. general</th><th>Vista &gt;3 s</th><th>Tiempo medio</th><th>Guardar + compartir</th><th>Nivel</th></tr></thead><tbody>${g.map(x=>`<tr><td><b>${esc(String(x.grupo).replace(/_/g," "))}</b></td><td>${x.n}</td><td>${esc(x.alcance_mediana)}</td><td>${x.vs_general!=null?esc(x.vs_general)+"x":"—"}</td><td>${x.vista_mas_3s_mediana!=null?esc(x.vista_mas_3s_mediana)+" %":"—"}</td><td>${x.tiempo_medio_mediana_s!=null?esc(x.tiempo_medio_mediana_s)+" s":"—"}</td><td>${esc(x.guardar_compartir_mediana??"—")}</td><td><span class="chip ${lvl(x.nivel)}">${esc(x.nivel)}</span></td></tr>`).join("")}</tbody></table></div></div>`}).join("")}
  <div class="panel" style="margin-top:14px"><h2>Reels hechos con Content HQ (${own.length})</h2><div class="list" style="margin-top:8px">${own.map(i=>{const a=i.aprendizaje||{};return`<div class="idea"><div><b>${esc(i.title)}</b><div class="cat-meta">${esc(a.estilo||"")} · ${esc(a.duracion_s?a.duracion_s+" s":"")} · ${esc(String(i.publicacion.publicadoEn||"").slice(0,16).replace("T"," "))}</div><div class="cat-meta">Gancho: ${esc(a.hook||i.hook||"")}</div>${a.conclusiones?`<div class="cat-meta">${esc(a.conclusiones)}</div>`:""}</div></div>`}).join("")||'<p style="color:var(--muted)">Ninguno todavía.</p>'}</div></div>
  <div class="panel" style="margin-top:14px"><h2>Datos que Metricool no da por Reel</h2><ul style="margin:8px 0 0;padding-left:20px">${(r.no_disponible||[]).map(s=>`<li>${esc(s)}</li>`).join("")}</ul></div>`;
