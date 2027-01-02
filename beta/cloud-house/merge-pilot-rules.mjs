// Merge candidate for an invitation-only House of McAdams pilot.
// This script writes a candidate file, never deploys it.
import {readFile,writeFile} from 'node:fs/promises';
import {admissionRules} from './admission-rules.mjs';
export function mergePilotRules(legacy,staged){
 const prefix=' match /databases/{database}/documents {';
 const start=staged.indexOf(prefix);
 if(start<0||!staged.trimEnd().endsWith('}\n }\n}'))throw Error('Unexpected staged rules wrapper.');
 let inner=staged.slice(start+prefix.length).trimEnd();
 const wrapperEnd=inner.lastIndexOf('\n }\n}');
 if(wrapperEnd<0)throw Error('Missing closing wrapper.');
 inner=inner.slice(0,wrapperEnd);
 const gate='allow create: if v2Signed() && !exists(v2Profile(request.auth.uid))';
 if(inner.split(gate).length!==2)throw Error('Expected one house creation gate.');
 inner=inner.replace(gate,'allow create: if owner() && v2Signed() && !exists(v2Profile(request.auth.uid))');
 const end=legacy.lastIndexOf('\n  }\n}');
 if(end<0)throw Error('Unexpected legacy rules wrapper.');
 const prefixNote='\n    // Invitation-only McAdams pilot; only the established Duke may create a house.\n';
 const previous=prefixNote+inner+'\n';
 const signed='function v2Signed() { return request.auth != null && request.auth.token.email_verified == true; }';
 if(inner.split(signed).length!==2)throw Error('Expected exactly one V2 sign-in guard.');
 const insertion=prefixNote+inner.replace(signed,'function v2Signed() { return owner() || (request.auth != null && request.auth.token.email_verified == true); }')+'\n';
 if(legacy.includes('blarneyV2Houses')){
   if(legacy.includes('function v2Join(uid)'))return admissionRules(legacy);
   const before=legacy.slice(0,end);
   if(before.endsWith(insertion))return admissionRules(legacy);
   if(!before.endsWith(previous))throw Error('V2 rules differ from the tested pilot block; inspect before merging.');
   return admissionRules(before.slice(0,-previous.length)+insertion+legacy.slice(end));
 }
 return admissionRules(legacy.slice(0,end)+insertion+legacy.slice(end));
}
if(process.argv[1]&&process.argv[1].endsWith('merge-pilot-rules.mjs')){
 const [legacy,staged]=await Promise.all([readFile(new URL('../../firestore.rules',import.meta.url),'utf8'),readFile(new URL('./firestore.rules',import.meta.url),'utf8')]);
 await writeFile(process.argv[2]||'firestore.private-pilot.candidate.rules',mergePilotRules(legacy,staged));
}
