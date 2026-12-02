"use strict";
const ui=document.querySelector(".case-ui");
const selector=document.getElementById("case-select");
const photoGrid=ui.querySelector(".photos");
const stepButtons=[...ui.querySelectorAll("[data-step]")];
const reduced=matchMedia("(prefers-reduced-motion:reduce)");
let current=0;
const caption=ui.querySelector(".case-caption");
const title=ui.querySelector("#case-title");
const description=ui.querySelector("#case-description");
clinicalCases.forEach((entry,index)=>{
  selector.add(new Option(entry.title,String(index)));
  // Reserve the same caption space for every work without clipping longer text.
  const size=document.createElement("div");
  size.className="case-sizing";
  size.setAttribute("aria-hidden","true");
  const h=document.createElement("h3"), p=document.createElement("p");
  h.textContent=entry.title;p.textContent=entry.text;
  size.append(h,p);caption.append(size);
});
function render(index) {
  const entry=clinicalCases[index];
  if(!entry)return;
  current=index;selector.value=String(index);
  title.textContent=entry.title;
  description.textContent=entry.text;
  for(const [side,defaultLabel] of [["before","До"],["after","После"]]){
    const figure=photoGrid.querySelector("."+side), image=figure.querySelector("img"), label=entry[side]||defaultLabel;
    figure.querySelector("figcaption").textContent=label;
    image.src="assets-cases-"+entry.id+"-"+side+".webp";
    image.alt=label+": "+entry.title;
    image.decoding="async";
  }

}
ui.hidden=false;
render(0);
selector.addEventListener("change",()=>render(Number(selector.value)));
stepButtons.forEach(button=>button.addEventListener("click",()=>{
  const count=clinicalCases.length;
  render((current+Number(button.dataset.step)+count)%count);
}));
const themeButton=document.querySelector(".theme-switch");
function setTheme(dark){
  document.documentElement.dataset.theme=dark?"dark":"light";
  themeButton.setAttribute("aria-pressed",String(dark));
  document.querySelector('meta[name="theme-color"]').content=dark?"#121a29":"#ffffff";
}
try{setTheme(localStorage.getItem("ruzin-theme")==="dark");}catch{setTheme(false);}
themeButton.addEventListener("click",()=>{
  const dark=themeButton.getAttribute("aria-pressed")!=="true";
  setTheme(dark);
  try{localStorage.setItem("ruzin-theme",dark?"dark":"light");}catch{}
});
const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(n,max));
const segment=(n,a,b)=>clamp((n-a)/(b-a));
const smooth=p=>p*p*(3-2*p);

const gallery=document.querySelector(".bio-slides");
const slides=[...gallery.querySelectorAll("img")];
let shot=0, ticker=0, galleryVisible=false;
function syncGallery(){
  clearInterval(ticker);ticker=0;
  if(!galleryVisible||document.hidden||reduced.matches)return;
  ticker=setInterval(()=>{
    const next=(shot+1)%slides.length;
    if(!slides[next].complete||!slides[next].naturalWidth)return;
    slides.forEach((image,index)=>{
      image.classList.toggle("is-leaving",index===shot);
      image.classList.toggle("is-shown",index===next);
    });
    shot=next;
  },1500);
}
if("IntersectionObserver" in window){
  new IntersectionObserver(([entry])=>{
    if(galleryVisible===entry.isIntersecting)return;
    galleryVisible=entry.isIntersecting;syncGallery();
  },{threshold:.15}).observe(gallery);
}else{galleryVisible=true;syncGallery();}
document.addEventListener("visibilitychange",syncGallery);
reduced.addEventListener("change",syncGallery);

