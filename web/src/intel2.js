/* ---------- Vistas de inteligencia ---------- */
function snapLine(sn){return sn?`<p class="src">Fuente: ${esc(sn.source)} · cuenta @${esc(sn.account||"")} · consultado el ${fmtDT(sn.fetchedAt)} · periodo ${fmtDT(sn.from)} – ${fmtDT(sn.to)}</p>`:`<p class="src">Todavía no hay datos de Metricool guardados.</p>`}
function mcButton(main,id,onDone){getMcp().then(m=>{const b=$("#"+id,main);if(!b)return;if(!m){b.disabled=true;b.title="Disponible al abrir la app como Artifact en claude.ai";return}
  b.onclick=async()=>{const st=$("#"+id+"_st",main);b.disabled=true;try{await onDone(st)}catch(e){st.textContent=mcErr(e)}finally{b.disabled=false}}})}
const thumbImg=(u,alt,fb)=>{const t=esc(String(fb||"Sin miniatura").slice(0,80));return u?`<img src="${esc(u)}" alt="${esc(alt||"")}" loading="lazy" referrerpolicy="no-referrer" data-fb="${t}" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'noimg',textContent:this.dataset.fb}))">`:`<span class="noimg">${t}</span>`};

VIEWS.intel=main=>{const sn=latestSnap();const d=diagnose(sn);
  const insp=S.inspo.filter(x=>x.status!=="descartar").length,ideas=S.ideabank.filter(x=>x.status!=="descartada").length,appr=S.ideabank.filter(x=>x.status==="aprobada").length;
  main.innerHTML=head("Centro de inteligencia","Investiga, aprende y decide antes de crear. Todo dato muestra su fuente y su fecha.",`<button id="mc_go" class="primary">Actualizar desde Metricool</button>`)+
  `<p class="src" id="mc_go_st"></p>${snapLine(sn)}
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin:14px 0">
   <a class="kpi" href="#analisis"><b style="font-size:1.6rem">${nf(d.n)}</b>contenidos analizados</a>
   <a class="kpi" href="#competencia"><b style="font-size:1.6rem">${S.competitors.length}</b>cuentas de competencia</a>
   <a class="kpi" href="#inspiracion"><b style="font-size:1.6rem">${insp}</b>inspiraciones activas</a>
   <a class="kpi" href="#banco"><b style="font-size:1.6rem">${ideas}</b>ideas (${appr} aprobadas)</a>
   <a class="kpi" href="#calendario"><b style="font-size:1.6rem">${S.items.filter(i=>i.date&&i.date.slice(0,7)===today().slice(0,7)).length}</b>piezas en el calendario del mes</a></div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">
   <section class="panel"><div class="eyebrow">Paso 1</div><h2>Analiza tus resultados</h2><p>Formatos, temas, hooks y horarios con datos de Metricool.</p><a class="btn" href="#analisis">Ver mis resultados</a> <a class="btn" href="#diagnostico">Qué hago bien / qué mejorar</a></section>
   <section class="panel"><div class="eyebrow">Paso 2</div><h2>Investiga y guarda inspiración</h2><p>Competencia por categoría y un tablero con tus referencias.</p><a class="btn" href="#competencia">Competencia</a> <a class="btn" href="#inspiracion">Inspiración</a></section>
   <section class="panel"><div class="eyebrow">Paso 3</div><h2>Decide qué producir</h2><p>Ideas con hook, evidencia y datos faltantes. Tú eliges cuáles pasan al calendario.</p><a class="btn" href="#banco">Banco de ideas</a> <a class="btn" href="#calendario">Calendario</a></section></div>
  ${d.actions.length?`<section class="panel" style="margin-top:16px"><div class="eyebrow">Prioridades sugeridas por tus datos</div><ol>${d.actions.map(a=>`<li><b>${esc(a.title)}</b><br><span class="src">${esc(a.why)} ${esc(a.metric)}</span></li>`).join("")}</ol><a href="#diagnostico">Ver evidencia completa →</a></section>`:""}
  ${S.learnings.length?`<section class="panel" style="margin-top:16px"><div class="eyebrow">Memoria: decisiones y aprendizajes</div><ul class="log" style="color:var(--fg);font-size:.84rem">${[...S.learnings].sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,8).map(l=>`<li><b>${esc(l.text)}</b> <span class="src">· ${esc(l.kind)} · ${esc(l.source||"")} · ${fmtDT(l.createdAt)}</span></li>`).join("")}</ul></section>`:""}`;
  mcButton(main,"mc_go",async st=>{const r=await mcRefresh(st);st.textContent=`Listo: ${r.reels.length} Reels y ${r.posts.length} publicaciones guardadas (${fmtDT(r.fetchedAt)}).`;setTimeout(route,900)})};

