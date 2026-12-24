import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getFirestore,doc,getDoc,setDoc,onSnapshot,serverTimestamp,collection,addDoc,getDocs} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import {getAuth,signInWithEmailAndPassword,onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
const app=initializeApp({apiKey:"AIzaSyCQq6UNr0d_MVB57l0QDEfAFu3HjhKD0_s",authDomain:"mcadams-irish-pub.firebaseapp.com",projectId:"mcadams-irish-pub",storageBucket:"mcadams-irish-pub.firebasestorage.app",messagingSenderId:"686656228586",appId:"1:686656228586:web:adebebf674ff862c78db93"});
const db=getFirestore(app);
export const auth=getAuth(app);
export const isOwner=u=>u?.uid==="C7NQ7PWplzZk0VztDwwQjx33Thr2";
export const login=(email,password)=>signInWithEmailAndPassword(auth,email,password);
export const logout=()=>signOut(auth);
export const observeAuth=fn=>onAuthStateChanged(auth,fn);
const ref=section=>doc(db,'menu',section);
export const readMenu=async section=>{const s=await getDoc(ref(section));return s.exists()?s.data():null};
export const watchMenu=(section,fn,err)=>onSnapshot(ref(section),s=>fn(s.exists()?s.data():null),err);
export const publishMenu=(section,items)=>{if(!isOwner(auth.currentUser))throw Error('Owner sign-in required');return setDoc(ref(section),{items,updatedAt:serverTimestamp()})};

export const signDigitalBook=async name=>{
 const clean=String(name).trim();
 if(clean.length<2||clean.length>80)throw Error('Invalid name');
 return addDoc(collection(db,'bookSignatures'),{name:clean,status:'probationary',accepted:true,createdAt:serverTimestamp()});
};
export const readBookSignatures=async()=>{
 if(!isOwner(auth.currentUser))throw Error('Owner sign-in required');
 const snap=await getDocs(collection(db,'bookSignatures'));
 return snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));
};
export const confirmPhysicalSignature=async id=>{
 if(!isOwner(auth.currentUser))throw Error('Owner sign-in required');
 return setDoc(doc(db,'bookSignatures',id),{status:'full',physicalSignedAt:serverTimestamp()},{merge:true});
};
