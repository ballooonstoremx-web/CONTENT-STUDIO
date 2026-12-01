/* ================= Republicar con permiso (fase 1, 1 dic 2026) =================
   De un enlace de Instagram a un carrusel de Balloon Store con las fotos ORIGINALES autorizadas.
   - Las fotos se guardan tal cual (Store.putBlob no recomprime) con su huella SHA-256; nunca pasan por el editor de diseño.
   - Sin permiso registrado y «Usar originales sin modificar» no se puede crear la pieza.
   - Aprobar usa el sistema oficial (intel12.js). La huella de la versión incluye fotos, orden, permiso, captions, redes y fecha.
   - Metricool: integración técnica preparada y DESACTIVADA (METRICOOL_SEND_ENABLED=false). Nada se programa desde aquí. */
const RIGHTS_BASIS=[["escrito","Permiso escrito del titular (correo o mensaje)"],["distribuidor","Material oficial para distribuidores"],["propio","Contenido propio de Balloon Store"],["licencia","Licencia o contrato"],["otro","Otro (explícalo en la evidencia)"]];
const REP_NETS=[["instagram","Instagram","caption"],["facebook","Facebook","captionFb"]];
const REP_MAX=10;
APPROVAL_FIELDS.push("originalMedia","useOriginals","rights","pubNetworks","pubAt","credit");
const isRepost=it=>!!(it&&Array.isArray(it.originalMedia)&&it.originalMedia.length);
async function sha256Hex(blob){if(!(window.crypto&&crypto.subtle))return"";const h=await crypto.subtle.digest("SHA-256",await blob.arrayBuffer());return[...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,"0")).join("")}
const rightsOk=r=>!!(r&&r.confirmed&&String(r.holder||"").trim()&&r.basis&&(String(r.evidence||"").trim()||r.evidenceMediaId));
const basisLbl=k=>(RIGHTS_BASIS.find(b=>b[0]===k)||[k,k])[1];
const capRisks=t=>AI_RISK.filter(([re])=>re.test(String(t||""))).map(([,w])=>w);

/* --- El sistema oficial reconoce los carruseles de fotos originales --- */
const finalMediaOfBase=finalMediaOf;
finalMediaOf=function(it){return isRepost(it)?"orig:"+it.originalMedia.join(","):finalMediaOfBase(it)};
const approvalIssuesBase=approvalIssues;
approvalIssues=function(it,opts={}){const out=approvalIssuesBase(it,opts);if(!isRepost(it))return out;
  const ms=it.originalMedia.map(mediaById);
  if(ms.some(m=>!m))out.push("Falta alguna de las fotos originales en la Biblioteca.");
  if(it.originalMedia.length>REP_MAX)out.push(`Instagram admite hasta ${REP_MAX} fotos por carrusel.`);
  if(!it.useOriginals)out.push("Marca «Usar originales sin modificar».");
  if(!rightsOk(it.rights))out.push("Falta registrar el permiso para usar las fotos.");
  const nets=it.pubNetworks||[];if(!nets.length)out.push("Elige al menos una red.");
  for(const[k,l,f]of REP_NETS)if(nets.includes(k)){const t=String(it[f]||"").trim();
    if(!t)out.push(`Falta la descripción de ${l}.`);
    else{const r=capRisks(t);if(r.length)out.push(`La descripción de ${l} ${r.join(" y ")}: quítalo antes de aprobar.`);
      if(it.credit&&(it.rights||{}).basis!=="propio"&&!t.toLowerCase().includes(String(it.credit).toLowerCase()))out.push(`La descripción de ${l} debe mencionar a ${it.credit} como creador original.`)}}
  if(!it.pubAt)out.push("Elige la fecha y la hora.");else if(new Date(it.pubAt)<new Date())out.push("La fecha y hora elegidas ya pasaron.");
  return out};
/* Mover la fecha en el Calendario mueve también la fecha aprobada: la aprobación deja de valer y vuelve a revisión. */
const touchBase=touch;
touch=function(it,immediate){if(isRepost(it)&&it.pubAt&&it.date&&it.date!==String(it.pubAt).slice(0,10))it.pubAt=it.date+String(it.pubAt).slice(10);return touchBase(it,immediate)};
const thumbOfBase=thumbOf;
thumbOf=async function(it){if(isRepost(it)){const m=mediaById(it.originalMedia[0]);const u=m?await Store.url(m.ref).catch(()=>""):"";if(u)return u}return thumbOfBase(it)};
const fichaBase=VIEWS.ficha;
VIEWS.ficha=main=>{const it=item(S.fichaId);if(isRepost(it)){S.repItem=it.id;return VIEWS.republicar(main)}return fichaBase(main)};
if(typeof M_TABS!=="undefined")M_TABS[2][3].push("republicar");

