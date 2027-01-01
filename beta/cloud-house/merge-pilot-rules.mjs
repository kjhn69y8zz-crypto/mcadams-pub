// Merge candidate for an invitation-only House of McAdams pilot.
// This script writes a candidate file, never deploys it.
import {readFile,writeFile} from 'node:fs/promises';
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
 const insertion='\n    // Invitation-only McAdams pilot; only the established Duke may create a house.\n'+inner+'\n';
 if(legacy.includes('blarneyV2Houses')){if(!legacy.slice(0,end).endsWith(insertion))throw Error('V2 rules differ from the tested pilot block; inspect before merging.');return legacy;}
 return legacy.slice(0,end)+insertion+legacy.slice(end);
}
if(process.argv[1]&&process.argv[1].endsWith('merge-pilot-rules.mjs')){
 const [legacy,staged]=await Promise.all([readFile(new URL('../../firestore.rules',import.meta.url),'utf8'),readFile(new URL('./firestore.rules',import.meta.url),'utf8')]);
 await writeFile(process.argv[2]||'firestore.private-pilot.candidate.rules',mergePilotRules(legacy,staged));
}
