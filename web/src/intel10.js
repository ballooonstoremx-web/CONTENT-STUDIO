/* ================= Guías visuales: estilos reutilizables por campaña (C2 = primer estilo base, no obligatorio) =================
   Reutiliza: Inspiración (captura y notas), editor por capas (renderDesign / #disenar), Campañas y piezas (items).
   Se guardan en «settings» con kind:"visualGuide" (sin colección nueva). Nada se publica ni reemplaza piezas existentes. */
const GPAL={navy:"#122D50",pink:"#EA4566",yellow:"#FFD400",blue:"#54C1FA",orange:"#FF8A00",green:"#7ED957",white:"#FFFFFF",beige:"#F7F2E9"};
const GPAL_L=[["navy","Azul marino"],["pink","Rosa"],["yellow","Amarillo"],["blue","Azul cielo"],["orange","Naranja"],["green","Verde"],["white","Blanco"],["beige","Beige"]];
const GDISPLAY=["Bebas Neue","Fraunces","Poppins","Inter"],GTITLE=["Fraunces","Poppins","Inter","Bebas Neue"],GBODY=["Inter","Poppins"];
const GCOVER=[["panel","Panel blanco con productos grandes"],["circles","Círculos en escalera"],["stack","Editorial: productos arriba, titular abajo"]];
const GINT=[["editorial","Editorial: fondo claro y una foto grande"],["bold","Comercial: fondo de color y foto en círculo"]];
const GASPECTS=[["portada","Portada"],["tipografia","Tipografía"],["composicion","Composición"],["colores","Colores"],["estilo","Estilo"]];
const GCOLOR_KEYS=["coverBg","coverInk","coverAccent","interiorBg","interiorInk","accent","badgeBg","closeBg","closeInk","closeAccent"];
const C2_TOKENS={coverBg:"yellow",coverInk:"navy",coverAccent:"pink",coverLayout:"panel",displayFont:"Bebas Neue",titleFont:"Fraunces",bodyFont:"Inter",italicSecond:true,
  interiorLayout:"editorial",interiorBg:"white",interiorInk:"navy",accent:"pink",badgeBg:"yellow",closeBg:"navy",closeInk:"white",closeAccent:"yellow"};
const C2_CONTENT={kicker:"PARA DECORADORAS",title:"3 IDEAS",subtitle:"PARA DECORAR UN CUMPLEAÑOS",coverNote:"Mesa, centro y edad",
  ideas:[{tag:"MESA DE REGALOS",l1:"Empieza por",l2:"la mesa.",body:"Un globo redondo 17\" Tie Dye Happy Birthday le da color a la mesa de regalos.",productId:"shopify-10386838782009",mediaId:"mwl39862wc2hgk",caption:"Globo redondo 17\" Tie Dye Happy Birthday"},
    {tag:"CENTRO DE MESA",l1:"Suma un centro",l2:"de mesa.",body:"La estrella 18\" iridiscente pastel funciona como centro de mesa.",productId:"shopify-10386863390777",mediaId:"mwl3985ke44m4q",caption:"Estrella 18\" iridiscente pastel"},
    {tag:"LA EDAD",l1:"Dile la edad",l2:"con un número.",body:"Elige los dígitos de la edad del festejado en el Número 34\" Rosa Gold.",productId:"shopify-7809150976057",mediaId:"mwl3985v3sbxpd",caption:"La foto muestra los dígitos del 0 al 9 del Número 34\" Rosa Gold."}],
  closeKicker:"TU PRÓXIMO CUMPLEAÑOS",close1:"Elige los globos",close2:"de cada idea.",ctaShort:"Encuéntralos en",url:"balloonstoreco.com",save:"Guarda este post para tu próxima decoración"};
const GUIDE_C2={id:"guide-c2",kind:"visualGuide",builtin:true,name:"C2 · 3 ideas (estilo inicial)",status:"aprobada",approvedNote:"La dueña autorizó C2 como primer estilo base (29 nov 2026). No es obligatorio para otras campañas.",
  tokens:C2_TOKENS,sample:C2_CONTENT,versions:[{v:1,at:"2026-11-29T00:00:00.000Z",tokens:C2_TOKENS,note:"C2 aprobada por la dueña"}],createdAt:"2026-11-29T00:00:00.000Z"};
const allGuides=()=>[GUIDE_C2,...S.settings.filter(s=>s.kind==="visualGuide")];
const guideById=id=>allGuides().find(g=>g.id===id);
const gCol=k=>GPAL[k]||k;const gDark=k=>["navy","pink"].includes(k);const gOn=k=>gDark(k)?GPAL.white:GPAL.navy;
/* Acento legible: si el acento coincide con el fondo, usa el color de etiqueta o un contraste */
const gAcc=(t,bgKey)=>t.accent!==bgKey?gCol(t.accent):t.badgeBg!==bgKey?gCol(t.badgeBg):gOn(bgKey);
function gTok(t={}){const o={...C2_TOKENS};for(const k of GCOLOR_KEYS)if(GPAL[t[k]])o[k]=t[k];
  if(GCOVER.some(c=>c[0]===t.coverLayout))o.coverLayout=t.coverLayout;if(GINT.some(c=>c[0]===t.interiorLayout))o.interiorLayout=t.interiorLayout;
  if(GDISPLAY.includes(t.displayFont))o.displayFont=t.displayFont;if(GTITLE.includes(t.titleFont))o.titleFont=t.titleFont;if(GBODY.includes(t.bodyFont))o.bodyFont=t.bodyFont;
  if(typeof t.italicSecond==="boolean")o.italicSecond=t.italicSecond;if(o.coverAccent===o.coverBg)o.coverAccent=o.coverBg==="pink"?"yellow":"pink";if(o.closeAccent===o.closeBg)o.closeAccent="yellow";return o}

