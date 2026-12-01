/* Piezas con material pendiente: nunca se muestran como listas. Referencias: abrir la ficha de inspiración dentro de Content HQ. */
const pendOf=i=>(i.pending||[]).filter(Boolean);
const stLbl=i=>!i.publishedUrl&&pendOf(i).length?"Incompleta · falta material":PUBST_L[pubSt(i)];
const refFichaHTML=r=>`<li>${esc(r.label||r.kind)} ${r.kind==="inspiracion"&&S.inspo.some(x=>x.id===r.id)?`<button type="button" class="btn" data-goinsp="${esc(r.id)}">Ver inspiración original</button> `:""}${r.url?linkA(r.url,"Publicación original"):""}</li>`;
/* ================= Diseño editable (capas) · el mismo motor dibuja la vista previa y la exportación ================= */
const DFONTS=[["Fraunces","Fraunces · serif editorial"],["Inter","Inter · sans"],["Bebas Neue","Bebas Neue · condensada"],["Poppins","Poppins · redonda"],["Pacifico","Pacifico · manuscrita"]];
const DSW=["#122D50","#F7F2E9","#FFFFFF","#EA4566","#54C1FA","#FFD400","#7ED957","#FF8A00","#1B1B1B","#FDE6EB"];
const dsize=t=>t==="story"?{w:1080,h:1920}:{w:1080,h:1350};
const rr=(ctx,x,y,w,h,r)=>{ctx.beginPath();if(ctx.roundRect&&r)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h)};
async function loadFont(L){try{await document.fonts.load(`${L.italic?"italic ":""}${L.weight||700} 60px '${L.font||"Inter"}'`)}catch(e){}}
async function renderDesign(canvas,design,si,{scale=1}={}){const sl=design.slides[si];const W=design.w,H=design.h;
  canvas.width=Math.max(1,Math.round(W*scale));canvas.height=Math.max(1,Math.round(H*scale));const ctx=canvas.getContext("2d");ctx.setTransform(scale,0,0,scale,0,0);
  ctx.fillStyle=sl.bg||"#F7F2E9";ctx.fillRect(0,0,W,H);
  if(sl.bgMedia){const img=await loadMediaImage(mediaById(sl.bgMedia));if(img)cover(ctx,img,0,0,W,H)}
  const bounds=[];
  for(const L of sl.layers){if(L.hidden){bounds.push(null);continue}ctx.save();ctx.globalAlpha=L.opacity==null?1:L.opacity;
    if(L.type==="rect"){ctx.fillStyle=L.color||"#FFFFFF";rr(ctx,L.x,L.y,L.w,L.h,L.radius||0);ctx.fill();bounds.push({x:L.x,y:L.y,w:L.w,h:L.h})}
    else if(L.type==="image"){const m=mediaById(L.mediaId);const img=m?await loadMediaImage(m):null;rr(ctx,L.x,L.y,L.w,L.h,L.radius||0);ctx.clip();
      if(img){if(L.fit==="contain"){ctx.fillStyle=L.bgColor||"#FFFFFF";ctx.fillRect(L.x,L.y,L.w,L.h);contain(ctx,trimWhite(img),L.x,L.y,L.w,L.h)}else cover(ctx,img,L.x,L.y,L.w,L.h)}
      else{ctx.fillStyle="#E8DFCF";ctx.fillRect(L.x,L.y,L.w,L.h);ctx.fillStyle="#5F6B7A";ctx.font="600 34px 'Inter'";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("Elige una foto real",L.x+L.w/2,L.y+L.h/2)}
      bounds.push({x:L.x,y:L.y,w:L.w,h:L.h})}
    else{await loadFont(L);const sz=L.size||60;ctx.font=`${L.italic?"italic ":""}${L.weight||700} ${sz}px '${L.font||"Inter"}'`;
      const txt=L.upper?String(L.text||"").toUpperCase():String(L.text||"");const lines=txt.split("\n").flatMap(p=>p.trim()?wrap(ctx,p,L.w):[""]);const lh=sz*(L.lh||1.15);const h=Math.max(lh,lines.length*lh);
      if(L.bgColor){ctx.fillStyle=L.bgColor;rr(ctx,L.x-24,L.y-16,L.w+48,h+32,L.radius||18);ctx.fill()}
      ctx.fillStyle=L.color||"#122D50";ctx.textBaseline="top";ctx.textAlign=L.align||"left";const ax=L.align==="center"?L.x+L.w/2:L.align==="right"?L.x+L.w:L.x;
      lines.forEach((ln,i)=>ctx.fillText(ln,ax,L.y+i*lh+(lh-sz)/2));bounds.push({x:L.x,y:L.y,w:L.w,h})}
    ctx.restore()}
  return bounds}
