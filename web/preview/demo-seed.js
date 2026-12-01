/* Datos de EJEMPLO para la vista previa (solo en este navegador). No son datos reales ni se publican. */
/* Metricool SIMULADO: solo existe en esta vista previa. No llama a Metricool ni a Supabase; imita sus respuestas para probar el recorrido. */
window.__chqMetricoolDemo={simulado:true,posts:[],uploads:[],
  async brand(){return{id:"DEMO",tz:"America/Mexico_City"}},
  async upload(blob,{path,sha256}){this.uploads.push({path,sha256,size:blob.size});await new Promise(r=>setTimeout(r,150));return"https://supabase.invalid/storage/v1/object/sign/demo/"+path+"?token=temporal"},
  async call(tool,input){await new Promise(r=>setTimeout(r,200));
    if(tool==="createScheduledPost"){const info=JSON.parse(input.info);const id=100000+this.posts.length;
      const post={id,uuid:"demo-"+id,publicationDate:info.publicationDate,text:info.text,providers:info.providers.map(x=>({network:x.network,status:"PENDING"})),
        media:info.media.map((u,i)=>"https://static.metricool.invalid/demo/"+id+"-"+i+".jpeg"),draft:!!info.draft,autoPublish:info.autoPublish,plannerUrl:"#simulacion",received:info};
      this.posts.push(post);return{data:post}}
    if(tool==="getScheduledPosts")return{data:this.posts};throw new Error("Herramienta no simulada: "+tool)}};
