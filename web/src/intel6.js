/* ================= Guardar inspiración (rápido, sin duplicados, con historial) ================= */
const URL_JUNK=["igsh","igshid","utm_source","utm_medium","utm_campaign","utm_content","utm_term","si","fbclid","_r","_t","is_from_webapp","sender_device","share_id","mibextid","rdt"];
function normUrl(u){const raw=String(u||"").trim();if(!raw)return"";try{const x=new URL(/^https?:\/\//i.test(raw)?raw:"https://"+raw);URL_JUNK.forEach(k=>x.searchParams.delete(k));
  const h=x.hostname.toLowerCase().replace(/^(www|m|mobile)\./,"");let p=x.pathname.replace(/\/+$/,"");
  if(h.endsWith("instagram.com"))p=p.replace(/^\/[^/]+\/(reel|reels|p|tv)\//,(m,a)=>"/"+a+"/").replace(/^\/reels\//,"/reel/");
  const q=x.searchParams.toString();return h+p+(q?"?"+q:"")}catch(e){return raw.toLowerCase()}}
/* Parámetros de seguimiento conocidos (no identifican la publicación). utm_* se quita por prefijo. */
const URL_TRACK=new Set([...URL_JUNK,"cnvx","gclid","dclid","gbraid","wbraid","msclkid","ttclid","twclid","li_fat_id","mc_cid","mc_eid","_ga","_gl","ig_rid","ig_mid","epik","sfnsn","ref_src","ref_url","share_app_id","share_item_id","share_link_id","tt_from","u_code","sec_user_id","social_sharing","is_copy_url","web_id","feature","pp"]);
const isTrack=k=>URL_TRACK.has(k.toLowerCase())||/^utm_/i.test(k);
const urlObj=u=>{const raw=String(u||"").trim();if(!raw)return null;try{return new URL(/^https?:\/\//i.test(raw)?raw:"https://"+raw)}catch(e){return null}};
const bareHost=x=>x.hostname.toLowerCase().replace(/^(www|m|mobile|web|vm|vt)\./,"");
/* Clave para detectar duplicados en Inspiración. Para publicaciones de plataformas conocidas usa solo su identificador
   (respeta mayúsculas: Df2dfn_JWSG ≠ df2dfn_jwsg). Para otros sitios quita seguimiento y ordena los parámetros restantes. */
function inspoKey(u){const x=urlObj(u);if(!x)return String(u||"").trim();const h=bareHost(x),p=x.pathname.replace(/\/+$/,"");let m;
  if(/(^|\.)instagram\.com$/.test(h)||h==="instagr.am"){m=p.match(/^\/(?:[A-Za-z0-9._]+\/)?(?:p|reel|reels|tv)\/([A-Za-z0-9_-]+)/);if(m)return"instagram.com/p/"+m[1];
    m=p.match(/^\/stories\/([A-Za-z0-9._]+)\/(\d+)/);if(m)return"instagram.com/stories/"+m[1].toLowerCase()+"/"+m[2];
    m=p.match(/^\/([A-Za-z0-9._]+)$/);if(m)return"instagram.com/"+m[1].toLowerCase()}
  if(/(^|\.)tiktok\.com$/.test(h)){m=p.match(/\/(?:video|photo)\/(\d+)/);if(m)return"tiktok.com/video/"+m[1]}
  if(/(^|\.)youtube\.com$/.test(h)||h==="youtu.be"){const v=h==="youtu.be"?p.slice(1):x.searchParams.get("v")||(p.match(/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]+)/)||[])[1];if(v)return"youtube.com/v/"+v}
  if(/(^|\.)facebook\.com$/.test(h)||h==="fb.watch"){m=p.match(/\/(?:reel|videos)\/(\d+)/);const v=(m&&m[1])||(p==="/watch"&&x.searchParams.get("v"));if(v)return"facebook.com/video/"+v;
    const sf=x.searchParams.get("story_fbid"),fid=x.searchParams.get("fbid");if(sf)return"facebook.com/story/"+sf+"/"+(x.searchParams.get("id")||"");if(fid)return"facebook.com/photo/"+fid}
  if(/(^|\.)pinterest\.[a-z.]+$/.test(h)){m=p.match(/^\/pin\/(\d+)/);if(m)return"pinterest.com/pin/"+m[1]}
  const q=[...x.searchParams].filter(([k])=>!isTrack(k)).sort((a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1]));
  return h+p+(q.length?"?"+new URLSearchParams(q).toString():"")}
/* Enlace limpio para abrir: sin parámetros de seguimiento ni #fragmento; en publicaciones de Instagram y TikTok, sin ningún parámetro. */
function cleanUrl(u){const raw=String(u||"").trim();const x=urlObj(raw);if(!x)return raw;const h=bareHost(x);
  if((/(^|\.)instagram\.com$/.test(h)&&/\/(p|reel|reels|tv|stories)\//.test(x.pathname))||(/(^|\.)tiktok\.com$/.test(h)&&/\/(video|photo)\//.test(x.pathname)))x.search="";
  else[...x.searchParams.keys()].filter(isTrack).forEach(k=>x.searchParams.delete(k));x.hash="";return x.toString().replace(/\?$/,"")}
function platformOf(u){const h=normUrl(u).split("/")[0];return/instagram\.com$/.test(h)?"Instagram":/tiktok\.com$/.test(h)?"TikTok":/(^|\.)pinterest\.|pin\.it$/.test(h)?"Pinterest":/youtube\.com$|youtu\.be$/.test(h)?"YouTube":/facebook\.com$|fb\.watch$/.test(h)?"Facebook":h?"Web":""}
function creatorOf(u){const s=String(u||"");let m=s.match(/instagram\.com\/([A-Za-z0-9._]+)\/(?:reel|reels|p|tv)\//i);if(m)return"@"+m[1];
  m=s.match(/tiktok\.com\/@([A-Za-z0-9._]+)/i);if(m)return"@"+m[1];m=s.match(/youtube\.com\/@([A-Za-z0-9._-]+)/i);if(m)return"@"+m[1];
  m=s.match(/instagram\.com\/([A-Za-z0-9._]+)\/?$/i);if(m&&!/^(reel|reels|p|tv|explore|stories)$/i.test(m[1]))return"@"+m[1];return""}
function typeFromUrl(u){const s=String(u||"");return/\/(reel|reels|tv)\//i.test(s)||/tiktok\.com\/.*\/video\//i.test(s)||/youtube\.com\/shorts\//i.test(s)?"reel":/instagram\.com\/(?:[^/]+\/)?p\//i.test(s)?"carrusel":/pinterest|pin\.it/i.test(s)?"foto":s?"enlace":"propia"}
const inspoCols=()=>{const st=S.settings.find(s=>s.id==="inspo");const base=(st&&st.collections)||INSPO_COLS_DEFAULT;return[...new Set([...base,...S.inspo.map(x=>x.collection||x.category).filter(Boolean)])]};
const inspoCol=x=>x.collection||x.category||"Por investigar";
const inspoKeys=x=>[x.url,x.urlOriginal,...(x.urlHistory||[])].filter(Boolean).map(inspoKey);
const findDupInspo=(u,exceptId)=>{const n=inspoKey(u);return n?S.inspo.find(x=>x.id!==exceptId&&inspoKeys(x).includes(n)):null};
const histAdd=(x,what)=>{(x.history=x.history||[]).unshift({at:nowISO(),what})};
async function inspoQuickSave(p){if(p.url){const d=findDupInspo(p.url);if(d)return{dup:d}}const now=nowISO();
  const x={id:uid(),url:cleanUrl(p.url),urlOriginal:p.url?String(p.url).trim():"",urlNorm:p.url?inspoKey(p.url):"",platform:p.url?platformOf(p.url):"Propia",creator:p.creator||creatorOf(p.url),type:p.type||typeFromUrl(p.url),collection:p.collection||"Por investigar",
    tags:p.tags||[],notes:p.notes||"",title:p.title||"",status:p.status||"guardada",source:p.source||"Guardado manual",savedAt:now,createdAt:now,history:[{at:now,what:"Guardada"+(p.source?" · "+p.source:"")}]};
  if(p.file){x.thumbRef=await Store.putBlob(p.file);x.history.unshift({at:now,what:"Captura agregada"})}
  await saveDoc("inspo",x);return{doc:x}}
async function blobToJpeg(blob,max=1600){const bm=await createImageBitmap(blob);const sc=Math.min(1,max/Math.max(bm.width,bm.height));const c=document.createElement("canvas");c.width=Math.round(bm.width*sc);c.height=Math.round(bm.height*sc);const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(bm,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(r,"image/jpeg",.85))}
/* Botón global «+ Guardar inspiración» */
function quickSaveDlg(pre={}){let pasted=null;
  const f=dlgOpen("Guardar inspiración",`<label>Enlace (Instagram, TikTok, Pinterest o web)<input name="url" type="url" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Pega aquí el enlace" value="${esc(pre.url||"")}" autofocus></label>
   <p class="src" id="qs_det">Se guarda aunque no se pueda abrir el contenido.</p>
   <div class="grid" style="grid-template-columns:1fr 1fr"><label>Colección<select name="collection">${optList(inspoCols(),pre.collection||"Por investigar")}</select></label><label>Etiquetas (coma)<input name="tags" value="${esc((pre.tags||[]).join(", "))}"></label></div>
   <label>Notas: qué te gustó<textarea name="notes" rows="3">${esc(pre.notes||"")}</textarea></label>
   <label>Captura de pantalla (opcional)<input name="file" type="file" accept="image/*"></label><p class="src" id="qs_paste">En computadora también puedes pegar una imagen con Ctrl/Cmd + V.</p>`,async g=>{
    const url=fv(g,"url");const file=g.elements.file.files[0]||pasted;if(!url&&!file&&!fv(g,"notes")){toast("Pega un enlace, agrega una captura o escribe una nota");return false}
    const r=await inspoQuickSave({url,collection:fv(g,"collection"),tags:fv(g,"tags").split(",").map(s=>s.trim()).filter(Boolean),notes:fv(g,"notes"),file});
    if(r.dup){toast("Ya la tenías guardada desde el "+fmtDT(r.dup.savedAt||r.dup.createdAt)+": no se duplicó");S.inspId=r.dup.id;location.hash="#insp";return}
    toast("Inspiración guardada");S.inspId=r.doc.id;if(location.hash==="#insp")route();else location.hash="#insp"},{saveLabel:"Guardar"});
  const u=f.elements.url,det=$("#qs_det",f);const upd=()=>{const v=u.value.trim();if(!v){det.textContent="Se guarda aunque no se pueda abrir el contenido.";return}const d=findDupInspo(v);
    det.innerHTML=d?`<b style="color:var(--danger)">Ya guardaste este enlace el ${fmtDT(d.savedAt||d.createdAt)}</b> (${esc(inspoCol(d))}). Al guardar se abrirá la ficha existente.`:`${esc(platformOf(v))}${creatorOf(v)?" · "+esc(creatorOf(v)):""} · ${esc(label(INSPO_TYPES,typeFromUrl(v)))}`};
  u.oninput=upd;upd();f.onpaste=e=>{const it=[...(e.clipboardData||{}).items||[]].find(i=>i.type.startsWith("image/"));if(it){pasted=it.getAsFile();$("#qs_paste",f).textContent="Captura pegada ✓";e.preventDefault()}};
  setTimeout(()=>{try{u.focus()}catch(e){}},50)}

/* Ficha de inspiración */
VIEWS.insp=main=>{const x=S.inspo.find(i=>i.id===S.inspId);if(!x){main.innerHTML=head("Inspiración","")+`<div class="empty">Elige una inspiración en la <a href="#inspiracion">biblioteca</a>.</div>`;return}
  const st=inspSt(x);const ideas=S.ideabank.filter(i=>(i.refs||[]).some(r=>r.id===x.id));const an=x.analysis;
  main.innerHTML=head(esc(x.title||x.creator||"Inspiración"),`${esc(x.platform||platformOf(x.url)||"")} · ${esc(label(INSPO_TYPES,x.type))} · guardada el ${fmtDT(x.savedAt||x.createdAt)}`,`<a class="btn" href="#inspiracion">← Biblioteca</a>`)+
  `<div class="ficha"><div><div class="panel" style="padding:10px"><div class="ph" id="ix_th" style="border-radius:12px;overflow:hidden;background:var(--surface2);min-height:160px;display:flex;align-items:center;justify-content:center"><span class="noimg">Sin captura</span></div>
     <label style="margin-top:8px">${x.thumbRef?"Reemplazar captura":"Agregar captura"}<input type="file" id="ix_file" accept="image/*"></label><p class="src">La captura es tuya: la app no descarga ni republica contenido ajeno.</p></div>
    <section class="panel" style="margin-top:14px"><div class="eyebrow">Historial</div><ul class="log">${(x.history||[{at:x.createdAt,what:"Guardada"}]).map(h=>`<li>${fmtDT(h.at)} · ${esc(h.what)}</li>`).join("")}</ul>${(x.urlHistory||[]).length?`<p class="src">Enlaces anteriores: ${x.urlHistory.map(u=>linkA(u,u)).join(" · ")}</p>`:""}${x.url?`<p class="src">Enlace original: ${esc(x.urlOriginal||x.url)}<br>Clave para duplicados: ${esc(inspoKey(x.url))}</p>`:""}${x.mergedInto?`<p class="src"><b>Fusionada en:</b> <button class="btn" data-go-insp="${esc(x.mergedInto)}">${esc((S.inspo.find(i=>i.id===x.mergedInto)||{}).title||x.mergedInto)}</button></p>`:""}${(x.mergedFrom||[]).length?`<p class="src"><b>Incluye la ficha fusionada:</b> ${x.mergedFrom.map(m=>`<button class="btn" data-go-insp="${esc(m.id)}">${esc(m.id)}</button>`).join(" ")}</p>`:""}</section></div>
   <div style="display:grid;gap:14px;align-content:start">
    <section class="panel"><div class="stsel" style="margin-bottom:10px">${INSPO_ST.map(([k,l])=>`<button data-xst="${k}" class="${st===k?"on":""}">${l}</button>`).join("")}</div>
     <dl class="kv"><dt>Original</dt><dd>${x.url?linkA(x.url,x.url.length>60?x.url.slice(0,60)+"…":x.url):"(sin enlace)"}</dd><dt>Plataforma</dt><dd>${esc(x.platform||platformOf(x.url)||"—")}</dd><dt>Creador</dt><dd>${esc(x.creator||"—")}</dd><dt>Colección</dt><dd>${esc(inspoCol(x))}</dd><dt>Etiquetas</dt><dd>${esc((x.tags||[]).join(", ")||"—")}</dd><dt>Origen</dt><dd>${esc(x.source||"—")}</dd></dl>
     ${x.notes?`<p style="white-space:pre-wrap;font-size:.86rem">${esc(x.notes)}</p>`:""}
     <div class="row"><button id="ix_edit">Editar datos</button><button id="ix_url">Cambiar enlace</button></div></section>
    <section class="panel"><div class="row" style="justify-content:space-between"><h2>Análisis</h2><button id="ix_an" class="primary">Analizar con Claude</button></div><p class="src" id="ix_an_st">Claude no puede abrir el enlace: analiza tu captura y tus notas.</p>
     ${an?`<dl class="kv"><dt>Hook</dt><dd>${esc(an.hook)}</dd><dt>Estructura</dt><dd>${esc(an.estructura)}</dd><dt>Técnica</dt><dd>${esc(an.tecnica)}</dd><dt>Útil para Balloon Store</dt><dd>${esc(an.utilidad)}</dd></dl>
      <div class="grid" style="grid-template-columns:1fr 1fr;margin-top:8px"><div><b style="font-size:.78rem">Observaciones (se ve en la captura o notas)</b><ul class="ev">${(an.observaciones||[]).map(o=>`<li>${esc(o)}</li>`).join("")||"<li>—</li>"}</ul></div><div><b style="font-size:.78rem">Suposiciones (sin comprobar)</b><ul class="ev">${(an.suposiciones||[]).map(o=>`<li>${esc(o)}</li>`).join("")||"<li>—</li>"}</ul></div></div>
      <p class="src">Confianza: ${esc(an.confianza||"—")} · ${esc(an.basadoEn||"")} · ${fmtDT(an.at)}${(x.analyses||[]).length>1?` · ${x.analyses.length} análisis guardados`:""}${an.falta?` · Falta: ${esc(an.falta)}`:""}</p>`:`<p class="src">Todavía sin análisis.</p>`}</section>
    <section class="panel"><div class="row" style="justify-content:space-between"><h2>Adaptar a Balloon Store</h2><button id="ix_ad" class="primary">Crear idea original</button></div><p class="src" id="ix_ad_st">Usa productos del catálogo y fotos reales de tu biblioteca. No copia textos ni diseño.</p>
     ${ideas.length?`<ul class="ev">${ideas.map(i=>`<li><a href="#banco" data-idopen="${i.id}">${esc(i.hook||i.topic)}</a> · ${esc(label(IDEA_ST,i.status))} · ${fmtDT(i.createdAt)}</li>`).join("")}</ul>`:""}
     <button id="ix_manual" style="margin-top:6px">Crear idea a mano</button></section></div></div>`;
  inspoThumb(x).then(u=>{if(u)$("#ix_th",main).innerHTML=`<img src="${esc(u)}" alt="Captura" style="width:100%;display:block">`});
  const save=async(what)=>{if(what)histAdd(x,what);await saveDoc("inspo",x);route()};
  $("#ix_file",main).onchange=async e=>{const f=e.target.files[0];if(!f)return;const had=!!x.thumbRef;x.thumbRef=await Store.putBlob(f);await save(had?"Captura reemplazada (la anterior sigue en tu almacenamiento)":"Captura agregada")};
  $$("[data-xst]",main).forEach(b=>b.onclick=()=>{if(b.dataset.xst===st)return;x.status=b.dataset.xst;save("Estado: "+label(INSPO_ST,x.status))});
  $("#ix_edit",main).onclick=()=>dlgOpen("Editar inspiración",`<label>Título<input name="title" value="${esc(x.title||"")}"></label><div class="grid" style="grid-template-columns:1fr 1fr"><label>Creador<input name="creator" value="${esc(x.creator||"")}"></label><label>Tipo<select name="type">${optList(INSPO_TYPES,x.type)}</select></label><label>Colección<select name="collection">${optList(inspoCols(),inspoCol(x))}</select></label><label>Etiquetas<input name="tags" value="${esc((x.tags||[]).join(", "))}"></label></div><label>Notas<textarea name="notes" rows="4">${esc(x.notes||"")}</textarea></label>`,async g=>{
    Object.assign(x,{title:fv(g,"title"),creator:fv(g,"creator"),type:fv(g,"type"),collection:fv(g,"collection"),tags:fv(g,"tags").split(",").map(s=>s.trim()).filter(Boolean),notes:fv(g,"notes")});await save("Datos editados")});
  $$("[data-go-insp]",main).forEach(g=>g.onclick=()=>{S.inspId=g.dataset.goInsp;route()});
  $("#ix_url",main).onclick=()=>dlgOpen("Cambiar enlace",`<p class="src">El enlace anterior queda en el historial y la ficha no se pierde.</p><label>Nuevo enlace<input name="url" type="url" value="${esc(x.url)}"></label>`,async g=>{const nu=fv(g,"url");if(nu===x.url)return;const d=findDupInspo(nu,x.id);if(d){toast("Ese enlace ya está en otra ficha");return false}
    if(x.url)(x.urlHistory=x.urlHistory||[]).push(x.urlOriginal||x.url);x.url=cleanUrl(nu);x.urlOriginal=String(nu).trim();x.urlNorm=inspoKey(nu);x.platform=platformOf(nu);await save("Enlace cambiado")});
  $("#ix_manual",main).onclick=()=>ideaForm(null,{topic:x.title||"",refs:[{kind:"inspiracion",id:x.id,label:(x.creator||x.title||"Inspiración")+" · "+inspoCol(x),url:x.url}],why:an?an.utilidad:x.notes,format:x.type==="reel"?"reel":"carrusel"});
  $$("[data-idopen]",main).forEach(a=>a.onclick=e=>{e.preventDefault();ideaForm(S.ideabank.find(i=>i.id===a.dataset.idopen))});
  getSample().then(smp=>{const ba=$("#ix_an",main),bd=$("#ix_ad",main);if(!ba)return;if(!smp){[ba,bd].forEach(b=>{b.disabled=true;b.title="Disponible al abrir la app como Artifact en claude.ai"});$("#ix_an_st",main).textContent="Claude no está disponible en esta vista (ábrela como Artifact en claude.ai).";return}
    ba.onclick=async()=>{const s=$("#ix_an_st",main);s.innerHTML=`<span class="spin"></span>Analizando…`;ba.disabled=true;
      try{let images;if(x.thumbRef){const lim=await smp.limits().catch(()=>null);if(lim&&lim.images){const b=await Store.getBlob(x.thumbRef);if(b)images=[await blobToJpeg(b)]}}
        const data={url:x.url,plataforma:x.platform||platformOf(x.url),creador:x.creator,tipo:label(INSPO_TYPES,x.type),coleccion:inspoCol(x),etiquetas:x.tags,notas:x.notes,titulo:x.title};
        const r=await smp.json(`Analiza una inspiración guardada por Balloon Store (distribuidor de globos en México; público: decoradoras, tiendas de fiestas y revendedores).
No puedes abrir el enlace. Trabaja SOLO con ${images?"la captura adjunta y ":""}los datos de abajo. Separa con cuidado:
- "observaciones": solo lo que se ve o está escrito en la captura o en las notas.
- "suposiciones": lo que infieres y no puedes comprobar (por ejemplo, resultados, intención o audio).
No inventes métricas. Español de México.
Responde SOLO JSON: {"hook":"","estructura":"","tecnica":"","utilidad":"por qué puede servir a Balloon Store","observaciones":[""],"suposiciones":[""],"confianza":"alta|media|baja","falta":"qué dato ayudaría"}
DATOS: ${JSON.stringify(data)}`,{modelTier:"default",cache:false,...(images?{images}:{})});
        const a={hook:String(r.hook||""),estructura:String(r.estructura||""),tecnica:String(r.tecnica||""),utilidad:String(r.utilidad||""),observaciones:(r.observaciones||[]).map(String),suposiciones:(r.suposiciones||[]).map(String),confianza:String(r.confianza||""),falta:String(r.falta||""),at:nowISO(),basadoEn:images?"captura + notas":"solo notas y enlace (sin captura)"};
        x.analysis=a;(x.analyses=x.analyses||[]).unshift(a);if(inspSt(x)==="guardada"||inspSt(x)==="por_analizar")x.status="adaptar";await save("Analizada con Claude ("+a.basadoEn+")")}
      catch(e){s.textContent=(AI_ERR&&AI_ERR[e&&e.code])||"Claude no respondió ("+((e&&e.code)||"error")+")";ba.disabled=false}};
    bd.onclick=async()=>{const s=$("#ix_ad_st",main);s.innerHTML=`<span class="spin"></span>Adaptando…`;bd.disabled=true;
      try{const cat=S.catalog.map(p=>({id:p.id,titulo:p.title,tipo:p.type||"",etiquetas:(p.tags||[]).slice(0,6)}));const fotos=S.media.filter(m=>/^image\//.test(m.mime||"")).slice(0,80).map(m=>({id:m.id,nombre:m.name,etiquetas:(m.tags||[]).slice(0,5)}));
        const r=await smp.json(`Crea UNA idea de contenido ORIGINAL para Balloon Store inspirada en esta referencia (distribuidor de globos en México; público: decoradoras, tiendas de fiestas y revendedores).
Reglas: no copies el texto, el hook literal ni el diseño de la referencia; toma solo la mecánica o el aprendizaje. Usa un producto del CATÁLOGO (por id) y, si encaja, fotos reales de la BIBLIOTECA (por id). Si falta una foto real, dilo en "faltan". No inventes precios, existencias ni medidas.
Responde SOLO JSON: {"hook":"","objetivo":"educar|atraer|interactuar|vender","publico":"decoradoras|tiendas de fiestas|revendedores|clientes finales","formato":"reel|carrusel|story","producto_id":"","fotos_ids":[],"tema":"","guion":"","tomas":"","cta":"","por_que":"","diferencia":"en qué se distingue de la referencia","faltan":""}
REFERENCIA: ${JSON.stringify({url:x.url,creador:x.creator,notas:x.notes,analisis:x.analysis||null})}
CATÁLOGO: ${JSON.stringify(cat)}
BIBLIOTECA: ${JSON.stringify(fotos)}`,{modelTier:"default",cache:false});
        const pid=S.catalog.some(p=>p.id===r.producto_id)?r.producto_id:"";const mids=(r.fotos_ids||[]).filter(id=>S.media.some(m=>m.id===id));
        const idea={id:uid(),hook:String(r.hook||""),objective:IDEA_OBJ.some(o=>o[0]===r.objetivo)?r.objetivo:"educar",audience:String(r.publico||"decoradoras"),format:TYPES.some(t=>t[0]===r.formato)?r.formato:"reel",productId:pid,mediaIds:mids,topic:String(r.tema||""),script:String(r.guion||""),shots:String(r.tomas||""),cta:String(r.cta||""),
          why:String(r.por_que||""),evidence:x.analysis?`Análisis de la referencia (${fmtDT(x.analysis.at)}): ${x.analysis.hook}`:"",missing:[String(r.faltan||""),r.producto_id&&!pid?"El producto sugerido no está en el catálogo.":""].filter(Boolean).join(" "),notes:r.diferencia?"Diferencia con la referencia: "+r.diferencia:"",
          refs:[{kind:"inspiracion",id:x.id,label:(x.creator||x.title||"Inspiración")+" · "+inspoCol(x),url:x.url}],status:"nueva",priority:"media",source:"Adaptación con Claude desde Inspiración",createdAt:nowISO()};
        await saveDoc("ideabank",idea);(x.ideaIds=x.ideaIds||[]).push(idea.id);await save("Adaptada: idea “"+(idea.hook||idea.topic).slice(0,60)+"” en el banco")}
      catch(e){s.textContent=(AI_ERR&&AI_ERR[e&&e.code])||"Claude no respondió ("+((e&&e.code)||"error")+")";bd.disabled=false}}})};

/* Biblioteca de inspiración con búsqueda */
async function inspoThumb(x){if(x.thumbRef){try{return await Store.url(x.thumbRef)}catch(e){return""}}return x.thumbUrl||""}
function parseIgExport(json){const out=[];const seen=new Set();(function walk(n,ctx){if(!n)return;if(Array.isArray(n))return n.forEach(v=>walk(v,ctx));if(typeof n!=="object")return;
  const title=typeof n.title==="string"?n.title:ctx;for(const[k,v]of Object.entries(n)){if(k==="href"&&typeof v==="string"&&/instagram\.com\/(p|reel|tv)\//.test(v)&&!seen.has(v)){seen.add(v);out.push({url:v,creator:title||""})}else walk(v,title)}})(json,"");return out}
async function importInspo(list,source){let n=0,d=0;for(const u of list){const r=await inspoQuickSave({url:u.url.trim(),creator:u.creator?(u.creator.startsWith("@")?u.creator:"@"+u.creator):"",source});r.dup?d++:n++}return{n,d}}
function colsDlg(){const cols=inspoCols();dlgOpen("Colecciones",`<p class="src">Cambia un nombre para renombrarla en todas sus fichas. Borra el texto de una fila para quitarla de la lista (las fichas conservan su colección).</p>
  <div style="display:grid;gap:6px">${cols.map((c,i)=>`<input data-col="${i}" value="${esc(c)}">`).join("")}<input data-col="new" placeholder="Nueva colección"></div>`,async f=>{
  const keep=[];for(const inp of $$("[data-col]",f)){const v=inp.value.trim();if(inp.dataset.col==="new"){if(v)keep.push(v);continue}const old=cols[+inp.dataset.col];if(!v)continue;keep.push(v);
    if(v!==old)for(const x of S.inspo.filter(i=>inspoCol(i)===old)){x.collection=v;histAdd(x,`Colección renombrada: ${old} → ${v}`);await saveDoc("inspo",x)}}
  const st=S.settings.find(s=>s.id==="inspo")||{id:"inspo"};st.collections=[...new Set(keep)];await saveDoc("settings",st);toast("Colecciones guardadas");route()})}
VIEWS.inspiracion=main=>{const fl=S.inspoFilter=S.inspoFilter||{q:"",col:"",st:"",creator:"",tag:"",from:"",to:""};
  const qn=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
  const hay=x=>qn([x.title,x.notes,x.creator,x.url,inspoCol(x),(x.tags||[]).join(" "),x.analysis&&[x.analysis.hook,x.analysis.tecnica,x.analysis.estructura].join(" ")].join(" "));
  const d=x=>String(x.savedAt||x.createdAt||"").slice(0,10);
  const list=S.inspo.filter(x=>(!fl.q||hay(x).includes(qn(fl.q)))&&(!fl.col||inspoCol(x)===fl.col)&&(!fl.st?inspSt(x)!=="descartada":inspSt(x)===fl.st)&&(!fl.creator||x.creator===fl.creator)&&(!fl.tag||(x.tags||[]).includes(fl.tag))&&(!fl.from||d(x)>=fl.from)&&(!fl.to||d(x)<=fl.to)).sort((a,b)=>String(b.savedAt||b.createdAt).localeCompare(String(a.savedAt||a.createdAt)));
  const creators=[...new Set(S.inspo.map(x=>x.creator).filter(Boolean))].sort(),tags=[...new Set(S.inspo.flatMap(x=>x.tags||[]))].sort();
  main.innerHTML=head("Biblioteca de inspiración","Todo lo que guardas queda aquí aunque el enlace original cambie o desaparezca.",`<button id="in_cols">Colecciones</button><button id="in_imp">Importar</button><button id="in_add" class="primary">+ Guardar inspiración</button>`)+
  `<div class="panel" style="padding:12px 14px;margin-bottom:12px"><div class="row flt"><input id="in_q" type="search" placeholder="Buscar palabra, creador, etiqueta…" value="${esc(fl.q)}" style="flex:2 1 240px"><select id="in_col"><option value="">Todas las colecciones</option>${optList(inspoCols(),fl.col)}</select><select id="in_st"><option value="">Activas (sin descartadas)</option>${optList(INSPO_ST,fl.st)}</select></div>
   <div class="row flt" style="margin-top:8px"><select id="in_cr"><option value="">Todos los creadores</option>${optList(creators,fl.creator)}</select><select id="in_tag"><option value="">Todas las etiquetas</option>${optList(tags,fl.tag)}</select><label class="goal">Desde <input type="date" id="in_from" value="${esc(fl.from)}" style="width:auto"></label><label class="goal">Hasta <input type="date" id="in_to" value="${esc(fl.to)}" style="width:auto"></label><button id="in_clr">Limpiar</button><span class="src">${list.length} de ${S.inspo.length}</span></div></div>
  ${S.guideSel&&S.guideSel.size?`<div class="panel row" id="gsel_bar" style="position:sticky;top:8px;z-index:5;justify-content:space-between;margin-bottom:12px"><span><b>${S.guideSel.size}</b> inspiración(es) para la guía visual · elige de 2 a 4</span><span class="row"><button id="gsel_clr">Quitar selección</button><button class="primary" id="gsel_go" ${S.guideSel.size<2||S.guideSel.size>4?"disabled":""}>Crear guía visual</button></span></div>`:""}
  <div class="masonry">${list.map(x=>`<article class="pin"><button class="ph" data-open-insp="${x.id}" data-th="${x.id}" style="width:100%;border:0;border-radius:0;padding:0;cursor:pointer"><span class="noimg">${esc(x.title||firstLine(x.notes).slice(0,60)||x.creator||label(INSPO_TYPES,x.type))}</span></button><div class="bd">
   <div class="row" style="justify-content:space-between"><span class="chip">${esc(x.platform||platformOf(x.url)||"Propia")} · ${esc(label(INSPO_TYPES,x.type))}</span><span class="chip st-${inspSt(x)}">${esc(label(INSPO_ST,inspSt(x)))}</span></div>
   <b>${esc(x.title||x.creator||"Inspiración")}</b><div class="src">${esc(x.creator||"")} · ${esc(inspoCol(x))} · ${fmtDT(x.savedAt||x.createdAt)} ${linkA(x.url,"original")}</div>
   ${x.analysis?`<div class="src">Hook: “${esc(String(x.analysis.hook).slice(0,80))}”</div>`:""}${(x.tags||[]).length?`<div class="tags">${x.tags.map(t=>`<span>${esc(t)}</span>`).join("")}</div>`:""}
   <div class="row"><button data-open-insp="${x.id}" class="primary">Abrir ficha</button><label class="row" style="gap:6px;font-weight:600"><input type="checkbox" data-gsel="${x.id}" ${S.guideSel&&S.guideSel.has(x.id)?"checked":""} style="width:auto"> Para guía visual</label></div></div></article>`).join("")||`<div class="empty">Sin resultados.</div>`}</div>
  <section class="panel" style="margin-top:16px"><h2>Guardar desde el iPhone</h2><p class="src">iOS no permite que una página web (ni un Artifact) aparezca en el menú Compartir. Hoy: en Instagram toca Compartir › Copiar enlace, abre Content HQ y pulsa «+ Guardar inspiración»; el campo del enlace es lo primero que aparece. Un atajo de Apple Shortcuts que abra Content HQ queda por probar en tu iPhone antes de recomendarlo.</p></section>`;
  $$("[data-th]",main).forEach(el=>{const x=S.inspo.find(i=>i.id===el.dataset.th);inspoThumb(x).then(u=>{if(u)el.innerHTML=thumbImg(u,x.title||"")})});
  const set=(k,v)=>{fl[k]=v;route()};
  let qt;$("#in_q",main).oninput=e=>{clearTimeout(qt);qt=setTimeout(()=>{fl.q=e.target.value;route();const q=$("#in_q");if(q){q.focus();q.setSelectionRange(q.value.length,q.value.length)}},350)};
  $("#in_col",main).onchange=e=>set("col",e.target.value);$("#in_st",main).onchange=e=>set("st",e.target.value);$("#in_cr",main).onchange=e=>set("creator",e.target.value);$("#in_tag",main).onchange=e=>set("tag",e.target.value);
  $("#in_from",main).onchange=e=>set("from",e.target.value);$("#in_to",main).onchange=e=>set("to",e.target.value);$("#in_clr",main).onclick=()=>{S.inspoFilter=null;route()};
  $("#in_add",main).onclick=()=>quickSaveDlg();$("#in_cols",main).onclick=colsDlg;
  $$("[data-open-insp]",main).forEach(b=>b.onclick=()=>{S.inspId=b.dataset.openInsp;location.hash="#insp"});
  $$("[data-gsel]",main).forEach(c=>c.onchange=()=>{S.guideSel=S.guideSel||new Set();if(c.checked){if(S.guideSel.size>=4){c.checked=false;toast("Máximo 4 inspiraciones por guía");return}S.guideSel.add(c.dataset.gsel)}else S.guideSel.delete(c.dataset.gsel);route()});
  const gclr=$("#gsel_clr",main);if(gclr)gclr.onclick=()=>{S.guideSel=new Set();route()};const ggo=$("#gsel_go",main);if(ggo)ggo.onclick=guideDraftDlg;
  $("#in_imp",main).onclick=()=>dlgOpen("Importar inspiración",`<label>Enlaces (uno por línea)<textarea name="links" rows="6" placeholder="https://www.instagram.com/reel/…"></textarea></label><label>o archivo de exportación de Instagram (saved_posts.json)<input name="file" type="file" accept=".json,application/json"></label><p class="src">Los enlaces repetidos se omiten.</p>`,async f=>{
    let urls=fv(f,"links").split(/\s+/).filter(u=>/^https?:\/\//.test(u)).map(url=>({url}));const file=f.elements.file.files[0];
    if(file){try{urls=urls.concat(parseIgExport(JSON.parse(await file.text())))}catch(e){toast("El archivo no es un JSON válido");return false}}
    const r=await importInspo(urls,file?"Exportación de Instagram":"Enlaces pegados");toast(`${r.n} nuevas · ${r.d} repetidas omitidas`);route()},{saveLabel:"Importar"})};
