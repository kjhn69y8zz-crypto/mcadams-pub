import { auth, isOwner, logout, observeAuth } from './firebase-menu.js?v=2';
import { getFirestore, doc, getDoc, getDocs, collection, setDoc, updateDoc, serverTimestamp, runTransaction, Timestamp, onSnapshot, writeBatch } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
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
const panels = ['loginPanel','sentPanel','completePanel','joinPanel','memberPanel','ownerPanel'];
const launchDeadline=Date.parse('2027-01-01T05:00:00Z');
const isLaunchOpen=s=>s?.bookOpen===true && (s.openSignupUntil?.toMillis()||0)>Date.now();
let generation=0, stopMember, stopSession, bookOpen=false, launchOpen=false, officeRoster=[], latestInvitation=null, registrationAllowed=false, completingLink=false, justSigned=false;
function show(...ids) { for(const id of panels) $(id).hidden=!ids.includes(id); }
function showPage(id,title,message){show(id);$('ceremony').hidden=true;$('pageTitle').textContent=title;status(message);}
function openSignature(user, message){
  registrationAllowed=true;
  showPage('joinPanel','Sign the Book of Blarney',message);
  $('name').value=(user.displayName||'').trim().slice(0,80);$('honor').checked=false;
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
const linkFor = code => {const url = new URL('club.html',location.href);if(code)url.searchParams.set('invite',code);if(returning)url.searchParams.set('return',returnTarget);if(joining&&!code)url.searchParams.set('join','1');return url.toString()};
$('googleSignIn').onclick=async()=>{
  const button=$('googleSignIn');
  button.disabled=true;
  try {
    const provider=new GoogleAuthProvider();
    provider.setCustomParameters({prompt:'select_account'});
    await signInWithPopup(auth,provider);
    // Authentication alone confers no membership; session() verifies
    // an existing member or an invitation tied to this verified email.
  } catch(err) {
    status(authError(err,'google'));
  } finally {button.disabled=false}
};
setBusy($('emailForm'),async()=>{
  const email=cleanEmail($('email').value);
  await sendSignInLinkToEmail(auth,email,{url:linkFor(code),handleCodeInApp:true});
  try{localStorage.setItem('mcadamsSignInEmail',email)}catch{}
  showPage('sentPanel','Check your email','Step 1 of 2: Your private sign-in link was requested. Check your inbox or spam folder. Open the email link, then sign the Book to finish joining.');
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
setBusy($('completeForm'),()=>finish($('confirmEmail').value),'complete');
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
$('signout').onclick=async()=>{await logout(); status('Signed out.')};
setBusy($('joinForm'),async()=>{
  const user=auth.currentUser;
  if(!registrationAllowed||!user?.emailVerified||!$('honor').checked)return;
  status('Saving your digital signature…');
  const name=$('name').value.trim();
  if(name.length<2||name.length>80)throw Error('Invalid name');
  const member=ref('members',user.uid);
  if(!code){
    await runTransaction(db,async tx=>{
      const [m,s]=await Promise.all([tx.get(member),tx.get(settings)]);
      if(m.exists()||!isLaunchOpen(s.data()))throw Error('Open registration ended');
      tx.set(member,{name,email:user.email,status:'active',accepted:true,joinedAt:serverTimestamp(),inviteCode:'christmas-open',physicalSigned:false});
    });
    justSigned=true;await session(user);return;
  }
  const inv=ref('invitations',code);
  await runTransaction(db,async tx=>{
    const [i,m,s]=await Promise.all([tx.get(inv),tx.get(member),tx.get(settings)]);
    if(m.exists()||!s.data()?.bookOpen||i.data()?.state!=='open'||i.data()?.email!==user.email||i.data()?.expiresAt?.toMillis()<=Date.now())throw Error('Invalid invitation');
    tx.set(member,{name,email:user.email,status:'active',accepted:true,joinedAt:serverTimestamp(),inviteCode:code,physicalSigned:false});
    tx.update(inv,{state:'used',usedBy:user.uid,usedAt:serverTimestamp()});
  });
  justSigned=true;await session(user);
});
async function session(user){
  const n=++generation;registrationAllowed=false;
  status('Checking your membership…');
  stopMember?.(); stopMember=null;show();$('privatePractice').hidden=true;$('privatePractice').replaceChildren();officeRoster=[];latestInvitation=null;$('newLink').hidden=true;$('signout').hidden=!user;if(returning||memberOnly)$('returnHelp').hidden=!!user;
  if(!user){justSigned=false;showPage('loginPanel',joining?'Join the Book of Blarney':'Member sign-in',joining?'Step 1 of 2: Verify your email. Then you can sign the Book.':'Sign in with your email. If you have not joined yet, you can finish registration during the open period.');return}
  if(isOwner(user)){if(returning){goToDestination();return}show('ownerPanel');status('Welcome, Your Grace.');try{await drawOffice()}catch{status('Membership security rules have not been enabled or could not be reached.')}return}
  if(!user.emailVerified){status('Your email must be verified to enter.');return}
  try{
    const member=ref('members',user.uid);
    const m=await getDoc(member);if(n!==generation)return;
    if(m.exists()){
      stopMember=onSnapshot(member,async s=>{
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
      if(isLaunchOpen(s.data())){openSignature(user,'Step 2 of 2: Your email is verified. Enter your name, accept the house rules and sign the Book. This completes your membership.');}
      else status('No existing membership was found for this account. Use your original account if you already joined; otherwise ask the Publican for an invitation.');
      return;
    }
    const [i,s]=await Promise.all([getDoc(ref('invitations',code)),getDoc(settings)]);if(n!==generation)return;
    const d=i.data();
    if(s.data()?.bookOpen&&d?.email===user.email&&d.state==='open'&&d.expiresAt.toMillis()>Date.now()){
      openSignature(user,'Step 2 of 2: Your invitation is verified. Sign the Book to complete membership.');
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
  $('bookStatus').textContent=launchOpen?'Christmas registration is open to all verified guests until New Year’s Day (Eastern time).':bookOpen?'The Book is open to personally invited guests.':'The Book is closed to new members.';
  $('launchToggle').textContent=launchOpen?'End open registration (keep personal invitations)':'Enable Christmas open registration';
  $('launchToggle').disabled=!launchOpen&&Date.now()>=launchDeadline;
  $('launchLink').hidden=!launchOpen;
  $('bookToggle').textContent=bookOpen?'Close the Book':'Open the Book';
  $('invites').replaceChildren();$('members').replaceChildren();
  for(const i of invitations.docs){const d=i.data(),expired=d.expiresAt.toMillis()<=Date.now();row($('invites'),d.email+' · '+(expired&&d.state==='open'?'expired':d.state),d.state==='open'?[['Revoke invitation',()=>updateDoc(i.ref,{state:'revoked'})]]:[])}
  for(const m of members.docs){const d=m.data();let actions=[];
    if(!d.physicalSigned)actions.push(['Record physical signing',async()=>{if(confirm('Record that the physical Book has been signed?'))await updateDoc(m.ref,{physicalSigned:true,physicalSignedAt:serverTimestamp()})}]);
    actions.push([d.status==='active'?'Suspend access':'Restore access',async()=>{if(confirm('Change this member’s access?'))await updateDoc(m.ref,{status:d.status==='active'?'suspended':'active',statusChangedAt:serverTimestamp()})}]);
    row($('members'),d.name+' · '+d.status+' · '+(d.physicalSigned?'physical signature recorded':'digital signature'),actions);
  }
}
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
if(isSignInWithEmailLink(auth,location.href)){
  let email='';try{email=localStorage.getItem('mcadamsSignInEmail')||''}catch{}
  showPage('completePanel','Verify your email','Confirm the email address that received this sign-in link. Then you can sign the Book.');$('confirmEmail').value=email;
  if(email){$('completeForm').querySelector('button').disabled=true;finish(email).catch(err=>{showPage('completePanel','Verify your email',authError(err,'complete'));}).finally(()=>{$('completeForm').querySelector('button').disabled=false});}
}else stopSession=observeAuth(session);







