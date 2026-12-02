/* ================= Republicar con permiso (fase 1, 1 dic 2026) =================
   De un enlace de Instagram a un carrusel de Balloon Store con las fotos ORIGINALES autorizadas.
   - Las fotos se guardan tal cual (Store.putBlob no recomprime) con su huella SHA-256; nunca pasan por el editor de diseño.
   - Sin permiso registrado y «Usar originales sin modificar» no se puede crear la pieza.
   - Aprobar usa el sistema oficial (intel12.js). La huella de la versión incluye fotos, orden, permiso, captions, redes y fecha.
   - Metricool: integración técnica preparada y DESACTIVADA (METRICOOL_SEND_ENABLED=false). Nada se programa desde aquí. */
const RIGHTS_BASIS=[["escrito","Permiso escrito del titular (correo o mensaje)"],["distribuidor","Material oficial para distribuidores"],["propio","Contenido propio de Balloon Store"],["licencia","Licencia o contrato"],["otro","Otro (explícalo en la evidencia)"]];
const REP_NETS=[["instagram","Instagram","caption"],["facebook","Facebook","captionFb"]];
const REP_MAX=10;
APPROVAL_FIELDS.push("originalMedia","useOriginals","rights","pubNetworks","pubAt","credit","cropAck");
const isRepost=it=>!!(it&&Array.isArray(it.originalMedia)&&it.originalMedia.length);
async function sha256Hex(blob){if(!(window.crypto&&crypto.subtle))return"";const h=await crypto.subtle.digest("SHA-256",await blob.arrayBuffer());return[...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,"0")).join("")}
const rightsOk=r=>!!(r&&r.confirmed&&String(r.holder||"").trim()&&r.basis&&(r.basis==="propio"||String(r.evidence||"").trim()||r.evidenceMediaId));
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
  for(const n of nets)if(NET_L[n])netBlockers(it,n).forEach(x=>out.push(x));
  if(nets.includes("instagram")&&!netBlockers(it,"instagram").length&&igWarnings(it).length&&it.cropAck!==finalMediaOf(it))out.push("Instagram recortará alguna foto: revisa la vista previa y decide si aceptas el recorte o cambias las fotos.");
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

/* --- Asistente único para crear publicaciones con fotos originales ---
   Modo «propias»: subir mis fotografías (o elegirlas de la Biblioteca), sin enlace.
   Modo «inspiracion»: desde una inspiración de Instagram (enlace) con las fotos originales autorizadas.
   En ambos: fotos tal cual (huella SHA-256) → de quién son → permiso si son de terceros → «Usar originales sin modificar» → crear. */
function repState(){if(!S.rep)S.rep={mode:"inspiracion",owner:"terceros",inspoId:"",url:"",creator:"",files:[],holder:"",basis:"",evidence:"",evidenceMediaId:"",confirmed:false,useOriginals:false,sourceText:""};return S.rep}
function repStart(x,mode){S.rep=null;const r=repState();r.mode=mode||"inspiracion";r.owner=r.mode==="inspiracion"?"terceros":"";
  if(x){r.inspoId=x.id;r.url=x.url||"";r.creator=x.creator||"";r.holder=x.creator||""}S.repItem=null;goHash("#republicar")}
async function repAddFiles(files,r){let n=0;
  for(let f of files){const heic=/\.(heic|heif)$/i.test(f.name||"");if(!/^image\//.test(f.type||"")&&!heic){toast(`${f.name}: no es una imagen`);continue}
    if(!f.type&&heic)f=new File([f],f.name,{type:"image/heic",lastModified:f.lastModified});/* mismo contenido: solo se nombra el tipo */
    if(r.files.length>=REP_MAX){toast(`Instagram admite hasta ${REP_MAX} fotos por carrusel`);break}
    if(f.size>20*1024*1024)toast(`${f.name} pesa más de 20 MB: quedará solo en este navegador y no se podrá programar`);
    const sha=await sha256Hex(f).catch(()=>"");const dup=sha&&S.media.find(m=>m.sha256===sha);
    if(dup){if(!r.files.includes(dup.id))r.files.push(dup.id);repPrefillRights(r);toast(`${f.name} ya estaba en la Biblioteca: se reutiliza`);n++;continue}
    let w=0,h=0;try{const bm=await createImageBitmap(f);w=bm.width;h=bm.height;if(bm.close)bm.close()}catch(e){}
    const ref=await Store.putBlob(f);
    const m={id:uid(),name:f.name,mime:f.type,size:f.size,w,h,sha256:sha,tags:[r.owner==="propias"?"original-propia":"original-autorizado"],credit:r.owner==="terceros"?(r.holder||r.creator||""):"",sourceUrl:r.url||"",ref,createdAt:nowISO()};
    await Store.save("media",m);S.media.push(m);r.files.push(m.id);n++}
  return n}
/* Si las fotos elegidas ya tienen derechos guardados en la Biblioteca, se proponen (la dueña los confirma) */
function repPrefillRights(r){if(r.owner&&r.mode==="inspiracion")return;const rs=r.files.map(id=>(mediaById(id)||{}).rights).filter(Boolean);if(!rs.length||rs.length!==r.files.length)return;
  const h=rs[0].holder;if(!rs.every(x=>x.holder===h&&x.basis===rs[0].basis))return;
  if(rs[0].basis==="propio"){if(!r.owner)r.owner="propias"}else if(!r.owner||r.owner==="terceros"){r.owner="terceros";r.holder=r.holder||h;r.basis=r.basis||rs[0].basis;r.evidence=r.evidence||rs[0].evidence||""}}
const libImages=()=>S.media.filter(m=>/^image\//.test(m.mime||"")&&!(m.tags||[]).some(t=>t==="evidencia-derechos"||t==="logo"||t==="copia-publicacion")).sort((a,b)=>String(b.createdAt||"").localeCompare(String(a.createdAt||"")));
function repPickLibrary(r,done){const list=libImages();if(!list.length){toast("La Biblioteca todavía no tiene fotos");return}const sel=[];
  const f=dlgOpen("Elegir de la Biblioteca",`<p class="src">Toca las fotos en el orden en que quieres agregarlas. No se vuelven a subir: se usa el mismo archivo.</p>
   <div class="rep-lib">${list.slice(0,120).map(m=>`<label class="rep-libit"><input type="checkbox" value="${esc(m.id)}" ${r.files.includes(m.id)?"disabled":""}><img data-libimg="${esc(m.id)}" alt=""><span class="rep-libn" aria-hidden="true"></span><small>${esc(m.name||"")}${(m.rights&&m.rights.holder)?" · "+esc(m.rights.holder):""}${r.files.includes(m.id)?" · ya elegida":""}</small></label>`).join("")}</div>`,
   async()=>{const room=REP_MAX-r.files.length;if(sel.length>room)toast(`Solo caben ${room} foto(s) más`);const pick=sel.slice(0,room);
    /* Fotos subidas antes desde Biblioteca: se registran su huella SHA-256 y medidas (el archivo no se toca) */
    for(const id of pick)await ensureMediaMeta(mediaById(id)).catch(()=>{});pick.forEach(id=>{if(!r.files.includes(id))r.files.push(id)});repPrefillRights(r);done()},{saveLabel:"Agregar fotos",wide:true});
  $$("[data-libimg]",f).forEach(img=>{const m=mediaById(img.dataset.libimg);if(m)Store.url(m.ref).then(u=>{if(u)img.src=u}).catch(()=>{})});
  $$(".rep-libit input",f).forEach(c=>c.onchange=()=>{const i=sel.indexOf(c.value);if(c.checked&&i<0)sel.push(c.value);if(!c.checked&&i>=0)sel.splice(i,1);
    $$(".rep-libit",f).forEach(l=>{const v=$("input",l).value;const k=sel.indexOf(v);$(".rep-libn",l).textContent=k<0?"":String(k+1)})})}
const fmtKB=b=>b>1048576?(b/1048576).toFixed(1)+" MB":Math.max(1,Math.round(b/1024))+" KB";
function photoRows(ids,{ctl=true}={}){return`<div class="rep-photos">${ids.map((id,i)=>{const m=mediaById(id);if(!m)return`<div class="rep-ph"><span class="rep-n">${i+1}</span><span class="m-warn">Foto no encontrada</span></div>`;
  return`<div class="rep-ph"><img data-repimg="${esc(m.id)}" alt="Foto ${i+1}"><div class="rep-meta"><b>${i+1}. ${esc(m.name)}</b><small>${m.w?`${m.w}×${m.h} px · `:""}${fmtKB(m.size||0)}${m.sha256?` · huella ${esc(m.sha256.slice(0,10))}…`:""}</small>${m.ref&&m.ref.localOnly?`<small class="m-warn">Guardada solo en este dispositivo (más de 20 MB)</small>`:""}</div>
  ${ctl?`<div class="ctl"><button type="button" data-up="${i}" aria-label="Subir foto ${i+1}" ${i?"":"disabled"}>↑</button><button type="button" data-down="${i}" aria-label="Bajar foto ${i+1}" ${i<ids.length-1?"":"disabled"}>↓</button><button type="button" data-rm="${i}">Quitar</button></div>`:""}</div>`}).join("")}</div>`}
function noPreview(img,m){img.onerror=()=>{const d=document.createElement("span");d.className="rep-noprev";d.textContent=(m&&/hei[cf]/i.test((m.mime||"")+(m.name||"")))?"HEIC: vista previa no disponible en este navegador":"Vista previa no disponible";img.replaceWith(d)}}
function bindPhotoImgs(root){$$("[data-repimg]",root).forEach(img=>{const m=mediaById(img.dataset.repimg);noPreview(img,m);if(m)Store.url(m.ref).then(u=>{if(u)img.src=u}).catch(()=>{})})}
function bindReorder(root,arr,after){const mv=(i,j)=>{if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]];after()};
  $$("[data-up]",root).forEach(b=>b.onclick=()=>mv(+b.dataset.up,+b.dataset.up-1));$$("[data-down]",root).forEach(b=>b.onclick=()=>mv(+b.dataset.down,+b.dataset.down+1));
  $$("[data-rm]",root).forEach(b=>b.onclick=()=>{arr.splice(+b.dataset.rm,1);after()})}