(function(){
  const once=k=>{try{if(localStorage.getItem(k))return false;localStorage.setItem(k,"1");return true}catch(e){return true}};
  const banner=()=>{const b=document.createElement("div");b.textContent="Vista previa con datos de ejemplo · no es tu Content HQ real · nada se publica";
    b.setAttribute("role","note");b.style.cssText="position:fixed;left:50%;transform:translateX(-50%);bottom:calc(92px + env(safe-area-inset-bottom,0px));z-index:60;background:#FFD400;color:#122D50;font:700 11px/1.3 -apple-system,sans-serif;padding:5px 10px;border-radius:999px;box-shadow:0 2px 8px rgba(0,0,0,.15);max-width:92vw;text-align:center;pointer-events:none";
    document.body.appendChild(b)};
  /* Fotos de ejemplo dibujadas aquí mismo (globos de colores de la marca); no son fotos reales */
  const draw=(w,h,bg,colors,type)=>new Promise(res=>{const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.fillStyle=bg;x.fillRect(0,0,w,h);
    colors.forEach((col,i)=>{const cx=w*(0.2+0.3*(i%3))+(i>2?w*0.15:0),cy=h*(0.35+0.25*Math.floor(i/3)),r=Math.min(w,h)*0.13;x.fillStyle=col;x.beginPath();x.ellipse(cx,cy,r,r*1.15,0,0,Math.PI*2);x.fill();
      x.strokeStyle="rgba(18,45,80,.35)";x.lineWidth=3;x.beginPath();x.moveTo(cx,cy+r*1.15);x.quadraticCurveTo(cx-20,cy+r*2,cx,h);x.stroke();x.fillStyle="rgba(255,255,255,.45)";x.beginPath();x.ellipse(cx-r*.35,cy-r*.4,r*.18,r*.28,-.5,0,Math.PI*2);x.fill()});
    c.toBlob(b=>res(b),type,0.92)});
  const ready=()=>typeof S!=="undefined"&&typeof Store!=="undefined"&&Store.mode&&!/Cargando/.test((document.querySelector("#view")||{}).textContent||"");
  const day=n=>{const d=new Date();d.setDate(d.getDate()+n);return ymdL(d)};
  async function seed(){if(S.items.length||!once("chq-demo-seed"))return;
    const mk=async(name,w,h,bg,cols,type="image/jpeg")=>{const blob=await draw(w,h,bg,cols,type);const f=new File([blob],name,{type});const ref=await Store.putBlob(f);
      const m={id:uid(),name,mime:type,size:blob.size,w,h,sha256:await sha256Hex(blob),tags:["original-propia"],rights:{holder:BRAND.name,basis:"propio",evidence:"Ejemplo",at:nowISO()},ref,createdAt:nowISO()};await Store.save("media",m);S.media.push(m);return m};
    const a=await mk("ejemplo-arco-dorado.jpg",1080,1350,"#F7F2E9",["#FFD400","#FFFFFF","#FFD400","#FFFFFF","#FFD400"]);
    const b=await mk("ejemplo-detalle.png",1080,1080,"#122D50",["#54C1FA","#EA4566","#7ED957","#FFD400","#FF8A00"],"image/png");
    const c=await mk("ejemplo-navidad.jpg",1080,1350,"#EA4566",["#FFFFFF","#7ED957","#FFFFFF","#7ED957","#FFFFFF"]);
    const own={holder:BRAND.name,basis:"propio",evidence:"Fotos propias de Balloon Store",confirmed:true,confirmedBy:"owner",at:nowISO()};
    await addItem(newItem({type:"carrusel",status:"revision",pubStatus:"pendiente",origin:"fotos",title:"[Ejemplo] Arco dorado para graduación",originalMedia:[a.id,b.id],useOriginals:true,rights:own,credit:"",
      sourceText:"arco de globos dorados y blancos para una graduación",pubNetworks:["instagram","facebook"],pubAt:day(1)+"T10:00",date:day(1),suggestedAt:day(1)+"T10:00",sameCaption:true,
      caption:"✨ Arco de globos dorados y blancos para una graduación.\n\nEn Balloon Store encuentras globos para tus montajes y eventos.\n🛒 Visita balloonstoreco.com o escríbenos por WhatsApp.\n\n#globos #decoracionconglobos #graduacion #balloonstore",
      captionFb:"✨ Arco de globos dorados y blancos para una graduación.\n\nEn Balloon Store encuentras globos para tus montajes y eventos.\n🛒 Visita balloonstoreco.com o escríbenos por WhatsApp.\n\n#globos #decoracionconglobos #graduacion #balloonstore"}));
    await addItem(newItem({type:"carrusel",status:"terminado",origin:"fotos",title:"[Ejemplo] Navidad en verde y blanco",originalMedia:[c.id],useOriginals:true,rights:own,pubNetworks:["instagram"],pubAt:day(3)+"T18:00",date:day(3),
      caption:"🎄 Ideas de Navidad con globos. balloonstoreco.com #globosnavideños #balloonstore",captionFb:"🎄 Ideas de Navidad con globos. balloonstoreco.com #globosnavideños #balloonstore"}));
    await addItem(newItem({type:"reel",status:"revision",title:"[Ejemplo] Reel de temporada",date:day(2),caption:"Reel de ejemplo (sin video)"}));
    await addItem(newItem({type:"carrusel",status:"terminado",title:"[Ejemplo] Publicado la semana pasada",date:day(-5),publicacion:{instagram:{estado:"publicado",enlace:"https://www.instagram.com/"},publicadoEn:day(-5)+"T10:00"}}));
    await addItem(newItem({type:"story",status:"borrador",title:"[Ejemplo] Story sin fecha"}));
    const x={id:uid(),url:"https://www.instagram.com/p/DgYLy0njGEv/",urlOriginal:"https://www.instagram.com/p/DgYLy0njGEv/",urlNorm:"",platform:"Instagram",creator:"@anagramballoons",type:"carrusel",collection:"Por investigar",tags:["navidad"],notes:"Ejemplo de inspiración guardada",title:"Frosted Friends",status:"guardada",source:"Ejemplo",savedAt:nowISO(),createdAt:nowISO(),history:[{at:nowISO(),what:"Guardada (ejemplo)"}]};
    await saveDoc("inspo",x);route()}
  let n=0;const t=setInterval(()=>{if(ready()||++n>80){clearInterval(t);banner();if(ready())seed().catch(e=>console.warn("demo",e))}},150);
})();