const T=(text,x,y,w,o={})=>({id:uid(),type:"text",text,x,y,w,font:"Inter",size:44,weight:600,color:"#122D50",align:"left",lh:1.2,...o});
async function starterDesign(it,prod){const{w,h}=dsize(it.type);let mid="";if(prod){try{const m=await ensureCatalogMedia(prod);mid=m?m.id:""}catch(e){}}
  if(!mid&&it.productId){const m=S.media.find(x=>x.catalogId===it.productId);mid=m?m.id:""}
  if(it.type==="story")return{w,h,slides:[{bg:"#122D50",layers:[{id:uid(),type:"image",mediaId:mid,x:90,y:300,w:900,h:900,fit:"contain",radius:40,bgColor:"#FFFFFF"},T(it.hook||it.title,90,1290,900,{font:"Fraunces",size:78,weight:700,color:"#FFFFFF",align:"center",lh:1.08}),T("balloonstoreco.com",90,1700,900,{size:36,color:"#FFD400",align:"center",weight:700})]}]};
  const body=String(it.script||"").split("\n").map(s=>s.replace(/^[-•\d.)\s]+/,"").trim()).filter(Boolean).slice(0,4).join("\n")||"Escribe aquí el contenido de esta diapositiva.";
  return{w,h,slides:[
    {bg:"#122D50",layers:[{id:uid(),type:"image",mediaId:mid,x:90,y:90,w:900,h:760,fit:"contain",radius:36,bgColor:"#FFFFFF"},T("BALLOON STORE",90,905,900,{size:30,weight:800,color:"#FFD400"}),T(it.hook||it.title,90,960,900,{font:"Fraunces",size:76,weight:700,color:"#FFFFFF",lh:1.06})]},
    {bg:"#F7F2E9",layers:[T("Lo que necesitas saber",90,120,900,{font:"Fraunces",size:70,weight:700,lh:1.05}),{id:uid(),type:"rect",x:90,y:300,w:140,h:10,color:"#EA4566",radius:5},T(body,90,360,900,{size:46,weight:500,lh:1.35})]},
    {bg:"#EA4566",layers:[T(it.cta||"Encuéntralo en balloonstoreco.com",90,420,900,{font:"Fraunces",size:84,weight:700,color:"#FFFFFF",align:"center",lh:1.06}),T("balloonstoreco.com",90,1080,900,{size:40,weight:800,color:"#FFFFFF",align:"center"})]}]}}
function designFromSlides(it){const{w,h}=dsize(it.type);return{w,h,slides:(it.slides||[]).map(s=>{const L=[];
  if(s.mediaId)L.push({id:uid(),type:"image",mediaId:s.mediaId,x:90,y:90,w:900,h:700,fit:s.template==="producto"?"contain":"cover",radius:32,bgColor:"#FFFFFF"});
  L.push(T(s.headline||"",90,s.mediaId?840:200,900,{font:"Fraunces",size:72,weight:700,lh:1.06,color:s.template==="portada"?"#FFFFFF":"#122D50"}));
  if(s.body)L.push(T(s.body,90,s.mediaId?1040:520,900,{size:44,weight:500,lh:1.3,color:s.template==="portada"?"#FFFFFF":"#122D50"}));
  return{bg:s.template==="portada"?"#122D50":s.template==="cta"?"#EA4566":"#F7F2E9",layers:L}})}}