const REP_PHONE_TIP="Puedes subir JPG, PNG o HEIC. El original se guarda tal cual. Si una red necesita otro formato, Content HQ prepara una copia aparte que tú revisas y apruebas antes de usarla.";

function repCan(r){const x=r.inspoId?S.inspo.find(i=>i.id===r.inspoId):null;const own=r.mode==="propias";
  const can={link:own||!!x,photos:r.files.length>0&&r.files.length<=REP_MAX,
    rights:r.owner==="propias"||(r.owner==="terceros"&&rightsOk({holder:r.holder,basis:r.basis,evidence:r.evidence,evidenceMediaId:r.evidenceMediaId,confirmed:r.confirmed})),orig:!!r.useOriginals};
  can.ready=can.link&&can.photos&&can.rights&&can.orig;
  can.miss=[!can.link&&"el enlace (toca «Usar este enlace»)",!can.photos&&"las fotos",!can.rights&&(r.owner?"el permiso del titular":"indicar de quién son las fotos"),!can.orig&&"marcar «Usar originales sin modificar»"].filter(Boolean);return can}
function repWizard(main){const r=repState();const own=r.mode==="propias";const x=r.inspoId?S.inspo.find(i=>i.id===r.inspoId):null;
  const can=repCan(r);const ready=can.ready;const mine=S.items.filter(i=>isRepost(i)&&r.inspoId&&i.inspoId===r.inspoId);
  const stLink=`<li class="panel"><div class="eyebrow">Paso {n} <span class="rep-ok" data-ok="link">${can.link?"✓":""}</span></div><h2>Publicación original</h2>
   ${x?`<dl class="kv"><dt>Enlace</dt><dd>${linkA(x.url,x.url)}</dd><dt>Creador</dt><dd>${esc(x.creator||"—")}</dd><dt>Ficha</dt><dd><a href="#insp" data-goinsp="${esc(x.id)}">Ver la inspiración</a></dd></dl><button type="button" id="rp_chg">Usar otro enlace</button>`
   :`<label>Enlace de Instagram<input id="rp_url" type="url" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://www.instagram.com/p/…" value="${esc(r.url)}"></label><button type="button" class="primary" id="rp_link">Usar este enlace</button><p class="src">Se guarda también en Inspiración (sin duplicados).</p>`}
   ${mine.length?`<p class="src">Ya creaste ${mine.length} publicación(es) desde esta inspiración: ${mine.map(i=>`<a href="#ficha" data-fi="${esc(i.id)}">${esc(i.title)}</a>`).join(", ")}</p>`:""}</li>`;
  const stPhotos=`<li class="panel"><div class="eyebrow">Paso {n} <span class="rep-ok" data-ok="photos">${can.photos?"✓":""}</span></div><h2>${own?"Tus fotografías":"Fotos originales autorizadas"}</h2>
   <p class="src">${own?"Sube una o varias fotos (hasta 10) o elige las que ya están en la Biblioteca. Si es carrusel, ordénalas.":"Adjunta los archivos que te dio el titular o tu distribuidor, en el orden del carrusel original. No uses capturas de pantalla."} Content HQ guarda cada archivo tal cual, con su huella digital (SHA-256), en la Biblioteca.</p>
   <div class="row"><button type="button" class="primary" id="rp_pick">${own?"Subir fotos":"Adjuntar fotos"}</button><button type="button" id="rp_lib">Elegir de la Biblioteca</button><input type="file" id="rp_files" accept="image/*,.heic,.heif,image/heic,image/heif" multiple hidden><span class="src" id="rp_up"></span></div>
   <p class="src">${REP_PHONE_TIP}</p>${r.files.length?photoRows(r.files):""}</li>`;
  const third=`<div class="f2"><label>Titular de las fotos<input id="rp_holder" value="${esc(r.holder)}" placeholder="@cuenta o nombre"></label><label>En qué se basa el permiso<select id="rp_basis"><option value="">Elige…</option>${optList(RIGHTS_BASIS.filter(b=>b[0]!=="propio"),r.basis)}</select></label></div>
   <label>Evidencia (quién lo autorizó, cuándo y dónde)<textarea id="rp_ev" rows="3" placeholder="Ej.: correo de nuestro distribuidor del 1 dic con los archivos y el permiso para redes sociales.">${esc(r.evidence)}</textarea></label>
   <div class="row"><button type="button" id="rp_evpick">${r.evidenceMediaId?"Cambiar comprobante":"Adjuntar comprobante (opcional)"}</button><input type="file" id="rp_evfile" accept="image/*,application/pdf" hidden>${r.evidenceMediaId?`<span class="chip s-terminado">Comprobante guardado</span>`:""}</div>
   <label class="chk"><input type="checkbox" id="rp_conf" ${r.confirmed?"checked":""}> Confirmo que Balloon Store tiene permiso del titular para publicar estas fotos en sus redes.</label>`;
  const stRights=`<li class="panel"><div class="eyebrow">Paso {n} <span class="rep-ok" data-ok="rights">${can.rights?"✓":""}</span></div><h2>${own?"¿De quién son las fotos?":"Permiso de uso"}</h2>
   ${own?`<div class="rep-own" role="radiogroup" aria-label="De quién son las fotos"><label class="chk"><input type="radio" name="rp_own" id="rp_own_p" value="propias" ${r.owner==="propias"?"checked":""}> Son fotos propias de Balloon Store</label><label class="chk"><input type="radio" name="rp_own" id="rp_own_t" value="terceros" ${r.owner==="terceros"?"checked":""}> Son de otra persona o marca (necesito su permiso)</label></div>`:""}
   ${r.owner==="terceros"?third:""}</li>`;
  const stOrig=`<li class="panel"><div class="eyebrow">Paso {n} <span class="rep-ok" data-ok="orig">${can.orig?"✓":""}</span></div><h2>Usar originales sin modificar</h2>
   <label class="chk"><input type="checkbox" id="rp_orig" ${r.useOriginals?"checked":""}> Usar originales sin modificar: sin recortes, filtros, textos, marcas de agua ni elementos encima.</label>
   <p class="src">Se publicarán exactamente estos archivos. Si hay crédito al creador, va en la descripción, no sobre las fotos. Si Instagram necesitara recortar alguna, te lo mostraremos para que decidas.</p>
   <label>${own?"¿Qué muestran las fotos? (opcional, ayuda a Claude con la descripción)":"Texto de la publicación original (opcional, para que Claude lo adapte)"}<textarea id="rp_src" rows="2" placeholder="${own?"Ej.: arco de globos dorados y blancos para una graduación":"Pega aquí el texto original"}">${esc(r.sourceText)}</textarea></label></li>`;
  const steps=(own?[stPhotos,stRights,stOrig]:[stLink,stPhotos,stRights,stOrig]).map((h,i)=>h.replace("Paso {n}","Paso "+(i+1)));
  main.innerHTML=head(own?"Crear publicación desde mis fotografías":"Republicar con permiso",own?"Sube tus fotos originales o elígelas de la Biblioteca. Se publican tal cual, solo cuando tú lo apruebes.":"Publica en Balloon Store las fotos originales de otra cuenta, sin modificarlas, solo con el permiso de su titular. Nada se publica ni se programa desde aquí.",`<a class="btn" href="#nueva">Otro tipo de publicación</a>`)+
  `<ol class="rep-steps">${steps.join("")}</ol>
  <div class="panel rep-go"><button type="button" class="primary m-big" id="rp_create" ${ready?"":"disabled"}>${own?"Crear publicación":"Crear publicación para Balloon Store"}</button>
   <p class="src" id="rp_miss">${ready?"Todo listo. Se creará como borrador pendiente de tu aprobación.":"Falta: "+esc(can.miss.join(", "))+"."}</p></div>`;
  bindPhotoImgs(main);bindReorder(main,r.files,route);
  const refresh=()=>{const c=repCan(r);const b=$("#rp_create",main);if(b)b.disabled=!c.ready;const m=$("#rp_miss",main);if(m)m.textContent=c.ready?"Todo listo. Se creará como borrador pendiente de tu aprobación.":"Falta: "+c.miss.join(", ")+".";
    $$("[data-ok]",main).forEach(e=>e.textContent=c[e.dataset.ok]?"✓":"")};
  const val=(id,k,ev="input")=>{const el=$(id,main);if(el)el.addEventListener(ev,()=>{r[k]=el.type==="checkbox"?el.checked:el.value;refresh()})};
  val("#rp_holder","holder");val("#rp_basis","basis","change");val("#rp_ev","evidence");val("#rp_conf","confirmed","change");val("#rp_orig","useOriginals","change");val("#rp_src","sourceText");val("#rp_url","url");
  $$('input[name="rp_own"]',main).forEach(o=>o.onchange=()=>{r.owner=o.value;if(r.owner==="propias"){r.confirmed=false}route()});
  const on=(id,fn)=>{const b=$(id,main);if(b)b.onclick=fn};
  on("#rp_chg",()=>{r.inspoId="";r.url="";route()});
  on("#rp_link",async()=>{const u=String(($("#rp_url",main)||{}).value||"").trim();if(!/^https?:\/\/\S+\.\S+/i.test(u)&&!/instagram\.com\//i.test(u)){toast("Pega un enlace válido");return}
    const res=await inspoQuickSave({url:u,source:"Republicar con permiso"});const doc=res.dup||res.doc;r.inspoId=doc.id;r.url=doc.url;r.creator=doc.creator||"";if(!r.holder)r.holder=r.creator;toast(res.dup?"Ya la tenías guardada: se usará esa ficha":"Guardada en Inspiración");route()});
  $$("[data-goinsp]",main).forEach(a=>a.onclick=e=>{e.preventDefault();S.inspId=a.dataset.goinsp;goHash("#insp")});
  $$("[data-fi]",main).forEach(a=>a.onclick=e=>{e.preventDefault();S.fichaId=a.dataset.fi;goHash("#ficha")});
  on("#rp_pick",()=>$("#rp_files",main).click());on("#rp_lib",()=>repPickLibrary(r,route));
  $("#rp_files",main).onchange=async e=>{const fs=[...e.target.files];if(!fs.length)return;$("#rp_up",main).textContent="Guardando "+fs.length+" foto(s)…";
    try{const n=await repAddFiles(fs,r);toast(n+" foto(s) agregada(s)")}catch(err){toast("No se guardó: "+(err.message||err))}route()};
  on("#rp_evpick",()=>$("#rp_evfile",main).click());
  const evf=$("#rp_evfile",main);if(evf)evf.onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const ref=await Store.putBlob(f);const m={id:uid(),name:f.name,mime:f.type,size:f.size,tags:["evidencia-derechos"],ref,createdAt:nowISO()};
    await Store.save("media",m);S.media.push(m);r.evidenceMediaId=m.id;toast("Comprobante guardado")}catch(err){toast("No se guardó: "+(err.message||err))}route()};
  on("#rp_create",async()=>{if(!repCan(r).ready)return;const x2=r.inspoId?S.inspo.find(i=>i.id===r.inspoId):null;const mine2=r.owner==="propias";
    const rights=mine2?{holder:BRAND.name,basis:"propio",evidence:"Fotos propias de Balloon Store",evidenceMediaId:"",confirmed:true,confirmedBy:"owner",at:nowISO()}
      :{holder:r.holder.trim(),basis:r.basis,evidence:r.evidence.trim(),evidenceMediaId:r.evidenceMediaId||"",confirmed:true,confirmedBy:"owner",at:nowISO()};
    const credit=mine2?"":(r.holder||r.creator||"").trim();
    const it=newItem({type:"carrusel",status:"revision",pubStatus:"pendiente",origin:own?"fotos":"inspiracion",title:mine2?"Mis fotos · "+fmtDT(nowISO()):"Republicar · "+(credit||"publicación"),originalMedia:[...r.files],useOriginals:true,rights,
      credit,sourceUrl:r.url||"",sourceText:r.sourceText||"",inspoId:r.inspoId||"",refs:x2?[{kind:"inspiracion",id:x2.id,label:(x2.creator||"Inspiración")+" · "+inspoCol(x2),url:x2.url}]:[],
      line:/anagram/i.test(credit)?"Globos metálicos Anagram":"",pubNetworks:["instagram","facebook"],pubAt:"",caption:"",captionFb:"",sameCaption:true});
    logIt(it,(own?"Creada desde «Subir mis fotografías»":"Creada desde «Republicar con permiso»")+" con "+it.originalMedia.length+" foto(s) original(es)");await addItem(it);
    /* Los derechos y la atribución quedan también en cada foto de la Biblioteca, para reutilizarlas después */
    for(const id of it.originalMedia){const m=mediaById(id);if(!m)continue;m.rights={holder:rights.holder,basis:rights.basis,evidence:rights.evidence,evidenceMediaId:rights.evidenceMediaId,at:rights.at};if(credit)m.credit=credit;
      m.tags=[...(m.tags||[]).filter(t=>t!=="original-propia"&&t!=="original-autorizado"),mine2?"original-propia":"original-autorizado"];
      m.usedIn=[...new Set([...(m.usedIn||[]),it.id])];await Store.save("media",m)}
    if(x2){histAdd(x2,"Republicación creada: "+it.title);if(x2.status!=="utilizada")x2.status="en_produccion";await saveDoc("inspo",x2)}
    S.rep=null;S.repItem=it.id;toast("Publicación creada como borrador pendiente de aprobación");route()})}

/* «+ Nueva publicación»: un solo punto de entrada que reutiliza los flujos existentes */
VIEWS.nueva=main=>{main.innerHTML=head("Nueva publicación","Elige cómo quieres crearla. Todo queda como borrador hasta que lo apruebes.")+
  `<div class="nv-grid">
   <button type="button" class="nv-card primary-card" id="nv_fotos"><b>Subir mis fotografías</b><span>Una o varias fotos originales desde tu iPhone o computadora, o de la Biblioteca. Se publican sin modificar.</span></button>
   <button type="button" class="nv-card" id="nv_insp"><b>Desde una inspiración de Instagram</b><span>Pega el enlace y adjunta las fotos originales autorizadas por su titular.</span></button>
   <a class="nv-card" href="#carrusel"><b>Diseñar un carrusel con plantillas</b><span>Editor por capas con textos y la marca de Balloon Store.</span></a>
   <a class="nv-card" href="#publicar"><b>Reel con video</b><span>Sube un video y Claude prepara la edición para que la apruebes.</span></a></div>`;
  $("#nv_fotos",main).onclick=()=>repStart(null,"propias");$("#nv_insp",main).onclick=()=>repStart(null,"inspiracion")};
if(typeof M_TABS!=="undefined")M_TABS[0][3].push("nueva");

/* --- Vista previa como en Instagram (las fotos se ven completas; Instagram recorta todas a la proporción de la primera) --- */
const igR=m=>{const r=m&&m.w&&m.h?m.w/m.h:0.8;return Math.min(1.91,Math.max(0.8,r))};
const IGI={heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',com:'<path d="M20 12a8 8 0 1 1-3.2-6.4L20 4l-.8 4A8 8 0 0 1 20 12z"/>',send:'<path d="M21 4 3 11l7 3 3 7z"/><path d="M10 14 21 4"/>',save:'<path d="M6 3h12v18l-6-5-6 5z"/>'};
const igi=k=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">${IGI[k]}</svg>`;
/* Lo que Instagram RECHAZA (no se puede aceptar, hay que corregirlo): formato distinto de JPG y primera foto fuera de 4:5 a 1.91:1 (API de Instagram). */
const isJpeg=m=>/^image\/jpe?g$/i.test((m&&m.mime)||"")||/\.jpe?g$/i.test((m&&m.name)||"");
const isPng=m=>/^image\/png$/i.test((m&&m.mime)||"")||/\.png$/i.test((m&&m.name)||"");
const isHeic=m=>/^image\/hei[cf]/i.test((m&&m.mime)||"")||/\.hei[cf]$/i.test((m&&m.name)||"");
const fmtName=m=>isJpeg(m)?"JPG":isPng(m)?"PNG":isHeic(m)?"HEIC":(String((m&&m.mime)||"").replace(/^image\//,"").toUpperCase()||"desconocido");
const NET_L={instagram:"Instagram",facebook:"Facebook"};
/* Formatos que acepta cada red (API de Instagram: solo JPG; Facebook: JPG o PNG) */
const fmtOkFor=(net,m)=>net==="instagram"?isJpeg(m):(isJpeg(m)||isPng(m));
const igRatioBad=m=>{const r=m&&m.w&&m.h?m.w/m.h:0;return!!r&&(r<0.8-0.005||r>1.91+0.005)};
APPROVAL_FIELDS.push("pubCopies");
/* Lo que se publicaría en cada red: el original, o la copia que la dueña aprobó cuando el original no es compatible */
function effMediaFor(it,net){return(it.originalMedia||[]).map((id,i)=>{const m=mediaById(id);if(!m)return null;
  const fmtBad=!fmtOkFor(net,m),ratioBad=net==="instagram"&&i===0&&igRatioBad(m);if(!fmtBad&&!ratioBad)return m;
  const c=(it.pubCopies||{})[id];const cm=c&&c.approved&&c.derivedSha===m.sha256&&mediaById(c.mediaId);if(cm&&(!ratioBad||c.fit!=="none"))return cm;return m}).filter(Boolean)}
function netBlockers(it,net){const out=[];const ms=effMediaFor(it,net);const L=NET_L[net]||net;
  ms.forEach((m,i)=>{if(m.ref&&(m.ref.localOnly||(m.ref.kind==="idb"&&Store.mode==="cloud")))out.push(`Foto ${i+1} (${m.name}): pesa más de 20 MB y quedó guardada solo en el navegador donde la subiste; no se puede programar ni verse en tus otros equipos. Súbela en un tamaño menor.`);
    if(!m.sha256)out.push(`Foto ${i+1} (${m.name}): falta su huella de verificación. Vuelve a elegirla en la publicación.`)});
  ms.forEach((m,i)=>{if(!fmtOkFor(net,m))out.push(`Foto ${i+1} (${fmtName(m)}): ${L} necesita ${net==="instagram"?"JPG":"JPG o PNG"}. Prepara una copia compatible y apruébala, o quita ${L}.`)});
  if(net==="instagram"&&ms[0]&&igRatioBad(ms[0]))out.push(`La primera foto (${ms[0].w}×${ms[0].h}) está fuera de la proporción que acepta Instagram (de 4:5 a 1.91:1): Instagram la rechazaría. Prepara una copia ajustada y apruébala, o pon primero otra foto.`);
  return out}
function igBlockers(it){return netBlockers(it,"instagram")}
function igWarnings(it){const ms=effMediaFor(it,"instagram");const out=[];if(!ms.length)return out;
  const r0=ms[0].w&&ms[0].h?ms[0].w/ms[0].h:0;
  ms.slice(1).forEach((m,i)=>{const r=m.w&&m.h?m.w/m.h:0;if(r&&r0&&Math.abs(r-igR(ms[0]))>0.02)out.push(`La foto ${i+2} tiene otra proporción: Instagram la recortará a la de la primera.`)});return out}
/* Copia compatible: JPG de alta calidad; solo si la dueña lo pide, la revisa y la aprueba. El original no se toca. */
const COPY_MAXPX=16e6;/* límite de imagen del iPhone para prepararla en el navegador */
async function makeCopy(orig,{fit="none"}={}){const blob=await Store.getBlob(orig.ref);if(!blob)throw new Error("No se encontró el archivo original.");
  let bm;try{bm=await createImageBitmap(blob,{imageOrientation:"from-image"})}catch(e){throw new Error(isHeic(orig)?"Este navegador no puede leer fotos HEIC. Abre Content HQ en tu iPhone (Safari) para preparar la copia.":"No se pudo leer la foto.")}
  const W0=bm.width,H0=bm.height,r=W0/H0,t=Math.min(1.91,Math.max(0.8,r));let sx=0,sy=0,sw=W0,sh=H0,W=W0,H=H0,dx=0,dy=0,dw=W0,dh=H0;
  if(fit!=="none"&&Math.abs(t-r)>0.001){if(fit==="crop"){if(r>t){sw=Math.round(H0*t);sx=Math.round((W0-sw)/2)}else{sh=Math.round(W0/t);sy=Math.round((H0-sh)/2)}W=dw=sw;H=dh=sh}
    else{if(r>t){H=Math.round(W0/t);dy=Math.round((H-H0)/2)}else{W=Math.round(H0*t);dx=Math.round((W-W0)/2)}}}
  const k=W*H>COPY_MAXPX?Math.sqrt(COPY_MAXPX/(W*H)):1;const cw=Math.round(W*k),ch=Math.round(H*k);
  const c=document.createElement("canvas");c.width=cw;c.height=ch;const x=c.getContext("2d");x.fillStyle="#FFFFFF";x.fillRect(0,0,cw,ch);
  x.drawImage(bm,sx,sy,sw,sh,dx*k,dy*k,dw*k,dh*k);if(bm.close)bm.close();
  const out=await new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(new Error("No se pudo crear la copia.")),"image/jpeg",0.95));
  return{blob:out,w:cw,h:ch,scale:k,fit:fit!=="none"&&Math.abs(t-r)>0.001?fit:"none"}}
function copyDlg(it,i,done){const id=it.originalMedia[i];const m=mediaById(id);if(!m)return;const ratio=(it.pubNetworks||[]).includes("instagram")&&i===0&&igRatioBad(m);let made=null,fit=ratio?"pad":"none";
  const f=dlgOpen("Copia compatible para publicar",`<p class="src">El original <b>${esc(m.name)}</b> (${fmtName(m)}${m.w?`, ${m.w}×${m.h}`:""}) no se modifica. Se crea una <b>copia JPG aparte</b>, solo para publicar, que debes revisar y aprobar.</p>
   ${ratio?`<fieldset class="fmts"><legend>Proporción para Instagram</legend><label class="ck"><input type="radio" name="fit" value="pad" checked> Agregar márgenes blancos (no se pierde nada de la foto)</label><label class="ck"><input type="radio" name="fit" value="crop"> Recortar al centro</label></fieldset>`:""}
   <button type="button" class="primary" id="cp_go">Preparar vista previa</button><p class="src" id="cp_st"></p><div class="rep-cmp" id="cp_out"></div>
   <label class="chk"><input type="checkbox" name="ok" id="cp_ok"> Revisé la copia y apruebo usarla para publicar</label>`,
   async g=>{if(!made){toast("Primero prepara la vista previa");return false}if(!g.elements.ok.checked){toast("Marca que revisaste y apruebas la copia");return false}
     const base=String(m.name||"foto").replace(/\.[^.]+$/,"");const file=new File([made.blob],base+"-copia-publicacion.jpg",{type:"image/jpeg"});
     const ref=await Store.putBlob(file);const sha=await sha256Hex(made.blob).catch(()=>"");
     const cm={id:uid(),name:file.name,mime:"image/jpeg",size:made.blob.size,w:made.w,h:made.h,sha256:sha,tags:["copia-publicacion"],derivedFrom:{id:m.id,sha256:m.sha256,name:m.name},
       transform:{format:"jpeg",quality:0.95,fit:made.fit,scale:+made.scale.toFixed(4)},rights:m.rights,credit:m.credit||"",ref,createdAt:nowISO()};
     await Store.save("media",cm);S.media.push(cm);
     it.pubCopies={...(it.pubCopies||{}),[id]:{mediaId:cm.id,approved:true,by:"owner",at:nowISO(),fit:made.fit,derivedSha:m.sha256}};
     logIt(it,`Copia compatible aprobada para la foto ${i+1} (${fmtName(m)} → JPG${made.fit!=="none"?", "+(made.fit==="pad"?"márgenes":"recorte"):""})`);await touch(it,true);done()},{saveLabel:"Guardar copia aprobada",wide:true});
  $$('input[name="fit"]',f).forEach(rb=>rb.onchange=()=>{fit=rb.value;made=null;$("#cp_out",f).innerHTML="";$("#cp_ok",f).checked=false});
  $("#cp_go",f).onclick=async()=>{const st=$("#cp_st",f);st.innerHTML=`<span class="spin"></span>Preparando…`;$("#cp_ok",f).checked=false;
    try{made=await makeCopy(m,{fit});const uo=await Store.url(m.ref).catch(()=>""),uc=URL.createObjectURL(made.blob);
      st.textContent=made.scale<1?"La copia se reduce para que el iPhone pueda prepararla. Revísala con calma.":"";
      $("#cp_out",f).innerHTML=`<figure><img data-cpo alt="Original"><figcaption><b>Original</b> · ${fmtName(m)} · ${m.w?`${m.w}×${m.h} px · `:""}${fmtKB(m.size||0)} · no cambia</figcaption></figure>
       <figure><img src="${uc}" alt="Copia para publicar"><figcaption><b>Copia para publicar</b> · JPG · ${made.w}×${made.h} px · ${fmtKB(made.blob.size)}${made.fit==="pad"?" · márgenes blancos":made.fit==="crop"?" · recorte al centro":""}</figcaption></figure>`;
      const io=$("[data-cpo]",f);noPreview(io,m);if(uo)io.src=uo}
    catch(e){made=null;st.textContent=e.message||String(e)}}}
function igPreviewHTML(it,net="instagram"){const ms=effMediaFor(it,net);const cap=String(it[net==="facebook"?"captionFb":"caption"]||"");const long=cap.length>125||cap.split("\n").length>2;
  const short=cap.split("\n").slice(0,2).join("\n").slice(0,125);
  return`<figure class="igp" aria-label="Vista previa como en Instagram"><div class="igp-h"><span class="igp-av" aria-hidden="true"><i style="background:#54C1FA"></i><i style="background:#EA4566"></i><i style="background:#FFD400"></i><i style="background:#7ED957"></i></span><b>${esc(BRAND.name)}</b><span class="igp-dot3" aria-hidden="true">•••</span></div>
  <div class="igp-media" style="aspect-ratio:${igR(ms[0]).toFixed(4)}"><div class="igp-track">${ms.map((m,i)=>`<div class="igp-slide"><img data-igm="${esc(m.id)}" alt="Foto ${i+1} de ${ms.length}" draggable="false"></div>`).join("")||`<div class="igp-slide igp-empty">Sin fotos</div>`}</div>
   ${ms.length>1?`<span class="igp-count">1/${ms.length}</span><button type="button" class="igp-nav igp-prev" aria-label="Foto anterior">‹</button><button type="button" class="igp-nav igp-next" aria-label="Foto siguiente">›</button>`:""}</div>
  <div class="igp-bar"><span class="igp-ic">${igi("heart")}${igi("com")}${igi("send")}</span><span class="igp-dots">${ms.length>1?ms.map((_,i)=>`<i class="${i?"":"on"}"></i>`).join(""):""}</span><span class="igp-ic igp-r">${igi("save")}</span></div>
  <figcaption class="igp-cap"><b>${esc(BRAND.name)}</b> <span class="igp-txt" data-full="0">${esc(long?short+"…":cap||"(sin descripción)")}</span></figcaption>
  ${long?`<button type="button" class="igp-mas">Ver descripción completa</button>`:""}</figure>`}
function bindIgPreview(root,it,net="instagram"){const fig=$(".igp",root);if(!fig)return;const cap=String(it[net==="facebook"?"captionFb":"caption"]||"");
  $$("[data-igm]",fig).forEach(img=>{const m=mediaById(img.dataset.igm);noPreview(img,m);if(m)Store.url(m.ref).then(u=>{if(u)img.src=u}).catch(()=>{})});
  const tr=$(".igp-track",fig),n=$$(".igp-slide",fig).length;const upd=()=>{const i=Math.round(tr.scrollLeft/Math.max(1,tr.clientWidth));const c=$(".igp-count",fig);if(c)c.textContent=(i+1)+"/"+n;$$(".igp-dots i",fig).forEach((d,j)=>d.classList.toggle("on",i===j))};
  tr.addEventListener("scroll",()=>requestAnimationFrame(upd),{passive:true});
  const go=d=>tr.scrollBy({left:d*tr.clientWidth,behavior:"smooth"});const p=$(".igp-prev",fig),nx=$(".igp-next",fig);if(p)p.onclick=()=>go(-1);if(nx)nx.onclick=()=>go(1);
  const mas=$(".igp-mas",fig);if(mas)mas.onclick=()=>{const t=$(".igp-txt",fig);const full=t.dataset.full==="1";t.textContent=full?cap.split("\n").slice(0,2).join("\n").slice(0,125)+"…":cap;t.dataset.full=full?"0":"1";mas.textContent=full?"Ver descripción completa":"Ver menos"}}

/* --- Descripción comercial: Claude dentro de la página (permiso de la dueña) o plantilla sin IA --- */
function repTemplate(it){const cr=it.credit||"";const own=(it.rights||{}).basis==="propio";const tags=["#globos","#globosmetalicos","#decoracionconglobos","#decoradoras","#fiestas","#balloonstore"];
  if(/navidad|navideñ|christmas|winter|invierno|frost|nieve|season/i.test((it.sourceText||"")+" "+(it.title||"")))tags.splice(2,0,"#globosnavideños","#decoracionnavideña");
  if(/anagram/i.test(cr+" "+(it.line||"")))tags.push("#anagram");
  const desc=String(it.sourceText||"").trim().split("\n")[0].slice(0,180);
  return[own?(desc?`✨ ${desc.charAt(0).toUpperCase()+desc.slice(1)}${/[.!?…]$/.test(desc)?"":"."}`:"✨ Ideas reales para tu próxima decoración con globos."):`✨ Te compartimos esta idea${cr?" de "+cr:""} para inspirar tus próximas decoraciones con globos.`,"",cr?`📸 Fotos y diseño: ${cr}`:"","",
    `En ${BRAND.name} encuentras globos para tus montajes y eventos. Pregúntanos por los modelos que te gustaron.`,`🛒 Visita ${BRAND.site} o escríbenos por WhatsApp para hacer tu pedido.`,"",[...new Set(tags)].join(" ")].filter((l,i,a)=>!(l===""&&(i===0||a[i-1]===""))).join("\n")}
function repPrompt(it,withImages){const own=(it.rights||{}).basis==="propio";return`Eres el copywriter de ${BRAND.name} (${BRAND.site}), tienda mexicana de globos que vende a ${BRAND.audiences.join(", ")}.
${own?`Escribe UNA descripción para Instagram y Facebook en español de México para ${it.originalMedia.length>1?"un carrusel con fotos":"una foto"} propia(s) de ${BRAND.name}.
Lo que la dueña dice de las fotos: «${String(it.sourceText||"(no lo indicó)").slice(0,800)}»`:`Escribe UNA descripción para Instagram y Facebook en español de México para republicar, con permiso, las fotos originales de ${it.credit||"otra cuenta"}.
Texto de la publicación original: «${String(it.sourceText||"(no disponible)").slice(0,800)}»`}
${withImages?"Te adjunto las fotos: describe solo lo que se ve en ellas.\n":""}Reglas obligatorias:
- Destaca los globos que se ven, sin inventar modelos, marcas, nombres de colección, medidas ni colores que no estén en las fotos o en el texto.
${own?"- No acredites a otra cuenta: las fotos son de Balloon Store.":`- Menciona a ${it.credit||"la cuenta original"} como creador original de las fotos.`}
- Invita a conocer los globos en ${BRAND.name} y cierra con un llamado a comprar en ${BRAND.site} o por WhatsApp.
- NO menciones precios, existencias, disponibilidad, descuentos, envíos ni fechas de entrega.
- Tono cercano y comercial, 2 a 4 emojis como máximo, entre 6 y 10 hashtags en español al final (puede ir #balloonstore).
Responde solo con el texto de la descripción, sin comillas ni explicaciones.`}
async function repGenerate(it){const s=await getSample();
  if(!s)return{text:repTemplate(it),source:"plantilla",note:"Claude no está disponible en esta vista: se usó la plantilla."};
  let images;try{const lim=typeof s.limits==="function"?await s.limits():null;if(lim&&lim.images){images=[];for(const id of it.originalMedia.slice(0,4)){const m=mediaById(id);const bl=m&&await Store.getBlob(m.ref).catch(()=>null);if(bl&&bl.size<8e6)images.push(bl)}}}catch(e){images=undefined}
  try{const r=await s(repPrompt(it,!!(images&&images.length)),{modelTier:"default",...(images&&images.length?{images}:{})});let t=String((r&&r.text)||"").trim().replace(/^["«]|["»]$/g,"");if(!t)throw{code:"vacío"};
    if(it.credit&&!t.toLowerCase().includes(it.credit.toLowerCase()))t+=`\n\n📸 Fotos: ${it.credit}`;return{text:t,source:"claude"}}
  catch(e){return{text:repTemplate(it),source:"plantilla",note:e&&e.code==="not_granted"?"No diste permiso para usar Claude: se usó la plantilla.":"Claude no respondió: se usó la plantilla."}}}

/* --- Integración técnica con Metricool: PREPARADA Y DESACTIVADA ---
   Credenciales: la página usaría el conector de Metricool de la dueña en claude.ai (capacidad mcp del Artifact); nunca hay claves en la página.
   Fotos: Metricool solo acepta URLs públicas (o Google Drive/Dropbox); la subida está pendiente de decisión (docs/PROPUESTA-REPUBLICAR.md).
   Verificación: solo con la aprobación vigente de esta versión, fotos con la misma huella y fecha futura; después, getScheduledPosts. */
const METRICOOL_SEND_ENABLED=false;
function metricoolPayloads(it,{brandId="",mediaUrls={},test=false}={}){const nets=(it.pubNetworks||[]).filter(n=>NET_L[n]);const groups=new Map();
  for(const n of nets){const t=String(it[(REP_NETS.find(x=>x[0]===n)||[])[2]]||"");const ms=effMediaFor(it,n);const k=t+"|"+ms.map(m=>m.id).join(",");
    if(!groups.has(k))groups.set(k,{text:t,ms,nets:[]});groups.get(k).nets.push(n)}
  const when=test?"2030-12-31T10:00":String(it.pubAt||"");
  return[...groups.values()].map(({text,ms,nets:ns})=>({blogId:String(brandId||"(brandId de Metricool)"),date:when+":00",info:{text:test?"PRUEBA TÉCNICA · NO PUBLICAR · "+text:text,
    media:ms.map((m,i)=>mediaUrls[m.id]||`(URL temporal pendiente · ${m.name} · sha256 ${String(m.sha256||"").slice(0,12)})`),providers:ns.map(network=>({network})),
    publicationDate:{dateTime:when+":00",timezone:"America/Mexico_City"},autoPublish:!test,draft:!!test,firstCommentText:"",shortener:false,descendants:[],mediaAltText:[],smartLinkData:{ids:[]},
    ...(ns.includes("instagram")?{instagramData:{type:"POST",isAiGenerated:false}}:{}),...(ns.includes("facebook")?{facebookData:{type:"POST"}}:{})},
    files:ms.map(m=>({id:m.id,name:m.name,sha256:m.sha256,copyOf:(m.derivedFrom||{}).id||""})),approval:{rev:(it.approval||{}).rev||"",by:(it.approval||{}).by||""}}))}
async function metricoolPreflight(it){const checks=[];const add=(ok,t)=>checks.push({ok,t});
  add(!!(it.approval&&it.approval.by==="owner"),"Aprobada por la dueña");
  add(!!(it.approval&&contentRev(it)===it.approval.rev),"La versión actual es exactamente la aprobada (huella "+((it.approval||{}).rev||"—")+")");
  const iss=approvalIssues(it,{source:"publicar"}).filter(x=>!/Modo de prueba/.test(x));add(!iss.length,iss.length?"Pendiente: "+iss.join(" "):"Fotos, permiso, descripciones, redes y fecha completos");
  for(const[i,id]of(it.originalMedia||[]).entries()){const m=mediaById(id);let ok=false;try{const b=m&&await Store.getBlob(m.ref);ok=!!(b&&m.sha256&&(await sha256Hex(b))===m.sha256)}catch(e){}
    add(ok,`Foto ${i+1} sin modificar (misma huella SHA-256)`)}
  const copies=[...new Set((it.pubNetworks||[]).flatMap(n=>NET_L[n]?effMediaFor(it,n):[]).filter(m=>m.derivedFrom))];
  for(const cm of copies){let ok=false;try{const b=await Store.getBlob(cm.ref);ok=!!(b&&cm.sha256&&(await sha256Hex(b))===cm.sha256)}catch(e){}add(ok,`Copia aprobada ${cm.name} sin cambios`)}
  add(!(typeof TEST_MODE!=="undefined"&&TEST_MODE),"No es modo de prueba");
  add(METRICOOL_SEND_ENABLED,"Envío a Metricool activado por la dueña (hoy: desactivado)");
  return checks}

/* --- Programar en Metricool ---
   1) «Autorizar programación»: la dueña autoriza ESTA versión aprobada (publishRequest con la huella, redes, fecha y archivos por red).
   2) «Enviar a Metricool»: solo si publishRequestValid(item); vuelve a comprobar huellas SHA-256, sube cada archivo con un enlace temporal,
      crea UNA publicación por grupo de redes con texto idéntico y verifica con getScheduledPosts que quedó programada CON las fotos
      ya copiadas a Metricool (no en el enlace temporal). Si algo no cuadra, queda «No confirmado» y no se reintenta solo.
   En producción no hay conector de envío (metricoolDeps() devuelve null): el botón queda desactivado hasta que la dueña lo active.
   La vista previa con datos de ejemplo inyecta un conector SIMULADO (window.__chqMetricoolDemo) para probar el recorrido completo. */
function metricoolDeps(){const d=window.__chqMetricoolDemo;return d&&d.simulado===true?d:null}
function repAuthorize(it){if(!it.approval||contentRev(it)!==it.approval.rev){toast("Primero aprueba esta versión");return false}
  if(!it.pubAt||new Date(it.pubAt)<new Date()){toast("Elige una fecha y hora futura");return false}
  const nets=(it.pubNetworks||[]).filter(n=>NET_L[n]);const captions={},files={};
  for(const n of nets){captions[n]=String(it[(REP_NETS.find(x=>x[0]===n)||[])[2]]||"");files[n]=effMediaFor(it,n).map(m=>({id:m.id,sha256:m.sha256}))}
  it.publishRequest={mode:"schedule",at:it.pubAt,networks:nets,captions,files,coverId:it.coverMediaId,mediaId:it.finalMediaId||"",rev:it.approval.rev,approvedBy:"owner",status:"pendiente",requestedAt:nowISO(),tz:"America/Mexico_City"};
  logIt(it,`Programación autorizada por la dueña: ${nets.map(n=>NET_L[n]).join(" y ")} · ${String(it.pubAt).replace("T"," ")} · versión ${it.approval.rev}`);return true}
const dayISO=(s,d)=>{const x=new Date(String(s).slice(0,10)+"T12:00:00");x.setDate(x.getDate()+d);return x.toISOString().slice(0,10)};
/* Clave única de envío: misma versión, fecha, redes, textos y archivos ⇒ misma clave. Impide programar dos veces lo mismo. */
function metricoolSendKey(it){const p=it.publishRequest||{};return hashStr(stableStr({rev:p.rev,at:p.at,networks:p.networks,captions:p.captions,files:p.files}))}
/* Ruta en el bucket privado: minúsculas y extensión real (jpg o png) */
const mcPath=(it,m)=>`programar/${String(it.publishRequest.at).slice(0,10)}/${String(it.id).toLowerCase().replace(/[^a-z0-9-]/g,"-")}/${String(m.id).toLowerCase().replace(/[^a-z0-9-]/g,"-")}.${isPng(m)?"png":"jpg"}`;
const mcSameDT=(f,when)=>String((f.publicationDate||{}).dateTime||"").slice(0,16)===when;
const mcList=r=>{const d=(r&&r.data)||r;return Array.isArray(d)?d:[]};
/* Una publicación igual ya programada (mismo texto, fecha y redes): se adopta en vez de crear otra */
function metricoolFindTwin(list,p){const when=String(p.info.publicationDate.dateTime).slice(0,16);const nets=p.info.providers.map(x=>x.network);
  return list.find(f=>f&&!f.draft&&mcSameDT(f,when)&&f.text===p.info.text&&nets.every(n=>(f.providers||[]).some(x=>x.network===n)))||null}
/* Verificación después de enviar. Función pura: la usan la página y el procesador de Claude Code. */
function metricoolVerify(created,list,when){for(const c of created){const f=list.find(x=>String(x.id)===String(c.id)||(c.uuid&&x.uuid===c.uuid));const media=(f&&f.media)||[];
    c.checks={encontrada:!!f,fecha:!!f&&mcSameDT(f,when),redes:!!f&&c.networks.every(n=>(f.providers||[]).some(x=>x.network===n)),texto:!!f&&f.text===c.text,
      fotos:!!f&&media.length===c.n&&media.every(u=>u&&!(c.temp||[]).includes(u)),noBorrador:!!f&&!f.draft};
    c.verified=Object.values(c.checks).every(Boolean);delete c.temp}
  return created.length>0&&created.every(c=>c.verified)}
const MC_CHECK_L={encontrada:"no aparece en Metricool",fecha:"otra fecha u hora",redes:"faltan redes",texto:"el texto no coincide",fotos:"faltan fotos o siguen en el enlace temporal",noBorrador:"quedó como borrador"};
async function mcSave(it,patch,msg){it.publishRequest={...it.publishRequest,...patch};if(msg)logIt(it,msg);await touch(it,true)}
function mcFinish(it,created,okAll,deps){const pub={...(it.publicacion||{})};
  for(const c of created)for(const n of c.networks)pub[n]={estado:okAll?"programado":"no confirmado",metricoolId:c.id,metricoolUuid:c.uuid||"",plannerUrl:c.plannerUrl||"",verificado:c.verified};
  pub.programadoEn=nowISO();if(deps.simulado)pub.simulado=true;it.publicacion=pub;
  const bad=created.filter(c=>!c.verified).map(c=>c.networks.map(n=>NET_L[n]).join(" y ")+": "+Object.entries(c.checks||{}).filter(([,v])=>!v).map(([k])=>MC_CHECK_L[k]||k).join(", "));
  it.publishRequest={...it.publishRequest,status:okAll?"hecho":"error",metricool:created,doneAt:nowISO(),error:okAll?"":"Metricool no confirmó todo · "+bad.join(" · ")};
  logIt(it,okAll?`${deps.simulado?"[SIMULACIÓN] ":""}Programado en Metricool y verificado (${created.map(c=>c.id+(c.existing?" ya existía":"")).join(", ")})`:`${deps.simulado?"[SIMULACIÓN] ":""}Enviado a Metricool pero NO confirmado: ${bad.join(" · ")}`)}
function mcRange(pr,brand){return{brandId:String(brand.id),fromDate:dayISO(pr.at,-1)+"T00:00:00",toDate:dayISO(pr.at,1)+"T23:59:59",timezone:brand.tz||pr.tz||"America/Mexico_City"}}
async function metricoolSchedule(it,deps){
  if(!deps)throw new Error("El envío a Metricool no está activado.");
  const st0=(it.publishRequest||{}).status;
  if(st0==="hecho")throw new Error("Esta publicación ya está programada en Metricool: no se vuelve a enviar.");
  if(st0==="enviando"||st0==="error")throw new Error("Hubo un envío que no terminó: usa «Comprobar en Metricool» antes de reintentar.");
  if(!publishRequestValid(it))throw new Error("No hay una autorización válida para esta versión.");
  const pr=it.publishRequest;const key=metricoolSendKey(it);
  const twin=S.items.find(x=>x.id!==it.id&&x.publishRequest&&x.publishRequest.sendKey===key&&["enviando","hecho"].includes(x.publishRequest.status));
  if(twin)throw new Error(`Ya se envió una publicación idéntica («${twin.title}»): no se duplica.`);
  const pre=(await metricoolPreflight(it)).filter(c=>!/Envío a Metricool activado/.test(c.t));const bad=pre.filter(c=>!c.ok);if(bad.length)throw new Error(bad.map(c=>c.t).join(" · "));
  for(const n of pr.networks){const now=effMediaFor(it,n).map(m=>m.id).join(",");if(now!==(pr.files[n]||[]).map(f=>f.id).join(","))throw new Error(`Los archivos de ${NET_L[n]} no coinciden con lo autorizado.`)}
  /* Bloqueo guardado ANTES de subir o crear: si la página se cierra a medio envío, no se vuelve a enviar a ciegas */
  await mcSave(it,{status:"enviando",sendKey:key,sendStartedAt:nowISO(),error:""},"Envío a Metricool iniciado");
  try{const files=[...new Map(pr.networks.flatMap(n=>effMediaFor(it,n)).map(m=>[m.id,m])).values()];const urls={};
    for(const m of files){const blob=await Store.getBlob(m.ref);const sha=await sha256Hex(blob);if(sha!==m.sha256)throw new Error(`La foto ${m.name} cambió: no se envía.`);
      urls[m.id]=await deps.upload(blob,{path:mcPath(it,m),sha256:sha,mime:m.mime})}
    const brand=await deps.brand();const payloads=metricoolPayloads(it,{brandId:brand.id,mediaUrls:urls});const range=mcRange(pr,brand);
    const before=mcList(await deps.call("getScheduledPosts",range));const created=[];
    for(const p of payloads){if(p.info.draft||!p.info.autoPublish)throw new Error("Error interno: el envío real no puede ser borrador.");
      const base={networks:p.info.providers.map(x=>x.network),text:p.info.text,n:p.info.media.length,temp:p.info.media};const ex=metricoolFindTwin(before,p);
      if(ex){created.push({...base,id:ex.id,uuid:ex.uuid||"",plannerUrl:ex.plannerUrl||"",existing:true});continue}
      const r=await deps.call("createScheduledPost",{blogId:p.blogId,date:p.date,info:JSON.stringify(p.info)});const d=(r&&r.data)||r||{};
      created.push({...base,id:d.id,uuid:d.uuid||"",plannerUrl:d.plannerUrl||""})}
    const list=mcList(await deps.call("getScheduledPosts",range));const okAll=metricoolVerify(created,list,String(pr.at).slice(0,16));
    mcFinish(it,created,okAll,deps);await touch(it,true);return{ok:okAll,created}}
  catch(e){await mcSave(it,{status:"error",error:String((e&&e.message)||e),failedAt:nowISO()},"Envío a Metricool con error: "+((e&&e.message)||e));throw e}}
/* Comprobar en Metricool tras un envío interrumpido o con error: adopta lo que ya existe; si no existe nada, permite reintentar. Nunca crea. */
async function metricoolReconcile(it,deps){if(!deps)throw new Error("La conexión con Metricool no está activada.");const pr=it.publishRequest;
  if(!pr||!["enviando","error"].includes(pr.status))throw new Error("No hay un envío por comprobar.");
  const brand=await deps.brand();const payloads=metricoolPayloads(it,{brandId:brand.id});const list=mcList(await deps.call("getScheduledPosts",mcRange(pr,brand)));const created=[];
  for(const p of payloads){const ex=metricoolFindTwin(list,p);if(ex)created.push({networks:p.info.providers.map(x=>x.network),text:p.info.text,n:p.info.media.length,id:ex.id,uuid:ex.uuid||"",plannerUrl:ex.plannerUrl||"",existing:true})}
  if(!created.length){await mcSave(it,{status:"pendiente",error:"",checkedAt:nowISO(),note:"Metricool no tenía esta publicación: se puede reintentar"},"Comprobado en Metricool: no estaba programada; se puede volver a enviar");return{ok:false,found:0,expected:payloads.length}}
  if(created.length<payloads.length){await mcSave(it,{status:"error",error:`Metricool tiene ${created.length} de ${payloads.length} publicaciones: revisa en Metricool antes de hacer nada`,checkedAt:nowISO()},"Comprobado en Metricool: envío incompleto");return{ok:false,found:created.length,expected:payloads.length}}
  const okAll=metricoolVerify(created,list,String(pr.at).slice(0,16));mcFinish(it,created,okAll,deps);await touch(it,true);return{ok:okAll,found:created.length,expected:payloads.length}}
/* ¿Ya se publicó? Se busca en la analítica de Metricool ya guardada (lectura), por fecha cercana y el mismo inicio de texto. Nunca se marca sin enlace. */
function metricoolMatchPublished(it){const pr=it.publishRequest;if(!pr||pr.status!=="hecho"||!pr.at||new Date(pr.at)>new Date())return[];const t0=new Date(pr.at).getTime();const out=[];
  const head=s=>String(s||"").replace(/\s+/g," ").trim().slice(0,60).toLowerCase();
  for(const[net,snap]of[["instagram",typeof latestSnap==="function"?latestSnap():null],["facebook",typeof latestFB==="function"?latestFB():null]]){if(!(pr.networks||[]).includes(net)||!snap)continue;
    const want=head((pr.captions||{})[net]);const c=[...(snap.posts||[]),...(snap.reels||[])].find(x=>x.url&&Math.abs(new Date(String(x.date).length>10?x.date:x.date+"T12:00").getTime()-t0)<36e5*3&&want&&head(x.caption)===want);
    if(c)out.push({net,url:c.url,date:c.date,fuente:snap.source+" · "+fmtDT(snap.fetchedAt)})}
  return out}
/* --- Recorte de Instagram: se muestra y la dueña decide; los archivos nunca se recortan en Content HQ --- */
function repCropHTML(it){const nets=(it.pubNetworks||[]).filter(n=>NET_L[n]);const rows=[];
  (it.originalMedia||[]).forEach((id,i)=>{const m=mediaById(id);if(!m)return;const fmtNets=nets.filter(n=>!fmtOkFor(n,m));const ratio=nets.includes("instagram")&&i===0&&igRatioBad(m);if(!fmtNets.length&&!ratio)return;
    const c=(it.pubCopies||{})[id];const cm=c&&c.approved&&c.derivedSha===m.sha256&&mediaById(c.mediaId);const valid=cm&&(!ratio||c.fit!=="none");
    const why=[fmtNets.length?`${fmtNets.map(n=>NET_L[n]).join(" y ")} no acepta ${fmtName(m)}`:"",ratio?"proporción fuera de 4:5 a 1.91:1 para Instagram":""].filter(Boolean).join(" · ");
    rows.push(`<div class="rep-cp"><div><b>Foto ${i+1}</b> · ${esc(m.name)} <small>(${fmtName(m)}${m.w?`, ${m.w}×${m.h}`:""})</small><br><small>${esc(why)}</small></div>
     ${valid?`<div class="row"><span class="chip s-terminado">Copia aprobada · ${esc(cm.w+"×"+cm.h)}${c.fit==="pad"?" · márgenes":c.fit==="crop"?" · recorte":""}</span><button type="button" data-cpmake="${i}">Rehacer copia</button><button type="button" data-cpdel="${i}">Quitar copia</button></div>`
      :`<button type="button" class="primary" data-cpmake="${i}">Preparar copia compatible</button>`}</div>`)});
  const w=(nets.includes("instagram")&&!netBlockers(it,"instagram").length)?igWarnings(it):[];const ok=it.cropAck===finalMediaOf(it);
  if(!rows.length&&!w.length)return"";
  return`<div class="panel rep-crop"><h2>Formato para cada red</h2>
   ${rows.length?`<p class="src">Tus originales no se modifican. Solo se publica una copia si la revisas y la apruebas; si cambias o quitas una copia, la publicación vuelve a revisión.</p>${rows.join("")}`:""}
   ${w.length?`${w.map(x=>`<p class="warn" style="margin:0">${esc(x)}</p>`).join("")}<p class="src">La vista previa muestra cómo recortaría Instagram las demás fotos al publicarlas.</p>
    <div class="row">${ok?`<span class="chip s-terminado">Aceptaste el recorte de Instagram</span><button type="button" id="re_crop_no">Cambiar decisión</button>`:`<button type="button" class="primary" id="re_crop">Acepto el recorte de Instagram</button>`}</div>`:""}
   <div class="row"><button type="button" id="re_full">${S.repFull?"Ver como recorta Instagram":"Ver fotos completas"}</button></div></div>`}
/* --- Pantalla de la publicación: vista previa, descripción, redes, fecha y aprobación --- */
function repMcHTML(it){const deps=metricoolDeps();const pr=it.publishRequest;const pub=it.publicacion||{};
  const sim=deps?`<span class="chip m-prog">SIMULACIÓN · no es Metricool real</span> `:"";
  if(pr&&pr.status==="hecho"){const posts=pr.metricool||[];const pubd=metricoolMatchPublished(it);
    return`<div class="m-ok"><b>${pub.simulado?"[Simulación] ":""}Programado en Metricool y verificado</b>: ${esc(posts.map(c=>c.networks.map(n=>NET_L[n]).join(" y ")+" · id "+c.id+(c.existing?" (ya existía, no se duplicó)":"")).join(" — "))}. Las fotos ya están en Metricool.</div>
     ${new Date(pr.at)<new Date()?(pubd.length?`<p class="src">La analítica de Metricool muestra ${pubd.map(x=>`${esc(NET_L[x.net])}: ${linkA(x.url,"publicación")}`).join(" · ")}.</p><button type="button" id="re_pubok">Registrar como publicada</button>`:`<p class="src">La hora ya pasó. Actualiza tus resultados de Metricool en «Mis resultados» para confirmar que se publicó; nada se marca como publicado sin su enlace.</p>`):""}`}
  if(pr&&(pr.status==="enviando"||pr.status==="error"))return`<p class="err"><b>${pr.status==="enviando"?"El envío a Metricool no terminó.":"Error de envío."}</b> ${esc(pr.error||"")} No se reintenta solo: primero comprueba qué recibió Metricool.</p>
    ${sim}<button type="button" class="primary m-big" id="re_recon" ${deps?"":"disabled"}>Comprobar en Metricool</button><button type="button" id="re_unauth">Cancelar autorización</button>
    <p class="src">Si cancelas y Metricool ya la tenía programada, bórrala también en Metricool.</p>`;
  if(pr&&pr.status==="pendiente"&&publishRequestValid(it))return`<div class="m-ok"><b>Programación autorizada · pendiente de envío</b>: ${esc((pr.networks||[]).map(n=>NET_L[n]).join(" y "))} · ${esc(String(pr.at).replace("T"," "))}.</div>
    ${pr.note?`<p class="src">${esc(pr.note)}</p>`:""}${sim}<button type="button" class="primary m-big" id="re_send" ${deps?"":"disabled"}>Enviar a Metricool</button>
    ${deps?"":`<p class="src">El envío a Metricool todavía no está activado: falta tu autorización para conectarlo y la función segura de Supabase. Nada se envía.</p>`}<button type="button" id="re_unauth">Cancelar autorización</button>`;
  return`<p class="src">Para programarla, autoriza exactamente esta versión: fotos y su orden en cada red, descripción de cada red, redes y fecha y hora. Si cambias algo después, la autorización deja de valer.</p>
    <button type="button" class="primary m-big" id="re_auth">Autorizar programación</button>`}
function repApHTML(it){const iss=approvalIssues(it,{source:"republicar"});return`<h2>Aprobación</h2>${it.approval?`<div class="m-ok"><b>Aprobaste esta versión</b> el ${esc(fmtDT(it.approval.at))}: ${esc((it.pubNetworks||[]).map(n=>(REP_NETS.find(x=>x[0]===n)||[,n])[1]).join(" y "))} · ${esc(String(it.pubAt||"").replace("T"," "))} · huella ${esc(it.approval.rev)}.</div>
      ${repMcHTML(it)}<button type="button" id="re_unap">Quitar aprobación</button>`
     :`${iss.length?`<ul class="m-issues">${iss.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}<button type="button" class="primary m-big" id="re_ok" ${iss.length?"disabled":""}>Aprobar esta publicación</button>
      <p class="src">Apruebas exactamente: las ${it.originalMedia.length} fotos en este orden, la descripción de cada red, las redes y la fecha y hora.</p>`}`}
const META_CHK=new Set();/* solo en memoria: no se guarda en tus datos */
function repEditor(main,it){if(!META_CHK.has(it.id)){META_CHK.add(it.id);const miss=(it.originalMedia||[]).map(mediaById).filter(m=>m&&(!m.sha256||!m.w));
    if(miss.length)Promise.all(miss.map(m=>ensureMediaMeta(m).catch(()=>false))).then(r=>{if(r.some(Boolean)&&main.isConnected)route()})}
  const st=typeof mState==="function"?mState(it):"";const warn=igWarnings(it);const net=S.repNet==="facebook"&&(it.pubNetworks||[]).includes("facebook")?"facebook":"instagram";
  const r=it.rights||{};
  const ownP=r.basis==="propio";
  main.innerHTML=head(esc(it.title),`${ownP?"Publicación con tus fotografías originales":"Republicación con permiso"}${it.credit?" · fotos de "+esc(it.credit):""}. Borrador hasta que lo apruebes. Solo se programa si tú lo autorizas.`,`<span id="re_st">${st?stChip(st):""}</span><a class="btn" href="#nueva" id="re_new">+ Nueva publicación</a><a class="btn" href="#calendario">Calendario</a>`)+
  (it.publishRequest&&it.publishRequest.status==="hecho"&&contentRev(it)!==it.publishRequest.rev?`<p class="err" id="re_stale" style="margin-bottom:14px"><b>Ojo: ya está programada en Metricool con la versión anterior</b> (${esc((it.publishRequest.metricool||[]).map(c=>"id "+c.id).join(", "))}). Los cambios que hagas aquí <b>no</b> se envían solos: cambia o borra esa programación en Metricool antes de la fecha, o vuelve a aprobar y programar esta versión.</p>`:"")+
  `<div class="rep-grid"><section><div class="row rep-pvtabs">${(it.pubNetworks||[]).length>1?REP_NETS.filter(([k])=>(it.pubNetworks||[]).includes(k)).map(([k,l])=>`<button type="button" data-pvnet="${k}" class="${k===net?"on":""}">Vista ${l}</button>`).join(""):""}</div>
    <div id="re_pv" class="${S.repFull?"igp-full":""}">${igPreviewHTML(it,net)}</div>
    <div id="re_crop_box">${repCropHTML(it)}</div>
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
    <div class="panel"><h2>${ownP?"Fotos propias":"Permiso de uso"}</h2>${ownP?`<p class="src">Fotos propias de Balloon Store (confirmado por la dueña · ${esc(fmtDT(r.at))}).</p>`:""}<dl class="kv" ${ownP?"hidden":""}><dt>Titular</dt><dd>${esc(r.holder||"—")}</dd><dt>Base</dt><dd>${esc(basisLbl(r.basis||"—"))}</dd><dt>Evidencia</dt><dd>${esc(r.evidence||"—")}${r.evidenceMediaId?" · comprobante guardado":""}</dd><dt>Confirmado</dt><dd>${r.confirmed?"Sí, por la dueña · "+esc(fmtDT(r.at)):"No"}</dd><dt>Original</dt><dd>${it.sourceUrl?linkA(it.sourceUrl,"Publicación original"):"—"}</dd></dl>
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
    const un=$("#re_unap",ap);if(un)un.onclick=async()=>{await revokeApproval(it,"Aprobación retirada por la dueña");toast("Aprobación quitada");route()};
    const au=$("#re_auth",ap);if(au)au.onclick=async()=>{if(repAuthorize(it)){await touch(it,true);toast("Programación autorizada. Aún no se envía nada.")}route()};
    const ua=$("#re_unauth",ap);if(ua)ua.onclick=async()=>{const p={...it.publishRequest,status:"cancelado",cancelledAt:nowISO()};it.publishRequest=p;logIt(it,"Autorización de programación cancelada por la dueña");await touch(it,true);toast("Autorización cancelada");route()};
    const se=$("#re_send",ap);if(se)se.onclick=async()=>{se.disabled=true;se.innerHTML=`<span class="spin"></span>Enviando y verificando…`;
      try{const r=await metricoolSchedule(it,metricoolDeps());toast(r.ok?"Programado en Metricool y verificado":"Enviado, pero no se pudo confirmar")}catch(e){toast(e.message||String(e))}route()};
    const rc=$("#re_recon",ap);if(rc)rc.onclick=async()=>{rc.disabled=true;rc.innerHTML=`<span class="spin"></span>Comprobando…`;
      try{const r=await metricoolReconcile(it,metricoolDeps());toast(r.ok?"Metricool la tiene programada: verificado":r.found===0?"Metricool no la tenía: puedes volver a enviarla":"Revisa en Metricool: no está completa")}catch(e){toast(e.message||String(e))}route()};
    const po=$("#re_pubok",ap);if(po)po.onclick=async()=>{const m=metricoolMatchPublished(it);if(!m.length)return;const pub={...(it.publicacion||{})};
      for(const x of m)pub[x.net]={...(pub[x.net]||{}),estado:"publicado",enlace:x.url,verificado:x.fuente};pub.publicadoEn=pub.publicadoEn||it.publishRequest.at;it.publicacion=pub;
      logIt(it,"Publicada según la analítica de Metricool: "+m.map(x=>x.url).join(" · "));await touch(it,true);toast("Registrada como publicada");route()}}
  bindAp();
  const cropBind=()=>{const box=$("#re_crop_box",main);if(!box)return;box.innerHTML=repCropHTML(it);
    const fl=$("#re_full",box);if(fl)fl.onclick=()=>{S.repFull=!S.repFull;route()};
    const c1=$("#re_crop",box);if(c1)c1.onclick=async()=>{it.cropAck=finalMediaOf(it);logIt(it,"La dueña aceptó el recorte de Instagram");await touch(it,true);route()};
    const c0=$("#re_crop_no",box);if(c0)c0.onclick=async()=>{delete it.cropAck;await touch(it,true);route()};
    $$("[data-cpmake]",box).forEach(b=>b.onclick=()=>copyDlg(it,+b.dataset.cpmake,route));
    $$("[data-cpdel]",box).forEach(b=>b.onclick=async()=>{const id=it.originalMedia[+b.dataset.cpdel];const pc={...(it.pubCopies||{})};delete pc[id];it.pubCopies=pc;logIt(it,`Copia de la foto ${+b.dataset.cpdel+1} retirada (el archivo sigue en la Biblioteca)`);await touch(it,true);route()})};cropBind();
  $("#re_pre",main).onclick=async()=>{const out=$("#re_preout",main);out.innerHTML=`<span class="spin"></span>Comprobando…`;const ch=await metricoolPreflight(it);
    out.innerHTML=`<ul class="rep-checks">${ch.map(c=>`<li class="${c.ok?"ok":"no"}">${c.ok?"✓":"✗"} ${esc(c.t)}</li>`).join("")}</ul><p class="src">Lo que se enviaría (no se envía):</p><pre class="mono">${esc(JSON.stringify(metricoolPayloads(it),null,2))}</pre>
    <p class="src">Prueba técnica propuesta (borrador en Metricool con fecha 31 dic 2030, sin publicación automática; no se ejecuta desde aquí):</p><pre class="mono">${esc(JSON.stringify(metricoolPayloads(it,{test:true}),null,2))}</pre>`}}

