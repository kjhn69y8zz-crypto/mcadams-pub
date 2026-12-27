import {auth,isOwner,observeAuth} from './firebase-menu.js?v=2';
import {getFirestore,doc,collection,getDocs,getDoc,onSnapshot,setDoc,addDoc,serverTimestamp,writeBatch} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
const db=getFirestore(auth.app);
const normalize=name=>String(name??'').trim().replace(/\s+/g,' ').toLocaleLowerCase('en-US');
const stamp=t=>typeof t?.toMillis==='function'?t.toMillis():0;
const dateLabel=t=>stamp(t)?new Intl.DateTimeFormat('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'America/New_York'}).format(new Date(stamp(t))):'Date not recorded';
const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!=null)node.textContent=text;return node};
const ref=(col,id)=>doc(db,col,id);
const size=5;
// Read-only membership state for the welcome and games entry points.
export function watchBookAccess(notify){
 let epoch=0,stopMember;
 return observeAuth(user=>{
   const token=++epoch;stopMember?.();stopMember=null;
   if(!user){notify('guest');return}
   if(isOwner(user)){notify('member');return}
   if(!user.emailVerified){notify('unverified');return}
   notify('checking');
   stopMember=onSnapshot(ref('members',user.uid),snap=>{
     if(token!==epoch)return;
     const m=snap.data();
     notify(m?.status==='active'&&m.accepted===true&&m.email===user.email?'member':!snap.exists()?'new':'unverified');
   },()=>{if(token===epoch)notify('error')});
 });
}
export function mountRegister(root,founders){
 const founding=root.querySelector('#book-founding-spread'),living=root.querySelector('#book-living-spread'),note=root.querySelector('#book-access-note'),prev=root.querySelector('#book-prev'),next=root.querySelector('#book-next'),number=root.querySelector('#book-page-number'),editor=root.querySelector('#book-honor-editor');
 const access=root.closest('article').querySelector('#book-member-access');
 const founderNames=new Set(founders.map(normalize));
 let authorized=false,owner=false,ready=false,regReady=false,honorReady=false,orderReady=false,priorityNames=[],entries=[],honors=[],view={kind:'founding',index:0},epoch=0,unsubMember,unsubReg,unsubHonors,lastUser;
 const authLink=()=>{const a=el('a','book-sign-in-link','Member sign-in →');a.href='club.html?return=book';return a};
 function showAccess(state){
   if(!access)return;
   const title=el('h3','','Member access'),message=el('p'),link=authLink();link.className='pill';
   if(state==='member'){title.textContent='Your name is already in the Book';message.textContent='You are signed in. Open the Book and turn its pages — no new signature is needed.';access.replaceChildren(title,message);return}
   if(state==='checking'){message.textContent='Checking your sign-in and membership…';access.replaceChildren(title,message);return}
   if(state==='guest'||state==='new'){title.textContent='Sign the Book of Blarney';message.textContent='New here? Sign the digital Book to become a member and participate in the Games. Membership is free. Already a member? Use your original account.';const join=el('a','book-entry-primary','Sign the Book →');join.href='club.html?join=1';link.textContent='Already signed? Member sign-in';link.className='book-sign-in-link';const actions=el('div','book-entry-actions');actions.append(join,link);access.replaceChildren(title,message,actions);return}
   message.textContent=state==='error'?'Your membership could not be checked. Try signing in again or reload the page.':'This account does not have verified active membership. If you already signed the Book, use your original account or contact the Publican.';
   link.textContent='Check or switch your account →';access.replaceChildren(title,message,link);
 }
 showAccess('checking');
 const spreads=(items)=>Math.max(1,Math.ceil(items.length/(size*2)));
 const sortRegister=()=>{const priority=new Map(priorityNames.map((name,index)=>[normalize(name),index]));entries.sort((a,b)=>(priority.get(normalize(a.name))??Infinity)-(priority.get(normalize(b.name))??Infinity)||stamp(a.joinedAt)-stamp(b.joinedAt)||a.uid.localeCompare(b.uid));};
 const allSpreads=()=>[{kind:'founding',index:0},...Array.from({length:spreads(entries)},(_,index)=>({kind:'register',index})),...Array.from({length:spreads(honors)},(_,index)=>({kind:'honors',index}))];
 const indexOfView=items=>Math.max(0,items.findIndex(p=>p.kind===view.kind&&p.index===view.index));
 function page(title,kicker,items,pagenum,kind){
   const section=el('section','book-leaf '+(pagenum%2?'book-blessing':'book-signature-leaf'));const frame=el('div','book-page-frame');
   frame.append(el('p','book-kicker',kicker),el('h3','',title));
   if(!items.length)frame.append(el('p','register-empty',kind==='register'?'Reserved for future signatures.':'Reserved for future champions and honors.'));
   else{const list=el('ol','founding-signatures living-signatures');for(const item of items){const li=el('li');li.append(el('span','founder-signature',kind==='register'?item.name:item.recipient),el('span','founder-rank',kind==='register'?'Signed '+dateLabel(item.joinedAt):item.award+' · Season '+item.season));list.append(li)}frame.append(list)}
   frame.append(el('p','book-page-index',String(pagenum)));section.append(frame);return section;
 }
 function drawEditor(){
   editor.hidden=!(authorized&&owner&&ready&&view.kind==='honors');
   if(editor.hidden){editor.replaceChildren();return}
   if(editor.childElementCount)return;
   editor.className='book-membership book-honor-editor';
   editor.append(el('h3','','Record an official honor'),el('p','','A ceremonial entry in the Book. It does not change the Blarney Ledger or scores.'));
   const form=el('form'),season=el('input'),award=el('input'),recipient=el('input'),submit=el('button','pill','Record honor'),feedback=el('p','book-honor-status');feedback.setAttribute('role','status');
   season.type='number';season.min='2027';season.max='2200';season.required=true;season.value=String(Math.max(2027,new Date().getFullYear()));award.required=true;award.minLength=2;award.maxLength=100;award.placeholder='Blarney Cup champion';recipient.required=true;recipient.minLength=2;recipient.maxLength=160;recipient.placeholder='Name or team';
   for(const [label,input] of [['Season',season],['Award',award],['Recipient',recipient]]){const field=el('label','',label);field.append(input);form.append(field)}
   submit.type='submit';form.append(submit,feedback);editor.append(form);
   form.addEventListener('submit',async ev=>{ev.preventDefault();if(!isOwner(auth.currentUser)||!owner||!authorized)return;submit.disabled=true;try{await addDoc(collection(db,'bookHonors'),{season:Number(season.value),award:award.value.trim(),recipient:recipient.value.trim(),recordedAt:serverTimestamp()});award.value='';recipient.value='';feedback.textContent='Honor recorded in the Book.'}catch{feedback.textContent='The honor could not be recorded. Please try again.'}finally{submit.disabled=false}});
 }
 function syncPageTurns(){
   const spread=view.kind==='founding'?founding:living;
   const hint=root.querySelector('#book-turn-hint');
   if(hint)hint.hidden=!(authorized&&ready);
   for(const [i,leaf] of [...spread.querySelectorAll('.book-leaf')].entries()){
     const dir=i===0?-1:1,enabled=dir<0?!prev.disabled:!next.disabled;
     leaf.classList.toggle('can-turn-page',enabled);
     if(enabled)leaf.dataset.pageTurn=String(dir);else delete leaf.dataset.pageTurn;
     let button=leaf.querySelector('.book-page-turn');
     if(!enabled){button?.remove();continue}
     if(!button){
       button=el('button','book-page-turn',dir<0?'← Previous pages':'Next pages →');
       button.type='button';button.setAttribute('aria-label',dir<0?'Turn to previous pages':'Turn to next pages');
       leaf.querySelector('.book-page-frame').append(button);
     }
   }
 }
 function render(){
   if(!root.isConnected)return;
   const items=allSpreads();if(!authorized||!ready)view={kind:'founding',index:0};if(view.kind==='register')view.index=Math.min(view.index,spreads(entries)-1);if(view.kind==='honors')view.index=Math.min(view.index,spreads(honors)-1);
   const i=indexOfView(items),left=i*2+1;
   number.textContent='Pages '+left+'–'+(left+1);
   prev.disabled=i===0||!ready;next.disabled=!authorized||!ready||i>=items.length-1;
   founding.hidden=view.kind!=='founding';living.hidden=view.kind==='founding';
   if(view.kind==='founding')living.replaceChildren();
   else{const isRegister=view.kind==='register',list=isRegister?entries:honors,title=isRegister?'The Living Register':'Champions & Honors',start=view.index*size*2;living.replaceChildren(page(title,isRegister?'BOOK OF BLARNEY · SIGNED MEMBERS':'BOOK OF BLARNEY · OFFICIAL HONORS',list.slice(start,start+size),left,view.kind),page(title,isRegister?'BOOK OF BLARNEY · SIGNED MEMBERS':'BOOK OF BLARNEY · OFFICIAL HONORS',list.slice(start+size,start+size*2),left+1,view.kind))}
   syncPageTurns();drawEditor();
 }
 function turn(dir){if(!authorized||!ready)return false;const items=allSpreads(),i=indexOfView(items)+dir;if(i<0||i>=items.length)return false;view={...items[i]};render();root.scrollIntoView({block:'start',behavior:'auto'});return true}
 prev.onclick=()=>turn(-1);next.onclick=()=>turn(1);
 root.addEventListener('click',event=>{
   const target=event.target instanceof Element?event.target:null;
   const leaf=target?.closest('.book-leaf[data-page-turn]');
   if(!leaf||!root.contains(leaf))return;
   const pageButton=target.closest('.book-page-turn');
   // Links, controls, and selecting the text keep their usual behavior.
   if(!pageButton&&target.closest('a,button,input,select,textarea,label,[contenteditable]'))return;
   const selection=window.getSelection();
   if(!pageButton&&selection&&!selection.isCollapsed&&leaf.contains(selection.anchorNode))return;
   const dir=Number(leaf.dataset.pageTurn);
   if(!turn(dir))return;
   if(pageButton&&event.detail===0){
     const activeSpread=view.kind==='founding'?founding:living;
     const nextFocus=activeSpread.querySelector('[data-page-turn="'+dir+'"] .book-page-turn')||(dir<0?next:prev);
     nextFocus?.focus({preventScroll:true});
   }
 });
 function stop(){unsubReg?.();unsubHonors?.();unsubReg=null;unsubHonors=null;authorized=false;owner=false;ready=false;regReady=false;honorReady=false;orderReady=false;priorityNames=[];entries=[];honors=[];view={kind:'founding',index:0};editor.replaceChildren();render()}
 function unlock(user,isDuke){
   if(authorized)return;authorized=true;owner=isDuke;const token=epoch;note.textContent='Opening the private pages…';showAccess('member');
   const update=()=>{if(token!==epoch||!root.isConnected)return;ready=regReady&&honorReady&&orderReady;if(ready){note.textContent='Private register · signed members only';render()}};
   const fail=()=>{if(token!==epoch)return;stop();showAccess('error');note.textContent='The private pages are not available. Please sign in again or try later.';note.append(' ',authLink());};
   unsubReg=onSnapshot(collection(db,'bookRegister'),snap=>{if(token!==epoch)return;entries=snap.docs.map(d=>({uid:d.id,...d.data()})).filter(d=>d.name&&d.joinedAt&&!founderNames.has(normalize(d.name)));sortRegister();regReady=true;update()},fail);
   unsubHonors=onSnapshot(collection(db,'bookHonors'),snap=>{if(token!==epoch)return;honors=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>a.season-b.season||stamp(a.recordedAt)-stamp(b.recordedAt)||a.id.localeCompare(b.id));honorReady=true;update()},fail);
   getDoc(ref('memberContent','bookOrder')).then(snap=>{if(token!==epoch)return;const names=snap.data()?.priorityNames;priorityNames=typeof names==='string'?names.split('|').map(x=>x.trim()).filter(Boolean):[];sortRegister();orderReady=true;update()}).catch(()=>{if(token!==epoch)return;orderReady=true;update()});
   if(isDuke)backfill().catch(()=>{});
 }
 async function backfill(){
   const source=await getDocs(collection(db,'members')),current=await getDocs(collection(db,'bookRegister'));const existing=new Map(current.docs.map(d=>[d.id,d.data()]));
   let batch=writeBatch(db),n=0;async function flush(){if(n){await batch.commit();batch=writeBatch(db);n=0}}
   for(const d of source.docs){const m=d.data(),prior=existing.get(d.id);if(m.accepted!==true||!m.name||!m.joinedAt||prior?.name===m.name&&stamp(prior.joinedAt)===stamp(m.joinedAt))continue;batch.set(ref('bookRegister',d.id),{name:m.name,joinedAt:m.joinedAt});if(++n>=350)await flush()}await flush();
 }
 const stopAuth=observeAuth(user=>{
   ++epoch;unsubMember?.();unsubMember=null;stop();lastUser=user;
   if(!user){showAccess('guest');note.replaceChildren('The founding pages are public. ',authLink());return}
   if(isOwner(user)){unlock(user,true);return}
   if(!user.emailVerified){showAccess('unverified');note.replaceChildren('Verified, signed membership is required. ',authLink());return}
   const token=epoch;showAccess('checking');
   unsubMember=onSnapshot(ref('members',user.uid),snap=>{if(token!==epoch)return;const m=snap.data();if(m?.status==='active'&&m.accepted===true&&m.email===user.email){
     unlock(user,false);if(m.joinedAt)setDoc(ref('bookRegister',user.uid),{name:m.name,joinedAt:m.joinedAt}).catch(()=>{});
   }else{stop();showAccess(!snap.exists()?'new':'unverified');note.replaceChildren('Only active signed members can view later pages. ',authLink())}},()=>{if(token!==epoch)return;stop();showAccess('error');note.replaceChildren('Unable to verify signed membership. ',authLink())});
 });
 const disconnect=new MutationObserver(()=>{if(!root.isConnected){++epoch;stopAuth();unsubMember?.();unsubReg?.();unsubHonors?.();disconnect.disconnect()}});disconnect.observe(document.body,{childList:true,subtree:true});
 render();
}




