/* ================= Content HQ en el teléfono (1 dic 2026) =================
   Capa móvil (≤ 760 px). En escritorio no cambia nada: el menú, las vistas y las funciones siguen igual.
   - Barra inferior: Inicio, Reels, Inspiración, Calendario y Más (Más abre TODAS las secciones del menú de escritorio).
   - Usa el mismo sistema oficial de aprobación (approveContent / authorizePublication / publishRequestValid de intel12.js).
     No hay un segundo camino para aprobar ni para publicar. */
const MQ=window.matchMedia("(max-width:760px)");
const isMobile=()=>MQ.matches;
const ymdL=d=>{const x=d instanceof Date?d:new Date(d);return isNaN(x)?"":`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`};
const hmL=s=>{if(!/T\d\d:\d\d/.test(String(s||"")))return"";const x=new Date(s);return isNaN(x)?"":String(x.getHours()).padStart(2,"0")+":"+String(x.getMinutes()).padStart(2,"0")};
const dayLong=day=>{const x=new Date(day+"T12:00");if(isNaN(x))return day;const t=x.toLocaleDateString("es-MX",{weekday:"long",day:"numeric",month:"long"});return t.charAt(0).toUpperCase()+t.slice(1)};
const dayShort=day=>{const x=new Date(day+"T12:00");return isNaN(x)?day:x.toLocaleDateString("es-MX",{weekday:"short",day:"numeric",month:"short"})};
const addDays=(day,n)=>{const x=new Date(day+"T12:00");x.setDate(x.getDate()+n);return ymdL(x)};
function goHash(h){if(location.hash===h)route();else location.hash=h}

/* Estado para el teléfono: borrador → por aprobar → aprobado → programado → publicado */
const M_ST={borrador:["Borrador","s-borrador"],revision:["Por aprobar","s-revision"],aprobado:["Aprobado","s-terminado"],pendiente:["Pendiente de envío","m-pend"],programado:["Programado","m-prog"],publicado:["Publicado","m-pub"],error:["Error de envío","m-err"]};
/* Una autorización guardada todavía NO está programada: es «Pendiente de envío» hasta que Metricool confirma. */
function mState(it){if(pubUrlOf(it))return"publicado";
  const p=it.publicacion;const vals=p&&typeof p==="object"?Object.values(p).filter(x=>x&&typeof x==="object"):[];
  if(vals.some(x=>/^publicad/i.test(String(x.estado||""))&&x.enlace))return"publicado";
  const pr=it.publishRequest;if(pr&&pr.status==="error")return"error";
  if(pr&&pr.status==="enviando")return"pendiente";
  if((pr&&pr.status==="hecho")||vals.some(x=>/^programad/i.test(String(x.estado||""))))return"programado";
  if(pr&&pr.status==="pendiente"&&publishRequestValid(it))return"pendiente";
  if(it.approval||it.status==="terminado")return"aprobado";
  return it.status==="revision"?"revision":"borrador"}
/* Día y hora de una pieza: autorización de la dueña > publicación real > fecha del calendario > horario sugerido */
function mWhen(it){const p=it.publishRequest;if(p&&p.status==="pendiente"&&p.at)return{day:ymdL(p.at),time:hmL(p.at)};
  const pub=it.publicacion;if(pub&&pub.publicadoEn)return{day:ymdL(pub.publicadoEn),time:hmL(pub.publicadoEn)};
  const sg=it.suggestedAt?ymdL(it.suggestedAt):"";
  if(it.date)return{day:String(it.date).slice(0,10),time:sg===String(it.date).slice(0,10)?hmL(it.suggestedAt):""};
  return sg?{day:sg,time:hmL(it.suggestedAt)}:null}
