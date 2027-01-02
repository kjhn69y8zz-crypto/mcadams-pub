// Private-house v2 client. The staged rules must pass emulator tests before activation.
import {auth,login,logout,observeAuth,isOwner} from '../../firebase-menu.js?v=2';
import {createUserWithEmailAndPassword,sendEmailVerification,sendPasswordResetEmail} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {getFirestore,doc,collection,getDoc,setDoc,updateDoc,writeBatch,serverTimestamp,Timestamp,FieldPath,onSnapshot,query,where} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
export {auth,login,logout,observeAuth};
const db=getFirestore(auth.app),profiles='blarneyV2Profiles',houses='blarneyV2Houses',invites='blarneyV2Invites',joins='blarneyV2JoinRequests';
export const games=Object.freeze({
  "american-darts": "American darts",
  "english-darts": "English darts",
  "irish-rings": "Irish rings",
  "bankshot-shuffleboard": "Bankshot shuffleboard",
  "pool": "Pool",
  "foosball": "Foosball",
  "table-tennis": "Table tennis",
  "klask": "Klask",
  "monopoly": "Monopoly",
  "catan": "Catan",
  "clue": "Clue",
  "rummikub": "Rummikub",
  "poker": "Poker",
  "chess": "Chess",
  "scrabble": "Scrabble",
  "uno": "Uno",
  "mahjong": "Mahjong",
  "cribbage": "Cribbage",
  "sequence": "Sequence",
  "ticket-to-ride": "Ticket to Ride",
  "trivia": "Trivia",
  "backgammon": "Backgammon",
  "dominoes": "Dominoes",
  "clash-royale": "Clash Royale",
  "fortnite": "Fortnite",
  "fc-soccer": "EA Sports FC / FIFA",
  "golden-tee": "Golden Tee",
  "big-buck-hunter": "Big Buck Hunter",
  "smash-bros": "Super Smash Bros.",
  "mario-kart": "Mario Kart",
  "rocket-league": "Rocket League",
  "minecraft": "Minecraft",
  "street-fighter": "Street Fighter",
  "pac-man": "Pac-Man",
  "pinball": "Pinball",
  "tetris": "Tetris",
  "basketball": "Basketball",
  "volleyball": "Volleyball",
  "soccer": "Soccer",
  "pickleball": "Pickleball",
  "tennis": "Tennis",
  "cornhole": "Cornhole",
  "bowling": "Bowling",
  "golf": "Golf",
  "mini-golf": "Mini golf",
  "horseshoes": "Horseshoes",
  "badminton": "Badminton",
  "bass-fishing": "Bass fishing",
  "fantasy-sports": "Fantasy sports"
});
export const templates=Object.freeze({together:{cap:10,group:2,active:1},league:{cap:8,group:1,active:0},adventure:{cap:12,group:2,active:2},legacy:{cap:10,group:1,active:0},custom:{cap:10,group:2,active:1}});