/* --- Constructores de capas (mismo formato que el editor por capas) --- */
const gT=(text,x,y,w,o={})=>({id:uid(),type:"text",text,x,y,w,font:"Inter",size:44,weight:600,color:GPAL.navy,align:"left",lh:1.2,...o});
const gR=(x,y,w,h,color,radius=0,opacity)=>{const d={id:uid(),type:"rect",x,y,w,h,color,radius};if(opacity!=null)d.opacity=opacity;return d};
const gI=(mid,x,y,w,h)=>({id:uid(),type:"image",mediaId:mid||"",x,y,w,h,fit:"contain",radius:0,bgColor:GPAL.white});
const gPill=(text,x,y,w,bg,ink,size=34)=>gT(text,x,y,w,{size,weight:800,color:ink,bgColor:bg,radius:40,align:"center",lh:1});
const gDispSize=(t,big)=>t.displayFont==="Bebas Neue"?big:Math.round(big*.62);
function gFoot(t,n,tot,bgKey){const c=gOn(bgKey);return[gR(80,1236,920,2,c,0,.25),gT("Balloon Store",80,1256,400,{size:30,font:t.bodyFont,color:c,opacity:.75}),gT(`${n} / ${tot}`,600,1256,400,{size:30,font:t.bodyFont,color:c,align:"right",opacity:.75})]}
function gSpot(mid,cx,cy,d){const s=Math.floor(d/Math.SQRT2*.98);return[gR(cx-d/2,cy-d/2,d,d,GPAL.white,d/2),gI(mid,cx-s/2,cy-s/2,s,s)]}
function gProducts(ideas,box){/* productos dentro de un panel blanco; tamaños según cuántos hay; sin recortes ni elementos encima */
  const{x,y,w,h}=box,m=ideas.map(i=>i.mediaId),L=[gR(x,y,w,h,GPAL.white,44)];
  if(m.length===1)L.push(gI(m[0],x+40,y+40,w-80,h-80));
  else if(m.length===2){const cw=(w-100)/2;L.push(gI(m[0],x+30,y+40,cw,h-80),gI(m[1],x+70+cw,y+40,cw,h-80))}
  else if(m.length>=3){const lw=Math.round(w*.33),gh=Math.round((h-100)/2);L.push(gI(m[0],x+32,y+44,lw,gh),gI(m[1],x+32,y+56+gh,lw,gh-10),gI(m[2],x+lw+60,y+64,w-lw-92,h-120))}
  return L}
function gCover(t,c,n){const bg=t.coverBg,ink=gCol(t.coverInk),acc=gCol(t.coverAccent);const ideas=c.ideas.slice(0,3);const L=[];
  if(t.coverLayout==="stack"){L.push(...gProducts(ideas,{x:80,y:150,w:920,h:600}),gT(c.kicker,80,88,920,{size:32,weight:800,color:acc,font:t.bodyFont}),
      gT(c.title,80,790,920,{font:t.displayFont,size:gDispSize(t,170),weight:700,color:ink,lh:.95}),gT(c.subtitle,80,960,920,{font:t.titleFont,size:64,weight:400,italic:t.italicSecond,color:acc,lh:1.05}),
      gT(c.coverNote,80,1180,600,{size:36,weight:600,color:ink,font:t.bodyFont}),gPill("DESLIZA  →",744,1180,232,t.coverInk==="white"?GPAL.navy:ink,gCol(bg)))}
  else{L.push(gPill(c.kicker,104,92,Math.min(900,90+c.kicker.length*21),ink,gOn(t.coverInk)),gT(c.title,80,158,940,{font:t.displayFont,size:gDispSize(t,230),weight:700,color:ink,lh:.88}),
      gT(c.subtitle,80,362,940,{font:t.displayFont,size:gDispSize(t,92),weight:700,color:acc,lh:.95}));
    if(t.coverLayout==="circles"){const cs=[[230,930],[540,850],[850,770]];ideas.forEach((i,k)=>{L.push(...gSpot(i.mediaId,cs[k][0],cs[k][1],300),gT(String(k+1),cs[k][0]-160,cs[k][1]-215,70,{font:t.displayFont,size:64,weight:700,color:gOn(t.coverAccent),bgColor:acc,radius:35,align:"center",lh:1}))})}
    else L.push(...gProducts(ideas,{x:80,y:476,w:920,h:660}));
    L.push(gT(c.coverNote,80,1180,600,{size:40,weight:800,color:ink,font:t.bodyFont}),gPill("DESLIZA  →",744,1180,232,ink,gCol(bg)))}
  return{bg:gCol(bg),layers:L}}
function gInterior(t,c,i,k,n,tot){const acc=gCol(t.accent);
  if(t.interiorLayout==="bold"){const bgk=t.interiorBg==="white"||t.interiorBg==="beige"?t.accent:t.interiorBg;const on=gOn(bgk);
    return{bg:gCol(bgk),layers:[gT(String(k+1).padStart(2,"0"),560,60,440,{font:t.displayFont,size:gDispSize(t,440),weight:700,color:on,opacity:.22,align:"right",lh:1}),
      gPill(`IDEA ${k+1}`,104,110,170,gCol(t.badgeBg===bgk?"white":t.badgeBg),gOn(t.badgeBg===bgk?"white":t.badgeBg),30),gT(i.tag,80,190,640,{font:t.displayFont,size:gDispSize(t,150),weight:700,color:on,lh:.9}),
      ...gSpot(i.mediaId,690,790,540),gT(i.body,80,1100,400,{size:34,weight:800,color:on,font:t.bodyFont,lh:1.25}),...gFoot(t,n,tot,bgk)]}}
  const bg=t.interiorBg,ink=gCol(t.interiorInk===bg?(gDark(bg)?"white":"navy"):t.interiorInk);const L=[];const acc2=gAcc(t,bg);if(bg!=="white")L.push(gR(200,530,680,600,GPAL.white,36));
  L.push(gT(`IDEA ${k+1} · ${i.tag}`,80,88,780,{size:32,weight:800,color:acc2,font:t.bodyFont}),gT(String(k+1),924,76,76,{font:t.displayFont,size:76,weight:700,color:gOn(t.badgeBg),bgColor:gCol(t.badgeBg),radius:38,align:"center",lh:1}),
    gR(80,146,780,2,ink,0,.2),gT(i.l1,80,184,920,{font:t.titleFont,size:88,weight:700,color:ink,lh:1.02}),gT(i.l2,80,274,920,{font:t.titleFont,size:88,weight:400,italic:t.italicSecond,color:acc2,lh:1.02}),
    gT(i.body,80,410,920,{size:40,weight:500,color:ink,opacity:.85,font:t.bodyFont,lh:1.35}),gI(i.mediaId,240,560,600,540),gR(80,1124,120,4,acc2,2),gT(i.caption,80,1146,920,{size:32,weight:600,color:ink,font:t.bodyFont,lh:1.25}),...gFoot(t,n,tot,bg));
  return{bg:gCol(bg),layers:L}}
