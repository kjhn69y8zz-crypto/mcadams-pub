import {auth,isOwner,logout,observeAuth} from './firebase-menu.js?v=2';
import {getFirestore,doc,getDoc,getDocs,collection,setDoc,deleteDoc,serverTimestamp,runTransaction,query,where,onSnapshot,writeBatch} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
const db=getFirestore(auth.app),$=id=>document.getElementById(id),ref=(c,id)=>doc(db,c,id);
const embeddedReport=new URLSearchParams(location.search).get('view')==='report'&&window.parent!==window;
if(embeddedReport){document.body.classList.add('embedded-report');for(const a of $('signin').querySelectorAll('a'))a.target='_top';const main=document.querySelector('main'),sendHeight=()=>window.parent.postMessage({kind:'mcadams-report-height',height:Math.ceil(main.getBoundingClientRect().height)+12},location.origin);if(typeof ResizeObserver!=='undefined')new ResizeObserver(sendHeight).observe(main);window.addEventListener('load',sendHeight);sendHeight();}

const status=m=>$('status').textContent=m,reportStatus=m=>$('reportStatus').textContent=m?'Séamus: '+m:'';
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
const displayDate=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const displayTime=()=>new Date().toTimeString().slice(0,5);
let publicRows=[],publicReady=false,publishTimer=null;
let signedRoster=new Map(),familyRoster=new Map(),familyReady=false,familyRequests=[],familyRecords=new Map(),familyBusy=false;
let traditionsRequests=[],traditionsBusy=false,profileFormId='',houseLinkHandled=false;
const requestedHouse=()=>{const id=new URLSearchParams(location.search).get('house')||'';return /^[a-f0-9]{64}$/.test(id)?id:''};
let houses=new Map(),housesReady=false,houseRows=[],houseRowsReady=false,houseRequests=[],houseBusy=false;let user,owner=false,roster=new Map(),my=[],all=[],stops=[],sessionVersion=0,rosterReady=false,entriesReady=false,submitting=false,historyTimer=null;
const pageSize=20,entryLimits=new Map();
function updateSubmitAvailability(){$('submit').disabled=!$('type').value||submitting;$('submit').textContent=submitting?'Sending to Séamus…':'Submit to Séamus';}
function updateLoadStatus(){const m=$('reportLoadStatus');m.textContent=!rosterReady||!familyReady?'Loading the participant directory…':!entriesReady?'Checking for previously recorded results…':'';updateSubmitAvailability();}
const gameCatalog=[
 {
  "label": "Pub Games",
  "division": "Pub & Tabletop Games",
  "games": [
   "English darts",
   "American darts",
   "Irish rings",
   "Bankshot shuffleboard",
   "Table shuffleboard",
   "Pool (8-ball)",
   "Pool (9-ball)",
   "Billiards",
   "Snooker",
   "Foosball",
   "Air hockey",
   "Table tennis",
   "Klask",
   "Crokinole",
   "Shut the Box",
   "Tabletop cornhole",
   "Ring toss",
   "Trivia night"
  ]
 },
 {
  "label": "Board, Card & Tabletop Games",
  "division": "Pub & Tabletop Games",
  "games": [
   "Chess",
   "Backgammon",
   "Go",
   "Othello",
   "Dominoes",
   "Trivial Pursuit",
   "Mahjong",
   "Monopoly",
   "Catan",
   "Clue",
   "Rummikub",
   "Poker (no stakes)",
   "Bridge",
   "Euchre",
   "Hearts",
   "Spades",
   "Gin Rummy",
   "Rummy",
   "Cribbage",
   "Canasta",
   "Pinochle",
   "Uno",
   "Phase 10",
   "Skip-Bo",
   "Yahtzee",
   "Scrabble",
   "Boggle",
   "Scattergories",
   "Pictionary",
   "Taboo",
   "Codenames",
   "Ticket to Ride",
   "Risk",
   "Sequence",
   "Sorry!",
   "Connect Four",
   "Jenga",
   "Battleship",
   "Carcassonne",
   "Azul",
   "Wingspan",
   "Splendor",
   "Mastermind"
  ]
 },
 {
  "label": "Digital Games",
  "division": "Digital Games",
  "games": [
   "FIFA soccer",
   "EA Sports FC",
   "Golden Tee",
   "Big Buck Hunter",
   "Super Smash Bros.",
   "Mario Kart",
   "Mario Party",
   "Rocket League",
   "Madden NFL",
   "NBA 2K",
   "NHL",
   "MLB The Show",
   "Wii Sports",
   "Wii Bowling",
   "Mario Tennis",
   "Street Fighter",
   "Tekken",
   "Mortal Kombat"
  ]
 },
 {
  "label": "Sporting Games",
  "division": "Sporting Games",
  "games": [
   "Cornhole",
   "Basketball",
   "Volleyball",
   "Beach volleyball",
   "Pickleball",
   "Bowling",
   "Golf",
   "Miniature golf",
   "Disc golf",
   "Tennis",
   "Badminton",
   "Squash",
   "Racquetball",
   "Soccer",
   "Baseball",
   "Softball",
   "Flag football",
   "Kickball",
   "Dodgeball",
   "Horseshoes",
   "Bocce",
   "Ladder toss",
   "Croquet",
   "Archery",
   "Bass fishing",
   "Bass fishing tournament"
  ]
 },
 {
  "label": "Season-long Competitions",
  "division": "Season-long Competitions",
  "games": [
   "Fantasy football",
   "Fantasy baseball",
   "Fantasy basketball",
   "Fantasy hockey",
   "Fantasy soccer",
   "Fantasy sports",
   "Sports pick'em (no stakes)"
  ]
 }
];
const otherGame='__other__';
let titleType='';
const seamusSay=m=>$('seamusPrompt').textContent=m;
const seamusOpening='Welcome! What is it you plan to log?';
function seamusTypePrompt(type){return ({game:'A game, is it? Choose what you played, then tell me who played and how it ended.',social:'A gathering! Tell me what brought you together and who attended.',fitness:'A bit of exercise does the soul good. Tell me what you did, how long you did it and who joined you.',adventure:'Fresh air and good company! Tell me where your adventure took you, how long it lasted and who was along.'})[type]||seamusOpening;}
function refreshGameTitles(){
 const picker=$('gameTitle'),previous=picker.value,known=new Map(gameCatalog.flatMap(group=>group.games.map(name=>[norm(name),name]))),historical=[];
 for(const d of (owner?all:my)){
   if(d.type!=='game'||!['approved','submitted','history only'].includes(d.status)||typeof d.title!=='string')continue;
   const title=d.title.trim(),key=norm(title);
   if(title&&title.length<=100&&!['other','other game',otherGame].includes(key)&&!known.has(key)){known.set(key,title);historical.push(title)}
 }
 picker.replaceChildren();
 const prompt=make('option','Choose a game…');prompt.value='';picker.append(prompt);
 for(const group of [...gameCatalog,{label:'Previously recorded games',games:historical}]){
   if(!group.games.length)continue;
   const optgroup=make('optgroup');optgroup.label=group.label;
   for(const title of [...group.games].sort((a,b)=>a.localeCompare(b))){const opt=make('option',title);opt.value=title;optgroup.append(opt)}
   picker.append(optgroup);
 }
 const other=make('option','Other');other.value=otherGame;picker.append(other);
 picker.value=[...picker.options].some(o=>o.value===previous)?previous:'';
 syncTitleField();
}
function syncTitleField(focus=false){
 const type=$('type').value,picker=$('gameTitle'),input=$('title'),game=type==='game',custom=game&&picker.value===otherGame,showInput=!!type&&(!game||custom);
 $('titleLabel').htmlFor=game?'gameTitle':'title';
 $('titleLabel').textContent=type==='social'?'Name of gathering':game?'Game or event name':'Activity name';
 picker.hidden=!game;picker.disabled=!game;picker.required=game;
 $('otherTitleLabel').hidden=!custom;input.hidden=!showInput;input.disabled=!showInput;input.required=showInput;
 input.placeholder=custom?'Enter game name':type==='social'?'e.g. Game night, dinner, concert':type==='fitness'?'e.g. Walk, cycling, strength training':'e.g. Hiking, fishing, kayaking';
 if(custom&&focus)input.focus();
}
function selectedTitle(type){
 const picker=$('gameTitle');
 if(type!=='game')return $('title').value.trim();
 if(picker.value!==otherGame)return picker.value.trim();
 const title=$('title').value.trim();
 if(!title||['other','other game',otherGame].includes(norm(title)))throw Error('Enter the actual name of the other game.');
 return [...picker.options].find(o=>o.value!==otherGame&&norm(o.value)===norm(title))?.value||title;
}
$('gameTitle').onchange=()=>{syncTitleField(true);const name=$('gameTitle').value;seamusSay(name===otherGame?'A new game, then! Give me its name and the result. The Duke will determine eligibility.':name?'Ah, '+name+'! Tell me who played and how it ended.':seamusTypePrompt('game'));};
refreshGameTitles();
let mode='individual';
const timed=d=>['fitness','adventure'].includes(typeof d==='string'?d:d.type);
const kindLabel=t=>({game:'Game',social:'The Good Craic',fitness:'The Long Game',adventure:'The Adventure'}[t]||t);
const fmt=n=>Number(n.toFixed(2)).toString();
function sharedActivity(d){return d.participantUids.length>=2||d.familyCompanion===true}
// Score fitness by participant and reported calendar date, not by entry.
// The daily tiers are 1 solo, 2 with two people, 3 with at least three people.
// Eligible unsigned family checkbox counts as one companion; no extra duration credit.
function fitnessCreditsByEntry(entries){
 const totals=new Map(),creditsByEntry=new Map();
 const fitness=entries.filter(d=>d.type==='fitness').slice().sort((a,b)=>(a.date+' '+a.time).localeCompare(b.date+' '+b.time)||String(a.id||'').localeCompare(String(b.id||'')));
 for(const d of fitness){
   const points=new Map();creditsByEntry.set(d,points);
   for(const uid of new Set(d.participantUids)){
     const key=JSON.stringify([uid,d.date]),day=totals.get(key)||{minutes:0,shared:0,group:0};
     const before=Number(day.minutes>=20)+Number(day.shared>=20)+Number(day.group>=20);
     const minutes=Math.max(0,Number(d.minutes)||0);
     const size=new Set(d.participantUids).size+Number(d.familyCompanion===true);
     day.minutes+=minutes;if(size>=2)day.shared+=minutes;if(size>=3)day.group+=minutes;
     totals.set(key,day);
     points.set(uid,Number(day.minutes>=20)+Number(day.shared>=20)+Number(day.group>=20)-before);
   }
 }
 return creditsByEntry;
}
function credits(d,uid,fitnessPoints){return d.type==='fitness'?(fitnessPoints?.get(d)?.get(uid)||0):d.minutes/60*(sharedActivity(d)?2:1)}
function timeOverlap(a,b){const start=d=>Date.parse(d.date+'T'+d.time);return start(a)<start(b)+b.minutes*60000&&start(b)<start(a)+a.minutes*60000&&a.participantUids.some(uid=>b.participantUids.includes(uid))}
const teamLabel=i=>i===1?'Winning team':i===2?'Second-place team':`Team · place ${i}`;
function selectedPeople(){
 return [...$('people').querySelectorAll('.ledger-person')].map(row=>({uid:row.querySelector('.member').value,place:mode==='team'?Number(row.closest('.team-group').dataset.place):Number(row.querySelector('.place').value),organize:false,host:false})).filter(p=>p.uid);
}
function updateOptions(){
 const selects=[...$('people').querySelectorAll('.member')], selected=new Set(selects.map(s=>s.value).filter(Boolean)), sortedRoster=[...roster].sort((a,b)=>a[1].localeCompare(b[1]));
 for(const sel of selects){const value=sel.value;sel.replaceChildren();const empty=make('option','Choose a participant…');empty.value='';sel.append(empty);for(const [uid,name] of sortedRoster){const opt=make('option',name+(uid===user?.uid?' (you)':''));opt.value=uid;opt.disabled=uid!==value&&selected.has(uid);sel.append(opt)}sel.value=value;}
 const full=selects.length>=32;$('addPerson').disabled=full;$('addTeam').disabled=full||$('people').querySelectorAll('.team-group').length>=32;for(const b of $('people').querySelectorAll('.add-team-player'))b.disabled=full;for(const b of $('people').querySelectorAll('.remove-team'))b.hidden=$('people').querySelectorAll('.team-group').length<=2;syncGuardianReport();
}
function addRow(parent,p={},place=1){
 if($('people').querySelectorAll('.ledger-person').length>=32)return;
 const row=make('div',undefined,'ledger-person'),label=make('label',mode==='social'?'Attendee':mode==='activity'?'Participant':'Player'),sel=make('select',undefined,'member');sel.setAttribute('aria-label',mode==='social'?'Choose attendee':mode==='activity'?'Choose participant':'Choose player');label.append(sel);row.append(label);
 const g=make('label','Finishing place','game-role'),rank=make('select',undefined,'place');rank.setAttribute('aria-label','Finishing place');for(let i=1;i<=32;i++){const opt=make('option',String(i));opt.value=String(i);rank.append(opt)}rank.value=String(p.place||place);g.append(rank);g.hidden=mode!=='individual';row.append(g);
 const social=make('span',undefined,'social-role');social.hidden=true;row.append(social);
 const rm=make('button','Remove','remove-person');rm.type='button';rm.onclick=()=>{row.remove();updateOptions()};row.append(rm);if(parent.classList.contains('team-group'))parent.insertBefore(row,parent.querySelector('.add-team-player'));else parent.append(row);
 updateOptions();if(p.uid&&roster.has(p.uid))sel.value=p.uid;updateOptions();sel.onchange=updateOptions;
}
function addGroup(players=[],count=2){
 const place=$('people').querySelectorAll('.team-group').length+1,group=make('section',undefined,'team-group');group.dataset.place=String(place);
 group.append(make('h3',teamLabel(place)));const remove=make('button','Remove team');remove.type='button';remove.className='remove-team';remove.onclick=()=>{if($('people').querySelectorAll('.team-group').length<=2)return;group.remove();[...$('people').querySelectorAll('.team-group')].forEach((g,i)=>{g.dataset.place=String(i+1);g.querySelector('h3').textContent=teamLabel(i+1)});updateOptions()};group.append(remove);const plus=make('button','+ Add teammate','add-team-player');plus.type='button';plus.onclick=()=>addRow(group,{},place);group.append(plus);$('people').append(group);
 for(const p of players)addRow(group,p,place);for(let i=players.length;i<count;i++)addRow(group,{},place);updateOptions();
}
function renderPlayers(previous=[]){
 $('people').replaceChildren();if(mode==='team'){const occupied=[...new Set(previous.map(p=>p.place||1))].sort((a,b)=>a-b);for(const place of occupied)addGroup(previous.filter(p=>(p.place||1)===place),2);while($('people').querySelectorAll('.team-group').length<2)addGroup([],2);}
 else{const defaults=previous.length?previous:[{uid:user?.uid,place:1}];for(const p of defaults)addRow($('people'),p);while($('people').children.length<(mode==='activity'?1:2))addRow($('people'),{},$('people').children.length+1);}
 updateOptions();
}
function typeChanged(){
 const type=$('type').value,social=type==='social',activity=timed(type),next=social?'social':activity?'activity':$('format').value,previous=selectedPeople();
 $('reportDetails').hidden=!type;updateSubmitAvailability();
 $('gameFields').hidden=type!=='game';$('socialHelp').hidden=!social;$('activityHelp').hidden=!activity;$('minutes').required=activity;$('qualifies').required=social;$('familyHelp').hidden=!(activity||social);if(!(activity||social))$('familyCompanion').checked=false;
 $('activityRule').textContent=type==='fitness'?'Daily fitness credits for 20 minutes: 1 alone, 2 with two people, or 3 with three or more people. Earn the highest qualifying daily tier; an eligible unsigned family companion counts toward the group. Extra time does not earn more.':'One credit per hour in nature, prorated; double with another member or eligible family companion.';
 if(type!==titleType){if(activity){$('time').value='';}else if(type&&!$('time').value){$('time').value=displayTime();}titleType=type;$('title').value='';$('gameTitle').value='';}syncTitleField();$('minutes').disabled=!activity;$('qualifies').disabled=!social;if($('startTimeHelp'))$('startTimeHelp').hidden=!activity;
 $('participantsTitle').textContent=social?'Attendees':activity?'Participants':next==='team'?'Teams and results':'Players and results';
 $('participantsHelp').textContent=social?'Choose everyone who attended; every registered attendee receives the same fellowship credit. Use the family checkbox for unsigned companions.':activity?'Choose only the registered participants who completed the activity. Use the family checkbox for unsigned companions.':next==='team'?'Choose each team’s players. The winning team is listed first; add teammates or additional teams if needed.':'Choose the players and their finishing places. For doubles or other team games, choose the team format above.';
 $('addPerson').hidden=next==='team';$('addPerson').textContent=social?'+ Add attendee':activity?'+ Add participant':'+ Add player';$('addTeam').hidden=next!=='team';
 if(next!==mode||!$('people').children.length){mode=next;renderPlayers(previous);}else updateOptions();
}
$('type').onchange=()=>{reportStatus('');typeChanged();suggestSoloReporter();seamusSay(seamusTypePrompt($('type').value))};$('format').onchange=typeChanged;
$('addPerson').onclick=()=>addRow($('people'),{},Math.min(32,$('people').children.length+1));$('addTeam').onclick=()=>addGroup([],1);
function renderRoster(){typeChanged();}
async function syncDirectory(existing,version=sessionVersion){
 if(!owner||version!==sessionVersion)return;
 const uid=user.uid;
 const members=await getDocs(collection(db,'members'));
 if(!owner||version!==sessionVersion)return;
 const wanted=new Map(members.docs.filter(m=>m.data().accepted===true&&m.data().status==='active').map(m=>[m.id,m.data().name]));
 if(!wanted.has(uid))wanted.set(uid,'Ignatius McAdams IV');
 const existingNames=new Map(existing.docs.map(x=>[x.id,x.data().name]));
 let batch=writeBatch(db),n=0;
 async function flush(){if(n){if(!owner||version!==sessionVersion)throw Error('Session changed');await batch.commit();batch=writeBatch(db);n=0}}
 for(const [id,name] of wanted){if(existingNames.get(id)===name)continue;batch.set(ref('ledgerRoster',id),{name});if(++n>=400)await flush()}
 for(const snap of existing.docs)if(!wanted.has(snap.id)){batch.delete(snap.ref);if(++n>=400)await flush()}
 await flush();return wanted;
}
function installRoster(signed,version){
 if(version!==sessionVersion)return;
 signedRoster=signed;const next=new Map([...signedRoster,...familyRoster]);
 const changed=next.size!==roster.size||[...next].some(([id,name])=>roster.get(id)!==name);
 roster=next;rosterReady=true;updateLoadStatus();
 const reporter=$('reporter'),old=reporter.value;reporter.replaceChildren(new Option('Choose your name…',''));for(const [uid,name] of [...signedRoster].sort((a,b)=>a[1].localeCompare(b[1])))reporter.add(new Option(name,uid));if(signedRoster.has(old))reporter.value=old;
 renderHouses();
 if(owner)schedulePublish();
 if(changed||!$('people').children.length){renderRoster();const first=$('people').querySelector('.member');if(first&&!selectedPeople().length&&roster.has(user?.uid)){first.value=user.uid;updateOptions()}if(entriesReady&&!embeddedReport){drawStandings();if(owner)scheduleHistory(version)}}
}
async function refreshRoster(version=sessionVersion,memberName,background=false){
 const data=await getDocs(collection(db,'ledgerRoster'));
 if(version!==sessionVersion)return;
 const next=new Map(data.docs.map(x=>[x.id,x.data().name]));
 // A just-signed member may not have a names-only directory record yet.
 if(!owner&&memberName&&next.get(user.uid)!==memberName){
   const uid=user.uid;await setDoc(ref('ledgerRoster',uid),{name:memberName});if(version!==sessionVersion)return;next.set(uid,memberName);
 }
 if(owner&&!next.has(user.uid))next.set(user.uid,'Ignatius McAdams IV');
 installRoster(next,version);
 if(owner){
   const reconcile=async()=>{const wanted=await syncDirectory(data,version);if(wanted)installRoster(wanted,version)};
   if(background){setTimeout(()=>{if(version===sessionVersion)reconcile().catch(()=>{if(version===sessionVersion)$('rosterStatus').textContent='Directory loaded; automatic refresh could not finish. You can refresh from the Duke’s desk.'})},100)}
   else await reconcile();
 }
}
$('refreshRoster').onclick=async()=>{const version=sessionVersion;try{await refreshRoster(version);if(version===sessionVersion)status('Signed member directory refreshed.')}catch{if(version===sessionVersion)status('Unable to refresh the directory.')}};
function norm(s){return s.trim().toLowerCase().replace(/\s+/g,' ')}
async function fingerprint(parts){const bytes=new TextEncoder().encode(JSON.stringify(parts)),hash=await crypto.subtle.digest('SHA-256',bytes);return [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function getPoints(d,uid){return 1}
function sortedEntries(list){return list.slice().sort((a,b)=>(b.date+' '+b.time).localeCompare(a.date+' '+a.time)||b.id.localeCompare(a.id))}
function resultGroups(d){const groups=new Map();for(let i=0;i<d.participantUids.length;i++){const uid=d.participantUids[i],place=d.places[uid]||0,name=roster.get(uid)||d.participantNames[i];if(!groups.has(place))groups.set(place,[]);groups.get(place).push(name)}return [...groups].sort((a,b)=>a[0]-b[0]);}
function isTeamGame(d){return d.type==='game'&&(/^(Doubles|Team play)(?:$| · )/.test(d.variant||'')||resultGroups(d).some(([,names])=>names.length>1));}
function gameVariant(d){if(!isTeamGame(d))return d.variant||'';if(/^(Doubles|Team play)(?:$| · )/.test(d.variant||''))return d.variant;const groups=resultGroups(d),format=groups.length===2&&groups.every(([,names])=>names.length===2)?'Doubles':'Team play';return format+(d.variant?' · '+d.variant:'');}
function drawEntries(parent,list,review=false){
 parent.replaceChildren();if(!list.length){parent.append(make('p','No entries yet.'));return}
 const limit=entryLimits.get(parent.id)||pageSize;
 for(const d of sortedEntries(list).slice(0,limit)){const row=make('article',undefined,'ledger-row'),label=kindLabel(d.type);row.append(make('h3',label+' · '+d.title),make('p',d.date+' · '+d.time+(d.round?' · '+d.round:'')+(gameVariant(d)?' · '+gameVariant(d):'')+' · '+d.status));
 const names=d.participantUids.map((uid,i)=>(roster.get(uid)||d.participantNames[i])+(d.type==='social'?' ('+getPoints(d,uid)+' '+(getPoints(d,uid)===1?'point':'points')+')':d.type==='fitness'?' (daily cap applies)':timed(d)?' ('+fmt(credits(d))+' credits)':' (place '+(d.places[uid]||'?')+')'));
 if(isTeamGame(d)){for(const [place,members] of resultGroups(d)){const item=make('div',undefined,'team-result');item.append(make('strong',teamLabel(place)),make('p',members.join(' & ')));row.append(item)}}else row.append(make('p',names.join(' · ')));if(timed(d))row.append(make('p',d.minutes+' minutes · '+(sharedActivity(d)?(d.type==='fitness'?'shared (daily group bonus applies)':'shared (double credit)'):'solo')));if(d.familyCompanion===true)row.append(make('p','Eligible unsigned family / partner companion included (no points awarded to the companion).'));if(d.score)row.append(make('p','Score: '+d.score));if(d.outsiders)row.append(make('p','Guests / outsiders: '+d.outsiders));if(d.notes)row.append(make('p',d.notes));if(d.ruling)row.append(make('p','Duke’s ruling: '+d.ruling));if(d.type==='game')row.append(make('p','Classification: '+d.classification,'muted'));
 if(review){if(d.unverifiedReport)row.append(make('p','No-login report · reporter identity not verified','muted'));if(d.representedUid){const profile=familyRecords.get(d.representedUid);row.append(make('p','Reported on behalf of '+(roster.get(d.representedUid)||'family participant')+' by '+(signedRoster.get(d.authorUid)||'Unknown reporter')+'. '+(profile?.parentUid===d.authorUid?'Listed guardian (verify identity).':'Not the listed guardian; confirm authorization before approving.'),'muted'))}const overlap=timed(d)?all.filter(x=>x.id!==d.id&&timed(x)&&['submitted','approved'].includes(x.status)&&timeOverlap(d,x)):[];if(overlap.length)row.append(make('p','Overlapping timed activity — review before approving: '+overlap.map(x=>x.title+' '+x.date+' '+x.time).join(', '),'muted'));const peers=all.filter(x=>x.id!==d.id&&x.status!=='duplicate'&&x.status!=='declined'&&x.type===d.type&&x.date===d.date&&norm(x.title)===norm(d.title)&&x.participantUids.some(u=>d.participantUids.includes(u)));if(peers.length)row.append(make('p','Possible related match(es) on the same date: '+peers.map(x=>x.time+(x.round?' '+x.round:'')).join(', '),'muted'));
 const inp=make('input');inp.maxLength=500;inp.placeholder='Optional ruling / explanation';inp.setAttribute('aria-label','Duke ruling for '+d.title);row.append(inp);
 for(const [txt,st] of [['Approve','approved'],['History only','history only'],['Reject','declined'],['Mark duplicate','duplicate']]){if(d.status===st)continue;const b=make('button',txt);b.type='button';b.onclick=async()=>{if(st==='approved'&&overlap.some(x=>x.status==='approved')){status('This overlaps an already approved fitness or outdoor activity. Resolve the duplicate first.');return}if(!confirm(st==='approved'&&d.representedUid?'Confirm guardian authorization and approve this entry?':txt+' this entry?'))return;b.disabled=true;try{await runTransaction(db,async tx=>{const rr=ref('ledgerEntries',d.id),snap=await tx.get(rr);if(!snap.exists())throw Error('Entry removed');tx.update(rr,{status:st,ruling:inp.value.trim(),reviewedAt:serverTimestamp()})})}catch{status('Ruling could not be saved.')}finally{b.disabled=false}};row.append(b)}
 }parent.append(row)}
 if(list.length>limit){const more=make('button','Show '+Math.min(pageSize,list.length-limit)+' more ('+Math.min(limit,list.length)+' of '+list.length+')','ledger-more');more.type='button';more.onclick=()=>{entryLimits.set(parent.id,limit+pageSize);drawEntries(parent,list,review)};parent.append(more)}
}
function drawStats(parent,list,only){
 parent.replaceChildren();const totals=new Map(),fitnessPoints=fitnessCreditsByEntry(list.filter(d=>d.status==='approved'));
 for(const d of list){if(!['approved','history only'].includes(d.status))continue;for(let i=0;i<d.participantUids.length;i++){const uid=d.participantUids[i];if(only&&uid!==only)continue;const name=roster.get(uid)||d.participantNames[i];if(d.type!=='game'){if(d.status!=='approved')continue;const category=kindLabel(d.type),k=JSON.stringify([uid,category]);const v=totals.get(k)||{name,category,points:0};v.points+=timed(d)?credits(d,uid,fitnessPoints):getPoints(d,uid);totals.set(k,v)}else{const category=d.title+(gameVariant(d)?' · '+gameVariant(d):'');const k=JSON.stringify([uid,category]);const v=totals.get(k)||{name,category,played:0,wins:0};v.played++;if(d.places[uid]===1)v.wins++;totals.set(k,v)}}}
 if(!totals.size){parent.append(make('p','No reviewed records yet.'));return}
 for(const t of totals.values())parent.append(make('p',t.name+' · '+t.category+' · '+(t.points!==undefined?fmt(t.points)+(t.category==='The Good Craic'?' fellowship points':' activity credits'):t.played+' played · '+t.wins+' wins · '+Math.round(100*t.wins/t.played)+'% win rate')));
}
const seasonYear=d=>{const [y,m,day]=d.split('-').map(Number);return y+Number(m===12&&day>=25)};
const currentSeason=()=>{const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(p=>[p.type,p.value]));return seasonYear(parts.year+'-'+parts.month+'-'+parts.day)};
let standingJumped=false,houseJumped=false,foundingInitVersion=-1;
function drawStandingTable(parent,title,rows,kind){
 const social=kind==='social',pointKind=kind!=='game',pointCols=social?['Events','Points']:['Activities','Credits'];
 const section=make('section');section.append(make('h3',title));const table=make('table',undefined,'standing-table'),head=make('thead'),hr=make('tr');
 table.setAttribute('role','table');head.setAttribute('role','rowgroup');hr.setAttribute('role','row');
 const columns=['Rank','Member',...(pointKind?pointCols:['Played','Wins','Win %'])];
 for(const c of columns){const th=make('th',c);th.scope='col';th.setAttribute('role','columnheader');hr.append(th)}head.append(hr);table.append(head);
 const body=make('tbody'),rate=p=>p.wins/p.played;body.setAttribute('role','rowgroup');
 rows.sort((a,b)=>pointKind?(b.points-a.points||a.name.localeCompare(b.name)):(rate(b)-rate(a)||a.name.localeCompare(b.name)));
 let rank=0,previous=null;
 rows.forEach((p,i)=>{const score=pointKind?p.points:rate(p);if(previous===null||score!==previous)rank=i+1;previous=score;const tr=make('tr');const values=[String(rank),p.name,...(pointKind?[String(p.played),fmt(p.points)]:[String(p.played),String(p.wins),Math.round(100*rate(p))+'%'])];values.forEach((v,i)=>{const cell=make('td',v);cell.dataset.label=columns[i];cell.setAttribute('role','cell');tr.append(cell)});tr.setAttribute('role','row');body.append(tr)});
 table.append(body);section.append(table);parent.append(section);
}
// Competitive Cup points use absolute targets, not the strongest member's record.
function competitiveCupScore(played,wins){
 const winRate=played>0?wins/played:0;
 const performance=30*winRate*Math.min(Math.max(played,0),10)/10,participation=30*Math.min(Math.max(played,0),50)/50;
 return {performance,participation,total:performance+participation,qualifies:true};
}
function drawCupRows(parent,rows){
 parent.replaceChildren(make('h3','Blarney Cup standings'),make('p','Competitive games 60% · Fitness 15% · Outdoors 15% · Fellowship 10%','cup-rule'),make('p','Anyone with approved results can rank in the Cup. Game performance credit builds over the first 10 matches; participation credit builds over 50. Fitness earns 1 credit alone, 2 with two people, or 3 with three or more people (20 minutes at the qualifying tier per person per day); outdoors earns double raw credit when shared; each eligible gathering earns one fellowship credit per attendee.'));
 if(!rows.length){parent.append(make('p','No approved results yet.'));return}
 const columns=['Rank','Participant','Games played','Win %','Performance / 30','Participation / 30','Games / 60','Fitness / 15','Outdoors / 15','Fellowship / 10','Cup / 100'];
 const wrap=make('div',undefined,'cup-scroll'),table=make('table',undefined,'standing-table cup-table'),head=make('thead'),hr=make('tr');
 for(const label of columns){const th=make('th',label);th.scope='col';hr.append(th)}head.append(hr);table.append(head);
 const body=make('tbody');rows=rows.slice().sort((a,b)=>b.total-a.total||b.played-a.played||a.name.localeCompare(b.name));let rank=0,last=null;
 rows.forEach((p,i)=>{if(last===null||Math.abs(last-p.total)>1e-9)rank=i+1;last=p.total;const tr=make('tr');
 [String(rank),p.name,String(p.played),p.played?Math.round(100*p.wins/p.played)+'%':'—',fmt(p.performance),fmt(p.participation),fmt(p.gameScore),fmt(p.fitnessScore),fmt(p.adventureScore),fmt(p.socialScore),fmt(p.total)].forEach((value,i)=>{const td=make('td',value);td.dataset.label=columns[i]==='Participant'?'Member':columns[i];tr.append(td)});body.append(tr)});
 table.append(body);wrap.append(table);parent.append(wrap,make('p','Relative fitness, outdoors and fellowship points are calculated within the selected standings group. Ranks use unrounded totals; ties share a rank. Pending and friendly results do not add Cup points.','muted'));
}
function drawCup(approved,pending){
 const season=Number($('standingSeason').value)||currentSeason();
 drawCupRows($('cupStandings'),publicSeason(season,approved).cup);
}
const gameDivisions=[...new Set(gameCatalog.map(g=>g.division))].map(division=>[division,gameCatalog.filter(g=>g.division===division).flatMap(g=>g.games)]);
function gameDivision(title){const name=norm(title);return gameDivisions.find(([,games])=>games.some(g=>norm(g)===name))?.[0]||(/^fantasy\b/.test(name)?'Season-long Competitions':'Other ratified games')}
function drawDivisions(results){
 const parent=$('divisionTables');parent.replaceChildren();const groups=new Map();
 for(const d of results){if(d.type!=='game'||d.classification==='friendly')continue;const title=gameDivision(d.title);if(!groups.has(title))groups.set(title,new Map());const g=groups.get(title);d.participantUids.forEach((uid,i)=>{if(!owner&&uid!==user.uid)return;const p=g.get(uid)||{name:roster.get(uid)||d.participantNames[i]||'Member',played:0,wins:0};p.played++;p.wins+=Number(d.places[uid]===1);g.set(uid,p)})}
 if(!groups.size){parent.append(make('p','No competitive division results yet.'));return}
 parent.append(make('p','Division results are separate for comparison; all matches are pooled for the single 60-point competitive Cup category.','muted'));
 for(const title of [...gameDivisions.map(g=>g[0]),'Other ratified games']){const g=groups.get(title);if(g?.size)drawStandingTable(parent,title,[...g.values()],'game')}
}
// Aggregate only approved scoring data. Never publish contact details, entry IDs, dates,
// notes, participants' raw records, rulings, or pending submissions.
const safePublicLabel=s=>String(s||'').replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g,'[private]').slice(0,180);
function publicSeason(season,entries,houseMembers=null){
 const inHouse=uid=>roster.has(uid)&&(!houseMembers||houseMembers.has(uid));
 const approved=entries.filter(d=>(!houseMembers||d.participantUids.some(inHouse))&&d.status==='approved'&&!(d.type==='game'&&d.classification==='friendly')&&seasonYear(d.date)===season);
 const cup=new Map(),groups=new Map(),divisions=new Map(),fitnessPoints=fitnessCreditsByEntry(approved);
 function getRow(map,uid){if(!map.has(uid))map.set(uid,{name:safePublicLabel(roster.get(uid)||'Former member'),played:0,wins:0,points:0});return map.get(uid)}
 function group(map,title,kind){if(!map.has(title))map.set(title,{title:safePublicLabel(title),kind,rows:new Map()});return map.get(title).rows}
 for(const d of approved){
   const title=d.type==='social'?'The Good Craic · fellowship':timed(d)?kindLabel(d.type)+(d.type==='fitness'?' · fitness':' · outdoors'):d.title+(gameVariant(d)?' · '+gameVariant(d):' · Singles / individual');
   for(const uid of d.participantUids){
     if(!inHouse(uid))continue;
     if(!cup.has(uid))cup.set(uid,{name:safePublicLabel(roster.get(uid)),played:0,wins:0,fitness:0,social:0,adventure:0,shared:0,fitnessEvents:0,outdoorEvents:0,socialEvents:0});
     const p=cup.get(uid),g=getRow(group(groups,title,d.type),uid);g.played++;if(sharedActivity(d))p.shared++;if(d.type==='fitness')p.fitnessEvents++;if(d.type==='adventure')p.outdoorEvents++;if(d.type==='social')p.socialEvents++;
     if(d.type==='game'){const win=Number(d.places[uid]===1);p.played++;p.wins+=win;g.wins+=win;const v=getRow(group(divisions,gameDivision(d.title),'game'),uid);v.played++;v.wins+=win}
     else if(d.type==='social'){const points=getPoints(d,uid);p.social+=points;g.points+=points}
     else if(timed(d)){const points=credits(d,uid,fitnessPoints);p[d.type]+=points;g.points+=points}
   }
 }
 const rows=[...cup.values()],maximum=key=>Math.max(0,...rows.map(p=>p[key])),leaders={fitness:maximum('fitness'),social:maximum('social'),adventure:maximum('adventure')};
 for(const p of rows){const score=competitiveCupScore(p.played,p.wins);p.performance=score.performance;p.participation=score.participation;p.qualified=true;p.gameScore=score.total;p.fitnessScore=leaders.fitness?p.fitness/leaders.fitness*15:0;p.socialScore=leaders.social?p.social/leaders.social*10:0;p.adventureScore=leaders.adventure?p.adventure/leaders.adventure*15:0;p.total=p.gameScore+p.fitnessScore+p.socialScore+p.adventureScore}
 const pack=map=>[...map.values()].map(g=>({title:g.title,kind:g.kind,rows:[...g.rows.values()]}));
 return {season,scoringVersion:2,summary:{fitnessDailyCap:true,fitnessGroupTier:3,games:approved.filter(x=>x.type==='game').length,gatherings:approved.filter(x=>x.type==='social').length,activities:approved.filter(timed).length,shared:approved.filter(sharedActivity).length,fitness:approved.filter(d=>d.type==='fitness').length,outdoors:approved.filter(d=>d.type==='adventure').length},cup:rows,divisions:pack(divisions),groups:pack(groups),publishedAt:serverTimestamp()};
}
let publishing=false;
async function publishPublicStandings(manual=false){
 const message=t=>$('publishStatus').textContent=t;
 if(!owner)return;
 if(!entriesReady||!rosterReady||!familyReady){if(manual)message('Still loading the secure Ledger and member directory. Please try again when they are ready.');return}
 if(publishing){if(manual)message('Publishing is already in progress…');schedulePublish();return}
 publishing=true;$('publishStandings').disabled=true;message('Publishing approved standings…');
 const version=sessionVersion;
 try{
   const years=[...new Set([currentSeason(),...all.filter(x=>typeof x.date==='string').map(x=>seasonYear(x.date)).filter(y=>y>=2027&&y<=2200)])];
   const entries=all.slice(),houseSnapshot=[...houses];let batch=writeBatch(db),count=0;
   for(const year of years)batch.set(ref('publicStandings',String(year)),publicSeason(year,entries));
   await batch.commit();
   if(version!==sessionVersion)return;
   if(housesReady){
     batch=writeBatch(db);
     for(const [id,h] of houseSnapshot)for(const year of years){
       batch.set(ref('houseStandings',id+'_'+year),{...publicSeason(year,entries,new Set(h.memberUids)),houseId:id});
       if(++count>=15){await batch.commit();if(version!==sessionVersion)return;batch=writeBatch(db);count=0}
     }
     if(count)await batch.commit();
   }
   if(version===sessionVersion)message('Public standings refreshed'+(housesReady?' for all members and their houses':' for all members; house directory is still loading')+'. '+new Date().toLocaleTimeString());
 }catch(e){if(version===sessionVersion)message('Unable to finish publishing standings. '+(e.code==='permission-denied'?'Check the deployed Firebase rules.':'Try again after reloading the Ledger.'))}
 finally{publishing=false;$('publishStandings').disabled=false}
}
function schedulePublish(){if(!owner||!entriesReady||!rosterReady||!familyReady)return;clearTimeout(publishTimer);publishTimer=setTimeout(()=>publishPublicStandings(),350)}
$('publishStandings').onclick=()=>publishPublicStandings(true);