VIEWS.republicar=main=>{const it=S.repItem?item(S.repItem):null;if(it&&isRepost(it))return repEditor(main,it);S.repItem=null;repWizard(main)};
/* Ficha de inspiración: acceso directo */
const inspBase=VIEWS.insp;
VIEWS.insp=main=>{inspBase(main);const x=S.inspo.find(i=>i.id===S.inspId);if(!x)return;const mine=S.items.filter(i=>isRepost(i)&&i.inspoId===x.id);
  const box=document.createElement("section");box.className="panel rep-cta";
  box.innerHTML=`<div class="row" style="justify-content:space-between;align-items:center"><div><h2 style="margin:0">Republicar con permiso</h2><p class="src" style="margin:4px 0 0">Usa las fotos originales autorizadas, sin modificarlas, y crea la publicación para Balloon Store.</p></div><button type="button" class="primary" id="rp_from">Republicar con permiso</button></div>
   ${mine.length?`<p class="src">Publicaciones creadas: ${mine.map(i=>`<a href="#ficha" data-fi="${esc(i.id)}">${esc(i.title)}</a>`).join(", ")}</p>`:""}`;
  const h=$(".head",main);if(h)h.after(box);else main.prepend(box);
  $("#rp_from",box).onclick=()=>repStart(x);$$("[data-fi]",box).forEach(a=>a.onclick=e=>{e.preventDefault();S.fichaId=a.dataset.fi;goHash("#ficha")})};