function gClose(t,c,n,tot){const ink=gCol(t.closeInk),acc=gCol(t.closeAccent),ideas=c.ideas.slice(0,3);const L=[gT(c.closeKicker,80,88,920,{size:32,weight:800,color:acc,font:t.bodyFont}),gR(80,146,920,2,ink,0,.25),
    gT(c.close1,80,184,920,{font:t.titleFont,size:92,weight:700,color:ink,lh:1}),gT(c.close2,80,278,920,{font:t.titleFont,size:92,weight:400,italic:t.italicSecond,color:acc,lh:1}),gR(0,420,1080,390,GPAL.white)];
  const xs=ideas.length===1?[410]:ideas.length===2?[260,560]:[110,410,710];ideas.forEach((i,k)=>L.push(gI(i.mediaId,xs[k],450,260,280),gT(`IDEA ${k+1}`,xs[k],742,260,{size:30,weight:800,color:gCol(t.accent),align:"center",font:t.bodyFont})));
  L.push(gPill(c.ctaShort,300,880,432+Math.max(0,c.ctaShort.length-15)*18,acc,gOn(t.closeAccent),40),gT(c.url,80,966,920,{size:76,weight:800,color:ink,align:"center",lh:1,font:t.bodyFont}),
    gT(c.save,80,1092,920,{size:32,weight:500,color:ink,align:"center",opacity:.85,font:t.bodyFont}),...gFoot(t,n,tot,t.closeBg));return{bg:gCol(t.closeBg),layers:L}}
function guideCarousel(tok,c){const t=gTok(tok),ideas=c.ideas.slice(0,3),tot=ideas.length+2;return{w:1080,h:1350,slides:[gCover(t,c,1),...ideas.map((i,k)=>gInterior(t,c,i,k,k+2,tot)),gClose(t,c,tot,tot)]}}
function gTall(t,c,mode){/* 1080×1920: textos entre y=250 y y=1500 (zona segura de Reels y Stories) */
  const bg=t.coverBg,ink=gCol(t.coverInk),acc=gCol(t.coverAccent),ideas=c.ideas.slice(0,3);
  return{bg:gCol(bg),layers:[gPill(c.kicker,104,280,Math.min(900,90+c.kicker.length*21),ink,gOn(t.coverInk)),gT(c.title,80,350,920,{font:t.displayFont,size:gDispSize(t,230),weight:700,color:ink,lh:.88,align:"center"}),
    gT(c.subtitle,80,560,920,{font:t.displayFont,size:gDispSize(t,92),weight:700,color:acc,lh:.95,align:"center"}),...gProducts(ideas,{x:80,y:700,w:920,h:680}),
    mode==="story"?gPill("Encuesta: ¿cuál usarías primero?",120,1420,840,ink,gCol(bg),38):gT(c.coverNote,80,1420,920,{size:44,weight:800,color:ink,align:"center",font:t.bodyFont})]}}
function guideReelCover(tok,c){return{w:1080,h:1920,slides:[gTall(gTok(tok),c,"reel")]}}
function guideStory(tok,c){const t=gTok(tok),i=c.ideas[0],ink=gCol(t.interiorInk===t.interiorBg?(gDark(t.interiorBg)?"white":"navy"):t.interiorInk),acc=gAcc(t,t.interiorBg),cb=t.closeBg;
  return{w:1080,h:1920,slides:[gTall(t,c,"story"),
    {bg:gCol(t.interiorBg),layers:[gT(`IDEA 1 · ${i.tag}`,80,280,920,{size:36,weight:800,color:acc,font:t.bodyFont}),gT(i.l1,80,340,920,{font:t.titleFont,size:96,weight:700,color:ink,lh:1.02}),
      gT(i.l2,80,440,920,{font:t.titleFont,size:96,weight:400,italic:t.italicSecond,color:acc,lh:1.02}),gR(140,600,800,760,GPAL.white,40),gI(i.mediaId,180,640,720,680),gT(i.body,80,1400,920,{size:40,weight:600,color:ink,font:t.bodyFont,lh:1.3})]},
    {bg:gCol(cb),layers:[gT(c.close1,80,420,920,{font:t.titleFont,size:104,weight:700,color:gCol(t.closeInk),align:"center",lh:1}),gT(c.close2,80,530,920,{font:t.titleFont,size:104,weight:400,italic:t.italicSecond,color:gCol(t.closeAccent),align:"center",lh:1}),
      gPill(c.ctaShort,300,860,480,gCol(t.closeAccent),gOn(t.closeAccent),42),gT(c.url,80,960,920,{size:80,weight:800,color:gCol(t.closeInk),align:"center",lh:1,font:t.bodyFont}),
      gPill("Sticker de enlace: "+c.url,120,1300,840,GPAL.white,GPAL.navy,34)]}]}}
function gResolve(c){/* foto de cada idea: la elegida si existe en la Biblioteca; si no, la oficial del producto ya importada; si no, vacía (pieza incompleta) */
  return{...c,ideas:c.ideas.map(i=>{let mid=i.mediaId&&mediaById(i.mediaId)?i.mediaId:"";if(!mid&&i.productId){const m=S.media.find(x=>x.catalogId===i.productId);if(m)mid=m.id}return{...i,mediaId:mid}})}}
