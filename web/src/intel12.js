/* ================= Aprobación oficial única (ficha, Comparar versiones y Publicar video) =================
   Regla permanente de la dueña (1 dic 2026): Claude investiga, crea, edita y prepara; solo la dueña aprueba.
   - Aprobar contenido guarda la huella exacta de la versión revisada (approval.rev). Cualquier cambio posterior la invalida.
   - Autorizar una publicación exige además: video o imagen final, portada, caption de cada red, redes y fecha y hora.
   - Nunca cuentan como aprobación: piezas con material pendiente, versiones «no publicar» ni aprobaciones técnicas (modo de prueba). */
const APPROVAL_NETS=[["instagram","Instagram","caption"],["facebook","Facebook","captionFb"],["tiktok","TikTok","captionTiktok"]];
const APPROVAL_FIELDS=["type","hook","script","caption","captionFb","captionTiktok","firstComment","cta","design","slides","frames","storyMedia","shots","video","finalMediaId","noMusicMediaId","coverMediaId","productId"];
function stableStr(v){if(v===null||v===undefined||typeof v!=="object")return JSON.stringify(v===undefined?null:v);if(Array.isArray(v))return"["+v.map(stableStr).join(",")+"]";
  return"{"+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+":"+stableStr(v[k])).join(",")+"}"}
function hashStr(s){let a=0x811c9dc5,b=0;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619)>>>0;b=(Math.imul(b,31)+c)>>>0}return a.toString(16).padStart(8,"0")+b.toString(16).padStart(8,"0")}
function contentRev(it){const o={};for(const k of APPROVAL_FIELDS)if(it[k]!==undefined&&it[k]!==""&&!(Array.isArray(it[k])&&!it[k].length))o[k]=it[k];return hashStr(stableStr(o))}
/* Publicación verificada: enlace propio (publishedUrl) o, de las piezas publicadas desde Metricool, el enlace de la primera red con estado «publicado». */
function pubLinks(it){const p=it&&it.publicacion;if(!p||typeof p!=="object")return[];return APPROVAL_NETS.map(([k,l])=>p[k]&&p[k].enlace&&/^publicad/i.test(String(p[k].estado||""))?{net:k,label:l,url:p[k].enlace}:null).filter(Boolean)}
function pubUrlOf(it){return(it&&it.publishedUrl)||((pubLinks(it)[0]||{}).url)||""}
function finalMediaOf(it){if(it.type==="reel")return it.finalMediaId||((it.shots||[])[0]||{}).mediaId||"";return it.design&&it.design.slides&&it.design.slides.length?"design:"+contentRev({design:it.design}):""}
function approvalIssues(it,{source="ficha",mediaId}={}){const out=[];
  if(typeof TEST_MODE!=="undefined"&&TEST_MODE)out.push("Modo de prueba: solo se guarda una aprobación técnica, que no autoriza publicar.");
  if(it.noPublicar)out.push("Versión marcada «no publicar»: "+it.noPublicar);
  if(pendOf(it).length)out.push("Falta material real: "+pendOf(it).join("; "));
  if(!finalMediaOf(it))out.push(it.type==="reel"?"Falta el video final del Reel.":"Falta el diseño final de la pieza.");
  if(source==="comparar"&&mediaId&&it.finalMediaId&&mediaId!==it.finalMediaId)out.push("El video que revisaste no es el video actual de la tarjeta.");
  return out}
function recordApproval(it,source){const at=nowISO();it.approval={rev:contentRev(it),at,by:"owner",source,media:finalMediaOf(it),coverId:it.coverMediaId||""};
  it.status="terminado";it.pubStatus="aprobada";it.approved=true;it.approvedAt=at;it.ownerReview=false;return at}
