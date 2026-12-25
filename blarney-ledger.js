import {auth,isOwner,logout,observeAuth} from './firebase-menu.js?v=2';
import {getFirestore,doc,getDoc,getDocs,collection,setDoc,deleteDoc,serverTimestamp,runTransaction,query,where,onSnapshot,writeBatch} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
const db=getFirestore(auth.app),$=id=>document.getElementById(id),ref=(c,id)=>doc(db,c,id);
const status=m=>$('status').textContent=m,reportStatus=m=>$('reportStatus').textContent=m;
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
const displayDate=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const displayTime=()=>new Date().toTimeString().slice(0,5);
let user,owner=false,roster=new Map(),my=[],all=[],stops=[],sessionVersion=0;
const games=['English darts','American darts','Irish rings','Bankshot shuffleboard','Crokinole','Klask','Shut the Box','Tabletop cornhole','Chess','Trivial Pursuit','Mahjong','Monopoly','Catan','Clue','Rummikub','Poker (no stakes)','FIFA soccer','Golden Tee','Big Buck Hunter','Super Smash Bros.','Cornhole','Basketball','Volleyball','Pickleball','Bowling','Golf','Trivia night','Fantasy football','Fantasy baseball','Fantasy sports','Bass fishing tournament','Other game'];
for(const game of games){const opt=make('option');opt.value=game;$('games').append(opt)}
function typeChanged(){const social=$('type').value==='social';$('gameFields').hidden=social;$('socialHelp').hidden=!social;$('qualifies').required=social;$('titleLabel').textContent=social?'Name of gathering':'Game or event name';$('title').placeholder=social?'e.g. Game night, dinner, concert':'e.g. English darts';$('participantsTitle').textContent=social?'Attendees and contributions':'Signed participants and finishing places';$('participantsHelp').textContent=social?'Select each attendee, then identify organizers and hosts among them.':'Select each player. Assign the same finishing place for teammates; first place is the winner.';for(const row of $('people').children){row.querySelector('.game-role').hidden=social;row.querySelector('.social-role').hidden=!social}}
$('type').onchange=typeChanged;
function renderRoster(){
 const old=new Map([...$('people').children].map(x=>[x.dataset.uid,{attend:x.querySelector('.attend').checked,place:x.querySelector('select').value,organize:x.querySelector('.organize').checked,host:x.querySelector('.host').checked}]));
 $('people').replaceChildren();
 for(const [uid,name] of [...roster].sort((a,b)=>a[1].localeCompare(b[1]))){
  const row=make('div',undefined,'ledger-person');row.dataset.uid=uid;
  const lab=make('label'),attend=make('input');attend.type='checkbox';attend.className='attend';attend.checked=old.get(uid)?.attend??uid===user.uid;lab.append(attend,document.createTextNode(' '+name+(uid===user.uid?' (you)':'')));row.append(lab);
  const g=make('span',undefined,'game-role'),pl=make('label','Place '),select=make('select');select.setAttribute('aria-label','Finishing place for '+name);for(let i=1;i<=32;i++){const opt=make('option',String(i));opt.value=String(i);select.append(opt)}select.value=old.get(uid)?.place||'1';pl.append(select);g.append(pl);
  const s=make('span',undefined,'social-role');for(const [cl,txt] of [['organize','Organized'],['host','Hosted']]){const l=make('label'),ck=make('input');ck.type='checkbox';ck.className=cl;ck.checked=old.get(uid)?.[cl]||false;l.append(ck,document.createTextNode(' '+txt));ck.onchange=()=>{if(ck.checked)attend.checked=true;setEnabled()};s.append(l)}
  function setEnabled(){select.disabled=!attend.checked;for(const ck of s.querySelectorAll('input')){if(!attend.checked)ck.checked=false;ck.disabled=!attend.checked}}attend.onchange=setEnabled;row.append(g,s);$('people').append(row);setEnabled();
 }
 typeChanged();
}
async function syncDirectory(){
 if(!owner)return;
 const [members,existing]=await Promise.all([getDocs(collection(db,'members')),getDocs(collection(db,'ledgerRoster'))]);
 const wanted=new Map(members.docs.filter(m=>m.data().accepted===true&&m.data().status==='active').map(m=>[m.id,m.data().name]));
 if(!wanted.has(user.uid))wanted.set(user.uid,'Ignatius McAdams IV');
 let batch=writeBatch(db),n=0;
 async function flush(){if(n){await batch.commit();batch=writeBatch(db);n=0}}
 for(const [uid,name] of wanted){if(existing.docs.find(x=>x.id===uid)?.data().name===name)continue;batch.set(ref('ledgerRoster',uid),{name});if(++n>=400)await flush()}
 for(const snap of existing.docs)if(!wanted.has(snap.id)){batch.delete(snap.ref);if(++n>=400)await flush()}
 await flush();
}
async function refreshRoster(){
 if(owner)await syncDirectory();
 const data=await getDocs(collection(db,'ledgerRoster'));roster=new Map(data.docs.map(x=>[x.id,x.data().name]));renderRoster();
}
$('refreshRoster').onclick=async()=>{try{await refreshRoster();status('Signed member directory refreshed.')}catch{status('Unable to refresh the directory.')}};
function norm(s){return s.trim().toLowerCase().replace(/\s+/g,' ')}
async function fingerprint(parts){const bytes=new TextEncoder().encode(JSON.stringify(parts)),hash=await crypto.subtle.digest('SHA-256',bytes);return [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function getPoints(d,uid){return 1+Number(d.organizers.includes(uid))+Number(d.hosts.includes(uid))}
function sortedEntries(list){return list.slice().sort((a,b)=>(b.date+' '+b.time).localeCompare(a.date+' '+a.time)||b.id.localeCompare(a.id))}
function drawEntries(parent,list,review=false){
 parent.replaceChildren();if(!list.length){parent.append(make('p','No entries yet.'));return}
 for(const d of sortedEntries(list)){const row=make('article',undefined,'ledger-row'),label=d.type==='social'?'The Good Craic':'Game';row.append(make('h3',label+' · '+d.title),make('p',d.date+' · '+d.time+(d.round?' · '+d.round:'')+(d.variant?' · '+d.variant:'')+' · '+d.status));
 const names=d.participantUids.map((uid,i)=>(roster.get(uid)||d.participantNames[i])+(d.type==='social'?' ('+getPoints(d,uid)+' '+(getPoints(d,uid)===1?'point':'points')+')':' (place '+(d.places[uid]||'?')+')'));
 row.append(make('p',names.join(' · ')));if(d.score)row.append(make('p','Score: '+d.score));if(d.outsiders)row.append(make('p','Guests / outsiders: '+d.outsiders));if(d.notes)row.append(make('p',d.notes));if(d.ruling)row.append(make('p','Duke’s ruling: '+d.ruling));if(d.type==='game')row.append(make('p','Classification: '+d.classification,'muted'));
 if(review){const peers=all.filter(x=>x.id!==d.id&&x.status!=='duplicate'&&x.status!=='declined'&&x.type===d.type&&x.date===d.date&&norm(x.title)===norm(d.title)&&x.participantUids.some(u=>d.participantUids.includes(u)));if(peers.length)row.append(make('p','Possible related match(es) on the same date: '+peers.map(x=>x.time+(x.round?' '+x.round:'')).join(', '),'muted'));
 const inp=make('input');inp.maxLength=500;inp.placeholder='Optional ruling / explanation';inp.setAttribute('aria-label','Duke ruling for '+d.title);row.append(inp);
 for(const [txt,st] of [['Approve','approved'],['History only','history only'],['Reject','declined'],['Mark duplicate','duplicate']]){if(d.status===st)continue;const b=make('button',txt);b.type='button';b.onclick=async()=>{if(!confirm(txt+' this entry?'))return;b.disabled=true;try{await runTransaction(db,async tx=>{const rr=ref('ledgerEntries',d.id),snap=await tx.get(rr);if(!snap.exists())throw Error('Entry removed');tx.update(rr,{status:st,ruling:inp.value.trim(),reviewedAt:serverTimestamp()})})}catch{status('Ruling could not be saved.')}finally{b.disabled=false}};row.append(b)}
 }parent.append(row)}
}
function drawStats(parent,list,only){
 parent.replaceChildren();const totals=new Map();
 for(const d of list){if(!['approved','history only'].includes(d.status))continue;for(let i=0;i<d.participantUids.length;i++){const uid=d.participantUids[i];if(only&&uid!==only)continue;const name=roster.get(uid)||d.participantNames[i];if(d.type==='social'){if(d.status!=='approved')continue;const k=JSON.stringify([uid,'The Good Craic']);const v=totals.get(k)||{name,category:'The Good Craic',points:0};v.points+=getPoints(d,uid);totals.set(k,v)}else{const category=d.title+(d.variant?' · '+d.variant:'');const k=JSON.stringify([uid,category]);const v=totals.get(k)||{name,category,played:0,wins:0};v.played++;if(d.places[uid]===1)v.wins++;totals.set(k,v)}}}
 if(!totals.size){parent.append(make('p','No reviewed records yet.'));return}
 for(const t of totals.values())parent.append(make('p',t.name+' · '+t.category+' · '+(t.points!==undefined?t.points+' fellowship points':t.played+' played · '+t.wins+' wins · '+Math.round(100*t.wins/t.played)+'% win rate')));
}
function listen(){
 const base=collection(db,'ledgerEntries');
 stops.push(onSnapshot(query(base,where('participantUids','array-contains',user.uid)),snap=>{my=snap.docs.map(x=>({id:x.id,...x.data()}));drawEntries($('myEntries'),my);drawStats($('myStats'),my,user.uid)},()=>status('Unable to load your personal ledger.')));
 if(owner)stops.push(onSnapshot(base,snap=>{all=snap.docs.map(x=>({id:x.id,...x.data()}));drawEntries($('allEntries'),all,true);drawStats($('allStats'),all)},()=>status('Unable to load the Duke’s desk.')));
}
$('report').onsubmit=async e=>{
 e.preventDefault();const b=$('submit');b.disabled=true;reportStatus('');
 try{
 const type=$('type').value,title=$('title').value.trim(),date=$('date').value,time=$('time').value,round=$('round').value.trim(),social=type==='social',variant=social?'':$('variant').value.trim(),classification=social?'official':$('classification').value,score=social?'':$('score').value.trim(),outsiders=social?'':$('outsiders').value.trim(),notes=$('notes').value.trim();
 const people=[...$('people').children].filter(x=>x.querySelector('.attend').checked).sort((a,b)=>a.dataset.uid.localeCompare(b.dataset.uid));
 const participantUids=people.map(x=>x.dataset.uid),participantNames=participantUids.map(uid=>roster.get(uid)),organizers=social?people.filter(x=>x.querySelector('.organize').checked).map(x=>x.dataset.uid):[],hosts=social?people.filter(x=>x.querySelector('.host').checked).map(x=>x.dataset.uid):[];
 const places=social?{}:Object.fromEntries(people.map(x=>[x.dataset.uid,Number(x.querySelector('select').value)]));
 if(!title||!date||!time||date>displayDate()||new Date(date+'T'+time)>new Date())throw Error('Enter a completed event with a valid date and start time.');
 if(people.length>32||people.length<(social||!outsiders||classification!=='pending'?2:1))throw Error('Select at least two signed participants, or one signed participant plus an unsigned guest with Pending classification. Maximum 32.');
 if(!owner&&!participantUids.includes(user.uid))throw Error('You must be a participant to submit this entry.');
 if(social&&!$('qualifies').checked)throw Error('Confirm that this is an eligible completed gathering.');
 if(!social&&!outsiders&&!Object.values(places).includes(1))throw Error('Identify the winner or winning team.');
 if(!social&&!outsiders&&new Set(Object.values(places)).size<2)throw Error('Choose distinct finishing places for opponents; teammates share a place.');
 if(/\b[^\s@]+@[^\s@]+\.[^\s@]+\b/.test([title,variant,score,outsiders,round,notes].join(' ')))throw Error('Keep personal email addresses out of shared entries.');
 const id=await fingerprint([type,norm(title),norm(variant),date,time,norm(round),participantUids]);
 const existing=(owner?all:my).find(x=>x.id===id);
 if(existing)throw Error('This event is already in the ledger. Do not submit it again.');
 const related=(owner?all:my).filter(x=>x.type===type&&x.date===date&&norm(x.title)===norm(title)&&x.participantUids.some(uid=>participantUids.includes(uid))&&x.status!=='duplicate'&&x.status!=='declined');
 if(related.length&&!confirm('A similar entry already exists on this date. Submit only if this is a separate event or round. Continue?'))return;
 await setDoc(ref('ledgerEntries',id),{type,title,variant,date,time,round,classification,score,outsiders,notes,participantUids,participantNames,places,organizers,hosts,authorUid:user.uid,status:'submitted',createdAt:serverTimestamp()});
 reportStatus('Recorded once for everyone. Named members can see it in their private ledger. Awaiting the Duke’s review.');$('report').reset();$('date').value=displayDate();$('time').value=displayTime();$('people').replaceChildren();renderRoster();
 }catch(err){reportStatus(err.code==='permission-denied'?'The entry may already exist, your membership may have changed, or the ledger is unavailable. Check your entries before trying again.':err.message||'Unable to report event.')}finally{b.disabled=false}
};
$('savePreference').onclick=async()=>{try{await setDoc(ref('ledgerPreferences',user.uid),{emailOptIn:$('emailOptIn').checked,updatedAt:serverTimestamp()});$('prefStatus').textContent=$('emailOptIn').checked?'Email opt-in saved. Delivery will begin only after a mail service is enabled. Private in-app notifications are active.':'Email opt-in disabled. Private in-app notifications remain active.'}catch{$('prefStatus').textContent='Could not save your preference.'}};
$('signout').onclick=()=>logout();
observeAuth(async u=>{
 const version=++sessionVersion;for(const stop of stops)stop();stops=[];user=u;owner=!!u&&isOwner(u);my=[];all=[];roster=new Map();$('content').hidden=true;$('duke').hidden=true;$('signin').hidden=true;
 if(!u){$('signin').hidden=false;status('Sign in to access your ledger.');return}
 try{
 if(!owner){const membership=await getDoc(ref('members',u.uid)),d=membership.data();if(!u.emailVerified||d?.status!=='active'||d.email!==u.email){$('signin').hidden=false;status('Active signed membership required.');return}await setDoc(ref('ledgerRoster',u.uid),{name:d.name})}
 if(version!==sessionVersion)return;
 await refreshRoster();const pref=await getDoc(ref('ledgerPreferences',u.uid));if(version!==sessionVersion)return;$('emailOptIn').checked=pref.data()?.emailOptIn===true;
 $('date').max=displayDate();$('date').value=displayDate();$('time').value=displayTime();$('content').hidden=false;$('duke').hidden=!owner;status(owner?'Welcome, Your Grace.':'Welcome to your private Blarney Ledger.');listen();
 }catch(err){status('The secure shared ledger could not be reached. Please sign in again or contact the Duke.');$('signin').hidden=false}
});
