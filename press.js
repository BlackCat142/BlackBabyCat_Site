'use strict';
(() => {
  const root = document.querySelector('.newsroom');
  if (!root) return;
  const stories = new Map([...root.querySelectorAll('[data-story]')].map(article=>[article.dataset.story, article]));
  const plainText = story=>[story.querySelector('.pub-title'),...story.querySelectorAll('.pub-text p')].map(el=>el.textContent).join('\n\n');
  for (const [id,story] of stories) {
    const save=document.createElement('button');
    save.type='button';
    save.textContent='Скачать текст (.txt)';
    save.addEventListener('click',()=>{
      const link=document.createElement('a');
      link.download='TheWitcheryCat-'+id+'.txt';
      link.href=URL.createObjectURL(new Blob(['\uFEFF',plainText(story)],{type:'text/plain;charset=utf-8'}));
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    });
    story.querySelector('.pub-credits').append(save);
  }
  for (const button of root.querySelectorAll('[data-copy]')) {
    button.hidden=false;
    button.addEventListener('click', async()=>{
      const story=button.closest('article');
      const text=button.dataset.copy==='text'
        ? plainText(story)
        : new URL('/press/'+story.dataset.story, location.origin).href;
      try {
        await navigator.clipboard.writeText(text);
        if (!button.dataset.label) button.dataset.label=button.textContent;
        button.textContent='Скопировано ✓';
        setTimeout(()=>button.textContent=button.dataset.label,1800);
      } catch {
        const field=document.createElement('textarea');
        field.readOnly=true; field.value=text;
        field.setAttribute('aria-label','Скопируйте выделенное');
        button.closest('.pub-actions').after(field);
        field.select();
        field.addEventListener('blur',()=>field.remove(),{once:true});
      }
    });
  }
  const list = root.querySelector('.pub-list');
  if (!list) return;
  const [q,source,year,section,clear,empty,back] = ['Query','Source','Year','Section','Clear','Empty','Back'].map(k=>document.getElementById('pub'+k));
  const total = root.querySelector('.pub-total span');
  const reader = root.querySelector('.pub-reader');
  const mobile = matchMedia('(max-width: 850px)');
  const normal = value=>value.toLowerCase().replaceAll('ё','е').replace(/\s+/g,' ');
  const entries = [...list.querySelectorAll('[data-entry]')].map(link=>{
    const {entry:id, source,year,section,terms}=link.dataset, story=stories.get(id);
    const search=normal([id,source,year,section,terms,story.textContent].join(' '));
    return {link,id,story,source,year,section,search};
  });
  let current;
  function show(id, jump) {
    current=entries.find(item=>item.id===id && !item.link.hidden) || entries.find(item=>!item.link.hidden);
    for (const item of entries) {
      item.story.hidden=item!==current;
      if (item===current) item.link.setAttribute('aria-current','true');
      else item.link.removeAttribute('aria-current');
    }
    reader.hidden=!current;
    empty.hidden=!!current;
    if (!current) return;
    const link=current.link;
    const offset=link.offsetTop-list.scrollTop;
    if (offset<0 || offset+link.offsetHeight>list.clientHeight) list.scrollTop=link.offsetTop-20;
    if (jump) {
      current.story.querySelector('.pub-title').focus({preventScroll:true});
      reader.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  function filter(reset=false) {
    if (reset) q.value=source.value=year.value=section.value='';
    const terms=normal(q.value.trim()).split(' ').filter(Boolean);
    let count=0;
    for (const item of entries) {
      item.link.hidden=!!((source.value && item.source!==source.value) || (year.value && item.year!==year.value)
        || (section.value && item.section!==section.value) || !terms.every(t=>item.search.includes(t)));
      if (!item.link.hidden) count++;
    }
    clear.hidden=!(q.value || source.value || section.value || year.value);
    total.textContent=clear.hidden?'Публикаций · '+count:'Найдено '+count+' из '+entries.length;
    list.scrollTop=0;
    show(reset?null:current?.id,false);
    history.replaceState(null,'',location.pathname+(current && !reset?'#'+current.id:''));
  }
  list.addEventListener('click',event=>{
    const a=event.target.closest('a[data-entry]');
    if (!a || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || event.button!==0) return;
    event.preventDefault();
    if (location.hash!=='#'+a.dataset.entry) history.pushState(null,'','#'+a.dataset.entry);
    show(a.dataset.entry,mobile.matches || reader.getBoundingClientRect().top<72);
    if (!mobile.matches && event.detail===0) current.story.querySelector('.pub-title').focus({preventScroll:true});
  });
  function restore() {
    const id=location.hash.slice(1);
    if (entries.some(item=>item.id===id && item.link.hidden)) {
      filter(true);
      history.replaceState(null,'','#'+id);
    }
    show(id,!!id && mobile.matches);
  }
  window.addEventListener('hashchange',restore);
  root.querySelector('.pub-filter').hidden=false;
  for (const input of [q,source,year,section]) input.addEventListener('input',()=>filter());
  clear.addEventListener('click',()=>{filter(true);q.focus();});
  back.hidden=false;
  back.addEventListener('click',()=>{
    current?.link.focus({preventScroll:true});
    root.querySelector('.pub-index').scrollIntoView({block:'start'});
  });
  restore();
})();