/* --- Asistente: enlace → fotos originales → permiso → originales sin modificar → crear --- */
function repState(){if(!S.rep)S.rep={inspoId:"",url:"",creator:"",files:[],holder:"",basis:"",evidence:"",evidenceMediaId:"",confirmed:false,useOriginals:false,sourceText:""};return S.rep}
function repStart(x){S.rep=null;const r=repState();if(x){r.inspoId=x.id;r.url=x.url||"";r.creator=x.creator||"";r.holder=x.creator||""}S.repItem=null;goHash("#republicar")}
async function repAddFiles(files,r){let n=0;
  for(const f of files){if(!/^image\//.test(f.type||"")){toast(`${f.name}: no es una imagen`);continue}
    if(r.files.length>=REP_MAX){toast(`Instagram admite hasta ${REP_MAX} fotos por carrusel`);break}
    const sha=await sha256Hex(f).catch(()=>"");const dup=sha&&S.media.find(m=>m.sha256===sha);
    if(dup){if(!r.files.includes(dup.id))r.files.push(dup.id);n++;continue}
    let w=0,h=0;try{const bm=await createImageBitmap(f);w=bm.width;h=bm.height;if(bm.close)bm.close()}catch(e){}
    const ref=await Store.putBlob(f);
    const m={id:uid(),name:f.name,mime:f.type,size:f.size,w,h,sha256:sha,tags:["original-autorizado"],credit:r.creator||"",sourceUrl:r.url||"",ref,createdAt:nowISO()};
    await Store.save("media",m);S.media.push(m);r.files.push(m.id);n++}
  return n}
const fmtKB=b=>b>1048576?(b/1048576).toFixed(1)+" MB":Math.max(1,Math.round(b/1024))+" KB";
function photoRows(ids,{ctl=true}={}){return`<div class="rep-photos">${ids.map((id,i)=>{const m=mediaById(id);if(!m)return`<div class="rep-ph"><span class="rep-n">${i+1}</span><span class="m-warn">Foto no encontrada</span></div>`;
  return`<div class="rep-ph"><img data-repimg="${esc(m.id)}" alt="Foto ${i+1}"><div class="rep-meta"><b>${i+1}. ${esc(m.name)}</b><small>${m.w?`${m.w}×${m.h} px · `:""}${fmtKB(m.size||0)}${m.sha256?` · huella ${esc(m.sha256.slice(0,10))}…`:""}</small>${m.ref&&m.ref.localOnly?`<small class="m-warn">Guardada solo en este dispositivo (más de 20 MB)</small>`:""}</div>
  ${ctl?`<div class="ctl"><button type="button" data-up="${i}" aria-label="Subir foto ${i+1}" ${i?"":"disabled"}>↑</button><button type="button" data-down="${i}" aria-label="Bajar foto ${i+1}" ${i<ids.length-1?"":"disabled"}>↓</button><button type="button" data-rm="${i}">Quitar</button></div>`:""}</div>`}).join("")}</div>`}
function bindPhotoImgs(root){$$("[data-repimg]",root).forEach(img=>{const m=mediaById(img.dataset.repimg);if(m)Store.url(m.ref).then(u=>{if(u)img.src=u}).catch(()=>{})})}
function bindReorder(root,arr,after){const mv=(i,j)=>{if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]];after()};
  $$("[data-up]",root).forEach(b=>b.onclick=()=>mv(+b.dataset.up,+b.dataset.up-1));$$("[data-down]",root).forEach(b=>b.onclick=()=>mv(+b.dataset.down,+b.dataset.down+1));
  $$("[data-rm]",root).forEach(b=>b.onclick=()=>{arr.splice(+b.dataset.rm,1);after()})}
const REP_PHONE_TIP="En el iPhone, «Elegir archivo» › Archivos conserva el archivo exacto. Desde Fotos, el iPhone puede convertir HEIC a JPG.";

function repCan(r){const x=r.inspoId?S.inspo.find(i=>i.id===r.inspoId):null;
  const can={link:!!x,photos:r.files.length>0&&r.files.length<=REP_MAX,rights:rightsOk({holder:r.holder,basis:r.basis,evidence:r.evidence,evidenceMediaId:r.evidenceMediaId,confirmed:r.confirmed}),orig:!!r.useOriginals};
  can.ready=can.link&&can.photos&&can.rights&&can.orig;
  can.miss=[!can.link&&"el enlace (toca «Usar este enlace»)",!can.photos&&"las fotos",!can.rights&&"el permiso",!can.orig&&"marcar «Usar originales sin modificar»"].filter(Boolean);return can}