async function designBlobs(it,type="image/jpeg"){const c=document.createElement("canvas");const out=[];for(let i=0;i<it.design.slides.length;i++){await renderDesign(c,it.design,i,{scale:1});const png=await canvasBlob(c);out.push(type==="image/png"?png:await pngToJpeg(png))}return out}

/* Miniaturas para calendario y cuadrícula */
const THUMBS=new Map();
async function thumbOf(it){const k=it.id+"|"+it.updatedAt;if(THUMBS.has(k))return THUMBS.get(k);const p=(async()=>{const c=document.createElement("canvas");
  try{if(it.design&&it.design.slides.length){await renderDesign(c,it.design,0,{scale:.3})}
    else if(it.type==="carrusel"&&(it.slides||[]).length){const f=document.createElement("canvas");await renderSlide(f,it.slides[0],{W:1080,H:1350,index:1,total:it.slides.length});c.width=324;c.height=405;c.getContext("2d").drawImage(f,0,0,324,405)}
    else if(it.type==="story"&&(it.frames||[]).length){const f=document.createElement("canvas");await renderStoryFrame(f,it,0,true);c.width=324;c.height=576;c.getContext("2d").drawImage(f,0,0,324,576)}
    else if(it.type==="reel"){const f=document.createElement("canvas");await renderReelCover(f,it);c.width=324;c.height=576;c.getContext("2d").drawImage(f,0,0,324,576)}
    else throw 0}
  catch(e){c.width=324;c.height=405;const x=c.getContext("2d");x.fillStyle=it.type==="reel"?"#EA4566":it.type==="story"?"#FFD400":"#122D50";x.fillRect(0,0,324,405);x.fillStyle=it.type==="story"?"#122D50":"#FFFFFF";x.font="700 26px 'Fraunces', serif";wrap(x,it.title||"",280).slice(0,6).forEach((l,i)=>x.fillText(l,22,60+i*32))}
  return c.toDataURL("image/jpeg",.8)})();THUMBS.set(k,p);return p}
const pubSt=it=>it.publishedUrl?"publicada":it.pubStatus==="cambios"?"cambios":(it.pubStatus==="aprobada"||it.status==="terminado")?"aprobada":"pendiente";
const PUBST_L={aprobada:"Aprobada",pendiente:"Pendiente",cambios:"Cambios solicitados",publicada:"Publicada"};
function logIt(it,what){(it.log=it.log||[]).unshift({at:nowISO(),what})}

