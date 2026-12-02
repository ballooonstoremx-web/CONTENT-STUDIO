/* ---------- Editor visual de diseño (capas editables con persistencia) ---------- */
VIEWS.disenar=main=>{const it=item(S.designId);if(!it||!it.design){main.innerHTML=head("Editor de diseño","")+`<div class="empty">Abre una publicación desde el <a href="#calendario">calendario</a> y pulsa “Editar diseño”.</div>`;return}
  const D=it.design;S.edSlide=Math.min(S.edSlide||0,D.slides.length-1);S.edUndo=S.edUndo&&S.edUndo.id===it.id?S.edUndo:{id:it.id,stack:[]};
  const sl=()=>D.slides[S.edSlide];const selL=()=>sl().layers.find(l=>l.id===S.edSel)||null;
  const snapshot=()=>{S.edUndo.stack.push(JSON.stringify(D));if(S.edUndo.stack.length>40)S.edUndo.stack.shift()};
  let saveT;const changed=(msg)=>{if(it.pubStatus==="aprobada"){it.pubStatus="pendiente";it.status="revision";logIt(it,"Aprobación retirada: el diseño cambió")}clearTimeout(saveT);saveT=setTimeout(()=>{logIt(it,msg||"Diseño editado");touch(it,true)},600)};
  const mediaOpts=sel=>`<option value="">— Elegir foto —</option><optgroup label="Biblioteca">${S.media.filter(m=>/^image\//.test(m.mime||"image/")).map(m=>`<option value="${m.id}" ${m.id===sel?"selected":""}>${esc(m.name||m.id)}</option>`).join("")}</optgroup><optgroup label="Catálogo (foto oficial)">${S.catalog.filter(p=>catImageRef(p)).map(p=>`<option value="cat:${p.id}">${esc(p.title)}</option>`).join("")}</optgroup>`;
  main.innerHTML=head("Editor de diseño",`${esc(it.title)} · ${D.w} × ${D.h} px · lo que ves es exactamente lo que se descarga`,`<button id="e_undo">Deshacer</button><button id="e_final">Vista final</button><button id="e_dl">Descargar JPG</button><button id="e_back" class="primary">Volver a la ficha</button>`)+
  `<div class="strip" id="e_strip" style="margin-bottom:10px">${D.slides.map((_,i)=>`<div class="sl ${i===S.edSlide?"on":""}"><img data-es="${i}" alt="Diapositiva ${i+1}"><span class="src">${i+1}</span></div>`).join("")}<div class="sl" style="width:auto;align-content:center;gap:4px"><button id="e_add">+ Diapositiva</button><button id="e_dup">Duplicar</button><button id="e_del">Eliminar</button><div class="row"><button id="e_ml" aria-label="Mover antes">←</button><button id="e_mr" aria-label="Mover después">→</button></div></div></div>
  <div class="ed"><div class="stage-wrap"><div class="stage" id="e_stage"><canvas id="e_cv"></canvas></div></div>
   <aside class="props panel" id="e_props"></aside></div>`;
  const stage=$("#e_stage",main),cv=$("#e_cv",main);
  const fitW=()=>Math.min(560,Math.max(260,(stage.parentElement.clientWidth||560)-32),D.h>D.w*1.5?420:560);
  let sw=fitW(),k=sw/D.w;stage.style.width=sw+"px";stage.style.height=Math.round(D.h*k)+"px";
  let rendering=false,again=false,bounds=[];
  let keepNext=false;
  async function paint(keep){if(keep)keepNext=true;if(rendering){again=true;return}rendering=true;const kp=keepNext;keepNext=false;const dpr=Math.min(2,window.devicePixelRatio||1);bounds=await renderDesign(cv,D,S.edSlide,{scale:k*dpr});cv.style.width=sw+"px";cv.style.height=Math.round(D.h*k)+"px";
    if(kp)$$(".lbox",stage).forEach(el=>{const i=sl().layers.findIndex(l=>l.id===el.dataset.lid);const b=bounds[i];if(b)Object.assign(el.style,{left:b.x*k+"px",top:b.y*k+"px",width:b.w*k+"px",height:b.h*k+"px"})});else boxes();
    rendering=false;if(again){again=false;paint(keepNext)}}
  function boxes(){$$(".lbox",stage).forEach(b=>b.remove());sl().layers.forEach((L,i)=>{const b=bounds[i];if(!b)return;const el=document.createElement("div");el.className="lbox"+(L.id===S.edSel?" sel":"");el.dataset.lid=L.id;
    Object.assign(el.style,{left:b.x*k+"px",top:b.y*k+"px",width:b.w*k+"px",height:b.h*k+"px"});el.innerHTML=`<span class="hd" data-rs></span>`;stage.appendChild(el);
    el.onpointerdown=e=>{e.preventDefault();S.edSel=L.id;const rs=e.target.hasAttribute("data-rs");const sx=e.clientX,sy=e.clientY,o={x:L.x,y:L.y,w:L.w,h:L.h,size:L.size};snapshot();el.setPointerCapture(e.pointerId);let moved=false;
      el.onpointermove=ev=>{const dx=(ev.clientX-sx)/k,dy=(ev.clientY-sy)/k;if(Math.abs(dx)+Math.abs(dy)>2)moved=true;
        if(rs){L.w=Math.max(60,Math.round(o.w+dx));if(L.type!=="text")L.h=Math.max(40,Math.round(o.h+dy))}else{L.x=Math.round(o.x+dx);L.y=Math.round(o.y+dy)}paint(true)};
      el.onpointerup=()=>{el.onpointermove=null;el.onpointerup=null;if(moved)changed(rs?"Elemento redimensionado":"Elemento movido");else S.edUndo.stack.pop();props();paint()}}})}
  function props(){const L=selL();const p=$("#e_props",main);const s=sl();
    p.innerHTML=`<div class="eyebrow">Diapositiva ${S.edSlide+1}</div>
     <div class="two"><label>Fondo<input type="color" id="p_bg" value="${esc(s.bg||"#F7F2E9")}"></label><label>Foto de fondo<select id="p_bgm">${mediaOpts(s.bgMedia)}</select></label></div>
     <div class="row"><button id="p_at">+ Texto</button><button id="p_ai">+ Foto</button><button id="p_ar">+ Forma</button></div>
     <div class="layers">${s.layers.map((l,i)=>`<button data-ly="${l.id}" class="${l.id===S.edSel?"on":""}">${i+1}. ${l.type==="text"?"Texto: "+esc(String(l.text).slice(0,24)):l.type==="image"?"Foto":"Forma"}</button>`).join("")}</div>
     ${L?`<hr style="border:0;border-top:1px solid var(--line);width:100%">
      ${L.type==="text"?`<label>Texto<textarea id="p_text" rows="4">${esc(L.text)}</textarea></label>
       <label>Tipografía<select id="p_font">${optList(DFONTS,L.font)}</select></label>
       <div class="two"><label>Tamaño<input type="number" id="p_size" min="12" max="300" value="${L.size}"></label><label>Grosor<select id="p_weight">${optList([["400","Normal"],["500","Medio"],["600","Seminegrita"],["700","Negrita"],["800","Extra"]],String(L.weight))}</select></label>
        <label>Color<input type="color" id="p_color" value="${esc(L.color)}"></label><label>Alineación<select id="p_align">${optList([["left","Izquierda"],["center","Centro"],["right","Derecha"]],L.align)}</select></label>
        <label>Interlineado<input type="number" step="0.05" min="0.8" max="2" id="p_lh" value="${L.lh||1.15}"></label><label>Fondo del texto<select id="p_tbg"><option value="">Sin fondo</option>${DSW.map(c=>`<option value="${c}" ${c===L.bgColor?"selected":""}>${c}</option>`).join("")}</select></label></div>
       <label class="row" style="font-weight:600"><input type="checkbox" id="p_up" ${L.upper?"checked":""} style="width:auto"> Mayúsculas</label>`:""}
      ${L.type==="image"?`<label>Foto real<select id="p_media">${mediaOpts(L.mediaId)}</select></label><div class="two"><label>Ajuste<select id="p_fit">${optList([["cover","Llenar (recorta)"],["contain","Completa (sin recorte)"]],L.fit)}</select></label><label>Esquinas<input type="number" id="p_rad" min="0" max="400" value="${L.radius||0}"></label></div>`:""}
      ${L.type==="rect"?`<div class="two"><label>Color<input type="color" id="p_color" value="${esc(L.color)}"></label><label>Esquinas<input type="number" id="p_rad" min="0" max="600" value="${L.radius||0}"></label></div>`:""}
      <div class="two"><label>X<input type="number" id="p_x" value="${L.x}"></label><label>Y<input type="number" id="p_y" value="${L.y}"></label><label>Ancho<input type="number" id="p_w" value="${L.w}"></label>${L.type!=="text"?`<label>Alto<input type="number" id="p_h" value="${L.h}"></label>`:`<label>Opacidad<input type="number" id="p_op" min="0" max="1" step="0.1" value="${L.opacity==null?1:L.opacity}"></label>`}</div>
      <div class="row"><button id="p_up1">Adelante</button><button id="p_dn1">Atrás</button><button id="p_cp">Duplicar</button><button id="p_rm">Eliminar</button></div>`:`<p class="src">Toca un elemento en la diapositiva para editarlo. Arrástralo para moverlo; usa el punto azul para cambiar su tamaño.</p>`}`;
    const on=(id,ev,fn)=>{const el=$("#"+id,p);if(el)el["on"+ev]=fn};
    on("p_bg","input",e=>{s.bg=e.target.value;paint();changed("Fondo cambiado")});
    on("p_bgm","change",async e=>{s.bgMedia=await pickMedia(e.target.value);changed("Foto de fondo");props();paint()});
    on("p_at","click",()=>{snapshot();const n=T("Nuevo texto",90,200,900,{font:"Fraunces",size:64,weight:700});s.layers.push(n);S.edSel=n.id;changed("Texto agregado");props();paint()});
    on("p_ai","click",()=>{snapshot();const n={id:uid(),type:"image",mediaId:"",x:140,y:200,w:800,h:700,fit:"contain",radius:24,bgColor:"#FFFFFF"};s.layers.push(n);S.edSel=n.id;changed("Foto agregada");props();paint()});
    on("p_ar","click",()=>{snapshot();const n={id:uid(),type:"rect",x:90,y:90,w:400,h:120,color:"#FFD400",radius:20};s.layers.splice(0,0,n);S.edSel=n.id;changed("Forma agregada");props();paint()});
    $$("[data-ly]",p).forEach(b=>b.onclick=()=>{S.edSel=b.dataset.ly;props();paint()});
    if(!L)return;
    const num=(id,key)=>on(id,"change",e=>{snapshot();L[key]=+e.target.value;changed();paint()});
    on("p_text","input",e=>{L.text=e.target.value;paint();changed("Texto editado")});on("p_text","focus",snapshot);
    on("p_font","change",e=>{snapshot();L.font=e.target.value;changed("Tipografía cambiada");paint()});
    num("p_size","size");num("p_lh","lh");num("p_x","x");num("p_y","y");num("p_w","w");num("p_h","h");num("p_rad","radius");num("p_op","opacity");
    on("p_weight","change",e=>{snapshot();L.weight=+e.target.value;changed();paint()});
    on("p_color","input",e=>{L.color=e.target.value;paint();changed("Color cambiado")});
    on("p_align","change",e=>{snapshot();L.align=e.target.value;changed();paint()});
    on("p_tbg","change",e=>{snapshot();L.bgColor=e.target.value;changed();paint()});
    on("p_up","change",e=>{snapshot();L.upper=e.target.checked;changed();paint()});
    on("p_media","change",async e=>{snapshot();L.mediaId=await pickMedia(e.target.value);changed("Foto cambiada");props();paint()});
    on("p_fit","change",e=>{snapshot();L.fit=e.target.value;changed();paint()});
    const idx=()=>s.layers.indexOf(L);
    on("p_up1","click",()=>{const i=idx();if(i<s.layers.length-1){snapshot();s.layers.splice(i,1);s.layers.splice(i+1,0,L);changed();props();paint()}});
    on("p_dn1","click",()=>{const i=idx();if(i>0){snapshot();s.layers.splice(i,1);s.layers.splice(i-1,0,L);changed();props();paint()}});
    on("p_cp","click",()=>{snapshot();const n={...JSON.parse(JSON.stringify(L)),id:uid(),x:L.x+30,y:L.y+30};s.layers.push(n);S.edSel=n.id;changed("Elemento duplicado");props();paint()});
    on("p_rm","click",()=>{snapshot();s.layers=s.layers.filter(l=>l!==L);S.edSel=null;changed("Elemento eliminado");props();paint()})}
  async function pickMedia(v){if(!v)return"";if(v.startsWith("cat:")){const p=catById(v.slice(4));const m=p?await ensureCatalogMedia(p):null;return m?m.id:""}return v}
  const strip=()=>$$("[data-es]",main).forEach(im=>{const i=+im.dataset.es;const c=document.createElement("canvas");renderDesign(c,D,i,{scale:.12}).then(()=>{im.src=c.toDataURL("image/jpeg",.7)});im.onclick=()=>{S.edSlide=i;S.edSel=null;route()}});
  const go=()=>{touch(it,true);route()};
  $("#e_add",main).onclick=()=>{snapshot();D.slides.splice(S.edSlide+1,0,{bg:"#F7F2E9",layers:[T("Nueva diapositiva",90,160,900,{font:"Fraunces",size:70,weight:700})]});S.edSlide++;logIt(it,"Diapositiva agregada");go()};
  $("#e_dup",main).onclick=()=>{snapshot();const c=JSON.parse(JSON.stringify(sl()));c.layers.forEach(l=>l.id=uid());D.slides.splice(S.edSlide+1,0,c);S.edSlide++;logIt(it,"Diapositiva duplicada");go()};
  $("#e_del",main).onclick=()=>{if(D.slides.length<2){toast("Debe quedar al menos una diapositiva");return}snapshot();D.slides.splice(S.edSlide,1);S.edSlide=Math.max(0,S.edSlide-1);logIt(it,"Diapositiva eliminada");go()};
  $("#e_ml",main).onclick=()=>{if(S.edSlide<1)return;snapshot();const[m]=D.slides.splice(S.edSlide,1);D.slides.splice(--S.edSlide,0,m);go()};
  $("#e_mr",main).onclick=()=>{if(S.edSlide>=D.slides.length-1)return;snapshot();const[m]=D.slides.splice(S.edSlide,1);D.slides.splice(++S.edSlide,0,m);go()};
  $("#e_undo",main).onclick=()=>{const st=S.edUndo.stack.pop();if(!st){toast("Nada que deshacer");return}it.design=JSON.parse(st);touch(it,true);route()};
  $("#e_final",main).onclick=()=>finalPreview(it);$("#e_dl",main).onclick=()=>exportDesign(it);
  $("#e_back",main).onclick=()=>{clearTimeout(saveT);touch(it,true);S.fichaId=it.id;S.fSlide=S.edSlide;location.hash="#ficha"};
  props();paint();strip()};