const gMissing=c=>c.ideas.map((i,k)=>i.mediaId?null:`Idea ${k+1} (${(catById(i.productId)||{}).title||i.tag}): falta una foto real del producto.`).filter(Boolean);

/* --- Vista previa (miniaturas renderizadas con el motor real) --- */
async function gPreview(el,design,idxs,w=200){el.innerHTML="";for(const i of idxs){const c=document.createElement("canvas");await renderDesign(c,design,i,{scale:w/design.w});c.style.cssText=`width:${w}px;height:auto;border-radius:10px;box-shadow:0 1px 0 var(--line2)`;el.appendChild(c)}}

/* --- Selección de inspiraciones y análisis --- */
S.guideSel=S.guideSel||new Set();
function guideDraftDlg(){const ins=[...S.guideSel].map(id=>S.inspo.find(x=>x.id===id)).filter(Boolean);
  if(ins.length<2||ins.length>4){toast("Elige entre 2 y 4 inspiraciones");return}
  S.guideDraft={name:"",campaignId:"",likes:Object.fromEntries(ins.map(x=>[x.id,[]])),notes:{},sample:JSON.parse(JSON.stringify(C2_CONTENT)),inspoIds:ins.map(x=>x.id)};location.hash="#guias";S.guideId=null;route()}
function gProductSel(name,val){return`<select name="${name}"><option value="">— Sin producto —</option>${[...S.catalog].sort((a,b)=>a.title.localeCompare(b.title)).map(p=>`<option value="${esc(p.id)}" ${p.id===val?"selected":""}>${esc(p.title)}</option>`).join("")}</select>`}
function gMediaSel(name,val){return`<select name="${name}"><option value="">Foto oficial del producto (catálogo)</option>${S.media.filter(m=>/^image\//.test(m.mime||"")).map(m=>`<option value="${esc(m.id)}" ${m.id===val?"selected":""}>${esc(m.name)}</option>`).join("")}</select>`}
function gContentFields(c,prefix="c"){return`<div class="f2"><label>Etiqueta de portada<input name="${prefix}_kicker" value="${esc(c.kicker)}"></label><label>Titular<input name="${prefix}_title" value="${esc(c.title)}"></label></div>
  <div class="f2"><label>Subtítulo<input name="${prefix}_subtitle" value="${esc(c.subtitle)}"></label><label>Nota de portada<input name="${prefix}_note" value="${esc(c.coverNote)}"></label></div>
  ${[0,1,2].map(k=>{const i=c.ideas[k]||{tag:"",l1:"",l2:"",body:"",productId:"",mediaId:"",caption:""};return`<fieldset class="panel" style="padding:10px"><legend><b>Idea ${k+1}</b> (deja el producto vacío para omitirla)</legend>
   <div class="f2"><label>Producto real${gProductSel(`${prefix}_p${k}`,i.productId)}</label><label>Foto${gMediaSel(`${prefix}_m${k}`,i.mediaId)}</label></div>
   <div class="f2"><label>Etiqueta<input name="${prefix}_tag${k}" value="${esc(i.tag)}"></label><label>Pie de foto<input name="${prefix}_cap${k}" value="${esc(i.caption)}"></label></div>
   <div class="f2"><label>Título<input name="${prefix}_l1${k}" value="${esc(i.l1)}"></label><label>Segunda línea<input name="${prefix}_l2${k}" value="${esc(i.l2)}"></label></div>
   <label>Texto<input name="${prefix}_b${k}" value="${esc(i.body)}"></label></fieldset>`}).join("")}
  <div class="f2"><label>Cierre: etiqueta<input name="${prefix}_ck" value="${esc(c.closeKicker)}"></label><label>CTA breve<input name="${prefix}_cta" value="${esc(c.ctaShort)}"></label></div>
  <div class="f2"><label>Cierre: título<input name="${prefix}_c1" value="${esc(c.close1)}"></label><label>Cierre: segunda línea<input name="${prefix}_c2" value="${esc(c.close2)}"></label></div>`}
function gReadContent(f,prefix="c",base=C2_CONTENT){const g=n=>(f.elements[`${prefix}_${n}`]||{}).value;const c={...base,kicker:g("kicker")||"",title:g("title")||"",subtitle:g("subtitle")||"",coverNote:g("note")||"",closeKicker:g("ck")||"",ctaShort:g("cta")||"Encuéntralos en",close1:g("c1")||"",close2:g("c2")||"",ideas:[]};
  for(let k=0;k<3;k++){const p=g("p"+k);if(!p)continue;c.ideas.push({productId:p,mediaId:g("m"+k)||"",tag:g("tag"+k)||"",l1:g("l1"+k)||"",l2:g("l2"+k)||"",body:g("b"+k)||"",caption:g("cap"+k)||(catById(p)||{}).title||""})}return c}
function gFallbackProposals(likes){const want=Object.values(likes).flat();return[
  {nombre:"Propuesta 1 · Editorial",idea:"Portada clara con los productos arriba y titular serif; interiores limpios.",tokens:{coverBg:"white",coverInk:"navy",coverAccent:"pink",coverLayout:"stack",displayFont:"Fraunces",titleFont:"Fraunces",bodyFont:"Inter",italicSecond:true,interiorLayout:"editorial",interiorBg:"white",interiorInk:"navy",accent:"pink",badgeBg:"beige",closeBg:"navy",closeInk:"white",closeAccent:"yellow"}},
  {nombre:"Propuesta 2 · Comercial",idea:"Color sólido, letra condensada y productos en círculos"+(want.includes("colores")?", con más contraste de color":""),tokens:{coverBg:"pink",coverInk:"white",coverAccent:"yellow",coverLayout:"circles",displayFont:"Bebas Neue",titleFont:"Poppins",bodyFont:"Inter",italicSecond:false,interiorLayout:"bold",interiorBg:"blue",interiorInk:"navy",accent:"pink",badgeBg:"yellow",closeBg:"navy",closeInk:"white",closeAccent:"pink"}}]}