/* ---------- Calendario mensual visual ---------- */
VIEWS.calendario=main=>{const base=S.calMonth||new Date();const y=base.getFullYear(),mo=base.getMonth();const ym=`${y}-${String(mo+1).padStart(2,"0")}`;S.calType=S.calType||"";S.calMode=S.calMode||"mes";
  const first=new Date(y,mo,1);const start=new Date(y,mo,1-((first.getDay()+6)%7));const days=[];for(let i=0;i<42;i++){const d=new Date(start);d.setDate(start.getDate()+i);days.push(d)}
  const vis=i=>!S.calType||i.type===S.calType;const inMonth=S.items.filter(i=>i.date&&i.date.slice(0,7)===ym&&vis(i));
  const cnt=k=>inMonth.filter(i=>pubSt(i)===k).length;const plan=S.plans.find(p=>p.id==="plan-"+ym)||{id:"plan-"+ym,goals:{reel:0,carrusel:0,story:0}};
  const goalHTML=TYPES.map(([k,l])=>{const n=S.items.filter(i=>i.date&&i.date.slice(0,7)===ym&&i.type===k).length;return`<span class="goal">${l}: <b>${n}</b> de <input type="number" min="0" max="60" data-goal="${k}" value="${plan.goals[k]||0}" aria-label="Meta de ${l}"></span>`}).join("");
  const narrow=window.innerWidth<700;
  const approvedIdeas=S.ideabank.filter(x=>x.status==="aprobada");const unsched=S.items.filter(i=>!i.date&&vis(i));
  main.innerHTML=head(`${MESL[mo][0].toUpperCase()+MESL[mo].slice(1)} ${y}`,"Arrastra una publicación a otro día (en computadora) o tócala para abrir su ficha y cambiar la fecha.",`<button id="prev" aria-label="Mes anterior">←</button><button id="tod">Hoy</button><button id="next" aria-label="Mes siguiente">→</button>`)+
  `<div class="row" style="justify-content:space-between;margin-bottom:10px"><div class="tabs" style="margin:0">${[["","Todo"],...TYPES].map(([k,l])=>`<button data-ct="${k}" class="${S.calType===k?"on":""}">${l}</button>`).join("")}</div>
   <div class="tabs" style="margin:0"><button data-cm="mes" class="${S.calMode==="mes"?"on":""}">Mes</button><button data-cm="grid" class="${S.calMode==="grid"?"on":""}">Cuadrícula de Instagram</button></div></div>
  <div class="legend" style="margin-bottom:10px">${["aprobada","pendiente","cambios","publicada"].map(k=>`<span><i class="dot ${k}" style="position:static;display:inline-block;border:0"></i>${PUBST_L[k]}: <b>${cnt(k)}</b></span>`).join("")}</div>
  <div class="panel" style="margin-bottom:12px;padding:12px 16px"><div class="row" style="justify-content:space-between"><b>Meta del mes (tú decides cuántas)</b><div class="row">${goalHTML}</div></div></div>
  <div id="cal_body"></div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));margin-top:14px">
   <section class="panel"><h2>Ideas aprobadas (${approvedIdeas.length})</h2><div class="list" style="margin-top:8px;display:grid;gap:6px">${approvedIdeas.map(x=>`<div class="idea"><div><b>${esc(x.hook||x.topic)}</b><div class="src">${esc(label(TYPES,x.format))} · ${esc(label(IDEA_OBJ,x.objective))}</div></div><button data-ipost="${x.id}" class="primary">Al calendario</button></div>`).join("")||`<p class="src">Aprueba ideas en el <a href="#banco">Banco de ideas</a>.</p>`}</div></section>
   <section class="panel"><h2>Sin fecha (${unsched.length})</h2><div style="display:grid;gap:6px;margin-top:8px">${unsched.slice(0,30).map(i=>`<div class="idea"><button class="vpost" data-fi="${i.id}" draggable="true" style="width:46px;flex:none"><img data-th="${i.id}" alt=""></button><div style="flex:1;min-width:0"><b>${esc(i.title)}</b><div class="src">${esc(label(TYPES,i.type))} · ${stLbl(i)}</div></div><input type="date" data-date="${i.id}" aria-label="Fecha" style="max-width:150px"></div>`).join("")||`<p class="src">Todo tiene fecha.</p>`}</div></section></div>`;
  const body=$("#cal_body",main);
  if(S.calMode==="grid"){const sn=latestSnap();const planned=inMonth.filter(i=>i.type!=="story").sort((a,b)=>b.date.localeCompare(a.date));
    const pub=contentsOf(sn).slice(0,12);
    body.innerHTML=`<p class="src" style="text-align:center">Así se vería tu perfil: primero lo planeado de este mes (más reciente arriba a la izquierda) y después lo ya publicado según Metricool. Las Stories no aparecen en la cuadrícula.</p>
     <div class="iggrid">${planned.map(i=>`<button class="cell" data-fi="${i.id}" title="${esc(i.title)}"><img data-th="${i.id}" alt="${esc(i.title)}"><span class="lbl">${esc(fmtShort(i.date))} · ${stLbl(i)}</span></button>`).join("")}${pub.map(c=>`<a class="cell pub" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${thumbImg(c.img,"",firstLine(c.caption)||fmtOf(c))}<span class="lbl">Publicado ${esc(fmtDT(c.date))}</span></a>`).join("")}</div>`}
  else if(narrow){const ds=[...new Set(inMonth.map(i=>i.date))].sort();
    body.innerHTML=`<p class="src">En el teléfono, el mes se muestra como agenda. Cambia la fecha con el selector de cada publicación.</p>${ds.map(d=>`<div class="agenda-day"><h3>${esc(DIAS[parseD(d).getDay()])} ${parseD(d).getDate()}</h3>${S.items.filter(i=>i.date===d&&vis(i)).map(i=>`<div class="idea"><button class="vpost" data-fi="${i.id}" style="width:56px;flex:none"><img data-th="${i.id}" alt=""><span class="dot ${pubSt(i)}"></span></button><div style="flex:1;min-width:0"><b>${esc(i.title)}</b><div class="src">${esc(label(TYPES,i.type))} · ${stLbl(i)}</div><input type="date" data-date="${i.id}" value="${esc(i.date)}" aria-label="Cambiar fecha de ${esc(i.title)}"></div></div>`).join("")}</div>`).join("")||`<div class="empty">Sin publicaciones este mes.</div>`}`}
  else body.innerHTML=`<div style="overflow-x:auto"><div class="vcal" style="min-width:640px">${["Lun","Mar","Mié","Jue","Vie","Sáb","Dom"].map(d=>`<div class="dow">${d}</div>`).join("")}
   ${days.map(d=>{const k=isoD(d);const its=S.items.filter(i=>i.date===k&&vis(i));return`<div class="vday ${d.getMonth()!==mo?"other":""} ${k===today()?"today":""}" data-day="${k}"><span class="n">${d.getDate()}</span>${its.map(i=>`<button class="vpost${(i.pending||[]).length?" pend":""}" data-fi="${i.id}" draggable="true" title="${esc(i.title)} · ${stLbl(i)}${(i.pending||[]).length?" · Pendiente de material":""}"><img data-th="${i.id}" alt="${esc(i.title)}"><span class="lbl">${esc(label(TYPES,i.type))}</span><span class="dot ${pubSt(i)}"></span></button>`).join("")}</div>`}).join("")}</div></div>`;
  $$("img[data-th]",main).forEach(im=>{const it=item(im.dataset.th);if(it)thumbOf(it).then(u=>{im.src=u})});
  $$("[data-fi]",main).forEach(b=>{b.onclick=()=>{S.fichaId=b.dataset.fi;location.hash="#ficha"};b.ondragstart=e=>{e.dataTransfer.setData("text/plain",b.dataset.fi);e.dataTransfer.effectAllowed="move"}});
  $$("[data-day]",main).forEach(c=>{c.ondragover=e=>{e.preventDefault();c.classList.add("over")};c.ondragleave=()=>c.classList.remove("over");
    c.ondrop=async e=>{e.preventDefault();c.classList.remove("over");const it=item(e.dataTransfer.getData("text/plain"));if(!it||it.date===c.dataset.day)return;logIt(it,`Fecha cambiada de ${it.date||"sin fecha"} a ${c.dataset.day}`);it.date=c.dataset.day;await touch(it,true);toast("Movida al "+fmtShort(it.date));route()}});
  $$("[data-date]",main).forEach(inp=>inp.onchange=async()=>{const it=item(inp.dataset.date);logIt(it,"Fecha asignada: "+inp.value);it.date=inp.value;await touch(it,true);toast("Fecha asignada");route()});
  $$("[data-ct]",main).forEach(b=>b.onclick=()=>{S.calType=b.dataset.ct;route()});$$("[data-cm]",main).forEach(b=>b.onclick=()=>{S.calMode=b.dataset.cm;route()});
  $$("[data-goal]",main).forEach(inp=>inp.onchange=async()=>{plan.goals[inp.dataset.goal]=Math.max(0,+inp.value||0);await saveDoc("plans",plan);toast("Meta del mes guardada")});
  $$("[data-ipost]",main).forEach(b=>b.onclick=()=>ideaToPost(S.ideabank.find(x=>x.id===b.dataset.ipost)));
  $("#prev",main).onclick=()=>{S.calMonth=new Date(y,mo-1,1);route()};$("#next",main).onclick=()=>{S.calMonth=new Date(y,mo+1,1);route()};$("#tod",main).onclick=()=>{S.calMonth=null;route()}};

