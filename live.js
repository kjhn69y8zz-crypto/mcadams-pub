import {watchMenu} from './firebase-menu.js?v=2';
const data=window.PUB_DATA;
const original=data.wines.slice();
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\bch\b/g,'chateau').replace(/\bcab sauv\b/g,'cabernet sauvignon').replace(/\bcdp\b/g,'chateauneuf du pape').replace(/\b(19|20)\d\d\b/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function match(w){const n=norm(w.name),a=original.filter(v=>String(v.vintage)===String(w.vintage));const hits=a.filter(v=>norm(v.name)===n||norm(v.name).includes(n)||n.includes(norm(v.name)));return hits.length===1?hits[0]:null}
function status(window,peak){const year=new Date().getFullYear(),years=String(window).match(/\b\d{4}\b/g)?.map(Number)||[];if(years.length&&year<years[0])return 'Cellar for Later';if(!years.length&&!/now/i.test(window))return 'Ask host';if(years.length>1&&year>years[1])return 'Ask host - beyond window';return Number(peak)>year?'Ready to Enjoy · Still Developing':'Prime drinking window'}
function wine(w){const old=match(w)||{},text=String(w.type||'').toLowerCase(),group=old.group||(/sparkling/.test(text)?'Sparkling':/white/.test(text)?'Dry to off-dry whites':/fortified|dessert|port/.test(text+' '+w.grape)?'Sweet & fortified':/rose|rosé/.test(text)?'Rosé':'Red wines');return {...old,name:old.name||w.name,vintage:String(w.vintage||'NV'),region:old.region||w.region||w.appellation||'',country:w.country||old.country||'',style:old.style||[w.type,w.grape].filter(Boolean).join(' · '),grape:w.grape||old.grape||'',group,window:w.window||old.window||'',peak:w.optimal||old.peak||'',status:status(w.window||old.window||'',w.optimal||old.peak),quantity:w.quantity,inventoryName:w.name,type:w.type,shelfLocations:w.shelfLocations??null};}
for(const section of ['wine','whiskey','beer','games'])watchMenu(section,doc=>{
 if(!doc)return;
 window.PUB_LIVE=window.PUB_LIVE||{};window.PUB_LIVE[section]=true;
 if(section==='wine')data.wines=doc.items.filter(w=>w.quantity>0).map(wine).sort((a,b)=>a.group.localeCompare(b.group)||a.style.localeCompare(b.style)||a.name.localeCompare(b.name));
 if(section==='whiskey')data.whiskeys=doc.items;
 if(section==='beer'||section==='games')data[section]=doc.items;
 const page=location.hash.slice(1)||'home';if(page==='cellar'&&section==='wine')window.refreshVirtualCellar?.();else if(page===section||page==='home')route();
},err=>console.warn('Live menu unavailable',section,err.code));
