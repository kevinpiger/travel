/* Navigation only: never changes booking or preparation states. */
(() => {
  'use strict';
  let saved;
  try { saved=JSON.parse(localStorage.getItem('hokkaido-daily-reader-v1')); } catch {}
  const returnUrl=new URL('./index.html',location.href);
  if(saved&&Number.isInteger(saved.index)&&saved.index>=0&&saved.index<9){returnUrl.searchParams.set('day',String(saved.index+5));returnUrl.searchParams.set('view',['plan','transport','map','food','weather'].includes(saved.view)?saved.view:'plan');}
  returnUrl.hash='itinerary';
  document.querySelectorAll('.return-day').forEach(a=>a.href=returnUrl.href);
  const authoredIndex=document.querySelector('nav[data-page-index]');
  if(authoredIndex){
    const markSection=()=>{
      let hash=location.hash||'#ticket';
      if(hash==='#reference-1')hash='#ticket';
      if(hash==='#return-connection')hash='#next';
      authoredIndex.querySelectorAll('a').forEach(a=>{if(a.hash===hash)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
    };
    markSection();window.addEventListener('hashchange',markSection);
    window.addEventListener('pageshow',event=>{
      if(event.persisted||!location.hash)return;
      let id;try{id=decodeURIComponent(location.hash.slice(1));}catch{return;}
      const target=document.getElementById(id);
      if(target)requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'}));
    });
  }
  if(document.body.classList.contains('travel-document')){
    const main=document.querySelector('main');if(!main)return;
    if(!authoredIndex){
    const index=document.createElement('nav');index.className='doc-index';index.setAttribute('aria-label','本頁內容');
    let n=0;
    main.querySelectorAll('h2').forEach(h=>{
      if(h.closest('details'))return;
      const target=h.closest('section')||h; if(!target.id)target.id='reference-'+(++n);
      const a=document.createElement('a');a.href='#'+target.id;a.textContent=h.textContent;index.appendChild(a);
    });
    const h1=main.querySelector('h1');if(index.children.length>8){const folder=document.createElement('details');folder.className='doc-index-folder';const summary=document.createElement('summary');summary.textContent='快速跳到本頁內容（'+index.children.length+'項）';folder.append(summary,index);if(h1)h1.insertAdjacentElement('afterend',folder);else main.prepend(folder);}else if(h1)h1.insertAdjacentElement('afterend',index);else main.prepend(index);
    }
    const nav=document.createElement('nav');nav.className='doc-switch tool-switch';nav.setAttribute('aria-label','旅行工具分類');
    [['jr','車票'],['rental','租車'],['luggage','行李'],['sights','景點／門票'],['tax','退稅']].forEach(([p,label])=>{const a=document.createElement('a');a.href='./'+p+'.html';a.textContent=label;if(document.body.dataset.page===p)a.setAttribute('aria-current','page');nav.appendChild(a);});
    const globalNav=document.querySelector('.travel-global');
    if(globalNav)globalNav.insertAdjacentElement('afterend',nav);else document.body.prepend(nav);
    document.body.classList.add('has-tool-switch');
  }
})();
/* Decorative category accents only; itinerary and booking states stay in their source data. */
(() => {
  'use strict';
  const normalize = value => value.replace(/[\s｜|／/・]/g,'').toLowerCase();
  const byName = new Map();
  const source = document.getElementById('candidate-data');
  if(source){
    try {
      Object.values(JSON.parse(source.textContent).items).forEach(item=>{
        const accent=item.category==='food'?'restaurant':/mont-bell|Alpen/i.test(item.name)?'shopping':'sight';
        byName.set(normalize(item.name),accent);
      });
    }catch{}
  }
  function applyAccents(){
    document.querySelectorAll('.candidate-card').forEach(card=>{
      const heading=card.querySelector('h4');if(!heading)return;
      const key=card.dataset.candidateId||'';
      const accent=key.startsWith('food-')?'restaurant':byName.get(normalize(heading.textContent));
      if(accent)card.dataset.accent=accent;
    });
    document.querySelectorAll('#view-plan .timeline-item').forEach(row=>{
      const title=row.querySelector('h4')?.textContent||'';
      const mode=row.querySelector('.tag:not(.must)')?.textContent||'';
      let accent='other';
      if(/住宿|行李/.test(mode))accent='stay';
      else if(/餐食|餐廳/.test(mode))accent='restaurant';
      else if(/JR|列車|地下鐵|巴士|纜車|機場|航班|自駕|轉乘|取車|租車/.test(mode))accent='transport';
      else if(/早餐|午餐|晚餐|Toraya|鮮魚店/.test(title))accent='restaurant';
      else if(/活動|散步|步行|一日遊|神宮|市集|動物園/.test(mode+' '+title))accent='sight';
      row.dataset.accent=accent;
    });
    document.querySelectorAll('#sight-collections tbody tr').forEach(row=>row.dataset.accent='sight');
    document.querySelectorAll('.hotel-card,.day-aside>.aside-note:first-child').forEach(card=>card.dataset.accent='stay');
    document.querySelectorAll('.map-stop-body,.sight-ticket').forEach(card=>card.dataset.accent='sight');
    if(document.body.dataset.page==='sights')document.querySelectorAll('main article.card[id],main section#tenguyama').forEach(card=>card.dataset.accent='sight');
  }
  applyAccents();
  window.addEventListener('hokkaido-day-change',()=>queueMicrotask(applyAccents));
})();

/* Home-page detail links open the separate library; stored daily context is retained. */
(() => {
  const source=document.getElementById('library-anchor-data');if(!source)return;
  const ids=new Set(JSON.parse(source.textContent));
  function updateResourceLinks(){
    document.querySelectorAll('a[href^="#"]').forEach(link=>{
      let id;try{id=decodeURIComponent(link.hash.slice(1));}catch{return;}
      if(!ids.has(id))return;
      link.href='./resources.html#'+encodeURIComponent(id);link.removeAttribute('target');link.rel='noopener noreferrer';
    });
  }
  updateResourceLinks();
  window.addEventListener('hokkaido-day-change',()=>queueMicrotask(updateResourceLinks));
})();

/* A deliberate one-finger swipe changes the day through the existing date tabs. */
(() => {
  'use strict';
  const itinerary=document.getElementById('itinerary');
  const overview=document.getElementById('daily-overview');
  if(!itinerary||!overview||document.body.classList.contains('resource-library'))return;
  const mobile=matchMedia('(max-width:680px)');
  const hint=document.createElement('p');
  hint.className='daily-swipe-hint';
  hint.textContent='← 左右滑動切換日期 →';
  overview.before(hint);
  let start;
  function reservedTarget(target){
    if(!(target instanceof Element)||target.closest('a,button,input,select,textarea,label,summary,iframe,[contenteditable],.day-toolbar,.day-controls'))return true;
    for(let el=target;el&&el!==itinerary;el=el.parentElement){
      if(/auto|scroll/.test(getComputedStyle(el).overflowX)&&el.scrollWidth>el.clientWidth+1)return true;
    }
    return false;
  }
  itinerary.addEventListener('touchstart',event=>{
    start=undefined;
    if(!mobile.matches||event.touches.length!==1||reservedTarget(event.target))return;
    const touch=event.touches[0];
    // Leave the phone's edge gestures available for browser back/forward.
    if(touch.clientX<24||touch.clientX>innerWidth-24)return;
    start={id:touch.identifier,x:touch.clientX,y:touch.clientY,time:event.timeStamp};
  },{passive:true});
  itinerary.addEventListener('touchmove',event=>{
    if(!start)return;
    if(event.touches.length!==1){start=undefined;return;}
    const touch=event.touches[0];
    const dx=Math.abs(touch.clientX-start.x),dy=Math.abs(touch.clientY-start.y);
    if(touch.identifier!==start.id||(dy>12&&dy>dx*1.15))start=undefined;
  },{passive:true});
  itinerary.addEventListener('touchcancel',()=>{start=undefined;},{passive:true});
  itinerary.addEventListener('touchend',event=>{
    const gesture=start;start=undefined;
    if(!gesture||!mobile.matches||event.touches.length||document.getSelection()?.isCollapsed===false)return;
    const touch=Array.from(event.changedTouches).find(t=>t.identifier===gesture.id);
    if(!touch)return;
    const dx=touch.clientX-gesture.x,dy=Math.abs(touch.clientY-gesture.y);
    if(event.timeStamp-gesture.time>800||Math.abs(dx)<64||dy>40||Math.abs(dx)<dy*1.8)return;
    const tabs=Array.from(document.querySelectorAll('#date-tabs [role="tab"]'));
    const index=tabs.findIndex(tab=>tab.getAttribute('aria-selected')==='true');
    const next=index+(dx<0?1:-1);
    if(index<0||next<0||next>=tabs.length)return;
    tabs[next].click();
  },{passive:true});
})();
