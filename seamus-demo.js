/* Guest-only, in-memory demonstration. No authentication, storage, AI calls or official score writes. */
function seamusDemoPage() {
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
      fields: '<p>Sample claim: Nora beat Finn at a new game that the Council has not approved.</p>',
      prompt: '“An excellent pastime, perhaps. But has it been ratified?”'
    }
  };
  const records = new Map();
  let active = 'submit';
  content.innerHTML =
    '<article class="pub-article sd-page"><a class="back-link" href="#blarney">← The Blarney Games</a>' +
    '<div class="sd-intro"><img class="sd-portrait" src="seamus-vintage.png" alt="Old-time photographic portrait of Séamus O’Rules with his ledger" onerror="this.hidden=true">'+
    '<div><p class="feature-kicker">GUEST PREVIEW · PRACTICE ONLY</p><h2>At Séamus’s table</h2><p class="sd-intro-quote">“Now then. Tell me what happened, and I’ll tell you what counts.”</p><p>Submit a practice game of your own, or try an example. Séamus will review the claim and show how another player could confirm the result.</p><p class="sd-small">Practice only: use nicknames or fictional names. This scripted demo uses draft rules; nothing is sent, saved permanently or added to official records.</p></div></div>'+
    '<section class="sd-panel" aria-labelledby="sd-select-title"><h3 id="sd-select-title">Choose a claim</h3><div class="sd-choices" role="group" aria-label="Practice submissions and sample claims"></div>'+
    '<div class="sd-claim"><h4 id="sd-claim-title"></h4><p class="sd-keeper" id="sd-prompt"></p><form id="sd-form"><div id="sd-fields"></div><button class="sd-primary" type="submit">Ask Séamus to rule</button></form></div>'+
    '<div id="sd-verdict" class="sd-verdict" role="status" aria-live="polite"><p>Choose your details, then ask Séamus to rule.</p></div></section>'+
    '<section class="sd-panel sd-ledger" aria-labelledby="sd-ledger-title"><div class="sd-ledger-head"><h3 id="sd-ledger-title">The practice ledger</h3><button type="button" id="sd-reset">Clear practice ledger</button></div><p class="sd-small">Confirmed practice games and accepted examples appear here for this session only. Repeat submissions of the same result update the existing entry. Official Cup standings await ratification.</p><div id="sd-records"></div></section>'+
    '<p class="sd-small">The Council has the final word. The official rules and scoring system are still being finalized.</p><p><a class="pill" href="#blarney">Return to the Blarney Games</a></p></article>';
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
    list.replaceChildren();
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
  function initPracticeFields() {
    const fields=$('#sd-fields');
    fields.innerHTML='<div class="sd-game-layout">'+
      '<div><label for="sd-game">Game played</label><select id="sd-game" required><option value="">Choose a game</option><option>English darts</option><option>American darts</option><option>Irish rings</option><option>Bankshot shuffleboard</option><option>FC Barcade / video game</option><option>Klask</option><option>Chess</option><option>Trivial Pursuit</option><option>Mahjong</option><option>Cornhole</option><option>Pickleball</option><option>Bowling</option><option value="other">Other game</option></select></div>'+
      '<div><label for="sd-date">Date played</label><input id="sd-date" type="date" required></div></div>'+
      '<div id="sd-custom-game" hidden><label for="sd-custom-name">Name of the game</label><input id="sd-custom-name" type="text" maxlength="60" placeholder="Enter game name"></div>'+
      '<label class="sd-check"><input type="checkbox" id="sd-own-ratified" checked> Treat this game as ratified for this practice run</label>'+
      '<label for="sd-format">Game format</label><select id="sd-format"><option value="individual">Individual players</option><option value="doubles">Doubles · 2 vs 2</option></select>'+
      '<div class="sd-game-layout"><div id="sd-count-wrap"><label for="sd-count">Number of players</label><select id="sd-count"><option>2</option><option>3</option><option>4</option><option>5</option><option>6</option><option>7</option><option>8</option></select></div>'+
      '<div><label for="sd-score">Final score (optional)</label><input id="sd-score" type="text" maxlength="65" placeholder="e.g. 3–2 or 501–420"></div></div>'+
      '<fieldset class="sd-finish-order"><legend id="sd-player-legend">Finishing order</legend><p class="sd-small" id="sd-player-help">List all players in order, with the winner first. Use nicknames or fictional names. This practice form uses a clear finishing order; ties are not supported yet.</p><div id="sd-players"></div></fieldset>'+
      '<label for="sd-reporter">Who is submitting the result?</label><select id="sd-reporter" required></select>'+
      '<label for="sd-notes">Anything Séamus should know? (optional)</label><textarea id="sd-notes" maxlength="250" rows="2" placeholder="e.g. Played best of three; finished at the pub"></textarea>';
    const today=new Date(),localDate=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
    $('#sd-date').max=localDate;$('#sd-date').value=localDate;
    const format=$('#sd-format'),count=$('#sd-count'),game=$('#sd-game'),reporter=$('#sd-reporter'),players=$('#sd-players');
    const ranks=['1st — Winner','2nd','3rd','4th','5th','6th','7th','8th'];
    const doubles=()=>format.value==='doubles';
    const memberLabels=['Winning team · player 1','Winning team · player 2','Other team · player 1','Other team · player 2'];
    const names=()=>[...players.querySelectorAll('input')].map(i=>i.value.trim());
    function refreshReporter() {
      const previous=reporter.value||(doubles()?'2':'1');
      reporter.replaceChildren();
      names().forEach((name,i)=>{
        const option=document.createElement('option');option.value=String(i);
        option.textContent=doubles()?(name?name+(i<2?' (winning team)':' (other team)'):memberLabels[i]):(name||ranks[i])+(i===0&&name?' (winner)':'');reporter.append(option);
      });
      reporter.value=Number(previous)<Number(count.value)?previous:(doubles()?'2':'1');
    }
    function refreshPlayers() {
      const previous=names();players.replaceChildren();
      players.classList.toggle('sd-doubles',doubles());
      let teamGroup=null;
      for(let i=0;i<Number(count.value);i++){
        if(doubles()&&i%2===0){teamGroup=document.createElement('fieldset');teamGroup.className='sd-team '+(i===0?'sd-team-winner':'');const legend=document.createElement('legend');legend.textContent=i===0?'Winning team':'Other team';teamGroup.append(legend);players.append(teamGroup);}
        const row=document.createElement('div');row.className='sd-player-field';
        const label=document.createElement('label');label.htmlFor='sd-name-'+i;label.textContent=doubles()?'Player '+(i%2+1):ranks[i];
        const input=document.createElement('input');input.id='sd-name-'+i;input.type='text';input.required=true;input.maxLength=45;input.autocomplete='off';input.placeholder=doubles()?'Teammate’s nickname':i===0?'Winner’s nickname':'Player '+(i+1)+' nickname';input.value=previous[i]||'';
        row.append(label,input);(doubles()?teamGroup:players).append(row);
      }
      refreshReporter();
    }
    let individualCount=count.value;
    format.addEventListener('change',()=>{
      if(doubles()){individualCount=count.value;count.value='4';}else count.value=individualCount;
      count.disabled=doubles();$('#sd-count-wrap').hidden=doubles();
      $('#sd-player-legend').textContent=doubles()?'Team result · 4 players':'Finishing order';
      $('#sd-player-help').textContent=doubles()?'Enter both winning teammates and both opponents. Order within each team does not matter; use nicknames or fictional names.':'List all players in order, with the winner first. Use nicknames or fictional names. This practice form uses a clear finishing order; ties are not supported yet.';
      $('#sd-score').placeholder=doubles()?'Winning team first, e.g. 21–15':'e.g. 3–2 or 501–420';
      refreshPlayers();reporter.value=doubles()?'2':'1';
    });
    refreshPlayers();count.addEventListener('change',refreshPlayers);
    players.addEventListener('input',refreshReporter);
    game.addEventListener('change',()=>{
      const other=game.value==='other';
      $('#sd-custom-game').hidden=!other;$('#sd-custom-name').required=other;
      $('#sd-own-ratified').checked=!other;
    });
    fields.addEventListener('input',()=>{if(verdict.querySelector('.sd-confirm-box'))showVerdict({state:'pending',status:'Result edited',say:'“A change to the story, is there? Very well.”',rule:'Submit the revised game before another player confirms it.'});});
  }
  function submitPractice() {
    const game=$('#sd-game').value==='other'?$('#sd-custom-name').value.trim():$('#sd-game').value;
    const players=[...$('#sd-players').querySelectorAll('input')].map(i=>i.value.trim());
    const doubles=$('#sd-format').value==='doubles';
    const winning=name=>players.indexOf(name)<(doubles?2:1);
    const resultText=doubles?'Winning team: '+players.slice(0,2).join(' & ')+' · Other team: '+players.slice(2).join(' & '):players.map((name,i)=>(i+1)+'. '+name).join(' · ');
    const reporter=Number($('#sd-reporter').value),date=$('#sd-date').value,score=$('#sd-score').value.trim(),notes=$('#sd-notes').value.trim();
    if(!game||!date||players.some(n=>!n)||new Set(players.map(n=>n.toLowerCase())).size!==players.length){
      showVerdict({state:'refer',status:'More details needed',say:'“Every player needs a distinct name, and I need a game and date.”',rule:'Enter the game, date and a distinct nickname for every player.'});return;
    }
    if(!$('#sd-own-ratified').checked){
      showVerdict({state:'refer',status:'Referred to the Council',say:'“Enjoy the game by all means, but the Council must approve it before I can record a result.”',rule:'The draft rules require competitive games to be nominated and ratified before counting.'});return;
    }
    if(reporter<(doubles?2:1)){
      showVerdict({state:'pending',status:'Needs a non-winning reporter',say:'“I’m delighted for the winner, but let’s hear it from someone else first.”',rule:doubles?'For this draft practice workflow, a player on the other team reports the result, and another participant confirms it. Select one of the losing teammates and resubmit.':'For this draft practice workflow, a non-winning player reports the result, and another participant confirms it. Select a different reporter and resubmit.'});return;
    }
    showVerdict({state:'pending',status:'Submitted · awaiting confirmation',say:'“A good account from '+players[reporter]+'. Now, would someone else who played kindly confirm it?”',rule:'The result has been submitted only within this practice demo. No credits are recorded until another participant confirms.'});
    const box=document.createElement('div');box.className='sd-confirm-box';
    const summary=document.createElement('div');summary.className='sd-report-summary';
    const title=document.createElement('strong');title.textContent=game+(doubles?' · Doubles':'')+' · '+date;
    const placement=document.createElement('p');placement.textContent=resultText;
    summary.append(title,placement);
    if(score){const p=document.createElement('p');p.textContent='Score: '+score;summary.append(p);}
    if(notes){const p=document.createElement('p');p.textContent='Notes: '+notes;summary.append(p);}
    const lab=document.createElement('label');lab.htmlFor='sd-confirm-player';lab.textContent='Simulate confirmation from another player';
    const select=document.createElement('select');select.id='sd-confirm-player';
    players.forEach((name,i)=>{if(i===reporter)return;const opt=document.createElement('option');opt.value=String(i);opt.textContent=name;select.append(opt);});
    const actions=document.createElement('div');actions.className='sd-confirm-actions';
    const confirm=document.createElement('button');confirm.type='button';confirm.textContent='Confirm result (practice)';
    const dispute=document.createElement('button');dispute.type='button';dispute.textContent='Dispute result';dispute.className='sd-secondary';
    actions.append(confirm,dispute);box.append(summary,lab,select,actions);verdict.append(box);
    confirm.addEventListener('click',()=>{
      const confirmer=players[Number(select.value)];
      const percent=players.map((name,i)=>name+' '+(doubles?(winning(name)?100:0):Math.round(100*(players.length-1-i)/(players.length-1)))+'%').join(' · ');
      const key='practice:'+JSON.stringify([game.toLowerCase(),date,doubles?'doubles':'individual',doubles?[players.slice(0,2).map(n=>n.toLowerCase()).sort(),players.slice(2).map(n=>n.toLowerCase()).sort()].sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))):players.map(n=>n.toLowerCase()).sort(),score]);
      showVerdict({state:'accepted',status:'Confirmed · entered in practice ledger',say:'“'+players[reporter]+' reported it and '+confirmer+' has confirmed it. Into the book it goes!”',rule:'Draft example: '+percent+'. '+(doubles?'Both winning teammates earn a win; both opponents earn a loss. ':'')+'Each qualifying participant can receive participation credit; official Cup calculations and ties await ratification. This ranking is only an illustration.',key,record:{title:game+(doubles?' · Doubles':'')+' · '+date,details:resultText+(score?' · Score: '+score:'')+' · Reported by '+players[reporter]+' · Confirmed by '+confirmer,credit:doubles?players.slice(0,2).join(' & ')+' win':players[0]+' wins'}});
    });
    dispute.addEventListener('click',()=>showVerdict({state:'refer',status:'Disputed · no entry recorded',say:'“Well now! It seems we have two accounts of the same game. No ink until we agree.”',rule:'A disputed game is not automatically counted. In this preview, revise the result and submit again, or refer it to the Council.'}));
  }

  function rule() {
    const checked=id=>Boolean($('#'+id)?.checked);
    const length=id=>Number($('#'+id)?.value);
    const accept=(say,rule,details,credit)=>({state:'accepted',status:'Accepted for practice',say,rule,record:{title:scenarios[active].title,details,credit}});
    const hold=(say,rule)=>({state:'pending',status:'Awaiting confirmation',say,rule});
    const refer=(say,rule)=>({state:'refer',status:'Referred to the Council',say,rule});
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
      return accept('“That’s honest work. '+(factor===2?'Better still, you brought company.':'A fair effort indeed.')+'”','Example: 1 fitness credit per completed 20-minute block; double for a shared workout. Final scoring is subject to Council approval.',n+' minutes'+(factor===2?' · shared':''),points+' fitness '+(points===1?'credit':'credits'));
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
