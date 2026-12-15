/* ================= Carpeta local: videos de tu computadora sin subirlos (16 dic 2026) =================
   Los archivos se leen directamente del disco con el selector del navegador: no se suben a Supabase, no se copian
   a la Biblioteca ni al navegador. Solo se ve la carpeta (o los archivos) que tú eliges. Al recargar la página,
   el navegador olvida la carpeta: hay que volver a elegirla (los Reels guardan el nombre de cada clip para reconectarlo). */
const LOCAL=new Map();            /* clave → File (solo en memoria de esta pestaña) */
const LOCAL_THUMB=new Map();      /* clave → miniatura (dataURL) */
const LOCAL_VIDEO=/\.(mp4|m4v|mov|webm|mkv|avi|3gp)$/i;
const LOCAL_BIG=2*1024**3,LOCAL_LONG=600;
const localKey=f=>`${f.name}|${f.size}|${f.lastModified}`;
const localId=k=>"loc-"+hashStr(k);
const fmtMB=b=>b>=1024**3?(b/1024**3).toFixed(1)+" GB":(b/1048576).toFixed(0)+" MB";
const fmtDur=s=>s?`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,"0")}`:"—";
if(!S.local)S.local={files:[],q:"",sel:[],picked:0,at:null};
/* Store: los clips locales se leen del File en memoria; nada se escribe en el almacén */
{const g=Store.getBlob.bind(Store);Store.getBlob=async ref=>ref&&ref.kind==="local"?(LOCAL.get(ref.key)||null):g(ref)}
/* Lee duración, resolución y una miniatura. Si el navegador no puede decodificar el video, queda «incompatible». */
function localProbe(f){return new Promise(res=>{const v=document.createElement("video");v.muted=true;v.playsInline=true;v.preload="metadata";const u=URL.createObjectURL(f);let done=false;
  const end=o=>{if(done)return;done=true;clearTimeout(tm);v.removeAttribute("src");v.load();URL.revokeObjectURL(u);res(o)};
  const tm=setTimeout(()=>end({ok:false,why:"El navegador no pudo leerlo en 15 s"}),15000);
  v.onerror=()=>end({ok:false,why:"Formato o códec que este navegador no reproduce (por ejemplo HEVC/H.265 en algunas computadoras)"});
  v.onloadedmetadata=()=>{if(!v.videoWidth){end({ok:false,why:"Sin imagen de video que este navegador pueda mostrar (códec no compatible)",duration:v.duration});return}
    v.currentTime=Math.min(1,(v.duration||2)/2)};
  v.onseeked=()=>{let thumb="";try{const c=document.createElement("canvas");const r=v.videoWidth/v.videoHeight;c.width=r<1?144:256;c.height=Math.round(c.width/r);c.getContext("2d").drawImage(v,0,0,c.width,c.height);thumb=c.toDataURL("image/jpeg",.7)}catch(e){}
    end({ok:true,duration:v.duration,w:v.videoWidth,h:v.videoHeight,thumb})};
  v.src=u})}
