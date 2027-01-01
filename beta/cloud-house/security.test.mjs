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