async function guideAnalyze(d){const smp=await getSample();const ins=d.inspoIds.map(id=>S.inspo.find(x=>x.id===id)).filter(Boolean);let analysis,proposals,source;
  if(smp){try{const lim=await smp.limits().catch(()=>null);const images=[];if(lim&&lim.images)for(const x of ins){if(x.thumbRef){const b=await Store.getBlob(x.thumbRef).catch(()=>null);if(b)images.push(await blobToJpeg(b,1200))}}
      const refs=ins.map((x,k)=>({n:k+1,id:x.id,captura:!!x.thumbRef,titulo:x.title||"",creador:x.creator||"",notas:String(x.notes||"").slice(0,600),me_gusta:d.likes[x.id]||[],comentario:d.notes[x.id]||""}));
      const r=await smp.json(`Eres director de arte de Balloon Store (distribuidor de globos en México; público: decoradoras, tiendas de fiestas y revendedores).
Analiza SOLO las ${images.length} capturas adjuntas (en el orden de REFERENCIAS que tienen captura) y los datos de abajo. No abras enlaces. Separa lo que se ve (observaciones) de lo que supones (suposiciones). No inventes métricas.
Para cada referencia describe composición, tipografía, jerarquía, colores y ritmo visual, poniendo atención en lo que a la dueña le gusta ("me_gusta").
Después crea DOS propuestas visuales ORIGINALES y distintas entre sí para Balloon Store: toma principios, no copies textos, logos ni diseños. Usa solo la paleta y tipografías permitidas. Los productos siempre son fotos reales sin deformar (eso lo resuelve la app).
Paleta permitida (claves): ${GPAL_L.map(p=>p[0]).join(", ")}. coverLayout: panel|circles|stack. interiorLayout: editorial|bold. displayFont: ${GDISPLAY.join("|")}. titleFont: ${GTITLE.join("|")}. bodyFont: ${GBODY.join("|")}.
Responde SOLO JSON: {"referencias":[{"n":1,"observaciones":[""],"suposiciones":[""]}],"rasgos":{"composicion":"","tipografia":"","jerarquia":"","colores":"","ritmo":""},"propuestas":[{"nombre":"","idea":"","tokens":{"coverBg":"","coverInk":"","coverAccent":"","coverLayout":"","displayFont":"","titleFont":"","bodyFont":"","italicSecond":true,"interiorLayout":"","interiorBg":"","interiorInk":"","accent":"","badgeBg":"","closeBg":"","closeInk":"","closeAccent":""}}]}
REFERENCIAS: ${JSON.stringify(refs)}`,{modelTier:"default",cache:false,...(images.length?{images}:{})});
      analysis={referencias:(r.referencias||[]).map(x=>({n:+x.n||0,observaciones:(x.observaciones||[]).map(String),suposiciones:(x.suposiciones||[]).map(String)})),rasgos:Object.fromEntries(["composicion","tipografia","jerarquia","colores","ritmo"].map(k=>[k,String((r.rasgos||{})[k]||"")])),images:images.length};
      proposals=(r.propuestas||[]).slice(0,2).map((p,k)=>({id:"p"+(k+1),nombre:String(p.nombre||`Propuesta ${k+1}`),idea:String(p.idea||""),tokens:gTok(p.tokens||{})}));source="Claude con "+images.length+" captura(s)"}catch(e){analysis=null}}
  if(!analysis||!proposals||proposals.length<2){proposals=gFallbackProposals(d.likes).map((p,k)=>({id:"p"+(k+1),...p,tokens:gTok(p.tokens)}));
    analysis={referencias:[],rasgos:{},images:0,note:"Claude no está disponible en esta vista: no se analizaron las capturas. Estas dos propuestas son variaciones base del estilo de marca y no describen tus referencias."};source="Sin análisis (propuestas base)"}
  const g={id:"guide-"+uid(),kind:"visualGuide",name:d.name||"Guía visual "+new Date().toLocaleDateString("es-MX"),status:"propuesta",inspoIds:d.inspoIds,likes:d.likes,notes:d.notes,campaignId:d.campaignId||"",
    analysis,proposals,source,sample:d.sample,tokens:null,chosen:null,versions:[],createdAt:nowISO()};
  await saveDoc("settings",g);return g}

/* --- Aplicar una guía aprobada: carrusel, portada de Reel y Stories como borradores nuevos (nunca reemplaza piezas) --- */
async function guideApply(g,content,{formats,date,campaignId,ideaId}){if(g.status!=="aprobada")throw new Error("Primero aprueba la guía: solo se aplican direcciones aprobadas.");
  const tok=g.tokens;const c=gResolve(content);const miss=gMissing(c);const ver=(g.versions||[]).length||1;const made=[];const prod=(c.ideas[0]||{}).productId||"";
  const base={status:"borrador",pubStatus:"pendiente",campaignId:campaignId||"",guideId:g.id,guideVersion:ver,productId:prod,ideaId:ideaId||"",pending:miss,hook:`${c.title} ${c.subtitle}`.trim(),cta:c.ctaShort+" "+c.url};
  const log=[{at:nowISO(),what:`Creado con la guía «${g.name}» (v${ver})`}];
  if(formats.carrusel)made.push(newItem({...base,type:"carrusel",title:`${c.title} · carrusel`,date,design:guideCarousel(tok,c),log:[...log]}));
  if(formats.reel)made.push(newItem({...base,type:"reel",title:`${c.title} · Reel`,date:date?addD(date,1):"",design:guideReelCover(tok,c),
    shots:c.ideas.filter(i=>i.mediaId).map(i=>({mediaId:i.mediaId,in:0,dur:2.5,text:i.l1?`${i.l1} ${i.l2}`.trim():""})),log:[...log,{at:nowISO(),what:"Portada de Reel diseñada con la guía; tomas iniciales = fotos reales de cada idea"}]}));
  if(formats.story)made.push(newItem({...base,type:"story",title:`${c.title} · Stories`,date:date?addD(date,2):"",design:guideStory(tok,c),log:[...log]}));
  for(const it of made)await addItem(it);return made}
