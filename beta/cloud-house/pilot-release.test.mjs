// Test the actual merged invitation-only pilot policy on an emulator.
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, writeBatch, serverTimestamp, Timestamp, FieldPath, collection, getDocs } from 'firebase/firestore';
import { readFile } from 'node:fs/promises';
import { test,before,after } from 'node:test';
import { mergePilotRules } from './merge-pilot-rules.mjs';
const founder='C7NQ7PWplzZk0VztDwwQjx33Thr2', house='pilot-house', code='b'.repeat(48), member='invited-member';
const config={name:'House of McAdams',tradition:'Make time for each other',template:'together',reward:'',rules:{cap:10,group:2,active:1}};
const hp=(db,id=house)=>doc(db,'blarneyV2Houses',id), pp=(db,uid)=>doc(db,'blarneyV2Profiles',uid), invite=db=>doc(db,'blarneyV2Invites',code);
let env,duke,relative,stranger,anon;
before(async()=>{
 const [legacy,staged]=await Promise.all([readFile(new URL('../../firestore.rules',import.meta.url),'utf8'),readFile(new URL('./firestore.rules',import.meta.url),'utf8')]);
 env=await initializeTestEnvironment({projectId:'demo-blarney-private-houses',firestore:{rules:mergePilotRules(legacy,staged)}});
 await env.clearFirestore();
 duke=env.authenticatedContext(founder,{email:'duke@example.test',email_verified:false}).firestore();
 relative=env.authenticatedContext(member,{email:'invited@example.test',email_verified:true}).firestore();
 stranger=env.authenticatedContext('stranger',{email:'stranger@example.test',email_verified:true}).firestore();
 anon=env.unauthenticatedContext().firestore();
});
after(async()=>{await env?.cleanup()});
function create(db,uid,id,name){const b=writeBatch(db);b.set(hp(db,id),{...config,ownerUid:uid,members:{[uid]:name},createdAt:serverTimestamp()});b.set(pp(db,uid),{houseId:id,registeredName:name,inviteCode:'',createdAt:serverTimestamp()});return b.commit()}
test('only existing authenticated Duke can establish pilot even without email verification; no public reads or secondary house',async()=>{
 await assertFails(create(stranger,'stranger','unapproved-house','Stranger'));
 await assertSucceeds(create(duke,founder,house,'Duke'));
 await assertFails(create(duke,founder,'duplicate-house','Duke'));
 await assertFails(getDoc(hp(anon)));await assertFails(getDoc(hp(relative)));await assertFails(getDocs(collection(stranger,'blarneyV2Houses')));
});
test('invited verified member joins the founder house and submits one record; unrelated users denied',async()=>{
 await assertSucceeds(setDoc(invite(duke),{houseId:house,email:'invited@example.test',registeredName:'Invited Full Name',state:'open',createdAt:serverTimestamp(),expiresAt:Timestamp.fromMillis(Date.now()+86400000)}));
 await assertFails(getDoc(invite(stranger)));
 const unverifiedRelative=env.authenticatedContext('unverified-relative',{email:'invited@example.test',email_verified:false}).firestore();
 await assertFails(getDoc(invite(unverifiedRelative)));await assertFails(getDoc(hp(unverifiedRelative)));
 const b=writeBatch(relative);b.set(pp(relative,member),{houseId:house,registeredName:'Invited Full Name',inviteCode:code,createdAt:serverTimestamp()});b.update(hp(relative),new FieldPath('members',member),'Invited Full Name');b.update(invite(relative),{state:'used',usedBy:member,usedAt:serverTimestamp()});await assertSucceeds(b.commit());
 const activity=db=>doc(db,'blarneyV2Houses',house,'activities','fitness');
 const event={authorUid:member,type:'fitness',title:'Walk',gameId:'',activityDate:'2027-01-01',minutes:20,participantUids:[member,founder],winnerUids:[],result:'friendly',companion:false,intentional:true,status:'pending',initiativeId:'',contribution:false,contributionNotes:'',submittedAt:serverTimestamp()};
 await assertSucceeds(setDoc(activity(relative),event));await assertSucceeds(getDoc(activity(duke)));await assertFails(getDoc(activity(stranger)));await assertFails(getDoc(activity(anon)));
 await assertFails(updateDoc(activity(relative),{status:'approved',reviewedBy:member,reviewedAt:serverTimestamp()}));await assertSucceeds(updateDoc(activity(duke),{status:'approved',reviewedBy:founder,reviewedAt:serverTimestamp()}));await assertSucceeds(getDoc(activity(relative)));
});
test('merged rules retain legacy owner access and public roster reads',async()=>{
 await assertSucceeds(getDocs(collection(anon,'ledgerRoster')));
 await assertSucceeds(getDocs(collection(duke,'members')));
 await assertFails(getDocs(collection(stranger,'members')));
});