function repWizard(main){const r=repState();const x=r.inspoId?S.inspo.find(i=>i.id===r.inspoId):null;
  const can=repCan(r);const ready=can.ready;const mine=S.items.filter(i=>isRepost(i)&&r.inspoId&&i.inspoId===r.inspoId);
  main.innerHTML=head("Republicar con permiso","Publica en Balloon Store las fotos originales de otra cuenta, sin modificarlas, solo con el permiso de su titular. Nada se publica ni se programa desde aquí.")+
  `<ol class="rep-steps">
  <li class="panel"><div class="eyebrow">Paso 1 <span class="rep-ok" data-ok="link">${can.link?"✓":""}</span></div><h2>Publicación original</h2>
   ${x?`<dl class="kv"><dt>Enlace</dt><dd>${linkA(x.url,x.url)}</dd><dt>Creador</dt><dd>${esc(x.creator||"—")}</dd><dt>Ficha</dt><dd><a href="#insp" data-goinsp="${esc(x.id)}">Ver la inspiración</a></dd></dl><button type="button" id="rp_chg">Usar otro enlace</button>`
   :`<label>Enlace de Instagram<input id="rp_url" type="url" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://www.instagram.com/p/…" value="${esc(r.url)}"></label><button type="button" class="primary" id="rp_link">Usar este enlace</button><p class="src">Se guarda también en Inspiración (sin duplicados).</p>`}
   ${mine.length?`<p class="src">Ya creaste ${mine.length} publicación(es) desde esta inspiración: ${mine.map(i=>`<a href="#ficha" data-fi="${esc(i.id)}">${esc(i.title)}</a>`).join(", ")}</p>`:""}</li>
  <li class="panel"><div class="eyebrow">Paso 2 <span class="rep-ok" data-ok="photos">${can.photos?"✓":""}</span></div><h2>Fotos originales autorizadas</h2>
   <p class="src">Adjunta los archivos que te dio el titular o tu distribuidor, en el orden del carrusel original. No uses capturas de pantalla. Content HQ guarda cada archivo tal cual, con su huella digital (SHA-256).</p>
   <div class="row"><button type="button" class="primary" id="rp_pick">Adjuntar fotos</button><input type="file" id="rp_files" accept="image/*" multiple hidden><span class="src" id="rp_up"></span></div>
   <p class="src">${REP_PHONE_TIP}</p>${r.files.length?photoRows(r.files):""}</li>
  <li class="panel"><div class="eyebrow">Paso 3 <span class="rep-ok" data-ok="rights">${can.rights?"✓":""}</span></div><h2>Permiso de uso</h2>
   <div class="f2"><label>Titular de las fotos<input id="rp_holder" value="${esc(r.holder)}" placeholder="@anagramballoons"></label><label>En qué se basa el permiso<select id="rp_basis"><option value="">Elige…</option>${optList(RIGHTS_BASIS,r.basis)}</select></label></div>
   <label>Evidencia (quién lo autorizó, cuándo y dónde)<textarea id="rp_ev" rows="3" placeholder="Ej.: correo de nuestro distribuidor del 1 dic con los archivos y el permiso para redes sociales.">${esc(r.evidence)}</textarea></label>
   <div class="row"><button type="button" id="rp_evpick">${r.evidenceMediaId?"Cambiar comprobante":"Adjuntar comprobante (opcional)"}</button><input type="file" id="rp_evfile" accept="image/*,application/pdf" hidden>${r.evidenceMediaId?`<span class="chip s-terminado">Comprobante guardado</span>`:""}</div>
   <label class="chk"><input type="checkbox" id="rp_conf" ${r.confirmed?"checked":""}> Confirmo que Balloon Store tiene permiso del titular para publicar estas fotos en sus redes.</label></li>
  <li class="panel"><div class="eyebrow">Paso 4 <span class="rep-ok" data-ok="orig">${can.orig?"✓":""}</span></div><h2>Usar originales sin modificar</h2>
   <label class="chk"><input type="checkbox" id="rp_orig" ${r.useOriginals?"checked":""}> Usar originales sin modificar: sin recortes, filtros, textos ni elementos encima.</label>
   <p class="src">Se publicarán exactamente estos archivos. El crédito al creador va en la descripción, no sobre las fotos.</p>
   <label>Texto de la publicación original (opcional, para que Claude lo adapte)<textarea id="rp_src" rows="2" placeholder="Pega aquí el texto original">${esc(r.sourceText)}</textarea></label></li>
  </ol>
  <div class="panel rep-go"><button type="button" class="primary m-big" id="rp_create" ${ready?"":"disabled"}>Crear publicación para Balloon Store</button>
   <p class="src" id="rp_miss">${ready?"Todo listo. Se creará como borrador pendiente de tu aprobación.":"Falta: "+esc(can.miss.join(", "))+"."}</p></div>`;
  bindPhotoImgs(main);bindReorder(main,r.files,route);
  const refresh=()=>{const c=repCan(r);const b=$("#rp_create",main);if(b)b.disabled=!c.ready;const m=$("#rp_miss",main);if(m)m.textContent=c.ready?"Todo listo. Se creará como borrador pendiente de tu aprobación.":"Falta: "+c.miss.join(", ")+".";
    $$("[data-ok]",main).forEach(e=>e.textContent=c[e.dataset.ok]?"✓":"")};
  const val=(id,k,ev="input")=>{const el=$(id,main);if(el)el.addEventListener(ev,()=>{r[k]=el.type==="checkbox"?el.checked:el.value;refresh()})};
  val("#rp_holder","holder");val("#rp_basis","basis","change");val("#rp_ev","evidence");val("#rp_conf","confirmed","change");val("#rp_orig","useOriginals","change");val("#rp_src","sourceText");val("#rp_url","url");
  const on=(id,fn)=>{const b=$(id,main);if(b)b.onclick=fn};
  on("#rp_chg",()=>{r.inspoId="";r.url="";route()});
  on("#rp_link",async()=>{const u=String(($("#rp_url",main)||{}).value||"").trim();if(!/^https?:\/\/\S+\.\S+/i.test(u)&&!/instagram\.com\//i.test(u)){toast("Pega un enlace válido");return}
    const res=await inspoQuickSave({url:u,source:"Republicar con permiso"});const doc=res.dup||res.doc;r.inspoId=doc.id;r.url=doc.url;r.creator=doc.creator||"";if(!r.holder)r.holder=r.creator;toast(res.dup?"Ya la tenías guardada: se usará esa ficha":"Guardada en Inspiración");route()});
  $$("[data-goinsp]",main).forEach(a=>a.onclick=e=>{e.preventDefault();S.inspId=a.dataset.goinsp;goHash("#insp")});
  $$("[data-fi]",main).forEach(a=>a.onclick=e=>{e.preventDefault();S.fichaId=a.dataset.fi;goHash("#ficha")});
  on("#rp_pick",()=>$("#rp_files",main).click());
  $("#rp_files",main).onchange=async e=>{const fs=[...e.target.files];if(!fs.length)return;$("#rp_up",main).textContent="Guardando "+fs.length+" foto(s)…";
    try{const n=await repAddFiles(fs,r);toast(n+" foto(s) agregada(s)")}catch(err){toast("No se guardó: "+(err.message||err))}route()};
  on("#rp_evpick",()=>$("#rp_evfile",main).click());
  $("#rp_evfile",main).onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const ref=await Store.putBlob(f);const m={id:uid(),name:f.name,mime:f.type,size:f.size,tags:["evidencia-derechos"],ref,createdAt:nowISO()};
    await Store.save("media",m);S.media.push(m);r.evidenceMediaId=m.id;toast("Comprobante guardado")}catch(err){toast("No se guardó: "+(err.message||err))}route()};
  on("#rp_create",async()=>{if(!repCan(r).ready)return;const x2=r.inspoId?S.inspo.find(i=>i.id===r.inspoId):null;const credit=(r.holder||r.creator||"").trim();
    const it=newItem({type:"carrusel",status:"revision",pubStatus:"pendiente",title:"Republicar · "+(credit||"publicación"),originalMedia:[...r.files],useOriginals:true,
      rights:{holder:r.holder.trim(),basis:r.basis,evidence:r.evidence.trim(),evidenceMediaId:r.evidenceMediaId||"",confirmed:true,confirmedBy:"owner",at:nowISO()},
      credit,sourceUrl:r.url||"",sourceText:r.sourceText||"",inspoId:r.inspoId||"",refs:x2?[{kind:"inspiracion",id:x2.id,label:(x2.creator||"Inspiración")+" · "+inspoCol(x2),url:x2.url}]:[],
      line:"Globos metálicos Anagram",pubNetworks:["instagram","facebook"],pubAt:"",caption:"",captionFb:"",sameCaption:true});
    logIt(it,"Creada desde «Republicar con permiso» con "+it.originalMedia.length+" foto(s) original(es)");await addItem(it);
    if(x2){histAdd(x2,"Republicación creada: "+it.title);if(x2.status!=="utilizada")x2.status="en_produccion";await saveDoc("inspo",x2)}
    S.rep=null;S.repItem=it.id;toast("Publicación creada como borrador pendiente de aprobación");route()})}

/* --- Vista previa como en Instagram (las fotos se ven completas; Instagram recorta todas a la proporción de la primera) --- */
const igR=m=>{const r=m&&m.w&&m.h?m.w/m.h:0.8;return Math.min(1.91,Math.max(0.8,r))};
const IGI={heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',com:'<path d="M20 12a8 8 0 1 1-3.2-6.4L20 4l-.8 4A8 8 0 0 1 20 12z"/>',send:'<path d="M21 4 3 11l7 3 3 7z"/><path d="M10 14 21 4"/>',save:'<path d="M6 3h12v18l-6-5-6 5z"/>'};
const igi=k=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">${IGI[k]}</svg>`;
function igWarnings(it){const ms=(it.originalMedia||[]).map(mediaById).filter(Boolean);const out=[];if(!ms.length)return out;
  const r0=ms[0].w&&ms[0].h?ms[0].w/ms[0].h:0;if(r0&&(r0<0.8-0.005||r0>1.91+0.005))out.push("La primera foto es más alta o más ancha de lo que Instagram permite: Instagram la recortará.");
  ms.slice(1).forEach((m,i)=>{const r=m.w&&m.h?m.w/m.h:0;if(r&&r0&&Math.abs(r-igR(ms[0]))>0.02)out.push(`La foto ${i+2} tiene otra proporción: Instagram la recortará a la de la primera.`)});return out}
function igPreviewHTML(it,net="instagram"){const ms=(it.originalMedia||[]).map(mediaById).filter(Boolean);const cap=String(it[net==="facebook"?"captionFb":"caption"]||"");const long=cap.length>125||cap.split("\n").length>2;
  const short=cap.split("\n").slice(0,2).join("\n").slice(0,125);
  return`<figure class="igp" aria-label="Vista previa como en Instagram"><div class="igp-h"><span class="igp-av" aria-hidden="true"><i style="background:#54C1FA"></i><i style="background:#EA4566"></i><i style="background:#FFD400"></i><i style="background:#7ED957"></i></span><b>${esc(BRAND.name)}</b><span class="igp-dot3" aria-hidden="true">•••</span></div>
  <div class="igp-media" style="aspect-ratio:${igR(ms[0]).toFixed(4)}"><div class="igp-track">${ms.map((m,i)=>`<div class="igp-slide"><img data-igm="${esc(m.id)}" alt="Foto ${i+1} de ${ms.length}" draggable="false"></div>`).join("")||`<div class="igp-slide igp-empty">Sin fotos</div>`}</div>
   ${ms.length>1?`<span class="igp-count">1/${ms.length}</span><button type="button" class="igp-nav igp-prev" aria-label="Foto anterior">‹</button><button type="button" class="igp-nav igp-next" aria-label="Foto siguiente">›</button>`:""}</div>
  <div class="igp-bar"><span class="igp-ic">${igi("heart")}${igi("com")}${igi("send")}</span><span class="igp-dots">${ms.length>1?ms.map((_,i)=>`<i class="${i?"":"on"}"></i>`).join(""):""}</span><span class="igp-ic igp-r">${igi("save")}</span></div>
  <figcaption class="igp-cap"><b>${esc(BRAND.name)}</b> <span class="igp-txt" data-full="0">${esc(long?short+"…":cap||"(sin descripción)")}</span></figcaption>
  ${long?`<button type="button" class="igp-mas">Ver descripción completa</button>`:""}</figure>`}
function bindIgPreview(root,it,net="instagram"){const fig=$(".igp",root);if(!fig)return;const cap=String(it[net==="facebook"?"captionFb":"caption"]||"");
  $$("[data-igm]",fig).forEach(img=>{const m=mediaById(img.dataset.igm);if(m)Store.url(m.ref).then(u=>{if(u)img.src=u}).catch(()=>{})});
  const tr=$(".igp-track",fig),n=$$(".igp-slide",fig).length;const upd=()=>{const i=Math.round(tr.scrollLeft/Math.max(1,tr.clientWidth));const c=$(".igp-count",fig);if(c)c.textContent=(i+1)+"/"+n;$$(".igp-dots i",fig).forEach((d,j)=>d.classList.toggle("on",i===j))};
  tr.addEventListener("scroll",()=>requestAnimationFrame(upd),{passive:true});
  const go=d=>tr.scrollBy({left:d*tr.clientWidth,behavior:"smooth"});const p=$(".igp-prev",fig),nx=$(".igp-next",fig);if(p)p.onclick=()=>go(-1);if(nx)nx.onclick=()=>go(1);
  const mas=$(".igp-mas",fig);if(mas)mas.onclick=()=>{const t=$(".igp-txt",fig);const full=t.dataset.full==="1";t.textContent=full?cap.split("\n").slice(0,2).join("\n").slice(0,125)+"…":cap;t.dataset.full=full?"0":"1";mas.textContent=full?"Ver descripción completa":"Ver menos"}}

/* --- Descripción comercial: Claude dentro de la página (permiso de la dueña) o plantilla sin IA --- */
function repTemplate(it){const cr=it.credit||"";const tags=["#globos","#globosmetalicos","#decoracionconglobos","#decoradoras","#fiestas","#balloonstore"];
  if(/navidad|navideñ|christmas|winter|invierno|frost|nieve|season/i.test((it.sourceText||"")+" "+(it.title||"")))tags.splice(2,0,"#globosnavideños","#decoracionnavideña");
  if(/anagram/i.test(cr+" "+(it.line||"")))tags.push("#anagram");
  return[`✨ Te compartimos esta idea${cr?" de "+cr:""} para inspirar tus próximas decoraciones con globos.`,"",cr?`📸 Fotos y diseño: ${cr}`:"","",
    `En ${BRAND.name} encuentras globos para tus montajes y eventos. Pregúntanos por los modelos que te gustaron.`,`🛒 Visita ${BRAND.site} o escríbenos por WhatsApp para hacer tu pedido.`,"",[...new Set(tags)].join(" ")].filter((l,i,a)=>!(l===""&&(i===0||a[i-1]===""))).join("\n")}
function repPrompt(it){return`Eres el copywriter de ${BRAND.name} (${BRAND.site}), tienda mexicana de globos que vende a ${BRAND.audiences.join(", ")}.
Escribe UNA descripción para Instagram y Facebook en español de México para republicar, con permiso, las fotos originales de ${it.credit||"otra cuenta"}.
Texto de la publicación original: «${String(it.sourceText||"(no disponible)").slice(0,800)}»
Reglas obligatorias:
- Destaca los globos que se ven, sin inventar modelos, nombres de colección, medidas ni colores que no estén en el texto original.
- Menciona a ${it.credit||"la cuenta original"} como creador original de las fotos.
- Invita a conocer los globos en ${BRAND.name} y cierra con un llamado a comprar en ${BRAND.site} o por WhatsApp.
- NO menciones precios, existencias, disponibilidad, descuentos, envíos ni fechas de entrega.
- Tono cercano y comercial, 2 a 4 emojis como máximo, entre 6 y 10 hashtags en español al final (puede ir #balloonstore).
Responde solo con el texto de la descripción, sin comillas ni explicaciones.`}
async function repGenerate(it){const s=await getSample();
  if(!s)return{text:repTemplate(it),source:"plantilla",note:"Claude no está disponible en esta vista: se usó la plantilla."};
  try{const r=await s(repPrompt(it),{modelTier:"default"});let t=String((r&&r.text)||"").trim().replace(/^["«]|["»]$/g,"");if(!t)throw{code:"vacío"};
    if(it.credit&&!t.toLowerCase().includes(it.credit.toLowerCase()))t+=`\n\n📸 Fotos: ${it.credit}`;return{text:t,source:"claude"}}
  catch(e){return{text:repTemplate(it),source:"plantilla",note:e&&e.code==="not_granted"?"No diste permiso para usar Claude: se usó la plantilla.":"Claude no respondió: se usó la plantilla."}}}

/* --- Integración técnica con Metricool: PREPARADA Y DESACTIVADA ---
   Credenciales: la página usaría el conector de Metricool de la dueña en claude.ai (capacidad mcp del Artifact); nunca hay claves en la página.
   Fotos: Metricool solo acepta URLs públicas (o Google Drive/Dropbox); la subida está pendiente de decisión (docs/PROPUESTA-REPUBLICAR.md).
   Verificación: solo con la aprobación vigente de esta versión, fotos con la misma huella y fecha futura; después, getScheduledPosts. */
const METRICOOL_SEND_ENABLED=false;
function metricoolPayloads(it,{brandId="",mediaUrls=[]}={}){const nets=(it.pubNetworks||[]).filter(n=>REP_NETS.some(x=>x[0]===n));const groups=new Map();
  for(const n of nets){const t=String(it[(REP_NETS.find(x=>x[0]===n)||[])[2]]||"");if(!groups.has(t))groups.set(t,[]);groups.get(t).push(n)}
  const media=(it.originalMedia||[]).map((id,i)=>mediaUrls[i]||`(URL pública pendiente · foto ${i+1} · sha256 ${((mediaById(id)||{}).sha256||"").slice(0,12)})`);
  return[...groups].map(([text,ns])=>({blogId:String(brandId||"(brandId de Metricool)"),date:String(it.pubAt||"")+":00",info:{text,media,providers:ns.map(network=>({network})),
    publicationDate:{dateTime:String(it.pubAt||"")+":00",timezone:"America/Mexico_City"},autoPublish:true,draft:false,firstCommentText:"",shortener:false,descendants:[],mediaAltText:[],smartLinkData:{ids:[]},
    ...(ns.includes("instagram")?{instagramData:{type:"POST",isAiGenerated:false}}:{}),...(ns.includes("facebook")?{facebookData:{type:"POST"}}:{})},
    approval:{rev:(it.approval||{}).rev||"",by:(it.approval||{}).by||""}}))}
async function metricoolPreflight(it){const checks=[];const add=(ok,t)=>checks.push({ok,t});
  add(!!(it.approval&&it.approval.by==="owner"),"Aprobada por la dueña");
  add(!!(it.approval&&contentRev(it)===it.approval.rev),"La versión actual es exactamente la aprobada (huella "+((it.approval||{}).rev||"—")+")");
  const iss=approvalIssues(it,{source:"publicar"}).filter(x=>!/Modo de prueba/.test(x));add(!iss.length,iss.length?"Pendiente: "+iss.join(" "):"Fotos, permiso, descripciones, redes y fecha completos");
  for(const[i,id]of(it.originalMedia||[]).entries()){const m=mediaById(id);let ok=false;try{const b=m&&await Store.getBlob(m.ref);ok=!!(b&&m.sha256&&(await sha256Hex(b))===m.sha256)}catch(e){}
    add(ok,`Foto ${i+1} sin modificar (misma huella SHA-256)`)}
  add(!(typeof TEST_MODE!=="undefined"&&TEST_MODE),"No es modo de prueba");
  add(METRICOOL_SEND_ENABLED,"Envío a Metricool activado por la dueña (hoy: desactivado)");
  return checks}

/* --- Pantalla de la publicación: vista previa, descripción, redes, fecha y aprobación --- */
function repApHTML(it){const iss=approvalIssues(it,{source:"republicar"});return`<h2>Aprobación</h2>${it.approval?`<div class="m-ok"><b>Aprobaste esta versión</b> el ${esc(fmtDT(it.approval.at))}: ${esc((it.pubNetworks||[]).map(n=>(REP_NETS.find(x=>x[0]===n)||[,n])[1]).join(" y "))} · ${esc(String(it.pubAt||"").replace("T"," "))} · huella ${esc(it.approval.rev)}.</div>
      <p class="src">Todavía no se programa: el envío a Metricool está desactivado. Si cambias algo, vuelve a revisión.</p><button type="button" id="re_unap">Quitar aprobación</button>`
     :`${iss.length?`<ul class="m-issues">${iss.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}<button type="button" class="primary m-big" id="re_ok" ${iss.length?"disabled":""}>Aprobar esta publicación</button>
      <p class="src">Apruebas exactamente: las ${it.originalMedia.length} fotos en este orden, la descripción de cada red, las redes y la fecha y hora.</p>`}`}
function repEditor(main,it){const st=typeof mState==="function"?mState(it):"";const warn=igWarnings(it);const net=S.repNet==="facebook"&&(it.pubNetworks||[]).includes("facebook")?"facebook":"instagram";
  const r=it.rights||{};
  main.innerHTML=head(esc(it.title),`Republicación con permiso${it.credit?" · fotos de "+esc(it.credit):""}. Borrador hasta que lo apruebes. Nada se programa desde aquí.`,`<span id="re_st">${st?stChip(st):""}</span><button type="button" id="re_new">Nueva republicación</button><a class="btn" href="#calendario">Calendario</a>`)+
  `<div class="rep-grid"><section><div class="row rep-pvtabs">${(it.pubNetworks||[]).length>1?REP_NETS.filter(([k])=>(it.pubNetworks||[]).includes(k)).map(([k,l])=>`<button type="button" data-pvnet="${k}" class="${k===net?"on":""}">Vista ${l}</button>`).join(""):""}</div>
    <div id="re_pv">${igPreviewHTML(it,net)}</div>${warn.map(w=>`<p class="warn" style="margin-top:8px">${esc(w)}</p>`).join("")}
    <p class="src" style="text-align:center">Vista previa aproximada. Las fotos son los archivos originales, sin modificar.</p></section>
   <section class="rep-form">
    <div class="panel"><h2>Descripción</h2>
     <div class="row"><button type="button" class="primary" id="re_gen">Generar descripción con Claude</button><button type="button" id="re_tpl">Usar plantilla</button></div><p class="src" id="re_genst"></p>
     <label>Instagram<textarea id="re_cap" rows="9">${esc(it.caption||"")}</textarea></label>
     <label class="chk"><input type="checkbox" id="re_same" ${it.sameCaption!==false?"checked":""}> Usar el mismo texto en Facebook</label>
     ${it.sameCaption===false?`<label>Facebook<textarea id="re_capfb" rows="7">${esc(it.captionFb||"")}</textarea></label>`:""}
     <p class="src" id="re_risk"></p></div>
    <div class="panel"><h2>Redes y fecha</h2>
     <fieldset class="fmts"><legend>Redes</legend>${REP_NETS.map(([k,l])=>`<label class="ck"><input type="checkbox" data-rnet="${k}" ${(it.pubNetworks||[]).includes(k)?"checked":""}> ${l}</label>`).join("")}</fieldset>
     <label>Fecha y hora (Ciudad de México)<input type="datetime-local" id="re_at" value="${esc(String(it.pubAt||"").slice(0,16))}"></label>
     <p class="src">Consulta los mejores horarios en <a href="#analisis">Resultados IG</a>. Elegir la fecha no programa nada.</p></div>
    <div class="panel"><h2>Fotos originales</h2>${photoRows(it.originalMedia)}<p class="src">Cambiar una foto o su orden anula la aprobación.</p></div>
    <div class="panel"><h2>Permiso de uso</h2><dl class="kv"><dt>Titular</dt><dd>${esc(r.holder||"—")}</dd><dt>Base</dt><dd>${esc(basisLbl(r.basis||"—"))}</dd><dt>Evidencia</dt><dd>${esc(r.evidence||"—")}${r.evidenceMediaId?" · comprobante guardado":""}</dd><dt>Confirmado</dt><dd>${r.confirmed?"Sí, por la dueña · "+esc(fmtDT(r.at)):"No"}</dd><dt>Original</dt><dd>${it.sourceUrl?linkA(it.sourceUrl,"Publicación original"):"—"}</dd></dl>
     <button type="button" id="re_rights">Editar permiso</button></div>
    <div class="panel" id="re_ap">${repApHTML(it)}</div>
    <details class="panel"><summary><b>Metricool: integración preparada (desactivada)</b></summary>
     <p class="src">Nada se envía. Esto muestra qué se comprobaría y qué se mandaría cuando autorices el envío.</p><button type="button" id="re_pre">Comprobar sin enviar</button><div id="re_preout"></div></details>
    <div class="panel"><h2>Historial</h2><ul class="log">${(it.log||[]).slice(0,8).map(l=>`<li>${esc(fmtDT(l.at))} · ${esc(l.what)}</li>`).join("")}</ul></div>
   </section></div>`;
  bindIgPreview(main,it,net);bindPhotoImgs(main);bindReorder(main,it.originalMedia,async()=>{await touch(it,true);route()});
  $$("[data-pvnet]",main).forEach(b=>b.onclick=()=>{S.repNet=b.dataset.pvnet;route()});
  const riskOut=()=>{const out=[];for(const[k,l,f]of REP_NETS){const rr=capRisks(it[f]);if(rr.length)out.push(`${l}: ${rr.join(", ")}`)}
    const cr=it.credit&&!String(it.caption||"").toLowerCase().includes(it.credit.toLowerCase());$("#re_risk",main).innerHTML=(out.length?`<b style="color:var(--danger)">Revisa: ${esc(out.join(" · "))}</b> `:"")+(cr?`<b style="color:var(--danger)">Menciona a ${esc(it.credit)} como creador.</b>`:"")};
  const setCap=t=>{it.caption=t;if(it.sameCaption!==false)it.captionFb=t};
  let tmr;const soft=()=>{clearTimeout(tmr);tmr=setTimeout(()=>{const pv=$("#re_pv",main);if(pv){pv.innerHTML=igPreviewHTML(it,net);bindIgPreview(pv,it,net)}bindAp();const s3=$("#re_st",main);if(s3&&typeof mState==="function")s3.innerHTML=stChip(mState(it))},250)};
  const cap=$("#re_cap",main);cap.oninput=()=>{setCap(cap.value);riskOut();touch(it);soft()};
  const fb=$("#re_capfb",main);if(fb){fb.oninput=()=>{it.captionFb=fb.value;riskOut();touch(it);soft()}}
  $("#re_same",main).onchange=async e=>{it.sameCaption=e.target.checked;if(it.sameCaption)it.captionFb=it.caption;await touch(it,true);route()};
  riskOut();
  const gen=async src=>{const stEl=$("#re_genst",main);stEl.innerHTML=`<span class="spin"></span>Escribiendo…`;const r2=src==="tpl"?{text:repTemplate(it),source:"plantilla"}:await repGenerate(it);
    setCap(r2.text);logIt(it,"Descripción "+(r2.source==="claude"?"generada con Claude":"de plantilla"));await touch(it,true);route();
    const s2=$("#re_genst");if(s2)s2.textContent=(r2.note||"")+" Revísala y edítala antes de aprobar."};
  $("#re_gen",main).onclick=()=>gen("claude");$("#re_tpl",main).onclick=()=>gen("tpl");
  $$("[data-rnet]",main).forEach(c=>c.onchange=async()=>{it.pubNetworks=$$("[data-rnet]",main).filter(x=>x.checked).map(x=>x.dataset.rnet);await touch(it,true);route()});
  $("#re_at",main).onchange=async e=>{it.pubAt=e.target.value;it.date=it.pubAt?it.pubAt.slice(0,10):"";it.suggestedAt=it.pubAt;await touch(it,true);route()};
  $("#re_rights",main).onclick=()=>dlgOpen("Permiso de uso",`<label>Titular<input name="holder" value="${esc(r.holder||"")}"></label><label>Base<select name="basis">${optList(RIGHTS_BASIS,r.basis)}</select></label><label>Evidencia<textarea name="evidence" rows="3">${esc(r.evidence||"")}</textarea></label><label class="chk"><input type="checkbox" name="confirmed" ${r.confirmed?"checked":""}> Confirmo que Balloon Store tiene permiso del titular para publicar estas fotos.</label>`,
    async g=>{it.rights={...r,holder:fv(g,"holder"),basis:fv(g,"basis"),evidence:fv(g,"evidence"),confirmed:g.elements.confirmed.checked,confirmedBy:"owner",at:nowISO()};if(!it.credit)it.credit=it.rights.holder;logIt(it,"Permiso editado");await touch(it,true);route()});
  function bindAp(){const ap=$("#re_ap",main);if(!ap)return;ap.innerHTML=repApHTML(it);
    const ok=$("#re_ok",ap);if(ok)ok.onclick=async()=>{clearTimeout(tmr);if(await approveContent(it,{source:"republicar"}))toast("Aprobada. No se programó nada: el envío a Metricool está desactivado.");route()};
    const un=$("#re_unap",ap);if(un)un.onclick=async()=>{await revokeApproval(it,"Aprobación retirada por la dueña");toast("Aprobación quitada");route()}}
  bindAp();$("#re_new",main).onclick=()=>repStart(null);
  $("#re_pre",main).onclick=async()=>{const out=$("#re_preout",main);out.innerHTML=`<span class="spin"></span>Comprobando…`;const ch=await metricoolPreflight(it);
    out.innerHTML=`<ul class="rep-checks">${ch.map(c=>`<li class="${c.ok?"ok":"no"}">${c.ok?"✓":"✗"} ${esc(c.t)}</li>`).join("")}</ul><p class="src">Lo que se enviaría (no se envía):</p><pre class="mono">${esc(JSON.stringify(metricoolPayloads(it),null,2))}</pre>`}}

VIEWS.republicar=main=>{const it=S.repItem?item(S.repItem):null;if(it&&isRepost(it))return repEditor(main,it);S.repItem=null;repWizard(main)};
/* Ficha de inspiración: acceso directo */
const inspBase=VIEWS.insp;
VIEWS.insp=main=>{inspBase(main);const x=S.inspo.find(i=>i.id===S.inspId);if(!x)return;const mine=S.items.filter(i=>isRepost(i)&&i.inspoId===x.id);
  const box=document.createElement("section");box.className="panel rep-cta";
  box.innerHTML=`<div class="row" style="justify-content:space-between;align-items:center"><div><h2 style="margin:0">Republicar con permiso</h2><p class="src" style="margin:4px 0 0">Usa las fotos originales autorizadas, sin modificarlas, y crea la publicación para Balloon Store.</p></div><button type="button" class="primary" id="rp_from">Republicar con permiso</button></div>
   ${mine.length?`<p class="src">Publicaciones creadas: ${mine.map(i=>`<a href="#ficha" data-fi="${esc(i.id)}">${esc(i.title)}</a>`).join(", ")}</p>`:""}`;
  const h=$(".head",main);if(h)h.after(box);else main.prepend(box);
  $("#rp_from",box).onclick=()=>repStart(x);$$("[data-fi]",box).forEach(a=>a.onclick=e=>{e.preventDefault();S.fichaId=a.dataset.fi;goHash("#ficha")})};