const chapter=document.querySelector(".restoration-chapter");
const scene=chapter.querySelector(".restoration-scene");
const faqBand=chapter.querySelector(".faq-band");
const photos=chapter.querySelector(".bio-slides");
const backdrop=chapter.querySelector(".restoration-backdrop");
const tooth=chapter.querySelector(".restoration-tooth");
const warmth=scene.querySelector(".restoration-warmth");
const quietBlocks=[...chapter.querySelectorAll(".doctor-bio h2, .doctor-bio h3, .doctor-bio p:not(.tag), .path h2, .path li, .services h2, .services li")];
const mist=scene.querySelector("canvas");
const ctx=mist.getContext("2d");
const glow=scene.querySelector(".restoration-glow");
const states=[...scene.querySelectorAll(".restoration-tooth img")];
const specs=[
  {el:scene.querySelector(".restoration-drill"),side:-1,a:.14,b:.29,c:.40,d:.50,dy:22,angle:6,stroke:4},
  {el:scene.querySelector(".restoration-rinse"),side:-1,a:.40,b:.485,c:.56,d:.63,dy:-23,angle:-15,stroke:2},
  {el:scene.querySelector(".restoration-spatula"),side:1,a:.52,b:.64,c:.74,d:.82,dy:-17,angle:8,stroke:5},
  {el:scene.querySelector(".restoration-light"),side:1,a:.72,b:.81,c:.90,d:.98,dy:18,angle:-5,stroke:1}
];
const previousPaint=new WeakMap();
let sceneActive=false;
const grains=Array.from({length:20},(_,i)=>({
  phase:i*.079, vx:12+(i*19%42), vy:10+(i*13%30), r:.48+(i*7%5)*.19,
  bias:((i*17%13)-6)*.6
}));
let frame=0, priorTime=0, p=null, limits, mistVisible=false;
function paint(el,transform,opacity){
  let last=previousPaint.get(el);
  if(!last){last={transform:"",alpha:""};previousPaint.set(el,last);}
  if(transform!==null&&last.transform!==transform){
    el.style.transform=transform;last.transform=transform;
  }
  if(opacity!==null){
    const alpha=opacity.toFixed(3);
    if(last.alpha!==alpha){el.style.opacity=alpha;last.alpha=alpha;}
  }
}
function xyz(x,y,angle=0){
  return "translate3d("+x.toFixed(2)+"px,"+y.toFixed(2)+"px,0) rotate("+angle.toFixed(2)+"deg)";
}
function paintMist(p,strength,rinse){
  if(!ctx||(!strength&&!mistVisible))return;
  ctx.clearRect(0,0,mist.width,mist.height);
  mistVisible=Boolean(strength);
  if(!strength)return;
  ctx.fillStyle=rinse?"#72b5df":"#c99159";
  for(const g of grains){
    const life=(p*(rinse?19:12)+g.phase)%1;
    ctx.globalAlpha=Math.sin(Math.PI*life)*(1-life)*.85;
    ctx.beginPath();
    ctx.arc(77+life*g.vx*(rinse?.68:-1),66+g.bias-life*g.vy+life*life*18,g.r*(rinse?1.2:1),0,2*Math.PI);
    ctx.fill();
  }
}
function measure(){
  const vh=backdrop.clientHeight||document.documentElement.clientHeight, y=window.scrollY;
  const top=chapter.getBoundingClientRect().top+y;
  const blue=faqBand.getBoundingClientRect().top+y;
  const w=chapter.clientWidth;
  const labelRadius=Math.min(98,tooth.offsetWidth*.45);
  const quiet=quietBlocks.flatMap(el=>{
    const box=el.getBoundingClientRect();
    return box.left<w*.5+labelRadius&&box.right>w*.5-labelRadius
      ? [[box.top+y,box.bottom+y]] : [];
  });
  limits={
    vh,w,top,quiet,
    backdropHeight:backdrop.clientHeight||vh,
    sceneHeight:scene.clientHeight||vh,
    bottom:chapter.getBoundingClientRect().bottom+y,
    entry:top-vh*.53,
    toothRadius:tooth.offsetWidth*.50,
    start:top-vh*.40,
    end:Math.max(top+vh*.36,blue-vh*.62),
    exit:blue-vh*.54, gone:blue-vh*.23
  };
  schedule();
}
function animate(now) {
  frame=0;
  if(reduced.matches||!limits){p=null;priorTime=0;return;}
  const {vh,w,top,bottom,backdropHeight,sceneHeight,toothRadius,quiet,entry,start,end,exit,gone}=limits;
  const y=window.scrollY;
  const visible=y>entry && y<gone;
  if(sceneActive!==visible){
    scene.style.visibility=visible?"visible":"hidden";
    sceneActive=visible;
  }
  if(!visible){p=null;priorTime=0;return;}
  const target=segment(y,start,end);
  const elapsed=priorTime ? clamp(now-priorTime,1,34) : 16.67;
  priorTime=now;
  const blend=1-Math.exp(-elapsed/35);
  const delta=p===null?0:target-p;
  p=p===null||Math.abs(delta)<.00024?target:p+clamp(delta*blend,-elapsed*.0018,elapsed*.0018);
  const ease=(a,b)=>smooth(segment(p,a,b));
  const env=(a,b,c,d)=>ease(a,b)*(1-ease(c,d));
  // Move along one reversible path. The photo can occlude the art, but cannot alter its position.
  const path=segment(y,entry,gone);
  const centerY=vh*(.378+.345*(path*.71+smooth(path)*.29));
  const stickyY=Math.min(Math.max(0,top-y),bottom-y-backdropHeight);
  const shift=centerY-stickyY-sceneHeight*.5;
  const room=centerY-stickyY;
  const unclip=smooth(segment(room,toothRadius*.62,toothRadius*1.52));
  const reveal=smooth(segment(y,entry,entry+vh*.59))*unclip;
  const disappear=smooth(segment(y,exit,gone));
  const mobile=w<701;
  let textWeight=0;
  for(const [a,b] of quiet){
    const centerDoc=y+centerY;
    const distance=Math.max(a-centerDoc,centerDoc-b,0);
    textWeight=Math.max(textWeight,1-smooth(segment(distance,4,mobile?100:118)));
  }
  const alpha=reveal*(1-disappear)*(mobile ? .51-.21*textWeight : .60-.22*textWeight);
  paint(scene,"translate3d(0,"+shift.toFixed(2)+"px,0)",null);
  // Attenuate before either boundary can visibly cut through the gradient.
  const roomAbove=centerY-Math.max(0,top-y);
  const roomBelow=bottom-y-centerY;
  const rimRoom=Math.min(roomAbove,roomBelow,centerY-stickyY+sceneHeight*.21);
  const rimFade=smooth(segment(rimRoom,55,mobile?168:212));
  const amber=.24+env(.20,.38,.89,.99)*.57+env(.48,.52,.56,.60)*.08;
  paint(warmth,null,alpha*rimFade*amber);
  const travel=w*.52+66;
  for(const spec of specs){
    const toolAlpha=env(spec.a,spec.a+.05,spec.d-.05,spec.d);
    if(toolAlpha===0){paint(spec.el,null,0);continue;}
    const enter=ease(spec.a,spec.b), leave=ease(spec.c,spec.d);
    const work=segment(p,spec.b,spec.c);
    const trace=Math.sin(work*Math.PI);
    const swing=spec.stroke*trace*Math.sin(work*Math.PI*2.15);
    const workingTilt=trace*Math.sin(work*Math.PI*3)*1.25;
    const x=spec.side*(1-enter+leave)*travel+swing;
    const tipGap=spec.el.classList.contains("restoration-light")?6:0;
    const vertical=spec.dy*(1-enter+leave)+(spec.el.classList.contains("restoration-rinse")?-10:0)+swing*.34-tipGap+trace*.8;
    paint(spec.el,xyz(x,vertical,spec.angle*(1-enter-leave)+swing*.4+workingTilt),alpha*toolAlpha);
  }
  const carve=ease(.305,.431), fill=ease(.645,.767);
  const settling=env(.635,.683,.741,.794)*.013;
  paint(tooth,"translate(-50%,-50%) scale("+(1+settling).toFixed(4)+")",null);
  paint(states[0],null,alpha*(1-carve));
  paint(states[1],null,alpha*carve*(1-fill));
  paint(states[2],null,alpha*carve*fill);
  paint(glow,null,alpha*env(.81,.836,.892,.928)*.66);
  const spray=env(.487,.505,.548,.57)*.86, dust=env(.285,.315,.39,.428)*.72;
  const strength=Math.max(spray,dust);
  paint(mist,null,alpha*strength);
  paintMist(p,strength,spray>dust);
  if(p!==target)schedule();else priorTime=0;
}
function schedule(){if(!frame)frame=requestAnimationFrame(animate);}
window.addEventListener("scroll",schedule,{passive:true});
window.addEventListener("resize",measure,{passive:true});
if("ResizeObserver" in window){
  const observer=new ResizeObserver(measure);
  [chapter,document.querySelector("#cases"),document.querySelector(".hero-band"),photos,faqBand].forEach(el=>observer.observe(el));
}
document.fonts?.ready.then(measure);
reduced.addEventListener("change",measure);
measure();
