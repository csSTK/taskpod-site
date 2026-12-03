{
const $ = id => document.getElementById(id);
const R = (s, l) => ({s, l});
const T = [
  {k:'SHOP-412', t:'Show VAT per line on the invoice PDF', p:'plain',
   text:'Show VAT on the invoice PDF. Round per line, not per total.\nAdd a test with a three-line invoice.',
   out:'The plain path: one session, one branch, one pull request. The pod is gone before you open the PR.',
   run:[R('running','$ git clone acme/shop · base main'),R('running','$ claude -p  (ticket text as the prompt)'),R('running','Reading src/billing/pdf.py, src/billing/totals.py'),R('running','Editing totals.py: round VAT per line item'),R('running','Adding test_three_line_invoice'),R('running','$ pytest  · all passed'),R('running','commit: Show VAT per line on invoice PDF'),R('pushing','push <b>claude/shop-412-vat-per-line</b>'),{end:'done'}]},
  {k:'SHOP-415', t:'Make checkout faster', p:'wavework',
   text:'Checkout feels slow. Make it faster.',
   out:'An unclear ticket stops with questions instead of guessing. Your answers go into the next run, and wavework plans, implements and reviews.',
   run:[R('running','$ git clone acme/shop · base main'),R('running','wavework: planning'),R('running','Planner: the ticket names no step, target or measure'),
     {ask:[['Which step is slow?',['Shipping rates','Payment','Cart']],['What counts as fast enough?',['Under 1 s','Twice as fast']]]},
     R('running','wavework: planning with your answers'),R('running','Plan: 3 beads · cache rates, batch the lookup, timing test'),R('running','Implementer 1/3 · cache rates'),R('running','Implementer 2/3 · batch the lookup'),R('running','Implementer 3/3 · timing test'),R('running','Review: 1 finding, fixed by the implementer'),R('running','$ pytest  · all passed'),R('pushing','push from inside the sandbox: <b>claude/shop-415-faster-checkout</b>'),{end:'done'}]},
  {k:'SHOP-418', t:'Rename Customer to Account everywhere', p:'plain',
   text:'Rename the Customer model to Account across the codebase,\nincluding migrations, API fields and docs.',
   out:'The plan limit pauses the task instead of failing it. Your other queued tasks wait for the reset too. Start now resumes it early.',
   run:[R('running','$ git clone acme/shop · base main'),R('running','$ claude -p  (ticket text as the prompt)'),R('running','Renaming Customer → Account: models, serializers, views'),R('running','Renaming Customer → Account: migrations, templates'),{limit:1},
     R('running','Resumed after the reset: continuing the rename'),R('running','Renaming Customer → Account: API fields, docs'),R('running','$ pytest  · all passed'),R('running','commit: Rename Customer to Account'),R('pushing','push <b>claude/shop-418-customer-to-account</b>'),{end:'done'}]},
  {k:'SHOP-421', t:'Fix the flaky order repository tests', p:'plain',
   text:'tests/orders fail about once in five runs.\nThey use Testcontainers for Postgres.',
   out:'Sandboxes have no Docker. Each pod has its own throwaway PostgreSQL 16, and the fix makes the tests use it when TASKPOD_POSTGRES_URL is set.',
   run:[R('running','PostgreSQL 16 ready on 127.0.0.1:5432 (this pod only)'),R('running','$ git clone acme/shop · base main'),R('running','$ claude -p  (ticket text as the prompt)'),R('running','No Docker here; TASKPOD_POSTGRES_URL is set'),R('running','conftest.py: use TASKPOD_POSTGRES_URL when set, else PostgresContainer'),R('running','Fresh database per test session; order ids no longer shared'),R('running','$ pytest tests/orders · 5 runs, all passed'),R('running','commit: Fix shared state in order repository tests'),R('pushing','push <b>claude/shop-421-flaky-order-tests</b>'),{end:'done'}]},
  {k:'SHOP-424', t:'Remove the deprecated /v1/export endpoint', p:'plain',
   text:'Delete the /v1/export endpoint and its tests.\nIt was replaced by /v2/export last quarter.',
   out:'Nothing to change means nothing to push: the task fails with "no changes" and no pull request is opened. The log stays on the task page.',
   run:[R('running','$ git clone acme/shop · base main'),R('running','$ claude -p  (ticket text as the prompt)'),R('running','Searching for /v1/export'),R('running','The route and its tests were already removed in an earlier commit'),R('running','Session ended without changes'),{end:'failed',why:'no changes'}]}
];
const ACTIVE = ['starting','running','pushing'], TERM = ['done','failed','cancelled'];
let tasks = [], cur = 0, sel = null, clock = 14*3600 + 120, pr = 318, uid = 0, sigB = '', sigD = '';
const hms = s => [Math.floor(s/3600)%24, Math.floor(s/60)%60, s%60].map(n => String(n).padStart(2,'0')).join(':');
const log = (t, m) => t.log.push('<i>' + hms(clock) + '</i>  ' + m);
const go = (t, s) => { t.st = s; if (t.hist[t.hist.length-1] !== s) t.hist.push(s); };
const color = p => p === 'wavework' ? '#2c5d7c' : '#d9481c';

$('pick').innerHTML = T.map((x, i) => `<button class="tk" type="button" style="--c:${color(x.p)}" data-i="${i}" aria-pressed="${i===0}"><small>${x.k} · ${x.p}</small><b>${x.t}</b></button>`).join('');
function choose(i){ cur = i; for (const b of $('pick').children) b.setAttribute('aria-pressed', b.dataset.i == i); $('ctext').textContent = T[i].k + '  ' + T[i].text; }
$('pick').addEventListener('click', e => { const b = e.target.closest('.tk'); if (b) choose(+b.dataset.i); });
choose(0);

function add(i){ const t = {id:++uid, x:T[i], st:'queued', hist:['queued'], pc:0, log:[], ans:{}, wait:0, pr:null};
  log(t, `Task created by you · ${t.x.k} · pipeline ${t.x.p} · queued`); tasks.push(t); sel = t.id; }
$('add').onclick = () => { add(cur); render(); };
$('addall').onclick = () => { T.forEach((_, i) => add(i)); sel = tasks[tasks.length-5].id; render(); };
$('reset').onclick = () => { tasks = []; sel = null; render(); };

const held = () => tasks.some(t => t.st === 'waiting');
function schedule(){
  if (held()) return;
  for (const t of tasks.filter(t => t.st === 'queued')) {
    const act = tasks.filter(o => ACTIVE.includes(o.st));
    if (act.length >= 2) break;
    if (t.x.p === 'wavework' && act.some(o => o.x.p === 'wavework')) continue;
    go(t, 'starting'); log(t, `Job taskpod-${t.x.k.toLowerCase()}-${t.id} created · runtimeClass kata`);
  }
}
function step(t){
  if (t.st === 'starting') { log(t, 'Pod running in taskpod-sandbox · egress through the proxy'); go(t, 'running'); return; }
  const e = t.x.run[t.pc++];
  if (e.ask) { t.ask = e.ask; e.ask.forEach((q, i) => t.ans[i] ??= 0); go(t, 'needs_input'); log(t, `<u>Stopped with ${e.ask.length} questions.</u> Answer them on the task page. Pod deleted.`); return; }
  if (e.limit) { t.resume = (Math.floor(clock/3600) + 1) * 3600; t.wait = 9; go(t, 'waiting'); log(t, `<u>Paused: plan limit, resumes at ${hms(t.resume).slice(0,5)} UTC.</u> Other queued tasks wait too.`); return; }
  if (e.end === 'done') { t.pr = pr++; go(t, 'done'); log(t, `Pull request <b>#${t.pr}</b> opened by the GitHub App · needs human review`); log(t, 'Pod deleted'); return; }
  if (e.end === 'failed') { go(t, 'failed'); log(t, `<em>Failed: ${e.why}.</em> Nothing to push, no pull request.`); log(t, 'Pod deleted'); return; }
  go(t, e.s); log(t, e.l);
}
function tick(){
  if (!tasks.some(t => !TERM.includes(t.st) && t.st !== 'needs_input')) return;
  clock += 9;
  for (const t of tasks) {
    if (t.st === 'waiting' && --t.wait <= 0) { if (t.resume > clock) clock = t.resume; log(t, 'Plan limit reset · queued again'); go(t, 'queued'); }
    else if (ACTIVE.includes(t.st)) step(t);
  }
  schedule(); render();
}

const lanes = [
  ['Queue', 'queued', 'Waits for a free slot: two running tasks per person, one wavework.'],
  ['Sandbox', 'starting running pushing', 'taskpod-sandbox. One pod per task.'],
  ['Waiting', 'waiting needs_input', 'Plan limit, or questions for you.'],
  ['Finished', 'done failed cancelled', 'Pod deleted. A PR, or a log to read.']];
function render(){
  $('clk').textContent = hms(clock);
  $('hold').textContent = held() ? 'queue held until the plan limit resets' : tasks.length ? tasks.filter(t => !TERM.includes(t.st)).length + ' open tasks' : 'yard empty';
  const s = tasks.map(t => t.id + t.st).join() + '|' + sel;
  if (s !== sigB) { sigB = s;
    $('board').innerHTML = lanes.map(([h, sts, sub], li) => {
      const here = tasks.filter(t => sts.split(' ').includes(t.st));
      return `<div class="lane${li===1?' fenced':''}"><h3>${h}</h3><div class="sub">${sub}</div>` +
        (here.length ? here.map(t => `<button class="box${TERM.includes(t.st)?' end':''}" type="button" data-id="${t.id}" style="--c:${color(t.x.p)}" aria-pressed="${t.id===sel}"><span class="k">${t.x.k}</span><span class="s">${t.st}${t.pr?' · PR #'+t.pr:''}</span></button>`).join('')
          : `<div class="empty">${li===0 && !tasks.length ? 'Add a ticket above' : 'empty'}</div>`) + '</div>'; }).join(''); }
  detail();
}
function detail(){
  const t = tasks.find(t => t.id === sel), d = $('detail');
  if (!t) { if (sigD !== 'none') { sigD = 'none'; d.innerHTML = '<div><p style="margin:0;color:var(--mute)">Queue a ticket to see its task page here: status, the path it took, the live log and the buttons you would have.</p></div>'; } return; }
  const s = t.id + t.st + JSON.stringify(t.ans);
  if (s !== sigD) { sigD = s;
    let act = '';
    if (t.st === 'needs_input') act = t.ask.map(([q, opts], qi) => `<div class="q"><p>${q}</p>${opts.map((o, oi) => `<button class="chip" type="button" data-q="${qi}" data-o="${oi}" aria-pressed="${t.ans[qi]===oi}">${o}</button>`).join('')}</div>`).join('') + '<div class="btns" style="margin-top:8px"><button class="b pri" type="button" data-a="answer">Send answers</button><button class="b" type="button" data-a="cancel">Cancel task</button></div>';
    else if (t.st === 'waiting') act = '<div class="btns"><button class="b pri" type="button" data-a="now">Start now</button><button class="b" type="button" data-a="cancel">Cancel task</button></div>';
    else if (!TERM.includes(t.st)) act = '<div class="btns"><button class="b" type="button" data-a="cancel">Cancel task</button></div>';
    else if (t.st === 'cancelled') act = '<div class="outcome">You cancelled this task. Its pod, if it had one, was deleted.</div>';
    else act = `<div class="outcome">${t.x.out}</div>`;
    d.innerHTML = `<div><pre id="lg" aria-live="polite"></pre></div><div>
      <small style="font:500 13px 'JetBrains Mono',monospace;color:var(--mute)">${t.x.k} · acme/shop · ${t.x.p}</small>
      <h3 style="margin:4px 0 10px">${t.x.t}</h3><span class="st ${t.st}">${t.st}${t.pr ? ' · PR #' + t.pr : ''}</span>
      <div class="path" aria-label="Path so far">${t.hist.map(h => `<span>${h}</span>`).join('<span aria-hidden="true">→</span>')}</div>${act}</div>`; }
  const lg = $('lg'), n = t.log.join('\n');
  if (lg.innerHTML !== n) { lg.innerHTML = n; lg.scrollTop = lg.scrollHeight; }
}
$('board').addEventListener('click', e => { const b = e.target.closest('.box'); if (b) { sel = +b.dataset.id; render(); } });
$('detail').addEventListener('click', e => {
  const t = tasks.find(t => t.id === sel); if (!t) return;
  const c = e.target.closest('.chip'); if (c) { t.ans[+c.dataset.q] = +c.dataset.o; detail(); return; }
  const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
  if (a === 'cancel') { const pod = ACTIVE.includes(t.st); go(t, 'cancelled'); log(t, 'Cancelled by you' + (pod ? ' · pod deleted' : '')); }
  if (a === 'now') { log(t, 'Start now pressed'); t.wait = 0; t.resume = 0; log(t, 'Queued again'); go(t, 'queued'); schedule(); }
  if (a === 'answer') { log(t, 'Answers saved: ' + t.ask.map(([q, o], i) => o[t.ans[i]]).join(' · ') + ' · queued again'); go(t, 'queued'); schedule(); }
  render();
});
render();
setInterval(tick, 750);

for (const b of document.querySelectorAll('[data-copy]')) b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($(b.dataset.copy).textContent); b.textContent = 'Copied'; }
  catch (e) { b.textContent = 'Select to copy'; }
  setTimeout(() => { b.textContent = 'Copy'; }, 1800);
});
}