const clean=(x,min,max,label)=>{let s=String(x??'').trim();if(s.length<min||s.length>max)throw Error(label+' must be '+min+'–'+max+' characters.');return s};
const number=(x,min,max,label)=>{let n=Number(x);if(!Number.isInteger(n)||n<min||n>max)throw Error('Invalid '+label+'.');return n};
const verified=()=>{const u=auth.currentUser;if(!u||!u.email)throw Error('Sign in to your invitation-only account first.');return u};
function settings(d){if(!Object.hasOwn(templates,d.template))throw Error('Choose a valid template.');return {name:clean(d.name,3,80,'House name'),tradition:clean(d.tradition,0,500,'Tradition'),template:d.template,reward:clean(d.reward,0,100,'Recognition'),rules:{cap:number(d.rules.cap,1,50,'weekly cap'),group:number(d.rules.group,1,5,'group points'),active:number(d.rules.active,0,5,'outdoor bonus')}}}
const ref=(houseId,area,id)=>doc(db,houses,houseId,area,id);
export async function register(email,password){const result=await createUserWithEmailAndPassword(auth,email.trim().toLowerCase(),password);return result.user}
export async function resendVerification(){if(!auth.currentUser)throw Error('Sign in first.');await sendEmailVerification(auth.currentUser)}
export async function confirmVerified(){const u=auth.currentUser;if(!u)throw Error('Sign in first.');await u.reload();await u.getIdToken(true);return u.emailVerified}
export const resetPassword=email=>sendPasswordResetEmail(auth,email.trim());
export async function readProfile(){const u=verified(),snapshot=await getDoc(doc(db,profiles,u.uid));return snapshot.exists()?snapshot.data():null}
export async function establishHouse(input,registeredName){const u=verified(),name=clean(registeredName,2,80,'Registered name'),h=doc(collection(db,houses));const batch=writeBatch(db);batch.set(h,{...settings(input),ownerUid:u.uid,members:{[u.uid]:name},createdAt:serverTimestamp()});batch.set(doc(db,profiles,u.uid),{houseId:h.id,registeredName:name,inviteCode:'',createdAt:serverTimestamp()});await batch.commit();return h.id}
export async function createInvitation(houseId,email,registeredName){verified();const token=Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join('');await setDoc(doc(db,invites,token),{houseId,email:clean(email,3,254,'Invite email').toLowerCase(),registeredName:clean(registeredName,2,80,'Registered name'),state:'open',createdAt:serverTimestamp(),expiresAt:Timestamp.fromMillis(Date.now()+6*86400000)});return token}
// The invite authorizes only a membership request; the Duke must approve separately.
export async function requestJoin(code){const u=verified();if(!/^[a-f0-9]{48}$/.test(code))throw Error('Invalid invitation. Open your private invitation link.');const r=doc(db,invites,code),snap=await getDoc(r);if(!snap.exists())throw Error('Invitation not available. Ask the Duke for a new link.');const i=snap.data();if(i.state!=='open'||i.email!==u.email||i.expiresAt.toMillis()<Date.now())throw Error('This invitation is unavailable for this account. Ask the Duke for a new link.');const b=writeBatch(db);b.set(doc(db,joins,u.uid),{houseId:i.houseId,email:i.email,registeredName:i.registeredName,inviteCode:code,state:'pending',createdAt:serverTimestamp()});b.update(r,{state:'claimed',claimedBy:u.uid,claimedAt:serverTimestamp()});await b.commit()}
export function watchJoin(next,error){const u=verified();return onSnapshot(doc(db,joins,u.uid),s=>next(s.exists()?{id:s.id,...s.data()}:null),error)}
export async function reviewJoin(houseId,uid,decision){const u=verified();if(!['approved','declined'].includes(decision))throw Error('Invalid membership decision.');const jref=doc(db,joins,uid),snapshot=await getDoc(jref);if(!snapshot.exists())throw Error('Membership request unavailable.');const j=snapshot.data();if(j.state!=='pending'||j.houseId!==houseId)throw Error('This request was already reviewed or is outside your house.');const b=writeBatch(db),iref=doc(db,invites,j.inviteCode);b.update(jref,{state:decision,reviewedBy:u.uid,reviewedAt:serverTimestamp()});if(decision==='approved'){b.set(doc(db,profiles,uid),{houseId:j.houseId,registeredName:j.registeredName,inviteCode:j.inviteCode,createdAt:serverTimestamp()});b.update(doc(db,houses,houseId),new FieldPath('members',uid),j.registeredName,'lastAdmissionUid',uid);b.update(iref,{state:'used',usedBy:uid,usedAt:serverTimestamp()})}else b.update(iref,{state:'revoked'});await b.commit()}
export async function revokeInvitation(code){verified();await updateDoc(doc(db,invites,code),{state:'revoked'})}
export async function updateSettings(houseId,input){verified();await updateDoc(doc(db,houses,houseId),settings(input))}
function date(s){if(!/^20\d{2}-\d{2}-\d{2}$/.test(s)||!Number.isFinite(Date.parse(s))||new Date(s+'T12:00:00Z').toISOString().slice(0,10)!==s)throw Error('Choose a valid calendar date.');return s}
function unique(x){if(!Array.isArray(x))throw Error('Choose participants.');return [...new Set(x)]}
export function prepareActivity(input,house){let participantUids=unique(input.participantUids),winnerUids=unique(input.winnerUids||[]),type=input.type;if(!['game','social','outdoors','fitness','project'].includes(type))throw Error('Choose activity type.');if(!participantUids.length||participantUids.some(id=>!Object.hasOwn(house.members,id)))throw Error('Choose actual registered participants.');let gameId=type==='game'?input.gameId:'',title=type==='game'?games[gameId]:clean(input.title,1,100,'Activity'),result=type==='game'?input.result:'friendly';if(!title)throw Error('Select an approved game.');if(!['friendly','win','draw'].includes(result))throw Error('Choose the result.');if(result!=='friendly'&&participantUids.length<2)throw Error('Competitive games require two registered participants.');if(result==='win'&&(!winnerUids.length||winnerUids.length>=participantUids.length||winnerUids.some(id=>!participantUids.includes(id))))throw Error('Choose winner and other player.');if(result!=='win')winnerUids=[];let activityDate=date(input.activityDate),minutes=number(input.minutes,1,1440,'minutes'),companion=!!input.companion,contribution=!!input.contribution,initiativeId=String(input.initiativeId||''),contributionNotes=contribution?clean(input.contributionNotes,1,300,'Contribution'):'';if(contribution&&(type!=='project'||participantUids.length!==1||!initiativeId||companion))throw Error('Independent project contributions need one member and an approved initiative.');if(!contribution&&type!=='fitness'&&participantUids.length+Number(companion)<2)throw Error('Choose another participant or companion.');if(!input.intentional)throw Error('Confirm the activity was intentional.');return {type,title,gameId,activityDate,minutes,participantUids,winnerUids,result,companion,initiativeId,contribution,contributionNotes,intentional:true}}
export async function submitActivity(houseId,input,house){const u=verified(),r=doc(collection(db,houses,houseId,'activities'));const d=prepareActivity(input,house);await setDoc(r,{...d,authorUid:u.uid,status:'pending',submittedAt:serverTimestamp()});return r.id}
async function submit(houseId,area,data){const u=verified(),r=doc(collection(db,houses,houseId,area));await setDoc(r,{...data,authorUid:u.uid,status:'pending',submittedAt:serverTimestamp()});return r.id}
export const proposeChallenge=(houseId,d)=>submit(houseId,'challenges',{title:clean(d.title,1,100,'Title'),description:clean(d.description,1,500,'Description'),period:d.period,startDate:date(d.startDate),endDate:date(d.endDate),allowSolo:!!d.allowSolo,bonus:0});
export const submitPetition=(houseId,d)=>submit(houseId,'petitions',{type:clean(d.type,1,60,'Petition type'),text:clean(d.text,1,1000,'Petition'),shareConsent:!!d.shareConsent});
export const nominate=(houseId,d)=>submit(houseId,'nominations',{nomineeUid:d.nomineeUid,reason:clean(d.reason,1,1000,'Reason')});
export async function saveMemory(houseId,d){const u=verified(),r=doc(collection(db,houses,houseId,'memories'));await setDoc(r,{authorUid:u.uid,title:clean(d.title,1,100,'Memory title'),text:clean(d.text,1,2000,'Memory'),createdAt:serverTimestamp()});return r.id}
export async function review(houseId,area,id,status,extras={}){const u=verified(),allowed={activities:['approved','declined'],challenges:['approved','declined'],nominations:['awarded','declined'],petitions:['acknowledged']};if(!allowed[area]?.includes(status))throw Error('Invalid review action.');const patch={status,reviewedBy:u.uid,reviewedAt:serverTimestamp()};if(area==='challenges'){patch.bonus=number(extras.bonus??0,0,3,'initiative bonus');patch.allowSolo=!!extras.allowSolo}await updateDoc(ref(houseId,area,id),patch)}
// Read only the current house, not the legacy public directory. Non-admin petitions use an author-filtered query.
export function watchHouse(houseId,onChange,onError){const u=verified();let stops=[],records={},disposed=false,role;const emit=()=>{if(!disposed&&records.house)onChange({...records,isAdmin:role===true})};const error=e=>{if(!disposed)onError(e)};const houseStop=onSnapshot(doc(db,houses,houseId),snap=>{if(!snap.exists()){error(Error('House unavailable.'));return}const h=snap.data();records.house={id:snap.id,...h};const admin=h.ownerUid===u.uid;if(role===undefined||admin!==role){stops.forEach(x=>x());stops=[];role=admin;for(const area of ['activities','challenges','nominations','memories','petitions']){const c=collection(db,houses,houseId,area),source=area==='petitions'&&!admin?query(c,where('authorUid','==',u.uid)):c;stops.push(onSnapshot(source,s=>{records[area]=s.docs.map(d=>({id:d.id,...d.data()}));emit()},error))}if(admin){for(const [area,path] of [['joins',joins],['invites',invites]])stops.push(onSnapshot(query(collection(db,path),where('houseId','==',houseId)),s=>{records[area]=s.docs.map(d=>({id:d.id,...d.data()}));emit()},error))}else{delete records.joins;delete records.invites}}emit()},error);return ()=>{disposed=true;houseStop();stops.forEach(x=>x())}}
