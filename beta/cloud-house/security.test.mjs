// Run against a local Firestore emulator only: node --test security.test.mjs
import { initializeTestEnvironment,assertSucceeds,assertFails } from '@firebase/rules-unit-testing';
import { doc,getDoc,setDoc,updateDoc,writeBatch,serverTimestamp,Timestamp,FieldPath,collection,getDocs,query,where } from 'firebase/firestore';
import { readFile } from 'node:fs/promises';
import { test,before,after } from 'node:test';
const pid='demo-blarney-private-houses';
let env,owner,member,other,outsider,houseId='family-a',code='a'.repeat(48);
const h=(db,id=houseId)=>doc(db,'blarneyV2Houses',id);
const p=(db,uid)=>doc(db,'blarneyV2Profiles',uid);
const inv=(db,c=code)=>doc(db,'blarneyV2Invites',c);
const rec=(db,kind,id='record-a',house=houseId)=>doc(db,'blarneyV2Houses',house,kind,id);
const config={name:'Test House',tradition:'Game night',template:'together',reward:'',rules:{cap:10,group:2,active:1}};
const activity={authorUid:'member',type:'game',title:'American darts',gameId:'american-darts',activityDate:'2027-01-01',minutes:20,participantUids:['owner','member'],winnerUids:['member'],result:'win',companion:false,intentional:true,status:'pending',initiativeId:'',contribution:false,contributionNotes:''};
before(async()=>{
 env=await initializeTestEnvironment({projectId:pid,firestore:{rules:await readFile(new URL('./firestore.rules',import.meta.url),'utf8')}});
 await env.clearFirestore();
 owner=env.authenticatedContext('owner',{email:'owner@example.test',email_verified:true}).firestore();
 member=env.authenticatedContext('member',{email:'member@example.test',email_verified:true}).firestore();
 other=env.authenticatedContext('other',{email:'other@example.test',email_verified:true}).firestore();
 outsider=env.unauthenticatedContext().firestore();
});
after(async()=>{await env?.cleanup()});
test('owner creates house and profile atomically; strangers cannot read it',async()=>{
 const b=writeBatch(owner);b.set(h(owner),{...config,ownerUid:'owner',members:{owner:'Owner Full Name'},createdAt:serverTimestamp()});b.set(p(owner,'owner'),{houseId,registeredName:'Owner Full Name',inviteCode:'',createdAt:serverTimestamp()});await assertSucceeds(b.commit());
 await assertSucceeds(getDoc(h(owner)));await assertFails(getDoc(h(member)));await assertFails(getDoc(h(outsider)));await assertFails(getDoc(p(other,'owner')));
});
test('email-bound invitation; membership and use consumption are atomic',async()=>{
 const data={houseId,email:'member@example.test',registeredName:'Member Full Name',state:'open',createdAt:serverTimestamp(),expiresAt:Timestamp.fromMillis(Date.now()+86400000)};
 await assertFails(setDoc(inv(member),data));await assertSucceeds(setDoc(inv(owner),data));await assertFails(getDoc(inv(other)));await assertSucceeds(getDoc(inv(member)));
 await assertFails(setDoc(p(member,'member'),{houseId,registeredName:'Member Full Name',inviteCode:code,createdAt:serverTimestamp()}));
 const b=writeBatch(member);b.set(p(member,'member'),{houseId,registeredName:'Member Full Name',inviteCode:code,createdAt:serverTimestamp()});b.update(h(member),new FieldPath('members','member'),'Member Full Name');b.update(inv(member),{state:'used',usedBy:'member',usedAt:serverTimestamp()});await assertSucceeds(b.commit());await assertSucceeds(getDoc(h(member)));await assertFails(updateDoc(h(member),{ownerUid:'member'}));await assertFails(updateDoc(h(member),{name:'Hijacked'}));await assertFails(updateDoc(inv(member),{state:'used',usedBy:'member',usedAt:serverTimestamp()}));
});
test('member can submit canonical activity but cannot approve or add strangers',async()=>{
 await assertSucceeds(setDoc(rec(member,'activities'),{...activity,submittedAt:serverTimestamp()}));
 await assertFails(setDoc(rec(member,'activities','fake'),{...activity,title:'DARTS VARIANT',submittedAt:serverTimestamp()}));
 await assertFails(setDoc(rec(member,'activities','cross-house'),{...activity,participantUids:['member','other'],submittedAt:serverTimestamp()}));
 await assertFails(setDoc(rec(member,'activities','preapproved'),{...activity,status:'approved',submittedAt:serverTimestamp()}));
 await assertFails(updateDoc(rec(member,'activities'),{status:'approved',reviewedBy:'member',reviewedAt:serverTimestamp()}));
 await assertSucceeds(updateDoc(rec(owner,'activities'),{status:'approved',reviewedBy:'owner',reviewedAt:serverTimestamp()}));
 await assertFails(updateDoc(rec(owner,'activities'),{minutes:1000}));await assertFails(getDoc(rec(other,'activities')));await assertFails(getDoc(rec(outsider,'activities')));
});
test('private petitions: author and administrator only; no public reads',async()=>{
 const d={authorUid:'owner',type:'support',text:'Private family request',shareConsent:false,status:'pending',submittedAt:serverTimestamp()};
 await assertSucceeds(setDoc(rec(owner,'petitions'),d));
 await assertSucceeds(getDoc(rec(owner,'petitions')));await assertFails(getDoc(rec(member,'petitions')));await assertFails(getDocs(collection(member,'blarneyV2Houses',houseId,'petitions')));
 await assertSucceeds(getDocs(query(collection(member,'blarneyV2Houses',houseId,'petitions'),where('authorUid','==','member'))));
});

