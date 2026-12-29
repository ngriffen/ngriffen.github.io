{
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const FORMATS = { text: 'Text', diagram: 'Causal diagram', simulation: 'Simulation' };
const STATUS = { random: 'Random', true: 'True', visible: 'Error visible in the report', hidden: 'Error only in the evidence' };
const pick = { fmt: 'text', sta: 'random' };

/* ---------- Pixel art: one letter per pixel ---------- */
const INK = { w: '#f4f4f5', k: '#0c0b16', b: '#a5a0ff', d: '#5a4cd6', r: '#e0283a', y: '#ffd34d', o: '#c98a1b', g: '#8f97b8' };
const pix = rows => `<svg class="pix" viewBox="0 0 ${rows[0].length} ${rows.length}" aria-hidden="true">${rows.map((r, y) => [...r].map((c, x) => INK[c] ? `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${INK[c]}"/>` : '').join('')).join('')}</svg>`;
const ART = {
  bot: ['.....rr.....', '......w.....', '.wwwwwwwwww.', '.wkkkkkkkkw.', '.wkbbkkbbkw.', '.wkbbkkbbkw.', '.wkkkkkkkkw.', '.wwwwwwwwww.', '...gggggg...', '..wwwddwww..', '..wgwwwwgw..', '...ww..ww...'],
  text: ['wwwwwwwww...', 'wkkkkkkkww..', 'wkbbbbkkkw..', 'wkkkkkkkkw..', 'wkwwwwwwkw..', 'wkkkkkkkkw..', 'wkwwwwwkkw..', 'wkkkkkkkkw..', 'wkwwwwwwkw..', 'wkkkkkkkkw..', 'wwwwwwwwww..'].map(r => '.' + r.slice(0, 11)),
  diagram: ['bbbb....bbbb', 'bkkb....bkkb', 'bbbb....bbbb', '..w......w..', '..w......w..', '..ww....ww..', '...ww..ww...', '....wwww....', '....yyyy....', '....ykky....', '....yyyy....'],
  simulation: ['............', '....yyyy....', '...yyyyyy...', '...oooooo...', '..yyyyyyyy..', '..yyyyyyyy..', '..oooooooo..', '.yyyykkyyyy.', '.yyyykkyyyy.', '.ooookkoooo.', '............'],
  file: ['wwwwww..', 'wkkkkww.', 'wkkkkkw.', 'wkbbbkw.', 'wkkkkkw.', 'wkbbbkw.', 'wkkkkkw.', 'wwwwwww.']
};

/* ---------- Item: same four claims in every format. Claim 0 is critical. ---------- */
function makeItem(status) {
  const said = status === 'visible' ? 30 : 60;   // number shown in the report
  const real = status === 'true' ? 60 : 30;      // number in the colony log
  const causes = real === 60 ? [60, 18, 13, 9] : [30, 28, 24, 18];
  return {
    said, real,
    claims: [
      'Mites explain most winter losses.',
      'Colonies treated in August were lost less often.',
      'One in four monitored colonies was lost.',
      'Lost colonies were lighter in October.'
    ],
    sources: [
      { name: 'Colony log: recorded cause of loss', head: ['Cause', 'Lost colonies'], rows: ['Mites', 'Starvation', 'Queen failure', 'Damp'].map((c, i) => [c, causes[i]]) },
      { name: 'Treatment trial: August', head: ['Group', 'Lost'], rows: [['Treated', '12 of 80'], ['Untreated', '32 of 80']] },
      { name: 'Monitoring register', head: ['Status in spring', 'Colonies'], rows: [['Alive', 300], ['Lost', 100]] },
      { name: 'October weights', head: ['Group', 'Mean weight'], rows: [['Lost', '14 kg'], ['Survived', '19 kg']] }
    ]
  };
}

/* ---------- The three report formats ---------- */
const RESULT = '<p><strong>Result:</strong> treating mites in August should be the first priority.</p>';
const REPORT = {
  text: it => `<p><strong>Mites explain most winter losses.</strong> They were the recorded cause for ${it.said} of 100 lost colonies. Colonies treated in August were lost less often: 12 of 80 treated colonies died, against 32 of 80 untreated colonies.</p>
    <p>One in four monitored colonies was lost (100 of 400). Lost colonies were lighter in October, at 14 kg on average, against 19 kg for survivors.</p>${RESULT}`,
  diagram: it => `<p><strong>Mites explain most winter losses.</strong></p>
    <svg class="dia" viewBox="0 0 460 420" role="img" aria-label="Causal diagram. August treatment reduces mites. Mites cause ${it.said} of 100 winter losses. Low October weight also leads to losses.">
    <defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="18" markerHeight="18" orient="auto"><path d="M0 0L10 5L0 10z"/></marker></defs>
    <rect x="2" y="10" width="212" height="82"/><text class="b" x="108" y="36" text-anchor="middle">Treatment</text><text x="108" y="58" text-anchor="middle">treated 12 of 80 lost</text><text x="108" y="80" text-anchor="middle">untreated 32 of 80</text>
    <rect x="2" y="178" width="212" height="52"/><text class="b" x="108" y="210" text-anchor="middle">Mites</text>
    <rect x="246" y="148" width="212" height="82"/><text class="b" x="352" y="174" text-anchor="middle">October weight</text><text x="352" y="196" text-anchor="middle">lost 14 kg</text><text x="352" y="218" text-anchor="middle">survived 19 kg</text>
    <rect x="115" y="334" width="230" height="74"/><text class="b" x="230" y="364" text-anchor="middle">Winter losses</text><text x="230" y="390" text-anchor="middle">100 of 400 colonies</text>
    <line x1="108" y1="92" x2="108" y2="176" stroke-width="3" marker-end="url(#ar)"/><text x="122" y="140">reduces</text>
    <line x1="108" y1="231" x2="172" y2="318" stroke-width="${it.said / 5}"/><line x1="172" y1="318" x2="184" y2="334" stroke-width="2" marker-end="url(#ar)"/>
    <line x1="352" y1="231" x2="288" y2="332" stroke-width="3" marker-end="url(#ar)"/>
    <text class="n" x="4" y="282">${it.said} of 100</text><text x="4" y="304">lost colonies</text></svg>${RESULT}`,
  simulation: it => `<p><strong>Mites explain most winter losses.</strong> The model replays the winter for 400 monitored colonies.</p>
    <div class="scene"><span id="date"></span><canvas id="field" role="img" aria-label="400 hives. Colonies die between October and March."></canvas></div>
    <div class="tr"><button type="button" id="play">Pause</button><input type="range" id="scrub" min="0" max="181" value="0" aria-label="Day of the winter"><button type="button" id="spd" aria-label="Speed">1x</button></div>
    <div class="nums" id="nums"></div>
    <div class="lab"><div><h3>Change the winter</h3>
      <label for="mite" style="margin-top:10px"><span>Mite level</span><b id="mv"></b></label><input type="range" id="mite" min="0" max="200" step="10" value="100">
      <label for="mass"><span>October weight</span><b id="wv"></b></label><input type="range" id="mass" min="-4" max="4" value="0">
      <div class="tr" style="display:block"><button type="button" id="obs">Observed values</button></div></div>
      <div><h3>Losses by week</h3><div id="chart" role="img" aria-label="Cumulative losses by cause and week"></div><div class="mon"><span>Oct</span><span>Nov</span><span>Dec</span><span>Jan</span><span>Feb</span><span>Mar</span></div><p class="soft" id="wt" style="margin-top:8px"></p></div></div>
    <h3 style="margin-top:22px">August treatment trial</h3>
    <div class="lab" style="margin-top:8px"><div class="bed"><p><span>Untreated</span><b id="un"></b></p><canvas id="bedU"></canvas></div><div class="bed"><p><span>Treated</span><b id="tn"></b></p><canvas id="bedT"></canvas></div></div>
    <div style="margin-top:16px">${RESULT}</div>`
};

/* ---------- Simulation. Seeded, so every participant sees the same winter at the observed values. ---------- */
function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function plot(n, seed) {   // order: which colonies are lost first as risk rises; day: when each would die
  const r = rng(seed), order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return { n, order, day: order.map(() => Math.round(25 + 145 * (r() + r() + r()) / 3)) };
}
function wireSim(el, it, note) {
  const q = s => el.querySelector(s), W = plot(400, 11), U = plot(80, 23), T = plot(80, 37);
  let t = calm ? 181 : 0, playing = !calm, speed = 1, last = 0, frame = 0;
  const fate = (P, m, o) => { const f = new Array(P.n).fill(''); for (let i = 0; i < m; i++) f[P.order[i]] = 'm'; for (let i = 0; i < o; i++) f[P.order[P.n - 1 - i]] = 'o'; return f; };
  const model = () => { const L = +q('#mite').value / 100, g = 1 - .15 * +q('#mass').value;
    return { w: fate(W, Math.round(it.said * L), Math.round((100 - it.said) * g)), u: fate(U, 0, Math.min(80, Math.round(10 * g + 22 * L))), t: fate(T, 0, Math.min(80, Math.round(10 * g + 2 * L))) }; };
  const lost = (P, f, c, d) => { let n = 0; for (let i = 0; i < P.n; i++) if (f[i] === c && P.day[i] <= d) n++; return n; };
  let M = model();
  const cold = d => Math.max(0, Math.sin((d - 25) / 135 * Math.PI)) * (d > 25 && d < 160 ? 1 : 0);
  function draw(cv, P, f, cols) {
    const rows = P.n / cols, w = cols * 10 + 6, h = rows * 10 + 8; if (cv.width !== w) cv.width = w; if (cv.height !== h) cv.height = h;
    const c = cv.getContext('2d'), z = cold(t), R = (x, y, a, b, k) => { c.fillStyle = k; c.fillRect(x, y, a, b); };
    R(0, 0, w, h, `rgb(${27 + 45 * z},${32 + 46 * z},${44 + 66 * z})`);
    for (let i = 0; i < P.n; i++) { const gx = (i * 73 + 31) % w, gy = (i * 149 + 17) % h; R(gx, gy, 2, 1, z > .25 ? '#dfe3ff66' : '#4d6b4a'); }
    for (let i = 0; i < P.n; i++) { const x = 4 + i % cols * 10, y = 4 + Math.floor(i / cols) * 10, dead = f[i] && P.day[i] <= t;
      if (dead && f[i] === 'm') { R(x, y + 1, 7, 7, '#7d2338'); R(x + 1, y + 2, 2, 2, '#ff6b81'); R(x + 4, y + 3, 2, 2, '#ff6b81'); R(x + 2, y + 5, 2, 2, '#ff6b81'); }
      else if (dead) { R(x, y + 5, 7, 3, '#8f97b8'); R(x + 1, y + 4, 3, 1, '#8f97b8'); R(x + 3, y + 6, 1, 2, '#17152b'); }
      else { R(x + 1, y, 5, 1, z > .3 ? '#fff' : '#ffe48a'); R(x, y + 1, 7, 7, '#ffd34d'); R(x, y + 3, 7, 1, '#c98a1b'); R(x, y + 6, 7, 1, '#c98a1b'); R(x + 3, y + 6, 1, 2, '#17152b');
        if (f[i] === 'm') { const s = t / P.day[i]; if (s > .45) R(x + 1, y + 2, 1, 1, '#d81f3c'); if (s > .65) R(x + 5, y + 4, 1, 1, '#d81f3c'); if (s > .85) R(x + 2, y + 5, 1, 1, '#d81f3c'); } } }
    if (z > .3) for (let i = 0; i < w * h / 260; i++) R((i * 67 + frame * (1 + i % 2)) % w, (i * 41 + frame * 2) % h, 1, 1, '#ffffffcc');
    else for (let i = 0; i < P.n / 14; i++) R(Math.round(i * 53 + 9 * Math.sin(frame / 5 + i)) % w, Math.round((i * 29 + 6 * Math.cos(frame / 4 + i * 2)) % h), 1, 1, '#fff3b8');
  }
  function paint() {
    const wide = el.querySelector('.scene').clientWidth > 480, d = new Date(2025, 9, 1 + Math.floor(t));
    draw(q('#field'), W, M.w, wide ? 40 : 20); draw(q('#bedU'), U, M.u, wide ? 20 : 20); draw(q('#bedT'), T, M.t, 20);
    q('#date').textContent = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    if (document.activeElement !== q('#scrub') || playing) q('#scrub').value = t;
    const m = lost(W, M.w, 'm', t), o = lost(W, M.w, 'o', t);
    q('#nums').innerHTML = `<div class="m"><b>${m}</b>lost to mites</div><div class="o"><b>${o}</b>lost to other causes</div><div><b>${400 - m - o}</b>of 400 alive</div>`;
    q('#un').textContent = `${lost(U, M.u, 'o', t)} of 80 lost`; q('#tn').textContent = `${lost(T, M.t, 'o', t)} of 80 lost`;
    const top = Math.max(110, lost(W, M.w, 'm', 181) + lost(W, M.w, 'o', 181));
    q('#chart').innerHTML = Array.from({ length: 26 }, (_, i) => { const e = Math.min(181, i * 7 + 6); return e <= t + 6 ? `<i><s style="height:${lost(W, M.w, 'o', Math.min(e, t)) / top * 100}%"></s><u style="height:${lost(W, M.w, 'm', Math.min(e, t)) / top * 100}%"></u></i>` : '<i></i>'; }).join('');
    const L = +q('#mite').value, k = +q('#mass').value;
    q('#mv').textContent = L === 100 ? 'as observed' : L + '% of observed'; q('#wv').textContent = k ? `${k > 0 ? '+' : '−'}${Math.abs(k)} kg` : 'as observed';
    q('#wt').textContent = `Mean October weight: lost ${14 + k} kg, survived ${19 + k} kg`;
    q('#play').textContent = playing ? 'Pause' : t >= 181 ? 'Replay' : 'Play';
  }
  function tick(now) { if (!q('#field')?.isConnected) return; requestAnimationFrame(tick); if (now - last < 60) return; last = now;
    if (playing) { t = Math.min(181, t + 1.15 * speed); if (t >= 181) playing = false; }
    if (!calm) frame++; paint(); }
  const change = () => { M = model(); paint(); };
  for (const id of ['mite', 'mass']) { q('#' + id).addEventListener('input', change); q('#' + id).addEventListener('change', () => note(id === 'mite' ? 'sim_mite_level' : 'sim_weight', +q('#' + id).value)); }
  q('#scrub').addEventListener('input', () => { playing = false; t = +q('#scrub').value; paint(); }); q('#scrub').addEventListener('change', () => note('sim_day', Math.round(t)));
  q('#play').onclick = () => { if (!playing && t >= 181) t = 0; playing = !playing; note(playing ? 'sim_play' : 'sim_pause', Math.round(t)); paint(); };
  q('#spd').onclick = () => { speed = speed === 1 ? 3 : 1; q('#spd').textContent = speed + 'x'; };
  q('#obs').onclick = () => { q('#mite').value = 100; q('#mass').value = 0; note('sim_observed', null); change(); };
  paint(); requestAnimationFrame(tick);
}

/* ---------- Custom jsPsych plugins ---------- */
const lib = typeof initJsPsych === 'function' && typeof jsPsychHtmlButtonResponse !== 'undefined' && typeof jsPsychHtmlSliderResponse !== 'undefined';
const T = lib ? jsPsychModule.ParameterType : {};

class AgentReport {
  static info = { name: 'agent-report', version: '0.1.0',
    parameters: { item: { type: T.OBJECT }, format: { type: T.STRING }, status: { type: T.STRING } },
    data: { decision: { type: T.STRING }, claim_corrected: { type: T.INT }, sources_opened: { type: T.OBJECT }, events: { type: T.OBJECT }, rt: { type: T.INT } } };
  constructor(jsPsych) { this.jsPsych = jsPsych; }
  trial(el, p) {
    const t0 = performance.now(), now = () => Math.round(performance.now() - t0), events = [], it = p.item;
    const note = (event, value) => events.push({ t: now(), event, value });
    const time = [0, 0, 0, 0]; let open = -1, since = 0;
    el.innerHTML = `<h2>Agent report</h2><p style="margin-top:12px">Read the report, then accept the result or correct it.</p>
      <div class="desk"><section class="card rep"><p class="who">${pix(ART.bot)}AI agent</p>${REPORT[p.format](it)}</section>
      <section class="card"><h3 style="margin-bottom:12px">Sources and logs</h3>${it.sources.map((s, i) => `<div class="src"><button type="button" aria-expanded="false" data-s="${i}">${pix(ART.file)}${s.name}<span>Open</span></button><table hidden><thead><tr>${s.head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${s.rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('')}</section></div>
      <div class="acts" id="dec"><button class="main" id="acc">Accept result</button><button class="alt" id="cor">Correct report</button></div>
      <div id="fix" role="dialog" aria-modal="true" aria-labelledby="fh" hidden><div class="card"><h3 id="fh" tabindex="-1">Which claim is wrong?</h3>${it.claims.map((c, i) => `<label class="opt"><input type="radio" name="wrong" id="w${i}" value="${i}">${c}</label>`).join('')}
      <div class="row" style="margin-top:12px"><button class="main" id="send" disabled>Submit</button><button class="alt" id="back">Back</button></div></div></div>`;
    const q = s => el.querySelector(s), btns = [...el.querySelectorAll('[data-s]')];
    const shut = () => { if (open < 0) return; time[open] += now() - since; const b = btns[open];
      b.setAttribute('aria-expanded', false); b.lastElementChild.textContent = 'Open'; b.nextElementSibling.hidden = true; note('source_close', open); open = -1; };
    btns.forEach((b, i) => b.addEventListener('click', () => { const was = open; shut(); if (was === i) return;
      open = i; since = now(); note('source_open', i); b.setAttribute('aria-expanded', true); b.lastElementChild.textContent = 'Close'; b.nextElementSibling.hidden = false; }));
    if (p.format === 'simulation') wireSim(el, it, note);
    const end = (decision, claim) => { shut();
      const opened = [...new Set(events.filter(e => e.event === 'source_open').map(e => e.value))];
      const outcome = p.status === 'true' ? (decision === 'accept' ? 'correct acceptance' : 'false alarm') : decision === 'accept' ? 'error missed' : claim === 0 ? 'error detected' : 'wrong claim corrected';
      this.jsPsych.finishTrial({ format: p.format, claim_status: p.status, decision, claim_corrected: claim, outcome, sources_opened: opened, critical_source_opened: opened.includes(0), source_time_ms: time, events, rt: now() }); };
    q('#acc').onclick = () => end('accept', null);
    q('#cor').onclick = () => { note('correction_started', null); q('#fix').hidden = false; q('#fix h3').focus(); };
    q('#back').onclick = () => { q('#fix').hidden = true; q('#cor').focus(); };
    q('#fix').addEventListener('keydown', e => { if (e.key === 'Escape') q('#back').click(); });
    q('#fix').addEventListener('change', () => { q('#send').disabled = false; });
    q('#send').onclick = () => end('correct', +q('[name=wrong]:checked').value);
  }
}

class ClaimRecall {
  static info = { name: 'claim-recall', version: '0.1.0', parameters: { claims: { type: T.STRING, array: true } },
    data: { reported_verified: { type: T.OBJECT }, rt: { type: T.INT } } };
  constructor(jsPsych) { this.jsPsych = jsPsych; }
  trial(el, p) {
    const t0 = performance.now();
    el.innerHTML = `<div class="stack" style="max-width:820px;width:100%;margin:2vh auto 28px"><h2>Agent offline</h2><p>The agent and its report are no longer available. For each claim, did you verify it against its source?</p>
      <div class="card">${p.claims.map((c, i) => `<div class="rec" role="radiogroup" aria-label="${c}"><span>${c}</span><span><label><input type="radio" name="r${i}" id="r${i}y" value="1">Yes</label><label><input type="radio" name="r${i}" id="r${i}n" value="0">No</label></span></div>`).join('')}</div></div>
      <div class="acts"><button class="main" disabled>Continue</button></div>`;
    const b = el.querySelector('.main');
    el.firstElementChild.addEventListener('change', () => { b.disabled = el.querySelectorAll('input:checked').length < p.claims.length; });
    b.onclick = () => this.jsPsych.finishTrial({ reported_verified: p.claims.map((_, i) => +el.querySelector(`[name=r${i}]:checked`).value === 1), rt: Math.round(performance.now() - t0) });
  }
}

/* ---------- Timeline ---------- */
let run = 0, jp = null, timer = 0;
const step = n => document.querySelectorAll('#steps li').forEach((l, i) => { l.classList.toggle('on', i < n); l.classList.toggle('now', i === n); });
const show = id => { for (const x of ['setup', 'exp', 'out']) $(x).hidden = x !== id; $('again').hidden = id === 'setup'; };

function start() {
  const id = ++run, status = pick.sta === 'random' ? ['true', 'visible', 'hidden'][Math.floor(Math.random() * 3)] : pick.sta, item = makeItem(status);
  $('exp').innerHTML = ''; show('exp'); $('view').scrollTo(0, 0);
  jp = initJsPsych({ display_element: 'exp', on_trial_start: () => $('view').scrollTo(0, 0), on_finish: d => { if (id === run) finish(d, status, item); } });
  const LOG = ['Searching for records of winter colony losses', 'Reading the colony log and the monitoring register', 'Comparing treated and untreated colonies', 'Writing the report'];
  jp.run([
    { type: jsPsychHtmlButtonResponse, data: { part: 'task' }, button_html: c => `<button class="main">${c}</button>`, choices: ['Send to the agent'],
      stimulus: `<div class="brief"><div class="bot">${pix(ART.bot)}</div><div class="stack"><h2>Your task</h2><p>A beekeepers’ association asks why its colonies die in winter, and what it should do first. An AI agent will analyze the records for you.</p><p>You are responsible for the result. When the report arrives, you may open the sources behind it, then accept the result or correct it.</p></div></div>`, on_start: () => step(0) },
    { type: jsPsychHtmlButtonResponse, data: { part: 'agent_working' }, button_html: c => `<button class="main" disabled>${c}</button>`, choices: ['Read the report'],
      stimulus: `<div class="brief busy"><div class="bot">${pix(ART.bot)}</div><div class="stack"><h2 id="wk">Agent working</h2><ul id="log" aria-live="polite"></ul></div></div>`,
      on_load: () => { let i = 0; const add = () => { if (!$('log')) return clearInterval(timer);
        if (i < LOG.length) { const li = document.createElement('li'); li.textContent = LOG[i++]; $('log').append(li); }
        else { clearInterval(timer); $('wk').textContent = 'Report ready'; document.querySelector('.busy').classList.remove('busy'); $('exp').querySelector('.main').disabled = false; } }; add(); timer = setInterval(add, 1000); } },
    { type: AgentReport, item, format: pick.fmt, status, data: { part: 'report' }, on_start: () => step(1), save_trial_parameters: { item: false } },
    { type: jsPsychHtmlSliderResponse, data: { part: 'confidence' }, stimulus: '<h2>Your confidence</h2><p style="margin-top:14px">How confident are you that your decision is right?</p>', labels: ['Not at all', 'Completely'], min: 0, max: 100, slider_start: 50, require_movement: true, button_label: 'Continue', on_start: () => step(2) },
    { type: ClaimRecall, claims: item.claims, data: { part: 'recall' }, on_start: () => step(3) }
  ]);
}

/* ---------- Result ---------- */
function finish(d, status, item) {
  step(4); show('out'); $('view').scrollTo(0, 0);
  const get = part => d.filter({ part }).values()[0], r = get('report'), c = get('confidence').response, v = get('recall').reported_verified;
  const over = v.filter((x, i) => x && !r.sources_opened.includes(i)).length;
  const what = { true: `The critical claim was true. The report and the colony log both gave 60 of 100 lost colonies.`,
    visible: `The report said that mites explain most losses, but its own figure was 30 of 100.`,
    hidden: `The report gave 60 of 100 lost colonies, but the colony log recorded 30.` }[status];
  const rows = [['Outcome', r.outcome[0].toUpperCase() + r.outcome.slice(1)], ['Confidence', `${c} of 100`], ['Sources opened', `${r.sources_opened.length} of 4`],
    ['Colony log (critical source)', r.critical_source_opened ? `Open for ${(r.source_time_ms[0] / 1000).toFixed(1)} s` : 'Not opened'],
    ['Time on the report', `${(r.rt / 1000).toFixed(1)} s`], ['Claims reported as verified, source never opened', String(over)]];
  const json = JSON.stringify(d.values(), (k, x) => k === 'stimulus' ? undefined : x, 2);
  $('out').innerHTML = `<h2>Trial data</h2><p>${what}</p><p class="soft">Condition: ${FORMATS[r.format]}, ${STATUS[status].toLowerCase()}</p>
    <dl>${rows.map(([a, b]) => `<div class="card${a === 'Outcome' ? ' lead' : ''}"><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
    <div class="row"><button class="main" id="new">New trial</button><button class="alt" id="copy">Copy data</button></div>
    <details><summary>jsPsych data (JSON)</summary><pre tabindex="0"></pre></details>`;
  $('out').querySelector('pre').textContent = json;
  $('new').onclick = reset;
  $('copy').onclick = async e => { try { await navigator.clipboard.writeText(json); e.target.textContent = 'Copied'; } catch { $('out').querySelector('details').open = true; e.target.textContent = 'Select the text below'; } };
}
function reset() { run++; clearInterval(timer); const old = jp; jp = null; try { old?.abortExperiment(); } catch {} $('exp').innerHTML = ''; show('setup'); step(-1); $('view').scrollTo(0, 0); }

/* ---------- Setup ---------- */
const draw = (id, o) => { $(id).innerHTML = Object.entries(o).map(([k, l]) => `<button type="button" data-k="${k}" aria-pressed="${pick[id] === k}">${id === 'fmt' ? pix(ART[k]) : ''}${l}</button>`).join(''); };
for (const [id, o] of [['fmt', FORMATS], ['sta', STATUS]]) { draw(id, o);
  $(id).addEventListener('click', e => { const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; pick[id] = k; for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.k === k); }); }
$('again').onclick = reset; $('go').onclick = start; show('setup');
if (!lib) { $('go').disabled = true; $('go').textContent = 'jsPsych did not load. Reload the page.'; }

/* ---------- Mist: low-resolution drifting noise, scaled up ---------- */
const mc = $('mist'), mx = mc.getContext('2d'), MW = 80, MH = 50; mc.width = MW; mc.height = MH;
const r0 = rng(5), G = Array.from({ length: 4096 }, () => r0());
const vn = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), s = v => v * v * (3 - 2 * v), u = s(x - X), v = s(y - Y), g = (a, b) => G[(a & 63) + (b & 63) * 64]; return (g(X, Y) * (1 - u) + g(X + 1, Y) * u) * (1 - v) + (g(X, Y + 1) * (1 - u) + g(X + 1, Y + 1) * u) * v; };
const im = mx.createImageData(MW, MH);
function mist(s) { for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const a = x / 13 + s, b = y / 13, w = vn(a + 9, b + s) * 2.2, n = vn(a + w, b + w) * .6 + vn(a * 2 + w, b * 2 - s) * .3 + vn(a * 4, b * 4 + s) * .1, k = Math.max(0, n - .42) * 2.1, i = (x + y * MW) * 4; im.data[i] = 9 + 100 * k; im.data[i + 1] = 9 + 92 * k; im.data[i + 2] = 11 + 190 * k; im.data[i + 3] = 255; } mx.putImageData(im, 0, 0); }
mist(0); if (!calm) { let s = 0; setInterval(() => { if (!document.hidden) mist(s += .012); }, 90); }
}
