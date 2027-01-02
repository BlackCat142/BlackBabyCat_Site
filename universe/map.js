(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const root=$('universe');
  if(!root || typeof CONFIG==='undefined')return;
  const prefs={...CONFIG.showcase.universe};
  if(['localhost','127.0.0.1'].includes(location.hostname)){
    const q=new URLSearchParams(location.search);
    if(['ice','violet','sunset'].includes(q.get('palette')))prefs.palette=q.get('palette');
    if(q.has('twinkle'))prefs.motion=q.get('twinkle')==='1';
    if(q.has('labels'))prefs.labels=q.get('labels')==='1';
  }
  const index=$('orbitIndex');
  const rows=Array.from(index.querySelectorAll('[data-release]'));
  const byId=new Map(CONFIG.releases.map(r=>[r.slug,r]));
  const songs=rows.map(a=>byId.get(a.dataset.release)).filter(Boolean);
  if(!songs.length || songs.length!==rows.length)return;
  const paths=new Map(rows.map(a=>[a.dataset.release,a.getAttribute('href')]));
  const chart=root.querySelector('.orbit-chart');
  const field=root.querySelector('.orbit-field');
  const starBox=$('orbitStars'),lines=$('orbitLines'),tip=$('orbitTip');
  const years=root.querySelector('.orbit-years');
  const mobileYear=document.createElement('select');
  mobileYear.id='orbitYear';
  mobileYear.setAttribute('aria-label','Созвездия по годам');
  years.after(mobileYear);
  const title=r=>(r.shortTitle||r.title).trim();
  const artist=r=>(r.artistName||'TheWitcheryCat')+(r.feat?' feat. '+r.feat:'');
  const yearOf=r=>String(r.releaseDate||r.year||'').slice(0,4)||'Без даты';
  const groups=Array.from(new Set(songs.map(yearOf)));
  const plural=new Intl.PluralRules('ru');
  function pluralize(n,forms){return n+' '+forms[{one:0,few:1}[plural.select(n)]??2];}
  const dateFormat=new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'long',year:'numeric'});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let selected=byId.get(location.hash.slice(1))||selectPremiere(CONFIG)||byId.get(root.dataset.start)||songs[0];
  let year='',shown=songs,paused=!prefs.motion,buttons=new Map(),coords=[],timer,closeNotice;

  // Стационарная туманность. Текстура строится один раз, анимируются только огни.
  function paintSky() {
    const canvas=chart.querySelector('canvas'),ctx=canvas.getContext('2d');
    if(!ctx)return;
    let seed=1381;
    function rng(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
    const noise=Float32Array.from({length:65536},rng);
    function value(x,y) {
      const a=Math.floor(x),b=Math.floor(y);
      let u=x-a,v=y-b;
      u=u*u*(3-2*u);v=v*v*(3-2*v);
      const i=(a+b*256)&65535;
      return (noise[i]*(1-u)+noise[(i+1)&65535]*u)*(1-v)+(noise[(i+256)&65535]*(1-u)+noise[(i+257)&65535]*u)*v;
    }
    function clouds(x,y){
      let sum=0;
      for(let i=0,a=.56;i<6;i++,a*=.51){sum+=a*value(x,y);const r=x*1.78-y*.94;x=r+23;y=y*2.22+r*.51+17;}
      return sum;
    }
    const w=canvas.width=800,h=canvas.height=550;
    const pic=ctx.createImageData(w,h),pixels=pic.data;
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
      const u=x/w,v=y/h;
      const n=clouds(u*4+5,v*3+20);
      const f=clouds(7*u+n*2,6*v-n*2);
      const band=v-.91+u*.84+(n-.5)*.58+(f-.45)*.25;
      const mist=Math.exp(-band*band*11)*Math.pow(f,2.35);
      const light=mist*(.62+1.5*n);
      const streak=Math.exp(-band*band*148)*f*f;
      const grain=(rng()-.5)*5;
      pixels[i]=11+light*(196-120*u)+n*9+streak*82+grain;
      pixels[i+1]=10+light*(28+104*u)+n*7+streak*68+grain;
      pixels[i+2]=33+light*244+n*16+streak*96+grain;
      pixels[i+3]=255;
    }
    ctx.putImageData(pic,0,0);
    for(let j=0;j<2900;j++){
      const x=w*rng(),y=h*rng(),r=Math.pow(rng(),6);
      ctx.fillStyle=j%4?'#ebdffb':'#82dfff';ctx.globalAlpha=.1+rng()*.65;
      ctx.beginPath();ctx.arc(x,y,.25+r*.72,0,Math.PI*2);ctx.fill();
    }
    const lights=root.querySelector('.orbit-glints');
    for(let j=0;j<35;j++){
      const spark=document.createElement('i');
      spark.style.cssText=`left:${rng()*98}%;top:${rng()*92}%;animation-delay:-${rng()*6}s`;
      lights.append(spark);
    }
  }

  // Первые шесть созвездий имеют узнаваемые силуэты. Новые точки занимают
  // ближайшие свободные места. Все расстояния рассчитываются в пикселях.
  const patterns=[
    [[14,17],[23,8],[6,30],[21,32]],
    [[31,24],[39,10],[48,18],[57,10],[65,23],[56,35],[43,32]],
    [[77,12],[91,21],[84,32],[73,39],[91,48]],
    [[39,55],[54,49],[64,57],[59,69],[69,83],[53,89],[44,76],[32,86]],
    [[9,45],[19,56],[30,45],[24,69],[10,79]],
    [[85,78],[92,65],[76,67],[90,91]]
  ];
  const keys=['#ffdea1','#a9f6ff','#f5aeeb','#cbb7ff','#84e4d2','#ffbe9e'];
  const sq=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
  function arrange(){
    const w=field.clientWidth,h=field.clientHeight;
    if(!w||!h)return;
    tip.hidden=true;
    coords=[];
    const min=Math.min(53,Math.max(31,Math.sqrt(w*h/shown.length)*.56));
    const px=(x,y)=>({x:21+x*(w-42)/100,y:22+y*(h-44)/100});
    const dist=p=>coords.reduce((d,other)=>Math.min(d,sq(p,other)),Infinity);
    function point(base,ordinal){
      if(dist(base)>=min*min)return base;
      let best=base,weight=-Infinity;
      for(let j=1;j<=260;j++){
        const p=px(((j+ordinal)*61.8034)%100,((j+ordinal)*41.42136)%100);
        const d=Math.sqrt(dist(p));
        const score=Math.min(min*1.05,d)*10+Math.min(min*2,d)-Math.sqrt(sq(base,p))*.32;
        if(score>weight){best=p;weight=score;}
      }
      return best;
    }
    lines.replaceChildren();
    starBox.querySelectorAll('.orbit-year-label').forEach(el=>el.remove());
    const edges=[],anchors=[];
    const activeGroups=year?[year]:groups;
    for(const key of activeGroups){
      const groupIndex=groups.indexOf(key), ink=keys[groupIndex%keys.length];
      const set=shown.filter(r=>yearOf(r)===key);
      let seeds=patterns[groupIndex]||[];
      if(year){
        seeds=set.length===1?[[50,50]]:Array.from({length:set.length},(_,i)=>{
          const a=i/(set.length-1);
          return [10+a*80,50+Math.sin(i*2.37+.74)*28];
        });
      }
      const pos=[];
      for(const [i,r] of set.entries()){
        const target=seeds[i]||seeds[0]||[50,50];
        const p=point(px(...target),coords.length);
        const b=buttons.get(r);
        b.style.left=p.x+'px';b.style.top=p.y+'px';
        b.style.setProperty('--ink',ink);
        coords.push({...p,r});
        if(i){
          const prev=i<seeds.length?pos.at(-1):pos.reduce((a,b)=>sq(p,a)<sq(p,b)?a:b);
          edges.push([p,prev,ink]);
        }else anchors.push({p,ink,key,set});
        pos.push(p);
      }
    }
    for(const [a,b,ink] of edges){
      const line=document.createElementNS('http://www.w3.org/2000/svg','line');
      for(const [attr,val] of Object.entries({x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:ink}))line.setAttribute(attr,val);
      lines.append(line);
    }
    let closest=60;
    coords.forEach((a,i)=>{for(const b of coords.slice(i+1))closest=Math.min(closest,Math.sqrt(sq(a,b)));});
    field.style.setProperty('--tap',Math.max(24,Math.min(48,closest*.93))+'px');
    if(prefs.labels){
      const placed=[];
      for(const {p,key,ink,set} of anchors){
        const label=document.createElement('span');label.className='orbit-year-label';
        label.textContent=year&&set.length===1?title(set[0]):key;
        label.style.color=ink;starBox.append(label);
        const half=label.offsetWidth/2;
        const choices=[[0,-32],[0,32],[half+23,0],[-half-23,0],[0,-43],[0,43]];
        const box=choices.map(([x,y])=>({x:Math.max(half,Math.min(w-half,p.x+x)),y:p.y+y})).find(l=>
          l.y>=7 && l.y<=h-7 && [...coords,...placed].every(a=>Math.abs(l.x-a.x)>half+18 || Math.abs(l.y-a.y)>20));
        if(!box){label.remove();continue;}
        placed.push(box);label.style.left=box.x+'px';label.style.top=box.y+'px';
      }
    }
  }

  function drawStars(){
    const fieldHeight=Math.ceil(Math.sqrt(shown.length)*60);
    field.style.minHeight=Math.max(310,fieldHeight)+'px';
    starBox.replaceChildren();buttons.clear();
    for(const [i,r] of shown.entries()){
      const b=document.createElement('button');
      b.type='button';b.className='orbit-star';
      b.dataset.slug=r.slug;b.style.setProperty('--delay',(-i*.37)+'s');
      b.setAttribute('aria-label',title(r)+' · '+yearOf(r));
      b.append(document.createElement('i'));
      b.addEventListener('click',()=>choose(r));
      const hover=()=>{
        tip.textContent=title(r);
        const x=b.offsetLeft,y=b.offsetTop;tip.hidden=false;
        tip.style.left=Math.max(tip.offsetWidth/2+2,Math.min(field.clientWidth-tip.offsetWidth/2-2,x))+'px';
        tip.style.top=(y<54?y+28:y-29-tip.offsetHeight)+'px';
      };
      b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hover();});
      b.addEventListener('pointerleave',()=>{tip.hidden=true;});
      b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))hover();});
      b.addEventListener('blur',()=>{tip.hidden=true;});
      b.addEventListener('keydown',e=>{
        const vector={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
        if(!vector)return;
        e.preventDefault();
        const here=coords.find(p=>p.r===r);
        const cost=p=>{
          const dot=(p.x-here.x)*vector[0]+(p.y-here.y)*vector[1];
          return dot>0?sq(p,here)/dot:Infinity;
        };
        const next=coords.filter(p=>isFinite(cost(p))).sort((a,b)=>cost(a)-cost(b))[0];
        if(next){choose(next.r);buttons.get(next.r).focus({preventScroll:true});}
      });
      buttons.set(r,b);starBox.append(b);
    }
    $('orbitCount').textContent=pluralize(shown.length,['звезда','звезды','звёзд'])+' · '+
      (year?'Созвездие '+year:pluralize(groups.length,['созвездие','созвездия','созвездий']));
    for(const b of years.children)b.setAttribute('aria-pressed',String(b.dataset.year===year));
    mobileYear.value=year;
    for(const id of ['orbitBack','orbitNext','orbitShuffle'])$(id).disabled=shown.length<=1;
    arrange();
  }

  function checkDate(){
    clearTimeout(timer);
    const now=Date.now(),at=releaseAt(selected),soon=at>now;
    const date=selected.releaseDate?dateFormat.format(at):yearOf(selected);
    $('orbitDate').textContent=soon?'Премьера · '+date+' · '+(selected.releaseTime||'00:00')+' МСК':date;
    const a=$('orbitPlay');
    a.href=soon?selected.presaveLink||selected.link:selected.link;
    a.className=soon?'release-presave':'release-listen';
    a.querySelector('span').textContent=soon?'Пре-сейв':'Слушать';
    a.querySelector('i').className=soon?'fas fa-bell':'fas fa-headphones';
    let nearest=Infinity;
    for(const [r,b] of buttons){
      const when=releaseAt(r);
      const future=when>now;
      if(future)nearest=Math.min(nearest,when);
      b.classList.toggle('is-future',future);
      b.setAttribute('aria-label',title(r)+' · '+yearOf(r)+(future?' · Скоро премьера':''));
    }
    if(Number.isFinite(nearest))timer=setTimeout(checkDate,Math.min(nearest-now+15,86400000));
  }
  function choose(r,save=true){
    selected=r;tip.hidden=true;
    for(const [entry,b] of buttons){
      b.setAttribute('aria-pressed',String(r===entry));
      b.tabIndex=entry===r?0:-1;
    }
    for(const row of rows)row.classList.toggle('is-current',row.dataset.release===r.slug);
    $('orbitName').textContent=title(r);
    $('orbitArtist').textContent=artist(r)+(r.duration?' · '+r.duration:'');
    $('orbitCover').src='/'+(r.image||CONFIG.hero.avatar);
    $('orbitCover').alt='Обложка «'+title(r)+'»';
    $('orbitSong').href=$('orbitCoverLink').href=paths.get(r.slug);
    if(save)history.replaceState(null,'',location.pathname+location.search+'#'+r.slug);
    checkDate();
  }
  function changeGroup(key,r){
    year=key;
    shown=year?songs.filter(s=>yearOf(s)===year):songs;
    drawStars();choose(r|| (shown.includes(selected)?selected:shown[0]));
  }
  function jumpTo(r){
    if(!r)return;
    if(!shown.includes(r))changeGroup('',r);else choose(r);
  }
  function step(n) {
    const next=(shown.indexOf(selected)+n+shown.length)%shown.length;
    choose(shown[next]);
  }
  function toggleMotion(){
    const still=paused||reduced.matches;
    root.classList.toggle('is-still',still);
    const toggle=$('orbitMotion');
    toggle.hidden=reduced.matches;
    toggle.title=still?'Включить анимацию':'Остановить анимацию';
    toggle.setAttribute('aria-label',toggle.title);
    toggle.querySelector('path').setAttribute('d',still?'M7 4v16l13-8z':'M8 5v14M16 5v14');
    document.dispatchEvent(new CustomEvent('orbit-motion',{detail:{paused:still}}));
  }
  function start(){
    root.dataset.palette=prefs.palette;
    for(const key of ['',...groups]){
      const b=document.createElement('button');b.type='button';b.dataset.year=key;
      b.textContent=key||'Все годы';b.addEventListener('click',()=>changeGroup(key));years.append(b);
      mobileYear.add(new Option(b.textContent,key));
    }
    mobileYear.onchange=()=>changeGroup(mobileYear.value);
    $('orbitMotion').onclick=()=>{paused=!paused;toggleMotion();};
    reduced.addEventListener('change',toggleMotion);toggleMotion();
    $('orbitBack').onclick=()=>step(-1);
    $('orbitNext').onclick=()=>step(1);
    $('orbitShuffle').onclick=()=>step(1+Math.floor(Math.random()*(shown.length-1)));
    $('orbitShare').onclick=async()=>{
      const url=document.querySelector('link[rel=canonical]').href+'#'+selected.slug;
      try{
        await navigator.clipboard.writeText(url);
        const status=root.querySelector('.orbit-status');status.textContent='Ссылка на звезду скопирована';
        clearTimeout(closeNotice);closeNotice=setTimeout(()=>status.textContent='',2300);
      }catch{window.prompt('Скопируйте ссылку на звезду',url);}
    };
    window.addEventListener('hashchange',()=>jumpTo(byId.get(location.hash.slice(1))));
    window.addEventListener('pageshow',checkDate);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkDate();});
    document.addEventListener('orbit-choose',e=>jumpTo(byId.get(e.detail.slug)));
    for(const row of rows)row.addEventListener('click',e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      jumpTo(byId.get(row.dataset.release));index.open=false;
      buttons.get(selected).focus({preventScroll:true});
      root.querySelector('.orbit-panel').scrollIntoView({block:'start',behavior:'instant'});
    });
    const lower=s=>s.trim().toLowerCase().replaceAll('ё','е');
    $('orbitSearch').oninput=e=>{
      const q=lower(e.target.value);
      rows.forEach((a,i)=>a.hidden=!lower(title(songs[i])+' '+artist(songs[i])+' '+yearOf(songs[i])).includes(q));
      $('orbitNone').hidden=rows.some(a=>!a.hidden);
    };
    for(const el of root.querySelectorAll('.orbit-toolbar,.orbit-panel,.orbit-note,#orbitIndex label'))el.hidden=false;
    index.open=false;
    drawStars();choose(selected,false);
    new ResizeObserver(arrange).observe(field);
    document.fonts.ready.then(arrange);
    requestAnimationFrame(paintSky);
  }
  start();
})();
