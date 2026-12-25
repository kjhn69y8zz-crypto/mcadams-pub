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
      fields: '<label for="sd-winner">Who won the game?</label><select id="sd-winner"><option value="Nora">Nora beat Finn</option><option value="Finn">Finn beat Nora</option></select><label class="sd-check"><input id="sd-ratified" type="checkbox" checked> The game is ratified for the season</label><label class="sd-check"><input id="sd-confirmed" type="checkbox"> The other player confirms the result</label>',
      prompt: '“A fine game, no doubt. But who won, and will the other player swear to it?”'
    },
    tabletop: {
      label: 'Tabletop', title: 'Three-player Trivial Pursuit',
      fields: '<p>Sample finish: <strong>Nora first, Casey second, Finn third.</strong></p><label class="sd-check"><input id="sd-ratified" type="checkbox" checked> The game is ratified for the season</label><label class="sd-check"><input id="sd-confirmed" type="checkbox"> A second player confirms the finishing order</label>',
      prompt: '“There can be only one winner, but second place deserves its due.”'
    },
    fitness: {
      label: 'Fitness', title: 'A workout',
      fields: '<label for="sd-duration">Workout duration (minutes)</label><input id="sd-duration" type="number" min="1" max="120" step="1" value="20" required><label class="sd-check"><input id="sd-shared" type="checkbox"> Completed with another member</label>',
      prompt: '“Twenty honest minutes counts for more than a splendid excuse. How long did you actually exercise?”'
    },
    outdoors: {
      label: 'Adventure', title: 'A hike in nature',
      fields: '<label for="sd-duration">Time in nature (hours)</label><input id="sd-duration" type="number" min="0.5" max="12" step="0.5" value="2" required><label class="sd-check"><input id="sd-shared" type="checkbox"> Completed with another member</label>',
      prompt: '“Fresh air, good company, and the truth about the distance. Tell me about your outing.”'
    },
    fishing: {
      label: 'Fishing', title: 'A bass fishing catch',
      fields: '<label for="sd-length">Length of the bass (inches)</label><input id="sd-length" type="number" min="1" max="40" step="0.25" value="16" required><label class="sd-check"><input id="sd-photo" type="checkbox"> A photograph confirms its length on a measuring board (simulated)</label>',
      prompt: '“The fish grows with every telling, does it? I’ll be needing a proper photograph and a measurement.”'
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
    '<div><p class="feature-kicker">GUEST PREVIEW · PRACTICE ONLY</p><h2>At Séamus’s table</h2><p class="sd-intro-quote">“Now then. Tell me what happened, and I’ll tell you what counts.”</p><p>Submit a practice game of your own, or try an example. Séamus will review the claim and show how another player could confirm the result.</p><p class="sd-small">Practice only: the public roster contains fictional signatories. Use only fictional guest names and example emails. No email is sent, saved permanently or added to official records.</p></div></div>'+
    '<section class="sd-panel" aria-labelledby="sd-select-title"><h3 id="sd-select-title">Choose a claim</h3><div class="sd-choices" role="group" aria-label="Practice submissions and sample claims"></div>'+
    '<div class="sd-claim"><h4 id="sd-claim-title"></h4><p class="sd-keeper" id="sd-prompt"></p><form id="sd-form"><div id="sd-fields"></div><button class="sd-primary" type="submit">Ask Séamus to rule</button></form></div>'+
    '<div id="sd-verdict" class="sd-verdict" role="status" aria-live="polite"><p>Choose your details, then ask Séamus to rule.</p></div></section>'+
    '<section class="sd-panel sd-ledger" aria-labelledby="sd-ledger-title"><div class="sd-ledger-head"><h3 id="sd-ledger-title">The practice ledger</h3><button type="button" id="sd-reset">Clear practice ledger</button></div><p class="sd-small">This is a session-only demonstration of the Blarney Ledger. Friendly, pending and simulated official games are visible; practice-only results are excluded. No official scores or emails are sent.</p><div id="sd-records"></div><h4>Player records</h4><p class="sd-small">Confirmed results, including friendly games. Example activities without named participants are excluded.</p><div id="sd-stats"></div></section>'+
    '<p class="sd-small">The Duke of Blarney has the final ruling, after consulting the Esteemed Council of Blarney. Official weighting is still being finalized.</p><p><a class="pill" href="#blarney">Return to the Blarney Games</a></p></article>';
  const $ = s => content.querySelector(s);
  const picks = $('.sd-choices');
  const verdict = $('#sd-verdict');
  function showScenario(key) {
    active = key;
    const s = scenarios[key];
    [...picks.querySelectorAll('button')].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.scenario===key)));
    $('#sd-claim-title').textContent = s.title;
    $('#sd-prompt').textContent = s.prompt;
    $('#sd-fields').innerHTML = s.fields;
    $('#sd-form .sd-primary').textContent = key==='submit'?'Submit game to Séamus':'Ask Séamus to rule';
    if (key==='submit') initPracticeFields();
    verdict.className = 'sd-verdict';
    verdict.innerHTML = key==='submit'?'<p>Enter a completed game and submit it for review.</p>':'<p>Choose your details, then ask Séamus to rule.</p>';
  }
  for (const [key,s] of Object.entries(scenarios)) {
    const b = document.createElement('button');b.type='button';b.dataset.scenario=key;b.textContent=s.label;b.setAttribute('aria-pressed','false');
    b.addEventListener('click',()=>showScenario(key));picks.append(b);
  }
  function renderLedger() {
    const list = $('#sd-records');
    list.replaceChildren();const tally=new Map();
    for(const r of records.values())if(r.confirmed&&r.players)for(const p of r.players){if(!p.member)continue;const key=JSON.stringify([p.name,r.gameKey]);const t=tally.get(key)||{name:p.name,game:r.gameKey,played:0,wins:0};t.played++;if(p.group===0)t.wins++;tally.set(key,t)}
    const stats=$('#sd-stats');stats.replaceChildren();for(const t of tally.values()){const p=document.createElement('p');p.textContent=t.name+' · '+t.game+' · '+t.played+' played · '+t.wins+' wins · '+Math.round(100*t.wins/t.played)+'% win rate';stats.append(p)}if(!tally.size)stats.textContent='No confirmed results yet.';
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
    fields.innerHTML='<div class="sd-game-layout"><div><label for="sd-game">Game played</label><select id="sd-game" required><option value="">Choose a game</option><option>English darts</option><option>American darts</option><option>Irish rings</option><option>Bankshot shuffleboard</option><option>FC Barcade / video game</option><option>Klask</option><option>Chess</option><option>Trivial Pursuit</option><option>Mahjong</option><option>Cornhole</option><option>Pickleball</option><option>Bowling</option><option>Fantasy football</option><option>Fantasy baseball</option><option>Golf</option><option value="other">Other game</option></select></div><div><label for="sd-kind">Competition duration</label><select id="sd-kind"><option value="single">Single game / match</option><option value="extended">Extended competition / league</option></select></div></div>'+
      '<div id="sd-custom-game" hidden><label for="sd-custom-name">Name of game</label><input id="sd-custom-name" maxlength="70"></div>'+
      '<div class="sd-game-layout"><div><label for="sd-variant">Game variant (optional)</label><select id="sd-variant"><option value="">Standard / unspecified</option><option value="other">Other variant</option></select></div><div><label for="sd-match">Match format (optional)</label><input id="sd-match" maxlength="80" placeholder="e.g. Best of 3, handicap, league standings"></div></div>'+
      '<div id="sd-custom-variant" hidden><label for="sd-variant-name">Variant name</label><input id="sd-variant-name" maxlength="70"></div>'+
      '<div id="sd-series" hidden><label for="sd-series-name">Competition name</label><input id="sd-series-name" maxlength="80" placeholder="e.g. 2027 family fantasy football league"><label for="sd-start">Start date</label><input id="sd-start" type="date"><p class="sd-small">Report the final standings once. Individual rounds may be logged as friendly results instead of double-counting the Cup.</p></div>'+
      '<label for="sd-date" id="sd-date-label">Date played</label><input id="sd-date" type="date" required>'+
      '<label for="sd-class">Classification</label><select id="sd-class"><option value="official">Official candidate · seeks Cup credit</option><option value="friendly">Friendly · history only</option><option value="pending">Pending ratification · history only until approval</option><option value="practice">Practice · no historical record</option></select>'+
      '<label for="sd-ratification" id="sd-ratification-label">Simulated Duke’s ruling</label><select id="sd-ratification"><option value="approved">Ratified for this example</option><option value="pending">Awaiting the Duke’s decision</option><option value="declined">Not eligible for Cup credit</option></select>'+
      '<div class="sd-game-layout"><div><label for="sd-format">Game format</label><select id="sd-format"><option value="individual">Individual players</option><option value="doubles">Doubles · 2 vs 2</option><option value="teams">Custom teams · equal or uneven</option></select></div><div id="sd-count-wrap"><label for="sd-count" id="sd-count-label">Number of players</label><select id="sd-count"></select></div></div>'+
      '<label for="sd-score">Final score / standings (optional)</label><input id="sd-score" maxlength="100" placeholder="e.g. 3–2, 501–420, 21–15">'+
      '<fieldset class="sd-finish-order"><legend id="sd-player-legend">Finishing order</legend><p class="sd-small">Choose a signed mock member or select Guest not in Book. In team games, enter the winning team first, followed by the remaining teams in finishing order. Team sizes may differ. Ties are not supported in this preview.</p><div id="sd-players"></div></fieldset>'+
      '<label for="sd-reporter">Who is submitting the result?</label><select id="sd-reporter" required></select>'+
      '<label for="sd-notes">Anything Séamus should know? (optional)</label><textarea id="sd-notes" maxlength="300" rows="2" placeholder="Handicaps, scoring details, conditions…"></textarea>';
    const date=$('#sd-date'),start=$('#sd-start'),today=new Date(),local=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
    date.max=local;date.value=local;start.max=local;
    const format=$('#sd-format'),count=$('#sd-count'),players=$('#sd-players'),reporter=$('#sd-reporter');
    const teams=()=>format.value!=='individual';
    const names=()=>Array.from(players.querySelectorAll('.sd-entrant')).map(el=>({name:el.querySelector('select').value==='guest'?el.querySelector('.sd-guest-name').value.trim():el.querySelector('select').value,guest:el.querySelector('select').value==='guest',group:Number(el.dataset.group)}));
    function updateReport(){const prev=reporter.value;reporter.replaceChildren();const data=names();data.forEach((p,i)=>{if(p.name&&!p.guest&&p.group>0)addOption(reporter,String(i),p.name)});if([...reporter.options].some(o=>o.value===prev))reporter.value=prev;if(!reporter.options.length)addOption(reporter,'','Choose a signed non-winning participant');}
    function entrant(group,i,previous){
      const row=make('div',undefined,'sd-entrant');row.dataset.group=group;const id='sd-entrant-'+sequence++;
      const sel=make('select');sel.id=id;sel.required=true;addOption(sel,'','Choose a signed member');for(const n of roster)addOption(sel,n);addOption(sel,'guest','Guest not in Book');const lab=make('label',teams()?'Player '+(i+1):ordinal(group+1)+(group===0?' — Winner':''));lab.htmlFor=id;
      const box=make('div',undefined,'sd-guest');box.hidden=true;
      const name=make('input');name.className='sd-guest-name';name.maxLength=60;name.placeholder='Fictional guest nickname';name.id=id+'-name';const nl=make('label','Guest name');nl.htmlFor=name.id;
      const email=make('input');email.type='email';email.id=id+'-email';email.placeholder='guest@example.invalid';const el=make('label','Example email (simulation only)');el.htmlFor=email.id;
      box.append(nl,name,el,email);row.append(lab,sel,box);
      if(previous){sel.value=previous.guest?'guest':previous.name;name.value=previous.guest?previous.name:''}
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
    function updateFormat(){count.replaceChildren();const t=teams();for(let i=2;i<=(t?6:16);i++)addOption(count,String(i));count.value='2';$('#sd-count-label').textContent=t?'Number of teams':'Number of players';$('#sd-count-wrap').hidden=format.value==='doubles';renderPlayers()}
    count.onchange=renderPlayers;format.onchange=updateFormat;updateFormat();
    const variants={'English darts':['501','301','Cricket','Around the Clock','Shanghai'],'American darts':['Baseball','Other scoring'], 'Golf':['Stroke play','Match play','Scramble'],'Pickleball':['Singles','Doubles'], 'Fantasy football':['Head-to-head league','Points league','Playoffs']};
    $('#sd-game').onchange=()=>{const game=$('#sd-game').value;$('#sd-custom-game').hidden=game!=='other';$('#sd-custom-name').required=game==='other';const select=$('#sd-variant');select.replaceChildren();addOption(select,'','Standard / unspecified');for(const n of variants[game]||[])addOption(select,n);addOption(select,'other','Other variant');$('#sd-custom-variant').hidden=true;$('#sd-variant-name').required=false;if(game==='other')$('#sd-ratification').value='pending';if(game.startsWith('Fantasy')){$('#sd-kind').value='extended';updateKind()}};
    $('#sd-variant').onchange=()=>{const other=$('#sd-variant').value==='other';$('#sd-custom-variant').hidden=!other;$('#sd-variant-name').required=other};
    function updateKind(){const extended=$('#sd-kind').value==='extended';$('#sd-series').hidden=!extended;$('#sd-series-name').required=extended;start.required=extended;$('#sd-date-label').textContent=extended?'End date / final standings date':'Date played';if(extended)$('#sd-ratification').value='pending'}
    $('#sd-kind').onchange=updateKind;$('#sd-class').onchange=()=>{if($('#sd-class').value==='pending')$('#sd-ratification').value='pending'};
    fields.oninput=()=>{if(verdict.querySelector('.sd-confirm-box')){showVerdict({state:'pending',status:'Result edited',say:'“A change to the story, is there?”',rule:'Submit again to review your revised result.'})}};
    currentRead=names;
  }
  function castResult(record) {
    const pending=record.guests.length>0||!record.confirmed||(record.classification!=='friendly'&&record.classification!=='practice'&&(record.ratification==='pending'||record.classification==='pending'));
    const eligible=record.classification==='official'&&record.ratification==='approved'&&!pending&&!record.disputed;
    const state=record.disputed?'Disputed':pending?'Pending':record.classification==='practice'?'Practice only':eligible?'Cup eligible (simulation)':'Friendly · history only';
    const result=record.players.map(p=>({...p,member:roster.has(p.name)}));
    return {title:record.title,details:record.details,credit:state,players:result,gameKey:record.gameKey,classification:record.classification,eligible,confirmed:record.confirmed&&!record.disputed,pending};
  }
  function submitPractice(){
    const val=id=>$('#'+id).value.trim(),players=currentRead(),format=val('sd-format'),extended=val('sd-kind')==='extended',name=val('sd-game')==='other'?val('sd-custom-name'):val('sd-game'),variant=val('sd-variant')==='other'?val('sd-variant-name'):val('sd-variant'),date=val('sd-date'),start=val('sd-start');
    const reporter=players[Number(val('sd-reporter'))],classification=val('sd-class'),ratification=val('sd-ratification');
    const distinct=new Set(players.map(p=>p.name.toLowerCase()));
    if(players.some(p=>!p.name)||distinct.size!==players.length||!reporter||reporter.guest||reporter.group===0||!name||!date||extended&&(!start||start>date)){showVerdict({state:'refer',status:'More details needed',say:'“A proper account, please.”',rule:'Every player must have a distinct name, a signed non-winning reporter is needed, and dates must be valid.'});return}
    
    const groups=Array.from(new Set(players.map(p=>p.group)));const detail=groups.map(g=>ordinal(g+1)+': '+players.filter(p=>p.group===g).map(p=>p.name).join(' & ')).join(' · ');
    const score=val('sd-score'),match=val('sd-match'),gameKey=name+(variant?' · '+variant:'');
    const guests=players.filter(p=>p.guest).map(p=>p.name);
    const title=gameKey+(extended?' · '+val('sd-series-name')+' · '+start+' to '+date:' · '+date);
    const key='result:'+String(++sequence);
    const record={title,players,guests,gameKey,details:detail+(score?' · Score: '+score:'')+(match?' · '+match:'')+(val('sd-notes')?' · '+val('sd-notes'):'')+' · Reported by '+reporter.name,classification,ratification,confirmed:false,disputed:false};
    function save(){if(classification!=='practice'){records.set(key,castResult(record));renderLedger()}}
    function review(){
      save();const r=castResult(record);
      showVerdict({state:record.disputed?'refer':r.pending?'pending':'accepted',status:r.credit,say:record.disputed?'“Two stories, one game. We’ll need to settle this.”':'“A good account from '+reporter.name+'. Into the ledger it goes, subject to the rules.”',rule:classification==='practice'?'Practice result: deliberately excluded from match history.':record.guests.length?'Guest signing pending. No Cup credit until everyone signs and the result is confirmed.':r.pending?'The result remains recorded, awaiting confirmation or the Duke’s ruling.':r.eligible?'All winning teammates receive a win and all others are recorded in finishing order. Final Cup weighting awaits the Duke’s rules.':'The result is kept in the history but does not count toward the Cup.'});
      const box=make('div',undefined,'sd-confirm-box');const summary=make('div',undefined,'sd-report-summary');summary.append(make('strong',title),make('p',record.details));box.append(summary);
      if(record.disputed){verdict.append(box);return}
      if(record.guests.length){box.append(make('p','Invitation simulation: '+record.guests.join(', ')+'. No email is sent or retained.'));const b=make('button','Simulate guest signing the Book');b.type='button';b.onclick=()=>{for(const guest of record.guests)roster.add(guest);record.guests=[];for(const input of $('#sd-players').querySelectorAll('input[type=email]'))input.value='';review()};box.append(b)}
      if(!record.confirmed){const select=make('select');select.id='sd-confirm-player';for(const p of players)if(p.name!==reporter.name&&roster.has(p.name))addOption(select,p.name);const l=make('label','Simulate confirmation from another signed player');l.htmlFor=select.id;box.append(l,select);const confirm=make('button','Confirm result (practice)');confirm.type='button';confirm.disabled=!select.options.length;confirm.onclick=()=>{record.confirmed=true;record.details+=' · Confirmed by '+select.value;review()};const dispute=make('button','Dispute result','sd-secondary');dispute.type='button';dispute.onclick=()=>{record.disputed=true;review()};const actions=make('div',undefined,'sd-confirm-actions');actions.append(confirm,dispute);box.append(actions)}
      if(record.classification!=='friendly'&&record.classification!=='practice'&&(record.ratification==='pending'||record.classification==='pending')){const actions=make('div',undefined,'sd-confirm-actions');const approve=make('button','Simulate Duke’s approval'),decline=make('button','Simulate history-only ruling','sd-secondary');approve.type=decline.type='button';approve.onclick=()=>{record.ratification='approved';if(record.classification==='pending')record.classification='official';review()};decline.onclick=()=>{record.ratification='declined';record.classification='friendly';review()};actions.append(approve,decline);box.append(actions)}
      if(record.confirmed&&!r.pending){const percentage=players.map(p=>p.name+' '+Math.round(100*(groups.length-1-p.group)/(groups.length-1))+'%').join(' · ');box.append(make('p','Illustrative placement performance: '+percentage+'. No official Cup points computed.','sd-small'))}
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
      if(!checked('sd-confirmed')) return hold('“An honest account, I’m sure. We’ll wait for the other player before I ink it into the book.”','Independent confirmation is needed before this sample result enters the practice ledger.');
      if(active==='darts') {
        const winner=$('#sd-winner').value,loser=winner==='Nora'?'Finn':'Nora';
        return accept('“So the two of you agree. Grand. Into the book with it.”','One competitive result counts toward each player’s record. Under the draft framework, qualifying participation earns at least one Cup point, even when losing; the final Cup calculation is still pending.',winner+' defeated '+loser,winner+' 1 win · '+loser+' 1 loss');
      }
      return accept('“First, second, third. A proper result, not a family argument.”','Illustrative three-player performance: first 100%, second 50%, third 0%. Participation is tracked as well.','Nora first · Casey second · Finn third','100% · 50% · 0%');
    }
    if(active==='fitness') {
      const n=length('sd-duration');
      if(!Number.isFinite(n)||n<20) return {state:'refer',status:'Not yet qualified',say:'“A good start, but the full twenty minutes is the mark we’re trying to reach.”',rule:'The draft fitness example awards credit for qualifying 20-minute sessions.'};
      const factor=checked('sd-shared')?2:1,base=Math.floor(n/20),points=base*factor;
      return accept('“That’s honest work. '+(factor===2?'Better still, you brought company.':'A fair effort indeed.')+'”','Example: 1 fitness credit per completed 20-minute block; double for a shared workout. Final scoring is subject to the Duke’s approval.',n+' minutes'+(factor===2?' · shared':''),points+' fitness '+(points===1?'credit':'credits'));
    }
    if(active==='outdoors') {
      const n=length('sd-duration');
      if(!Number.isFinite(n)||n<=0)return {state:'refer',status:'Needs more detail',say:'“How many hours, exactly?”',rule:'Report your time in nature.'};
      const factor=checked('sd-shared')?2:1;
      return accept('“A fine outing. '+(factor===2?'The company earns its extra credit.':'Nature is good company, too.')+'”','Example: time in nature counts toward adventure; shared time receives double credit.',n+' hours'+(factor===2?' · shared':''),n*factor+' adventure credits');
    }
    const n=length('sd-length');
    if(!checked('sd-photo'))return hold('“A grand tale, but without a photograph I cannot tell a fine bass from a tall story.”','A catch requires photo evidence of the length. In the real game, top-five verified bass lengths are counted.');
    return accept('“A measured bass and a photograph? Now there’s a tale I can put in the book.”','Only verified lengths count toward the top-five total; this demo records a single catch.',n+'-inch bass',n+' inches toward top five');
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
    if(active==='submit') submitPractice();else showVerdict(rule());
  });
  $('#sd-reset').addEventListener('click',()=>{records.clear();renderLedger();showScenario(active)});
  showScenario(active);renderLedger();
}
