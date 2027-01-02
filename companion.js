(() => {
  'use strict';
  if (typeof CONFIG==='undefined')return;
  const opt={...CONFIG.showcase?.sky};
  if(['localhost','127.0.0.1'].includes(location.hostname)){
    const q=new URLSearchParams(location.search);
    for(const key of ['cat','walk','paws','outfits','motion'])if(q.has(key))opt[key]=q.get(key)==='1';
    if(q.has('sky'))opt.mode=q.get('sky');
  }
  if(!opt.cat || opt.mode==='off')return;
  const rail=document.createElement('div');
  rail.className='cat-rail';
  const orbit=document.querySelector('.orbit-rail');
  const disco=document.querySelector('.disco-sky');
  const badge=document.querySelector('.hero-badge,.hub-feature');
  if(orbit||disco)(orbit||disco).append(rail);
  else if(badge)badge.before(rail);else return;

  // Вся фигура собрана из отдельных контуров, включая четыре лапы в цикле шага.
  rail.innerHTML=`
  <div class="cat-walk" data-action="sit">
    <button type="button" class="north-cat" aria-label="Чёрный кот. Выбрать трек и поиграть" aria-expanded="false" aria-controls="catBubble" title="Поиграть с котом">
      <svg class="cat-drawing" viewBox="0 0 124 109" aria-hidden="true">
        <defs>
          <linearGradient id="fur" x1=".24" y1="0" x2=".74" y2="1"><stop stop-color="#393452"/><stop offset=".43" stop-color="#17152b"/><stop offset=".91" stop-color="#090818"/></linearGradient>
          <linearGradient id="eyes" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#66e3c6"/><stop offset="1" stop-color="#e9ffad"/></linearGradient>
        </defs>
        <ellipse cx="58" cy="103" rx="49" ry="4" fill="#07051a" opacity=".52"/>
        <g class="cat-facing">
          <g class="cat-awake">
            <g class="cat-tail">
              <path d="M45 92C4 110 1 54 19 58Q28 59 25 68" stroke="#bbabdf" stroke-width="14" fill="none" stroke-linecap="round"/>
              <path d="M45 92C4 110 1 54 19 58Q28 59 25 68" stroke="#141129" stroke-width="11" fill="none" stroke-linecap="round"/>
              <path d="M10 67q4-16 15-4l-5 3z" fill="#393154"/>
            </g>
            <g class="cat-stride">
              <path class="leg leg-back far" d="M39 73l1 26q9 5 15 1l-4-6 2-20" />
              <path class="leg leg-front far" d="M70 73l1 26q9 5 15 1l-4-6 2-20" />
              <path d="M37 89Q22 67 44 63Q62 62 73 60Q94 67 88 86Q63 85 37 89Z" class="fur"/>
              <path class="leg leg-back near" d="M34 75q-1 9 2 14l-3 12q8 3 15 0l-4-5 5-18" />
              <path class="leg leg-front near" d="M69 75q-1 9 2 14l-3 12q8 3 15 0l-4-5 3-18" />
            </g>
            <g class="cat-sitting">
              <path class="fur" d="M47 58Q31 80 35 95Q34 102 49 101H79Q92 101 84 78L75 57Z"/>
              <path d="M58 76L55 95Q45 102 55 102H63L65 82M70 82L71 102H80Q86 100 78 95L76 78" stroke="#7f709f" stroke-width="1.5" fill="#0f0c20"/>
              <path d="M53 69q9 5 20-1l-5 10-2-4-5 7z" fill="#413951"/>
            </g>
          </g>
          <g class="cat-dream">
            <path class="fur" d="M18 90C15 58 70 54 90 76Q110 103 82 101H37Q18 104 18 90Z"/>
            <path d="M28 88Q24 99 53 97L89 97" fill="none" stroke="#9486bb" stroke-width="12" stroke-linecap="round"/>
            <path d="M28 88Q24 99 53 97L89 97" fill="none" stroke="#131124" stroke-width="10" stroke-linecap="round"/>
          </g>
          <g class="cat-neck"><g class="cat-head">
            <path d="M45 59Q57 66 79 59L81 67Q58 73 45 65Z" fill="#9564cd"/>
            <circle cx="64" cy="70" r="4.5" fill="#ffc963" stroke="#77411d"/>
            <path class="fur" d="M34 51Q31 45 35 37L33 15Q33 11 37 13L52 25Q62 22 72 25L89 12Q92 11 92 17L90 36Q95 43 91 51L94 53L88 55L90 57Q84 66 63 66Q42 67 35 57L31 56L34 53L30 51Z"/>
            <path d="M38 20L40 34L48 28ZM87 20L84 34L77 28Z" fill="#c588b4"/>
            <path d="M36 44Q42 27 63 28Q84 26 90 47Q86 62 61 64Q41 64 36 44" fill="#100e21" opacity=".68"/>
            <g class="cat-stare">
              <g fill="url(#eyes)"><ellipse cx="49" cy="46" rx="7.5" ry="8.4"/><ellipse cx="76" cy="46" rx="7.5" ry="8.4"/></g>
              <g class="cat-pupils" fill="#070711">
                <ellipse cx="49" cy="46" rx="3.9" ry="7"/><ellipse cx="76" cy="46" rx="3.9" ry="7"/>
                <g fill="white"><circle cx="51" cy="42.5" r="1.65"/><circle cx="78" cy="42.5" r="1.65"/></g>
              </g>
            </g>
            <g class="cat-shut" fill="none" stroke="#ead5f8" stroke-width="2.1" stroke-linecap="round"><path d="M42 46q7 7 14 0m13 0q7 7 14 0"/></g>
            <path d="M59 53Q63 51 66 53L63 56Z" fill="#efb4cf"/>
            <path d="M63 56q-3 5-6 1m6-1q3 5 6 1" stroke="#d4abcd" stroke-width="1.5" stroke-linecap="round" fill="none"/>
            <path d="M40 53L25 50M41 56L25 58M85 53L101 50M85 56L101 58" fill="none" stroke="#eee1fc" stroke-width="1.3" stroke-linecap="round"/>
            <path class="cat-tongue" d="M59 58Q61 71 66 58" fill="#ff7c9c"/>
            <g class="cat-accessory"></g>
          </g></g>
          <g class="cat-wash"><path class="fur" d="M51 91Q40 74 49 60Q53 53 60 61Q65 64 59 71L61 90Z"/><ellipse cx="54" cy="64" rx="4.5" ry="3.5" fill="#b77691"/></g>
        </g>
        <g class="sleep-marks" fill="#d4c1ff" font-size="17" font-weight="bold"><text x="88" y="49">z</text><text x="100" y="37">Z</text></g>
      </svg>
    </button>
  </div>
  <div id="catBubble" hidden>
    <div class="cat-caption"><strong aria-live="polite">Мой выбор</strong><button type="button" class="cat-close" aria-label="Закрыть подсказку">×</button></div>
    <a class="cat-choice"></a>
    <div class="cat-treats">
      <button type="button" data-pet>♡ Погладить</button><button type="button" data-sleep>Уложить спать</button>
    </div>
  </div>`;

  const accessories={
    winter:'<path fill="#c9365d" d="M36 29Q49 -7 91 13L96 22Q77 14 77 30Z"/><path d="M37 29Q60 22 83 29" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/><circle cx="96" cy="22" r="6" fill="#fff"/>',
    love:'<path fill="#ff6baf" d="M62 29L51 17Q48 5 62 12Q76 5 73 17Z"/>',
    spring:'<g fill="#ffade0"><circle cx="42" cy="26" r="5"/><circle cx="47" cy="21" r="5"/><circle cx="52" cy="26" r="5"/><circle cx="47" cy="31" r="5"/></g><circle cx="47" cy="26" r="4" fill="#ffd086"/>',
    space:'<circle cx="62" cy="40" r="37" fill="#70caff19" stroke="#a6eaff" stroke-width="3"/><path d="M67 9Q82 11 90 25" fill="none" stroke="#fff" stroke-width="3"/>',
    music:'<path d="M31 45Q30 3 62 6Q96 3 94 45" fill="none" stroke="#cfabff" stroke-width="6"/><rect x="24" y="35" width="12" height="23" rx="6" fill="#a889fb"/><rect x="89" y="35" width="12" height="23" rx="6" fill="#a889fb"/>',
    halloween:'<path d="M37 30L54 1L74 9L65 11L81 30Z" fill="#48316f" stroke="#e5abff"/><path d="M44 22H75" stroke="#ff992e" stroke-width="5"/><path d="M32 30H89" stroke="#7652b4" stroke-width="7" stroke-linecap="round"/>'
  };

  const find=sel=>rail.querySelector(sel);
  const pet=find('.cat-walk'),button=find('.north-cat'),bubble=find('#catBubble'),choice=find('.cat-choice');
  const caption=find('.cat-caption strong');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let x=0,width=0,view=true,hovered=false,sleeping=false,cycle=0,poseTimer,stepFrame,petTimer,lastPrint=0,affection=0;
  let previousTrack;
  let resting=!!document.querySelector('.universe.is-still');
  const moving=()=>opt.motion&&!reduced.matches&&!resting;
  const available=()=>moving() && view && !document.hidden && !hovered && !button.matches(':focus-visible') && !sleeping && bubble.hidden;
  const setPose=pose=>pet.dataset.action=pose;
  function position(at){
    x=Math.max(0,Math.min(width,at));
    pet.style.left=x+'px';
    if(!bubble.hidden){
      bubble.style.left=Math.max(0,Math.min(rail.clientWidth-bubble.offsetWidth,x+(pet.offsetWidth-bubble.offsetWidth)/2))+'px';
    }
  }
  function resize(){
    const fraction=width?x/width:(orbit ? .25 : disco ? .58 : .73);
    width=Math.max(0,rail.clientWidth-pet.offsetWidth);
    position(width*fraction);
  }
  function dress(){
    const key=document.body.dataset.holiday;
    find('.cat-accessory').innerHTML=opt.outfits&&Object.hasOwn(accessories,key)?accessories[key]:'';
    const hour=new Date(Date.now()+7*3600000).getUTCHours();
    rail.classList.toggle('cat-night',hour<7||hour>=20||document.body.dataset.sky==='aurora');
  }
  function print(){
    if(!opt.paws || !moving())return;
    const paw=document.createElement('i');
    paw.className='cat-print';
    paw.style.left=(x+pet.offsetWidth*.44)+'px';
    paw.style.bottom=(2+Math.random()*7)+'px';
    paw.style.rotate=pet.dataset.facing==='left'?'-76deg':'76deg';
    rail.append(paw);setTimeout(()=>paw.remove(),2500);
  }
  function stop(){
    cancelAnimationFrame(stepFrame);clearTimeout(poseTimer);clearTimeout(petTimer);
  }
  function plan(delay=3800){
    stop();
    setPose(sleeping?'sleep':'sit');
    rail.classList.toggle('cat-moving',moving()&&view&&!document.hidden);
    if(available())poseTimer=setTimeout(act,delay);
  }
  function walk(){
    const side=x>width/2?-1:1;
    pet.dataset.facing=side<0?'left':'right';
    const from=x,target=side>0?width*(.74+Math.random()*.23):width*(.04+Math.random()*.21);
    const start=performance.now(),time=Math.min(8000,Math.max(1600,Math.abs(target-from)*11));
    lastPrint=x;setPose('walk');
    const tick=now=>{
      if(!available())return plan();
      const t=Math.min(1,(now-start)/time);
      position(from+(target-from)*t);
      if(Math.abs(x-lastPrint)>38){print();lastPrint=x;}
      if(t<1)stepFrame=requestAnimationFrame(tick);else plan(3100);
    };
    stepFrame=requestAnimationFrame(tick);
  }
  function act(){
    if(!available())return;
    const next=['walk','wash','walk','sleep'][cycle++%4];
    if(next==='walk' && opt.walk && width>50)return walk();
    if(next==='walk')return plan(1600);
    setPose(next);
    poseTimer=setTimeout(()=>plan(2300),next==='sleep'?7700:3600);
  }
  function watch(e){
    if(!moving()||!view||e.pointerType!=='mouse')return;
    const rect=button.getBoundingClientRect(),mirror=pet.dataset.facing==='left'&&pet.dataset.action==='walk'?-1:1;
    const px=Math.max(-1,Math.min(1,(e.clientX-rect.left-rect.width/2)/130))*mirror;
    const py=Math.max(-1,Math.min(1,(e.clientY-rect.top-rect.height/2)/160));
    pet.style.setProperty('--eye-x',(px*2.5)+'px');
    pet.style.setProperty('--eye-y',(py*1.25)+'px');
    pet.style.setProperty('--tilt',(px*6)+'deg');
  }
  function pick(){
    const current=orbit?location.hash.slice(1)||document.querySelector('.orbit-star[aria-pressed=true]')?.dataset.slug:null;
    let list=CONFIG.releases.filter(r=>r.slug && (!r.releaseDate || releaseAt(r)<=Date.now()));
    if(list.length>1)list=list.filter(r=>r.slug!==current);
    if(list.length>1)list=list.filter(r=>r!==previousTrack);
    const track=list[Math.floor(Math.random()*list.length)];
    previousTrack=track;
    choice.textContent=track?'«'+(track.shortTitle||track.title).trim()+'» →':'Дискография →';
    choice.href=!track?'/discography':orbit?'#'+track.slug:'/releases/'+track.slug+(track.slug==='psiholog'?'/':'');
    choice.onclick=e=>{
      if(orbit && track && !e.ctrlKey && !e.metaKey){
        e.preventDefault();
        document.dispatchEvent(new CustomEvent('orbit-choose',{detail:{slug:track.slug}}));
      }
      close();
    };
  }
  function close(){
    bubble.hidden=true;button.setAttribute('aria-expanded','false');
    affection=0;
    if(bubble.contains(document.activeElement))button.focus({preventScroll:true});
    plan();
  }
  button.onclick=()=>{
    if(!bubble.hidden)return close();
    const sleepy=sleeping||pet.dataset.action==='sleep';
    sleeping=false;stop();setPose('sit');
    caption.textContent=sleepy?'Мур… Я проснулся!':'Кот выбрал трек';
    pick();bubble.hidden=false;button.setAttribute('aria-expanded','true');position(x);
  };
  find('.cat-close').onclick=close;
  find('[data-sleep]').onclick=()=>{sleeping=true;close();};
  find('[data-pet]').onclick=()=>{
    affection++;
    const secret=affection%3===0;
    caption.textContent=secret?'✦ Кот доверяет тебе!':affection%3===1?'Мур-р-р…':'Ещё разок?';
    if(secret)pick();
    if(!moving())return;
    clearTimeout(petTimer);setPose('happy');
    petTimer=setTimeout(()=>setPose('sit'),1400);
    for(let i=0;i<(secret?9:1);i++){
      const heart=document.createElement('span');heart.className='cat-heart';heart.setAttribute('aria-hidden','true');
      heart.textContent=secret&&i%2?'✦':'♥';
      heart.style.setProperty('--drift',(secret?i*10-40:0)+'px');
      heart.style.animationDelay=i*.05+'s';
      pet.append(heart);setTimeout(()=>heart.remove(),2200);
    }
  };
  button.addEventListener('pointerenter',e=>{
    if(e.pointerType!=='mouse')return;
    hovered=true;plan();watch(e);
  });
  button.addEventListener('pointerleave',()=>{hovered=false;if(bubble.hidden)plan(2000);});
  button.addEventListener('focus',()=>plan());
  button.addEventListener('blur',()=>{if(bubble.hidden)plan();});
  document.addEventListener('pointermove',watch,{passive:true});
  document.addEventListener('pointerdown',e=>{if(!bubble.hidden&&!rail.contains(e.target))close();});
  document.addEventListener('focusin',e=>{if(!bubble.hidden&&!rail.contains(e.target))close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!bubble.hidden)close();});
  document.addEventListener('orbit-motion',e=>{resting=e.detail.paused;plan();});
  document.addEventListener('visibilitychange',()=>{dress();plan();});
  reduced.addEventListener('change',()=>plan());
  new MutationObserver(dress).observe(document.body,{attributes:true,attributeFilter:['data-holiday','data-sky']});
  setInterval(dress,60000);
  new ResizeObserver(resize).observe(rail);
  new IntersectionObserver(([e])=>{view=e.isIntersecting;if(!view && !bubble.hidden)close();plan();}).observe(rail);
  resize();dress();plan();
})();