const mSort=(a,b)=>{const x=mWhen(a)||{},y=mWhen(b)||{};return(x.day||"9").localeCompare(y.day||"9")||(x.time||"99").localeCompare(y.time||"99")};
const stChip=st=>`<span class="chip ${M_ST[st][1]}">${M_ST[st][0]}</span>`;
function mRow(it,{showDay=true}={}){const st=mState(it),w=mWhen(it),meta=[label(TYPES,it.type)];
  if(w&&showDay&&w.day)meta.push(w.day===ymdL(new Date())?"hoy":dayShort(w.day));if(w&&w.time)meta.push(w.time);if(pendOf(it).length)meta.push("falta material");
  return`<button type="button" class="m-row m-st-${st}" data-mo="${esc(it.id)}"><span class="m-th" data-th="${esc(it.id)}" aria-hidden="true"></span><span class="m-tx"><b>${esc(it.title)}</b><small>${esc(meta.join(" · "))}</small></span>${stChip(st)}</button>`}
function mOpen(id){const it=item(id);if(!it)return;if(it.type==="reel"&&pubReelFiles(it).video){S.mReel=id;goHash("#verreel")}else{S.fichaId=id;goHash("#ficha")}}
function mBind(root){$$("[data-mo]",root).forEach(b=>b.onclick=()=>mOpen(b.dataset.mo));
  $$("[data-th]",root).forEach(async el=>{const it=item(el.dataset.th);if(!it)return;let u="";
    try{const f=it.type==="reel"?pubReelFiles(it):null;if(f&&f.cover)u=await Store.url(f.cover.ref);if(!u)u=await thumbOf(it)}catch(e){}
    if(u&&el.isConnected){const i=new Image();i.alt="";i.decoding="async";i.src=u;el.replaceChildren(i)}})}
const mEmpty=t=>`<p class="m-empty">${t}</p>`;

/* ---------- Inicio ---------- */
VIEWS.inicio=main=>{const today=ymdL(new Date());const its=S.items.filter(i=>!i.example);
  const hoy=its.filter(i=>{const w=mWhen(i);return w&&w.day===today}).sort(mSort);
  const porAprobar=its.filter(i=>["revision","error"].includes(mState(i))).sort(mSort);
  const prox=its.filter(i=>{const w=mWhen(i);return w&&w.day>today&&["aprobado","pendiente","programado","revision"].includes(mState(i))}).sort(mSort);
  const prog=its.filter(i=>mState(i)==="programado");
  main.innerHTML=`<div class="m-hello"><div class="eyebrow">${esc(dayLong(today))}</div><h1>Hoy</h1></div>
  <div class="m-kpis"><button type="button" class="m-kpi" data-go="#m_hoy"><b>${hoy.length}</b><span>Para hoy</span></button><button type="button" class="m-kpi${porAprobar.length?" hot":""}" data-go="#m_apr"><b>${porAprobar.length}</b><span>Por aprobar</span></button><button type="button" class="m-kpi" data-go="#m_prox"><b>${prog.length}</b><span>Programados</span></button></div>
  <div class="m-actions"><a class="btn primary m-big" href="#nueva" id="m_new">+ Nueva publicación</a><button type="button" class="m-big" id="m_ins">+ Guardar inspiración</button><a class="btn m-big" href="#reels">Revisar Reels</a></div>
  <section class="m-sec" id="m_hoy"><h2>Publicaciones de hoy</h2><div class="m-list">${hoy.map(i=>mRow(i,{showDay:false})).join("")||mEmpty("Nada programado para hoy.")}</div></section>
  <section class="m-sec" id="m_apr"><h2>Pendientes de aprobación <a href="#reels">Ver Reels</a></h2><div class="m-list">${porAprobar.slice(0,8).map(i=>mRow(i)).join("")||mEmpty("No hay nada esperando tu aprobación.")}</div>${porAprobar.length>8?`<p class="m-empty">Y ${porAprobar.length-8} más en el <a href="#panel">Tablero</a>.</p>`:""}</section>
  <section class="m-sec" id="m_prox"><h2>Próximos horarios <a href="#calendario">Calendario</a></h2><div class="m-list">${prox.slice(0,8).map(i=>mRow(i)).join("")||mEmpty("Sin publicaciones próximas con fecha.")}</div></section>
  <p class="m-foot"><a href="#hoy">Ver el panel completo de escritorio</a></p>`;
  $$("[data-go]",main).forEach(b=>b.onclick=()=>{const el=$(b.dataset.go,main);if(el)el.scrollIntoView({behavior:"smooth",block:"start"})});
  $("#m_ins",main).onclick=()=>quickSaveDlg();mBind(main)};

