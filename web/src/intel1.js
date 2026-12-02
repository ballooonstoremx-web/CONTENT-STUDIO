/* ================= FASE 1 · Centro de inteligencia de marketing ================= */
const MC_SERVER="Metricool Social Media Management";
const COMP_CATS=[["distribuidores","Distribuidores y tiendas de globos"],["decoradoras","Decoradoras y creadoras de contenido"],["marcas","Marcas de fiestas e inspiración visual"]];
const INSPO_CATS=["Navidad","Año Nuevo","Cumpleaños","Baby shower","Globos metálicos","Látex","Tutoriales","Montaje","Técnicas","Tendencias","Hooks","Planeación y herramientas","Otra"];
const INSPO_TYPES=[["reel","Reel"],["foto","Fotografía"],["carrusel","Carrusel"],["enlace","Enlace"],["captura","Captura"],["propia","Idea propia"]];
const INSPO_ST=[["guardada","Guardada"],["por_analizar","Por analizar"],["adaptar","Adaptar"],["en_produccion","En producción"],["utilizada","Utilizada"],["descartada","Descartada"]];
const INSPO_LEGACY={guardar:"guardada",investigar:"por_analizar",producir:"en_produccion",descartar:"descartada"};
const inspSt=x=>INSPO_LEGACY[x.status]||x.status||"guardada";
const INSPO_COLS_DEFAULT=["Reels","Tutoriales","Decoraciones","Globos metálicos","Látex","Navidad","Año Nuevo","Hooks","Diseños","Por investigar"];
const IDEA_ST=[["nueva","Nueva"],["guardada","Guardada"],["aprobada","Aprobada"],["produccion","En producción"],["descartada","Descartada"]];
const IDEA_OBJ=[["educar","Educar"],["atraer","Atraer"],["interactuar","Interactuar"],["vender","Vender"]];
const PRI=[["alta","Alta"],["media","Media"],["baja","Baja"]];
const nowISO=()=>new Date().toISOString();
const fmtDT=s=>{if(!s)return"";const d=new Date(s);return isNaN(d)?String(s):d.getDate()+" "+MES[d.getMonth()]+" "+d.getFullYear()};
const nf=n=>n==null||isNaN(n)?"—":Number(n).toLocaleString("es-MX",{maximumFractionDigits:1});
const pct=n=>n==null||isNaN(n)?"—":Number(n).toLocaleString("es-MX",{maximumFractionDigits:1})+" %";
const linkA=(u,t)=>u?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t||u)}</a>`:"";
const optList=(arr,v)=>arr.map(a=>{const[k,l]=Array.isArray(a)?a:[a,a];return`<option value="${esc(k)}" ${k===v?"selected":""}>${esc(l)}</option>`}).join("");
async function saveDoc(col,doc){doc.updatedAt=nowISO();const arr=S[col];const i=arr.findIndex(x=>x.id===doc.id);if(i<0)arr.push(doc);else arr[i]=doc;try{await Store.save(col,doc)}catch(e){toast("No se guardó: "+(e.message||e.code||e));throw e}return doc}
async function delDoc(col,id){S[col]=S[col].filter(x=>x.id!==id);await Store.remove(col,id)}
/* Diálogo reutilizable (usa el mismo <dialog> del editor) */
function dlgOpen(title,html,onSave,{saveLabel="Guardar",wide=false}={}){const dlg=$("#editor"),f=$("#editorForm");dlg.style.width=wide?"min(980px,96vw)":"";
  f.innerHTML=`<h2>${esc(title)}</h2>${html}<div class="row" style="justify-content:flex-end"><button type="button" data-x>Cancelar</button>${onSave?`<button class="primary" type="submit">${esc(saveLabel)}</button>`:""}</div>`;
  $("[data-x]",f).onclick=()=>dlg.close();
  f.onsubmit=async e=>{e.preventDefault();if(!onSave)return dlg.close();try{const r=await onSave(f);if(r!==false)dlg.close()}catch(err){toast(err.message||String(err))}};
  dlg.showModal();return f}
const fv=(f,n)=>{const el=f.elements[n];return el?String(el.value||"").trim():""};

/* ---------- Metricool (solo lectura, desde el conector del usuario) ---------- */
function mcParse(res){let p=res&&res.payload!==undefined?res.payload:res;
  if(typeof p==="string"){try{p=JSON.parse(p)}catch(e){return null}}
  if(p&&Array.isArray(p.content)){const t=p.content.find(c=>c&&c.type==="text");if(t){try{p=JSON.parse(t.text)}catch(e){return null}}}
  if(p&&p.structuredContent)p=p.structuredContent;return p}
const mcRows=res=>{const p=mcParse(res);return p&&Array.isArray(p.rows)?p.rows:[]};
async function mcCall(tool,input){const mcp=await getMcp();if(!mcp)throw{code:"no_mcp"};return await mcp.callTool(MC_SERVER,tool,input)}
const MC_ERR={no_mcp:"Esta vista no puede consultar Metricool. Ábrela como Artifact en claude.ai.",server_not_connected:"Metricool no está conectado en tu cuenta de claude.ai (Configuración › Conectores).",not_in_manifest:"Esta versión de la app no tiene permiso para Metricool.",not_granted:"No diste permiso para consultar Metricool. Puedes darlo desde el menú de permisos del Artifact.",blocked_by_policy:"Tu organización no permite esta consulta a Metricool.",no_brand:"Metricool no devolvió ninguna marca."};
const mcErr=e=>MC_ERR[e&&e.code]||("No se pudo consultar Metricool ("+((e&&(e.code||e.message))||"error")+").");
async function mcBrand(){if(S.mcBrand)return S.mcBrand;const p=mcParse(await mcCall("getBrandSettings",{}));const list=(p&&p.data)||[];
  const b=list.find(x=>x.networksData&&x.networksData.instagramData)||list[0];if(!b)throw{code:"no_brand"};
  S.mcBrand={id:String(b.id),tz:b.timezone||"America/Mexico_City",ig:(b.networksData||{}).instagramData||"",fb:(b.networksData||{}).facebookData||"",label:(b.label||"").trim()};return S.mcBrand}
const mcD=(d,end)=>`${d}T${end?"23:59:59":"00:00:00"}-06:00`;
const tsISO=s=>{s=String(s||"");return s.length>=12?`${s.slice(0,4)}-${s.slice(4,6)}-${s.slice(6,8)}T${s.slice(8,10)}:${s.slice(10,12)}`:s.length===8?`${s.slice(0,4)}-${s.slice(4,6)}-${s.slice(6,8)}`:s};
const N=v=>{if(v==null||v==="")return null;const n=parseFloat(v);return isNaN(n)?null:n};
const MC_REEL=["IGRE02","IGRE03","IGRE05","IGRE06","IGRE07","IGRE09","IGRE10","IGRE11","IGRE12","IGRE21","IGRE23","IGRE24","IGRE28","IGRE30"];
const MC_POST=["IGPO02","IGPO03","IGPO05","IGPO06","IGPO07","IGPO08","IGPO12","IGPO13","IGPO14","IGPO15","IGPO27","IGPO28","IGPO29"];
const MC_EVO=["IGEV01","IGEV43","IGEV44","IGEV42","IGEV06"];
const mapReel=r=>({id:r[3],date:tsISO(r[0]),caption:r[1]||"",img:r[2]||"",url:r[3],comments:N(r[4])||0,interactions:N(r[5])||0,likes:N(r[6])||0,reach:N(r[7])||0,saves:N(r[8])||0,shares:N(r[9])||0,views:N(r[10])||0,avgWatch:N(r[11]),viewRate:N(r[12]),skipRate:N(r[13]),kind:"reel"});
const mapPost=r=>({id:r[3],date:tsISO(r[0]),caption:r[1]||"",img:r[2]||"",url:r[3],ptype:r[4]||"",comments:N(r[5])||0,interactions:N(r[6])||0,likes:N(r[7])||0,reach:N(r[8])||0,saves:N(r[9])||0,shares:N(r[10])||0,views:N(r[11])||0,follows:N(r[12])||0,kind:"post"});
async function mcRefresh(status,days=365){const b=await mcBrand();const to=today(),from=addD(to,-days);const q=m=>mcCall("getAnalyticsDataByMetrics",{brandId:b.id,from:mcD(from),to:mcD(to,true),metrics:m});
  status&&(status.textContent="Consultando Reels…");const reels=mcRows(await q(MC_REEL)).map(mapReel);
  status&&(status.textContent="Consultando publicaciones…");const posts=mcRows(await q(MC_POST)).map(mapPost);
  status&&(status.textContent="Consultando evolución de la cuenta…");let daily=[];try{daily=mcRows(await q(MC_EVO)).map(r=>({date:tsISO(r[r.length-1]),followers:N(r[0]),gained:N(r[1]),lost:N(r[2]),engaged:N(r[3]),reach:N(r[4])})).sort((a,b)=>a.date.localeCompare(b.date))}catch(e){}
  let links=null;try{const lr=mcRows(await q(["IGAC04","IGAC12"]));links=lr.length?lr:null}catch(e){}
  const doc={id:"ig-"+to,network:"instagram",account:b.ig,brand:b.label,source:"Metricool · getAnalyticsDataByMetrics",fetchedAt:nowISO(),from,to,reels,posts,daily,links,note:"Datos orgánicos de Instagram. La app no guarda credenciales."};
  await saveDoc("metrics",doc);return doc}
async function mcCompetitors(status,days=90){const b=await mcBrand();const to=today(),from=addD(to,-days);const q=m=>mcCall("getAnalyticsDataByMetrics",{brandId:b.id,from:mcD(from),to:mcD(to,true),metrics:m});
  status&&(status.textContent="Consultando competidores en Metricool…");
  const acc=mcRows(await q(["IGCO02","IGCO03","IGCO07","IGCO08","IGCO12","IGCO09","IGCO06","IGCO10"]));
  if(!acc.length)return{accounts:0};
  const posts=mcRows(await q(["IGCP01","IGCP04","IGCP05","IGCP07","IGCP08","IGCP09","IGCP10","IGCP11"]));
  const reels=mcRows(await q(["IGCR01","IGCR03","IGCR04","IGCR05","IGCR07","IGCR08","IGCR09","IGCR10"]));
  let n=0;for(const r of acc){const h=String(r[0]||"").replace(/^@/,"");if(!h)continue;
    let c=S.competitors.find(x=>(x.handle||"").toLowerCase()===h.toLowerCase());
    if(!c)c={id:uid(),handle:h,name:r[1]||h,platform:"instagram",category:"distribuidores",url:"https://instagram.com/"+h,notes:"",observations:[],createdAt:nowISO()};
    const mine=rows=>rows.filter(x=>String(x[0]||"").toLowerCase().includes(h.toLowerCase()));
    const allP=mine(posts).map(x=>({caption:x[1]||"",date:tsISO(x[2]),likes:N(x[3]),comments:N(x[4]),interactions:N(x[5]),engagement:N(x[6]),url:x[7],kind:"Publicación"})),allR=mine(reels).map(x=>({caption:x[1]||"",url:x[2],date:tsISO(x[3]),likes:N(x[4]),comments:N(x[5]),interactions:N(x[6]),engagement:N(x[7]),kind:"Reel"}));
    c.metricool={fetchedAt:nowISO(),from,to,items:[...allP,...allR].sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,80).map(p=>({...p,caption:String(p.caption).slice(0,300)})),followers:N(r[2]),posts:N(r[3]),reels:N(r[4]),avgLikes:N(r[5]),comments:N(r[6]),engagement:N(r[7]),source:"Metricool · competidores",
      topPosts:mine(posts).map(x=>({caption:x[1]||"",date:tsISO(x[2]),likes:N(x[3]),comments:N(x[4]),interactions:N(x[5]),engagement:N(x[6]),url:x[7],kind:"Publicación"})).sort((a,b)=>(b.interactions||0)-(a.interactions||0)).slice(0,6),
      topReels:mine(reels).map(x=>({caption:x[1]||"",url:x[2],date:tsISO(x[3]),likes:N(x[4]),comments:N(x[5]),interactions:N(x[6]),engagement:N(x[7]),kind:"Reel"})).sort((a,b)=>(b.interactions||0)-(a.interactions||0)).slice(0,6)};
    await saveDoc("competitors",c);n++}
  return{accounts:n}}

/* ---------- Análisis de mi contenido ---------- */
const latestSnap=()=>[...S.metrics].filter(m=>m.network==="instagram").sort((a,b)=>String(b.fetchedAt).localeCompare(String(a.fetchedAt)))[0]||null;
const fmtOf=c=>c.kind==="reel"?"Reel":/CAROUSEL/.test(c.ptype||"")?"Carrusel":"Foto";
function contentsOf(sn){return sn?[...(sn.reels||[]),...(sn.posts||[])].map(c=>({...c,format:fmtOf(c)})).sort((a,b)=>String(b.date).localeCompare(String(a.date))):[]}
const iRate=c=>c.reach>0?c.interactions/c.reach*100:null;
const svRate=c=>c.reach>0?(c.saves+c.shares)/c.reach*100:null;
const med=a=>{const v=a.filter(x=>x!=null&&!isNaN(x)).sort((x,y)=>x-y);if(!v.length)return null;const m=Math.floor(v.length/2);return v.length%2?v[m]:(v[m-1]+v[m])/2};
const avgOf=a=>{const v=a.filter(x=>x!=null&&!isNaN(x));return v.length?v.reduce((s,x)=>s+x,0)/v.length:null};
const firstLine=t=>String(t||"").split("\n").map(s=>s.replace(/\*\*/g,"").trim()).find(Boolean)||"";
const confOf=n=>n>=10?"alta":n>=4?"media":"baja";
const CONF_L={alta:"Confianza alta",media:"Confianza media",baja:"Confianza baja"};
const THEMES=[["Tutorial o técnica",/aprend|tutorial|c[oó]mo (hacer|armar|inflar)|paso a paso|\btips?\b|garland|guirnalda|t[eé]cnica|personalizad/i],
  ["Temporada",/halloween|navid|muertos|mes rosa|octubre rosa|valent[ií]n|madres|fiestas patrias|a[nñ]o nuevo/i],
  ["Novedad de producto",/nuevos? (modelos?|colores)|llegaron|spoiler|lo nuevo|nuevo modelo|supershape/i],
  ["Inspiración de decoración",/decoraci[oó]n|\bidea\b|arreglo|bouquet|cortina|pastel/i],
  ["Detrás de cámaras",/pedido|cajas|unboxing|acomp[aá][nñ]ame|empac/i],
  ["Promoción o precio",/promoci[oó]n|precio|oferta|descuento/i],
  ["Calidad o comparación",/calidad|no todos|realmente importa|diferencia/i]];
const themesOf=c=>{const t=c.caption||"";const h=THEMES.filter(([,re])=>re.test(t)).map(([k])=>k);return h.length?h:["Sin clasificar"]};
function hookType(c){const h=firstLine(c.caption).replace(/^[^\p{L}¿¡]+/u,"");if(!h)return"Sin texto";
  if(/^pov/i.test(h))return"POV";if(/^coment[ae]/i.test(h))return"Pide comentar";if(/[¿?]/.test(h))return"Pregunta";
  if(/^(si |cuando )/i.test(h))return"Condicional (Si…)";if(/spoiler|nuevo|nuevos|llegaron|lleg[oó]|promoci/i.test(h))return"Anuncio";
  if(/^(no todos|no todo|hay globos)/i.test(h))return"Contraste";return"Afirmación"}
const credited=c=>/cr[eé]dito:?\s*@|via @|📸\s*@/i.test(c.caption||"");
const BUCKETS=[["Madrugada (0–6 h)",0,6],["Mañana (6–12 h)",6,12],["Tarde (12–18 h)",12,18],["Noche (18–24 h)",18,24]];
const hourOf=c=>{const m=String(c.date).match(/T(\d{2})/);return m?+m[1]:null};
const dowOf=c=>new Date(String(c.date).slice(0,10)+"T12:00:00").getDay();
function groupStats(cs,keyFn){const g={};cs.forEach(c=>{const ks=[].concat(keyFn(c));ks.forEach(k=>{if(k==null)return;(g[k]=g[k]||[]).push(c)})});
  return Object.entries(g).map(([k,v])=>({key:k,n:v.length,reach:med(v.map(x=>x.reach)),rate:med(v.map(iRate)),save:med(v.map(svRate)),viewRate:med(v.map(x=>x.viewRate)),skip:med(v.map(x=>x.skipRate)),items:v})).sort((a,b)=>(b.reach||0)-(a.reach||0))}
function periodCompare(cs,days){const end=today(),start=addD(end,-days+1),pEnd=addD(start,-1),pStart=addD(pEnd,-days+1);
  const inR=(c,a,b)=>{const d=String(c.date).slice(0,10);return d>=a&&d<=b};const cur=cs.filter(c=>inR(c,start,end)),prev=cs.filter(c=>inR(c,pStart,pEnd));
  const f=a=>({n:a.length,reach:a.reduce((s,c)=>s+c.reach,0),medReach:med(a.map(c=>c.reach)),rate:med(a.map(iRate)),saves:a.reduce((s,c)=>s+c.saves+c.shares,0),reels:a.filter(c=>c.kind==="reel").length});
  return{start,end,pStart,pEnd,cur:f(cur),prev:f(prev)}}
const evid=(c,extra="")=>({text:`${fmtOf(c)} del ${fmtDT(c.date)} · “${firstLine(c.caption).slice(0,70)||"sin texto"}” · alcance ${nf(c.reach)}, interacción ${pct(iRate(c))}${extra}`,url:c.url});

/* Diagnóstico basado solo en datos (sin cifras inventadas) */
function diagnose(sn){const out={bien:[],mejorar:[],debil:[],actions:[],missing:[],n:0,period:null};if(!sn)return out;
  const cs=contentsOf(sn).filter(c=>c.reach>0);out.n=cs.length;if(!cs.length)return out;
  const reels=cs.filter(c=>c.kind==="reel"),feed=cs.filter(c=>c.kind!=="reel");
  const dates=cs.map(c=>String(c.date).slice(0,10)).sort();out.period={from:dates[0],to:dates[dates.length-1]};
  // 1 · formatos
  if(reels.length>=3&&feed.length>=3){const mR=med(reels.map(c=>c.reach)),mF=med(feed.map(c=>c.reach)),rR=med(reels.map(iRate)),rF=med(feed.map(iRate));
    const f={title:mR>mF?"Los Reels te dan más alcance que las publicaciones fijas":"Tus publicaciones fijas alcanzan tanto como tus Reels",
      detail:`Alcance mediano por Reel: ${nf(mR)} personas (${reels.length} Reels). Por foto o carrusel: ${nf(mF)} (${feed.length} publicaciones). Interacción mediana: Reels ${pct(rR)}, feed ${pct(rF)}.`,
      evidence:[],conf:confOf(Math.min(reels.length,feed.length)),missing:"Metricool no reporta en el mismo conjunto el alcance de Stories por pieza."};(mR>=mF*1.2?out.bien:out.mejorar).push(f)}
  // 2 · top alcance
  const top=[...cs].sort((a,b)=>b.reach-a.reach).slice(0,3);const third=top.filter(credited);
  out.bien.push({title:"Tus tres contenidos con más alcance",detail:`Mediana de la cuenta: ${nf(med(cs.map(c=>c.reach)))} personas por contenido. Estos tres la superan con claridad.${third.length?` Ojo: ${third.length} de ellos usa contenido de otra cuenta (dice “Crédito: @…”); su alcance no se puede atribuir a una producción propia.`:""}`,
    evidence:top.map(c=>evid(c,credited(c)?" · contenido de terceros":"")),conf:"alta",missing:""});
  // 3 · guardados y compartidos
  const sv=cs.filter(c=>c.reach>=150).sort((a,b)=>svRate(b)-svRate(a)).slice(0,3);
  if(sv.length&&svRate(sv[0])>0)out.bien.push({title:"Lo que tu audiencia guarda y comparte",detail:`Guardados + compartidos por cada 100 personas alcanzadas. Mediana de la cuenta: ${pct(med(cs.map(svRate)))}. Temas de estos contenidos: ${[...new Set(sv.flatMap(themesOf))].join(", ")}.`,
    evidence:sv.map(c=>evid(c,` · guardados+compartidos ${pct(svRate(c))}`)),conf:confOf(cs.filter(c=>c.reach>=150).length),missing:""});
  // 4 · temas
  const th=groupStats(cs,themesOf).filter(g=>g.n>=3&&g.key!=="Sin clasificar");const base=med(cs.map(c=>c.reach));
  if(th.length>=2){const best=th[0],worst=th[th.length-1];
    out.bien.push({title:`El tema que más atención atrae: ${best.key}`,detail:`Alcance mediano ${nf(best.reach)} vs ${nf(base)} de toda la cuenta; interacción mediana ${pct(best.rate)} (${best.n} contenidos). El tema se detecta por palabras del copy.`,evidence:[...best.items].sort((a,b)=>b.reach-a.reach).slice(0,3).map(c=>evid(c)),conf:confOf(best.n),missing:"Clasificación automática por texto: revisa que cada pieza esté bien asignada."});
    if(worst.reach<base)out.mejorar.push({title:`Tema con menor alcance: ${worst.key}`,detail:`Alcance mediano ${nf(worst.reach)} vs ${nf(base)} de la cuenta (${worst.n} contenidos). No significa que no venda: Metricool no conecta publicaciones con ventas.`,evidence:[...worst.items].sort((a,b)=>a.reach-b.reach).slice(0,2).map(c=>evid(c)),conf:confOf(worst.n),missing:"Ventas o mensajes atribuibles a cada pieza."});
    out._bestTheme=best.key}
  // 5 · hooks (retención a 3 s)
  const hk=groupStats(reels,hookType).filter(g=>g.n>=3&&g.viewRate!=null).sort((a,b)=>b.viewRate-a.viewRate);
  if(hk.length>=2){const b=hk[0],w=hk[hk.length-1];
    out.bien.push({title:`Hook que más retiene: ${b.key}`,detail:`En los Reels que empiezan con “${b.key}”, ${pct(b.viewRate)} de las reproducciones superaron los 3 segundos (mediana de ${b.n} Reels). Con “${w.key}”: ${pct(w.viewRate)} (${w.n} Reels).`,evidence:[...b.items].sort((x,y)=>(y.viewRate||0)-(x.viewRate||0)).slice(0,3).map(c=>evid(c,` · retención a 3 s ${pct(c.viewRate)}`)),conf:confOf(Math.min(b.n,w.n)),missing:"La primera línea del copy se usa como aproximación del hook; el texto en pantalla del video no está en Metricool."});
    if(confOf(Math.min(b.n,w.n))!=="baja")out._bestHook=b.key}
  // 6 · se deslizan pronto
  const skip=med(reels.map(c=>c.skipRate));
  if(skip!=null&&skip>50){const best=[...reels].filter(c=>c.skipRate!=null).sort((a,b)=>a.skipRate-b.skipRate)[0];
    out.debil.push({title:"La mayoría desliza antes de ver tu Reel",detail:`Tasa de salto mediana: ${pct(skip)} de quienes vieron el Reel lo pasaron en los primeros segundos (${reels.length} Reels). Tu mejor caso: ${pct(best.skipRate)}.`,evidence:[evid(best,` · salto ${pct(best.skipRate)}`)],conf:confOf(reels.length),missing:""});out._skip=skip}
  // 7 · pedir comentarios
  const ask=cs.filter(c=>/coment[ae]/i.test(c.caption||""));
  if(ask.length>=3){const avgC=avgOf(ask.map(c=>c.comments));if(avgC<2)out.debil.push({title:"Pedir “Comenta CATÁLOGO” casi no genera comentarios",detail:`${ask.length} contenidos piden comentar; promedio de ${nf(avgC)} comentarios por pieza. No hay forma de verificar desde Metricool cuántos mensajes directos llegaron.`,evidence:ask.slice(0,3).map(c=>evid(c,` · ${nf(c.comments)} comentarios`)),conf:confOf(ask.length),missing:"Mensajes directos y ventas por publicación."});out._askWeak=avgC<2}
  // 8 · constancia
  const last=dates[dates.length-1];const gap=Math.round((parseD(today())-parseD(last))/864e5);
  const last90=cs.filter(c=>String(c.date).slice(0,10)>=addD(today(),-90)).length;
  if(gap>7)out.debil.push({title:`Llevas ${gap} días sin publicar en Instagram`,detail:`Última publicación registrada: ${fmtDT(last)}. En los últimos 90 días hubo ${last90} contenidos (${nf(last90/13)} por semana).`,evidence:[],conf:"alta",missing:"Si publicaste desde otra herramienta y Metricool no lo registró, actualiza los datos."});
  // 9 · días y horarios
  const bk=groupStats(cs,c=>{const h=hourOf(c);const b=BUCKETS.find(([,a,z])=>h>=a&&h<z);return b?b[0]:null}).filter(g=>g.n>=3);
  if(bk.length>=2)out.mejorar.push({title:`Horario con más alcance: ${bk[0].key}`,detail:bk.map(g=>`${g.key}: ${nf(g.reach)} de alcance mediano (${g.n})`).join(" · ")+". Hora de publicación según Metricool (Ciudad de México).",evidence:[],conf:confOf(bk[bk.length-1].n),missing:"Pocas piezas por franja: tómalo como tendencia, no como regla."});
  // datos faltantes
  if(!sn.links)out.missing.push("Clics en el enlace del perfil: Metricool no devolvió datos de toques en enlaces para este periodo.");
  out.missing.push("Mensajes directos y ventas por publicación: Metricool no los relaciona con cada pieza; no se afirma que una publicación haya generado ventas.");
  out.missing.push("Facebook: este diagnóstico usa solo Instagram.");
  if(!S.competitors.some(c=>c.metricool))out.missing.push("Competencia: todavía no hay competidores con métricas de Metricool para comparar.");
  // 3 acciones
  const A=[];
  if(out._bestTheme||out._bestHook)A.push({title:`Produce 2 Reels de “${out._bestTheme||"tu mejor tema"}”${out._bestHook?` que empiecen con un hook tipo “${out._bestHook}”`:""}`,why:"Combina el tema con más alcance y el arranque que más retiene en tus propios datos.",metric:"Meta: superar el alcance mediano de tus Reels ("+nf(med(reels.map(c=>c.reach)))+") y la retención a 3 s mediana ("+pct(med(reels.map(c=>c.viewRate)))+")."});
  if(out._skip!=null)A.push({title:"Rehaz los primeros 2 segundos: muestra el resultado terminado antes que el producto",why:`La tasa de salto mediana es ${pct(out._skip)}.`,metric:"Meta: bajar la tasa de salto por debajo de "+pct(Math.max(35,out._skip-10))+"."});
  if(gap>7)A.push({title:"Vuelve a publicar esta semana: 3 piezas aprobadas en el calendario",why:`Hay ${gap} días sin contenido nuevo.`,metric:"Meta: 3 publicaciones en 7 días."});
  if(out._askWeak&&A.length<3)A.push({title:"Cambia “Comenta CATÁLOGO” por un llamado a guardar o a escribir por WhatsApp",why:"Las invitaciones a comentar casi no generan comentarios en tus datos.",metric:"Meta: más guardados por pieza que la mediana actual ("+pct(med(cs.map(svRate)))+")."});
  if(A.length<3)A.push({title:"Repite el formato de tu pieza más guardada con otro producto real",why:"Lo guardado indica utilidad para decoradoras.",metric:"Meta: guardados + compartidos sobre la mediana."});
  out.actions=A.slice(0,3);return out}