function guideApplyDlg(g,pre={}){const camps=S.campaigns;const idea=pre.ideaId?S.ideabank.find(x=>x.id===pre.ideaId):null;const c=JSON.parse(JSON.stringify(g.sample||C2_CONTENT));
  if(idea){c.title=(idea.hook||c.title).slice(0,60);if(idea.productId){c.ideas[0]={...c.ideas[0],productId:idea.productId,mediaId:(idea.mediaIds||[])[0]||""}}}
  dlgOpen(`Aplicar «${g.name}»`,`<p class="src">Se crean piezas NUEVAS en borrador. No se reemplaza ni se aprueba nada. Si falta una foto real, la pieza queda «Incompleta».</p>
   <div class="f2"><label>Campaña<select name="camp"><option value="">— Sin campaña —</option>${camps.map(x=>`<option value="${esc(x.id)}" ${x.id===(pre.campaignId||g.campaignId||((S.campaigns.find(y=>y.visualGuideId===g.id)||{}).id))?"selected":""}>${esc(x.name)}</option>`).join("")}</select></label><label>Fecha del carrusel<input type="date" name="date" value="${esc(addD(today(),3))}"></label></div>
   <div class="row" style="gap:14px">${[["carrusel","Carrusel"],["reel","Portada de Reel"],["story","Stories"]].map(([k,l])=>`<label class="row" style="font-weight:600"><input type="checkbox" name="f_${k}" checked style="width:auto"> ${l}</label>`).join("")}</div>
   ${gContentFields(c)}`,async f=>{const content=gReadContent(f,"c",c);if(!content.ideas.length){toast("Elige al menos un producto real");return false}
    const formats={carrusel:f.elements.f_carrusel.checked,reel:f.elements.f_reel.checked,story:f.elements.f_story.checked};
    for(const i of content.ideas){if(!i.mediaId){const p=catById(i.productId);if(p){try{const m=await ensureCatalogMedia(p);if(m)i.mediaId=m.id}catch(e){}}}}
    const made=await guideApply(g,content,{formats,date:fv(f,"date"),campaignId:fv(f,"camp"),ideaId:pre.ideaId});toast(`${made.length} pieza(s) creadas en borrador`);S.fichaId=made[0]&&made[0].id;location.hash=made[0]?"#ficha":"#calendario"},{saveLabel:"Crear piezas",wide:true})}

