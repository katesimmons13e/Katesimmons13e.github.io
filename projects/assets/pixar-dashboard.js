'use strict';
(() => {
  const all = PIXAR_DATA, $=id=>document.getElementById(id), panel=$('view-panel');
  const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const sorted=x=>[...new Set(x)].sort((a,b)=>typeof a==='number'?a-b:String(a).localeCompare(String(b)));
  const fill=(el,list)=>{list.forEach(x=>{const o=document.createElement('option');o.value=String(x);o.textContent=x;el.appendChild(o)})};
  fill($('film-filter'),all.map(x=>x.title).sort((a,b)=>a.localeCompare(b)));fill($('year-filter'),sorted(all.map(x=>x.year)));fill($('rating-filter'),sorted(all.map(x=>x.rating)));fill($('genre-filter'),sorted(all.flatMap(x=>x.subgenres)));
  const sum=(xs,fn)=>xs.reduce((s,x)=>s+(fn(x)??0),0), avg=(xs,fn)=>{const a=xs.map(fn).filter(x=>x!==null&&x!==undefined&&Number.isFinite(x));return a.length?a.reduce((t,x)=>t+x,0)/a.length:null;};
  const money=x=>x===null||x===undefined?'N/A':(x<0?'−':'')+'$'+(Math.abs(x)>=1e9?(Math.abs(x)/1e9).toFixed(2)+'B':Math.abs(x)>=1e6?(Math.abs(x)/1e6).toFixed(1)+'M':Math.abs(x)>=1000?(Math.abs(x)/1e3).toFixed(1)+'K':Math.abs(x).toLocaleString('en-US'));
  const pct=x=>x===null?'N/A':(x*100).toFixed(1)+'%', num=(x,d=1)=>x===null?'N/A':x.toFixed(d), wins=x=>x.awards.filter(a=>a[1]==='Won').length,noms=x=>x.awards.filter(a=>a[1]==='Nominated').length;
  const profit=x=>x.budget===null?null:x.revenue-x.budget;
  const agg=xs=>{const known=xs.filter(x=>x.budget!==null),b=sum(known,x=>x.budget),p=known.length?sum(known,profit):null;return {n:xs.length,r:sum(xs,x=>x.revenue),b:known.length?b:null,p,roi:b&&p!==null?p/b:null,known:known.length,d:sum(xs,x=>x.domestic),i:sum(xs,x=>x.international),imdb:avg(xs,x=>x.imdb),rt:avg(xs,x=>x.rt),mc:avg(xs,x=>x.mc),runtime:avg(xs,x=>x.runtime),wins:sum(xs,wins),nominations:sum(xs,noms),people:new Set(xs.flatMap(x=>x.people.map(p=>p[0]))).size};};
  let view='financial', person='';
  const getRows=()=>all.filter(x=>(!$('film-filter').value||x.title===$('film-filter').value)&&(!$('year-filter').value||x.year===Number($('year-filter').value))&&(!$('rating-filter').value||x.rating===$('rating-filter').value)&&(!$('genre-filter').value||x.subgenres.includes($('genre-filter').value)));
  const kpis=items=>'<div class="kpis">'+items.map(([lbl,val,detail])=>'<div class="kpi"><span>'+esc(lbl)+'</span><strong>'+esc(val)+'</strong>'+(detail?'<small>'+esc(detail)+'</small>':'')+'</div>').join('')+'</div>';
  const card=(title,content,full=false)=>'<section class="chart-card'+(full?' full':'')+'"><h4>'+esc(title)+'</h4>'+content+'</section>';
  function bars(rows,fmt=x=>String(x),max=null){
    if(!rows.length)return '<p>No matching records.</p>';
    const bound=max||Math.max(1,...rows.map(r=>Math.abs(r[1])));
    return '<div class="bar-list">'+rows.map(([label,value])=>'<div class="bar-row"><span class="bar-label">'+esc(label)+'</span><div class="bar-track" aria-hidden="true"><div class="bar-fill'+(value<0?' negative':'')+'" style="width:'+Math.min(100,100*Math.abs(value)/bound).toFixed(2)+'%"></div></div><span class="bar-val">'+esc(fmt(value))+'</span></div>').join('')+'</div>';
  }
  function table(headers,rows,cls=''){
    return '<div class="chart-scroll"><table class="data-table '+cls+'"><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>i===0?'<th scope="row" style="text-transform:none;font-size:12px;background:white;color:#253b4e;font-weight:650;white-space:normal">'+esc(v)+'</th>':'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  }
  function yearChart(xs){
    const groups=sorted(xs.map(x=>x.year)).map(y=>[y,agg(xs.filter(x=>x.year===y))]); const max=Math.max(1,...groups.map(g=>Math.max(g[1].r,g[1].b??0)));
    return '<div class="chart-scroll"><div class="year-chart" role="img" aria-label="Annual box office revenue and production budgets, amounts provided in table below">'+groups.map(([year,a])=>'<div class="year-group" title="'+esc(year+': revenue '+money(a.r)+', budget '+money(a.b))+'"><div class="year-bars"><i style="height:'+Math.max(1,152*a.r/max)+'px"></i>'+(a.b===null?'':'<i class="budget" style="height:'+Math.max(1,152*a.b/max)+'px"></i>')+'</div><span>'+esc(String(year).slice(2))+'</span></div>').join('')+'</div></div><div class="legend"><span><i class="dot"></i>Worldwide revenue</span><span><i class="dot budget"></i>Reported budget</span></div>';
  }
  function finance(xs,a){
    const top=xs.filter(x=>profit(x)!==null).sort((a,b)=>profit(b)-profit(a)).slice(0,10).map(x=>[x.title,profit(x)]);
    const domesticPct=a.r?a.d/a.r:0,internationalPct=a.r?a.i/a.r:0;
    return kpis([['Films',String(a.n)],['Worldwide revenue',money(a.r)],['Reported budget',money(a.b),a.known+' known budgets'],['Estimated theatrical profit',money(a.p)],['Estimated ROI',pct(a.roi)]])+
    '<div class="dash-grid">'+card('Budget & worldwide box office by release year',yearChart(xs),true)+card('Top films by estimated theatrical profit',bars(top,money))+
    card('Worldwide revenue distribution','<div class="stacked" role="img" aria-label="Domestic '+pct(domesticPct)+', international '+pct(internationalPct)+'"><span style="width:'+100*domesticPct+'%"></span><span style="width:'+100*internationalPct+'%"></span></div><div class="split-labels"><div><strong>'+money(a.d)+'</strong>US &amp; Canada · '+pct(domesticPct)+'</div><div><strong>'+money(a.i)+'</strong>International · '+pct(internationalPct)+'</div></div>')+
    card('Budget, profit & ROI by film',table(['Film','Budget','Revenue','Est. profit','ROI'],[...xs].sort((a,b)=>b.revenue-a.revenue).map(x=>[x.title,money(x.budget),money(x.revenue),money(profit(x)),pct(x.budget?profit(x)/x.budget:null)])),true)+'</div><p class="small-note">Theatrical profit is not accounting profit; films with missing budgets are excluded from profit and ROI calculations. All amounts reflect the original submitted dataset.</p>';
  }
  function ratings(xs,a){
    const scoreRows=[['IMDb (normalized)',a.imdb===null?0:a.imdb*10],['Rotten Tomatoes',a.rt??0],['Metacritic',a.mc??0]];
    const cats=sorted(xs.flatMap(f=>f.awards.map(a=>a[0]))).map(cat=>{const aa=xs.flatMap(f=>f.awards).filter(a=>a[0]===cat);return [cat,aa.filter(y=>y[1]==='Won').length,aa.filter(y=>y[1]==='Nominated').length]}).filter(c=>c[1]+c[2]>0).sort((a,b)=>b[1]+b[2]-a[1]-a[2]);
    const bound=Math.max(1,...cats.map(x=>x[1]+x[2]));
    const awards=cats.length?'<div class="awards-grid">'+cats.map(([cat,w,n])=>'<div class="award-item"><span>'+esc(cat)+'</span><div class="stacked" title="'+w+' wins, '+n+' nominations"><span style="width:'+w/bound*100+'%"></span><span style="width:'+n/bound*100+'%"></span></div><strong>'+w+' W / '+n+' N</strong></div>').join('')+'</div><div class="legend"><span><i class="dot"></i>Wins</span><span><i class="dot budget"></i>Nominated</span></div>':'<p>No recorded wins or nominations for this selection.</p>';
    const gap=xs.filter(x=>x.gap!==null).sort((a,b)=>Math.abs(b.gap)-Math.abs(a.gap)).slice(0,10).map(x=>[x.title,x.gap]);
    return kpis([['Average IMDb',num(a.imdb,2)+'/10'],['Rotten Tomatoes',num(a.rt,2)+'/100'],['Metacritic',num(a.mc,2)+'/100'],['Academy wins',String(a.wins)],['Nominated records',String(a.nominations)]])+
    '<div class="dash-grid">'+card('Average scores on a 100 point scale',bars(scoreRows,x=>num(x,1),100))+card('Largest gaps between critic and audience ratings (signed)',bars(gap,x=>(x>0?'+':'')+num(x,1)))+card('Academy recognition by award category',awards)+card('Audience response by film',table(['Film','IMDb','RT','Metacritic','Wins'],[...xs].sort((a,b)=>(b.imdb??0)-(a.imdb??0)).map(x=>[x.title,num(x.imdb,1),num(x.rt,0),num(x.mc,0),String(wins(x))])),true)+'</div><p class="small-note">IMDb is rescaled to 100 for comparison. Positive gap means average critic score exceeds the normalized IMDb score. Award counts reflect submitted data; wins are separate from nominated records.</p>';
  }
  function creative(xs,a){
    const genres=sorted(xs.flatMap(x=>x.genres)).map(g=>[g,xs.filter(x=>x.genres.includes(g)).length]).sort((a,b)=>b[1]-a[1]);
    const sub=sorted(xs.flatMap(x=>x.subgenres)).map(g=>[g,agg(xs.filter(x=>x.subgenres.includes(g)))]).sort((a,b)=>b[1].n-a[1].n);
    const people=sorted(xs.flatMap(x=>x.people.map(p=>p[0]))).map(n=>[n,xs.filter(x=>x.people.some(p=>p[0]===n)).length]).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
    if(!people.some(x=>x[0]===person))person=people[0]?.[0]??'';
    const chosen=xs.filter(x=>x.people.some(p=>p[0]===person));
    const contribution='<label class="control-label" for="person-select">Select contributor<select id="person-select">'+[...people].sort((a,b)=>a[0].localeCompare(b[0])).map(([n])=>'<option value="'+esc(n)+'"'+(n===person?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label><div class="contributor-summary"><strong>'+esc(person)+'</strong> · '+chosen.length+' '+(chosen.length===1?'film':'films')+'</div>'+table(['Film','Roles'],chosen.map(x=>[x.title,sorted(x.people.filter(p=>p[0]===person).map(p=>p[1])).join(', ')]),'role-table');
    return kpis([['Films',String(a.n)],['Creative contributors',String(a.people)],['Average runtime',num(a.runtime,1)+' min'],['Academy wins',String(a.wins)],['Subgenres',String(sub.length)]])+
    '<div class="dash-grid">'+card('Films by genre',bars(genres))+card('Top subgenres by number of films',bars(sub.slice(0,10).map(([n,g])=>[n,g.n])))+card('Creative contributors by films',bars(people.slice(0,10)))+card('Contributor filmography & roles',contribution)+card('Comparative subgenre performance',table(['Subgenre','Films','Revenue','Budget','Est. profit','ROI','IMDb','Wins'],sub.map(([n,g])=>[n,String(g.n),money(g.r),money(g.b),money(g.p),pct(g.roi),num(g.imdb,2),String(g.wins)])),true)+'</div><p class="small-note">Films can have multiple genres and subgenres. Revenue and other metrics are therefore overlapping, and should not be added across rows. Contributor roles are grouped by film.</p>';
  }
  const titles={financial:'Financial performance',ratings:'Ratings, awards & audience response',creative:'Genres, creators & creative legacy'};
  function render(){
    const xs=getRows();$('selection-count').textContent=xs.length+' of '+all.length+' films';$('view-title').textContent=titles[view];
    document.querySelectorAll('.tab').forEach(b=>{b.setAttribute('aria-selected',String(b.dataset.view===view));b.tabIndex=b.dataset.view===view?0:-1});panel.setAttribute('aria-labelledby','tab-'+view);
    if(!xs.length){panel.innerHTML='<div class="empty">No films match the current filters. Reset or change a filter to continue.</div>';return;}
    const a=agg(xs);panel.innerHTML=view==='financial'?finance(xs,a):view==='ratings'?ratings(xs,a):creative(xs,a);
    if(view==='creative')$('person-select')?.addEventListener('change',e=>{person=e.target.value;render();$('person-select')?.focus()});
  }
  document.querySelectorAll('.tab').forEach((b,i,arr)=>{b.addEventListener('click',()=>{view=b.dataset.view;render()});b.addEventListener('keydown',e=>{if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;e.preventDefault();const tabs=[...document.querySelectorAll('.tab')],n=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;view=tabs[n].dataset.view;render();tabs[n].focus()})});
  for(const id of ['film-filter','year-filter','rating-filter','genre-filter'])$(id).addEventListener('change',render);
  $('reset').addEventListener('click',()=>{for(const id of ['film-filter','year-filter','rating-filter','genre-filter'])$(id).value='';person='';render()});
  render();
})();
