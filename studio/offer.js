(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const draft = el('draft');
  const copy = document.querySelector('[data-copy]');
  const status = document.querySelector('.ticket [role=status]');
  const shop = Boolean(el('device'));
  const initial = draft.value;
  function update() {
    if (shop) {
      draft.value = '你好，我想购买播客 AI 后期套件 v1.0.0，1 份 199 元。录制场景是' +
        el('usecase').value + '。电脑环境为「' + el('device').value + '」。请先确认适用性、付款和人工交付方式。';
    } else {
      const prefix = '你好，想了解' + el('format').value + '，参与人数' + el('size').value + '。';
      const body = draft.value === initial ? initial.slice(initial.indexOf('我们希望')) :
        draft.value.replace(/^你好，想了解[^。]+。/,'');
      draft.value = prefix + body;
    }
    status.textContent = '';
  }
  document.querySelectorAll('.ticket select').forEach(s => s.addEventListener('change',update));
  draft.addEventListener('input',()=>{status.textContent='';});
  update();
  copy.hidden=false;
  copy.addEventListener('click',async () => {
    if (!draft.value.trim()) {status.textContent='请先填写需求。';draft.focus();return;}
    try {
      await navigator.clipboard.writeText(draft.value);
      status.textContent='已复制。请到 B 站主页点「发消息」，粘贴并发送。';
    } catch {
      draft.focus();
      draft.select();
      draft.setSelectionRange(0,draft.value.length);
      status.textContent='请长按选中的文字手动复制，再到 B 站发送。';
    }
  });
  if (shop) {
    // Two windows at 200 SVG units per second. Same transient, different device clocks.
    function wave(lagStart, lagEnd) {
      const bars=[];
      for(const offset of [0,279]) {
        const x0=69+(offset ? lagEnd : lagStart)*.2;
        const y=57;
        for(let x=3;x<260;x+=4) {
          const t=(x-x0)/4;
          const pulse=Math.exp(-Math.abs(t)*.26)*40+
            Math.exp(-Math.abs(t-9)*.26)*18+Math.exp(-Math.abs(t+8)*.5)*14;
          const height=Math.round(1.5+pulse*(.76+.24*Math.cos(2*t)));
          bars.push('M'+(x+offset)+' '+(y-height)+'v'+2*height);
        }
      }
      return bars.join('');
    }
    const modes=[
      [420,600,'嘉宾轨开头晚了 420 毫秒，到结尾晚了 600 毫秒。'],
      [0,180,'整轨前移 420 毫秒。开头合上了，半小时后仍慢 180 毫秒。'],
      [0,0,'把 1800.18 秒等比校正为 1800 秒。两端对齐，再到中段抽听，检查有没有中断。']
    ];
    el('signal').setAttribute('d',wave(0,0));
    el('take').setAttribute('transform','translate(0 100)');
    const buttons=document.querySelectorAll('[data-mode]');
    function draw(n) {
      const [start,end,note]=modes[n];
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed', String(i===n)));
      el('take').setAttribute('d',wave(start,end));
      el('result').textContent=note;
    }
    buttons.forEach((btn,i)=>btn.addEventListener('click',()=>draw(i)));
    draw(0);
    document.querySelector('.switches').hidden=false;
  } else {
    const audit=el('audit');
    audit.hidden=false;
    audit.setAttribute('aria-expanded','false');
    audit.setAttribute('aria-controls','report');
    audit.addEventListener('click',()=>{
      const report=el('report');
      const show=audit.getAttribute('aria-expanded')!=='true';
      report.replaceChildren();
      audit.textContent=show?'收起核对结果':'双向核对清单';
      audit.setAttribute('aria-expanded',String(show));
      const [a,b]=[...document.querySelectorAll('.sheets tbody')].map((body,index)=>{
        const rows=new Map();
        [...body.rows].forEach((row,i)=>{
          row.classList.remove('flag');
          const [key,name,count]=[...row.cells].map(c=>c.textContent);
          rows.set(key,{name,count,row,source:(index?'B':'A')+' 第 '+(i+1)+' 行'});
        });
        return rows;
      });
      if(!show)return;
      for(const k of new Set([...a.keys(),...b.keys()])) {
        const x=a.get(k),y=b.get(k);
        if (x && y && x.name===y.name && x.count===y.count)continue;
        const diff=document.createElement('p');
        for(const data of [x,y])if(data)data.row.classList.add('flag');
        diff.textContent=k+' '+(x||y).name+'　'+(x&&y?
          x.source+'为 '+x.count+' 本，'+y.source+'为 '+y.count+' 本，需确认。':
          '仅见于 '+(x||y).source+'，请核对是否漏列。');
        report.append(diff);
      }
    });
  }
})();