/* --- Vista Guías visuales --- */
VIEWS.guias=main=>{const d=S.guideDraft;const g=S.guideId?guideById(S.guideId):null;
  if(d&&!g){const ins=d.inspoIds.map(id=>S.inspo.find(x=>x.id===id)).filter(Boolean);
    main.innerHTML=head("Crear guía visual",`${ins.length} inspiraciones elegidas. Marca qué te gusta de cada una; Claude analiza solo sus capturas y notas.`,`<button id="gd_cancel">Cancelar</button>`)+
    `<form id="gd_form" class="grid" style="gap:14px"><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr))">${ins.map(x=>`<section class="panel"><div class="ph" data-th="${x.id}" style="border-radius:10px;overflow:hidden;background:var(--surface2);min-height:120px;display:flex;align-items:center;justify-content:center"><span class="noimg">${x.thumbRef?"":"Sin captura"}</span></div>
      <b style="display:block;margin-top:8px">${esc(x.title||x.creator||"Inspiración")}</b><div class="src">${esc(x.creator||"")}${x.thumbRef?"":" · sin captura: solo se usarán sus notas"}</div>
      <div class="row" style="gap:6px;margin-top:8px">${GASPECTS.map(([k,l])=>`<label class="chip" style="cursor:pointer"><input type="checkbox" data-like="${x.id}:${k}" ${(d.likes[x.id]||[]).includes(k)?"checked":""} style="width:auto"> ${l}</label>`).join("")}</div>
      <label style="margin-top:8px">Qué te gusta (opcional)<input data-note="${x.id}" value="${esc(d.notes[x.id]||"")}"></label></section>`).join("")}</div>
     <section class="panel"><div class="f2"><label>Nombre de la guía<input name="gname" value="${esc(d.name)}" placeholder="ej. Navidad elegante"></label><label>Campaña (opcional)<select name="gcamp"><option value="">— Ninguna —</option>${S.campaigns.map(x=>`<option value="${esc(x.id)}" ${x.id===d.campaignId?"selected":""}>${esc(x.name)}</option>`).join("")}</select></label></div>
      <details style="margin-top:10px"><summary style="font-weight:700;cursor:pointer">Contenido de la muestra (productos reales y textos)</summary><div class="grid" style="margin-top:10px">${gContentFields(d.sample,"s")}</div></details>
      <div class="row" style="margin-top:12px"><button class="primary" type="submit" id="gd_go">Analizar y crear 2 propuestas</button><span class="src" id="gd_st"></span></div></section></form>`;
    $$("[data-th]",main).forEach(el=>{const x=S.inspo.find(i=>i.id===el.dataset.th);inspoThumb(x).then(u=>{if(u)el.innerHTML=thumbImg(u,x.title||"")})});
    $("#gd_cancel",main).onclick=()=>{S.guideDraft=null;route()};
    $("#gd_form",main).onsubmit=async e=>{e.preventDefault();const f=e.target;d.name=fv(f,"gname");d.campaignId=fv(f,"gcamp");
      d.likes=Object.fromEntries(d.inspoIds.map(id=>[id,$$(`[data-like^="${id}:"]`,main).filter(x=>x.checked).map(x=>x.dataset.like.split(":")[1])]));d.notes=Object.fromEntries($$("[data-note]",main).map(x=>[x.dataset.note,x.value.trim()]));
      d.sample=gReadContent(f,"s",d.sample);if(!d.sample.ideas.length){$("#gd_st",main).textContent="Elige al menos un producto real para la muestra.";return}
      for(const i of d.sample.ideas){if(!i.mediaId){const p=catById(i.productId);if(p){try{const m=await ensureCatalogMedia(p);if(m)i.mediaId=m.id}catch(e){}}}}
      $("#gd_go",main).disabled=true;$("#gd_st",main).innerHTML=`<span class="spin"></span>Analizando…`;const ng=await guideAnalyze(d);S.guideDraft=null;S.guideSel=new Set();S.guideId=ng.id;route()};return}
  if(g){const isApproved=g.status==="aprobada";const camps=S.campaigns.filter(x=>x.visualGuideId===g.id);
    main.innerHTML=head(esc(g.name),`${g.builtin?"Estilo inicial":"Guía visual"} · <b>${isApproved?"Aprobada":g.status==="archivada"?"Archivada":"Propuesta: elige y aprueba una dirección"}</b>${g.testApproval&&!g.approvedAt?" · aprobación técnica de prueba (no es tuya)":""}`,`<button id="gv_back">← Guías</button>`)+
    (g.approvedNote?`<p class="src">${esc(g.approvedNote)}</p>`:"")+
    (g.analysis?`<section class="panel"><h2>Análisis de las referencias</h2>${g.analysis.note?`<div class="warn">${esc(g.analysis.note)}</div>`:`<p class="src">${esc(g.source||"")}</p>`}
      ${(g.analysis.referencias||[]).map(r=>{const x=S.inspo.find(i=>i.id===(g.inspoIds||[])[r.n-1]);return`<details><summary><b>Referencia ${r.n}</b> ${esc(x?(x.title||x.creator||""):"")}</summary><b>Se ve:</b><ul>${r.observaciones.map(o=>`<li>${esc(o)}</li>`).join("")}</ul><b>Se supone:</b><ul>${r.suposiciones.map(o=>`<li>${esc(o)}</li>`).join("")}</ul></details>`}).join("")}
      ${Object.entries(g.analysis.rasgos||{}).filter(([,v])=>v).map(([k,v])=>`<p style="margin:4px 0"><b>${esc({composicion:"Composición",tipografia:"Tipografía",jerarquia:"Jerarquía",colores:"Colores",ritmo:"Ritmo visual"}[k]||k)}:</b> ${esc(v)}</p>`).join("")}</section>`:"")+
    (g.proposals&&g.proposals.length?`<section class="panel" style="margin-top:14px"><h2>Propuestas</h2><p class="src">Muestra con tus productos reales: portada, una diapositiva interior y cierre. ${isApproved?"":"Elige una para aprobarla; nada se aplica hasta entonces."}</p>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr))">${g.proposals.map(p=>`<div class="panel" style="${g.chosen===p.id?"outline:3px solid var(--green)":""}"><b>${esc(p.nombre)}</b>${g.chosen===p.id?' <span class="chip">Elegida</span>':""}<p class="src">${esc(p.idea)}</p><div class="row" data-prev="${p.id}" style="gap:8px;flex-wrap:nowrap;overflow:auto"></div>
        ${isApproved?"":`<button class="primary" data-gapprove="${p.id}" style="margin-top:8px">Aprobar esta dirección</button>`}</div>`).join("")}</div></section>`:"")+
    (isApproved?`<section class="panel" style="margin-top:14px"><h2>Estilo aprobado ${g.versions&&g.versions.length?`· v${g.versions.length}`:""}</h2><div class="row" id="gv_prev" style="gap:8px;flex-wrap:nowrap;overflow:auto"></div>
      <div class="row" style="margin-top:10px"><button class="primary" id="gv_apply">Aplicar a nuevas piezas</button>${g.builtin?`<button id="gv_dup">Duplicar para ajustarla</button>`:`<button id="gv_edit">Ajustar estilo (nueva versión)</button>`}
       <label class="row" style="gap:6px">Usar en campaña <select id="gv_camp"><option value="">— Elegir —</option>${S.campaigns.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}${x.visualGuideId===g.id?" ✓":""}</option>`).join("")}</select></label></div>
      ${camps.length?`<p class="src">Campañas con esta guía: ${camps.map(x=>esc(x.name)).join(", ")}</p>`:""}
      ${(g.versions||[]).length>1?`<details style="margin-top:8px"><summary>Versiones (${g.versions.length})</summary><ul class="log">${g.versions.slice().reverse().map(v=>`<li>v${v.v} · ${fmtDT(v.at)} · ${esc(v.note||"")} ${v.v!==g.versions.length?`<button data-gres="${v.v}">Restaurar como nueva versión</button>`:""}</li>`).join("")}</ul></details>`:""}</section>
      <section class="panel" style="margin-top:14px"><h2>Comparar con piezas anteriores</h2><p class="src">Izquierda: muestra de esta guía. Derecha: portada de tus últimas piezas con diseño.</p><div class="row" style="gap:16px;align-items:flex-start;flex-wrap:wrap"><div id="gv_cmp_a" class="row" style="gap:8px"></div><div id="gv_cmp_b" class="row" style="gap:8px"></div></div></section>`:"");
    $("#gv_back",main).onclick=()=>{S.guideId=null;route()};
    const sample=gResolve(g.sample||C2_CONTENT);
    for(const p of g.proposals||[]){const el=$(`[data-prev="${p.id}"]`,main);const ds=guideCarousel(p.tokens,sample);gPreview(el,ds,[0,1,ds.slides.length-1],150)}
    $$("[data-gapprove]",main).forEach(b=>b.onclick=async()=>{const p=g.proposals.find(x=>x.id===b.dataset.gapprove);g.chosen=p.id;g.tokens=p.tokens;g.status="aprobada";
      if(TEST_MODE)g.testApproval={by:"Claude (modo de prueba)",type:"Aprobación técnica de prueba",at:nowISO(),note:"No es una aprobación de la dueña."};else g.approvedAt=nowISO();
      (g.versions=g.versions||[]).push({v:g.versions.length+1,at:nowISO(),tokens:p.tokens,note:(TEST_MODE?"Aprobación técnica de prueba: ":"Aprobada: ")+p.nombre});
      if(g.campaignId){const cp=S.campaigns.find(x=>x.id===g.campaignId);if(cp){cp.visualGuideId=g.id;await saveDoc("campaigns",cp)}}
      await saveDoc("settings",g);toast(TEST_MODE?"Aprobación técnica de prueba":"Dirección aprobada");route()});
    if(isApproved){const ds=guideCarousel(g.tokens,sample);gPreview($("#gv_prev",main),ds,ds.slides.map((_,i)=>i),150);gPreview($("#gv_cmp_a",main),ds,[0,1,ds.slides.length-1],120);
      const prev=S.items.filter(i=>i.design&&i.design.slides.length&&i.guideId!==g.id).sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0,3);
      const cb=$("#gv_cmp_b",main);if(!prev.length)cb.innerHTML=`<p class="src">Todavía no hay piezas anteriores con diseño.</p>`;prev.forEach(it=>thumbOf(it).then(u=>{const im=document.createElement("img");im.src=u;im.alt=it.title;im.title=it.title;im.style.cssText="width:120px;border-radius:10px";cb.appendChild(im)}));
      $("#gv_apply",main).onclick=()=>guideApplyDlg(g);
      $("#gv_camp",main).onchange=async e=>{const cp=S.campaigns.find(x=>x.id===e.target.value);if(!cp)return;cp.visualGuideId=g.id;await saveDoc("campaigns",cp);toast(`«${cp.name}» usará esta guía`);route()};
      const dup=$("#gv_dup",main);if(dup)dup.onclick=async()=>{const ng={...JSON.parse(JSON.stringify(g)),id:"guide-"+uid(),builtin:false,name:g.name.replace(" (estilo inicial)","")+" · copia",status:"propuesta",chosen:null,approvedNote:"",approvedAt:undefined,testApproval:undefined,
        proposals:[{id:"p1",nombre:"Copia de "+g.name,idea:"Punto de partida para ajustar colores y tipografías.",tokens:g.tokens}],versions:[],createdAt:nowISO()};delete ng.approvedAt;delete ng.testApproval;await saveDoc("settings",ng);S.guideId=ng.id;route()};
      const ed=$("#gv_edit",main);if(ed)ed.onclick=()=>guideEditDlg(g);
      $$("[data-gres]",main).forEach(b=>b.onclick=async()=>{const v=g.versions.find(x=>x.v===+b.dataset.gres);g.tokens=v.tokens;g.versions.push({v:g.versions.length+1,at:nowISO(),tokens:v.tokens,note:`Restaurada desde v${v.v}`});await saveDoc("settings",g);route()})}
    return}
  const list=allGuides();
  main.innerHTML=head("Guías visuales","Estilos reutilizables por campaña. C2 es el estilo inicial, no uno obligatorio. Para crear una guía, elige de 2 a 4 inspiraciones en la Biblioteca de inspiración.",`<a class="btn primary" href="#inspiracion">Elegir inspiraciones</a>`)+
  `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))">${list.map(x=>`<article class="panel"><div class="row" data-gl="${x.id}" style="gap:6px;flex-wrap:nowrap"></div><b style="display:block;margin-top:8px">${esc(x.name)}</b>
    <div class="src">${x.status==="aprobada"?(x.testApproval&&!x.approvedAt?"Aprobación técnica de prueba":"Aprobada"):x.status==="archivada"?"Archivada":"Propuesta pendiente"}${S.campaigns.filter(c=>c.visualGuideId===x.id).length?" · "+S.campaigns.filter(c=>c.visualGuideId===x.id).map(c=>esc(c.name)).join(", "):""}</div>
    <button data-gopen="${x.id}" style="margin-top:8px">Abrir</button></article>`).join("")}</div>`;
  for(const x of list){const tk=x.tokens||(x.proposals&&x.proposals[0]&&x.proposals[0].tokens);if(tk){const ds=guideCarousel(tk,gResolve(x.sample||C2_CONTENT));gPreview($(`[data-gl="${x.id}"]`,main),ds,[0,1],110)}}
  $$("[data-gopen]",main).forEach(b=>b.onclick=()=>{S.guideId=b.dataset.gopen;route()})};
