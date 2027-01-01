import { auth, isOwner, observeAuth } from './firebase-menu.js?v=2';
import { getFirestore, doc, getDoc, getDocs, collection, query, where, addDoc, updateDoc, serverTimestamp, runTransaction, onSnapshot } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
const db=getFirestore(auth.app), $=id=>document.getElementById(id);
const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el};
const val=id=>$(id).value.trim();
const col=name=>collection(db,name);
const ref=(name,id)=>doc(db,name,id);
let memberName='', currentUid='', stopMember=null, sessionGeneration=0, guestRoster=new Map();
function sorted(snap){return [...snap.docs].sort((a,b)=>(b.data().createdAt?.toMillis?.()??b.data().publishedAt?.toMillis?.()??0)-(a.data().createdAt?.toMillis?.()??a.data().publishedAt?.toMillis?.()??0))}
function dateOf(ts){return ts?.toDate?.().toLocaleDateString()||''}
function taleCard(d,ts){const entry=make('article',undefined,'letter');entry.append(make('h3',d.title),make('p',d.byline+' · '+d.category+' · '+dateOf(ts),'muted'),make('p',d.story,'story-copy'));return entry}
function addMadmanGif(card,story){
 const marker='Early polling favored the latter.',idx=story.indexOf(marker);
 if(idx<0)return;
 const end=idx+marker.length,copy=card.querySelector('.story-copy');
 const before=make('p',story.slice(0,end),'story-copy');
 const figure=make('figure',undefined,'tale-gif'),img=make('img');
 img.src='madman.gif';img.alt="You're a madman.";img.width=400;img.height=170;
 figure.append(img);
 const after=make('p',story.slice(end).trimStart(),'story-copy');
 copy.replaceWith(before,figure,after);
}
let followedTaleLink=false;
onSnapshot(col('talesPublished'),snap=>{const list=$('published');list.replaceChildren();for(const i of sorted(snap)){const d=i.data(),card=taleCard(d,d.publishedAt);if(['Christmas Day Calamity','The Great Christmas Calamity of 2026'].includes(d.title)&&d.byline==='The Duke of Blarney'&&!$('first-tall-tale')){card.id='first-tall-tale';card.setAttribute('aria-label','First Tall Tale by the Duke of Blarney');card.querySelector('h3').textContent='Christmas Day Calamity';addMadmanGif(card,d.story)}list.append(card)}const featured=$('first-tall-tale');if(!followedTaleLink&&featured&&['#first-tall-tale','#the-great-christmas-calamity-of-2026'].includes(location.hash)){followedTaleLink=true;requestAnimationFrame(()=>featured.scrollIntoView({block:'start'}))}if(!snap.size)list.append(make('p','No tales have yet been approved. The first chapter awaits.','muted'))},()=>{$('published').textContent='Approved tales are currently unavailable. Please try again later.'});
function clearPrivate(){memberName=currentUid='';$('memberForms').hidden=true;$('dukePanel').hidden=true;$('myLetters').replaceChildren();$('taleQueue').replaceChildren();$('petitionQueue').replaceChildren();$('taleForm').reset();$('petitionForm').reset();$('houseCustomizationForm')?.reset();for(const id of ['tStatus','pStatus','houseCustomizationStatus','officeStatus'])if($(id))$(id).textContent=''}
function showCustomization(){if(location.hash!=='#house-customization')return;const section=$('house-customization');if(!section)return;$('memberForms').insertBefore(section,$('submit-tale'));requestAnimationFrame(()=>{if(location.hash==='#house-customization')$('memberForms').scrollIntoView({block:'start'})})}
function enableMember(user,name){currentUid=user.uid;memberName=name;$('memberForms').hidden=false;$('signIn').hidden=true;$('authStatus').textContent='Signed in as '+name+'.';showCustomization();loadMine().catch(()=>{$('myLetters').textContent='Unable to load submissions.'})}
observeAuth(async user=>{
 const g=++sessionGeneration;stopMember?.();stopMember=null;clearPrivate();$('signIn').hidden=true;
 const owner=isOwner(user);$('letterReporterWrap').hidden=owner;$('privateLetters').hidden=!owner;
 if(owner){enableMember(user,'The Duke of Blarney');$('dukePanel').hidden=false;loadDesk();return}
 $('authStatus').textContent='Choose your display name. Tales and petitions are submitted privately for the Duke’s review.';
 try{const snap=await getDocs(col('ledgerRoster'));if(g!==sessionGeneration)return;guestRoster=new Map(snap.docs.map(d=>[d.id,d.data().name]));const select=$('letterReporter');select.replaceChildren(new Option('Choose your name…',''));for(const [id,name] of [...guestRoster].sort((a,b)=>a[1].localeCompare(b[1])))select.add(new Option(name,id));$('memberForms').hidden=false;$('signIn').hidden=false;showCustomization();}catch{$('authStatus').textContent='Member directory is unavailable. Try again later.'}
});
async function loadMine(){
 const uid=currentUid;if(!uid)return;
 const [t,p]=await Promise.all([getDocs(query(col('taleSubmissions'),where('authorUid','==',uid))),getDocs(query(col('dukePetitions'),where('authorUid','==',uid)))]);
 if(uid!==currentUid)return;
 const target=$('myLetters');target.replaceChildren();
 for(const [snap,kind] of [[t,'Tale'],[p,'Petition']])for(const i of sorted(snap)){const d=i.data(),entry=make('div',undefined,'letter');entry.append(make('strong',kind+' · '+d.title),make('p',d.status+' · '+dateOf(d.createdAt),'letter-status'));if(d.response)entry.append(make('p','The Duke: '+d.response,'story-copy'));target.append(entry)}
 if(!t.size&&!p.size)target.append(make('p','None yet.','muted'));
}
function bind(formId,statusId,action){
 $(formId).onsubmit=async e=>{e.preventDefault();const b=e.currentTarget.querySelector('button[type=submit]'),owner=isOwner(auth.currentUser),uid=owner?auth.currentUser.uid:$('letterReporter').value,s=$(statusId);
 if(!uid||(!owner&&!guestRoster.has(uid))){s.textContent='Choose your display name first.';return}
 memberName=owner?'The Duke of Blarney':guestRoster.get(uid);b.disabled=true;
 try{await action(uid,!owner);$(formId).reset();s.textContent=formId==='taleForm'?'Tale received privately. It will not appear on the page unless approved.':formId==='houseCustomizationForm'?'Request received at the Duke’s Office. Nothing changes until the Duke reviews it and contacts your house.':'Petition received privately. The Duke can contact you if needed.';if(owner){await loadMine();await loadDesk();}}
 catch{s.textContent='Could not submit. Check your connection and try again.'}finally{b.disabled=false}};
}
bind('taleForm','tStatus',(uid,unverified)=>addDoc(col('taleSubmissions'),{authorUid:uid,...(unverified?{unverifiedReport:true}:{}),byline:val('tByline')==='named'?memberName:'Anonymous member',title:val('tTitle'),story:val('tStory'),category:val('tCategory'),context:val('tContext'),consent:$('tConsent').checked,status:'pending',createdAt:serverTimestamp()}));
bind('petitionForm','pStatus',(uid,unverified)=>addDoc(col('dukePetitions'),{authorUid:uid,...(unverified?{unverifiedReport:true}:{}),authorName:memberName,type:val('pType'),title:val('pTitle'),details:val('pDetails'),reference:val('pReference'),proposed:val('pProposed'),status:'pending',createdAt:serverTimestamp()}));
if($('houseCustomizationForm'))bind('houseCustomizationForm','houseCustomizationStatus',(uid,unverified)=>{
 const house=val('hcHouse'),category=val('hcCategory'),subject=val('hcSubject'),details=val('hcDetails');
 if(house.length<3||subject.length<3||details.length<10)throw Error('Incomplete request');
 return addDoc(col('dukePetitions'),{authorUid:uid,...(unverified?{unverifiedReport:true}:{}),authorName:memberName,type:'Other',title:'House customization: '+subject,details,reference:'House: '+house+' · Category: '+category,proposed:val('hcProposed'),status:'pending',createdAt:serverTimestamp()});
});
async function changeTale(id,status,response){
 if(!isOwner(auth.currentUser))return;
 await runTransaction(db,async tx=>{const privateRef=ref('taleSubmissions',id),pub=ref('talesPublished',id),snap=await tx.get(privateRef),d=snap.data();if(!d)throw Error('Missing submission');
 if(status==='approved'){if(d.status!=='pending'||d.consent!==true)throw Error('Not pending');tx.set(pub,{byline:d.byline,title:d.title,story:d.story,category:d.category,publishedAt:serverTimestamp()})}
 if(status==='withdrawn'){if(d.status!=='approved')throw Error('Not approved');tx.delete(pub)}
 tx.update(privateRef,{status,response,reviewedAt:serverTimestamp()})});
}
function reviewControls(entry,kind,id,d){
 const label=make('label','Private response to submitter (optional)'),note=make('textarea');note.maxLength=1000;note.rows=3;note.value=d.response||'';label.append(note);entry.append(label);
 const btn=(label,status,action)=>{const b=make('button',label);b.type='button';b.onclick=async()=>{if(!isOwner(auth.currentUser))return;if(status==='approved'&&!confirm('Publish this exact title, story and byline so website visitors can see it? Confirm that it is appropriate, non-denigrating, and any identifiable people have consented.'))return;if(status==='withdrawn'&&!confirm('Remove this tale from public view? The private original will be retained.'))return;for(const control of entry.querySelectorAll('button'))control.disabled=true;try{await action(note.value.trim());$('officeStatus').textContent='Review saved.';await loadDesk();await loadMine()}catch{$('officeStatus').textContent='Could not save the review. Refresh before trying again.';for(const control of entry.querySelectorAll('button'))control.disabled=false}};entry.append(b)};
 if(kind==='tale'){if(d.status==='pending'){for(const [label,status] of [['Approve & publish','approved'],['Request revision','revision requested'],['Decline','declined']])btn(label,status,response=>changeTale(id,status,response))}else if(d.status==='approved')btn('Withdraw from public page','withdrawn',response=>changeTale(id,'withdrawn',response))}
 else for(const [label,status] of [['Mark in review','in review'],[d.title.startsWith('House customization: ')?'Mark completed / issue response':'Resolve / issue ruling','resolved'],['Decline','declined']])btn(label,status,response=>updateDoc(ref('dukePetitions',id),{status,response,reviewedAt:serverTimestamp()}));
}
async function loadDesk(){
 if(!isOwner(auth.currentUser))return;const uid=auth.currentUser.uid;
 try{const [t,p]=await Promise.all([getDocs(col('taleSubmissions')),getDocs(col('dukePetitions'))]);if(auth.currentUser?.uid!==uid||!isOwner(auth.currentUser))return;
 for(const [snap,target,kind] of [[t,$('taleQueue'),'tale'],[p,$('petitionQueue'),'petition']]){target.replaceChildren();if(!snap.size)target.append(make('p','No submissions yet.','muted'));const items=sorted(snap).sort((a,b)=>Number(b.data().status==='pending')-Number(a.data().status==='pending'));for(const i of items){const d=i.data(),entry=kind==='tale'?taleCard(d,d.createdAt):make('article',undefined,'letter');if(kind==='petition'){entry.append(make('h3',d.title),make('p',d.authorName+' · '+d.type+' · '+dateOf(d.createdAt),'muted'),make('p',d.details,'story-copy'));if(d.reference)entry.append(make('p',d.title.startsWith('House customization: ')?d.reference:'Reference: '+d.reference));if(d.proposed)entry.append(make('p','Suggested remedy: '+d.proposed,'story-copy'))}else{if(d.context)entry.append(make('p','Private context: '+d.context,'story-copy'));entry.append(make('p','Publication consent: '+(d.consent?'yes':'no')))}if(d.unverifiedReport)entry.append(make('p','No-login submission · identity not verified','muted'));entry.append(make('p','Status: '+d.status,'letter-status'));if(d.response)entry.append(make('p','Private response: '+d.response,'story-copy'));if(kind==='petition'||['pending','approved'].includes(d.status))reviewControls(entry,kind,i.id,d);target.append(entry)}}
 }catch{$('officeStatus').textContent='The review desk could not load. Check whether secure submission rules have been deployed.'}
}
$('refreshQueue').onclick=loadDesk;
window.addEventListener('hashchange',()=>{if(!$('memberForms').hidden)showCustomization()});




