/* ================= Editor de Reel: vista previa real, exportación de video, versiones y correcciones ================= */
const RV_W=1080,RV_H=1920;
const rvCfg=it=>{it.video=it.video||{fps:30,captions:{size:64,color:"#FFFFFF",bg:"#122D50",pos:"abajo"},hookOnScreen:true,cover:{shot:0,t:0,text:""},versions:[]};it.video.versions=it.video.versions||[];return it.video};
const rvShots=it=>(it.shots||[]).filter(s=>mediaById(s.mediaId));
const rvDur=it=>rvShots(it).reduce((a,s)=>a+Math.max(.3,+s.dur||2.5),0);
const rvIsVideo=m=>(m.mime||"").startsWith("video");
const RV_EL=new Map();
async function rvEl(m){if(RV_EL.has(m.id))return RV_EL.get(m.id);const url=await Store.url(m.ref);let el;
  if(rvIsVideo(m)){el=document.createElement("video");el.src=url;el.muted=false;el.playsInline=true;el.preload="auto";el.crossOrigin="anonymous";await new Promise(r=>{el.onloadeddata=r;el.onerror=r;setTimeout(r,8000)})}
  else{el=await loadMediaImage(m)}RV_EL.set(m.id,el);return el}
function rvCaption(ctx,text,cfg){if(!text)return;const c=cfg.captions;ctx.save();ctx.font=`800 ${c.size}px Inter, sans-serif`;ctx.textAlign="center";ctx.textBaseline="middle";
  const lines=String(text).split("\n").flatMap(p=>wrap(ctx,p,RV_W-200));const lh=c.size*1.2;const h=lines.length*lh+40;const y0=c.pos==="arriba"?260:c.pos==="centro"?RV_H/2-h/2:RV_H-420-h;
  const wMax=Math.max(...lines.map(l=>ctx.measureText(l).width))+70;if(c.bg){ctx.fillStyle=c.bg;rr(ctx,RV_W/2-wMax/2,y0,wMax,h,28);ctx.fill()}
  ctx.fillStyle=c.color;lines.forEach((l,i)=>ctx.fillText(l,RV_W/2,y0+20+lh/2+i*lh));ctx.restore()}
function rvDrawFrame(ctx,el,s,local,it,globalT){const cfg=rvCfg(it);ctx.fillStyle="#000";ctx.fillRect(0,0,RV_W,RV_H);
  // Fotos de producto: completas sobre el beige de marca, sin márgenes blancos (igual que el render en la nube). Videos: llenan el cuadro.
  if(el){if(el.tagName==="VIDEO"){if(el.videoWidth)cover(ctx,el,0,0,RV_W,RV_H)}else{ctx.fillStyle="#F7F2E9";ctx.fillRect(0,0,RV_W,RV_H);const z=1+.04*(local/Math.max(.3,+s.dur||2.5));const bw=RV_W*.88*z,bh=RV_H*.6*z;contain(ctx,trimWhite(el),(RV_W-bw)/2,(RV_H-bh)/2-RV_H*.05,bw,bh)}}
  if(cfg.hookOnScreen&&it.hook&&globalT<2.5){ctx.save();ctx.font="700 78px Fraunces, serif";ctx.textAlign="center";ctx.lineJoin="round";ctx.lineWidth=10;ctx.strokeStyle="rgba(18,45,80,.85)";ctx.fillStyle="#FFFFFF";wrap(ctx,it.hook,RV_W-160).slice(0,3).forEach((l,i)=>{ctx.strokeText(l,RV_W/2,250+i*92);ctx.fillText(l,RV_W/2,250+i*92)});ctx.restore()}
  rvCaption(ctx,s.text,cfg)}