function guideEditDlg(g){const t=g.tokens;const sel=(k,arr)=>`<label>${esc(k)}<select name="${k}">${arr.map(o=>{const[v,l]=Array.isArray(o)?o:[o,o];return`<option value="${esc(v)}" ${t[k]===v?"selected":""}>${esc(l)}</option>`}).join("")}</select></label>`;
  dlgOpen("Ajustar estilo",`<p class="src">Se guarda como nueva versión; las anteriores se conservan y las piezas ya creadas no cambian.</p><div class="f2">${sel("coverLayout",GCOVER)}${sel("interiorLayout",GINT)}</div>
   <div class="f2">${sel("displayFont",GDISPLAY)}${sel("titleFont",GTITLE)}</div><div class="f2">${sel("bodyFont",GBODY)}<label class="row" style="font-weight:600"><input type="checkbox" name="italicSecond" ${t.italicSecond?"checked":""} style="width:auto"> Segunda línea en cursiva</label></div>
   <div class="f2">${GCOLOR_KEYS.map(k=>sel(k,GPAL_L)).join("")}</div><label>Nota de la versión<input name="note" placeholder="ej. portada rosa"></label>`,async f=>{const nt={};for(const k of [...GCOLOR_KEYS,"coverLayout","interiorLayout","displayFont","titleFont","bodyFont"])nt[k]=fv(f,k);nt.italicSecond=f.elements.italicSecond.checked;
    g.tokens=gTok(nt);(g.versions=g.versions||[]).push({v:g.versions.length+1,at:nowISO(),tokens:g.tokens,note:fv(f,"note")||"Ajuste de estilo"});await saveDoc("settings",g);toast("Nueva versión guardada");route()},{saveLabel:"Guardar versión",wide:true})}