/* ---------- Ficha completa de publicación ---------- */
VIEWS.ficha=main=>{const it=item(S.fichaId);if(!it){main.innerHTML=head("Publicación","")+`<div class="empty">Elige una publicación en el <a href="#calendario">calendario</a>.</div>`;return}
  const idea=it.ideaId?S.ideabank.find(x=>x.id===it.ideaId):null;const refs=it.refs||(idea&&idea.refs)||[];const why=it.why||(idea&&idea.why)||"";const ev=it.evidence||(idea&&idea.evidence)||"";const miss=it.missingData||(idea&&idea.missing)||"";
  const isDesign=!!(it.design&&it.design.slides.length);const nSl=isDesign?it.design.slides.length:(it.slides||[]).length;S.fSlide=Math.min(S.fSlide||0,Math.max(0,nSl-1));
  const st=pubSt(it);const cats=[...S.catalog].sort((a,b)=>a.title.localeCompare(b.title));
  main.innerHTML=head(esc(it.title),`${esc(label(TYPES,it.type))} · <span class="chip"><i class="dot ${st}" style="position:static;display:inline-block;width:9px;height:9px;border:0"></i> ${stLbl(it)}</span>${it.changeRequest&&st==="cambios"?` · Cambios: ${esc(it.changeRequest)}`:""}`,`<a class="btn" href="#calendario">← Calendario</a>`)+
  (pendOf(it).length&&!it.publishedUrl?`<div class="warn" id="f_pend" style="margin-bottom:14px"><b>Borrador incompleto: no está listo para publicar.</b> Falta este material real:<ul style="margin:6px 0">${pendOf(it).map((p,i)=>`<li>${esc(p)} <button type="button" data-pdone="${i}">Ya lo agregué</button></li>`).join("")}</ul><span class="src">Usa solo fotos y montajes reales de Balloon Store: súbelos a la Biblioteca y agrégalos a la pieza.</span></div>`:"")+`<div class="ficha"><div class="prev"><canvas id="f_cv" aria-label="Vista previa"></canvas>
    ${nSl>1?`<div class="strip" id="f_strip">${Array.from({length:nSl},(_,i)=>`<div class="sl ${i===S.fSlide?"on":""}" draggable="true" data-sl="${i}"><img data-sli="${i}" alt="Diapositiva ${i+1}"><div class="row"><button data-mv="${i}:-1" aria-label="Mover a la izquierda">←</button><button data-mv="${i}:1" aria-label="Mover a la derecha">→</button></div></div>`).join("")}</div>`:""}
    <div class="row" style="margin-top:10px">${it.type==="reel"?`<a class="btn" href="#reel" id="f_reel">Abrir editor de Reel</a>${isDesign?`<button id="f_design" class="primary">Editar portada</button>`:""}`:`<button id="f_design" class="primary">${isDesign?"Editar diseño":"Crear diseño editable"}</button>`}${isDesign?`<button id="f_final">Vista final</button><button id="f_dl">Descargar JPG</button>`:""}</div>
    ${it.type==="reel"?`<p class="src">Edición de video: hoy se planean guion, tomas y portada. El video final se arma en CapCut (Fase 2 evaluará la exportación MP4 dentro de la app).</p>`:""}
    <section class="panel" style="margin-top:14px"><div class="eyebrow">Por qué existe esta publicación</div>
     ${refs.length?`<b style="font-size:.82rem">Referencia original</b><ul class="ev">${refs.map(refFichaHTML).join("")}</ul>`:`<p class="src">Sin referencia registrada.</p>`}
     ${why?`<p style="font-size:.86rem"><b>Por qué se eligió:</b> ${esc(why)}</p>`:""}${ev?`<p style="font-size:.86rem;white-space:pre-wrap"><b>Datos que la respaldan:</b> ${esc(ev)}</p>`:`<p class="src">Sin métricas previas asociadas.</p>`}${miss?`<p class="src"><b>Falta confirmar:</b> ${esc(miss)}</p>`:""}</section>
    ${(it.log||[]).length?`<section class="panel" style="margin-top:14px"><div class="eyebrow">Historial</div><ul class="log">${it.log.slice(0,12).map(l=>`<li>${fmtDT(l.at)} · ${esc(l.what)}</li>`).join("")}</ul></section>`:""}</div>
   <form class="panel" id="f_form" style="display:grid;gap:10px">
    <div class="grid" style="grid-template-columns:1fr 1fr"><label>Fecha<input type="date" name="date" value="${esc(it.date||"")}"></label><label>Producto real<select name="productId"><option value="">— Sin producto —</option>${cats.map(p=>`<option value="${esc(p.id)}" ${p.id===it.productId?"selected":""}>${esc(p.title)}</option>`).join("")}</select></label></div>
    <label>Título interno<input name="title" value="${esc(it.title)}"></label>
    <label>Hook<input name="hook" value="${esc(it.hook)}"></label>
    <label>${it.type==="reel"?"Guion":"Guion o estructura"}<textarea name="script" rows="5">${esc(it.script)}</textarea></label>
    <label>Copy de Instagram<textarea name="caption" rows="5">${esc(it.caption)}</textarea></label>
    <label>Copy de Facebook<textarea name="captionFb" rows="3">${esc(it.captionFb||"")}</textarea></label>
    <label>CTA<input name="cta" value="${esc(it.cta)}"></label>
    <div class="row"><button type="submit" class="primary">Guardar</button><button type="button" id="f_chg">Solicitar cambios</button><button type="button" id="f_ok"${pendOf(it).length?' disabled title="Falta material real: completa la pieza antes de aprobarla"':""}>Aprobar</button><button type="button" id="f_pub"${pendOf(it).length&&!it.publishedUrl?' disabled title="Falta material real"':""}>${it.publishedUrl?"Publicada ✓":"Marcar como publicada"}</button></div>
    <p class="src">Aprobar no publica ni programa nada. Metricool se usa solo cuando tú lo autorizas.</p></form></div>`;
  const cv=$("#f_cv",main);const draw=async()=>{if(isDesign)await renderDesign(cv,it.design,S.fSlide,{scale:.6});else if(it.type==="carrusel"&&nSl)await renderSlide(cv,it.slides[S.fSlide],{W:1080,H:1350,index:S.fSlide+1,total:nSl});else if(it.type==="story"&&(it.frames||[]).length)await renderStoryFrame(cv,it,0,true);else if(it.type==="reel")await renderReelCover(cv,it);else{cv.width=1080;cv.height=1350;const x=cv.getContext("2d");x.fillStyle="#EFE7D9";x.fillRect(0,0,1080,1350);x.fillStyle="#5F6B7A";x.font="600 44px Inter";x.fillText("Sin diseño todavía",300,675)}};draw();
  $$("[data-sli]",main).forEach(im=>{const i=+im.dataset.sli;const c=document.createElement("canvas");(isDesign?renderDesign(c,it.design,i,{scale:.15}):renderSlide(c,it.slides[i],{W:1080,H:1350,index:i+1,total:nSl})).then(()=>{im.src=c.toDataURL("image/jpeg",.7)});im.onclick=()=>{S.fSlide=i;route()}});
  const reorder=async(from,to)=>{if(to<0||to>=nSl||from===to)return;const arr=isDesign?it.design.slides:it.slides;const[m]=arr.splice(from,1);arr.splice(to,0,m);logIt(it,`Diapositiva ${from+1} movida a la posición ${to+1}`);if(it.pubStatus==="aprobada"){it.pubStatus="pendiente";logIt(it,"Aprobación retirada por cambio de orden")}S.fSlide=to;await touch(it,true);route()};
  $$("[data-mv]",main).forEach(b=>b.onclick=()=>{const[i,d]=b.dataset.mv.split(":").map(Number);reorder(i,i+d)});
  $$("[data-sl]",main).forEach(el=>{el.ondragstart=e=>e.dataTransfer.setData("text/plain",el.dataset.sl);el.ondragover=e=>e.preventDefault();el.ondrop=e=>{e.preventDefault();reorder(+e.dataTransfer.getData("text/plain"),+el.dataset.sl)}});
  const f=$("#f_form",main);const collect=()=>{const old=it.date;["date","productId","title","hook","script","caption","captionFb","cta"].forEach(k=>it[k]=f.elements[k].value);if(old!==it.date)logIt(it,`Fecha cambiada de ${old||"sin fecha"} a ${it.date||"sin fecha"}`)};
  f.onsubmit=async e=>{e.preventDefault();collect();logIt(it,"Guardada");await touch(it,true);toast("Guardado");route()};
  $$("[data-goinsp]",main).forEach(b=>b.onclick=()=>{S.inspId=b.dataset.goinsp;location.hash="#insp"});
  $$("[data-pdone]",main).forEach(b=>b.onclick=async()=>{const p=pendOf(it);const done=p[+b.dataset.pdone];it.pending=p.filter((_,i)=>i!==+b.dataset.pdone);logIt(it,"Material agregado: "+done);await touch(it,true);toast("Marcado como agregado");route()});
  $("#f_ok",main).onclick=async()=>{if(pendOf(it).length){toast("Falta material real: no se puede aprobar todavía");return}collect();it.pubStatus="aprobada";it.status="terminado";it.ownerReview=false;it.approvedAt=nowISO();logIt(it,"Aprobada por la dueña");await touch(it,true);if(idea){idea.status="produccion";await saveDoc("ideabank",idea)}toast("Aprobada. No se publicó nada.");route()};
  $("#f_chg",main).onclick=()=>dlgOpen("Solicitar cambios",`<label>¿Qué hay que cambiar?<textarea name="note" rows="4" required></textarea></label>`,async g=>{collect();it.pubStatus="cambios";it.status="revision";it.changeRequest=fv(g,"note");logIt(it,"Cambios solicitados: "+it.changeRequest);await touch(it,true);route()},{saveLabel:"Enviar solicitud"});
  $("#f_pub",main).onclick=()=>dlgOpen("Marcar como publicada",`<p class="src">Solo registra que ya salió (por ejemplo, desde Metricool). La app no publica.</p><label>Enlace de la publicación<input name="url" type="url" value="${esc(it.publishedUrl||"")}" required></label>`,async g=>{it.publishedUrl=fv(g,"url");logIt(it,"Registrada como publicada");await touch(it,true);route()});
  const fd=$("#f_design",main);if(fd)fd.onclick=async()=>{collect();if(!isDesign){it.design=(it.slides||[]).length?designFromSlides(it):await starterDesign(it,catById(it.productId));logIt(it,"Diseño editable creado");await touch(it,true)}S.designId=it.id;S.edSlide=S.fSlide||0;location.hash="#disenar"};
  const fr=$("#f_reel",main);if(fr)fr.onclick=()=>{S.cur.reel=it.id};
  const fi=$("#f_final",main);if(fi)fi.onclick=()=>finalPreview(it);
  const dl=$("#f_dl",main);if(dl)dl.onclick=()=>exportDesign(it)};
async function finalPreview(it){dlgOpen("Vista final · tal como se descargará",`<div class="finalgrid" id="fp_g"><p><span class="spin"></span>Generando…</p></div><p class="src">Estas imágenes salen del mismo motor que la descarga (1080 × ${it.design.h} px).</p>`,null,{wide:true});
  const blobs=await designBlobs(it);$("#fp_g").innerHTML=blobs.map((b,i)=>`<img src="${URL.createObjectURL(b)}" alt="Diapositiva ${i+1}">`).join("")}
async function exportDesign(it){toast("Preparando imágenes…");const blobs=await designBlobs(it);const base=slug(it.title);
  if(blobs.length===1)await saveFile(`${base}_${it.design.w}x${it.design.h}.jpg`,blobs[0]);else await saveFile(`${base}.zip`,await makeZip(blobs.map((b,i)=>({name:`${pad2(i+1)}_${it.design.w}x${it.design.h}.jpg`,data:b}))));
  logIt(it,"Diseño exportado en JPG");it.exportedAt=nowISO();touch(it,true)}
