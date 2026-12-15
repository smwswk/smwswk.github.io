(() => {
  'use strict';
  const bar=document.querySelector('.records');
  if(!bar)return;
  const controls=Array.from(bar.querySelectorAll('button[aria-controls]'));
  const panels=controls.map(b=>document.getElementById(b.getAttribute('aria-controls')));
  if(!controls.length || panels.some(p=>!p))return;
  function select(active) {
    controls.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===active));
      panels[i].hidden=i!==active;
    });
  }
  controls.forEach((button,i)=>{
    button.addEventListener('click',()=>select(i));
    button.addEventListener('keydown',event=>{
      if(!['ArrowRight','ArrowLeft'].includes(event.key))return;
      event.preventDefault();
      const next=(i+(event.key==='ArrowRight'?1:-1)+controls.length)%controls.length;
      controls[next].focus();select(next);
    });
  });
  select(0);
  bar.hidden=false;
})();