/* --- Mis resultados --- */
VIEWS.analisis=main=>{const sn=latestSnap();const cs=contentsOf(sn).filter(c=>c.reach>0);S.anDays=S.anDays||45;
  if(!cs.length){main.innerHTML=head("Mis resultados","Análisis de tu Instagram con datos de Metricool.",`<button id="mc_an" class="primary">Traer datos de Metricool</button>`)+`<p class="src" id="mc_an_st"></p><div class="empty">Sin datos todavía.</div>`;mcButton(main,"mc_an",async st=>{await mcRefresh(st);route()});return}
  const pc=periodCompare(cs,S.anDays);const delta=(a,b)=>b?((a-b)/b*100):null;
  const tbl=(rows,cols)=>`<div style="overflow-x:auto"><table class="tbl"><thead><tr>${cols.map(c=>`<th>${c[0]}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${cols.map(c=>`<td class="${c[2]||""}">${c[1](r)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const gcols=[["Grupo",g=>esc(g.key)],["Piezas",g=>g.n,"n"],["Alcance mediano",g=>nf(g.reach),"n"],["Interacción mediana",g=>pct(g.rate),"n"],["Guardados+compartidos",g=>pct(g.save),"n"],["Confianza",g=>`<span class="conf ${confOf(g.n)}">${confOf(g.n)}</span>`]];
  const reels=cs.filter(c=>c.kind==="reel");
  const topR=[...cs].sort((a,b)=>b.reach-a.reach).slice(0,10);
  main.innerHTML=head("Mis resultados","Instagram de Balloon Store. Las cifras vienen de Metricool; los cálculos se explican al final.",`<button id="mc_an">Actualizar desde Metricool</button>`)+`<p class="src" id="mc_an_st"></p>${snapLine(sn)}
  <section class="panel" style="margin-top:12px"><div class="row" style="justify-content:space-between"><h2>Periodos equivalentes</h2><label class="row">Ventana <select id="an_days">${[30,45,60,90].map(n=>`<option ${n===S.anDays?"selected":""} value="${n}">${n} días</option>`).join("")}</select></label></div>
   ${tbl([["Periodo actual",pc.start,pc.end,pc.cur],["Periodo anterior",pc.pStart,pc.pEnd,pc.prev]],[["",r=>`<b>${r[0]}</b><br><span class="src">${fmtDT(r[1])} – ${fmtDT(r[2])}</span>`],["Piezas",r=>r[3].n,"n"],["Reels",r=>r[3].reels,"n"],["Alcance sumado",r=>nf(r[3].reach),"n"],["Alcance mediano",r=>nf(r[3].medReach),"n"],["Interacción mediana",r=>pct(r[3].rate),"n"],["Guardados+compartidos",r=>nf(r[3].saves),"n"]])}
   <p class="src">Cambio de alcance sumado: ${pct(delta(pc.cur.reach,pc.prev.reach))}. Compara solo piezas publicadas dentro de cada ventana; si una ventana tiene pocas piezas, la diferencia no es concluyente.</p></section>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(340px,1fr));margin-top:16px">
   <section class="panel"><h2>Por formato</h2>${tbl(groupStats(cs,c=>c.format),gcols)}</section>
   <section class="panel"><h2>Por tema</h2>${tbl(groupStats(cs,themesOf),gcols)}<p class="src">Tema detectado por palabras del copy; una pieza puede contar en dos temas.</p></section>
   <section class="panel"><h2>Hooks de Reels</h2>${tbl(groupStats(reels,hookType).sort((a,b)=>(b.viewRate||0)-(a.viewRate||0)),[["Tipo de hook",g=>esc(g.key)],["Reels",g=>g.n,"n"],["Retención a 3 s",g=>pct(g.viewRate),"n"],["Salto",g=>pct(g.skip),"n"],["Alcance mediano",g=>nf(g.reach),"n"]])}<p class="src">Hook = primera línea del copy. Retención a 3 s = porcentaje de reproducciones de más de 3 segundos (Metricool, “reelsViewRate”).</p></section>
   <section class="panel"><h2>Días y horarios</h2>${tbl(groupStats(cs,c=>{const h=hourOf(c);const b=BUCKETS.find(([,a,z])=>h>=a&&h<z);return b?b[0]:null}),gcols)}${tbl(groupStats(cs,c=>DIAS[dowOf(c)]),gcols)}</section></div>
  <section class="panel" style="margin-top:16px"><h2>Contenidos con más alcance</h2>${tbl(topR,[["",c=>`<div style="width:56px">${thumbImg(c.img,"")}</div>`],["Contenido",c=>`<b>${esc(firstLine(c.caption).slice(0,90)||"(sin texto)")}</b><br><span class="src">${fmtOf(c)} · ${fmtDT(c.date)} · ${linkA(c.url,"ver original")}${credited(c)?" · contenido de terceros":""}</span>`],["Alcance",c=>nf(c.reach),"n"],["Interacción",c=>pct(iRate(c)),"n"],["Guardados",c=>nf(c.saves),"n"],["Compartidos",c=>nf(c.shares),"n"],["Comentarios",c=>nf(c.comments),"n"],["Retención 3 s",c=>pct(c.viewRate),"n"],["",c=>`<button data-toidea="${esc(c.id)}">Idea</button>`]])}</section>
  <section class="panel" style="margin-top:16px"><h2>Cómo se calcula cada indicador</h2><ul class="src" style="font-size:.82rem">
   <li><b>Alcance</b>: personas únicas que vieron la pieza (orgánico), dato de Metricool.</li>
   <li><b>Interacción</b> = (me gusta + comentarios + guardados + compartidos) ÷ alcance × 100.</li>
   <li><b>Guardados+compartidos</b> = (guardados + compartidos) ÷ alcance × 100: indica utilidad y recomendación.</li>
   <li><b>Retención a 3 s</b> y <b>salto</b>: porcentajes que Metricool reporta por Reel.</li>
   <li>Se usa la <b>mediana</b> (no el promedio) para que un solo Reel viral no distorsione el grupo.</li>
   <li><b>Confianza</b>: alta con 10 piezas o más, media con 4 a 9, baja con menos de 4.</li>
   <li><b>Clics y mensajes</b>: ${sn.links?"Metricool devolvió toques en enlaces del perfil.":"Metricool no devolvió toques en enlaces del perfil para este periodo; los mensajes directos no están disponibles por publicación."}</li></ul></section>`;
  $("#an_days",main).onchange=e=>{S.anDays=+e.target.value;route()};
  $$("[data-toidea]",main).forEach(b=>b.onclick=()=>{const c=cs.find(x=>x.id===b.dataset.toidea);ideaForm(null,{hook:firstLine(c.caption),refs:[{kind:"propio",label:`Mi ${fmtOf(c)} del ${fmtDT(c.date)}`,url:c.url}],evidence:evid(c).text,why:"Basada en una pieza propia con buen resultado.",format:c.kind==="reel"?"reel":"carrusel"})});
  mcButton(main,"mc_an",async st=>{await mcRefresh(st);route()})};

/* --- Diagnóstico --- */
VIEWS.diagnostico=main=>{const sn=latestSnap();const d=diagnose(sn);
  const card=(f,kind,i)=>`<article class="finding ${kind}"><div class="row" style="justify-content:space-between"><h3>${esc(f.title)}</h3><span class="conf ${f.conf}">${CONF_L[f.conf]}</span></div><p style="margin:0">${esc(f.detail)}</p>
   ${f.evidence.length?`<ul class="ev">${f.evidence.map(e=>`<li>${esc(e.text)} ${linkA(e.url,"ver")}</li>`).join("")}</ul>`:""}${f.missing?`<p class="src">Falta: ${esc(f.missing)}</p>`:""}
   <div class="row"><button data-learn="${kind}:${i}">Guardar como aprendizaje</button><button data-fidea="${kind}:${i}">Convertir en idea</button></div></article>`;
  const sec=(t,arr,kind,empty)=>`<section style="margin-top:16px"><h2 style="margin-bottom:10px">${t}</h2><div class="grid">${arr.length?arr.map((f,i)=>card(f,kind,i)).join(""):`<p class="src">${empty}</p>`}</div></section>`;
  main.innerHTML=head("Qué estoy haciendo bien / Qué debo mejorar","Hallazgos calculados con tus datos reales. Cada uno muestra su evidencia, su nivel de confianza y lo que falta saber.",`<button id="dg_ai">Redactar resumen con Claude</button>`)+snapLine(sn)+
  (d.period?`<p class="src">Contenidos con alcance: ${d.n} · del ${fmtDT(d.period.from)} al ${fmtDT(d.period.to)}.</p>`:"")+
  `<div id="dg_ai_out"></div>`+
  sec("Lo que estás haciendo bien",d.bien,"bien","Sin datos suficientes.")+sec("Oportunidades",d.mejorar,"mejorar","Sin oportunidades detectadas con los datos actuales.")+sec("Puntos débiles",d.debil,"debil","No se detectaron puntos débiles con los datos actuales.")+
  `<section class="panel" style="margin-top:18px"><div class="eyebrow">Para la siguiente semana</div><h2>Tres acciones prioritarias</h2><ol>${d.actions.map((a,i)=>`<li style="margin-bottom:8px"><b>${esc(a.title)}</b><br><span class="src">Por qué: ${esc(a.why)} ${esc(a.metric)}</span><br><button data-aidea="${i}" style="margin-top:4px">Convertir en idea</button></li>`).join("")}</ol></section>
  <section class="panel" style="margin-top:16px"><h2>Datos faltantes</h2><ul>${d.missing.map(m=>`<li>${esc(m)}</li>`).join("")}</ul></section>`;
  const pickF=k=>{const[kind,i]=k.split(":");return d[kind][+i]};
  $$("[data-learn]",main).forEach(b=>b.onclick=async()=>{const f=pickF(b.dataset.learn);await saveDoc("learnings",{id:uid(),kind:"aprendizaje",text:f.title,detail:f.detail,evidence:f.evidence,source:`Diagnóstico con datos de Metricool (${fmtDT(sn&&sn.fetchedAt)})`,createdAt:nowISO()});toast("Aprendizaje guardado en la memoria")});
  $$("[data-fidea]",main).forEach(b=>b.onclick=()=>{const f=pickF(b.dataset.fidea);ideaForm(null,{hook:"",why:f.title+". "+f.detail,evidence:f.evidence.map(e=>e.text).join("\n"),refs:f.evidence.map(e=>({kind:"propio",label:e.text.slice(0,60),url:e.url})),missing:f.missing})});
  $$("[data-aidea]",main).forEach(b=>b.onclick=()=>{const a=d.actions[+b.dataset.aidea];ideaForm(null,{hook:"",topic:a.title,why:a.why,evidence:a.metric})});
  getSample().then(smp=>{const b=$("#dg_ai",main);if(!b)return;if(!smp){b.disabled=true;b.title="Disponible como Artifact en claude.ai";return}
    b.onclick=async()=>{const out=$("#dg_ai_out",main);out.innerHTML=`<p><span class="spin"></span>Claude está redactando con tus datos…</p>`;
      const data={hallazgos_bien:d.bien.map(f=>({titulo:f.title,detalle:f.detail,confianza:f.conf})),oportunidades:d.mejorar.map(f=>({titulo:f.title,detalle:f.detail,confianza:f.conf})),debilidades:d.debil.map(f=>({titulo:f.title,detalle:f.detail,confianza:f.conf})),acciones:d.actions,faltantes:d.missing};
      try{const r=await smp(`Eres analista de redes sociales de Balloon Store (distribuidor de globos en México; público: decoradoras, tiendas de fiestas y revendedores). Redacta en español de México un resumen de 120 a 180 palabras para la dueña, con tono claro y práctico. Usa SOLO las cifras del JSON; no inventes métricas, ventas ni causas. Si la confianza es baja, dilo. Termina con las tres acciones en una lista corta.\n\nJSON:\n${JSON.stringify(data)}`,{modelTier:"default",cache:false});
        out.innerHTML=`<section class="panel" style="margin-top:12px"><div class="eyebrow">Redacción de Claude con los datos de esta página</div><p style="white-space:pre-wrap">${esc(r.text)}</p></section>`}
      catch(e){out.innerHTML=`<p class="err">${esc((AI_ERR&&AI_ERR[e&&e.code])||"Claude no respondió ("+((e&&e.code)||"error")+").")}</p>`}}})};

/* --- Competencia --- */
function compForm(c){const isNew=!c;c=c||{id:uid(),handle:"",name:"",platform:"instagram",category:S.compTab||"distribuidores",url:"",notes:"",observations:[],createdAt:nowISO()};
  dlgOpen(isNew?"Agregar cuenta":"Editar cuenta",`<div class="grid" style="grid-template-columns:1fr 1fr">
   <label>Usuario o nombre<input name="handle" required value="${esc(c.handle)}" placeholder="@cuenta"></label><label>Red<select name="platform">${optList([["instagram","Instagram"],["facebook","Facebook"]],c.platform)}</select></label>
   <label>Categoría<select name="category">${optList(COMP_CATS,c.category)}</select></label><label>Enlace al perfil<input name="url" type="url" value="${esc(c.url)}" placeholder="https://instagram.com/…"></label>
   <label>Seguidores (si los ves)<input name="fol" inputmode="numeric" value="${esc(c.manual&&c.manual.followers!=null?c.manual.followers:"")}"></label><label>Publicaciones totales<input name="posts" inputmode="numeric" value="${esc(c.manual&&c.manual.posts!=null?c.manual.posts:"")}"></label>
   <label>Fuente de esas cifras<input name="msrc" value="${esc(c.manual&&c.manual.source||"Perfil público visto por mí")}"></label><label>Fecha de consulta<input name="mdate" type="date" value="${esc(c.manual&&c.manual.date||today())}"></label></div>
   <label>Notas: estilo, temas, por qué la sigo<textarea name="notes" rows="3">${esc(c.notes)}</textarea></label>`,async f=>{
    const h=fv(f,"handle").replace(/^@/,"");c.handle=h;c.name=c.name||h;c.platform=fv(f,"platform");c.category=fv(f,"category");c.url=fv(f,"url")||(c.platform==="instagram"?"https://instagram.com/"+h:"");c.notes=fv(f,"notes");
    const fo=fv(f,"fol"),po=fv(f,"posts");if(fo||po)c.manual={followers:fo?+fo.replace(/\D/g,""):null,posts:po?+po.replace(/\D/g,""):null,source:fv(f,"msrc"),date:fv(f,"mdate")};
    await saveDoc("competitors",c);toast("Cuenta guardada");route()})}
function obsForm(c,o){const isNew=!o;o=o||{id:uid(),date:today(),url:"",format:"reel",theme:"",hook:"",style:"",metrics:"",metricsSource:"Vista pública del post",adapt:"",createdAt:nowISO()};
  dlgOpen("Observación de @"+c.handle,`<div class="grid" style="grid-template-columns:1fr 1fr">
   <label>Enlace original<input name="url" type="url" value="${esc(o.url)}" placeholder="https://www.instagram.com/reel/…"></label><label>Fecha de la observación<input name="date" type="date" value="${esc(o.date)}"></label>
   <label>Formato<select name="format">${optList([["reel","Reel"],["carrusel","Carrusel"],["foto","Foto"],["story","Story"]],o.format)}</select></label><label>Tema<input name="theme" value="${esc(o.theme)}"></label></div>
   <label>Hook observado (primeras palabras o texto en pantalla)<input name="hook" value="${esc(o.hook)}"></label>
   <label>Estilo visual<input name="style" value="${esc(o.style)}" placeholder="Fondo, luz, ritmo, tipografía…"></label>
   <div class="grid" style="grid-template-columns:1fr 1fr"><label>Métricas públicas tal como aparecen<input name="metrics" value="${esc(o.metrics)}" placeholder="Ej. 1,240 me gusta · 35 comentarios"></label><label>Fuente de las métricas<input name="msrc" value="${esc(o.metricsSource)}"></label></div>
   <label>Qué podríamos adaptar a Balloon Store (sin copiar)<textarea name="adapt" rows="3">${esc(o.adapt)}</textarea></label>`,async f=>{
    Object.assign(o,{url:fv(f,"url"),date:fv(f,"date"),format:fv(f,"format"),theme:fv(f,"theme"),hook:fv(f,"hook"),style:fv(f,"style"),metrics:fv(f,"metrics"),metricsSource:fv(f,"msrc"),adapt:fv(f,"adapt")});
    c.observations=c.observations||[];if(isNew)c.observations.unshift(o);await saveDoc("competitors",c);toast("Observación guardada");route()})}
VIEWS.competencia=main=>{S.compTab=S.compTab||"distribuidores";const list=S.competitors.filter(c=>c.category===S.compTab);
  const mc=c=>c.metricool?`<div class="src">Metricool (${fmtDT(c.metricool.fetchedAt)}, ${fmtDT(c.metricool.from)}–${fmtDT(c.metricool.to)}): ${nf(c.metricool.followers)} seguidores · ${nf(c.metricool.posts)} publicaciones y ${nf(c.metricool.reels)} Reels en el periodo · engagement ${nf(c.metricool.engagement)} por cada 1,000 seguidores</div>`:"";
  const man=c=>c.manual?`<div class="src">${c.manual.followers!=null?nf(c.manual.followers)+" seguidores":""}${c.manual.posts!=null?" · "+nf(c.manual.posts)+" publicaciones":""} · fuente: ${esc(c.manual.source)} · ${fmtDT(c.manual.date)}</div>`:"";
  const tops=c=>c.metricool&&(c.metricool.topReels.length||c.metricool.topPosts.length)?`<details><summary>Destacadas según Metricool</summary><ul class="ev">${[...c.metricool.topReels,...c.metricool.topPosts].sort((a,b)=>(b.interactions||0)-(a.interactions||0)).slice(0,6).map(p=>`<li>${esc(p.kind)} · ${fmtDT(p.date)} · ${nf(p.interactions)} interacciones · “${esc(firstLine(p.caption).slice(0,70))}” ${linkA(p.url,"ver")}</li>`).join("")}</ul></details>`:"";
  main.innerHTML=head("Competencia","Cuentas para estudiar, con observaciones fechadas y enlace original. Las métricas solo se muestran cuando tienen fuente.",`<button id="cp_mc">Importar desde Metricool</button><button id="cp_add" class="primary">Agregar cuenta</button>`)+
  `<p class="src" id="cp_mc_st"></p><div class="tabs">${COMP_CATS.map(([k,l])=>`<button data-tab="${k}" class="${k===S.compTab?"on":""}">${esc(l)} (${S.competitors.filter(c=>c.category===k).length})</button>`).join("")}</div>
  <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(340px,1fr))">${list.map(c=>`<section class="panel comp"><div class="acct"><div><h3 style="font-family:var(--serif);font-size:1.25rem">@${esc(c.handle)}</h3><div class="src">${esc(c.platform==="facebook"?"Facebook":"Instagram")} · ${linkA(c.url,"abrir perfil")}${c.status?` · ${esc(c.status)}`:""}</div></div><div class="row"><button data-cedit="${c.id}">Editar</button><button data-cobs="${c.id}" class="primary">+ Observación</button></div></div>
   ${mc(c)}${man(c)}${c.notes?`<p style="margin:0;font-size:.86rem">${esc(c.notes)}</p>`:""}${c.sourceNote?`<p class="src">Origen: ${esc(c.sourceNote)}</p>`:""}${tops(c)}
   ${(c.observations||[]).map(o=>`<div class="obs"><div class="row" style="justify-content:space-between"><b>${esc(label([["reel","Reel"],["carrusel","Carrusel"],["foto","Foto"],["story","Story"]],o.format))}${o.theme?" · "+esc(o.theme):""}</b><span class="src">${fmtDT(o.date)} ${linkA(o.url,"original")}</span></div>
     ${o.hook?`<div>Hook: “${esc(o.hook)}”</div>`:""}${o.style?`<div class="src">Estilo: ${esc(o.style)}</div>`:""}${o.metrics?`<div class="src">Métricas públicas: ${esc(o.metrics)} · ${esc(o.metricsSource||"")}</div>`:""}${o.adapt?`<div>Adaptar: ${esc(o.adapt)}</div>`:""}
     <div class="row"><button data-oedit="${c.id}:${o.id}">Editar</button><button data-oinsp="${c.id}:${o.id}">A inspiración</button><button data-oidea="${c.id}:${o.id}">Convertir en idea</button></div></div>`).join("")}
   </section>`).join("")||`<div class="empty">Sin cuentas en esta categoría. Agrega una o impórtalas desde Metricool.</div>`}</div>
  <section class="panel" style="margin-top:16px"><h2>Cómo obtener métricas verificables</h2><p class="src">El conector de Metricool lee competidores, pero solo los que das de alta en Metricool (sección Competidores, Instagram y Facebook). Agrégalos ahí y pulsa “Importar desde Metricool”: se guardan seguidores, publicaciones, Reels y las piezas con más interacción, con fecha y periodo. Sin Metricool, captura a mano lo que ves en el perfil e indica la fuente y la fecha. No se calculan ventas.</p></section>`;
  $$("[data-tab]",main).forEach(b=>b.onclick=()=>{S.compTab=b.dataset.tab;route()});
  $("#cp_add",main).onclick=()=>compForm(null);
  $$("[data-cedit]",main).forEach(b=>b.onclick=()=>compForm(S.competitors.find(c=>c.id===b.dataset.cedit)));
  $$("[data-cobs]",main).forEach(b=>b.onclick=()=>obsForm(S.competitors.find(c=>c.id===b.dataset.cobs)));
  const co=k=>{const[ci,oi]=k.split(":");const c=S.competitors.find(x=>x.id===ci);return[c,(c.observations||[]).find(o=>o.id===oi)]};
  $$("[data-oedit]",main).forEach(b=>b.onclick=()=>{const[c,o]=co(b.dataset.oedit);obsForm(c,o)});
  $$("[data-oinsp]",main).forEach(b=>b.onclick=async()=>{const[c,o]=co(b.dataset.oinsp);const r=await inspoQuickSave({type:o.format==="reel"?"reel":o.format==="carrusel"?"carrusel":"foto",url:o.url,creator:"@"+c.handle,collection:"Por investigar",tags:[o.theme].filter(Boolean),notes:[o.hook&&"Hook: "+o.hook,o.style&&"Estilo: "+o.style,o.adapt&&"Adaptar: "+o.adapt].filter(Boolean).join("\n"),status:"por_analizar",source:`Observación de competencia (${fmtDT(o.date)})`});toast(r.dup?"Ya estaba en Inspiración: no se duplicó":"Guardada en Inspiración")});
  $$("[data-oidea]",main).forEach(b=>b.onclick=()=>{const[c,o]=co(b.dataset.oidea);ideaForm(null,{hook:"",topic:o.theme,format:o.format==="reel"?"reel":"carrusel",refs:[{kind:"competencia",label:`@${c.handle} · ${fmtDT(o.date)}`,url:o.url}],why:o.adapt,evidence:o.metrics?`Métricas públicas: ${o.metrics} (${o.metricsSource}, ${fmtDT(o.date)})`:""})});
  mcButton(main,"cp_mc",async st=>{const r=await mcCompetitors(st);st.textContent=r.accounts?`${r.accounts} cuenta(s) actualizadas desde Metricool.`:"Metricool no tiene competidores configurados en tu marca. Agrégalos en Metricool › Competidores y vuelve a intentarlo.";if(r.accounts)setTimeout(route,800)})};

