/* Photo-based shelf map: only used if a current published wine and bottle count match exactly. */
const PHOTO_SHELVES = [{"name":"Quinta das Carvalhas 20yr Tawny","vintage":"NV","quantity":1,"shelves":{"R12":1}},{"name":"Vinsacro Dioro","vintage":"2019","quantity":2,"shelves":{"L13":2}},{"name":"Breaux 'The Quarter'","vintage":"2022","quantity":1,"shelves":{"R09":1}},{"name":"Breaux Meritage","vintage":"2020","quantity":1,"shelves":{"R04":1}},{"name":"Heitz Cellar Cab Sauv","vintage":"2019","quantity":1,"shelves":{"R01":1}},{"name":"Maria's Legacy Cab","vintage":"2022","quantity":1,"shelves":{"R03":1}},{"name":"Ch Tronquoy Lalande","vintage":"2015","quantity":1,"shelves":{"L03":1}},{"name":"Spier 21 Gables Cab","vintage":"2020","quantity":2,"shelves":{"R02":2}},{"name":"Barboursville Octagon","vintage":"2021","quantity":4,"shelves":{"R05":4}},{"name":"Lost Mountain Rendezvous","vintage":"2023","quantity":3,"shelves":{"R04":3}},{"name":"Mascota Unanime Signature","vintage":"2019","quantity":1,"shelves":{"R03":1}},{"name":"Dr. Loosen Blue Slate Kabinett","vintage":"2025","quantity":1,"shelves":{"R13":1}},{"name":"Good Spirit Farm Cab Franc Reserve","vintage":"2022","quantity":1,"shelves":{"R09":1}},{"name":"Ch Quinault L'Enclos","vintage":"2018","quantity":2,"shelves":{"L04":2}},{"name":"Ch Labégorce","vintage":"2018","quantity":2,"shelves":{"L02":2}},{"name":"Hillsborough Petit Verdot Vintners Selection","vintage":"2022","quantity":3,"shelves":{"R08":3}},{"name":"Clos des Confidences","vintage":"2020","quantity":1,"shelves":{"L04":1}},{"name":"Jordan Cab Sauv","vintage":"2021","quantity":2,"shelves":{"R02":2}},{"name":"The Barns Hamilton Station Meritage","vintage":"2023","quantity":1,"shelves":{"R05":1}},{"name":"Courtney Benham Reserve Napa","vintage":"2022","quantity":1,"shelves":{"R01":1}},{"name":"Ch Lamarque","vintage":"2022","quantity":1,"shelves":{"L05":1}},{"name":"Halos de Jupiter CDP","vintage":"2022","quantity":1,"shelves":{"L07":1}},{"name":"Ch Fleur Cardinale","vintage":"2020","quantity":1,"shelves":{"L05":1}},{"name":"Renieri Chianti Classico Gran Selezione","vintage":"2022","quantity":1,"shelves":{"L12":1}},{"name":"St Giorgio Brunello di Montalcino","vintage":"2020","quantity":1,"shelves":{"L12":1}},{"name":"La Petite Tour CDP","vintage":"2023","quantity":1,"shelves":{"L06":1}},{"name":"The Barns Hamilton Station Petit Verdot","vintage":"2023","quantity":2,"shelves":{"R08":2}},{"name":"868 Estate Meritage","vintage":"2023","quantity":1,"shelves":{"R04":1}},{"name":"Hillsborough Ruby","vintage":"2022","quantity":3,"shelves":{"R06":2,"R09":1}},{"name":"Ch Belgrave","vintage":"2019","quantity":1,"shelves":{"L02":1}},{"name":"Mauro Veglio Barolo Gattera","vintage":"2020","quantity":1,"shelves":{"L10":1}},{"name":"Paola Lanzavecchia Calice Barolo 2016","vintage":"2016","quantity":1,"shelves":{"L11":1}},{"name":"Paola Lanzavecchia Calice Barolo 2020","vintage":"2020","quantity":1,"shelves":{"L11":1}},{"name":"Martin Ray Santa Cruz Mtns Cab","vintage":"2022","quantity":1,"shelves":{"R03":1}},{"name":"Canvasback Red Mountain Cab","vintage":"2022","quantity":1,"shelves":{"R03":1}},{"name":"Ch Suduiraut Sauternes","vintage":"2016","quantity":1,"shelves":{"L14":1}},{"name":"Ch La Confession","vintage":"2020","quantity":1,"shelves":{"L05":1}},{"name":"Ch Tronquoy","vintage":"2022","quantity":1,"shelves":{"L02":1}},{"name":"Ch Canon La Gaffelière","vintage":"2019","quantity":1,"shelves":{"L04":1}},{"name":"Massolino Barolo Serralunga","vintage":"2019","quantity":2,"shelves":{"L11":2}},{"name":"Hillsborough Ruby Nights","vintage":"2023","quantity":3,"shelves":{"R06":3}},{"name":"Breaux Nebbiolo","vintage":"2019","quantity":3,"shelves":{"R07":3}},{"name":"Chrysalis Hollin Reserve Nebbiolo","vintage":"2020","quantity":2,"shelves":{"R07":1,"R09":1}},{"name":"Ch Lafaurie-Peyraguey Sauternes","vintage":"2018","quantity":1,"shelves":{"L14":1}},{"name":"Dr. Loosen Erdener Treppchen Auslese","vintage":"2020","quantity":3,"shelves":{"R13":3}},{"name":"Breaux Nebbiolo","vintage":"2020","quantity":1,"shelves":{"R07":1}},{"name":"Piper-Heidsieck Vintage","vintage":"2015","quantity":1,"shelves":{"R14":1}},{"name":"Pio Cesare Barolo","vintage":"2020","quantity":1,"shelves":{"L10":1}},{"name":"Château Soutard","vintage":"2018","quantity":2,"shelves":{"L05":2}},{"name":"Olarra Clásico Reserva","vintage":"2018","quantity":1,"shelves":{"L13":1}},{"name":"Domaine Grand Venneur Le Miocène","vintage":"2023","quantity":2,"shelves":{"L06":2}},{"name":"2024 Kirkland Châteauneuf-du-Pape Cuvée","vintage":"2024","quantity":4,"shelves":{"L07":4}},{"name":"Onyx Tannat","vintage":"2020","quantity":1,"shelves":{"R14":1}},{"name":"Opal Petit Manseng","vintage":"2024","quantity":1,"shelves":{"C6":1}},{"name":"Santenay Grand Clos Rousseau Chevaliers de l'Arquebuse","vintage":"2022","quantity":2,"shelves":{"L09":2}},{"name":"Gelida Brut Gran Reserva","vintage":"2019","quantity":1,"shelves":{"C5":1}},{"name":"Carlo Revello & Figli Barolo","vintage":"2021","quantity":1,"shelves":{"L11":1}},{"name":"Famille Masse Rully 1er Cru Les Deux Terres","vintage":"2024","quantity":1,"shelves":{"C2":1}},{"name":"Vinum Vita Est Barolo","vintage":"2017","quantity":1,"shelves":{"L10":1}},{"name":"Rutherford Reputation Cabernet Sauvignon","vintage":"2024","quantity":1,"shelves":{"R03":1}},{"name":"Louis Bouillot Crémant de Bourgogne Blanc de Noirs Brut","vintage":"NV","quantity":1,"shelves":{"C4":1}},{"name":"Cooper’s Hawk Vin Chocolat Noir","vintage":"NV","quantity":1,"shelves":{"C3":1}},{"name":"Intuition","vintage":"2020","quantity":1,"shelves":{"C6":1}},{"name":"Domaine Carneros by Taittinger Brut","vintage":"2022","quantity":1,"shelves":{"C5":1}},{"name":"Halos de Jupiter","vintage":"2024","quantity":3,"shelves":{"L08":3}},{"name":"Halos de Jupiter","vintage":"2022","quantity":1,"shelves":{"L08":1}},{"name":"Domaine Loubejac Pinot Noir","vintage":"2024","quantity":1,"shelves":{"R11":1}},{"name":"Terre Darrigo Etna Rosso","vintage":"2024","quantity":1,"shelves":{"R11":1}},{"name":"Laurent Delaunay Les Grandes Lignées Bourgogne Pinot Noir","vintage":"2025","quantity":1,"shelves":{"L09":1}},{"name":"Colligny Brut","vintage":"NV","quantity":1,"shelves":{"C4":1}},{"name":"Château Cantemerle","vintage":"2016","quantity":4,"shelves":{"L01":4}},{"name":"La Dame de Montrose","vintage":"2016","quantity":3,"shelves":{"L03":3}},{"name":"G.D. Vajra Albe Barolo","vintage":"2022","quantity":2,"shelves":{"L10":2}},{"name":"Faustino I Gran Reserva","vintage":"2016","quantity":1,"shelves":{"L13":1}},{"name":"Quinta das Carvalhas 10 Year Tawny","vintage":"NV","quantity":2,"shelves":{"R12":2}},{"name":"Samuel Robert Family Reserve","vintage":"2024","quantity":2,"shelves":{"R11":2}},{"name":"San Gregorio Las 75 Vendimias","vintage":"2022","quantity":1,"shelves":{"L13":1}},{"name":"Amici","vintage":"2024","quantity":1,"shelves":{"C2":1}},{"name":"Knappstein Clare Valley Riesling","vintage":"2024","quantity":1,"shelves":{"R13":1}},{"name":"Kourtaki Mavrodaphni of Patra","vintage":"NV","quantity":2,"shelves":{"C3":2}},{"name":"Chrysalis Vineyards Petit Verdot Reserve","vintage":"2020","quantity":1,"shelves":{"R09":1}}];
(()=>{
'use strict';
const codes=side=>Array.from({length:side==='C'?5:14},(_,i)=>side+(side==='C'?i+2:String(i+1).padStart(2,'0')));
const allCodes=['L','R','C'].flatMap(codes);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key=(name,v)=>name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()+'|'+String(v);
const photos=new Map(PHOTO_SHELVES.map(w=>[key(w.name,w.vintage),w]));
const state={open:{L:false,R:false,C:false},cabinet:'cellar',shelf:null,bottle:null};
let host=null;
const capacity=c=>c.startsWith('C')?3:c.endsWith('14')?2:5;
function inventory(){
 const bins=Object.fromEntries(allCodes.map(c=>[c,[]])); let placed=0,unassigned=0,photo=0,total=0;
 for(const w of window.PUB_DATA.wines){
  const qty=Math.max(0,Math.floor(Number(w.quantity)||0)); if(!qty)continue;
  total+=qty;
  const snapshot=photos.get(key(w.inventoryName||w.name,w.vintage));
  const fallback=w.shelfLocations==null&&snapshot?.quantity===qty;
  const map=w.shelfLocations??(fallback?snapshot.shelves:{});
  let remaining=qty;
  allCodes.forEach(c=>{const n=Math.min(remaining,Math.max(0,Math.floor(Number(map[c])||0)));for(let i=0;i<n;i++) bins[c].push(w);remaining-=n;placed+=n;if(fallback)photo+=n;});
  unassigned+=remaining;
 }
 return {bins,placed,unassigned,photo,total};
}
const type=w=>{const t=(w.type+' '+w.group+' '+w.style).toLowerCase();return /sparkling|champagne|cava/.test(t)?'sparkling':/white|riesling|sauternes|petit manseng/.test(t)?'white':/fortified|port|tawny|dessert/.test(t)?'fortified':'red'};
const tone=w=>{let n=0;for(const c of w.name)n=(n*31+c.charCodeAt(0))>>>0;return n%6};
function row(c,items){
 const count=items.length, filled=Array.from({length:Math.min(Math.max(count,capacity(c)),9)},(_,i)=>'<span class="mini-bottle '+(items[i]?type(items[i]):'vacant')+'"></span>').join('');
 return '<button class="vc-rack '+(state.shelf===c?'chosen':'')+'" data-shelf="'+c+'" '+(!state.open[c[0]]?'disabled':'')+' aria-label="Shelf '+c+', '+count+' mapped bottles" '+(state.shelf===c?'aria-pressed="true"':'aria-pressed="false"')+'><span class="rack-number">'+c+'</span><span class="rack-bottles">'+filled+'</span><span class="rack-count">'+count+'</span></button>';
}
function cabinet(side,inv){
 const open=state.open[side],label=side==='L'?'Left cellar':side==='R'?'Right cellar':'Wine chiller';
 return '<div class="vc-unit '+(side==='C'?'vc-chiller':'')+'"><div class="vc-unit-heading"><span>'+label+'</span><button data-door="'+side+'" class="vc-door-toggle" aria-expanded="'+open+'">'+(open?'Close':'Open')+' door</button></div><div class="vc-case '+(open?'door-open':'')+' '+(side==='R'?'right-hinge':'')+'"><div class="vc-control"><span></span><i>ALLAVINO</i><b>55°</b></div><div class="vc-interior">'+codes(side).map(c=>row(c,inv.bins[c])).join('')+'</div><button class="vc-glass" data-door="'+side+'" aria-label="Open '+label+' glass door" '+(open?'tabindex="-1" aria-hidden="true"':'')+'><span class="vc-glass-reflection"></span><span class="vc-handle"></span><span class="vc-open-label">Open door</span></button><div class="vc-vent"></div></div></div>';
}
const labelPhoto=w=>window.CELLAR_LABELS?.[key(w.inventoryName||w.name,w.vintage)]||window.CELLAR_LABELS?.[key(w.name,w.vintage)];
const labelStyles=[
 [/canon la gaffeli|fleur cardinale|kirkland|grand venneur|santenay/i,'crest','♜'],
 [/belgrave|jordan|heitz|loosen|lab.gorce|hillsborough petit verdot|the barns/i,'estate','♜'],
 [/la confession|tronquoy|la petite tour|st giorgio/i,'redblue',''],
 [/courtney benham|unanime|reputation|breaux meritage|breaux.*quarter|samuel robert|renieri|quinta das carvalhas/i,'blackgold',''],
 [/lost mountain/i,'mountain','▲ ▲ ▲'],
 [/barboursville octagon/i,'octagon','▣'],
 [/hillsborough ruby nights/i,'ruby',''],
 [/hillsborough ruby|onyx tannat|opal petit manseng/i,'monogram','ℋ'],
 [/breaux nebbiolo/i,'parchment',''],
 [/chrysalis.*nebbiolo/i,'yellow',''],
 [/halos de jupiter/i,'planet','●'],
 [/vajra albe/i,'albe','●'],
 [/mauro veglio/i,'brown','◇'],
 [/calice/i,'calice','◯'],
 [/massolino|spier|martin ray|vinum vita|famille masse|maria.s legacy|carlo revello/i,'minimal',''],
 [/vinsacro/i,'blackgold','V'],
 [/olarra/i,'whitegold',''],
 [/san gregorio/i,'vendimias','75'],
 [/good spirit/i,'parchment',''],
 [/gelida/i,'blackgold','✣'],
 [/canvasback/i,'minimal','']
];
function artwork(w){
 const photo=labelPhoto(w);
 if(photo)return {cls:'real-label',html:'<img src="'+photo+'" alt="" draggable="false">'};
 const style=labelStyles.find(x=>x[0].test(w.inventoryName||w.name));
 return {cls:style?'design-'+style[1]:'',html:(style?.[2]?'<span class="vc-label-mark">'+esc(style[2])+'</span>':'')+'<strong>'+esc(w.name)+'</strong><small>'+esc(w.vintage)+'</small>'};
}
function bottle(w,i){const a=artwork(w);
 return '<button class="vc-bottle '+type(w)+' label-'+tone(w)+' '+a.cls+' '+(i%2?'reverse':'')+'" data-bottle="'+i+'" aria-label="'+esc(w.vintage+' '+w.name)+'"><span class="vc-bottle-shape"><span class="vc-neck"></span><span class="vc-capsule"></span><span class="vc-body"><span class="vc-label">'+a.html+'</span></span></span></button>';
}
function tray(inv){
 const c=state.shelf;if(!c)return '<div class="vc-instruction"><span>↖</span><p>Open a glass door and select a shelf to see its bottles.</p></div>';
 const items=inv.bins[c],cap=Math.max(capacity(c),items.length);
 return '<div class="vc-shelf-head"><div><p class="vc-kicker">'+(c.startsWith('L')?'Left cellar':c.startsWith('R')?'Right cellar':'Wine chiller')+'</p><h3>Shelf '+c+'</h3></div><button class="vc-back" data-retract>Slide shelf in ×</button></div><div class="vc-shelf-caption">'+items.length+' mapped bottle'+(items.length===1?'':'s')+' <span>· Overhead view</span></div><div class="vc-tray" style="--slots:'+cap+'">'+Array.from({length:cap},(_,i)=>items[i]?bottle(items[i],i):'<div class="vc-empty-slot"><span>Empty</span></div>').join('')+'</div><p class="vc-arrangement">Actual label photos where available; remaining labels are illustrated. Bottle order is approximate.</p><div id="vc-detail">'+details(items[state.bottle])+'</div>';
}
function details(w){if(!w)return '<p class="vc-instruction-text">'+(state.shelf?'Select a bottle to see its wine details.':'')+'</p>';
 const photo=labelPhoto(w), representative=String(w.vintage)==='2020'&&/paola.*lanzavecchia.*calice/i.test(w.inventoryName||w.name); return '<article class="vc-detail-card"><div class="vc-detail-top"><div><p class="vc-kicker">'+esc(w.country||'Wine')+' · '+esc(w.region||'')+'</p><h3>'+esc(w.vintage)+' '+esc(w.name)+'</h3></div><button class="vc-back" data-clear-bottle aria-label="Close wine details">×</button></div>'+(photo?'<figure class="vc-detail-label"><img src="'+photo+'" alt="'+esc(w.name)+(representative?' representative label':' actual label')+'"><figcaption>'+(representative?'Representative label — 2016 photograph, 2020 bottle':'Actual bottle label')+'</figcaption></figure>':'<p class="vc-label-source">Illustrated label</p>')+'<p>'+esc(w.style||w.grape||'')+'</p><div class="vc-detail-meta"><span>'+esc(w.status||'Ask host')+'</span><span>'+esc(w.window||'Ask host')+'</span></div>'+(w.flavor?'<p><b>Character:</b> '+esc(w.flavor)+'</p>':'')+(w.pair?'<p><b>Pairings:</b> '+esc(w.pair)+'</p>':'')+'<p class="vc-host">Please ask the host before opening a bottle.</p></article>';
}
function draw(scroll=false){
 if(!host||location.hash!=='#cellar')return;
 const inv=inventory();
 host.innerHTML='<div class="vc-shell"><div class="vc-top"><a href="#wine" class="vc-return">‹ Wine list</a><div><h2>Explore the McAdams Cellar</h2><p>Open a door. Pull out a shelf. Discover your next pour.</p></div><span class="vc-sync">'+(inv.photo?'Photo map + inventory':window.PUB_LIVE?.wine?'Live inventory':'Awaiting inventory sync')+'</span></div><div class="vc-switch" role="group" aria-label="Choose cabinet"><button data-cabinet="cellar" class="'+(state.cabinet==='cellar'?'active':'')+'">Main cellar</button><button data-cabinet="chiller" class="'+(state.cabinet==='chiller'?'active':'')+'">Wine chiller</button></div><div class="vc-layout"><div class="vc-scene"><div class="vc-cabinet-pair '+(state.cabinet==='chiller'?'single':'')+'">'+(state.cabinet==='chiller'?cabinet('C',inv):cabinet('L',inv)+cabinet('R',inv))+'</div><div class="vc-scene-footer"><span>'+inv.placed+' bottles mapped</span>'+(inv.unassigned?'<span>'+inv.unassigned+' awaiting shelf assignment</span>':'')+'</div>'+(inv.photo?'<p class="vc-note">Some positions use the last photographed shelf map until the cellar app publishes locations.</p>':'')+(!inv.placed?'<p class="vc-note">Shelf locations will appear when the host publishes the cellar inventory.</p>':'')+'</div><div class="vc-workbench" id="vc-workbench">'+tray(inv)+'</div></div></div>';
 if(scroll)requestAnimationFrame(()=>document.getElementById('vc-workbench')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest'}));
}
window.renderVirtualCellar=el=>{host=el;draw();};
window.refreshVirtualCellar=()=>draw();
document.addEventListener('click',ev=>{
 const b=ev.target.closest('.vc-shell button');if(!b||!host)return;
 if(b.dataset.cabinet){state.cabinet=b.dataset.cabinet;state.shelf=null;state.bottle=null;draw();}
 if(b.dataset.door){const side=b.dataset.door,willOpen=!state.open[side];state.open[side]=willOpen;if(!willOpen&&state.shelf?.startsWith(side)){state.shelf=null;state.bottle=null;}const box=b.closest('.vc-unit');if(box&&willOpen){box.querySelector('.vc-case').classList.add('door-open');box.querySelectorAll('.vc-rack').forEach(r=>r.disabled=false);box.querySelector('.vc-glass').setAttribute('aria-hidden','true');box.querySelector('.vc-glass').tabIndex=-1;box.querySelector('.vc-door-toggle').textContent='Close door';box.querySelector('.vc-door-toggle').setAttribute('aria-expanded','true');}else if(box){box.querySelector('.vc-case').classList.remove('door-open');box.querySelectorAll('.vc-rack').forEach(r=>{r.disabled=true;r.classList.remove('chosen');r.setAttribute('aria-pressed','false')});box.querySelector('.vc-glass').removeAttribute('aria-hidden');box.querySelector('.vc-glass').tabIndex=0;box.querySelector('.vc-door-toggle').textContent='Open door';box.querySelector('.vc-door-toggle').setAttribute('aria-expanded','false');if(!state.shelf)document.getElementById('vc-workbench').innerHTML=tray(inventory());}}
 if(b.dataset.shelf){const side=b.dataset.shelf[0];if(!state.open[side])return;state.shelf=b.dataset.shelf;state.bottle=null;draw(true);}
 if(b.hasAttribute('data-retract')){state.shelf=null;state.bottle=null;draw();}
 if(b.hasAttribute('data-bottle')){state.bottle=Number(b.dataset.bottle);const inv=inventory();document.querySelector('#vc-detail').innerHTML=details(inv.bins[state.shelf][state.bottle]);document.querySelectorAll('.vc-bottle').forEach(x=>x.classList.toggle('selected',x===b));document.querySelector('#vc-detail')?.scrollIntoView({behavior:'smooth',block:'nearest'});}
 if(b.hasAttribute('data-clear-bottle')){state.bottle=null;document.querySelector('#vc-detail').innerHTML=details(null);document.querySelectorAll('.vc-bottle').forEach(x=>x.classList.remove('selected'));}
});
})();
