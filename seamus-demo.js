/* Guest-only, in-memory demonstration. No authentication, storage, AI calls or official score writes. */
function seamusDemoPage() {
  const scenarios = {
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
  let active = 'darts';
  content.innerHTML =
    '<article class="pub-article sd-page"><a class="back-link" href="#blarney">← The Blarney Games</a>' +
    '<div class="sd-intro"><img class="sd-portrait" src="seamus-vintage.png" alt="Old-time photographic portrait of Séamus O’Rules with his ledger" onerror="this.hidden=true">'+
    '<div><p class="feature-kicker">GUEST PREVIEW · PRACTICE ONLY</p><h2>At Séamus’s table</h2><p class="sd-intro-quote">“Now then. Tell me what happened, and I’ll tell you what counts.”</p><p>Try a claim, answer the Keeper’s questions, and see how a result could be accepted, held for confirmation, or referred to the Council.</p><p class="sd-small">Illustrative draft rules. Fictional players. This scripted demo is not the official scoring system or a live AI chat, and nothing is saved or submitted.</p></div></div>'+
    '<section class="sd-panel" aria-labelledby="sd-select-title"><h3 id="sd-select-title">Choose a claim</h3><div class="sd-choices" role="group" aria-label="Sample claims"></div>'+
    '<div class="sd-claim"><h4 id="sd-claim-title"></h4><p class="sd-keeper" id="sd-prompt"></p><form id="sd-form"><div id="sd-fields"></div><button class="sd-primary" type="submit">Ask Séamus to rule</button></form></div>'+
    '<div id="sd-verdict" class="sd-verdict" role="status" aria-live="polite"><p>Choose your details, then ask Séamus to rule.</p></div></section>'+
    '<section class="sd-panel sd-ledger" aria-labelledby="sd-ledger-title"><div class="sd-ledger-head"><h3 id="sd-ledger-title">The practice ledger</h3><button type="button" id="sd-reset">Clear practice ledger</button></div><p class="sd-small">An accepted example appears here. A new accepted claim of the same type replaces the previous example. Category credits are shown separately; Cup standings await the Council’s ratification.</p><div id="sd-records"></div></section>'+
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
    verdict.className = 'sd-verdict';
    verdict.innerHTML = '<p>Choose your details, then ask Séamus to rule.</p>';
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
  $('#sd-form').addEventListener('submit',ev=>{
    ev.preventDefault();
    const result=rule();
    verdict.className='sd-verdict sd-'+result.state;
    verdict.replaceChildren();
    for(const [tag,cls,value] of [['strong','sd-status',result.status],['p','sd-speech',result.say],['p','sd-explanation',result.rule]]) {
      const el=document.createElement(tag);el.className=cls;el.textContent=value;verdict.append(el);
    }
    if(result.record){records.set(active,result.record);renderLedger();}
  });
  $('#sd-reset').addEventListener('click',()=>{records.clear();renderLedger();showScenario(active)});
  showScenario(active);renderLedger();
}