/* ---------- Reels: por revisar, aprobados y publicados ---------- */
VIEWS.reels=main=>{const all=S.items.filter(i=>i.type==="reel"&&!i.example&&!i.noPublicar);
  const groups={revisar:all.filter(i=>["borrador","revision","error"].includes(mState(i))),aprobados:all.filter(i=>["aprobado","pendiente","programado"].includes(mState(i))),publicados:all.filter(i=>mState(i)==="publicado")};
  const tab=groups[S.mReelTab]?S.mReelTab:"revisar";const list=groups[tab].sort((a,b)=>String(b.updatedAt||"").localeCompare(String(a.updatedAt||"")));
  const reps=cmpReports();
  main.innerHTML=`<div class="m-hello"><div class="eyebrow">Mira el video completo antes de aprobar</div><h1>Reels</h1></div>
  <div class="m-seg" role="tablist">${[["revisar","Por revisar"],["aprobados","Aprobados"],["publicados","Publicados"]].map(([k,l])=>`<button type="button" role="tab" aria-selected="${k===tab}" data-tab="${k}" class="${k===tab?"on":""}">${l} <span class="num">${groups[k].length}</span></button>`).join("")}</div>
  <div class="m-actions">${reps.length?`<a class="btn m-big" href="#mcomparar">Comparar versiones</a>`:""}<a class="btn m-big" href="#publicar">Subir un video</a></div>
  <div class="m-rgrid">${list.map(i=>{const st=mState(i),w=mWhen(i);return`<button type="button" class="m-rcard" data-mo="${esc(i.id)}"><span class="m-th" data-th="${esc(i.id)}" aria-hidden="true"></span><b>${esc(i.title)}</b><span class="m-rmeta">${stChip(st)}${w&&w.day?`<small>${esc(dayShort(w.day))}${w.time?" "+esc(w.time):""}</small>`:""}</span>${pubReelFiles(i).video?"":`<small class="m-warn">Sin video final</small>`}</button>`}).join("")}</div>
  ${list.length?"":mEmpty(tab==="revisar"?"No hay Reels esperando tu revisión. Aparecen aquí cuando Claude termina de editarlos.":"Todavía no hay Reels en esta lista.")}`;
  $$("[data-tab]",main).forEach(b=>b.onclick=()=>{S.mReelTab=b.dataset.tab;route()});mBind(main)};

