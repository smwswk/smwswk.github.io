(() => {
  "use strict";
  const $=(s,el=document)=>el.querySelector(s);
  const all=(s,el=document)=>Array.from(el.querySelectorAll(s));
  const two=n=>String(n).padStart(2,'0');
  // The lower project cards can be more than a screen away on phones.
  // Keep their fixed space and request the image when the card approaches.
  const delayed=all('template[data-near]');
  function revealImage(t){
    t.nextElementSibling?.remove();
    t.replaceWith(t.content);
  }
  if(delayed.length&&'IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting)continue;
        observer.unobserve(entry.target);
        revealImage($('template[data-near]',entry.target));
      }
    },{rootMargin:'360px 0px'});
    delayed.forEach(t=>observer.observe(t.parentElement));
  }else delayed.forEach(revealImage);
  const format=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  function updateTime(){
    const time=$('#time');
    time.textContent=format.format(new Date());
    const [h,m]=time.textContent.split(':').map(Number);
    time.dateTime=time.textContent;
    $('.dial').style.cssText='--min:'+m*6+'deg;--hr:'+(h*30+m/2)+'deg';
  }
  updateTime();
  setInterval(updateTime,15000);
  const burger=$('.burger'),nav=$('#nav');
  function menu(open){
    burger.setAttribute('aria-expanded',String(open));
    nav.classList.toggle('show',open);
  }
  burger.addEventListener('click',()=>menu(!nav.classList.contains('show')));
  document.addEventListener('click',e=>{if(!burger.contains(e.target))menu(false)});
  const search=$('#lookup'),q=$('#query'),hits=$('#hits'),loupe=$('#loupe');
  const entries=window.studioIndex||[];
  const norm=s=>s.toLowerCase().replace(/[\s《》·，。\-｜:]/g,'');
  function results(){
    const target=norm(q.value);
    const list=target?entries.filter(([type,name,url,tags])=>norm([type,name,tags].join('')).includes(target)):entries.slice(0,8);
    hits.replaceChildren();
    $('#found').textContent=!target?'从这里开始':list.length?'找到 '+list.length+' 项':'没有找到。试试「摄影」「手表」或「AI」。';
    for(const [type,title,url] of list){
      const item=document.createElement('a'),typeTag=document.createElement('small'),label=document.createElement('span');
      label.textContent=title;
      typeTag.textContent=type;
      item.href=url;
      item.append(typeTag,label,url.startsWith('https:')?'↗':'→');
      hits.append(item);
    }
    hits.scrollTop=0;
  }
  function look(){
    if(loupe.open)loupe.close();
    menu(false);q.value='';results();search.showModal();q.focus();
  }
  $('[data-search]').addEventListener('click',look);
  hits.addEventListener('click',e=>{if(e.target.closest('a'))search.close()});
  q.addEventListener('input',results);
  q.addEventListener('keydown',e=>{
    if(e.isComposing)return;
    if(e.key==='Enter')$('a',hits)?.click();
    if(e.key==='ArrowDown'){e.preventDefault();$('a',hits)?.focus()}
  });
  hits.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();
      const a=e.target.closest('a');
      (e.key==='ArrowDown'?a.nextElementSibling||a:a.previousElementSibling||q).focus();
    }
  });
  all('dialog').forEach(d=>{
    $('[data-close]',d).addEventListener('click',()=>d.close());
    d.addEventListener('click',e=>{
      if(e.target!==d)return;
      const r=d.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom||d===loupe)d.close();
    });
  });
  document.addEventListener('keydown',e=>{
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();look();return}
    if(e.key==='Escape'&&nav.classList.contains('show')){menu(false);burger.focus()}
    if(e.key==='/'&&!search.open&&!e.target.closest('input,textarea,[contenteditable]')){e.preventDefault();look()}
  });
  function paging(container,area,change){
    all('button[data-turn]',container).forEach(b=>b.addEventListener('click',()=>change(Number(b.dataset.turn))));
    container.addEventListener('keydown',e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();change(e.key==='ArrowRight'?1:-1)}
    });
    let start=null,until=0;
    area.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
    area.addEventListener('touchend',e=>{
      if(!start||e.touches.length)return;
      const end=e.changedTouches[0],dx=start.clientX-end.clientX;
      if(Math.abs(dx)>47&&Math.abs(dx)>Math.abs(end.clientY-start.clientY)*1.6){
        change(Math.sign(dx));until=Date.now()+350;
      }
      start=null;
    },{passive:true});
    area.addEventListener('click',e=>{if(Date.now()<until)e.preventDefault()},true);
  }
  const folio=$('#folio');
  if(folio){
    const slides=all('.slide',folio),credit=$('.credit',folio);
    let current=0;
    paging(folio,$('.slides',folio),dir=>{
      const prior=slides[current];
      current=(current+slides.length+dir)%slides.length;
      const slide=slides[current];
      prior.hidden=true;
      slide.hidden=false;
      if(document.activeElement===prior)slide.focus({preventScroll:true});
      credit.href=slide.href;
      $('b',credit).textContent=slide.dataset.name;
      $('span',credit).textContent=slide.dataset.note;
      $('.pager strong',folio).textContent=two(current+1);
      if(!matchMedia('(prefers-reduced-motion:reduce)').matches)slide.animate([{opacity:.7},{opacity:1}],{duration:250});
    });
  }
  let active=[],frame=0;
  function display(dir){
    frame=(frame+dir+active.length)%active.length;
    const a=active[frame],img=$('img',loupe);
    const preview=$('img',a);
    img.alt=preview.alt;
    const small=preview.currentSrc||preview.src;
    if(small)img.src=small;
    else img.removeAttribute('src');
    const full=new Image();
    full.onload=()=>{
      if(loupe.open&&active[frame]===a)img.src=full.src;
    };
    if(!window.studioImages?.original(full,a.href))full.src=a.href;
    $('figcaption',loupe).textContent=two(frame+1)+' / '+two(active.length)+'　'+(a.dataset.note||img.alt);
    all('[data-turn]',loupe).forEach(b=>b.hidden=active.length<=1);
  }
  paging(loupe,$('img',loupe),display);
  all('.gallery a[data-photo]').forEach(a=>a.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    active=all('.gallery a[data-photo]').filter(el=>!el.closest('[hidden]'));
    frame=active.indexOf(a);
    display(0);loupe.showModal();
  }));
  const gallery=$('[data-gallery]');
  const toggle=$('[data-layout]');
  toggle?.addEventListener('click',()=>{
    const large=gallery.classList.toggle('large');
    for(const link of all('a[data-photo]',gallery)){
      const img=$('img',link);
      if(window.studioImages?.layout(img,link.href,large))continue;
      if(!img.dataset.gridSrc){
        img.dataset.gridSrc=img.getAttribute('src');
        img.dataset.gridChoices=img.getAttribute('srcset')||'';
      }
      if(large){
        img.src=link.href;
        img.removeAttribute('srcset');
      }else{
        if(img.dataset.gridChoices)img.srcset=img.dataset.gridChoices;
        img.setAttribute('src',img.dataset.gridSrc);
      }
    }
    toggle.setAttribute('aria-pressed',String(large));
    toggle.textContent=large?'切回网格':'逐幅展开';
  });
  const facets=$('.facets');
  if(facets){
    const opts=all('[data-filter]',facets),items=all('[data-category]');
    function select(){
      const val=location.hash.slice(1),opt=opts.find(el=>el.dataset.filter===val)||opts[0];
      for(const el of opts)el.setAttribute('aria-pressed',String(el===opt));
      for(const item of items)item.hidden=opt!==opts[0]&&item.dataset.category!==opt.dataset.filter;
      $('.count',facets).textContent=items.filter(x=>!x.hidden).length+' 项';
    }
    for(const el of opts)el.addEventListener('click',()=>{
      history.replaceState(null,'','#'+el.dataset.filter);select();
    });
    window.addEventListener('hashchange',select);select();
  }
  const edit=$('#sequence');
  if(edit)all('.mode button',edit).forEach(button=>button.addEventListener('click',()=>{
    const n=Number(button.dataset.edit);
    const imgs=all('img',edit);
    imgs[1].hidden=n===1;
    imgs[1].style.order=n===2?3:0;
    imgs[2].style.order=2;
    all('button',edit).forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    all('p',edit).forEach((p,i)=>p.hidden=i!==n);
  }));
})();