/* Reproduce la línea de tiempo en un canvas. onFrame opcional; devuelve una función para detener. */
function rvPlay(canvas,it,{onEnd,audioDest,from=0,onFrame}={}){const ctx=canvas.getContext("2d");const shots=rvShots(it);let stopped=false;let raf;
  (async()=>{let g=0;for(let i=0;i<shots.length&&!stopped;i++){const s=shots[i];const d=Math.max(.3,+s.dur||2.5);if(g+d<=from){g+=d;continue}const m=mediaById(s.mediaId);const el=await rvEl(m);const inn=(+s.in||0)+Math.max(0,from-g);
      if(el&&el.tagName==="VIDEO"){if(audioDest&&!el._rvSrc){try{el._rvSrc=audioDest.ctx.createMediaElementSource(el);el._rvSrc.connect(audioDest.node)}catch(e){}}el.muted=!audioDest;el.currentTime=inn;await new Promise(r=>{el.onseeked=r;setTimeout(r,1500)});try{await el.play()}catch(e){}}
      const t0=performance.now()-Math.max(0,from-g)*1000;await new Promise(res=>{const tick=()=>{if(stopped)return res();const local=(performance.now()-t0)/1000;if(local>=d){return res()}rvDrawFrame(ctx,el,s,local,it,g+local);if(onFrame)onFrame();raf=requestAnimationFrame(tick)};tick()});
      if(el&&el.tagName==="VIDEO")el.pause();g+=d}
    if(!stopped&&onEnd)onEnd()})();
  return()=>{stopped=true;cancelAnimationFrame(raf);RV_EL.forEach(el=>{if(el.tagName==="VIDEO")el.pause()})}}
function rvMime(){const c=["video/mp4;codecs=avc1.42E01E,mp4a.40.2","video/mp4;codecs=avc1","video/mp4","video/webm;codecs=vp9,opus","video/webm"];return c.find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported(t))||""}
async function rvExport(it,status){const mime=rvMime();if(!mime)throw new Error("Este navegador no puede grabar video. Usa el render en la nube (FFmpeg).");
  // Canvas dentro del documento (fuera de la vista) y cuadros enviados uno por uno: con solo fotos, Chrome deja de emitir cuadros de un canvas suelto.
  const c=document.createElement("canvas");c.width=RV_W;c.height=RV_H;Object.assign(c.style,{position:"fixed",left:"-4000px",top:"0",width:"108px",height:"192px"});document.body.appendChild(c);
  const stream=c.captureStream(0);const vt=stream.getVideoTracks()[0];const push=()=>{try{vt.requestFrame()}catch(e){}};
  let audioDest=null;try{const ac=new AudioContext();await ac.resume().catch(()=>{});const node=ac.createMediaStreamDestination();const silent=ac.createConstantSource();const g=ac.createGain();g.gain.value=0;silent.connect(g).connect(node);silent.start();audioDest={ctx:ac,node};node.stream.getAudioTracks().forEach(t=>stream.addTrack(t))}catch(e){}
  const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:8e6});const chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  const total=rvDur(it);rec.start(500);const t0=performance.now();const iv=setInterval(()=>{status&&(status.textContent=`Grabando ${Math.min(100,Math.round((performance.now()-t0)/10/total))} %… (tiempo real: ${nf(total)} s)`)},400);
  await new Promise(res=>rvPlay(c,it,{audioDest,onEnd:res,onFrame:push}));push();await new Promise(r=>setTimeout(r,250));rec.stop();await new Promise(r=>rec.onstop=r);clearInterval(iv);c.remove();
  RV_EL.forEach((el,k)=>{if(el._rvSrc)RV_EL.delete(k)});if(audioDest)audioDest.ctx.close();
  const blob=new Blob(chunks,{type:mime.split(";")[0]});return{blob,ext:mime.startsWith("video/mp4")?"mp4":"webm",mime}}
function rvSnapshot(it){return JSON.parse(JSON.stringify({shots:it.shots,hook:it.hook,video:{...rvCfg(it),versions:undefined}}))}
function rvSaveVersion(it,note){const cfg=rvCfg(it);const v=(cfg.versions.length?cfg.versions[cfg.versions.length-1].v:0)+1;cfg.versions.push({v,at:nowISO(),note,state:rvSnapshot(it)});logIt(it,`Versión v${v} guardada: ${note}`);return v}
function rvProject(it){const cfg=rvCfg(it);return{format:"balloon-store-reel/1",id:it.id,title:it.title,width:RV_W,height:RV_H,fps:cfg.fps,hook:cfg.hookOnScreen?it.hook:"",captions:cfg.captions,
  shots:rvShots(it).map((s,i)=>{const m=mediaById(s.mediaId);return{n:i+1,file:`${pad2(i+1)}_${slug(m.name||m.id)}.${(m.name||"").split(".").pop()||"mp4"}`,media:m.name||m.id,kind:rvIsVideo(m)?"video":"imagen",in:+s.in||0,dur:Math.max(.3,+s.dur||2.5),text:s.text||""}}),
  cover:cfg.cover,version:(cfg.versions[cfg.versions.length-1]||{}).v||0}}
