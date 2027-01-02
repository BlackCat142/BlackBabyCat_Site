/* Свет и время Норильска. Рисунок сияния декоративный, не прогноз. */
(() => {
  'use strict';
  const hub=document.querySelector('.links-page');
  const sky=document.querySelector('.hub-art, .hero');
  if(!sky || typeof CONFIG==='undefined')return;
  const prefs={...CONFIG.showcase?.sky};
  const params=new URLSearchParams(location.search);
  if(['127.0.0.1','localhost'].includes(location.hostname)){
    if(['off','auto','day','night','aurora','dusk'].includes(params.get('sky')))prefs.mode=params.get('sky');
    if(params.has('motion'))prefs.motion=params.get('motion')==='1';
  }
  const body=document.body;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const paused=()=>!prefs.motion || reduce.matches || navigator.connection?.saveData;
  function astronomicalMode(now){
    if(!window.SunAstro)return 'night';
    const date=new Date(now.getTime()+7*3600000);
    const sun=SunAstro.sunDay(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate());
    const angle=SunAstro.sunElevation(now);
    if(sun.polarDay)return 'day';
    if(sun.polarNight)return angle>-6?'dusk':'aurora';
    return angle>=5?'day':angle>=-6?'dusk':angle<-12?'aurora':'night';
  }

  function mountSky(){
    const canvas=document.createElement('canvas');
    canvas.className='north-lights';
    canvas.setAttribute('aria-hidden','true');
    sky.prepend(canvas);
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    let active=true,frame=0,previous=-Infinity;
    function render(ms){
      const t=ms/1000;
      const w=canvas.width,h=canvas.height;
      ctx.clearRect(0,0,w,h);
      if(body.dataset.sky==='aurora'){
        ctx.globalCompositeOperation='lighter';
        // Два слоя лучей с независимым движением складок.
        for(let i=0;i<2;i++){
          const tint=i?'115,158,255':'69,245,200';
          const glow=ctx.createLinearGradient(0,-h*.46,0,h*.06);
          glow.addColorStop(0,'rgba('+tint+',0)');
          glow.addColorStop(.6,'rgba('+tint+',.16)');
          glow.addColorStop(.86,'rgba('+tint+',.42)');
          glow.addColorStop(.91,'rgba('+tint+',.64)');
          glow.addColorStop(1,'rgba('+tint+',0)');
          ctx.fillStyle=glow;
          for(let x=0;x<w;x+=2){
            const u=x/w,phase=u*7+t*.17+i*3;
            const fold=Math.sin(phase)*.10+Math.sin(u*16-t*.21+i)*.046+Math.sin(u*39+t*.25)*.014;
            const y=h*(.43-i*.08+fold);
            const beam=.64+.16*Math.sin(x*.091+t*.3)+.08*Math.cos(x*.39)+.07*Math.cos(x*.68+t*.48);
            ctx.globalAlpha=beam*(.55+.44*Math.sin(phase-1)**2)*Math.sin(Math.PI*u);
            ctx.setTransform(1,0,-.18+.17*Math.cos(phase),1,x,y);
            ctx.fillRect(0,-h*.46,2.25,h*.52);
          }
        }
        ctx.resetTransform();
        ctx.globalCompositeOperation='source-over';
      }
      if(body.dataset.sky!=='day'){
        for(let i=1;i<90;i++){
          ctx.fillStyle='#f4eaff';
          ctx.globalAlpha=.39+.34*Math.sin(i*7+t*(.4+i%4*.23));
          ctx.beginPath();ctx.arc(((i*137.29)%101)/101*w,((i*71)%113)/113*h*.53,.5+i%6*.14,0,Math.PI*2);ctx.fill();
        }
      }
      ctx.globalAlpha=1;
    }
    function tick(t) {
      if(t-previous>80) {render(t);previous=t;}
      frame=requestAnimationFrame(tick);
    }
    function refresh(){
      cancelAnimationFrame(frame);
      if(document.hidden || !active)return;
      body.dataset.sky=prefs.mode==='auto'?astronomicalMode(new Date()):prefs.mode;
      const w=Math.max(1,Math.min(1250,canvas.clientWidth*1.25));
      const h=Math.max(1,Math.min(750,canvas.clientHeight*1.25));
      if(canvas.width!==Math.floor(w)||canvas.height!==Math.floor(h)){canvas.width=w;canvas.height=h;}
      render(paused()?0:performance.now());
      if(!paused() && body.dataset.sky!=='day')frame=requestAnimationFrame(tick);
    }
    const observer=new IntersectionObserver(([entry])=>{active=entry.isIntersecting;refresh();});
    observer.observe(sky);
    new ResizeObserver(refresh).observe(canvas);
    document.addEventListener('visibilitychange',refresh);
    window.addEventListener('pageshow',refresh);
    reduce.addEventListener('change',refresh);
    if(prefs.mode==='auto')setInterval(refresh,60000);
    refresh();
  }

  if(prefs.mode && prefs.mode!=='off'){
    if(prefs.motion)body.classList.add('north-motion');
    mountSky();
  }
  if(!hub)return;
  const url=document.querySelector('link[rel="canonical"]').href;
  const status=document.getElementById('hubStatus');
  const share=document.getElementById('hubShare');
  const copy=document.getElementById('hubCopy');
  let notice;
  copy.hidden=false;
  copy.addEventListener('click',async()=>{
    try {
      await navigator.clipboard.writeText(url);
      clearTimeout(notice);status.textContent='Ссылка скопирована';
      notice=setTimeout(()=>{status.textContent='';},2600);
    } catch {window.prompt('Скопируйте ссылку',url);}
  });
  if(navigator.share) {
    share.hidden=false;
    share.addEventListener('click',async()=>{
      try {await navigator.share({title:'TheWitcheryCat',url});}
      catch(err){if(err.name!=='AbortError')copy.click();}
    });
  } else {
    copy.append(' Копировать ссылку');
  }
})();
