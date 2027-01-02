// Test the actual merged invitation-only pilot policy on an emulator.
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, writeBatch, serverTimestamp, Timestamp, FieldPath, collection, getDocs, query, where } from 'firebase/firestore';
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
 relative=env.authenticatedContext(member,{email:'invited@example.test',email_verified:false}).firestore();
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
const jp=(db,uid=member)=>doc(db,'blarneyV2JoinRequests',uid);
function claim(db,uid=member,c=code,email='invited@example.test',registeredName='Invited Full Name'){
 const b=writeBatch(db);b.set(jp(db,uid),{houseId:house,email,registeredName,inviteCode:c,state:'pending',createdAt:serverTimestamp()});b.update(doc(db,'blarneyV2Invites',c),{state:'claimed',claimedBy:uid,claimedAt:serverTimestamp()});return b.commit();
}
function approve(db,uid=member,c=code,registeredName='Invited Full Name',reviewer=founder){
 const b=writeBatch(db);b.set(pp(db,uid),{houseId:house,registeredName,inviteCode:c,createdAt:serverTimestamp()});
 b.update(hp(db),new FieldPath('members',uid),registeredName,'lastAdmissionUid',uid);
 b.update(doc(db,'blarneyV2Invites',c),{state:'used',usedBy:uid,usedAt:serverTimestamp()});
 b.update(jp(db,uid),{state:'approved',reviewedBy:reviewer,reviewedAt:serverTimestamp()});return b.commit();
}
test('one-use private link and password allow a request, but not membership or private reads until the Duke approves',async()=>{
 await assertSucceeds(setDoc(invite(duke),{houseId:house,email:'invited@example.test',registeredName:'Invited Full Name',state:'open',createdAt:serverTimestamp(),expiresAt:Timestamp.fromMillis(Date.now()+86400000)}));
 await assertFails(getDoc(invite(stranger)));await assertFails(getDocs(collection(relative,'blarneyV2Invites')));
 await assertFails(claim(stranger,'stranger',code,'stranger@example.test'));
 await assertFails(setDoc(jp(relative),{houseId:house,email:'invited@example.test',registeredName:'Invited Full Name',inviteCode:code,state:'pending',createdAt:serverTimestamp()}));
 await assertFails(getDoc(hp(relative)));await assertFails(getDoc(jp(stranger)));
 await assertSucceeds(claim(relative));await assertSucceeds(getDoc(jp(relative)));
 await assertFails(getDoc(hp(relative)));await assertFails(getDocs(collection(relative,'blarneyV2Houses',house,'activities')));
 await assertFails(getDocs(collection(relative,'blarneyV2JoinRequests')));
 await assertFails(approve(relative,member,code,'Invited Full Name',member));
 const duplicate=env.authenticatedContext('duplicate',{email:'invited@example.test',email_verified:false}).firestore();
 await assertFails(claim(duplicate,'duplicate'));await assertFails(approve(duke,member,code,'Wrong Name'));
 await assertFails(updateDoc(hp(duke),new FieldPath('members','intruder'),'Intruder','lastAdmissionUid','intruder'));
 await assertSucceeds(getDoc(jp(duke)));
 await assertSucceeds(getDocs(query(collection(duke,'blarneyV2JoinRequests'),where('houseId','==',house))));
 await assertSucceeds(getDocs(query(collection(duke,'blarneyV2Invites'),where('houseId','==',house))));
 await assertFails(getDocs(query(collection(relative,'blarneyV2JoinRequests'),where('houseId','==',house))));
 await assertFails(getDocs(query(collection(stranger,'blarneyV2Invites'),where('houseId','==',house))));
 await assertFails(getDocs(collection(duke,'blarneyV2Invites')));
 await assertFails(getDocs(collection(duke,'blarneyV2JoinRequests')));
 await assertSucceeds(approve(duke));
 await assertSucceeds(getDoc(hp(relative)));await assertSucceeds(getDoc(pp(relative,member)));await assertFails(getDoc(hp(stranger)));
 const activity=db=>doc(db,'blarneyV2Houses',house,'activities','fitness');
 const event={authorUid:member,type:'fitness',title:'Walk',gameId:'',activityDate:'2027-01-01',minutes:20,participantUids:[member,founder],winnerUids:[],result:'friendly',companion:false,intentional:true,status:'pending',initiativeId:'',contribution:false,contributionNotes:'',submittedAt:serverTimestamp()};
 await assertSucceeds(setDoc(activity(relative),event));await assertSucceeds(getDoc(activity(duke)));await assertFails(getDoc(activity(stranger)));await assertFails(getDoc(activity(anon)));
 await assertFails(updateDoc(activity(relative),{status:'approved',reviewedBy:member,reviewedAt:serverTimestamp()}));await assertSucceeds(updateDoc(activity(duke),{status:'approved',reviewedBy:founder,reviewedAt:serverTimestamp()}));await assertSucceeds(getDoc(activity(relative)));
});
test('declining locks the invitation and preserves privacy; expired links cannot be claimed',async()=>{
 const uid='other-relative',email='other@example.test',other=env.authenticatedContext(uid,{email,email_verified:false}).firestore(),c='c'.repeat(48),expired='d'.repeat(48);
 const make=(token,expiresAt)=>({houseId:house,email,registeredName:'Other Relative',state:'open',createdAt:serverTimestamp(),expiresAt:Timestamp.fromMillis(expiresAt)});
 await assertSucceeds(setDoc(doc(duke,'blarneyV2Invites',c),make(c,Date.now()+86400000)));
 await assertSucceeds(claim(other,uid,c,email,'Other Relative'));
 const b=writeBatch(duke);b.update(jp(duke,uid),{state:'declined',reviewedBy:founder,reviewedAt:serverTimestamp()});b.update(doc(duke,'blarneyV2Invites',c),{state:'revoked'});await assertSucceeds(b.commit());
 await assertFails(getDoc(hp(other)));await assertFails(approve(duke,uid,c,'Other Relative'));await assertFails(claim(other,uid,c,email,'Other Relative'));
 await env.withSecurityRulesDisabled(async ctx=>setDoc(doc(ctx.firestore(),'blarneyV2Invites',expired),{...make(expired,Date.now()-10000),createdAt:Timestamp.fromMillis(Date.now()-20000)}));
 await assertFails(claim(other,uid,expired,email,'Other Relative'));
});
test('merged rules retain legacy owner access and public roster reads',async()=>{
 await assertSucceeds(getDocs(collection(anon,'ledgerRoster')));
 await assertSucceeds(getDocs(collection(duke,'members')));
 await assertFails(getDocs(collection(stranger,'members')));
});