test('a verified second house cannot read or write any other house data',async()=>{
 const b=writeBatch(other);b.set(h(other,'family-b'),{...config,name:'Second House',ownerUid:'other',members:{other:'Other Full Name'},createdAt:serverTimestamp()});
 b.set(p(other,'other'),{houseId:'family-b',registeredName:'Other Full Name',inviteCode:'',createdAt:serverTimestamp()});await assertSucceeds(b.commit());
 await assertSucceeds(getDoc(h(other,'family-b')));await assertFails(getDoc(h(owner,'family-b')));await assertFails(getDoc(h(other)));
 for(const area of ['activities','challenges','nominations','memories','petitions']){
   await assertFails(getDocs(collection(other,'blarneyV2Houses',houseId,area)));
   await assertFails(getDocs(collection(owner,'blarneyV2Houses','family-b',area)));
 }
 await assertFails(setDoc(rec(other,'activities','cross-write'),{...activity,authorUid:'other',participantUids:['other'],winnerUids:[],result:'friendly',type:'fitness',title:'Walk',gameId:'',submittedAt:serverTimestamp()}));
});
test('unverified account and incomplete or expired invitation cannot create access',async()=>{
 const db=env.authenticatedContext('unverified',{email:'unverified@example.test',email_verified:false}).firestore();
 const batch=writeBatch(db);
 batch.set(h(db,'unverified-house'),{...config,ownerUid:'unverified',members:{unverified:'Unverified Full Name'},createdAt:serverTimestamp()});
 batch.set(p(db,'unverified'),{houseId:'unverified-house',registeredName:'Unverified Full Name',inviteCode:'',createdAt:serverTimestamp()});
 await assertFails(batch.commit());await assertFails(getDoc(h(db)));
 const expiredCode='e'.repeat(48),expiredEmail='expired@example.test';
 await assertFails(setDoc(inv(owner,expiredCode),{houseId,email:expiredEmail,registeredName:'Expired Member',state:'open',createdAt:serverTimestamp(),expiresAt:Timestamp.fromMillis(Date.now()-60000)}));
 await env.withSecurityRulesDisabled(async ctx=>{
   await setDoc(inv(ctx.firestore(),expiredCode),{houseId,email:expiredEmail,registeredName:'Expired Member',state:'open',createdAt:Timestamp.fromMillis(Date.now()-120000),expiresAt:Timestamp.fromMillis(Date.now()-60000)});
 });
 const stale=env.authenticatedContext('expired',{email:expiredEmail,email_verified:true}).firestore();
 const redeem=writeBatch(stale);redeem.set(p(stale,'expired'),{houseId,registeredName:'Expired Member',inviteCode:expiredCode,createdAt:serverTimestamp()});
 redeem.update(h(stale),new FieldPath('members','expired'),'Expired Member');redeem.update(inv(stale,expiredCode),{state:'used',usedBy:'expired',usedAt:serverTimestamp()});
 await assertFails(redeem.commit());await assertFails(getDoc(h(stale)));
});
test('challenge, nomination and memory permissions use the house boundary',async()=>{
 const challenge={authorUid:'member',title:'Sunday game',description:'Play together',period:'weekly',startDate:'2027-01-01',endDate:'2027-01-07',allowSolo:false,bonus:0,status:'pending',submittedAt:serverTimestamp()};
 await assertSucceeds(setDoc(rec(member,'challenges','challenge'),challenge));
 await assertFails(updateDoc(rec(member,'challenges','challenge'),{status:'approved',reviewedBy:'member',reviewedAt:serverTimestamp(),bonus:2,allowSolo:false}));
 await assertSucceeds(updateDoc(rec(owner,'challenges','challenge'),{status:'approved',reviewedBy:'owner',reviewedAt:serverTimestamp(),bonus:2,allowSolo:false}));
 await assertFails(getDoc(rec(other,'challenges','challenge')));
 const nomination={authorUid:'member',nomineeUid:'owner',reason:'Helped the family',status:'pending',submittedAt:serverTimestamp()};
 await assertSucceeds(setDoc(rec(member,'nominations','nomination'),nomination));
 await assertFails(setDoc(rec(member,'nominations','self'),{...nomination,nomineeUid:'member'}));
 await assertFails(updateDoc(rec(member,'nominations','nomination'),{status:'awarded',reviewedBy:'member',reviewedAt:serverTimestamp()}));
 await assertSucceeds(updateDoc(rec(owner,'nominations','nomination'),{status:'awarded',reviewedBy:'owner',reviewedAt:serverTimestamp()}));
 await assertSucceeds(setDoc(rec(member,'memories','memory'),{authorUid:'member',title:'Game night',text:'We played darts together.',createdAt:serverTimestamp()}));
 await assertSucceeds(getDoc(rec(owner,'memories','memory')));await assertFails(getDoc(rec(other,'memories','memory')));
});