VIEWS.video=main=>{const list=S.items.filter(i=>i.type==="reel");if(!item(S.cur.reel)||item(S.cur.reel).type!=="reel")S.cur.reel=list[0]&&list[0].id;const it=item(S.cur.reel);
  if(!it){main.innerHTML=head("Editor de Reel","")+`<div class="empty">Crea un Reel en <a href="#reel">Reel</a> primero.</div>`;return}
  const cfg=rvCfg(it);const shots=rvShots(it);const tot=rvDur(it);
  main.innerHTML=head("Editor de Reel",`Vista previa real con tus clips. Lo que ves es lo que se graba. ${nf(tot)} s · ${shots.length} tomas`,`<select id="v_sel" aria-label="Reel">${itemOptions("reel",it.id)}</select><a class="btn" href="#reel">Elegir material</a>`)+
  (shots.length?"":`<div class="err">Este Reel no tiene tomas con material real. Agrégalas en <a href="#reel">Reel</a> (clips o fotos de tu Biblioteca).</div>`)+
  `<div class="ed"><div><div class="stage-wrap"><canvas id="v_cv" width="${RV_W}" height="${RV_H}" style="width:min(320px,80vw);height:auto;border-radius:14px;background:#000"></canvas></div>
    <div class="row" style="justify-content:center;margin-top:10px"><button id="v_play" class="primary" ${shots.length?"":"disabled"}>▶ Reproducir</button><button id="v_stop">■ Detener</button><button id="v_exp" ${shots.length?"":"disabled"}>Exportar video</button><button id="v_json">Proyecto para render en la nube</button></div>
    <p class="src" id="v_st" style="text-align:center">${rvMime()?`Exportación en este navegador: ${rvMime().startsWith("video/mp4")?"MP4":"WebM (tu navegador no graba MP4)"}. Se graba en tiempo real.`:"Este navegador no puede grabar video: usa el render en la nube."}</p></div>
   <aside class="props panel"><label>Hook (primeros 2.5 s en pantalla)<input id="v_hook" value="${esc(it.hook||"")}"></label><div class="eyebrow">Tomas (recorte y subtítulo)</div>
    ${shots.map((s,i)=>{const m=mediaById(s.mediaId);return`<div class="station" style="padding:8px"><div class="row" style="justify-content:space-between"><b style="font-size:.8rem">${i+1}. ${esc((m.name||"").slice(0,24))}</b><span class="row" style="gap:2px"><button data-vmv="${i}:-1" aria-label="Subir">↑</button><button data-vmv="${i}:1" aria-label="Bajar">↓</button></span></div>
      <div class="two"><label>Inicio (s)<input type="number" step="0.1" min="0" data-vin="${i}" value="${+s.in||0}"></label><label>Duración (s)<input type="number" step="0.1" min="0.3" data-vdur="${i}" value="${+s.dur||2.5}"></label></div><label>Subtítulo<input data-vtx="${i}" value="${esc(s.text||"")}"></label></div>`}).join("")}
    <div class="two"><label>Tamaño subtítulo<input type="number" id="v_cs" value="${cfg.captions.size}"></label><label>Posición<select id="v_cp">${optList([["abajo","Abajo"],["centro","Centro"],["arriba","Arriba"]],cfg.captions.pos)}</select></label>
     <label>Color<input type="color" id="v_cc" value="${esc(cfg.captions.color)}"></label><label>Fondo<select id="v_cb">${optList([["#122D50","Azul marino"],["#EA4566","Rosa"],["","Sin fondo"]],cfg.captions.bg)}</select></label></div>
    <label class="chk"><input type="checkbox" id="v_hk" ${cfg.hookOnScreen?"checked":""}> Mostrar el hook en pantalla los primeros 2.5 s</label>
    <hr style="border:0;border-top:1px solid var(--line);width:100%"><div class="eyebrow">Portada</div>
    <div class="two"><label>Toma<select id="v_ct">${shots.map((_,i)=>`<option value="${i}" ${+cfg.cover.shot===i?"selected":""}>${i+1}</option>`).join("")}</select></label><label>Segundo<input type="number" step="0.1" min="0" id="v_cts" value="${cfg.cover.t||0}"></label></div><label>Texto de portada<input id="v_ctx" value="${esc(cfg.cover.text||it.hook||"")}"></label><button id="v_cov">Descargar portada JPG</button>
    <hr style="border:0;border-top:1px solid var(--line);width:100%"><div class="eyebrow">Corregir con una instrucción</div><textarea id="v_ins" rows="3" placeholder="Ej.: acorta la toma 2 a 1.5 s y cambia el subtítulo 3 por «Así queda»"></textarea><button id="v_ai">Aplicar corrección (guarda versión antes)</button><p class="src" id="v_ai_st"></p>
    <hr style="border:0;border-top:1px solid var(--line);width:100%"><div class="eyebrow">Versiones</div><div class="row"><input id="v_note" placeholder="Nota de la versión" style="flex:1"><button id="v_save">Guardar versión</button></div>
    <ul class="log">${[...cfg.versions].reverse().map(v=>`<li>v${v.v} · ${fmtDT(v.at)} · ${esc(v.note)} <button data-vres="${v.v}" style="padding:2px 8px;font-size:.7rem">Restaurar</button></li>`).join("")||"<li>Sin versiones todavía.</li>"}</ul></aside></div>`;
  const cv=$("#v_cv",main);let stop=null;const still=async()=>{const s=shots[0];if(!s){const x=cv.getContext("2d");x.fillStyle="#111";x.fillRect(0,0,RV_W,RV_H);return}const el=await rvEl(mediaById(s.mediaId));if(el&&el.tagName==="VIDEO"){el.currentTime=+s.in||0;await new Promise(r=>{el.onseeked=r;setTimeout(r,1200)})}rvDrawFrame(cv.getContext("2d"),el,s,0,it,0)};still();
  const save=(msg)=>{logIt(it,msg||"Reel editado");touch(it)};
  $("#v_sel",main).onchange=e=>{stop&&stop();S.cur.reel=e.target.value;route()};
  $("#v_play",main).onclick=()=>{stop&&stop();stop=rvPlay(cv,it,{onEnd:()=>{stop=null}})};$("#v_stop",main).onclick=()=>{stop&&stop();stop=null};
  $("#v_hook",main).onchange=e=>{it.hook=e.target.value;save("Hook cambiado");still()};
  const sh=i=>rvShots(it)[+i];
  $$("[data-vin]",main).forEach(inp=>inp.onchange=()=>{sh(inp.dataset.vin).in=Math.max(0,+inp.value||0);save("Recorte cambiado");still()});
  $$("[data-vdur]",main).forEach(inp=>inp.onchange=()=>{sh(inp.dataset.vdur).dur=Math.max(.3,+inp.value||2.5);save("Duración cambiada");route()});
  $$("[data-vtx]",main).forEach(inp=>inp.onchange=()=>{sh(inp.dataset.vtx).text=inp.value;save("Subtítulo cambiado");still()});
  $$("[data-vmv]",main).forEach(b=>b.onclick=()=>{const[i,d]=b.dataset.vmv.split(":").map(Number);const arr=it.shots;const a=arr.indexOf(sh(i)),bb=arr.indexOf(sh(i+d));if(bb<0)return;[arr[a],arr[bb]]=[arr[bb],arr[a]];save("Orden de tomas cambiado");route()});
  const cset=()=>{cfg.captions.size=+$("#v_cs",main).value||64;cfg.captions.pos=$("#v_cp",main).value;cfg.captions.color=$("#v_cc",main).value;cfg.captions.bg=$("#v_cb",main).value;cfg.hookOnScreen=$("#v_hk",main).checked;save("Estilo de subtítulos");still()};
  ["v_cs","v_cp","v_cc","v_cb","v_hk"].forEach(id=>$("#"+id,main).onchange=cset);
  $("#v_cov",main).onclick=async()=>{cfg.cover={shot:+$("#v_ct",main).value,t:+$("#v_cts",main).value||0,text:$("#v_ctx",main).value};save("Portada definida");const s=shots[cfg.cover.shot];if(!s)return;
    const c=document.createElement("canvas");c.width=RV_W;c.height=RV_H;const x=c.getContext("2d");const el=await rvEl(mediaById(s.mediaId));if(el&&el.tagName==="VIDEO"){el.currentTime=(+s.in||0)+cfg.cover.t;await new Promise(r=>{el.onseeked=r;setTimeout(r,1500)})}
    x.fillStyle="#000";x.fillRect(0,0,RV_W,RV_H);if(el)cover(x,el,0,0,RV_W,RV_H);if(cfg.cover.text){x.fillStyle="rgba(18,45,80,.55)";x.fillRect(0,RV_H*.62,RV_W,RV_H*.38);x.font="700 96px Fraunces, serif";x.fillStyle="#fff";x.textAlign="center";wrap(x,cfg.cover.text,RV_W-160).slice(0,3).forEach((l,i)=>x.fillText(l,RV_W/2,RV_H*.72+i*110))}
    await saveFile(`${slug(it.title)}_portada_1080x1920.jpg`,await pngToJpeg(await canvasBlob(c)))};
  $("#v_exp",main).onclick=async e=>{stop&&stop();e.target.disabled=true;const st=$("#v_st",main);try{const r=await rvExport(it,st);const v=rvSaveVersion(it,"Exportada en "+r.ext.toUpperCase());await touch(it,true);await saveFile(`${slug(it.title)}_v${v}.${r.ext}`,r.blob);st.textContent=`Listo: ${r.ext.toUpperCase()} de ${(r.blob.size/1048576).toFixed(1)} MB (v${v}).`;S.lastExport={ext:r.ext,size:r.blob.size,mime:r.mime}}catch(err){st.textContent=err.message||String(err)}finally{e.target.disabled=false}};
  $("#v_json",main).onclick=()=>saveFile(`${slug(it.title)}_proyecto-render.json`,new Blob([JSON.stringify(rvProject(it),null,1)],{type:"application/json"}));
  $("#v_save",main).onclick=async()=>{const v=rvSaveVersion(it,$("#v_note",main).value.trim()||"Versión guardada");await touch(it,true);toast("Guardada v"+v);route()};
  $$("[data-vres]",main).forEach(b=>b.onclick=async()=>{const ver=cfg.versions.find(v=>v.v===+b.dataset.vres);rvSaveVersion(it,`Antes de restaurar v${ver.v}`);const st=JSON.parse(JSON.stringify(ver.state));it.shots=st.shots;it.hook=st.hook;Object.assign(cfg,{...st.video,versions:cfg.versions});logIt(it,`Restaurada v${ver.v}`);await touch(it,true);toast("Restaurada v"+ver.v+" (la versión actual quedó guardada)");route()});
  getSample().then(smp=>{const b=$("#v_ai",main);if(!b)return;if(!smp){b.disabled=true;$("#v_ai_st",main).textContent="Disponible al abrir la app como Artifact en claude.ai.";return}
    b.onclick=async()=>{const ins=$("#v_ins",main).value.trim();if(!ins){toast("Escribe la corrección");return}const st=$("#v_ai_st",main);st.innerHTML=`<span class="spin"></span>Aplicando…`;
      const cur=rvShots(it).map((s,i)=>{const m=mediaById(s.mediaId);return{n:i+1,mediaId:s.mediaId,archivo:m.name,tipo:rvIsVideo(m)?"video":"imagen",duracion_archivo:m.duration||null,in:+s.in||0,dur:+s.dur||2.5,text:s.text||""}});
      try{const r=await smp.json(`Edita la línea de tiempo de un Reel de Balloon Store según la INSTRUCCIÓN. Solo puedes reordenar, recortar (in, dur), quitar tomas o cambiar subtítulos y el hook. No inventes archivos: usa solo los mediaId existentes. in + dur no puede pasar la duracion_archivo si existe.
Responde SOLO JSON: {"shots":[{"mediaId":"","in":0,"dur":0,"text":""}],"hook":"","resumen":"qué cambiaste"}
INSTRUCCIÓN: ${ins}
HOOK ACTUAL: ${JSON.stringify(it.hook||"")}
TOMAS: ${JSON.stringify(cur)}`,{modelTier:"default",cache:false});
        const ok=(r.shots||[]).filter(s=>mediaById(s.mediaId)).map(s=>{const m=mediaById(s.mediaId);let inn=Math.max(0,+s.in||0),d=Math.max(.3,+s.dur||2.5);if(m.duration){inn=Math.min(inn,Math.max(0,m.duration-.3));d=Math.min(d,m.duration-inn)}return{mediaId:s.mediaId,in:+inn.toFixed(2),dur:+d.toFixed(2),text:String(s.text||""),voice:"",note:""}});
        if(!ok.length)throw new Error("La corrección no dejó tomas válidas; no se aplicó.");
        rvSaveVersion(it,"Antes de la corrección: "+ins.slice(0,60));it.shots=ok;if(typeof r.hook==="string")it.hook=r.hook;rvSaveVersion(it,"Corrección: "+ins.slice(0,80)+(r.resumen?" · "+String(r.resumen).slice(0,80):""));await touch(it,true);toast("Corrección aplicada; la versión anterior quedó guardada");route()}
      catch(e){st.textContent=e.message||((AI_ERR&&AI_ERR[e&&e.code])||"Claude no respondió")}}})};