function replaceOptions(select,placeholder,values){
 const old=select.value;select.replaceChildren(new Option(placeholder,''),...values.map(([id,name])=>new Option(name,id)));if(values.some(([id])=>id===old))select.value=old;
}
function visibleHouses(){return [...houses].sort((a,b)=>a[1].name.localeCompare(b[1].name))}
function syncHouseForm(){
 const action=$('houseAction').value,creating=action==='create',uid=$('houseMember').value;
 $('houseNameWrap').hidden=!creating;$('houseName').disabled=!creating;$('houseName').required=creating;
 $('houseChoiceWrap').hidden=creating;$('houseChoice').disabled=creating;$('houseChoice').required=!creating;
 const eligible=visibleHouses().filter(([,h])=>uid&&(action==='leave'?h.memberUids.includes(uid):!h.memberUids.includes(uid)));
 replaceOptions($('houseChoice'),'Choose a house…',eligible.map(([id,h])=>[id,h.name]));
 $('houseSubmit').disabled=!housesReady||!rosterReady||houseBusy||!uid||(!creating&&!eligible.length);
}
function jumpToStandings(){if(!embeddedReport&&!standingJumped&&location.hash==='#standings'){standingJumped=true;requestAnimationFrame(()=>$('standings').scrollIntoView({block:'start'}))}}
function jumpToHouses(){
 if(embeddedReport||houseJumped||location.hash!=='#houses'||!housesReady||!rosterReady||!familyReady||!(owner?entriesReady:publicReady))return;
 houseJumped=true;requestAnimationFrame(()=>$('houses').scrollIntoView({block:'start'}));
}
async function ensureFoundingHouse(version){
 if(!owner||!housesReady||version!==sessionVersion||foundingInitVersion===version)return;
 foundingInitVersion=version;
 const uid=user.uid;
 try{
   const id=await fingerprint(['house',norm('House of McAdams')]);
   if(!owner||version!==sessionVersion)return;
   const found=visibleHouses().find(([,h])=>norm(h.name)===norm('House of McAdams'));const targetId=found?.[0]||id;
   await runTransaction(db,async tx=>{
     const href=ref('houses',targetId),existing=await tx.get(href);
     const text='Each Christmas, the House of McAdams will recognize and reward its own Blarney Cup champion. This is our house tradition, not a requirement for other houses.';
     if(!existing.exists())tx.set(href,{name:'House of McAdams',memberUids:[uid],traditions:text});
     else if(!('traditions' in existing.data()))tx.update(href,{traditions:text});
   });
 }catch(e){if(version===sessionVersion){foundingInitVersion=-1;$('houseReviewStatus').textContent='The founding House could not be initialized. Reload the Duke’s Ledger to retry.'}}
}
function renderHouses(){
 if(embeddedReport)return;
 const sorted=visibleHouses();
 replaceOptions($('houseScope'),'All Blarney Games members',sorted.map(([id,h])=>[id,h.name]));
 if(housesReady&&!houseLinkHandled){houseLinkHandled=true;const id=requestedHouse();if(houses.has(id))$('houseScope').value=id;}
 replaceOptions($('houseMember'),'Choose your name…',[...signedRoster].sort((a,b)=>a[1].localeCompare(b[1])));
 const directory=$('houseDirectory');directory.replaceChildren();
 if(!housesReady)directory.append(make('p','Loading houses…'));
 else if(!sorted.length)directory.append(make('p','No houses yet. Establish the first House of Blarney below.'));
 for(const [id,h] of sorted){
   const article=make('article'),names=h.memberUids.filter(uid=>roster.has(uid)).map(uid=>roster.get(uid)).sort((a,b)=>a.localeCompare(b));
   const button=make('a','Open house page','pill');button.href=houseUrl(id);
   article.append(make('h3',h.name),make('p',names.length?names.join(' · '):'No active members yet.'),button);directory.append(article);
 }
 syncHouseForm();renderFamilyForm();if(owner){renderHouseReview();renderFamilyReview();renderTraditionsReview()}renderHouseProfile();jumpToHouses();
}
$('houseAction').onchange=syncHouseForm;$('houseMember').onchange=syncHouseForm;
$('houseRequest').onsubmit=async e=>{
 e.preventDefault();if(houseBusy||!housesReady||!rosterReady)return;
 const authorUid=$('houseMember').value,action=$('houseAction').value,name=action==='create'?$('houseName').value.trim():'',houseId=action==='create'?'':$('houseChoice').value;
 const msg=t=>$('houseRequestStatus').textContent=t;
 if(!signedRoster.has(authorUid)||!$('houseConsent').checked)return;
 if(action==='create'&&(name.length<3||name.length>80||name.includes('@'))){msg('Choose a public house name of 3–80 characters, without email addresses.');return}
 if(action==='create'&&visibleHouses().some(([,h])=>norm(h.name)===norm(name))){msg('A house with that name already exists. Request to join it instead.');return}
 if(action!=='create'&&(!houses.has(houseId)||(action==='leave')!==houses.get(houseId).memberUids.includes(authorUid))){msg('Choose an eligible house.');return}
 houseBusy=true;syncHouseForm();msg('Sending your request…');
 try{await setDoc(doc(collection(db,'houseRequests')),{authorUid,action,name,houseId,consent:true,status:'pending',createdAt:serverTimestamp()});$('houseRequest').reset();msg('Request received. The Duke will review it. No confirmation email is required.')}
 catch(e){msg('Unable to send your house request. Please try again or contact the Duke.')}
 finally{houseBusy=false;syncHouseForm()}
};
function renderHouseReview(){
 const target=$('houseReviewList');target.replaceChildren();
 if(!houseRequests.length){target.append(make('p','No pending house requests.'));return}
 for(const item of houseRequests){
   const d=item.data(),person=roster.get(d.authorUid)||'Inactive or unknown member',house=d.action==='create'?d.name:houses.get(d.houseId)?.name||'Unknown house';
   const row=make('article');row.append(make('h3',person),make('p',({create:'Establish ',join:'Join ',leave:'Leave '})[d.action]+house));
   for(const [label,approve] of [['Approve',true],['Decline',false]]){
     const btn=make('button',label);btn.type='button';btn.onclick=async()=>{
       if(!owner)return;if(approve&&!confirm('Confirm you have verified this request with the member. Approve '+person+'’s request to '+d.action+' '+house+'?'))return;
       for(const b of row.querySelectorAll('button'))b.disabled=true;
       const status=t=>$('houseReviewStatus').textContent=t;status('Reviewing request…');
       try{
         await reviewHouseRequest(item,approve);status(approve?'House request approved. Public standings will refresh automatically.':'House request declined.');
       }catch(err){status(err.code==='permission-denied'?'Unable to review. Check the deployed rules.':err.message||'Unable to review.');for(const b of row.querySelectorAll('button'))b.disabled=false}
     };row.append(btn);
   }
   target.append(row);
 }
}
async function reviewHouseRequest(item,approve){
 const d=item.data();
 const houseId=d.action==='create'?await fingerprint(['house',norm(d.name)]):d.houseId;
 await runTransaction(db,async tx=>{
   const current=await tx.get(item.ref);if(!current.exists()||current.data().status!=='pending')throw Error('This request has already been reviewed.');
   if(approve){
     const member=await tx.get(ref('ledgerRoster',d.authorUid));if(!member.exists())throw Error('This member is not on the active directory.');
     const href=ref('houses',houseId),h=await tx.get(href);
     if(d.action==='create'){
       if(h.exists())throw Error('A house with that name already exists. Decline this request and ask the member to join it.');
       tx.set(href,{name:d.name,memberUids:[d.authorUid]});
     }else{
       if(!h.exists())throw Error('The house is no longer available.');
       const members=new Set(h.data().memberUids);if(d.action==='join')members.add(d.authorUid);else members.delete(d.authorUid);
       if(members.size>100)throw Error('This house has reached its 100-member limit.');
       tx.update(href,{memberUids:[...members]});
     }
   }
   tx.update(item.ref,{status:approve?'approved':'declined',reviewedAt:serverTimestamp()});
 });
}
function syncGuardianReport(){
 const active=!owner&&$('guardianReport').checked;
 $('guardianParticipantWrap').hidden=!active;$('guardianParticipant').disabled=!active;$('guardianParticipant').required=active;
 const selected=selectedPeople().map(p=>p.uid);
 replaceOptions($('guardianParticipant'),'Choose a family participant in the event…',selected.filter(uid=>familyRoster.has(uid)).map(uid=>[uid,familyRoster.get(uid)]));
}
$('guardianReport').onchange=syncGuardianReport;
function suggestSoloReporter(){if(owner||!timed($('type').value)||$('guardianReport').checked)return;const uid=$('reporter').value,first=$('people').querySelector('.member');if(first&&!selectedPeople().length&&signedRoster.has(uid)){first.value=uid;updateOptions();}}
$('reporter').onchange=suggestSoloReporter;
function renderFamilyForm(){
 if(embeddedReport)return;
 replaceOptions($('familyParent'),'Choose your name…',[...signedRoster].sort((a,b)=>a[1].localeCompare(b[1])));
 syncFamilyForm();
}
function syncFamilyForm(){
 if(embeddedReport)return;
 const parent=$('familyParent').value,adding=$('familyAction').value==='add';
 replaceOptions($('familyHouse'),'Choose your house…',visibleHouses().filter(([,h])=>h.memberUids.includes(parent)).map(([id,h])=>[id,h.name]));
 const house=houses.get($('familyHouse').value);
 replaceOptions($('familyWithdraw'),'Choose a family participant…',(house?.memberUids||[]).filter(uid=>familyRoster.has(uid)).map(uid=>[uid,familyRoster.get(uid)]));
 $('familyAliasWrap').hidden=!adding;$('familyAlias').required=adding;$('familyAlias').disabled=!adding;
 $('familyWithdrawWrap').hidden=adding;$('familyWithdraw').disabled=adding;$('familyWithdraw').required=!adding;
 $('familySubmit').disabled=!housesReady||!rosterReady||!familyReady||familyBusy||!parent||!house||(!adding&&!$('familyWithdraw').value);
}
for(const id of ['familyParent','familyHouse','familyAction','familyWithdraw'])$(id).onchange=syncFamilyForm;
$('familyRequest').onsubmit=async e=>{
 e.preventDefault();if(familyBusy||!housesReady||!rosterReady||!familyReady)return;
 const authorUid=$('familyParent').value,houseId=$('familyHouse').value,action=$('familyAction').value,
   name=action==='add'?$('familyAlias').value.trim():'',participantUid=action==='withdraw'?$('familyWithdraw').value:'';
 const msg=t=>$('familyRequestStatus').textContent=t;
 if(!signedRoster.has(authorUid)||!houses.get(houseId)?.memberUids.includes(authorUid)||!$('familyConsent').checked)return;
 if(action==='add'&&(name.length<2||name.length>40||name.includes('@')||[...roster.values()].some(n=>norm(n)===norm(name)))){msg('Choose a unique, non-identifying nickname of 2–40 characters; no email addresses.');return}
 if(action==='withdraw'&&(!familyRoster.has(participantUid)||!houses.get(houseId).memberUids.includes(participantUid))){msg('Choose a family participant in your house.');return}
 familyBusy=true;syncFamilyForm();msg('Sending your request…');
 try{await setDoc(doc(collection(db,'familyParticipantRequests')),{authorUid,houseId,action,name,participantUid,consent:true,status:'pending',createdAt:serverTimestamp()});$('familyRequest').reset();msg('Request received. The Duke will confirm guardian permission and review it. No login or confirmation email is needed.')}
 catch(e){msg('Unable to send the family participant request. Try again or contact the Duke.')}
 finally{familyBusy=false;syncFamilyForm()}
};
function renderFamilyReview(){
 if(!owner||embeddedReport)return;
 const target=$('familyReviewList');target.replaceChildren();
 if(!familyRequests.length){target.append(make('p','No pending family participant requests.'));return}
 for(const item of familyRequests){
   const d=item.data(),person=signedRoster.get(d.authorUid)||'Unknown or inactive member',alias=d.action==='add'?d.name:(familyRoster.get(d.participantUid)||familyRecords.get(d.participantUid)?.name||'Unavailable participant'),house=houses.get(d.houseId)?.name||'Unavailable house';
   const row=make('article');row.append(make('h4',alias),make('p',(d.action==='add'?'Add to ':'Withdraw from ')+house+' · requested by '+person));
   for(const [label,approve] of [['Approve',true],['Decline',false]]){
     const btn=make('button',label);btn.type='button';btn.onclick=async()=>{
       if(!owner)return;
       if(approve&&!confirm(d.action==='add'?'Confirm you have verified guardian consent to publish this nickname, house affiliation and results. Do not approve identifying child information.':'Confirm you have verified the guardian’s withdrawal request. Remove this public profile and its associated standings?'))return;
       for(const b of row.querySelectorAll('button'))b.disabled=true;
       const msg=t=>$('familyReviewStatus').textContent=t;msg('Reviewing…');
       try{await reviewFamilyRequest(item,approve);msg(approve?'Approved. Public directory and standings will refresh automatically.':'Request declined.')}
       catch(err){msg(err.code==='permission-denied'?'Unable to review. Check the deployed rules.':err.message||'Unable to review.');for(const b of row.querySelectorAll('button'))b.disabled=false}
     };row.append(btn);
   }
   target.append(row);
 }
}
async function reviewFamilyRequest(item,approve){
 const uid=item.id;
 await runTransaction(db,async tx=>{
   const pending=await tx.get(item.ref);if(!pending.exists()||pending.data().status!=='pending')throw Error('This request has already been reviewed.');
   const d=pending.data();
   if(approve){
     const guardian=await tx.get(ref('ledgerRoster',d.authorUid)),href=ref('houses',d.houseId),house=await tx.get(href);
     if(!guardian.exists()||!house.exists()||!house.data().memberUids.includes(d.authorUid))throw Error('The requester must be a signed member of this house.');
     const id=d.action==='add'?uid:d.participantUid,profileRef=ref('familyParticipants',id),profile=await tx.get(profileRef),members=new Set(house.data().memberUids);
     if(d.action==='add'){
       if(profile.exists()||[...roster.values()].some(n=>norm(n)===norm(d.name)))throw Error('That nickname is already in use. Please request a unique nickname.');
       if(members.size>=100)throw Error('This house has reached its 100-participant limit.');
       members.add(id);
       tx.set(profileRef,{name:d.name,parentUid:d.authorUid,houseId:d.houseId,status:'active',createdAt:serverTimestamp()});
       tx.set(ref('participantRoster',id),{name:d.name});
     }else{
       if(!profile.exists()||profile.data().status!=='active'||profile.data().parentUid!==d.authorUid||profile.data().houseId!==d.houseId)throw Error('Only the recorded guardian can request this withdrawal. Contact the guardian to verify.');
       members.delete(id);
       tx.update(profileRef,{status:'withdrawn',withdrawnAt:serverTimestamp()});
       tx.delete(ref('participantRoster',id));
     }
     tx.update(href,{memberUids:[...members]});
   }
   tx.update(item.ref,{status:approve?'approved':'declined',reviewedAt:serverTimestamp()});
 });
}
function listenFamily(version){
 stops.push(onSnapshot(collection(db,'participantRoster'),{includeMetadataChanges:true},snap=>{
   if(version!==sessionVersion||snap.metadata.fromCache)return;
   familyRoster=new Map(snap.docs.map(x=>[x.id,x.data().name]));familyReady=true;
   if(rosterReady)installRoster(signedRoster,version);syncGuardianReport();if(owner)schedulePublish();
 },()=>{if(version!==sessionVersion)return;familyReady=false;if(!embeddedReport)$('familyRequestStatus').textContent='Family participant directory is temporarily unavailable.';syncFamilyForm()}));
 if(owner&&!embeddedReport){
   stops.push(onSnapshot(query(collection(db,'familyParticipantRequests'),where('status','==','pending')),snap=>{
     if(version!==sessionVersion)return;familyRequests=snap.docs;renderFamilyReview()
   },()=>{if(version===sessionVersion)$('familyReviewStatus').textContent='Unable to load family participant requests.'}));
   stops.push(onSnapshot(collection(db,'familyParticipants'),snap=>{
     if(version!==sessionVersion)return;familyRecords=new Map(snap.docs.map(x=>[x.id,x.data()]));if(entriesReady)scheduleHistory(version);renderFamilyReview()
   },()=>{if(version===sessionVersion)$('familyReviewStatus').textContent='Unable to load private family profiles.'}));
 }
}
function houseUrl(id){const url=new URL('blarney-ledger.html',location.href);url.searchParams.set('house',id);url.hash='standings';return url.toString()}
const awardLabels={cup:'Official Blarney Cup',wins:'Most game wins',games:'Most games played',together:'Most shared activities',custom:'Custom house points',family:'Family decides together',none:'No champion — just celebrate'};
function parseHouseRules(text){
 const match=String(text||'').match(/^House award: ([^\n]+)\nSchedule: ([^\n]*)\nCelebration: ([^\n]*)\nRecognition: ([^\n]*)\nPoints: (\d+),(\d+),(\d+),(\d+),(\d+)\n\n([\s\S]*)$/);
 if(!match)return {method:'',schedule:'',celebration:'',reward:'',points:[1,2,1,1,1],text:String(text||'')};
 return {method:Object.keys(awardLabels).find(k=>awardLabels[k]===match[1])||'',schedule:match[2],celebration:match[3],reward:match[4],points:match.slice(5,10).map(Number),text:match[10]};
}
function syncAwardFields(){const custom=$('houseAwardMethod').value==='custom';$('houseCustomPoints').hidden=!custom;for(let i=0;i<5;i++)$('housePoint'+i).disabled=!custom}
$('houseAwardMethod').onchange=syncAwardFields;
function loadHouseRuleFields(text){const r=parseHouseRules(text);$('houseAwardMethod').value=r.method;$('houseSchedule').value=r.schedule;$('houseCelebration').value=r.celebration;$('houseReward').value=r.reward;$('traditionsText').value=r.text;r.points.forEach((n,i)=>$('housePoint'+i).value=n);syncAwardFields()}
function serializeHouseRules(){const method=$('houseAwardMethod').value,text=$('traditionsText').value.trim(),clean=id=>$(id).value.trim().replace(/[\r\n]+/g,' '),schedule=clean('houseSchedule'),celebration=clean('houseCelebration'),reward=clean('houseReward');if(!method&&!schedule&&!celebration&&!reward)return text;const points=Array.from({length:5},(_,i)=>Math.min(100,Math.max(0,Math.round(Number($('housePoint'+i).value)||0))));return 'House award: '+(awardLabels[method]||'Family decides together')+'\nSchedule: '+schedule+'\nCelebration: '+celebration+'\nRecognition: '+reward+'\nPoints: '+points.join(',')+'\n\n'+text}
let yearKey='',yearContext=null;
function renderHouseKeepsake(h,id,season,data){
 const r=parseHouseRules(h.traditions),area=$('houseAwardResults');area.replaceChildren();
 if(r.method){area.append(make('h4','House recognition · '+awardLabels[r.method]));
 if(['none','family'].includes(r.method))area.append(make('p','Your family chooses how to celebrate, without an automatic individual award.'));
 else if(!data||(data.scoringVersion!==2||data.summary?.fitnessDailyCap!==true||data.summary?.fitnessGroupTier!==3))area.append(make('p','Awaiting published results.'));
 else if(['custom','together'].includes(r.method)&&data.summary.shared==null)area.append(make('p','The Duke needs to refresh public standings to calculate this award.'));
 else {const points=p=>r.method==='cup'?p.total:r.method==='games'?p.played:r.method==='wins'?p.wins:r.method==='together'?p.shared:p.played*r.points[0]+p.wins*r.points[1]+p.fitnessEvents*r.points[2]+p.outdoorEvents*r.points[3]+p.socialEvents*r.points[4];const list=data.cup.map(p=>({name:p.name,score:points(p)})).filter(p=>Number.isFinite(p.score)&&p.score>0).sort((a,b)=>b.score-a.score);if(!list.length)area.append(make('p','No qualifying results yet.'));else for(const row of list)area.append(make('p',(list.findIndex(x=>x.score===row.score)+1)+'. '+row.name+' — '+Number(row.score.toFixed(2))));}}
 const counts=$('yearCounts');counts.replaceChildren();
 const stats=data?.summary;const labels=[['games','Games'],['gatherings','Gatherings'],['fitness','Fitness activities'],['outdoors','Outdoor adventures'],['shared','Shared activities']];
 for(const [k,label] of labels)counts.append(make('p',label+': '+(stats?.[k]??'Awaiting refresh')));
 yearContext={name:h.name,season,labels,stats};const key='blarney-yearbook:'+id+':'+season;if(key===yearKey)return;yearKey=key;
 let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')}catch{}for(const k of ['Recognition','Memory','Tale'])$('year'+k).value=saved[k]||'';$('yearStatus').textContent='';
}
$('yearSave').onclick=()=>{if(!yearKey)return;try{localStorage.setItem(yearKey,JSON.stringify(Object.fromEntries(['Recognition','Memory','Tale'].map(k=>[k,$('year'+k).value]))));$('yearStatus').textContent='Saved on this device.'}catch{$('yearStatus').textContent='Could not save. You can still print your keepsake.'}};
$('yearPrint').onclick=()=>{if(!yearContext)return;const w=window.open('','_blank');if(!w){$('yearStatus').textContent='Allow pop-ups to print your keepsake.';return}w.document.title='A Year of Blarney';const root=w.document.body;root.style.cssText='font:18px Georgia,serif;max-width:720px;margin:45px auto;padding:24px;color:#173c32';function add(tag,t){const node=w.document.createElement(tag);node.textContent=t;node.style.whiteSpace='pre-wrap';root.append(node)}add('h1','A Year of Blarney · '+yearContext.season);add('h2',yearContext.name);for(const [k,label] of yearContext.labels)add('p',label+': '+(yearContext.stats?.[k]??'Awaiting refresh'));for(const [k,label] of [['Recognition','Family recognition'],['Memory','Favorite memory'],['Tale','Tallest tale']]){add('h3',label);add('p',$('year'+k).value||'—')}add('h3','And our bonds outlast the game!');w.print()};
function renderHouseProfile(){
 if(embeddedReport)return;
 const id=$('houseScope').value,h=houses.get(id);$('houseProfile').hidden=!h;
 if(!h)return;
 $('houseProfileName').textContent=h.name;
 const names=h.memberUids.filter(uid=>roster.has(uid)).map(uid=>roster.get(uid)).sort((a,b)=>a.localeCompare(b));
 $('houseProfileMembers').textContent=names.length?'Participants: '+names.join(' · '):'No active participants yet.';
 $('houseProfileTraditions').textContent=h.traditions||'This house has not published its own traditions or rules yet.';
 $('houseProfileLink').href=houseUrl(id);
 replaceOptions($('traditionsAuthor'),'Choose your name…',h.memberUids.filter(uid=>signedRoster.has(uid)).map(uid=>[uid,signedRoster.get(uid)]));
 if(profileFormId!==id){$('houseAwardResults').replaceChildren();$('yearCounts').replaceChildren();yearKey='';yearContext=null;for(const k of ['Recognition','Memory','Tale'])$('year'+k).value='';profileFormId=id;loadHouseRuleFields(h.traditions||'');$('traditionsConsent').checked=false;$('traditionsStatus').textContent='';$('houseRulesDetails').open=false}
 syncTraditionsForm();
}
function syncTraditionsForm(){
 const member=$('traditionsAuthor').value,h=houses.get($('houseScope').value);
 $('traditionsSubmit').disabled=traditionsBusy||!h||!signedRoster.has(member)||!h.memberUids.includes(member);
}
$('traditionsAuthor').onchange=syncTraditionsForm;
$('traditionsRequest').onsubmit=async e=>{
 e.preventDefault();if(traditionsBusy)return;
 const houseId=$('houseScope').value,authorUid=$('traditionsAuthor').value,traditions=serializeHouseRules();
 const msg=t=>$('traditionsStatus').textContent=t;
 if(!houses.get(houseId)?.memberUids.includes(authorUid)||!signedRoster.has(authorUid)||!$('traditionsConsent').checked)return;
 if(traditions.length>2000||traditions.includes('@')){msg('Use up to 2,000 characters without email addresses or other identifying details.');return}
 traditionsBusy=true;syncTraditionsForm();msg('Sending request…');
 try{await setDoc(doc(collection(db,'houseTraditionRequests')),{houseId,authorUid,traditions,consent:true,status:'pending',createdAt:serverTimestamp()});$('traditionsConsent').checked=false;msg('Request received. The Duke will verify permission and publish the house rules after approval.')}
 catch(e){msg('Unable to submit the request. Please try again or contact the Duke.')}
 finally{traditionsBusy=false;syncTraditionsForm()}
};
function renderTraditionsReview(){
 if(!owner||embeddedReport)return;
 const target=$('traditionsReviewList');target.replaceChildren();
 if(!traditionsRequests.length){target.append(make('p','No pending house traditions requests.'));return}
 for(const item of traditionsRequests){
   const d=item.data(),h=houses.get(d.houseId);
   const row=make('article');row.append(make('h4',h?.name||'Unknown house'),make('p','Requested by '+(signedRoster.get(d.authorUid)||'Unknown member')));
   const rules=make('p',d.traditions||'(Clear house traditions)');rules.style.whiteSpace='pre-wrap';row.append(rules);
   for(const [label,approve] of [['Approve',true],['Decline',false]]){
     const btn=make('button',label);btn.type='button';btn.onclick=async()=>{
       if(!owner)return;if(approve&&!confirm('Confirm the house has agreed to this public text, including removal of any identifying child details. Publish the traditions?'))return;
       for(const b of row.querySelectorAll('button'))b.disabled=true;
       const msg=t=>$('traditionsReviewStatus').textContent=t;
       try{await runTransaction(db,async tx=>{
         const pending=await tx.get(item.ref);if(!pending.exists()||pending.data().status!=='pending')throw Error('Request already reviewed.');
         const data=pending.data();
         if(approve){const member=await tx.get(ref('ledgerRoster',data.authorUid)),href=ref('houses',data.houseId),house=await tx.get(href);if(!member.exists()||!house.exists()||!house.data().memberUids.includes(data.authorUid))throw Error('Requester is no longer a signed member of this house.');tx.update(href,{traditions:data.traditions})}
         tx.update(item.ref,{status:approve?'approved':'declined',reviewedAt:serverTimestamp()});
       });msg(approve?'House traditions published.':'Request declined.')}
       catch(err){msg(err.message||'Unable to review.');for(const b of row.querySelectorAll('button'))b.disabled=false}
     };row.append(btn);
   }target.append(row);
 }
}
function listenHouses(version){
 if(embeddedReport)return;
 stops.push(onSnapshot(collection(db,'houses'),snap=>{
   if(version!==sessionVersion)return;houses=new Map(snap.docs.map(x=>[x.id,x.data()]));housesReady=true;renderHouses();drawStandings();jumpToHouses();if(owner){ensureFoundingHouse(version);schedulePublish()}
 },()=>{if(version!==sessionVersion)return;housesReady=false;$('houseDirectory').textContent='House directory is temporarily unavailable.';syncHouseForm()}));
 stops.push(onSnapshot(collection(db,'houseStandings'),snap=>{
   if(version!==sessionVersion)return;houseRows=snap.docs.map(x=>x.data());houseRowsReady=true;if($('houseScope').value)drawStandings();
 },()=>{if(version!==sessionVersion)return;houseRowsReady=false;if($('houseScope').value&&!owner)$('cupStandings').textContent='House standings are temporarily unavailable.'}));
 if(owner)stops.push(onSnapshot(query(collection(db,'houseTraditionRequests'),where('status','==','pending')),snap=>{
   if(version!==sessionVersion)return;traditionsRequests=snap.docs;renderTraditionsReview()
 },()=>{if(version===sessionVersion)$('traditionsReviewStatus').textContent='Unable to load tradition requests.'}));
 if(owner)stops.push(onSnapshot(query(collection(db,'houseRequests'),where('status','==','pending')),snap=>{
   if(version!==sessionVersion)return;houseRequests=snap.docs;renderHouseReview();
 },()=>{if(version===sessionVersion)$('houseReviewStatus').textContent='Unable to load house requests.'}));
}
function drawPublicStandings(){
 const houseId=$('houseScope').value,h=houses.get(houseId);
 if(embeddedReport)return;renderHouseProfile();
 if(requestedHouse()&&!housesReady)return;
 if((!houseId&&!publicReady)||(houseId&&!owner&&!houseRowsReady)||(houseId&&owner&&(!entriesReady||!rosterReady))){
   $('standingAccess').textContent=h?h.name:'Club-wide standings';$('standingSummary').replaceChildren();$('divisionTables').replaceChildren();$('standingTables').replaceChildren();$('cupStandings').replaceChildren(make('p','Loading standings…'));return;
 }
 const rowsForScope=houseId?(owner?[...new Set([currentSeason(),...all.filter(x=>typeof x.date==='string').map(x=>seasonYear(x.date)).filter(y=>y>=2027&&y<=2200)])].map(year=>publicSeason(year,all,new Set(h?.memberUids||[]))):houseRows.filter(x=>x.houseId===houseId)):publicRows;
 const select=$('standingSeason'),now=currentSeason(),previous=Number(select.value)||now,years=[...new Set([now,...rowsForScope.map(x=>x.season)])].sort((a,b)=>b-a);select.replaceChildren(...years.map(y=>new Option(y+' season',String(y))));select.value=String(years.includes(previous)?previous:now);
 const data=rowsForScope.find(x=>x.season===Number(select.value));if(h)renderHouseKeepsake(h,houseId,Number(select.value),data);$('standingAccess').textContent=h?h.name+' · approved results only · category leaders calculated within the house.':'Club-wide standings · approved results only · no login required.';$('standingMode').textContent='The Duke approves results before they count.';$('standingSummary').replaceChildren();$('divisionTables').replaceChildren();$('standingTables').replaceChildren();const parent=$('cupStandings');parent.replaceChildren(make('h3','Provisional Blarney Cup standings'));
 if(!data){parent.append(make('p','Standings have not yet been published for this season.'));jumpToHouses();jumpToStandings();return}
 const summary=$('standingSummary');for(const [n,label] of [[data.summary.games,'Approved games'],[data.summary.gatherings,'Approved gatherings'],[data.summary.activities,'Approved activities']]){const cell=make('div');cell.append(make('strong',String(n)),make('span',label));summary.append(cell)}
 if((data.scoringVersion!==2||data.summary?.fitnessDailyCap!==true||data.summary?.fitnessGroupTier!==3)){parent.append(make('p','The revised scoring system is ready. The Duke needs to refresh public standings before the new scores appear.'));jumpToHouses();jumpToStandings();return}
 drawCupRows(parent,data.cup);
 for(const g of data.divisions)drawStandingTable($('divisionTables'),g.title,g.rows.slice(),g.kind);
 for(const g of data.groups)drawStandingTable($('standingTables'),g.title,g.rows.slice(),g.kind);
 jumpToHouses();jumpToStandings()
}
function drawStandings(){
 renderHouseProfile();if(requestedHouse()&&!housesReady)return;const houseSelected=!!$('houseScope').value;$('previewWrap').hidden=!owner||houseSelected;
 if(!owner||houseSelected){drawPublicStandings();return}
 if(!entriesReady||!rosterReady||!familyReady)return;
 const list=owner?all:my,seasonSelect=$('standingSeason'),now=currentSeason(),previous=Number(seasonSelect.value)||now,years=[...new Set([now,...list.filter(x=>x.date).map(x=>seasonYear(x.date)).filter(y=>y>=2027)])].sort((a,b)=>b-a);
 seasonSelect.replaceChildren();for(const y of years){const opt=make('option',`${y} season`);opt.value=String(y);seasonSelect.append(opt)}seasonSelect.value=String(years.includes(previous)?previous:now);
 const season=Number(seasonSelect.value),entries=list.filter(d=>seasonYear(d.date)===season),approved=entries.filter(d=>d.status==='approved'),pending=entries.filter(d=>d.status==='submitted'&&d.classification!=='friendly'),preview=$('standingPreview').checked,results=preview?[...approved,...pending]:approved;
 $('standingAccess').textContent=owner?'Duke’s view · all members. Results update automatically when games are submitted or reviewed.':'Your season performance · only entries naming you. Club-wide standings are currently available to the Duke.';
 $('standingMode').textContent=preview&&pending.length?'PROVISIONAL PREVIEW · includes '+pending.length+' awaiting-review '+(pending.length===1?'entry':'entries')+'. Cup calculations below use approved entries only and the provisional scoring rules.':'APPROVED RESULTS · recorded performance under the provisional Cup rules.';
 const summary=$('standingSummary');summary.replaceChildren();for(const [num,label] of [[approved.filter(d=>d.type==='game'&&d.classification!=='friendly').length,'Approved games'],[pending.length,'Awaiting review'],[approved.filter(d=>d.type==='social').length,'Approved gatherings'],[approved.filter(d=>timed(d)).length,'Approved activities']]){const cell=make('div');cell.append(make('strong',String(num)),make('span',label));summary.append(cell)}
 drawCup(approved,pending);drawDivisions(results);
 const groups=new Map(),fitnessPoints=fitnessCreditsByEntry(results);for(const d of results){if(d.type==='game'&&d.classification==='friendly')continue;const title=d.type==='social'?'The Good Craic · fellowship':timed(d)?kindLabel(d.type)+(d.type==='fitness'?' · fitness':' · outdoors'):d.title+(gameVariant(d)?' · '+gameVariant(d):' · Singles / individual'),key=norm(title);if(!groups.has(key))groups.set(key,{title,kind:d.type,players:new Map()});const g=groups.get(key);d.participantUids.forEach((uid,i)=>{if(!owner&&uid!==user.uid)return;const name=roster.get(uid)||d.participantNames[i]||'Member',p=g.players.get(uid)||{name,played:0,wins:0,points:0};p.played++;if(d.type==='social')p.points+=getPoints(d,uid);else if(timed(d))p.points+=credits(d,uid,fitnessPoints);else if(d.places[uid]===1)p.wins++;g.players.set(uid,p)})}
 const tables=$('standingTables');tables.replaceChildren();if(!groups.size)tables.append(make('p',pending.length&&!preview?'No approved results yet. Enable the preview to see results awaiting review.':'No eligible results have been recorded for this season.'));else for(const g of [...groups.values()].sort((a,b)=>a.title.localeCompare(b.title))){if(g.players.size)drawStandingTable(tables,g.title,[...g.players.values()],g.kind)}
 jumpToHouses();jumpToStandings()
}
$('standingSeason').onchange=drawStandings;$('standingPreview').onchange=drawStandings;$('houseScope').onchange=()=>{const url=new URL(location.href),id=$('houseScope').value;if(id)url.searchParams.set('house',id);else url.searchParams.delete('house');history.replaceState(null,'',url.toString());drawStandings()};
function syncStandingSignIn(){$('memberSigninLink').href='club.html?admin=1';}
syncStandingSignIn();window.addEventListener('hashchange',syncStandingSignIn);
function scheduleHistory(version=sessionVersion){
 if(embeddedReport)return;
 if(historyTimer!==null)clearTimeout(historyTimer);
 historyTimer=setTimeout(()=>{
   historyTimer=null;if(version!==sessionVersion||!entriesReady)return;
   drawEntries($('myEntries'),my);drawStats($('myStats'),my,user.uid);
   if(owner){drawEntries($('allEntries'),all,true);drawStats($('allStats'),all)}
 },60);
}
function listen(version){
 const base=collection(db,'ledgerEntries'),q=owner?base:query(base,where('participantUids','array-contains',user.uid));
 stops.push(onSnapshot(q,{includeMetadataChanges:true},snap=>{
   if(version!==sessionVersion||snap.metadata.fromCache)return;
   const entries=snap.docs.map(x=>({id:x.id,...x.data()}));
   if(owner){all=entries;my=all.filter(d=>d.participantUids.includes(user.uid))}else my=entries;
   entriesReady=true;refreshGameTitles();updateLoadStatus();if(owner)schedulePublish();
   if(!embeddedReport){drawStandings();scheduleHistory(version)}
 },()=>{if(version!==sessionVersion)return;entriesReady=false;updateSubmitAvailability();$('reportLoadStatus').textContent='Unable to check existing results. Reload the Ledger before submitting.';status('Unable to load the secure ledger entries.');$('cupStandings').replaceChildren(make('p','Unable to load standings. Please reload.'));}));
}
$('report').noValidate=true;
$('report').onsubmit=async e=>{
 e.preventDefault();if(submitting)return;
 if(!entriesReady||!rosterReady||!familyReady){reportStatus('The participant directory or Ledger is not ready. Wait a moment, or reload this page and try again. No entry was sent.');return;}
 const invalid=$('report').querySelector(':invalid');if(invalid){const messages={reporter:'Choose your own signed display name.',guardianParticipant:'Choose the family participant you are reporting for.',type:'Choose the type of entry.',gameTitle:'Choose the game name.',title:'Enter the activity or event name.',minutes:'Enter the completed duration in whole minutes (1–1440).',qualifies:'Confirm the gathering was eligible and completed.',date:'Enter a valid date for the completed activity.',time:'Enter the approximate time the activity began (not when it ended).'};reportStatus(messages[invalid.id]||invalid.validationMessage||'Check the required fields and try again.');return;}
 const version=sessionVersion;submitting=true;updateSubmitAvailability();reportStatus('Checking your entry…');let sendWait;
 try{
 const type=$('type').value,title=selectedTitle(type),date=$('date').value,time=$('time').value,round=$('round').value.trim(),social=type==='social',activity=timed(type),game=type==='game',minutes=activity?Number($('minutes').value):0,customVariant=game?$('variant').value.trim():'',classification=game?$('classification').value:'official',score=game?$('score').value.trim():'',outsiders=game?$('outsiders').value.trim():'',notes=$('notes').value.trim();
 const familyCompanion=!game&&$('familyCompanion').checked;
 const people=selectedPeople().sort((a,b)=>a.uid.localeCompare(b.uid));
 const participantUids=people.map(p=>p.uid),participantNames=participantUids.map(uid=>roster.get(uid)),organizers=[],hosts=[];
 const places=game?Object.fromEntries(people.map(p=>[p.uid,p.place])):{};
 const team=game&&mode==='team',counts=new Map();for(const p of people)counts.set(p.place,(counts.get(p.place)||0)+1);
 const format=team?(counts.size===2&&[...counts.values()].every(n=>n===2)?'Doubles':'Team play'):'';
 const variant=(format+(format&&customVariant?' · ':'')+customVariant).trim();
 if(variant.length>80)throw Error('Please shorten the variant to fit the game format.');
 if(new Set(participantUids).size!==people.length)throw Error('Each member may appear only once.');
 if(team&&!outsiders&&([...counts.values()].some(n=>n<2)||counts.size!==$('people').querySelectorAll('.team-group').length))throw Error('Choose at least two members on each team, or use the individual format for singles.');
 if(game&&!team&&!outsiders&&counts.size!==people.length)throw Error('Choose a distinct finishing place for each player, or select the team game format.');
 if(!title||title.length>100)throw Error('Choose or enter a game or activity name of up to 100 characters.');
 if(!date||!time||date>displayDate()||new Date(date+'T'+time)>new Date())throw Error('Enter a completed event with a valid date and start time.');
 if(people.length>32||people.length<(activity?1:social?(familyCompanion?1:2):!outsiders||classification!=='pending'?2:1))throw Error(activity?'Choose at least one registered participant. Maximum 32.':social?'Choose at least two registered attendees, or one registered attendee plus an eligible family companion. Maximum 32 attendees.':'Select at least two registered participants, or one registered participant plus an unsigned guest with Pending classification. Maximum 32.');
 const reporter=owner?user.uid:$('reporter').value,representedUid=!owner&&$('guardianReport').checked?$('guardianParticipant').value:'';
 if(!owner&&!signedRoster.has(reporter))throw Error('Choose your own signed member display name.');
 if(!owner&&$('guardianReport').checked&&(!familyRoster.has(representedUid)||!participantUids.includes(representedUid)))throw Error('Choose the family participant you are reporting for and include them among the participants.');
 if(!owner&&!representedUid&&!participantUids.includes(reporter))throw Error('Include yourself if you participated, or choose to report on behalf of a family participant.');
 if(social&&!$('qualifies').checked)throw Error('Confirm that this is an eligible completed gathering.');
 if(game&&!outsiders&&!Object.values(places).includes(1))throw Error('Identify the winner or winning team.');
 if(game&&!outsiders&&new Set(Object.values(places)).size<2)throw Error('Choose distinct finishing places for opponents; teammates share a place.');
 if(/\b[^\s@]+@[^\s@]+\.[^\s@]+\b/.test([title,variant,score,outsiders,round,notes].join(' ')))throw Error('Keep personal email addresses out of shared entries.');
 if(activity){if(!Number.isInteger(minutes)||minutes<1||minutes>1440)throw Error('Enter a completed duration of 1 to 1440 minutes.');if(new Date(date+'T'+time).getTime()+minutes*60000>Date.now())throw Error('The start time plus duration is later than now. Enter the time your workout or outdoor activity began, not when it ended.');const existingTimes=(owner?all:my).filter(d=>timed(d)&&['submitted','approved'].includes(d.status));if(existingTimes.some(d=>timeOverlap({date,time,minutes,participantUids},d)))throw Error('An existing fitness or outdoor entry overlaps this activity. Do not count the same time twice. Ask the Duke to review if needed.');}
 const id=await fingerprint(activity?['timed-activity',date,time,participantUids]:[type,norm(title),norm(customVariant),date,time,norm(round),participantUids]);
 const existing=(owner?all:my).find(x=>x.id===id);
 if(existing)throw Error('This event is already in the ledger. Do not submit it again.');
 const related=(owner?all:my).filter(x=>x.type===type&&x.date===date&&norm(x.title)===norm(title)&&x.participantUids.some(uid=>participantUids.includes(uid))&&x.status!=='duplicate'&&x.status!=='declined');
 if(related.length&&!confirm('A similar entry already exists on this date. Submit only if this is a separate event or round. Continue?')){reportStatus('No entry recorded. Check the existing result before reporting again.');return;}
 reportStatus('Sending your entry to the Ledger…');sendWait=setTimeout(()=>{if(version===sessionVersion&&submitting)reportStatus('Still waiting for the Ledger to confirm. Please keep this page open and do not submit the same entry again.')},10000);
 await setDoc(ref('ledgerEntries',id),{type,title,variant,date,time,round,classification,score,outsiders,notes,participantUids,participantNames,places,organizers,hosts,...(activity?{minutes}:{}),...(familyCompanion?{familyCompanion:true}:{}),authorUid:reporter,...(representedUid?{representedUid}:{}),...(!owner?{unverifiedReport:true}:{}),status:'submitted',createdAt:serverTimestamp()});
 reportStatus('Well done! '+title+' is recorded in the Ledger, once for everyone. It is private until the Duke reviews it. Approved results will appear in the standings.');$('report').reset();$('date').value=displayDate();$('time').value=displayTime();$('people').replaceChildren();renderRoster();seamusSay('Another page in the Ledger! What else would you like to log?');
 }catch(err){reportStatus(err.code==='permission-denied'?'The entry may already exist, or the Ledger is unavailable. Ask the Duke before submitting a second report.':err.message||'Unable to report event.')}finally{clearTimeout(sendWait);if(version===sessionVersion){submitting=false;updateSubmitAvailability()}}
};
$('savePreference').onclick=async()=>{try{await setDoc(ref('ledgerPreferences',user.uid),{emailOptIn:$('emailOptIn').checked,updatedAt:serverTimestamp()});$('prefStatus').textContent=$('emailOptIn').checked?'Email opt-in saved. Delivery will begin only after a mail service is enabled. Private in-app notifications are active.':'Email opt-in disabled. Private in-app notifications remain active.'}catch{$('prefStatus').textContent='Could not save your preference.'}};
$('signout').onclick=()=>logout();
$('retryLedger').onclick=()=>location.reload();
observeAuth(async u=>{
 const version=++sessionVersion;for(const stop of stops)stop();stops=[];if(historyTimer!==null){clearTimeout(historyTimer);historyTimer=null}entryLimits.clear();
 user=u;owner=!!u&&isOwner(u);signedRoster=new Map();familyRoster=new Map();familyReady=false;familyRequests=[];familyRecords=new Map();traditionsRequests=[];profileFormId='';houseLinkHandled=false;clearTimeout(publishTimer);houses=new Map();housesReady=false;houseRows=[];houseRowsReady=false;houseRequests=[];publicReady=false;$('houseScope').value='';$('publishStatus').textContent='';my=[];all=[];$('report').reset();$('gameTitle').value='';$('title').value='';titleType='';$('reportDetails').hidden=true;seamusSay(seamusOpening);reportStatus('');refreshGameTitles();roster=new Map();rosterReady=false;entriesReady=false;submitting=false;standingJumped=false;houseJumped=false;
 $('people').replaceChildren();$('myEntries').replaceChildren(make('p','Loading entries…'));$('myStats').replaceChildren();$('allEntries').replaceChildren(make('p','Loading review entries…'));$('allStats').replaceChildren();$('cupStandings').replaceChildren(make('p','Loading Cup standings…'));$('divisionTables').replaceChildren();$('standingTables').replaceChildren();$('standingSummary').replaceChildren();$('standingMode').textContent='';$('standingAccess').textContent='';$('emailOptIn').checked=false;$('savePreference').disabled=true;
 $('content').hidden=true;$('duke').hidden=true;$('signin').hidden=true;$('retryLedger').hidden=true;$('signinHelp').textContent='Already signed the Book? Sign in with your original membership account. You do not need to sign again.';$('rosterStatus').textContent='';updateLoadStatus();status('Checking member access…');
 $('reporterWrap').hidden=owner;$('guardianReportWrap').hidden=owner;$('reporter').required=!owner;syncGuardianReport();listenFamily(version);$('privateEntries').hidden=!owner;$('privatePreferences').hidden=!owner;$('previewWrap').hidden=!owner;$('signout').hidden=!owner;
 if(!owner){
   $('date').max=displayDate();$('date').value=displayDate();$('time').value=displayTime();$('content').hidden=false;$('reviewNav').hidden=true;entriesReady=true;status('No login needed. Choose your display name to report an event.');updateLoadStatus();
   publicRows=[];publicReady=false;listenHouses(version);
   stops.push(onSnapshot(collection(db,'publicStandings'),snap=>{if(version!==sessionVersion)return;publicRows=snap.docs.map(x=>x.data());publicReady=true;drawPublicStandings()},()=>{if(version===sessionVersion){$('cupStandings').textContent='Public standings are temporarily unavailable.';}}));
   refreshRoster(version,null).catch(()=>{if(version===sessionVersion){$('reportLoadStatus').textContent='Member directory unavailable. Try again shortly.';rosterReady=false;updateSubmitAvailability();}});
   return;
 }
 let memberName;
 try{
  if(version!==sessionVersion)return;
  // Show the authorized shell immediately. Fetch independent data concurrently.
  $('date').max=displayDate();$('date').value=displayDate();$('time').value=displayTime();$('content').hidden=false;$('duke').hidden=!owner;$('reviewNav').hidden=!owner;
  status(owner?'Welcome, Your Grace.':'Welcome to your private Blarney Ledger.');updateLoadStatus();
  if(!embeddedReport&&['#reportPanel','#standings','#duke'].includes(location.hash)){
   const target=$(location.hash.slice(1));if(target&&!target.hidden)requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
  }
  listen(version);listenHouses(version);
  refreshRoster(version,memberName,true).catch(()=>{if(version!==sessionVersion)return;rosterReady=false;updateSubmitAvailability();$('reportLoadStatus').textContent='Unable to load the signed member directory. Reload the Ledger before submitting.';});
  if(!embeddedReport)getDoc(ref('ledgerPreferences',u.uid)).then(pref=>{if(version!==sessionVersion)return;$('emailOptIn').checked=pref.data()?.emailOptIn===true;$('savePreference').disabled=false}).catch(()=>{if(version===sessionVersion)$('prefStatus').textContent='Could not load notification preferences. Reload to try again.'});
 }catch(err){if(version!==sessionVersion)return;status('The secure shared ledger could not be reached. Your membership has not been changed.');$('signin').hidden=false;$('retryLedger').hidden=false;$('signinHelp').textContent='Try opening the Ledger again before switching accounts. If the problem continues, contact the Duke.'}
});






