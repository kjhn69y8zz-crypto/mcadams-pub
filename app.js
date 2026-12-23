'use strict';
const D=window.PUB_DATA, content=document.querySelector('#content'),hero=document.querySelector('#hero');
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const matches=(obj,q)=>Object.values(obj).join(' ').toLowerCase().includes(q.toLowerCase().trim());
const badge=(s,cls='')=>s?'<span class="tag '+cls+'">'+e(s)+'</span>':'';
const section=(title,desc,pdf)=>'<div class="section-head"><div><h2>'+title+'</h2><p>'+desc+'</p></div>'+(pdf?'<a class="pill" href="'+pdf+'" target="_blank" rel="noopener">Full printable guide</a>':'')+'</div>';
const select=(id,values,all)=>'<select id="'+id+'" aria-label="'+all+'"><option value="">'+all+'</option>'+values.map(v=>'<option>'+e(v)+'</option>').join('')+'</select>';
const uniq=a=>[...new Set(a.filter(Boolean))].sort();
const input='<input id="search" type="search" placeholder="Search wines or whiskies…" aria-label="Search menu">';
const home=()=>{content.innerHTML='<div class="grid">'+[['Whiskey','51 expressions · Rankings, tasting notes and bottle finder','whiskey'],['Wine Cellar','89 wines · Styles, drinking windows and pairings','wine'],['Beer','Menu coming soon','beer'],['Games','List and rules coming soon','games']].map(([n,d,l])=>'<article class="homecard"><h3>'+n+'</h3><p>'+d+'</p><a href="#'+l+'">View '+n+'</a></article>').join('')+'</div>'};
function whiskey(){
 let view='all';content.innerHTML=section('Whiskey Collection','Personal rankings · Relative cost only','whiskey-guide.pdf')+'<div class="controls" id="views"><button data-view="all" class="active">All whiskies</button><button data-view="overall">Top 10</button><button data-view="best">Best values</button><button data-view="essential">Essential Ten</button><button data-view="find">Find a bottle</button></div><div class="filters">'+input+select('quality',uniq(D.whiskeys.map(x=>x.quality)),'All quality tiers')+select('location',uniq(D.whiskeys.map(x=>x.location)),'All locations')+'</div><p class="result-count" id="count"></p><div class="list" id="list"></div>';
 const render=()=>{const q=document.querySelector('#search').value, qual=document.querySelector('#quality').value,location=document.querySelector('#location').value;
 let arr=D.lists[view]?D.lists[view].map(i=>D.whiskeys.find(w=>w.rank===i)):D.whiskeys;
 arr=arr.filter(w=>matches(w,q)&&(!qual||w.quality===qual)&&(!location||w.location===location));
 let card=w=>'<details><summary><span class="rank">'+w.rank+'</span><div><strong>'+e(w.name)+'</strong><span class="sub">'+e(w.quality)+' · '+e(w.value)+' value · '+e(w.cost)+'</span>'+ (w.planned?badge('Planned replenishment','hold'):'')+'</div></summary><div class="content"><p><b>Find it:</b> '+e(w.location)+' · Position '+w.position+'</p>'+(w.comment?'<p><b>Nace’s Comments:</b> '+e(w.comment)+'</p><p><i>Distillery Notes: '+e(w.distillery)+'</i></p><small>'+e(w.source)+'</small>':'')+'</div></details>';
 document.querySelector('#count').textContent=arr.length+' whiskies'+(view==='find'?' · Proposed bottle layout':'');
 document.querySelector('#list').innerHTML=arr.length?(view==='find'?uniq(arr.map(w=>w.location)).map(l=>'<h3 class="group">'+e(l)+'</h3>'+arr.filter(w=>w.location===l).sort((a,b)=>a.position-b.position).map(card).join('')).join(''):arr.map(card).join('')):'<div class="empty">No matching whiskies.</div>'};
 document.querySelectorAll('#views button').forEach(b=>b.onclick=()=>{view=b.dataset.view;document.querySelectorAll('#views button').forEach(x=>x.classList.toggle('active',x===b));render()});document.querySelectorAll('.filters input,.filters select').forEach(x=>x.addEventListener('input',render));render();
}
function wine(){
 content.innerHTML=section('Wine Cellar','Browse by style, origin and readiness','wine-guide.pdf')+'<div class="filters">'+input+select('style',uniq(D.wines.map(w=>w.style)),'All styles')+select('country',uniq(D.wines.map(w=>w.country)),'All countries')+select('status',uniq(D.wines.map(w=>w.status)),'All drinking windows')+'</div><p class="result-count" id="count"></p><div class="list" id="list"></div>';
 const render=()=>{let q=document.querySelector('#search').value,style=document.querySelector('#style').value,country=document.querySelector('#country').value,status=document.querySelector('#status').value;
 let arr=D.wines.filter(w=>matches(w,q)&&(!style||w.style===style)&&(!country||w.country===country)&&(!status||w.status===status));
 let card=w=>'<details><summary><div><strong>'+e(w.vintage)+' '+e(w.name)+'</strong><span class="sub">'+e(w.country)+' · '+e(w.region)+' · '+e(w.style)+'</span>'+badge(w.status,/hold|ask/i.test(w.status)?'hold':'ready')+'</div></summary><div class="content">'+badge(w.value)+badge(w.cost)+'<p><b>Grapes:</b> '+e(w.grape||'Style as listed')+'</p><p><b>Drinking window:</b> '+e(w.window||'Ask host')+' · <b>Estimated peak:</b> '+e(w.peak||'Unconfirmed')+'</p>'+(w.flavor?'<p><b>Character:</b> '+e(w.flavor)+'</p>':'')+(w.pair?'<p><b>Pairings:</b> '+e(w.pair)+'</p>':'')+(w.aging?'<p><b>Aging:</b> '+e(w.aging)+'</p>':'')+'</div></details>';
 document.querySelector('#count').textContent=arr.length+' wines';
 let last='';document.querySelector('#list').innerHTML=arr.length?arr.map(w=>{let group=w.group+' · '+w.style;let h=group===last?'':'<h3 class="group">'+e(group)+'</h3>';last=group;return h+card(w)}).join(''):'<div class="empty">No matching wines.</div>'};
 document.querySelectorAll('.filters input,.filters select').forEach(x=>x.addEventListener('input',render));render();
}
function route(){let page=location.hash.slice(1)||'home';if(!['home','whiskey','wine','beer','games'].includes(page))page='home';hero.hidden=page!=='home';hero.style.display=page==='home'?'':'none';document.querySelectorAll('.tabs a').forEach(a=>a.getAttribute('href')==='#'+page?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));if(page==='home')home();else if(page==='whiskey')whiskey();else if(page==='wine')wine();else content.innerHTML=section(page==='beer'?'Beer Menu':'Games & Pastimes','Coming soon')+'<div class="empty">The '+(page==='beer'?'beer list':'games list and rules')+' will appear here when the menu is ready.</div>';window.scrollTo(0,0)}
window.addEventListener('hashchange',route);route();
let deferred;window.addEventListener('beforeinstallprompt',ev=>{ev.preventDefault();deferred=ev});
document.querySelector('#install').onclick=async()=>{if(deferred){await deferred.prompt();deferred=null}else document.querySelector('#installHelp').showModal()};
document.querySelector('#closeHelp').onclick=()=>document.querySelector('#installHelp').close();
if('serviceWorker' in navigator && location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
