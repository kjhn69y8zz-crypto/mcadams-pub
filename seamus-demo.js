/* Guest-only, in-memory demonstration. No authentication, storage, AI calls or official score writes. */
function seamusDemoPage(options={}) {
  const content=options.container||document.querySelector('#content');
  const scenarios = {
    submit: {
      label: 'Submit a game', title: 'Report your own game',
      fields: '',
      prompt: '“Let’s have your own result, then. Tell me the game, who played, and who won.”'
    },
    darts: {
      label: 'Pub game', title: 'A game of darts',
      fields: '<label for="sd-winner">Who won the game?</label><select id="sd-winner"><option value="Nora">Nora beat Finn</option><option value="Finn">Finn beat Nora</option></select><label class="sd-check"><input id="sd-ratified" type="checkbox" checked> The game is ratified for the season</label>',
      prompt: '“A fine game, no doubt. Who won? One honest report will do.”'
    },
    tabletop: {
      label: 'Tabletop', title: 'Three-player Trivial Pursuit',
      fields: '<p>Sample finish: <strong>Nora first, Casey second, Finn third.</strong></p><label class="sd-check"><input id="sd-ratified" type="checkbox" checked> The game is ratified for the season</label>',
      prompt: '“There can be only one winner, but second place deserves its due.”'
    },
    fitness: {
      label: 'Fitness', title: 'Log a fitness activity',
      fields: '',
      prompt: '“A bit of movement does the soul good. Twenty minutes of walking counts just as surely as a workout.”'
    },
    outdoors: {
      label: 'Adventure / Outdoors', title: 'Log time in nature',
      fields: '',
      prompt: '“Fresh air and good company. No need to race anyone; tell me how you spent your time outdoors.”'
    },
    social: {
      label: 'Social fellowship', title: 'The Good Craic · log a gathering', fields: '',
      prompt: '“A good gathering is a victory for everyone. Who brought the company together?”'
    },
    fishing: {
      label: 'Fishing', title: 'Fishing · report a bass catch',
      fields: '',
      prompt: '“The fish grows with every telling, does it? A proper photograph and measurement, please.”'
    },
    newgame: {
      label: 'New game', title: 'An unratified game',
      fields: '<p>Sample claim: Nora beat Finn at a new game that the Duke has not ratified.</p>',
      prompt: '“An excellent pastime, perhaps. But has it been ratified?”'
    }
  };
  const records = new Map();
  let active = 'submit';
  content.innerHTML =
    '<article class="pub-article sd-page"><a class="back-link" href="#blarney">← The Blarney Games</a>' +
    '<div class="sd-intro"><img class="sd-portrait" src="seamus-vintage.png" alt="Old-time photographic portrait of Séamus O’Rules with his ledger" onerror="this.hidden=true">'+
    '<div><p class="feature-kicker">GUEST PREVIEW · PRACTICE ONLY</p><h2>At Séamus’s table</h2><p class="sd-intro-quote">“Now then. Tell me what happened, and I’ll tell you what counts.”</p><p>Submit a practice game, gathering, fitness or outdoor activity. One signed participant reports the event for everyone. Séamus will record it once, subject to the Duke’s ruling.</p><p class="sd-small">Practice only: the public roster contains fictional signatories. Use only fictional guest names and example emails. No email is sent, saved permanently or added to official records.</p></div></div>'+
    '<section class="sd-panel" aria-labelledby="sd-select-title"><h3 id="sd-select-title">Choose a claim</h3><div class="sd-choices" role="group" aria-label="Practice submissions and sample claims"></div>'+
    '<div class="sd-claim"><h4 id="sd-claim-title"></h4><p class="sd-keeper" id="sd-prompt"></p><form id="sd-form"><div id="sd-fields"></div><button class="sd-primary" type="submit">Ask Séamus to rule</button></form></div>'+
    '<div id="sd-verdict" class="sd-verdict" role="status" aria-live="polite"><p>Choose your details, then ask Séamus to rule.</p></div></section>'+
    '<section class="sd-panel sd-ledger" aria-labelledby="sd-ledger-title"><div class="sd-ledger-head"><h3 id="sd-ledger-title">The practice ledger</h3><button type="button" id="sd-reset">Clear practice ledger</button></div><p class="sd-small">This is a session-only demonstration of the Blarney Ledger. Friendly, pending and simulated official games are visible; practice-only results are excluded. No official scores or emails are sent.</p><div id="sd-records"></div><h4>Player records</h4><p class="sd-small">Recorded games, fishing catch records and participation totals. No wins or losses for Fitness, Adventure or Social Fellowship.</p><div id="sd-stats"></div></section>'+
    '<p class="sd-small">The Duke of Blarney has the final ruling, after consulting the Esteemed Council of Blarney. Official weighting is still being finalized.</p><p><a class="pill" href="#blarney">Return to the Blarney Games</a></p></article>';
  const $ = s => content.querySelector(s);
  const picks = $('.sd-choices');
  const verdict = $('#sd-verdict');
  function showScenario(key) {
    active = key;
    const s = scenarios[key];
    [...picks.querySelectorAll('button')].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.scenario===(key==='fishing'?'submit':key))));
    $('#sd-claim-title').textContent = s.title;
    $('#sd-prompt').textContent = s.prompt;
    $('#sd-fields').innerHTML = s.fields;
    $('#sd-form .sd-primary').textContent = key==='submit'?'Submit game to Séamus':key==='fitness'||key==='outdoors'||key==='social'?'Log activity with Séamus':key==='fishing'?'Record catch with Séamus':'Ask Séamus to rule';
    if (key==='submit') initPracticeFields();
    if(key==='fitness'||key==='outdoors')initActivityFields(key);
    if(key==='fishing')initFishingFields();
    if(key==='social')initSocialFields();
    verdict.className = 'sd-verdict';
    verdict.innerHTML = key==='submit'?'<p>Enter a completed game and submit it for review.</p>':'<p>Choose your details, then ask Séamus to rule.</p>';
  }
  for (const [key,s] of Object.entries(scenarios)) {
    if(key==='fishing')continue;
    const b = document.createElement('button');b.type='button';b.dataset.scenario=key;b.textContent=s.label;b.setAttribute('aria-pressed','false');
    b.addEventListener('click',()=>showScenario(key));picks.append(b);
  }
  function renderLedger() {
    const list = $('#sd-records');
    list.replaceChildren();const tally=new Map();
    for(const r of records.values())if(r.confirmed&&r.players)for(const p of r.players){if(!p.member)continue;const key=JSON.stringify([p.name,r.gameKey]);const t=tally.get(key)||{name:p.name,game:r.gameKey,played:0,wins:0};t.played++;if(p.group===0)t.wins++;tally.set(key,t)}
    const stats=$('#sd-stats');stats.replaceChildren();for(const t of tally.values()){const p=document.createElement('p');p.textContent=t.name+' · '+t.game+' · '+t.played+' played · '+t.wins+' wins · '+Math.round(100*t.wins/t.played)+'% win rate';stats.append(p)}const activityTotals=new Map(),fishingTotals=new Map();for(const r of records.values()){if(r.social)for(const [name,points] of Object.entries(r.social)){const k=JSON.stringify([name,'The Good Craic']);activityTotals.set(k,(activityTotals.get(k)||0)+points)}if(r.activity)for(const name of r.activity.members){const k=JSON.stringify([name,r.activity.category]);activityTotals.set(k,(activityTotals.get(k)||0)+(r.activity.category==='Fitness'?r.activity.pointsByMember[name]:r.activity.points))}if(r.catch){const list=fishingTotals.get(r.catch.member)||[];list.push(r.catch.length);fishingTotals.set(r.catch.member,list)}}for(const [k,points] of activityTotals){const [name,category]=JSON.parse(k);stats.append(make('p',name+' · '+category+' · '+Number(points.toFixed(2))+' participation credits'))}for(const [name,lengths] of fishingTotals){const top=lengths.sort((a,b)=>b-a).slice(0,5);stats.append(make('p',name+' · Fishing · '+top.length+' verified catch(es) in top five · '+Number(top.reduce((a,b)=>a+b,0).toFixed(2))+' inches total'))}if(!tally.size&&!activityTotals.size&&!fishingTotals.size)stats.textContent='No confirmed results yet.';
    if (!records.size) {
      const p=document.createElement('p');p.className='sd-empty';p.textContent='Nothing in the practice ledger yet.';list.append(p);return;
    }
    for (const record of records.values()) {
      const row=document.createElement('div');row.className='sd-record';
      const title=document.createElement('strong');title.textContent=record.title;
      const details=document.createElement('span');details.textContent=record.details;
      const credit=document.createElement('b');credit.textContent=record.credit;
      row.append(title,details,credit);list.append(row);
    }
  }
  const roster = new Set(options.roster || ['Nora','Finn','Casey','Rory','Maeve','Declan','Aidan','Brigid']);
  if(options.roster){for(const a of content.querySelectorAll('a[href="#blarney"]'))a.href='./#blarney';const intro=$('.sd-intro .sd-small');intro.textContent='Private owner practice: active digital Book signatories are loaded from the member directory. Enter only fictional guest details. No game result or email is saved or sent.';}
  let currentRead = null, sequence=0;
  const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el};
  const addOption=(select,value,label=value)=>{const o=make('option',label);o.value=value;select.append(o)};
  const ordinal=n=>n===1?'1st':n===2?'2nd':n===3?'3rd':n+'th';
  function initPracticeFields() {
    const fields=$('#sd-fields');
    fields.innerHTML='<div class="sd-game-layout"><div><label for="sd-game">Game played</label><select id="sd-game" required><option value="">Choose a game</option><option>English darts</option><option>American darts</option><option>Irish rings</option><option>Bankshot shuffleboard</option><option>FC Barcade / other video game</option><option>Trivia night</option><option>Crokinole</option><option>Klask</option><option>Shut the Box</option><option>Tabletop cornhole</option><option>Chess</option><option>Trivial Pursuit</option><option>Mahjong</option><option>Monopoly</option><option>Catan</option><option>Clue</option><option>Rummikub</option><option>Poker (no stakes)</option><option>FIFA soccer</option><option>Golden Tee</option><option>Big Buck Hunter</option><option>Super Smash Bros.</option><option>Cornhole</option><option>Basketball</option><option>Volleyball</option><option>Pickleball</option><option>Bowling</option><option>Golf</option><option>Fantasy football</option><option>Fantasy baseball</option><option>Fantasy sports (other)</option><option value="bass-catch">Bass fishing · record a catch</option><option>Bass fishing tournament</option><option value="other">Other game</option></select></div><div><label for="sd-kind">Competition duration</label><select id="sd-kind"><option value="single">Single game / match</option><option value="extended">Extended competition / league</option></select></div></div>'+
      '<div id="sd-custom-game" hidden><label for="sd-custom-name">Name of game</label><input id="sd-custom-name" maxlength="70"></div>'+
      '<div class="sd-game-layout"><div><label for="sd-variant">Game variant (optional)</label><select id="sd-variant"><option value="">Standard / unspecified</option><option value="other">Other variant</option></select></div><div><label for="sd-match">Match format (optional)</label><input id="sd-match" maxlength="80" placeholder="e.g. Best of 3, handicap, league standings"></div></div>'+
      '<div id="sd-custom-variant" hidden><label for="sd-variant-name">Variant name</label><input id="sd-variant-name" maxlength="70"></div>'+
      '<div id="sd-series" hidden><label for="sd-series-name">Competition name</label><input id="sd-series-name" maxlength="80" placeholder="e.g. 2027 family fantasy football league"><label for="sd-start">Start date</label><input id="sd-start" type="date"><p class="sd-small">Report the final standings once. Individual rounds may be logged as friendly results instead of double-counting the Cup.</p></div>'+
      '<label for="sd-date" id="sd-date-label">Date played</label><input id="sd-date" type="date" required>'+
      '<label for="sd-setting">Competition setting</label><select id="sd-setting"><option value="club">Among members / invited guests</option><option value="external">External event or league · members vs outsiders</option></select><p id="sd-external-help" class="sd-small" hidden>Report a public event or mixed league with at least two signed members. Outsiders do not need to sign; use anonymous opponent or team entries. Include event name, score or standings and supporting evidence in the notes. One signed participant reports; the Duke decides Cup weighting.</p>'+
      '<label for="sd-class">Classification</label><select id="sd-class"><option value="official">Official candidate · seeks Cup credit</option><option value="friendly">Friendly · history only</option><option value="pending">Pending ratification · history only until approval</option><option value="practice">Practice · no historical record</option></select>'+
      '<label for="sd-ratification" id="sd-ratification-label">Simulated Duke’s ruling</label><select id="sd-ratification"><option value="approved">Ratified for this example</option><option value="pending">Awaiting the Duke’s decision</option><option value="declined">Not eligible for Cup credit</option></select>'+
      '<div class="sd-game-layout"><div><label for="sd-format">Game format</label><select id="sd-format"><option value="individual">Individual players</option><option value="doubles">Doubles · 2 vs 2</option><option value="teams">Custom teams · equal or uneven</option></select></div><div id="sd-count-wrap"><label for="sd-count" id="sd-count-label">Number of players</label><select id="sd-count"></select></div></div>'+
      '<label for="sd-score">Final score / standings (optional)</label><input id="sd-score" maxlength="100" placeholder="e.g. 3–2, 501–420, 21–15">'+
      '<fieldset class="sd-finish-order"><legend id="sd-player-legend">Finishing order</legend><p class="sd-small">Choose signed members, an invited guest who may join the Book, or (for external events) an anonymous outside opponent/team. Use a one-person team entry to represent an entire outside team. In team games, enter the winning team first, followed by the remaining teams in finishing order. Team sizes may differ. Ties are not supported in this preview.</p><div id="sd-players"></div></fieldset>'+
      '<label for="sd-reporter">Who is submitting the result?</label><select id="sd-reporter" required></select>'+
      '<label for="sd-notes">Anything Séamus should know? (optional)</label><textarea id="sd-notes" maxlength="300" rows="2" placeholder="Handicaps, scoring details, conditions…"></textarea>';
    const date=$('#sd-date'),start=$('#sd-start'),today=new Date(),local=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
    date.max=local;date.value=local;start.max=local;
    const format=$('#sd-format'),count=$('#sd-count'),players=$('#sd-players'),reporter=$('#sd-reporter');
    const teams=()=>format.value!=='individual';const external=()=>$('#sd-setting').value==='external';
    const names=()=>Array.from(players.querySelectorAll('.sd-entrant')).map(el=>({name:el.querySelector('select').value==='guest'?el.querySelector('.sd-guest-name').value.trim():el.querySelector('select').value==='outside'?'Outside '+(teams()?'team ':'competitor ')+(Number(el.dataset.group)+1)+' · '+el.dataset.slot:el.querySelector('select').value,guest:el.querySelector('select').value==='guest',outside:el.querySelector('select').value==='outside',group:Number(el.dataset.group)}));
    function updateReport(){const prev=reporter.value;reporter.replaceChildren();const data=names();data.forEach((p,i)=>{if(p.name&&!p.guest&&!p.outside)addOption(reporter,String(i),p.name)});if([...reporter.options].some(o=>o.value===prev))reporter.value=prev;if(!reporter.options.length)addOption(reporter,'','Choose a signed participant');}
    function entrant(group,i,previous){
      const row=make('div',undefined,'sd-entrant');row.dataset.group=group;row.dataset.slot=i+1;const id='sd-entrant-'+sequence++;
      const sel=make('select');sel.id=id;sel.required=true;addOption(sel,'','Choose a signed member');for(const n of roster)addOption(sel,n);addOption(sel,'guest','Guest not in Book');if(external())addOption(sel,'outside','Outside opponent / team (no invitation)');const lab=make('label',teams()?'Player '+(i+1):ordinal(group+1)+(group===0?' — Winner':''));lab.htmlFor=id;
      const box=make('div',undefined,'sd-guest');box.hidden=true;
      const name=make('input');name.className='sd-guest-name';name.maxLength=60;name.placeholder='Fictional guest nickname';name.id=id+'-name';const nl=make('label','Guest name');nl.htmlFor=name.id;
      const email=make('input');email.type='email';email.id=id+'-email';email.placeholder='guest@example.invalid';const el=make('label','Example email (simulation only)');el.htmlFor=email.id;
      box.append(nl,name,el,email);row.append(lab,sel,box);
      if(previous){sel.value=previous.outside&&external()?'outside':previous.guest?'guest':previous.name;name.value=previous.guest?previous.name:''}
      function toggle(){box.hidden=sel.value!=='guest';name.required=!box.hidden;email.required=!box.hidden;updateReport()}
      sel.onchange=toggle;name.oninput=updateReport;toggle();return row;
    }
    function renderPlayers(){
      const old=names();players.replaceChildren();players.classList.toggle('sd-doubles',teams());
      $('#sd-player-legend').textContent=teams()?'Teams in finishing order':'Finishing order';
      let offset=0;const groups=format.value==='doubles'?2:Number(count.value);
      for(let g=0;g<groups;g++){
        if(!teams()){players.append(entrant(g,0,old[offset++]));continue;}
        const team=make('fieldset',undefined,'sd-team '+(g===0?'sd-team-winner':''));team.append(make('legend',g===0?'Winning team':ordinal(g+1)+' place team'));
        const size=make('select');size.className='sd-team-size';size.id='sd-team-size-'+g;for(let i=1;i<=8;i++)addOption(size,String(i));size.value='2';
        const target=make('div',undefined,'sd-team-members');
        const populate=(prev)=>{target.replaceChildren();for(let i=0;i<Number(size.value);i++)target.append(entrant(g,i,prev[i]));updateReport()};
        if(format.value==='teams'){const label=make('label','Team size');label.htmlFor=size.id;team.append(label,size);size.onchange=()=>populate(names().filter(p=>p.group===g));}
        team.append(target);players.append(team);const prev=old.slice(offset,offset+2);offset+=2;populate(prev);
      }
      updateReport();
    }
    function updateFormat(){count.replaceChildren();const t=teams();for(let i=2;i<=(t?24:32);i++)addOption(count,String(i));count.value='2';$('#sd-count-label').textContent=t?'Number of teams':'Number of players';$('#sd-count-wrap').hidden=format.value==='doubles';renderPlayers()}
    count.onchange=renderPlayers;format.onchange=updateFormat;updateFormat();$('#sd-setting').onchange=()=>{$('#sd-external-help').hidden=!external();if(external())$('#sd-ratification').value='pending';renderPlayers()};
    const variants={'English darts':['501','301','Cricket','Around the Clock','Shanghai'],'American darts':['Baseball','Other scoring'], 'Golf':['Stroke play','Match play','Scramble'],'Pickleball':['Singles','Doubles'], 'Fantasy football':['Head-to-head league','Points league','Playoffs'],'Fantasy baseball':['Rotisserie','Head-to-head league','Points league'],'Fantasy sports (other)':['Head-to-head league','Points league','Final standings'],'Basketball':['Full court','Half court','3-on-3'],'Volleyball':['Indoor','Beach'],'Trivia night':['Team trivia','Individual trivia'],'Poker (no stakes)':['Texas Hold’em','Omaha','Tournament']};
    $('#sd-game').onchange=()=>{const game=$('#sd-game').value;if(game==='bass-catch'){showScenario('fishing');return;}$('#sd-custom-game').hidden=game!=='other';$('#sd-custom-name').required=game==='other';const select=$('#sd-variant');select.replaceChildren();addOption(select,'','Standard / unspecified');for(const n of variants[game]||[])addOption(select,n);addOption(select,'other','Other variant');$('#sd-custom-variant').hidden=true;$('#sd-variant-name').required=false;if(game==='other'||game==='FC Barcade / other video game'||game==='Bass fishing tournament'||external())$('#sd-ratification').value='pending';else $('#sd-ratification').value='approved';if(game.startsWith('Fantasy')){$('#sd-kind').value='extended';updateKind()}};
    $('#sd-variant').onchange=()=>{const other=$('#sd-variant').value==='other';$('#sd-custom-variant').hidden=!other;$('#sd-variant-name').required=other};
    function updateKind(){const extended=$('#sd-kind').value==='extended';$('#sd-series').hidden=!extended;$('#sd-series-name').required=extended;start.required=extended;$('#sd-date-label').textContent=extended?'End date / final standings date':'Date played';if(extended||external())$('#sd-ratification').value='pending'}
    $('#sd-kind').onchange=updateKind;$('#sd-class').onchange=()=>{if($('#sd-class').value==='pending')$('#sd-ratification').value='pending'};
    fields.oninput=()=>{if(verdict.querySelector('.sd-confirm-box')){showVerdict({state:'pending',status:'Result edited',say:'“A change to the story, is there?”',rule:'Submit again to review your revised result.'})}};
    currentRead=names;
  }
  function castResult(record) {
    const pending=record.guests.length>0||!record.confirmed||(record.classification!=='friendly'&&record.classification!=='practice'&&(record.ratification==='pending'||record.classification==='pending'));
    const eligible=record.classification==='official'&&record.ratification==='approved'&&!pending&&!record.disputed;
    const state=record.disputed?'Disputed':pending?'Pending':record.classification==='practice'?'Practice only':eligible?'Cup eligible (simulation)':'Friendly · history only';
    const result=record.players.map(p=>({...p,member:!p.outside&&roster.has(p.name)}));
    return {title:record.title,details:record.details,credit:state,players:result,gameKey:record.gameKey,classification:record.classification,eligible,confirmed:record.confirmed&&!record.disputed,pending};
  }
  function submitPractice(){
    const val=id=>$('#'+id).value.trim(),players=currentRead(),format=val('sd-format'),extended=val('sd-kind')==='extended',name=val('sd-game')==='other'?val('sd-custom-name'):val('sd-game'),variant=val('sd-variant')==='other'?val('sd-variant-name'):val('sd-variant'),date=val('sd-date'),start=val('sd-start');
    const external=val('sd-setting')==='external',reporter=players[Number(val('sd-reporter'))],classification=val('sd-class'),ratification=external||extended?'pending':val('sd-ratification');
    const distinct=new Set(players.map(p=>p.name.toLowerCase()));
    if(players.some(p=>!p.name)||distinct.size!==players.length||!val('sd-reporter')&&val('sd-reporter')!=='0'||!reporter||reporter.guest||reporter.outside||!name||!date||extended&&(!start||start>date)){showVerdict({state:'refer',status:'More details needed',say:'“A proper account, please.”',rule:'Every player must have a distinct name, any signed participant may report the event, and dates must be valid.'});return}
    
    if((external||extended||name.startsWith('Fantasy'))&&players.filter(p=>!p.guest&&!p.outside&&roster.has(p.name)).length<2){showVerdict({state:'refer',status:'Two signed members required',say:'“Blarney is better in good company.”',rule:'A league or external event needs at least two participating signed members.'});return}
    if(external&&!players.some(p=>p.outside)){showVerdict({state:'refer',status:'No outside opponent entered',say:'“Who played against you?”',rule:'Choose an anonymous outside opponent/team or use the in-club setting.'});return}
    if(name.startsWith('Fantasy')&&!extended&&classification==='official'){showVerdict({state:'refer',status:'League standings only',say:'“The season is the contest.”',rule:'Report final league standings for Cup consideration. Individual rounds may be recorded as friendly history.'});return}
    const groups=Array.from(new Set(players.map(p=>p.group)));const detail=groups.map(g=>ordinal(g+1)+': '+players.filter(p=>p.group===g).map(p=>p.name).join(' & ')).join(' · ');
    const score=val('sd-score'),match=val('sd-match'),gameKey=name+(variant?' · '+variant:'');
    const guests=players.filter(p=>p.guest).map(p=>p.name);
    const title=(external?'External event · ':'')+gameKey+(extended?' · '+val('sd-series-name')+' · '+start+' to '+date:' · '+date);
    const key='result:'+JSON.stringify([date,start,name.toLowerCase(),variant.toLowerCase(),match.toLowerCase(),extended?val('sd-series-name').toLowerCase():'',players.map(p=>p.name.toLowerCase()).sort()]);
    if(records.has(key))return showVerdict({state:'refer',status:'Already recorded',say:'“One game, one entry.”',rule:'An event with the same game, date, players and match label is already in the ledger. Use a distinct match/round label for a genuinely different game.'});
    const record={title,players,guests,gameKey,details:detail+(score?' · Score: '+score:'')+(match?' · '+match:'')+(val('sd-notes')?' · '+val('sd-notes'):'')+(family?' · Eligible family companion attended':'')+' · Reported by '+reporter.name,classification,ratification,confirmed:true,disputed:false};
    function save(){if(classification!=='practice'){records.set(key,castResult(record));renderLedger()}}
    function review(){
      save();const r=castResult(record);
      showVerdict({state:record.disputed?'refer':r.pending?'pending':'accepted',status:r.credit,say:record.disputed?'“Two stories, one game. We’ll need to settle this.”':'“A good account from '+reporter.name+'. Into the ledger it goes, subject to the rules.”',rule:classification==='practice'?'Practice result: deliberately excluded from match history.':record.guests.length?'Guest signing pending. No Cup credit until everyone signs and the Duke has ruled as needed.':r.pending?'The result remains recorded, awaiting the Duke’s ruling.':r.eligible?'All winning members receive one win for the event, not a win per opponent. Other members are recorded in finishing order. Final Cup weighting awaits the Duke’s rules.':'The result is kept in the history but does not count toward the Cup.'});
      const box=make('div',undefined,'sd-confirm-box');const summary=make('div',undefined,'sd-report-summary');summary.append(make('strong',title),make('p',record.details));box.append(summary);
      if(record.disputed){verdict.append(box);return}
      if(record.guests.length){box.append(make('p','Invitation simulation: '+record.guests.join(', ')+'. No email is sent or retained.'));const b=make('button','Simulate guest signing the Book');b.type='button';b.onclick=()=>{for(const guest of record.guests)roster.add(guest);record.guests=[];for(const input of $('#sd-players').querySelectorAll('input[type=email]'))input.value='';review()};box.append(b)}
      if(!record.confirmed){const select=make('select');select.id='sd-confirm-player';for(const p of players)if(!p.outside&&p.name!==reporter.name&&roster.has(p.name))addOption(select,p.name);const l=make('label','Simulate confirmation from another signed player');l.htmlFor=select.id;box.append(l,select);const confirm=make('button','Confirm result (practice)');confirm.type='button';confirm.disabled=!select.options.length;confirm.onclick=()=>{record.confirmed=true;record.details+=' · Confirmed by '+select.value;review()};const dispute=make('button','Dispute result','sd-secondary');dispute.type='button';dispute.onclick=()=>{record.disputed=true;review()};const actions=make('div',undefined,'sd-confirm-actions');actions.append(confirm,dispute);box.append(actions)}
      if(record.classification!=='friendly'&&record.classification!=='practice'&&(record.ratification==='pending'||record.classification==='pending')){const actions=make('div',undefined,'sd-confirm-actions');const approve=make('button','Simulate Duke’s approval'),decline=make('button','Simulate history-only ruling','sd-secondary');approve.type=decline.type='button';approve.onclick=()=>{record.ratification='approved';if(record.classification==='pending')record.classification='official';review()};decline.onclick=()=>{record.ratification='declined';record.classification='friendly';review()};actions.append(approve,decline);box.append(actions)}
      if(record.confirmed&&!r.pending){const percentage=players.filter(p=>!p.outside).map(p=>p.name+' '+Math.round(100*(groups.length-1-p.group)/(groups.length-1))+'%').join(' · ');box.append(make('p','Illustrative placement performance: '+percentage+'. No official Cup points computed.','sd-small'))}
      verdict.append(box);
    }
    review();
  }

  function rule() {
    const checked=id=>Boolean($('#'+id)?.checked);
    const length=id=>Number($('#'+id)?.value);
    const accept=(say,rule,details,credit)=>({state:'accepted',status:'Accepted for practice',say,rule,record:{title:scenarios[active].title,details,credit}});
    const hold=(say,rule)=>({state:'pending',status:'Awaiting confirmation',say,rule});
    const refer=(say,rule)=>({state:'refer',status:'Referred to the Duke',say,rule});
    if(active==='newgame'||((active==='darts'||active==='tabletop')&&!checked('sd-ratified'))) return refer('“Play away, by all means. But the rules book cannot be rewritten between turns.”','A competitive game must be nominated and ratified before a result can count.');
    if(active==='darts'||active==='tabletop') {
      
      if(active==='darts') {
        const winner=$('#sd-winner').value,loser=winner==='Nora'?'Finn':'Nora';
        return accept('“One result for both of you. Grand. Into the book with it.”','One competitive result counts toward each player’s record. Under the draft framework, qualifying participation earns at least one Cup point, even when losing; the final Cup calculation is still pending.',winner+' defeated '+loser,winner+' 1 win · '+loser+' 1 loss');
      }
      return accept('“First, second, third. A proper result, not a family argument.”','Illustrative three-player performance: first 100%, second 50%, third 0%. Participation is tracked as well.','Nora first · Casey second · Finn third','100% · 50% · 0%');
    }
    return refer('“Let’s try that again.”','Choose an available activity.');
  }
  function todayParts(minutesBefore=20){
    const d=new Date(Date.now()-minutesBefore*60000);
    return {date:d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),time:String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
  }
  function memberSelect(sel){addOption(sel,'','Choose signed member');for(const n of roster)addOption(sel,n);}
  function initActivityFields(category){
    const fitness=category==='fitness',fields=$('#sd-fields');
    fields.innerHTML='<p class="sd-small"><strong>Participation only — no winners or rankings.</strong> '+(fitness?'Earn daily fitness credits for 20 minutes: 1 alone, 2 with two people, or 3 with three or more people. Longer workouts do not earn extra credit.':'Earn 1 adventure credit per hour spent in nature (partial hours are prorated).')+' An eligible unsigned family companion counts toward the group; outdoor credits double when shared. Log a single stretch of time as either Fitness or Adventure, never both.</p>'+
      '<label for="sd-activity-kind">Activity</label><select id="sd-activity-kind" required></select><div id="sd-other-activity" hidden><label for="sd-other-name">Activity name</label><input id="sd-other-name" maxlength="70"></div>'+
      '<div class="sd-game-layout"><div><label for="sd-activity-date">Date</label><input id="sd-activity-date" type="date" required></div><div><label for="sd-activity-time">Start time</label><input id="sd-activity-time" type="time" required></div></div>'+
      '<label for="sd-duration">Duration (minutes)</label><input id="sd-duration" type="number" min="1" max="1440" step="1" value="'+(fitness?20:60)+'" required>'+
      '<label for="sd-activity-member">Member logging the activity</label><select id="sd-activity-member" required></select>'+
      '<fieldset class="sd-finish-order"><legend>Shared with other members (optional)</legend><p class="sd-small">Select the people who actually joined you for the full session. Fitness earns up to 3 daily credits per person, depending on group size; outdoor credits double for shared time. If someone joined for only part of the activity, log separate non-overlapping periods.</p><div id="sd-activity-companions"></div><label class="sd-check"><input id="sd-family-activity" type="checkbox"> Also shared with an unsigned eligible family member or partner</label></fieldset>'+
      '<label for="sd-activity-notes">Notes (optional)</label><textarea id="sd-activity-notes" rows="2" maxlength="150" placeholder="Where you went or what you did"></textarea>';
    const activity=$('#sd-activity-kind');addOption(activity,'','Choose an activity');
    for(const item of fitness?['Walking','Running / jogging','Cycling','Rowing','Swimming','Strength training','Yoga / stretching','Elliptical / treadmill','Fitness class','Other activity']:['Hiking','Fishing','Kayaking','Paddleboarding','Canoeing','Cycling in nature','Nature walk','Camping','Birdwatching','Trail exploration','Outdoor sightseeing','Other activity'])addOption(activity,item);
    activity.onchange=()=>{const other=activity.value==='Other activity';$('#sd-other-activity').hidden=!other;$('#sd-other-name').required=other};
    const parts=todayParts(fitness?20:60);$('#sd-activity-date').value=parts.date;$('#sd-activity-date').max=todayParts(0).date;$('#sd-activity-time').value=parts.time;
    const member=$('#sd-activity-member');memberSelect(member);const companions=$('#sd-activity-companions');
    function refresh(){const selected=new Set(Array.from(companions.querySelectorAll('input:checked')).map(el=>el.value));companions.replaceChildren();for(const name of roster){if(name===member.value)continue;const lab=make('label',undefined,'sd-check');const check=make('input');check.type='checkbox';check.value=name;check.checked=selected.has(name);lab.append(check,document.createTextNode(' '+name));companions.append(lab)}}
    member.onchange=refresh;refresh();
  }
  function submitActivity(){
    const value=id=>$('#'+id).value,category=active==='fitness'?'Fitness':'Adventure / Outdoors',fitness=active==='fitness',name=value('sd-activity-kind')==='Other activity'?value('sd-other-name').trim():value('sd-activity-kind'),date=value('sd-activity-date'),time=value('sd-activity-time'),minutes=Number(value('sd-duration')),member=value('sd-activity-member');
    const members=[member,...Array.from($('#sd-activity-companions').querySelectorAll('input:checked')).map(el=>el.value)].filter(Boolean);
    const start=new Date(date+'T'+time).getTime(),end=start+minutes*60000;
    const fail=(status,rule)=>showVerdict({state:'refer',status,say:'“Let’s get the details straight.”',rule});
    if(!name||!member||!Number.isFinite(start)||!Number.isFinite(minutes)||minutes<=0||end>Date.now())return fail('Check activity details','Log completed time, with a member, activity, date and start time. The end must not be in the future.');
    for(const entry of records.values()){const a=entry.activity;if(a&&start<a.end&&end>a.start&&members.some(n=>a.members.includes(n)))return fail('Time already logged','At least one selected member already has overlapping Fitness or Adventure time in the practice ledger. A hike and a walk cannot claim the same minutes. Choose only one category or enter a different time.');}
    const family=$('#sd-family-activity').checked,factor=members.length>1||family?2:1,points=minutes/60*factor,display=Number(points.toFixed(2));
    const pointsByMember={};
    if(fitness)for(const name of members){
      let total=0,shared=0,group=0;
      for(const r of records.values()){const a=r.activity;if(a?.category==='Fitness'&&a.date===date&&a.members.includes(name)){total+=a.minutes;if(a.shared)shared+=a.minutes;if(a.groupSize>=3)group+=a.minutes;}}
      const groupSize=members.length+Number(family);
      pointsByMember[name]=Number(total+minutes>=20)+Number(shared+(groupSize>=2?minutes:0)>=20)+Number(group+(groupSize>=3?minutes:0)>=20)-Number(total>=20)-Number(shared>=20)-Number(group>=20);
    }
    const award=fitness?members.map(n=>n+': '+pointsByMember[n]+' new daily credit(s)').join('; '):display+' participation '+(display===1?'credit':'credits')+' for each member'+(factor===2?' (double for shared time)':'');
    showVerdict({state:'accepted',status:'Participation recorded · practice',say:factor===2?'“Good company makes the outing twice as fine.”':'“That’s honest time well spent!”',rule:'No competitive result or win rate. '+award+'. The same minutes cannot count twice.',key:'activity:'+String(++sequence),record:{title:category+' · '+name+' · '+date,details:members.join(' & ')+(family?' & eligible family companion':'')+' · '+time+' · '+minutes+' min'+(value('sd-activity-notes').trim()?' · '+value('sd-activity-notes').trim():''),credit:award,activity:{category,members,start,end,points,date,minutes,shared:factor===2,groupSize:members.length+Number(family),pointsByMember}}});
  }
  function initSocialFields(){
    const f=$('#sd-fields');
    f.innerHTML='<p>Each registered attendee receives one fellowship credit. At least one registered participant plus another participant or eligible family companion must attend. One report for the entire completed event.</p><label for="sd-social-name">Gathering</label><input id="sd-social-name" required maxlength="80" placeholder="e.g. Christmas games night"><label for="sd-social-date">Date</label><input id="sd-social-date" type="date" required><label for="sd-social-time">Start time</label><input id="sd-social-time" type="time" required><fieldset class="sd-finish-order"><legend>Attendees</legend><div id="sd-social-guests"></div><label class="sd-check"><input id="sd-family-social" type="checkbox"> An unsigned eligible family member or partner also attended</label></fieldset><label for="sd-social-reporter">Who is reporting?</label><select id="sd-social-reporter" required></select><label class="sd-check"><input id="sd-social-eligible" type="checkbox" required> Completed gathering, not an ordinary household routine</label>';
    const parts=todayParts(0);$('#sd-social-date').value=parts.date;$('#sd-social-date').max=parts.date;$('#sd-social-time').value=parts.time;
    const reporter=$('#sd-social-reporter');memberSelect(reporter);
    for(const name of roster){const row=make('div',undefined,'sd-record');row.dataset.name=name;row.append(make('strong',name));for(const role of ['Attend']){const lab=make('label',undefined,'sd-check');const check=make('input');check.type='checkbox';check.value=role;lab.append(check,document.createTextNode(' '+role));row.append(lab);check.onchange=()=>{if(role!=='Attend'&&check.checked)row.querySelector('input[value=Attend]').checked=true;if(role==='Attend'&&!check.checked)for(const other of row.querySelectorAll('input'))other.checked=false;}}$('#sd-social-guests').append(row);}
  }
  function submitSocial(){
    const title=$('#sd-social-name').value.trim(),date=$('#sd-social-date').value,time=$('#sd-social-time').value,reporter=$('#sd-social-reporter').value;
    const attendees=Array.from($('#sd-social-guests').children).filter(row=>row.querySelector('input[value=Attend]').checked);
    const family=$('#sd-family-social').checked;
    if(attendees.length<(family?1:2)||!attendees.some(r=>r.dataset.name===reporter)||new Date(date+'T'+time)>new Date())return showVerdict({state:'refer',status:'Check gathering details',say:'“A gathering needs company.”',rule:'At least one signed member and another member or eligible family companion must have attended, and the reporter must be a signed attendee. The event must have taken place.'});
    const key='social:'+JSON.stringify([date,time,title.toLowerCase(),attendees.map(r=>r.dataset.name).sort()]);
    if(records.has(key))return showVerdict({state:'refer',status:'Already recorded',say:'“One gathering, one entry.”',rule:'This gathering has already been entered. No one else needs to report it.'});
    const social=Object.fromEntries(attendees.map(row=>[row.dataset.name,1]));
    showVerdict({state:'accepted',status:'Gathering recorded · practice',say:'“Good company is the best prize.”',rule:'One report gives each attendee their appropriate fellowship points. Named members may review the record; no confirmation required.',key,record:{title:'The Good Craic · '+title+' · '+date,details:Object.entries(social).map(([n,p])=>n+' '+p+' point(s)').join(' · ')+' · Reported by '+reporter,credit:'Fellowship participation',social}});
  }
  function initFishingFields(){
    const fields=$('#sd-fields');fields.innerHTML='<p class="sd-small">Competitive fishing is a game, not a separate activity tab. Bass only: the five longest verified bass count toward the fishing total. Other species do not qualify, regardless of size. Log time fishing in Adventure / Outdoors separately if you wish; do not also claim that same time as Fitness.</p><label for="sd-fish-member">Member who caught the fish</label><select id="sd-fish-member" required></select><label for="sd-fish-date">Date caught</label><input id="sd-fish-date" type="date" required><label for="sd-species">Bass species</label><select id="sd-species" required><option value="">Choose a bass species</option><option>Largemouth bass</option><option>Smallmouth bass</option><option>Spotted bass</option><option>Other bass · refer to the Duke</option><option>Non-bass species · not eligible</option></select><label for="sd-length">Bass length (inches)</label><input id="sd-length" type="number" min="1" max="40" step="0.25" value="16" required><label class="sd-check"><input id="sd-photo" type="checkbox"> A photograph confirms length on a measuring board (simulated)</label><button type="button" id="sd-back-game">Choose another game</button>';
    memberSelect($('#sd-fish-member'));$('#sd-fish-date').value=todayParts(0).date;$('#sd-fish-date').max=todayParts(0).date;$('#sd-back-game').onclick=()=>showScenario('submit');
  }
  function submitFishing(){
    const member=$('#sd-fish-member').value,date=$('#sd-fish-date').value,length=Number($('#sd-length').value),photo=$('#sd-photo').checked,species=$('#sd-species').value;
    if(!member||!date||!Number.isFinite(length)||length<=0)return;
    if(species==='Non-bass species · not eligible'||species==='Other bass · refer to the Duke')return showVerdict({state:'refer',status:'Not entered in bass standings',say:'“A fine fish, no doubt, but this is a bass competition.”',rule:'Only approved bass species qualify. Other catches can be celebrated in outdoor activity notes; uncertain species require the Duke’s ruling.'});
    if(!photo)return showVerdict({state:'pending',status:'Awaiting photo evidence',say:'“A grand tale, but I’ll need a photograph.”',rule:'Only verified bass lengths enter the top-five record. This preview simulates the photograph check.'});
    showVerdict({state:'accepted',status:'Catch entered · practice',say:'“A measured bass and a photograph? Into the book it goes.”',rule:'The top five verified bass lengths are totaled for each member. Time spent fishing may separately qualify as an outdoor activity, not as both Adventure and Fitness.',key:'catch:'+String(++sequence),record:{title:'Fishing · Bass catch · '+date,details:member+' · '+species+' · '+length+' inches · photo verified (simulation)',credit:'Top-five candidate',catch:{member,length}}});
  }
  function showVerdict(result) {
    verdict.className='sd-verdict sd-'+result.state;
    verdict.replaceChildren();
    for(const [tag,cls,value] of [['strong','sd-status',result.status],['p','sd-speech',result.say],['p','sd-explanation',result.rule]]) {
      const el=document.createElement(tag);el.className=cls;el.textContent=value;verdict.append(el);
    }
    if(result.record){records.set(result.key||active,result.record);renderLedger();}
  }
  $('#sd-form').addEventListener('submit',ev=>{
    ev.preventDefault();
    if(active==='submit')submitPractice();else if(active==='fitness'||active==='outdoors')submitActivity();else if(active==='fishing')submitFishing();else if(active==='social')submitSocial();else showVerdict(rule());
  });
  $('#sd-reset').addEventListener('click',()=>{records.clear();renderLedger();showScenario(active)});
  showScenario(active);renderLedger();
}

