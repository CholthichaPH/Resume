(() => {
'use strict';
const $ = (s, node = document) => node.querySelector(s);
const $$ = (s, node = document) => Array.from(node.querySelectorAll(s));
const menu=$('#menu'), toggle=$('.menu-toggle');
const navItems=$$('a',menu);
const anchors=navItems.map(item=>$(item.hash));
const work=$('#work');
const thumbIcon='<span class="zoom-icon"><svg class="icon" aria-hidden="true"><use href="#expand"/></svg></span>';

function setMenu(show) {
  menu.classList.toggle('open',show);
  toggle.setAttribute('aria-expanded',String(show));
  toggle.setAttribute('aria-label',show?'ปิดเมนู':'เปิดเมนู');
}
toggle.addEventListener('click',()=>setMenu(!menu.classList.contains('open')));
document.addEventListener('click',e=>{
  if(!toggle.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && menu.classList.contains('open')){
    setMenu(false); toggle.focus();
  }
});
function markSection() {
  const threshold=$('header').offsetHeight+window.innerHeight*.22;
  let active=anchors.findLastIndex(el=>el.getBoundingClientRect().top<=threshold);
  if(window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-2) active=-1;
  navItems.forEach((link,i)=>{
    if(i===active) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
let queued=false;
window.addEventListener('scroll',()=>{
  if(!queued) requestAnimationFrame(()=>{markSection();queued=false;});
  queued=true;
},{passive:true});
window.addEventListener('resize',()=>{if(window.innerWidth>760)setMenu(false);markSection();});
markSection();

const grid=$('#projects'), query=$('#query'), category=$('#category'), bar=$('.pagebar');
const prev=$('.prev',bar), next=$('.next',bar);
const pageSize=6, pages=$('#pages');
let filtered=projects, current=1, selected=0;
const viewer=$('#viewer'), photo=$('#photo'), stage=$('.photo-stage'), zoom=$('#zoom');
const normalize=s=>s.normalize('NFC').toLocaleLowerCase('th').replace(/[\s’'.&,\-]/g,'');
Object.entries(categories).forEach(([key,name])=>category.add(new Option(name,key)));

function card(item,index) {
  const el=document.createElement('button');
  el.className='project';
  el.setAttribute('aria-haspopup','dialog');
  el.innerHTML='<span class="thumb"><img loading="lazy" alt="">'+thumbIcon+'</span><strong></strong><span class="type"></span>';
  $('img',el).src=item.src;
  el.style.setProperty('--scale',item.scale+'%');
  $('strong',el).textContent=item.name;
  $('.type',el).textContent=categories[item.category];
  el.addEventListener('click',()=>showImage(index));
  return el;
}

function render(move=false){
  const total=filtered.length;
  const count=Math.ceil(total/pageSize);
  const start=(current-1)*pageSize;
  const visible=filtered.slice(start,start+pageSize);
  grid.replaceChildren(...visible.map((item,i)=>card(item,start+i)));
  $('#results').textContent=total?'พบ '+total+' เพจ หน้า '+current+' จาก '+count:'ไม่พบเพจที่ค้นหา';
  $('#no-match').hidden=total>0;
  bar.hidden=!total;
  $('.pager',bar).hidden=count<=1;
  $('#count').textContent=(start+1)+'–'+(start+visible.length)+' จาก '+total+' เพจ';
  prev.disabled=current===1;
  next.disabled=current===count;
  pages.replaceChildren();
  const small=window.matchMedia('(max-width: 580px)').matches;
  const length=Math.min(small?3:5,count);
  const first=Math.max(1,Math.min(current-Math.floor(length/2),count-length+1));
  for(let p=first;p<first+length;p++){
    const btn=document.createElement('button');
    btn.textContent=p;
    btn.setAttribute('aria-label','หน้า '+p);
    if(p===current)btn.setAttribute('aria-current','page');
    btn.onclick=()=>goPage(p);
    pages.append(btn);
  }
  if(move){
    const target=grid.querySelector('.project');
    target?.focus({preventScroll:true});
    work.scrollIntoView({block:'start',behavior:'instant'});
  }
}
function goPage(p){
  if(p<1||p>Math.ceil(filtered.length/pageSize)||current===p)return;
  current=p;render(true);
}
prev.onclick=()=>goPage(current-1);
next.onclick=()=>goPage(current+1);
function filter(){
  const words=query.value.trim().split(/\s+/).map(normalize);
  filtered=projects.filter(item=>{
    if(category.value!=='all'&&category.value!==item.category)return false;
    const text=normalize(item.name+item.keywords+categories[item.category]);
    return words.every(term=>text.includes(term));
  });
  current=1;
  render();
}
query.oninput=filter;
category.onchange=filter;
$('#reset').onclick=()=>{query.value=''; category.value='all'; filter(); query.focus();};
window.matchMedia('(max-width: 580px)').addEventListener('change',()=>render());
filter();

function setZoom(large){
  stage.classList.toggle('large',large);
  zoom.setAttribute('aria-label',large?'ย่อภาพ':'ขยายภาพ');
  stage.scrollLeft=large?(stage.scrollWidth-stage.clientWidth)/2:0;
  stage.scrollTop=0;
}
function showImage(index){
  selected=(index+filtered.length)%filtered.length;
  const item=filtered[selected];
  $('#photo-title').textContent=item.name;
  $('#photo-category').textContent=categories[item.category];
  $('#photo-count').textContent=(selected+1)+' / '+filtered.length;
  $$('.modal-bar button',viewer).forEach(btn=>btn.hidden=filtered.length===1);
  photo.alt='ภาพเพจ '+item.name+' ที่เคยดูแลโฆษณา';
  photo.src=item.src;
  setZoom(false);
  if(!viewer.open)viewer.showModal();
}
$('.prev',viewer).onclick=()=>showImage(selected-1);
$('.next',viewer).onclick=()=>showImage(selected+1);
$('.close',viewer).onclick=()=>viewer.close();
viewer.addEventListener('click',e=>{
  if(e.target!==viewer)return;
  const box=viewer.getBoundingClientRect();
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)viewer.close();
});
viewer.addEventListener('keydown',e=>{
  if(stage.classList.contains('large'))return;
  if(e.key==='ArrowLeft')showImage(selected-1);
  if(e.key==='ArrowRight')showImage(selected+1);
});
zoom.onclick=()=>setZoom(!stage.classList.contains('large'));
let touchStart;
stage.addEventListener('touchstart',e=>{
  touchStart=e.touches.length===1&&!stage.classList.contains('large')?e.touches[0]:null;
},{passive:true});
stage.addEventListener('touchend',e=>{
  if(!touchStart||e.touches.length)return;
  const dx=e.changedTouches[0].clientX-touchStart.clientX;
  const dy=e.changedTouches[0].clientY-touchStart.clientY;
  if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3)showImage(selected+(dx<0?1:-1));
  touchStart=null;
},{passive:true});

let timer;
const notice=$('.notice');
$$('.copy').forEach(button=>{
  button.onclick=async()=>{
    const value=button.dataset.copy;
    let done=false;
    try{await navigator.clipboard.writeText(value);done=true;}catch{
      const input=document.createElement('textarea');
      input.value=value;
      input.style.cssText='position:fixed;inset:0;opacity:0';
      document.body.append(input);input.select();
      try{done=document.execCommand('copy');}catch{}
      input.remove();
      button.focus({preventScroll:true});
    }
    clearTimeout(timer);
    $$('.copy use').forEach(icon=>icon.setAttribute('href','#copy'));
    if(done){
      $('use',button).setAttribute('href','#check');
      notice.textContent=value.includes('@')?'คัดลอกอีเมลแล้ว':'คัดลอกเบอร์โทรศัพท์แล้ว';
    }else{
      const selection=window.getSelection();
      const range=document.createRange();
      range.selectNodeContents(button.previousElementSibling);
      selection.removeAllRanges();selection.addRange(range);
      notice.textContent='เลือกข้อความแล้ว กดคัดลอกได้เลย';
    }
    timer=setTimeout(()=>{notice.textContent='';$('use',button).setAttribute('href','#copy');},2600);
  };
});
})();
