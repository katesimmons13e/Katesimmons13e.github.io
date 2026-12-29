(() => {
  const toggle=document.querySelector('.mobile-nav'), nav=document.getElementById('navlinks');
  if(toggle && nav){const close=()=>{toggle.setAttribute('aria-expanded','false');nav.classList.remove('open')};toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')==='true';toggle.setAttribute('aria-expanded',String(!open));nav.classList.toggle('open',!open)});nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',close));document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});}
  const cards=[...document.querySelectorAll('[data-category]')], filters=[...document.querySelectorAll('[data-filter]')], input=document.getElementById('project-search'), results=document.getElementById('results');
  if(!input||!results)return;
  let category='all';
  function render(){
    const words=input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let count=0;
    for(const card of cards){const visible=(category==='all'||card.dataset.category===category)&&words.every(word=>card.dataset.search.toLowerCase().includes(word));card.hidden=!visible;if(visible)count++;}
    filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===category)));
    const other=document.getElementById('other-work');other.hidden=![...other.querySelectorAll('[data-category]')].some(e=>!e.hidden);
    document.querySelector('.project-grid').hidden=![...document.querySelectorAll('.project-card')].some(e=>!e.hidden);
    document.querySelector('.empty').hidden=count!==0;
    results.textContent=count+' '+(count===1?'project':'projects');
  }
  filters.forEach(b=>b.addEventListener('click',()=>{category=b.dataset.filter;render()}));
  input.addEventListener('input',render);render();
})();