function localMedia(x){return{id:localId(x.key),name:x.file.name,mime:x.file.type||"video/mp4",size:x.file.size,duration:x.duration,width:x.w,height:x.h,w:x.w,h:x.h,ref:{kind:"local",key:x.key},tags:["carpeta-local"],local:true,createdAt:nowISO()}}
async function localAdd(fileList,how){const vids=[...fileList].filter(f=>LOCAL_VIDEO.test(f.name)||/^video\//.test(f.type||""));
  const st=S.local;st.files=[];st.sel=[];st.picked=vids.length;st.skipped=fileList.length-vids.length;st.at=nowISO();st.how=how;LOCAL.clear();
  for(const f of vids){const k=localKey(f);LOCAL.set(k,f);st.files.push({key:k,file:f,name:f.name,path:f.webkitRelativePath||f.name,status:"pendiente"})}
  route();let i=0;const work=async()=>{while(i<st.files.length){const x=st.files[i++];const p=await localProbe(x.file);Object.assign(x,p,{status:p.ok?"ok":"incompatible"});
      if(p.thumb)LOCAL_THUMB.set(x.key,p.thumb);if(p.ok){const m=localMedia(x);const j=S.media.findIndex(y=>y.id===m.id);if(j>=0)S.media[j]=m;else S.media.push(m)}
      localCard(x)}};
  await Promise.all([work(),work()]);if(location.hash==="#carpeta")localSummary()}
/* Reconecta los Reels que usan clips de la carpeta (por nombre, tamaño y fecha del archivo) */
function localWarn(x){const w=[];if(x.file.size>LOCAL_BIG)w.push("Archivo muy grande ("+fmtMB(x.file.size)+"): puede tardar en cargar");if(x.duration>LOCAL_LONG)w.push("Video largo ("+fmtDur(x.duration)+"): usa solo un fragmento");return w}
function localCardHTML(x){const sel=S.local.sel.indexOf(x.key);const bad=x.status==="incompatible";const w=x.status==="ok"?localWarn(x):[];
  return`<label class="fl-card${bad?" bad":""}${sel>=0?" on":""}" data-k="${esc(x.key)}" data-s="${esc(String(x.path||x.name||x.key).toLowerCase())}"><span class="fl-th">${LOCAL_THUMB.get(x.key)?`<img src="${LOCAL_THUMB.get(x.key)}" alt="">`:`<span class="src">${x.status==="pendiente"?"Leyendo…":"Sin vista previa"}</span>`}${sel>=0?`<b class="fl-n">${sel+1}</b>`:""}</span>
   <span class="fl-tx"><input type="checkbox" ${sel>=0?"checked":""} ${x.status!=="ok"?"disabled":""}> <b>${esc(x.name)}</b>
   <small>${x.status==="ok"?`${fmtDur(x.duration)} · ${x.w}×${x.h} ${x.h>x.w?"vertical":x.h===x.w?"cuadrado":"horizontal"} · ${fmtMB(x.file.size)}`:bad?esc(x.why):"Leyendo…"}</small>
   ${w.map(t=>`<small class="m-warn">${esc(t)}</small>`).join("")}</span></label>`}
function localCard(x){const el=$(`.fl-card[data-k="${CSS.escape(x.key)}"]`);if(el){el.outerHTML=localCardHTML(x);bindLocalCards()}}
function localSummary(){const st=S.local,el=$("#fl_sum");if(!el)return;const ok=st.files.filter(x=>x.status==="ok").length,bad=st.files.filter(x=>x.status==="incompatible").length;
  el.textContent=`${st.picked} video(s) en la selección · ${ok} listos · ${bad} incompatibles${st.skipped?` · ${st.skipped} archivo(s) que no son video, ignorados`:""}`;
  const mk=$("#fl_make");if(mk){mk.disabled=!st.sel.length;mk.textContent=st.sel.length?`Crear Reel con ${st.sel.length} clip(s)`:"Elige clips"}}
function bindLocalCards(){$$(".fl-card input[type=checkbox]").forEach(c=>c.onchange=()=>{const k=c.closest(".fl-card").dataset.k;const s=S.local.sel;const i=s.indexOf(k);
  if(c.checked&&i<0)s.push(k);if(!c.checked&&i>=0)s.splice(i,1);$$(".fl-card").forEach(el=>{const x=S.local.files.find(y=>y.key===el.dataset.k);if(x){el.outerHTML=localCardHTML(x)}});bindLocalCards();localSummary()})}
function localFilter(){const q=(S.local.q||"").toLowerCase();$$(".fl-card").forEach(el=>{el.hidden=!!q&&!(el.dataset.s||"").includes(q)})}
async function localMakeReel(){const st=S.local;const xs=st.sel.map(k=>st.files.find(x=>x.key===k)).filter(x=>x&&x.status==="ok");if(!xs.length)return;
  const it=newItem({type:"reel",status:"borrador",title:"Reel desde mi carpeta · "+fmtShort(today()),
    shots:xs.map(x=>({mediaId:localId(x.key),in:0,dur:+Math.min(3,Math.max(.5,(x.duration||3)-.1)).toFixed(1),text:"",voice:"",note:"",local:{name:x.file.name,size:x.file.size,lastModified:x.file.lastModified}}))});
  logIt(it,`Creado con ${xs.length} clip(s) de una carpeta de la computadora (los archivos no se subieron)`);await addItem(it);S.cur.reel=it.id;location.hash="#video"}
VIEWS.carpeta=main=>{const st=S.local;const ios=/iPhone|iPad/.test(navigator.userAgent);
  main.innerHTML=head("Videos de mi computadora","Elige una carpeta (por ejemplo, la que descargaste de Google Fotos). Los videos se usan directamente desde tu disco: <b>no se suben ni se copian</b>. Solo se lee la carpeta que tú eliges.",`<a class="btn" href="#video">Editor de Reel</a>`)+
  `<div class="panel" style="margin-bottom:14px"><div class="row">
    <label class="btn primary" for="fl_dir" style="cursor:pointer">Abrir carpeta</label><input type="file" id="fl_dir" webkitdirectory directory multiple hidden>
    <label class="btn" for="fl_files" style="cursor:pointer">Elegir varios videos</label><input type="file" id="fl_files" accept="video/*,.mov,.mp4,.m4v,.webm" multiple hidden>
    <input id="fl_q" type="search" placeholder="Buscar por nombre…" value="${esc(st.q)}" style="flex:1 1 200px" aria-label="Buscar videos"></div>
   <p class="src" style="margin:8px 0 0">${ios?"En el iPhone no se puede abrir una carpeta: usa «Elegir varios videos». ":""}El navegador puede preguntar si quieres «subir» los archivos: es su aviso estándar; aquí <b>no se envían a ningún servidor</b>. Si recargas o cierras la página, vuelve a elegir la carpeta (el navegador no guarda el permiso).</p>
   <p class="src" id="fl_sum" style="margin:6px 0 0">${st.picked?"":"Todavía no has elegido una carpeta."}</p>
   <div class="row" style="margin-top:8px"><button class="primary" id="fl_make" disabled>Elige clips</button><span class="src">Los clips se agregan al Reel en el orden en que los marques.</span></div></div>
  <div class="fl-grid">${st.files.map(localCardHTML).join("")}</div>`;
  const pick=(id,how)=>{$("#"+id,main).onchange=e=>{const fs=e.target.files;if(fs&&fs.length)localAdd(fs,how);e.target.value=""}};pick("fl_dir","carpeta");pick("fl_files","archivos");
  $("#fl_q",main).oninput=e=>{st.q=e.target.value;localFilter()};$("#fl_make",main).onclick=localMakeReel;bindLocalCards();localFilter();if(st.picked)localSummary()};
/* Editor de Reel: avisa cuando el Reel usa clips de la carpeta y hay que volver a elegirla */
{const pv=VIEWS.video;VIEWS.video=main=>{pv(main);const it=item(S.cur.reel);if(!it)return;const miss=(it.shots||[]).filter(s=>s.local&&!mediaById(s.mediaId));
  if(miss.length)main.insertAdjacentHTML("afterbegin",`<div class="warn" id="v_relink" style="margin-bottom:12px"><b>Este Reel usa ${miss.length} clip(s) de tu computadora.</b> El navegador olvidó la carpeta al recargar: <a href="#carpeta">vuelve a elegirla</a> y el Reel se reconecta solo (${esc(miss.map(s=>s.local.name).slice(0,3).join(", "))}${miss.length>3?"…":""}).</div>`)}}
{const pb=VIEWS.biblioteca;VIEWS.biblioteca=main=>{const keep=S.media;S.media=S.media.filter(m=>!m.local);try{pb(main)}finally{S.media=keep}}}
{const pr=VIEWS.reel;VIEWS.reel=main=>{pr(main);const h=$(".head .row",main);if(h)h.insertAdjacentHTML("afterbegin",`<a class="btn" href="#carpeta">Videos de mi computadora</a>`)}}
{const grp=[...$$("nav.rail .grp")].find(g=>/Crear/.test(g.textContent));const a=grp&&$('[data-r="video"]',grp);
 if(a&&!$('[data-r="carpeta"]',grp))a.insertAdjacentHTML("afterend",'<a href="#carpeta" data-r="carpeta" title="Usar videos de tu computadora sin subirlos">Carpeta local</a>')}