/* Aprobar contenido (ficha o Comparar). Devuelve true si quedó aprobada oficialmente. */
async function approveContent(it,opts={}){const issues=approvalIssues(it,opts);
  if(typeof TEST_MODE!=="undefined"&&TEST_MODE&&issues.length===1){it.testApproval={by:"Claude (modo de prueba)",type:"Aprobación técnica de prueba",at:nowISO(),rev:contentRev(it),note:"No es una aprobación de la dueña ni autoriza publicar."};
    logIt(it,"Aprobación técnica de prueba (no oficial)");await touch(it,true);toast("Aprobación técnica de prueba: no autoriza publicar");return false}
  if(issues.length){toast(issues[0]);return false}
  recordApproval(it,opts.source||"ficha");logIt(it,"Aprobada por la dueña ("+(opts.source||"ficha")+") · versión "+it.approval.rev);await touch(it,true);return true}
async function revokeApproval(it,why){if(!it.approval&&!it.approved&&it.status!=="terminado")return;archiveApproval(it,why||"Aprobación retirada por la dueña");if(!pubUrlOf(it)){it.status="revision";it.pubStatus="pendiente"}await touch(it,true)}
function archiveApproval(it,reason){const at=nowISO();const prev={...(it.approval||{legacy:true,at:it.approvedAt||""}),invalidatedAt:at,reason};
  if(it.publishRequest&&it.publishRequest.status!=="hecho"){prev.publishRequest=it.publishRequest;delete it.publishRequest}
  (it.approvalHistory=it.approvalHistory||[]).unshift(prev);delete it.approval;it.approved=false;it.approvedAt="";logIt(it,reason)}
/* Autorizar una publicación (Publicar video): aprueba la versión exacta y deja el pedido para que Claude lo ejecute. */
async function authorizePublication(it,{networks,mode,at}){const issues=approvalIssues(it,{source:"publicar"});
  if(!it.coverMediaId)issues.push("Falta la portada: apruébala antes de publicar.");
  if(!networks||!networks.length)issues.push("Elige al menos una red.");
  const captions={};for(const n of networks||[]){const f=(APPROVAL_NETS.find(x=>x[0]===n)||[])[2];const t=f&&String(it[f]||"").trim();if(!t)issues.push(`Falta el caption de ${(APPROVAL_NETS.find(x=>x[0]===n)||[,n])[1]}.`);else captions[n]=t}
  let when=at;if(mode==="now")when=new Date(Date.now()+3*60000).toISOString();else if(!at||new Date(at)<new Date())issues.push("Elige una fecha y hora futura.");
  if(typeof TEST_MODE!=="undefined"&&TEST_MODE){toast("Modo de prueba: no se autorizan publicaciones");return false}
  if(issues.length){toast(issues[0]);return false}
  const t=recordApproval(it,"publicar");
  it.publishRequest={mode,at:when,networks:[...networks],captions,firstComment:it.firstComment||"",mediaId:it.finalMediaId||"",coverId:it.coverMediaId,rev:it.approval.rev,approvedBy:"owner",status:"pendiente",requestedAt:t,tz:"America/Mexico_City"};
  logIt(it,`Publicación autorizada por la dueña: ${networks.join(", ")} · ${mode==="now"?"ahora":String(when).replace("T"," ")} · versión ${it.approval.rev}`);await touch(it,true);return true}
async function cancelPublication(it){if(!it.publishRequest)return;archiveApproval(it,"Autorización de publicación cancelada por la dueña");if(!pubUrlOf(it)){it.status="revision";it.pubStatus="pendiente"}await touch(it,true)}
/* Se llama en cada guardado (touch): si cambió algo de lo aprobado, la aprobación deja de valer y la pieza vuelve a revisión. */
function approvalGuard(it){if(!it||!it.approval||!it.approval.rev)return;if(contentRev(it)===it.approval.rev)return;
  archiveApproval(it,"La pieza cambió después de aprobarla: la aprobación anterior ya no vale");
  if(pubUrlOf(it))it.changedAfterPublish=nowISO();else{it.status="revision";it.pubStatus="pendiente"}}
/* ¿Puede Claude ejecutar este pedido? Solo si la versión actual es exactamente la autorizada. */
function publishRequestValid(it){const p=it&&it.publishRequest;return!!(p&&p.status==="pendiente"&&it.approval&&p.rev===it.approval.rev&&contentRev(it)===p.rev&&!pendOf(it).length&&!it.noPublicar&&p.coverId===it.coverMediaId&&p.mediaId===(it.finalMediaId||""))}
