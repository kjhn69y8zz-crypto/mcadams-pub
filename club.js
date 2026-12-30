import { auth, isOwner, logout, observeAuth } from './firebase-menu.js?v=2';
import { getFirestore, doc, getDoc, getDocs, collection, setDoc, updateDoc, serverTimestamp, runTransaction, Timestamp, onSnapshot, writeBatch, addDoc } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { sendSignInLinkToEmail, isSignInWithEmailLink, signInWithEmailLink, GoogleAuthProvider, signInWithPopup } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
const db = getFirestore(auth.app);
const $ = id => document.getElementById(id);
const status = msg => $('status').textContent = msg;
const params = new URLSearchParams(location.search);
const raw = params.get('invite') || '';
const code = /^[a-f0-9]{48}$/.test(raw) ? raw : '';

const returnTarget = params.get('return');
const returnToLedger = ['ledger','standings'].includes(returnTarget);
const returnToBook = returnTarget==='book';
const returning = returnToLedger||returnToBook;
const joining = !returning&&(params.get('join')==='1'||!!code);
const adminMode=params.get('admin')==='1';
const memberOnly = !joining;

if(returning||memberOnly){
  $('ceremony').hidden=true;$('pageTitle').textContent='Member sign-in';$('loginTitle').textContent=returnToLedger?'Return to the Blarney Ledger':returnToBook?'Return to the Book of Blarney':'Sign in to your membership';
  $('loginHelp').textContent='Use the same verified email or Google account you used to sign the Book. No new signature is required.';
  $('returnHelp').hidden=false;
  $('signout').textContent='Sign out and switch account';
}
function goToDestination(){location.replace(returnToBook?'./?readBook=1#sign-book':'blarney-ledger.html'+(returnTarget==='standings'?'#standings':''));}
const ref = (col,id) => doc(db,col,id);
const settings = ref('club','settings');
const panels = ['publicJoin','loginPanel','sentPanel','completePanel','completingPanel','joinPanel','memberPanel','ownerPanel'];
const launchDeadline=Date.parse('2027-01-01T05:00:00Z');
const isLaunchOpen=s=>s?.bookOpen===true && (s.openSignupUntil?.toMillis()||0)>Date.now();
let generation=0, stopMember, stopSession, bookOpen=false, launchOpen=false, officeRoster=[], latestInvitation=null, registrationAllowed=false, completingLink=false, justSigned=false, googleJoin=null, emailJoin=null;
function show(...ids) { for(const id of panels) $(id).hidden=!ids.includes(id); }
function showPage(id,title,message){show(id);$('ceremony').hidden=true;$('pageTitle').textContent=title;status(message);}
function openSignature(user, message){
  registrationAllowed=true;
  showPage('joinPanel','Complete registration',message);
  $('name').value=(user.displayName||'').trim().slice(0,80);
  $('returnHelp').hidden=true;
  window.scrollTo({top:0,behavior:'auto'});
}
async function syncSignature(user,d){
  const outcomes=await Promise.allSettled([setDoc(ref('ledgerRoster',user.uid),{name:d.name}),d.joinedAt?setDoc(ref('bookRegister',user.uid),{name:d.name,joinedAt:d.joinedAt}):Promise.reject(Error('Missing signature timestamp'))]);
  return outcomes.every(x=>x.status==='fulfilled');
}
function authError(err,stage){
  const code=typeof err?.code==='string'&&/^auth\/[a-z0-9-]+$/.test(err.code)?err.code:'';
  const messages={
    'auth/quota-exceeded':'Firebase’s email-link quota has been reached. Please use Continue with Google if you can, or contact the Publican.',
    'auth/too-many-requests':'Firebase has temporarily limited requests. Please wait before trying again. If you have a Google account, use Continue with Google instead.',
    'auth/invalid-email':'Please check the email address and try again.',
    'auth/network-request-failed':'The sign-in service could not be reached. Check your internet connection and open the pub in Safari or Chrome.',
    'auth/operation-not-allowed':'This sign-in method is unavailable. Please contact the Publican.',
    'auth/unauthorized-domain':'This browser address is not authorized for sign-in. Please open the official pub website in Safari or Chrome.',
    'auth/invalid-action-code':'This sign-in link is invalid or was already used. Open the pub again and request a fresh link.',
    'auth/expired-action-code':'This sign-in link has expired. Open the pub again and request a new link.',
    'auth/invalid-credential':'The sign-in credential could not be verified. Please use your original account and request a fresh link if needed.',
    'auth/user-disabled':'This account cannot sign in. Please contact the Publican.',
    'auth/popup-blocked':'Your browser blocked Google sign-in. Open the pub directly in Safari or Chrome and try again.',
    'auth/popup-closed-by-user':'Google sign-in was closed before completion. Try again when ready.',
    'auth/account-exists-with-different-credential':'Use the same sign-in method and email that you originally registered with.',
    'auth/internal-error':'The sign-in service returned an internal error. Please send the error code to the Publican.'
  };
  const fallback=stage==='send'?'The email sign-in link could not be requested. Try Google sign-in or contact the Publican.':stage==='complete'?'Unable to complete email sign-in. Check that you used the same email address and a fresh link.':stage==='google'?'Google sign-in could not be completed. Open the pub in Safari or Chrome and try again.':'The request could not be completed. Contact the Publican.';
  return (messages[code]||fallback)+(code?' ('+code+')':'');
}
function setBusy(form, fn, stage='other') { form.onsubmit=async e=>{e.preventDefault();const b=form.querySelector('button');b.disabled=true;try{await fn()}catch(err){console.warn(err.code);status(authError(err,stage))}finally{b.disabled=false}}; }
function cleanEmail(s){return s.trim().toLowerCase()}
const intentKey='mcadamsBookJoinIntent';
function validName(name){return typeof name==='string'&&name.trim().length>=2&&name.trim().length<=80}
function saveJoinIntent(name,email){emailJoin={name:name.trim(),email:cleanEmail(email),code,at:Date.now()};try{localStorage.setItem(intentKey,JSON.stringify(emailJoin))}catch{}}
function clearJoinIntent(){emailJoin=null;googleJoin=null;try{localStorage.removeItem(intentKey)}catch{}}
function savedJoinIntent(){try{return emailJoin||JSON.parse(localStorage.getItem(intentKey)||'null')}catch{return emailJoin}}
function intentName(user){const i=savedJoinIntent();if(joining&&i&&i.code===code&&cleanEmail(user.email||'')===i.email&&Date.now()-i.at<48*3600000&&validName(i.name))return i.name.trim();if(joining&&googleJoin){const name=googleJoin.name||user.displayName||'';if(validName(name))return name.trim()}return ''}
$('registrationNotice').hidden=!joining;$('nameBeforeLink').hidden=!joining;$('joinName').required=joining;$('emailLinkButton').textContent=joining?'Email my registration link':'Send my private sign-in link';$('googleSignIn').textContent=joining?'Join with Google':'Continue with Google';if(joining)$('loginHelp').textContent='Already a member? Use your original account. Your signature will not be recorded twice.';
const linkFor = (code,enroll=false) => {const url = new URL('club.html',location.href);if(adminMode&&!code)url.searchParams.set('admin','1');if(code)url.searchParams.set('invite',code);if(returning)url.searchParams.set('return',returnTarget);if(joining&&!code)url.searchParams.set('join','1');if(enroll)url.searchParams.set('enroll','1');return url.toString()};
$('googleSignIn').onclick=async()=>{
  const button=$('googleSignIn');
  button.disabled=true;
  try {
    googleJoin=joining?{name:$('joinName').value.trim()}:null;
    const provider=new GoogleAuthProvider();
    provider.setCustomParameters({prompt:'select_account'});
    await signInWithPopup(auth,provider);
    // The join button communicates assent; only verified, eligible accounts may be enrolled.
  } catch(err) {
    googleJoin=null;status(authError(err,'google'));
  } finally {button.disabled=false}
};
setBusy($('emailForm'),async()=>{
  const email=cleanEmail($('email').value);
  const name=$('joinName').value.trim();
  if(joining&&!validName(name)){status('Enter the name you want in the Book.');return}
  await sendSignInLinkToEmail(auth,email,{url:linkFor(code,joining),handleCodeInApp:true});
  if(joining)saveJoinIntent(name,email);
  try{localStorage.setItem('mcadamsSignInEmail',email)}catch{}
  showPage('sentPanel','Check your email',joining?'Your registration link was requested. Open it to verify your email and automatically sign the Book.':'Your sign-in link was requested. Open it to return to your account.');
  $('resendEmail').textContent='Return to sign-in';
},'send');
async function finish(email){
  if(completingLink)return;completingLink=true;
  status('Verifying your email…');
  try{await signInWithEmailLink(auth,cleanEmail(email),location.href);
  try{localStorage.removeItem('mcadamsSignInEmail')}catch{}
  history.replaceState({},'',linkFor(code));
  if(!stopSession)stopSession=observeAuth(session);else await session(auth.currentUser);
  }finally{completingLink=false}
}
setBusy($('completeForm'),async()=>{const email=$('confirmEmail').value;const name=$('confirmName').value.trim();if(joining&&!$('confirmNameWrap').hidden&&validName(name))saveJoinIntent(name,email);await finish(email)},'complete');
$('resendEmail').onclick=()=>{showPage('loginPanel',joining?'Join the Book of Blarney':'Member sign-in','Use your email address or Google account. Request a new link only if the previous one did not arrive.')};
$('testEmailLink').onclick=async()=>{
  const current=auth.currentUser;
  if(!current?.email||!isOwner(current))return;
  const button=$('testEmailLink'), result=$('emailDiagnostic');
  if(!confirm('Request one test sign-in email to your own signed-in account? This will not sign you out.'))return;
  button.disabled=true;result.textContent='Requesting one test email…';
  try{
    const url=new URL('club.html',location.href);url.searchParams.set('return','book');
    await sendSignInLinkToEmail(auth,current.email,{url:url.toString(),handleCodeInApp:true});
    result.textContent='Firebase accepted the test email request. Check your inbox and spam folder. You do not need to click the link to test delivery.';
  }catch(err){result.textContent=authError(err,'send');}
  finally{button.disabled=false}
};
$('signout').onclick=async()=>{clearJoinIntent();await logout(); status('Signed out.')};
async function registerMember(user,name){
  if(!registrationAllowed||!user?.emailVerified||!validName(name))throw Error('Registration unavailable');
  status('Saving your digital signature…');
  name=name.trim();
  const member=ref('members',user.uid);
  if(!code){
    await runTransaction(db,async tx=>{
      const [m,s]=await Promise.all([tx.get(member),tx.get(settings)]);
      if(m.exists())return;
      if(!isLaunchOpen(s.data()))throw Error('Open registration ended');
      tx.set(member,{name,email:user.email,status:'active',accepted:true,joinedAt:serverTimestamp(),inviteCode:'christmas-open',physicalSigned:false});
    });
    clearJoinIntent();justSigned=true;await session(user);return;
  }
  const inv=ref('invitations',code);
  await runTransaction(db,async tx=>{
    const [i,m,s]=await Promise.all([tx.get(inv),tx.get(member),tx.get(settings)]);
    if(m.exists())return;
    if(!s.data()?.bookOpen||i.data()?.state!=='open'||i.data()?.email!==user.email||i.data()?.expiresAt?.toMillis()<=Date.now())throw Error('Invalid invitation');
    tx.set(member,{name,email:user.email,status:'active',accepted:true,joinedAt:serverTimestamp(),inviteCode:code,physicalSigned:false});
    tx.update(inv,{state:'used',usedBy:user.uid,usedAt:serverTimestamp()});
  });
  clearJoinIntent();justSigned=true;await session(user);
}
setBusy($('joinForm'),async()=>{const user=auth.currentUser;if(!registrationAllowed||!user?.emailVerified)return;await registerMember(user,$('name').value.trim())});
async function finishRegistration(user){registrationAllowed=true;const name=intentName(user);if(name){showPage('completingPanel','Finishing your registration','Verifying your eligibility and adding your signature to the Book…');try{await registerMember(user,name);return}catch(err){openSignature(user,'Your email is verified, but the registration could not be saved automatically. Please retry below.');$('name').value=name;return}}openSignature(user,'Your email is verified. Enter your name and complete registration.');}
async function session(user){
  const n=++generation;registrationAllowed=false;
  status('Checking your membership…');
  stopMember?.(); stopMember=null;show();$('privatePractice').hidden=true;$('privatePractice').replaceChildren();officeRoster=[];latestInvitation=null;$('newLink').hidden=true;$('signout').hidden=!user;if(returning||memberOnly)$('returnHelp').hidden=!!user;
  if(!isOwner(user)&&!adminMode){
    $('returnHelp').hidden=true;$('signout').hidden=true;
    if(returning){goToDestination();return}
    showPage('publicJoin','Join the Book of Blarney','Choose a display name and provide a private contact email. No login is needed.');
    return;
  }
  if(!user){justSigned=false;showPage('loginPanel',joining?'Join the Book of Blarney':'Member sign-in',joining?'Enter your name and verify your email. Registration automatically signs the Book.':'Sign in with your email. If you have not joined yet, you can finish registration during the open period.');return}
  if(isOwner(user)){if(returning){goToDestination();return}show('ownerPanel');status('Welcome, Your Grace.');try{await drawOffice()}catch{status('Membership security rules have not been enabled or could not be reached.')}return}
  if(!user.emailVerified){status('Your email must be verified to enter.');return}
  try{
    const member=ref('members',user.uid);
    const m=await getDoc(member);if(n!==generation)return;
    if(m.exists()){
      clearJoinIntent();stopMember=onSnapshot(member,async s=>{
        if(n!==generation)return;
        const d=s.data();
        if(d?.status==='active'&&d.accepted===true&&d.email===user.email){
          showPage('memberPanel','Membership confirmed','You are a member. Your digital signature is saved.');
          $('memberName').textContent=d.name;
          $('ceremonyStatus').textContent=d.physicalSigned?'Your physical signing ceremony is recorded.':'Your digital signature is saved. You can sign the physical Book whenever your paths cross.';
          const syncing=syncSignature(user,d);
          if(returning&&!justSigned){syncing.catch(()=>{});goToDestination();return}
          const synced=await syncing;if(n!==generation)return;
          if(!synced)status('Membership confirmed. Your digital signature is saved; the Book and Ledger directories may take a moment to update.');

        }
        else{show();status('This membership is not currently active. Contact the Publican.')}
      },()=>{show();status('Unable to verify membership. Try again when connected.')});return;
    }
    if(!code){
      const s=await getDoc(settings);if(n!==generation)return;
      if(isLaunchOpen(s.data())){await finishRegistration(user);}
      else status('No existing membership was found for this account. Use your original account if you already joined; otherwise ask the Publican for an invitation.');
      return;
    }
    const [i,s]=await Promise.all([getDoc(ref('invitations',code)),getDoc(settings)]);if(n!==generation)return;
    const d=i.data();
    if(s.data()?.bookOpen&&d?.email===user.email&&d.state==='open'&&d.expiresAt.toMillis()>Date.now()){
      await finishRegistration(user);
    }else status('The invitation is unavailable, expired, used, or the Book is closed.');
  }catch{if(n===generation){show();status('Membership cannot be verified. Contact the Publican.');}}
}
function row(parent, line, actions=[]){
  const div=document.createElement('div');div.className='entry';
  const p=document.createElement('p');p.textContent=line;div.append(p);
  for(const [label,action] of actions){const b=document.createElement('button');b.textContent=label;b.onclick=async()=>{b.disabled=true;try{await action();await drawOffice()}catch{status('Unable to save the change.')}finally{b.disabled=false}};div.append(b)}
  parent.append(div);
}
async function drawOffice(){
  if(!isOwner(auth.currentUser))throw Error('Owner required');
  const [s,invitations,members]=await Promise.all([getDoc(settings),getDocs(collection(db,'invitations')),getDocs(collection(db,'members'))]);
  bookOpen=s.data()?.bookOpen===true;launchOpen=isLaunchOpen(s.data());
  // Maintain a names-only projection for active signed members, without exposing membership emails.
  try{const active=new Map(members.docs.filter(m=>m.data().status==='active'&&m.data().accepted===true).map(m=>[m.id,m.data().name]));active.set(auth.currentUser.uid,'Ignatius McAdams IV');const directory=await getDocs(collection(db,'ledgerRoster'));let batch=writeBatch(db),n=0;async function flush(){if(n){await batch.commit();batch=writeBatch(db);n=0}}for(const [uid,name] of active){if(directory.docs.find(x=>x.id===uid)?.data().name===name)continue;batch.set(ref('ledgerRoster',uid),{name});if(++n>=400)await flush()}for(const snap of directory.docs)if(!active.has(snap.id)){batch.delete(snap.ref);if(++n>=400)await flush()}await flush()}catch{}
  officeRoster=members.docs.filter(m=>m.data().status==='active'&&m.data().accepted===true).map(m=>m.data().name).sort((a,b)=>a.localeCompare(b));
  $('bookStatus').textContent=launchOpen?'The Book is open for applications; every request requires your approval.':bookOpen?'The Book is open for applications; every request requires your approval.':'The Book is closed to new members.';
  $('launchToggle').textContent=launchOpen?'End open registration (keep personal invitations)':'Enable Christmas open registration';
  $('launchToggle').disabled=!launchOpen&&Date.now()>=launchDeadline;
  $('launchLink').hidden=!launchOpen;
  $('bookToggle').textContent=bookOpen?'Close the Book':'Open the Book';
  $('invites').replaceChildren();$('members').replaceChildren();
  await drawMembershipQueue(members);
  for(const i of invitations.docs){const d=i.data(),expired=d.expiresAt.toMillis()<=Date.now();row($('invites'),d.email+' · '+(expired&&d.state==='open'?'expired':d.state),d.state==='open'?[['Revoke invitation',()=>updateDoc(i.ref,{state:'revoked'})]]:[])}
  for(const m of members.docs){const d=m.data();let actions=[];
    if(!d.physicalSigned)actions.push(['Record physical signing',async()=>{if(confirm('Record that the physical Book has been signed?'))await updateDoc(m.ref,{physicalSigned:true,physicalSignedAt:serverTimestamp()})}]);
    actions.push([d.status==='active'?'Suspend access':'Restore access',async()=>{if(confirm('Change this member’s access?'))await updateDoc(m.ref,{status:d.status==='active'?'suspended':'active',statusChangedAt:serverTimestamp()})}]);
    actions.push(['Set display name',async()=>{const name=prompt('Choose the member’s approved public display name:',d.name);if(!validName(name)||name.trim()===d.name)return;if(members.docs.some(x=>x.id!==m.id&&x.data().name?.toLowerCase()===name.trim().toLowerCase()))throw Error('Duplicate display name');const batch=writeBatch(db);batch.update(m.ref,{name:name.trim()});if(d.status==='active')batch.set(ref('ledgerRoster',m.id),{name:name.trim()});if(d.joinedAt)batch.set(ref('bookRegister',m.id),{name:name.trim(),joinedAt:d.joinedAt});await batch.commit();}]);
    row($('members'),d.name+' · '+d.status+' · '+(d.physicalSigned?'physical signature recorded':'digital signature')+' · '+(d.email||'No contact email')+(d.emailOptIn===true?' · opted in to email':''),actions);
  }
}
async function drawMembershipQueue(members){
 const target=$('membershipQueue');target.replaceChildren();
 const pending=await getDocs(collection(db,'membershipRequests'));
 const existing=members.docs.map(m=>m.data());
 for(const item of pending.docs){const d=item.data();if(d.status!=='pending')continue;
   const duplicate=existing.some(m=>m.name?.trim().toLowerCase()===d.name.trim().toLowerCase());const sameEmail=existing.some(m=>cleanEmail(m.email||'')===cleanEmail(d.email));
   const actions=[['Decline',async()=>{if(confirm('Decline this membership request?'))await updateDoc(item.ref,{status:'declined',reviewedAt:serverTimestamp()})}]];
   if(!duplicate)actions.unshift(['Approve membership',async()=>{
     if(!confirm('Approve '+d.name+' as a member? Their chosen display name will appear in the Book and standings.'))return;
     const fresh=await getDocs(collection(db,'members'));if(fresh.docs.some(x=>x.data().name?.trim().toLowerCase()===d.name.trim().toLowerCase()))throw Error('Possible duplicate');
     await runTransaction(db,async tx=>{const req=await tx.get(item.ref),existingMember=await tx.get(ref('members',item.id));const data=req.data();if(data?.status!=='pending'||existingMember.exists())throw Error('Already reviewed');
       tx.update(item.ref,{status:'approved',reviewedAt:serverTimestamp()});
       tx.set(ref('members',item.id),{name:data.name,email:data.email,emailOptIn:data.emailOptIn,status:'active',accepted:true,joinedAt:serverTimestamp(),inviteCode:'duke-approved',physicalSigned:false});
       tx.set(ref('ledgerRoster',item.id),{name:data.name});
       tx.set(ref('bookRegister',item.id),{name:data.name,joinedAt:serverTimestamp()});
     });
   }]);
   row(target,d.name+' · '+d.email+' · '+(d.emailOptIn?'email opt-in':'no email opt-in')+(duplicate?' · DUPLICATE DISPLAY NAME — verify before approval':sameEmail?' · email shared with an existing member; verify identity':''),actions)
 }
 if(!target.childElementCount)target.append(document.createTextNode('No pending requests.'));
}
setBusy($('publicJoinForm'),async()=>{
 const name=$('publicName').value.trim(),email=cleanEmail($('publicEmail').value);
 if(!validName(name)||!email||!$('publicConsent').checked)return;
 if(/[^\s@]+@[^\s@]+[.][^\s@]+/.test(name)){status('Choose a display name that is not an email address.');return}
 await addDoc(collection(db,'membershipRequests'),{name,email,emailOptIn:$('publicOptIn').checked,accepted:true,status:'pending',createdAt:serverTimestamp()});
 $('publicJoinForm').reset();$('publicJoinStatus').textContent='Your signature request has been received. It will appear in the Book after the Duke approves it. There is no confirmation email.';
});
$('launchToggle').onclick=async()=>{
  if(!isOwner(auth.currentUser))return;
  try{
    if(launchOpen)await setDoc(settings,{bookOpen:true,updatedAt:serverTimestamp()});
    else{
      if(Date.now()>=launchDeadline)throw Error('Launch ended');
      await setDoc(settings,{bookOpen:true,openSignupUntil:Timestamp.fromMillis(launchDeadline),updatedAt:serverTimestamp()});
    }
    await drawOffice();
  }catch{status('Unable to change open registration.')}
};
$('bookToggle').onclick=async()=>{try{await setDoc(settings,{bookOpen:!bookOpen,updatedAt:serverTimestamp()});await drawOffice()}catch{status('Unable to change the Book’s status.')}};
setBusy($('inviteForm'),async()=>{
  if(!bookOpen)throw Error('Book closed');
  const email=cleanEmail($('inviteEmail').value),bytes=crypto.getRandomValues(new Uint8Array(24));
  const id=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  await setDoc(ref('invitations',id),{email,state:'open',createdAt:serverTimestamp(),expiresAt:Timestamp.fromMillis(Date.now()+14*86400000)});
  latestInvitation={id,email};$('inviteLink').value=linkFor(id);$('newLink').hidden=false;status('Personal invitation created. Send it only to the intended recipient.');await drawOffice();
});
$('ownerPractice').onclick=()=>{if(!isOwner(auth.currentUser))return;const target=$('privatePractice');target.hidden=false;window.seamusDemoPage({container:target,roster:officeRoster});};
$('emailInvite').onclick=async()=>{if(!isOwner(auth.currentUser)||!latestInvitation||!bookOpen)return;const {id,email}=latestInvitation;const b=$('emailInvite');if(!confirm('Send the personal Book signing link to '+email+'? Confirm the recipient has agreed to receive it.'))return;b.disabled=true;try{const snap=await getDoc(ref('invitations',id));const d=snap.data();if(d?.state!=='open'||d.email!==email||d.expiresAt.toMillis()<=Date.now())throw Error('Invitation unavailable');await sendSignInLinkToEmail(auth,email,{url:linkFor(id),handleCodeInApp:true});status('Personal signing link sent.');}catch{status('The link could not be sent. Copy the invitation link and send it personally instead.');}finally{b.disabled=false}};
$('copyInvite').onclick=async()=>{try{await navigator.clipboard.writeText($('inviteLink').value);status('Invitation copied.')}catch{$('inviteLink').select();status('Select and copy the invitation link.')}};
if(adminMode&&isSignInWithEmailLink(auth,location.href)){
  let email='';try{email=localStorage.getItem('mcadamsSignInEmail')||''}catch{}
  const prior=savedJoinIntent();const hasName=joining&&prior&&prior.code===code&&prior.email===cleanEmail(email)&&validName(prior.name)&&Date.now()-prior.at<48*3600000;
  const collectName=joining&&!hasName;
  $('confirmNameWrap').hidden=!collectName;$('confirmName').required=collectName;$('confirmNotice').hidden=!collectName;
  showPage('completePanel','Verify your email',collectName?'Confirm your email address and the name you want in the Book. Verification completes registration.':'Confirm the email address that received this sign-in link.');$('confirmEmail').value=email;
  if(email&&!collectName){$('completeForm').querySelector('button').disabled=true;finish(email).catch(err=>{showPage('completePanel','Verify your email',authError(err,'complete'));}).finally(()=>{$('completeForm').querySelector('button').disabled=false});}
}else stopSession=observeAuth(session);