/* Reproductor vertical: video completo con audio, captions, portada y aprobación oficial */
function mPlayer(v,{src,poster}){if(poster)v.poster=poster;v.src=src;v.muted=false;v.playsInline=true}
function mFull(v){try{if(v.webkitEnterFullscreen)v.webkitEnterFullscreen();else if(v.requestFullscreen)v.requestFullscreen()}catch(e){}}
VIEWS.verreel=main=>{const it=item(S.mReel);
  if(!it){main.innerHTML=`<a class="m-back" href="#reels">‹ Reels</a>`+mEmpty("Elige un Reel de la lista.");return}
  const f=pubReelFiles(it),st=mState(it),p=it.publishRequest,links=pubLinks(it);
  const issues=approvalIssues(it,{source:"ficha"});const reps=cmpReports().filter(r=>(r.versions||[]).some(v=>v.itemId===it.id));
  const capNet=n=>{const fld=(APPROVAL_NETS.find(x=>x[0]===n)||[])[2];return String(it[fld]||"").trim()};
  const prTxt=p&&(p.mode==="now"?"publicar en cuanto Claude procese el pedido":(dayShort(ymdL(p.at))+" "+hmL(p.at)));
  main.innerHTML=`<a class="m-back" href="#reels">‹ Reels</a>
  <div class="m-player">${f.video?`<video controls playsinline preload="metadata" id="mv"></video>`:`<div class="m-novideo">Este Reel todavía no tiene video final.</div>`}</div>
  ${f.video?`<div class="m-actions m-pa"><button type="button" class="primary m-big" id="mv_play">▶ Reproducir con sonido</button><button type="button" class="m-big" id="mv_full">Pantalla completa</button></div><p class="m-note" id="mv_info">Revisa que el volumen del iPhone esté arriba.</p>`:""}
  <div class="m-titlebar"><h1>${esc(it.title)}</h1>${stChip(st)}</div>
  ${links.length?`<div class="m-actions">${links.map(l=>`<a class="btn m-big" href="${esc(l.url)}" target="_blank" rel="noopener">Ver en ${esc(l.label)}</a>`).join("")}</div>`:""}
  <section class="m-sec"><h2>Captions</h2>${APPROVAL_NETS.map(([k,l,fl])=>`<details class="m-cap"${k==="instagram"?" open":""}><summary><b>${l}</b>${it[fl]?"":` <span class="chip s-revision">Falta</span>`}</summary><p>${esc(it[fl]||"Sin caption para esta red.")}</p></details>`).join("")}
   ${it.firstComment?`<p class="m-note"><b>Primer comentario:</b> ${esc(it.firstComment)}</p>`:""}</section>
  <section class="m-sec"><h2>Portada</h2>${f.cover?`<div class="m-cover"><img id="mv_cov" alt="Portada del Reel"></div>`:`<p class="warn">Falta la portada: hace falta para autorizar la publicación.</p>`}</section>
  <section class="m-sec" id="mv_ap"><h2>Aprobación</h2>
   ${st==="publicado"?`<p class="m-note">Publicado y verificado en Metricool. Si cambias algo, la nueva versión vuelve a revisión.</p>`
   :p&&p.status==="pendiente"?`<div class="m-ok"><b>${publishRequestValid(it)?"Autorizado":"Autorización que ya no vale"}:</b> ${esc((p.networks||[]).map(n=>(APPROVAL_NETS.find(x=>x[0]===n)||[,n])[1]).join(", "))} · ${esc(prTxt)}</div><button type="button" class="m-big danger" id="mv_cancel">Cancelar autorización</button>`
   :`${issues.length?`<ul class="m-issues">${issues.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}
    ${it.approval?`<div class="m-ok"><b>Aprobaste esta versión</b> el ${esc(fmtDT(it.approval.at))}. Para publicarla, autoriza redes, fecha y hora.</div><button type="button" class="m-big" id="mv_unap">Quitar aprobación</button>`
    :`<button type="button" class="primary m-big" id="mv_ok" ${issues.length?"disabled":""}>Aprobar esta versión</button>`}
    <details class="m-auth"${it.approval?" open":""}><summary><b>Autorizar publicación</b></summary>
     <p class="m-note">Apruebas exactamente este video, la portada y el caption de cada red elegida. Si algo cambia después, vuelve a revisión.</p>
     <fieldset class="fmts"><legend>Redes</legend>${APPROVAL_NETS.map(([k,l])=>`<label class="ck"><input type="checkbox" data-net="${k}" ${capNet(k)?"checked":""}> ${l}${capNet(k)?"":" (falta caption)"}</label>`).join("")}</fieldset>
     <label>Fecha y hora<input type="datetime-local" id="mv_at" value="${esc(String(it.suggestedAt||"").slice(0,16))}"></label>
     <button type="button" class="primary m-big" id="mv_sched">Autorizar programación</button><button type="button" class="m-big" id="mv_now">Autorizar para publicar ahora</button>
    </details>`}</section>
  <div class="m-actions">${reps.length?`<button type="button" class="m-big" id="mv_cmp">Comparar versiones</button>`:""}<button type="button" class="m-big" id="mv_ficha">Ficha completa</button></div>`;
  const v=$("#mv",main);
  if(v){Promise.all([Store.url(f.video.ref).catch(()=>""),f.cover?Store.url(f.cover.ref).catch(()=>""):""]).then(([u,c])=>{if(u)mPlayer(v,{src:u,poster:c});else $("#mv_info",main).textContent="El video no está disponible en este dispositivo."});
    v.addEventListener("loadedmetadata",()=>{const i=$("#mv_info",main);if(i)i.textContent=`Video completo de ${(+v.duration||0).toFixed(1)} s. Revisa que el volumen del iPhone esté arriba.`});
    $("#mv_play",main).onclick=()=>{v.muted=false;const pr=v.play();if(pr)pr.catch(()=>toast("Toca ▶ en el video para reproducirlo"))};
    $("#mv_full",main).onclick=()=>mFull(v)}
  if(f.cover)Store.url(f.cover.ref).then(u=>{const im=$("#mv_cov",main);if(u&&im)im.src=u}).catch(()=>{});
  const nets=()=>$$("[data-net]",main).filter(c=>c.checked).map(c=>c.dataset.net);
  const on=(id,fn)=>{const b=$(id,main);if(b)b.onclick=fn};
  on("#mv_ok",async()=>{if(await approveContent(it,{source:"movil"}))toast("Aprobada. No se publicó nada: falta autorizar redes, fecha y hora.");route()});
  on("#mv_unap",async()=>{await revokeApproval(it,"Aprobación retirada por la dueña (teléfono)");toast("Aprobación quitada");route()});
  on("#mv_cancel",async()=>{await cancelPublication(it);toast("Autorización cancelada");route()});
  const auth=async(mode,at)=>{if(await authorizePublication(it,{networks:nets(),mode,at})){toast(mode==="now"?"Autorizado. Claude lo publica cuando procese tus pedidos.":"Programación autorizada");route()}};
  on("#mv_sched",()=>{const at=$("#mv_at",main).value;if(!at||new Date(at)<new Date()){toast("Elige una fecha y hora futura");return}auth("schedule",at)});
  on("#mv_now",()=>auth("now"));
  on("#mv_cmp",()=>{S.cmpRep=reps[0].id;S.mCmpV=null;goHash("#mcomparar")});
  on("#mv_ficha",()=>{S.fichaId=it.id;goHash("#ficha")})};

/* ---------- Comparar versiones en el teléfono: un reproductor grande, cambiar de versión sin perder el segundo ---------- */
VIEWS.mcomparar=main=>{const reps=cmpReports();
  if(!reps.length){main.innerHTML=`<a class="m-back" href="#reels">‹ Reels</a><h1>Comparar versiones</h1>`+mEmpty("Todavía no hay comparativas.");return}
  if(!reps.some(r=>r.id===S.cmpRep))S.cmpRep=reps[0].id;const rep=reps.find(r=>r.id===S.cmpRep);const vs=Array.isArray(rep.versions)?rep.versions:[];
  if(S.mCmpV==null||!vs[S.mCmpV])S.mCmpV=Math.max(0,vs.findIndex(v=>v.recommended));const cur=S.mCmpV,v0=vs[cur]||{};
  const crit=[["retencion","Retención"],["curiosidad","Curiosidad"],["compartidos","Compartidos"],["comentarios","Comentarios"],["conversion","Conversión"]];
  const it=v0.itemId?item(v0.itemId):null;const isCur=it&&(!it.finalMediaId||it.finalMediaId===v0.mediaId);
  main.innerHTML=`<a class="m-back" href="#reels">‹ Reels</a><div class="m-hello"><div class="eyebrow">Comparar versiones</div><h1>${esc(rep.title||"Comparativa")}</h1></div>
  ${reps.length>1?`<label>Comparativa<select id="mc_rep">${reps.map(r=>`<option value="${esc(r.id)}" ${r.id===rep.id?"selected":""}>${esc(r.title||r.id)}</option>`).join("")}</select></label>`:""}
  <div class="m-seg" role="tablist">${vs.map((v,i)=>`<button type="button" role="tab" aria-selected="${i===cur}" data-v="${i}" class="${i===cur?"on":""}">${esc(v.label)}${v.recommended?" ★":""}</button>`).join("")}</div>
  <div class="m-player"><video controls playsinline preload="metadata" id="mc_v"></video></div>
  <p class="m-note">Desliza el video a los lados o toca otra versión: sigue desde el mismo segundo.</p>
  <div class="m-titlebar"><h2>${esc(v0.label||"")}</h2>${v0.recommended?'<span class="chip s-terminado">Recomendada</span>':""}</div>
  <p class="m-note">${v0.duration?esc(v0.duration)+" s":""}${v0.firstMotion?" · primer movimiento: "+esc(v0.firstMotion):""}${v0.overlapPct!=null?` · texto sobre globo: ${esc(v0.overlapPct)} %`:""}</p>
  ${v0.recommended&&rep.recommendation?`<div class="insight"><p style="margin:0">${esc(rep.recommendation)}</p></div>`:""}
  ${v0.scores?`<div class="bars m-sec">${crit.map(([k,l])=>{const s=+v0.scores[k];return s?`<div class="bar"><span>${l}</span><i style="width:${Math.max(0,Math.min(10,s))*10}%"></i><b>${s}/10</b></div>`:""}).join("")}<p class="m-note">Estimaciones, no métricas reales.</p></div>`:""}
  <div class="m-actions">${it?(it.approval?`<button type="button" class="m-big" id="mc_unap">Quitar aprobación</button>`:`<button type="button" class="primary m-big" id="mc_ok" ${isCur?"":"disabled"}>Aprobar esta versión</button>`):""}${it?`<button type="button" class="m-big" id="mc_open">Abrir Reel</button>`:""}</div>
  ${it&&!isCur?`<p class="m-note">Esta no es la versión actual de la tarjeta: solo se puede aprobar la versión actual.</p>`:""}
  <p class="m-foot"><button type="button" class="btn" id="mc_grid">Ver todas a la vez (vista de escritorio)</button></p>`;
  const v=$("#mc_v",main);const srcOf=i=>{const m=mediaById((vs[i]||{}).mediaId);return m?Store.url(m.ref).catch(()=>""):Promise.resolve("")};
  srcOf(cur).then(u=>{if(u)mPlayer(v,{src:u})});
  const sw=i=>{if(i<0||i>=vs.length||i===S.mCmpV)return;const t=v.currentTime||0,playing=!v.paused;S.mCmpV=i;
    srcOf(i).then(u=>{if(!u){toast("Archivo no disponible");return}route();const nv=$("#mc_v");if(!nv)return;nv.addEventListener("loadedmetadata",()=>{try{nv.currentTime=Math.min(t,(nv.duration||t)-.05)}catch(e){}if(playing){const p=nv.play();if(p)p.catch(()=>{})}},{once:true})})};
  $$("[data-v]",main).forEach(b=>b.onclick=()=>sw(+b.dataset.v));
  let x0=null;v.addEventListener("touchstart",e=>{x0=e.touches[0].clientX},{passive:true});v.addEventListener("touchend",e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>60)sw(S.mCmpV+(dx<0?1:-1))},{passive:true});
  const sel=$("#mc_rep",main);if(sel)sel.onchange=()=>{S.cmpRep=sel.value;S.mCmpV=null;route()};
  const on=(id,fn)=>{const b=$(id,main);if(b)b.onclick=fn};
  on("#mc_ok",async()=>{if(await approveContent(it,{source:"comparar",mediaId:v0.mediaId}))toast("Aprobada. Publicar requiere tu autorización de red, caption, portada y fecha.");route()});
  on("#mc_unap",async()=>{await revokeApproval(it);toast("Aprobación quitada");route()});
  on("#mc_open",()=>{S.mReel=it.id;goHash("#verreel")});
  on("#mc_grid",()=>{S.cmpGrid=true;goHash("#comparar")})};
const deskComparar=VIEWS.comparar;
VIEWS.comparar=main=>{if(isMobile()&&!S.cmpGrid)return VIEWS.mcomparar(main);deskComparar(main);
  if(isMobile()){main.insertAdjacentHTML("afterbegin",`<div class="m-switch"><button type="button" class="btn" id="m_cmp1">Ver una por una</button></div>`);$("#m_cmp1",main).onclick=()=>{S.cmpGrid=false;route()}}};

/* ---------- Calendario vertical (agenda) ---------- */
function mAgenda(main){const today=ymdL(new Date());const from=S.mAgFrom||addDays(today,-3),to=addDays(from,41);const flt=S.mAgSt||"";
  const its=S.items.filter(i=>!i.example&&(!flt||mState(i)===flt||(flt==="borrador"&&mState(i)==="revision")));
  const dated=its.map(i=>[i,mWhen(i)]).filter(([,w])=>w&&w.day>=from&&w.day<=to);const undated=its.filter(i=>!mWhen(i));
  const days={};dated.forEach(([i,w])=>(days[w.day]=days[w.day]||[]).push(i));
  const keys=Object.keys(days).sort();if(!keys.includes(today)&&today>=from&&today<=to)keys.push(today),keys.sort();
  const F=[["","Todo"],["borrador","Borradores y por aprobar"],["aprobado","Aprobados"],["programado","Programados"],["publicado","Publicados"]];
  main.innerHTML=`<div class="m-hello"><div class="eyebrow">Agenda</div><h1>Calendario</h1></div>
  <div class="m-seg">${F.map(([k,l])=>`<button type="button" data-f="${k}" class="${k===flt?"on":""}">${l}</button>`).join("")}</div>
  <div class="m-legend">${Object.entries(M_ST).map(([k,[l]])=>`<span class="m-st-${k}"><i></i>${l}</span>`).join("")}</div>
  <div class="m-actions"><button type="button" class="m-big" id="ag_prev">‹ Antes</button><button type="button" class="m-big" id="ag_next">Después ›</button></div>
  <p class="m-note">Del ${esc(dayShort(from))} al ${esc(dayShort(to))}.${from!==addDays(today,-3)?` <button type="button" class="btn" id="ag_today">Volver a hoy</button>`:""}</p>
  ${keys.map(d=>`<section class="m-dayblk"><h2 class="m-day${d===today?" today":""}">${d===today?"Hoy · ":""}${esc(dayLong(d))}</h2><div class="m-list">${(days[d]||[]).sort(mSort).map(i=>mRow(i,{showDay:false})).join("")||mEmpty("Sin publicaciones.")}</div></section>`).join("")||mEmpty("No hay publicaciones con fecha en estas semanas.")}
  ${undated.length?`<details class="m-sec m-undated"><summary><b>Sin fecha (${undated.length})</b></summary><div class="m-list">${undated.slice(0,40).map(i=>mRow(i)).join("")}</div></details>`:""}
  <p class="m-foot"><button type="button" class="btn" id="ag_mes">Ver por mes: metas, cuadrícula de Instagram y cambio de fecha</button></p>`;
  $$("[data-f]",main).forEach(b=>b.onclick=()=>{S.mAgSt=b.dataset.f;route()});
  $("#ag_prev",main).onclick=()=>{S.mAgFrom=addDays(from,-28);route()};$("#ag_next",main).onclick=()=>{S.mAgFrom=addDays(from,28);route()};
  const t=$("#ag_today",main);if(t)t.onclick=()=>{S.mAgFrom=null;route()};
  $("#ag_mes",main).onclick=()=>{S.mCalMode="mes";route()};mBind(main)}
const deskCalendario=VIEWS.calendario;
VIEWS.calendario=main=>{if(isMobile()&&S.mCalMode!=="mes")return mAgenda(main);deskCalendario(main);
  if(isMobile()){main.insertAdjacentHTML("afterbegin",`<div class="m-switch"><button type="button" class="btn" id="m_cal1">Ver agenda</button></div>`);$("#m_cal1",main).onclick=()=>{S.mCalMode="";route()}}};

/* ---------- Inspiración: pegar un enlace de Instagram con un toque ---------- */
const deskInspiracion=VIEWS.inspiracion;
VIEWS.inspiracion=main=>{deskInspiracion(main);if(!isMobile())return;
  main.insertAdjacentHTML("afterbegin",`<div class="m-paste panel"><button type="button" class="primary m-big" id="m_paste">Pegar enlace de Instagram</button><p class="m-note">En Instagram toca ⋯ o el avión de papel › <b>Copiar enlace</b>, y luego toca aquí.</p></div>`);
  $("#m_paste",main).onclick=async()=>{let u="";try{if(navigator.clipboard&&navigator.clipboard.readText)u=String(await navigator.clipboard.readText()||"").trim()}catch(e){}
    if(u&&!/^https?:\/\//i.test(u))u=(u.match(/https?:\/\/\S+/)||[""])[0];
    quickSaveDlg(u?{url:u}:{});if(!u)toast("Mantén presionado el campo y toca «Pegar»")}};

/* ---------- Barra inferior y menú «Más» (todas las secciones de escritorio) ---------- */
const MI={inicio:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',reels:'<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M10.5 9.5v5l4-2.5z"/>',
  insp:'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',cal:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',mas:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'};
const ico=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${MI[k]}</svg>`;
const M_TABS=[["inicio","#inicio","Inicio",["inicio","hoy"]],["reels","#reels","Reels",["reels","verreel","mcomparar","comparar","publicar","video","estilos","reel"]],
  ["insp","#inspiracion","Inspiración",["inspiracion","insp","banco"]],["cal","#calendario","Calendario",["calendario","ficha","disenar"]]];
function mTabsSync(v){const bar=$(".m-tabs");if(!bar)return;let hit=false;
  M_TABS.forEach(([k,,,rs])=>{const a=$(`[data-t="${k}"]`,bar);const on=rs.includes(v);hit=hit||on;a.classList.toggle("on",on);if(on)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
  $('[data-t="mas"]',bar).classList.toggle("on",!hit)}
function mMore(){let d=$("#m_more");if(!d){d=document.createElement("dialog");d.id="m_more";d.className="m-sheet";document.body.appendChild(d);
    d.addEventListener("click",e=>{if(e.target===d||e.target.closest("a"))d.close()})}
  const rail=$("nav.rail");const groups=[];let loose=[];
  [...rail.children].forEach(n=>{if(n.tagName==="A")loose.push(n);else if(n.classList.contains("grp"))groups.push([($(".sec",n)||{}).textContent||"",$$("a",n)])});
  const link=a=>`<a href="${esc(a.getAttribute("href"))}">${esc(a.textContent)}</a>`;
  d.innerHTML=`<div class="m-sheet-in"><div class="m-titlebar"><h2>Todas las secciones</h2><button type="button" class="m-close" aria-label="Cerrar">✕</button></div>
  <div class="m-grid2">${loose.map(link).join("")}</div>${groups.map(([t,as])=>`<h3 class="eyebrow">${esc(t)}</h3><div class="m-grid2">${as.map(link).join("")}</div>`).join("")}</div>`;
  $(".m-close",d).onclick=()=>d.close();d.showModal()}
function mInit(){const bar=document.createElement("nav");bar.className="m-tabs";bar.setAttribute("aria-label","Navegación del teléfono");
  bar.innerHTML=M_TABS.map(([k,h,l])=>`<a href="${h}" data-t="${k}">${ico(k)}<span>${l}</span></a>`).join("")+`<button type="button" data-t="mas" aria-haspopup="dialog">${ico("mas")}<span>Más</span></button>`;
  document.body.appendChild(bar);$('[data-t="mas"]',bar).onclick=mMore;
  const sync=()=>document.documentElement.classList.toggle("m-ui",isMobile());sync();
  const ch=()=>{sync();route()};if(MQ.addEventListener)MQ.addEventListener("change",ch);else if(MQ.addListener)MQ.addListener(ch)}
