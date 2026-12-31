const SUPABASE_URL = 'https://pnymbstjrbfnalajvqef.supabase.co';
const SUPABASE_KEY = 'sb_publishable_rd536yZBzcnnatxXhJYt5w_8Vf0IuWQ';

const params = new URLSearchParams(location.search);
const IS_HOST = params.has('host');
const IS_TV = params.has('tv');
// ?rob and ?oscar. Phones like to capitalize the first letter, so any case works.
const TALKER = ['rob', 'oscar'].find(n => [...params.keys()].some(k => k.toLowerCase() === n)) || '';
const NAMES = { rob: 'Rob', oscar: 'Oscar', both: 'Rob and Oscar' };
const IS_LOCAL = params.has('local');
// without a connection there are no scores, so the podium goes too
const STEPS = DECK.filter(s => !s.skip && !(IS_LOCAL && s.type === 'podium'));
// short code for this exact deck, so two windows can be compared at a glance
const CODE = (() => {
  let n = 7;
  for (const c of JSON.stringify(DECK)) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return n.toString(36).slice(-4).toUpperCase();
})();
const ROF = STEPS.map((s, i) => i).filter(i => STEPS[i].type === 'rof');

const PLAYER_URL = location.origin + location.pathname.replace(/index\.html?$/i, '');
const SHORT_URL = PLAYER_URL.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
const sb = !IS_LOCAL && window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const uuid = () => crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
const isQ = s => s.type === 'tot' || s.type === 'rof';
const hasPick = s => isQ(s) || s.type === 'match' || (s.type === 'moves' && s.round < 3) || !!s.twist;
const stepAt = st => STEPS[st.step] || STEPS[0];
// The three live moves. Each round works out what's left from the votes in the rounds before it.
const MOVE_STEPS = STEPS.map((s, i) => i).filter(i => STEPS[i].type === 'moves');
function movesLeft(s, rows) {
  let left = s.moves.map((_, i) => i + 1);
  const pick = at => {
    const n = left.map(c => rows.filter(x => x.step === at && x.choice === c).length);
    return left[n.indexOf(Math.max(...n))];
  };
  MOVE_STEPS.filter(i => STEPS[i].round < s.round).forEach(i => { const w = pick(i); left = left.filter(c => c !== w); });
  return { left, won: pick(MOVE_STEPS.find(i => STEPS[i].round === s.round)) };
}
const moveRows = () => allRows(() => sb.from('dsc_picks').select('step, player_id, choice').in('step', MOVE_STEPS).order('step').order('player_id'));
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// only touch the page when something changed, otherwise videos restart
function put(el, html) { if (el._h !== html) { el.innerHTML = html; el._h = html; } }

const MARU = '<svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/></svg>';
const BATSU = '<svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4 20 20M20 4 4 20"/></svg>';

// Supabase hands back 1000 rows at most, and a full room goes past that
async function allRows(query) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await query().range(from, from + 999);
    if (error) throw error;
    out.push(...data);
    if (data.length < 1000) return out;
  }
}

function soon(fn, ms) {
  let t = 0;
  return () => { if (!t) t = setTimeout(() => { t = 0; fn(); }, ms); };
}

function qr(url) {
  try {
    const box = document.createElement('div');
    new QRCode(box, { text: url, width: 720, height: 720, colorDark: '#1A1421', colorLight: '#FFFFFF', correctLevel: QRCode.CorrectLevel.M });
    return box.querySelector('canvas').toDataURL('image/png');
  } catch { return ''; }
}

const next = st => {
  const s = stepAt(st);
  if (s.type === 'match' && st.phase === 'open') return { step: st.step, phase: 'live' };
  if (s.type === 'match' && st.phase === 'live') return { step: st.step, phase: 'revealed' };
  const half = s.twist || s.layout === 'event' || (s.type === 'moves' && s.round < 3) || s.type === 'rof' || s.type === 'intro' || s.type === 'stomp' || s.type === 'clip' || (s.type === 'tot' && !IS_LOCAL);
  if (half && st.phase === 'open') return { step: st.step, phase: 'revealed' };
  return st.step < STEPS.length - 1 ? { step: st.step + 1, phase: 'open' } : null;
};
// going back never reopens voting once people have seen the answer
const prev = st => {
  if ((stepAt(st).twist || stepAt(st).layout === 'event' || /clip|intro|stomp|match|moves/.test(stepAt(st).type)) && st.phase !== 'open') return { step: st.step, phase: 'open' };
  if (st.step < 1) return null;
  return { step: st.step - 1, phase: hasPick(STEPS[st.step - 1]) ? 'revealed' : 'open' };
};

function onKeys(go) {
  window.addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
    const k = e.key;
    if (k === 'ArrowRight' || k === 'PageDown' || k === ' ') { e.preventDefault(); go(next); }
    if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); go(prev); }
  });
}

/* ---------- phone ---------- */

const P_KEY = 'dsc_panel_player';
let me = load(P_KEY);
const P = { state: { step: 0, phase: 'open' }, pick: null, mine: {}, failed: false };

function bootPlayer() {
  $('view-player').classList.add('on');
  $('p-go').onclick = join;
  $('p-name').addEventListener('keydown', e => { if (e.key === 'Enter') join(); });
  $('p-edit').onclick = () => { $('p-join').hidden = false; $('p-stage').hidden = true; $('p-me').hidden = true; $('p-name').value = me ? me.name : ''; };
  $('p-stage').addEventListener('pointerdown', tap);
  setInterval(handIn, 900 + Math.random() * 300);
  $('p-stage').addEventListener('click', e => { const b = e.target.closest('[data-choice]'); if (b) vote(+b.dataset.choice); });
  if (me && me.name) startPlayer(); else $('p-join').hidden = false;
}

function join() {
  const name = $('p-name').value.trim().replace(/\s+/g, ' ').slice(0, 24);
  if (!name) { $('p-mean').textContent = 'Type a name first.'; return; }
  me = { id: me && me.id || uuid(), name };
  save(P_KEY, me);
  startPlayer();
}

async function startPlayer() {
  $('p-join').hidden = true; $('p-stage').hidden = false; $('p-me').hidden = false;
  $('p-who').textContent = me.name;
  drawPlayer();
  if (!sb) return;
  await sb.from('dsc_players').upsert({ id: me.id, name: me.name });
  await refreshPlayer();
  if (P.on) return;
  P.on = true;
  sb.channel('dsc-p')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'dsc_state' }, m => { if (m.new && m.new.phase) movePlayer(m.new); refreshPlayer(); })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'dsc_players' }, m => {
      if (me && m.old && m.old.id === me.id) { save(P_KEY, null); location.reload(); }
    })
    .subscribe();
  setInterval(() => { if (!document.hidden) refreshPlayer(); }, 9000 + Math.random() * 3000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshPlayer(); });
}

function movePlayer(st) {
  if (st.step !== P.state.step) { P.rowsAt = -1; P.pick = null; P.failed = false; window.scrollTo(0, 0); }
  if (st.phase !== P.state.phase || st.step !== P.state.step) { P.taps = 0; P.owed = 0; }
  P.state = st;
  drawPlayer();
}

/* the phone match: count taps here, hand them in about once a second */
function tap(e) {
  if (!e.target.closest('#p-push')) return;
  e.preventDefault();
  const now = Date.now();
  if (now - (P.tapAt || 0) < 45) return;
  P.tapAt = now;
  P.taps = (P.taps || 0) + 1; P.owed = (P.owed || 0) + 1;
  const n = $('p-count'); if (n) n.textContent = P.taps;
  if (navigator.vibrate) navigator.vibrate(12);
}
async function handIn() {
  if (!sb || !me || !P.owed || P.handing || P.state.phase !== 'live') return;
  const n = Math.min(P.owed, 25);
  P.handing = true;
  const r = await sb.rpc('dsc_tap', { p_player: me.id, p_step: P.state.step, p_side: P.pick || 1, p_add: n });
  if (!r.error && r.data) P.owed = Math.max(0, P.owed - n);
  P.handing = false;
}

async function refreshPlayer() {
  if (!sb || !me) return;
  const st = await sb.from('dsc_state').select('step, phase').eq('id', 1).maybeSingle();
  if (st.data) movePlayer(st.data);
  const s = stepAt(P.state), step = P.state.step;
  if (s.type === 'moves' && s.round < 3 && P.rowsAt !== step) {
    try { P.rows = await moveRows(); P.rowsAt = step; } catch { /* tries again on the timer */ }
  }
  if (hasPick(s) && !P.sending) {
    const r = await sb.from('dsc_picks').select('choice').eq('step', step).eq('player_id', me.id).maybeSingle();
    if (!r.error && step === P.state.step && !P.sending) P.pick = r.data ? r.data.choice : null;
  } else if (s.type === 'podium') {
    const r = await sb.from('dsc_picks').select('step, choice').eq('player_id', me.id);
    if (r.data) P.mine = Object.fromEntries(r.data.map(x => [x.step, x.choice]));
  }
  drawPlayer();
}

async function vote(choice) {
  if (P.state.phase !== 'open' || !sb) return;
  const step = P.state.step, was = P.pick;
  const send = () => sb.from('dsc_picks').upsert({ step, player_id: me.id, choice }, { onConflict: 'step,player_id' });
  P.pick = choice; P.failed = false; P.sending = true;
  drawPlayer();
  let r = await send();
  if (r.error) { // the panel may have been reset since this phone joined
    await sb.from('dsc_players').upsert({ id: me.id, name: me.name });
    r = await send();
  }
  P.sending = false;
  if (r.error && step === P.state.step) { P.pick = was; P.failed = true; }
  drawPlayer();
}

const wordList = s => s.words ? '<dl class="words">' + s.words.map(w => `<div><dt>${esc(w[0])}</dt><dd>${esc(w[1])}</dd></div>`).join('') + '</dl>' : '';
const extra = s => (s.phone ? `<p>${esc(s.phone)}</p>` : '') + wordList(s);
const watchList = () => '<h3>Sumo to watch</h3><ul class="watch">' + WATCH.map(w => `<li><b>${esc(w[0])}</b>${esc(w[1])}</li>`).join('') + '</ul>';

function rankFor(w, n) {
  const p = n ? w / n : 0;
  if (p >= .9) return ['Yokozuna', 'The top of the sheet. People bow to you now.'];
  if (p >= .72) return ['Ozeki', 'One rank from the top.'];
  if (p > .5) return ['Maegashira', 'Winning record. You’re moving up, and you get paid.'];
  return ['Jonokuchi', 'Losing record. The dishes are in the sink.'];
}

function drawPlayer() {
  const s = stepAt(P.state), open = P.state.phase === 'open';
  const btn = (c, cls, inner) => `<button type="button" class="btn ${cls}${P.pick && P.pick !== c ? ' off' : ''}" data-choice="${c}" aria-pressed="${P.pick === c}"${open ? '' : ' disabled'}>${inner}</button>`;
  const said = P.failed ? 'That didn’t go through. Tap it again.' : P.pick ? 'Got it. You can still switch.' : '';
  let h = '';

  if (s.type === 'lobby') {
    h = '<h2>You’re in</h2><p>Buttons show up here when there’s something to vote on. Keep this page open.</p>';
  } else if (s.type === 'intro') {
    h = '<h2>Look up</h2>';
  } else if (s.type === 'stomp') {
    h = '<h2>Phone down, feet wide</h2><p>Leg up, hold it, stomp, and yell “Yoisho!” Follow the screen. If you can’t stand, stomp from your seat.</p>';
  } else if (s.type === 'moves') {
    if (s.round === 3) h = '<h2>Look up</h2><p>You don’t want to miss this one.</p>';
    else if (!open) h = '<h2>Look up</h2><p>They’re about to do it.</p>';
    else if (P.rowsAt !== P.state.step) h = '<p>One second.</p>';
    else h = `<p class="q">${esc(s.title)}</p>${movesLeft(s, P.rows).left.map((c, i) => btn(c, i % 2 ? 'white two' : 'pink two', `<span>${esc(s.moves[c - 1].en)}<small>${esc(s.moves[c - 1].jp)}</small></span>`)).join('')}<p class="note">${said}</p>`;
  } else if (s.type === 'match' && open) {
    h = `<p class="q">Pick your wrestler. When it starts, tap as fast as you can.</p>${btn(1, 'pink tall', esc(s.a))}${btn(2, 'white tall', esc(s.b))}<p class="note">${P.failed ? said : P.pick ? 'Get your thumbs ready.' : ''}</p>`;
  } else if (s.type === 'match' && P.state.phase === 'live') {
    if (!P.pick) P.pick = Math.random() < .5 ? 1 : 2;
    h = `<button type="button" id="p-push" class="push ${P.pick === 1 ? 'pink' : 'white'}"><span>Push for ${esc(P.pick === 1 ? s.a : s.b)}</span><b id="p-count">0</b></button>`;
  } else if (s.type === 'match') {
    h = '<h2>Thumbs down</h2><p>Look up. The real one’s next.</p>';
  } else if (s.layout === 'event') {
    h = `<img src="${ROLLERTOWN.logo}" alt="${esc(s.name)}" style="width:62%;margin:0 auto 20px;background:#2F5562;padding:16px"><p>${esc(ROLLERTOWN.date)}<br>${esc(ROLLERTOWN.where)}</p><p style="margin-top:14px">${esc(ROLLERTOWN.extra)} ${esc(s.body[0])}</p><a class="btn pink" style="margin-top:22px" href="${ROLLERTOWN.link}" target="_blank" rel="noopener">Rollertown details</a><p class="note">${esc(ROLLERTOWN.artist)}</p>`;
  } else if (s.twist && open) {
    h = `<p class="q">${esc(s.title)}</p>${s.names.map((n, i) => btn(i + 1, i % 2 ? 'white' : 'pink', esc(n.who))).join('')}<p class="note">${said}</p>`;
  } else if (s.type === 'slide') {
    h = `<h2>${esc(s.twist ? (P.pick ? 'Got you. ' : '') + 'They’re all real.' : s.title)}</h2>${s.phone ? `<p style="margin-bottom:14px">${esc(s.phone)}</p>` : ''}${s.words ? `<p>${s.twist ? 'These are real too:' : 'Some words for this part:'}</p>` : ''}${wordList(s)}`;
  } else if (s.still) {
    h = `<h2>${esc(s.title)}</h2>${wordList(s)}`;
  } else if (s.type === 'clip') {
    h = `<h2>${esc(s.title)}</h2><p>Eyes up, this one’s a video.</p>`;
  } else if (s.type === 'tot' && !open) {
    h = `<h2>${P.pick ? 'You picked “' + esc(P.pick === 1 ? s.a : s.b) + '”' : 'Voting’s closed'}</h2>${extra(s)}`;
  } else if (s.type === 'tot') {
    h = `<p class="q">${esc(s.q)}</p>${btn(1, 'pink tall', esc(s.a))}${btn(2, 'white tall', esc(s.b))}<p class="note">${said}</p>`;
  } else if (s.type === 'rof' && open) {
    h = `<p class="q">${esc(s.statement)}</p>${btn(1, 'pink tall', MARU + 'Real')}${btn(2, 'white tall', BATSU + 'Fake')}<p class="note">${said}</p>`;
  } else if (s.type === 'rof') {
    const c = !P.pick ? 'n' : P.pick === s.answer ? 'w' : 'l';
    const truth = s.answer === 1 ? 'It’s real' : 'It’s fake';
    h = `<div class="star ${c}"><i></i><b>${c === 'w' ? truth + '. You got it.' : c === 'l' ? truth + '. That’s a loss.' : truth + '.'}</b></div>${s.phone ? extra(s) : `<p>${esc(s.fact)}</p>`}`;
  } else if (s.type === 'podium') {
    const res = ROF.map(i => !P.mine[i] ? 'n' : P.mine[i] === STEPS[i].answer ? 'w' : 'l');
    const w = res.filter(x => x === 'w').length, r = rankFor(w, ROF.length);
    h = `<h2>${w}-${ROF.length - w}</h2><div class="dots">${res.map(x => `<i class="${x}"></i>`).join('')}</div><p>White is a win, black is a loss. A dotted one means you sat out, and that counts as a loss too.</p><h3>${r[0]}</h3><p>${r[1]}</p>${watchList()}`;
  } else {
    h = `<h2>Come train with us</h2><p>${esc(PRACTICE.when)}<br>${esc(PRACTICE.where)}</p><p style="margin-top:14px">${esc(PRACTICE.who)} ${esc(PRACTICE.cost)}</p><a class="btn pink" style="margin-top:22px" href="${TRAINING_URL}" target="_blank" rel="noopener">How to join</a><a class="btn line" href="${ROLLERTOWN.link}" target="_blank" rel="noopener">Rollertown, April 24</a>${watchList()}<p class="made">${esc(CREDIT.text)}<br><a href="${CREDIT.link}" target="_blank" rel="noopener">${esc(CREDIT.site)}</a></p>`;
  }
  put($('p-stage'), h);
}

/* ---------- projector ---------- */

// Everything the deck needs is downloaded before the show and kept in memory,
// so slides come up right away even if the Wi-Fi drops later.
const KEPT = {}, HELD = [];

async function preload(tell) {
  const mine = new Set(), far = new Set();
  const add = u => { if (u) (/^https?:/.test(u) ? far : mine).add(u); };
  STEPS.forEach(s => {
    [s, s.still, ...(s.pair || []), ...(s.moves || [])].forEach(x => x && x.img && add(x.img[0]));
    add(s.imgA); add(s.imgB); add(s.file); add(s.top);
    if (s.type === 'clip' && !s.img) yt(s.yt).forEach(add);
  });
  if (STEPS.some(s => s.layout === 'event')) [ROLLERTOWN.back, ROLLERTOWN.logo, ROLLERTOWN.wrestlers].forEach(add);
  [CLUB.cowboyzuna, CLUB.wordmark, CLUB.ussf, CLUB.ifs].forEach(add);
  const total = mine.size + far.size;
  let done = 0;
  const step = () => tell(++done, total);
  tell(0, total);
  const look = u => new Promise(ok => {
    const i = new Image();
    i.onload = i.onerror = ok;
    i.src = u;
    HELD.push(i);
  });
  const grab = async u => {
    try {
      const r = await fetch(u, { cache: 'no-cache' });
      if (!r.ok) throw 0;
      KEPT[u] = URL.createObjectURL(await r.blob());
      if (!/\.mp4$/.test(u)) await look(KEPT[u]);
    } catch { if (!/\.mp4$/.test(u)) await look(u); }
    step();
  };
  const jobs = [...[...mine].map(u => () => grab(u)), ...[...far].map(u => () => look(u).then(step))];
  await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await jobs.shift()(); }));
}

function putTv(el, html) {
  if (el._h === html) return;
  el._h = html;
  el.innerHTML = html.replace(/ src="([^"]+)"/g, (m, u) => KEPT[u] ? ` src="${KEPT[u]}"` : m);
}

const V = { state: { step: 0, phase: 'open' }, players: [], picks: [] };

function bootTv() {
  $('view-tv').classList.add('on');
  V.join = qr(PLAYER_URL);
  V.train = qr(TRAINING_URL);
  // the click lets the browser play video with sound
  $('tv-start').onclick = () => { wake(); $('tv-start').hidden = true; const f = document.documentElement.requestFullscreen; if (f) f.call(document.documentElement).catch(() => {}); };
  window.addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    const at = stepAt(V.state);
    if (IS_LOCAL && at.type === 'moves' && /^[123]$/.test(k)) (V.cheer = V.cheer || {})[at.round] = +k;
    if (V.state.phase === 'live' && (k === 'a' || k === 'l')) M.keys[k === 'a' ? 0 : 1]++;
  });
  onKeys(async move => {
    wake();
    $('tv-start').hidden = true;
    const to = move(V.state);
    if (!to) return;
    if (IS_LOCAL) { V.state = to; drawTv(); return; }
    const pass = load('dsc_host_pass');
    if (pass) await sb.rpc('dsc_host_set', { pass, p_step: to.step, p_phase: to.phase });
  });
  if (!IS_LOCAL) $('tv-join').innerHTML = `Join in at <b>${esc(SHORT_URL)}</b>`;
  drawTv();
  preload((n, all) => { $('tv-start').innerHTML = n < all ? `<span>Loading pictures, ${n} of ${all}</span>` : `<span>Ready. Click to go full screen<br><small>Deck ${CODE}</small></span>`; });
  if (STEPS.some(s => s.type === 'clip' && !s.still)) ytReady(() => {});
  if (!sb) return;
  refreshTv();
  const again = soon(refreshTv, 300);
  sb.channel('dsc-tv')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'dsc_state' }, m => { if (m.new && m.new.phase) { V.state = m.new; if (stepAt(V.state).type === 'moves') { refreshTv(); return; } drawTv(); } again(); })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'dsc_players' }, again)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'dsc_picks' }, again)
    .subscribe();
  setInterval(refreshTv, 10000);
}

async function refreshTv() {
  try {
    const st = await sb.from('dsc_state').select('step, phase').eq('id', 1).maybeSingle();
    // while they stomp, only check whether the host moved on
    if (V.busy && (!st.data || (st.data.step === V.state.step && st.data.phase === V.state.phase))) return;
    if (st.data) V.state = st.data;
    const s = stepAt(V.state), step = V.state.step;
    V.players = await allRows(() => sb.from('dsc_players').select('id, name').order('created_at').order('id'));
    if (s.type === 'moves') { V.moves = await moveRows(); V.counted = V.state.phase === 'open' && s.round < 3 ? -1 : step; }
    if (hasPick(s)) V.picks = await allRows(() => sb.from('dsc_picks').select('step, player_id, choice').eq('step', step).order('player_id'));
    if (s.type === 'podium') V.picks = await allRows(() => sb.from('dsc_picks').select('step, player_id, choice, updated_at').in('step', ROF).order('step').order('player_id'));
  } catch { /* keep showing what we have, the timer tries again */ }
  drawTv();
}

// Tries each address in turn. YouTube answers a missing big thumbnail with a tiny grey one.
function nextPic(img) {
  const list = JSON.parse(img.dataset.more), box = img.closest('.pic');
  if (list.length) { img.dataset.more = JSON.stringify(list.slice(1)); img.src = list[0]; return; }
  img.remove();
  box.classList.add('bare');
  const holder = box.closest('.haspic');
  if (holder) holder.classList.remove('haspic');
}
function checkPic(img) { if (img.naturalWidth <= 120 && /ytimg/.test(img.src)) nextPic(img); }

function pic(s) {
  const list = s.img || [];
  const g = s.glyph ? `<div class="glyph${[...s.glyph].length > 1 ? ' two' : ''}" lang="ja" aria-hidden="true">${s.glyph}</div>` : '';
  const im = list.length ? `<img src="${esc(list[0])}" alt="" decoding="sync" data-more="${esc(JSON.stringify(list.slice(1)))}" onload="checkPic(this)" onerror="nextPic(this)">` : '';
  // a close-up that sits on top of the main picture
  if (s.top) return `<div class="pic two"><div><img src="${esc(s.top)}" alt="" decoding="sync" onerror="this.closest('.pic').classList.remove('two'); this.parentNode.remove()"></div><div>${im}</div></div>`;
  return `<div class="pic${list.length ? '' : ' bare'}"${s.at ? ` style="--at:${s.at}"` : ''}>${g}${im}${s.credit ? `<small>${esc(s.credit)}</small>` : ''}</div>`;
}

const ytSrc = s => `https://www.youtube.com/embed/${s.yt}?autoplay=1&enablejsapi=1${/^http/.test(location.origin) ? '&origin=' + encodeURIComponent(location.origin) : ''}&start=${s.start || 0}${s.end && !s.slow ? '&end=' + s.end : ''}${s.slow ? '&mute=1&controls=0' : ''}&rel=0&playsinline=1&iv_load_policy=3`;
const ytFrame = s => `<iframe src="${ytSrc(s)}" title="${esc(s.title)}" allow="autoplay; encrypted-media; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
function noFile(v) { const box = v.closest('.t-clip'); box.classList.remove('tall'); box.innerHTML = ytFrame(stepAt(V.state)); wireClip(); }

// YouTube's own player script. Clips still play without it, they just can't loop or fall back.
function ytReady(fn) {
  if (window.YT && YT.Player) { fn(); return; }
  (ytReady.q = ytReady.q || []).push(fn);
  if (ytReady.q.length > 1) return;
  window.onYouTubeIframeAPIReady = () => ytReady.q.splice(0).forEach(f => f());
  const tag = document.createElement('script');
  tag.src = 'https://www.youtube.com/iframe_api';
  tag.onerror = () => { ytReady.q = []; };
  document.head.appendChild(tag);
}

function wireClip() {
  const f = $('tv-stage').querySelector('.t-clip iframe');
  if (!f || f._on) return;
  f._on = true;
  let s = stepAt(V.state);
  ytReady(() => {
    if (!f.isConnected) return;
    new YT.Player(f, { events: {
      onReady: e => {
        if (!s.slow) return;
        const p = e.target;
        p.setPlaybackRate(s.slow);
        const t = setInterval(() => {
          if (!f.isConnected) { clearInterval(t); return; }
          if (p.getCurrentTime() >= s.end || p.getPlayerState() === 0) { p.seekTo(s.start, true); p.playVideo(); }
        }, 80);
      },
      // blocked or removed: show the picture instead of an error
      onError: e => {
        const box = $('tv-stage').querySelector('.t-clip');
        if (!box) return;
        // 100, 101 and 150 mean it isn't allowed. Anything else, try once more without the extras.
        if (/^(100|101|150)$/.test(e.data)) {
          s = { ...s, credit: 'YouTube said no (' + e.data + ')' };
          box.outerHTML = clipCard(s);
          return;
        }
        const again = document.createElement('iframe');
        again._on = true;
        again.allow = 'autoplay; encrypted-media; fullscreen';
        again.referrerPolicy = 'strict-origin-when-cross-origin';
        again.src = ytSrc(s).replace('&enablejsapi=1', '');
        box.replaceChildren(again);
      }
    } });
  });
}

const clipCard = s => `<div class="t-pre">${pic({ ...s, img: [...(s.img || []), ...yt(s.yt)] })}<div class="cap"><h2>${esc(s.title)}</h2>${s.line ? `<p>${esc(s.line)}</p>` : ''}</div></div>`;

function standings() {
  const by = {}, first = {};
  V.picks.forEach(p => {
    if (!STEPS[p.step] || STEPS[p.step].type !== 'rof') return;
    const t = Date.parse(p.updated_at);
    (by[p.player_id] = by[p.player_id] || {})[p.step] = { ok: p.choice === STEPS[p.step].answer, t };
    if (!(first[p.step] < t)) first[p.step] = t;
  });
  return V.players.map(p => {
    const mine = by[p.id] || {};
    const res = ROF.map(i => !mine[i] ? 'n' : mine[i].ok ? 'w' : 'l');
    const time = ROF.reduce((n, i) => n + (mine[i] && mine[i].ok ? mine[i].t - first[i] : 0), 0);
    return { name: p.name, res, wins: res.filter(x => x === 'w').length, time };
  }).filter(p => p.wins).sort((a, b) => b.wins - a.wins || a.time - b.time);
}

// Wi-Fi backup: no votes, so the host presses 1, 2 or 3 for whichever got the loudest cheer
function localMoves(s) {
  let left = s.moves.map((_, i) => i + 1), won = left[0];
  for (let n = 1; n <= s.round; n++) {
    if (n > 1) left = left.filter(c => c !== won);
    won = left[Math.min((V.cheer || {})[n] || 1, left.length) - 1];
  }
  return { left, won };
}

function drawTv() {
  const s = stepAt(V.state), open = V.state.phase === 'open';
  const picks = V.picks.filter(p => p.step === V.state.step);
  const one = picks.filter(p => p.choice === 1).length, two = picks.length - one;
  const voted = IS_LOCAL ? '' : `${picks.length} of ${V.players.length} in`;
  $('tv-join').hidden = IS_LOCAL || s.type === 'lobby';
  $('tv-join').classList.toggle('roll', s.layout === 'event');
  $('tv-ticker').hidden = s.type !== 'lobby' && s.type !== 'cta';
  let h = '';

  if (s.type === 'intro') {
    const kj = s.side === 'east' ? '東' : '西';
    h = open
      ? `<div class="t-dark"><span lang="ja">${kj}</span></div>`
      : `<div class="t-intro ${s.side}${s.img ? ' haspic' : ''}"><div class="who"><span class="kj" lang="ja" aria-hidden="true">${kj}</span><h1 style="--len:${Math.max(4, s.name.length)}">${esc(s.name)}</h1></div>${pic(s)}<div class="flash"></div></div>`;
  } else if (s.type === 'stomp') {
    h = `<div class="t-stomp"><div class="say"><h1 id="st-word">${esc(s.title)}</h1><p id="st-rep">${esc(s.line)}</p></div>${SHIKO}
      ${Array.from({ length: s.reps }, (_, i) => `<div class="spirit s${i + 1}">${SPIRIT}</div>`).join('')}</div>`;
  } else if (s.type === 'moves') {
    // wait for the final count, so the winner can't flip after it's on screen
    if ((!open || s.round === 3) && sb && V.counted !== V.state.step) return;
    const { left, won } = IS_LOCAL ? localMoves(s) : movesLeft(s, V.moves || []);
    const m = s.moves[won - 1], got = c => picks.filter(x => x.choice === c).length;
    const list = left.filter(c => c !== won).map(c => `<li>${esc(s.moves[c - 1].en)}, ${Math.round(got(c) / picks.length * 100)}%</li>`).join('');
    if (open && s.round < 3) h = `<div class="t-moves" style="--n:${left.length}"><div class="top"><h2>${esc(s.title)}</h2><p>${IS_LOCAL ? 'Loudest one wins' : voted}</p></div><div class="row">${left.map(c => `<article>${pic(s.moves[c - 1])}<h3>${esc(s.moves[c - 1].en)}</h3><p>${esc(s.moves[c - 1].jp)}</p></article>`).join('')}</div><small>${esc(MOVE_CREDIT)}</small></div>`;
    else h = `<div class="t-moves won">${pic({ ...m, credit: MOVE_CREDIT })}<div class="say"><h1>${esc(m.en)}!</h1><h2>${esc(m.jp)}</h2><p class="eye">${esc(m.watch)}</p>${s.round < 3 && picks.length ? `<ul>${list}</ul>` : ''}</div></div>`;
  } else if (s.type === 'match') {
    const who = `<div class="names"><h2>${esc(s.a)}</h2><h2>${esc(s.b)}</h2></div>`;
    h = open
      ? `<div class="t-match"><div class="top"><h1>${esc(s.title)}</h1></div>${RING}${who}<div class="nums"><p>${IS_LOCAL ? '' : one + ' in'}</p><p>${IS_LOCAL ? '' : two + ' in'}</p></div></div>`
      : `<div class="t-match live"><div class="top"><h1 id="m-word">Push!</h1><p id="m-sub"></p></div>${RING}${who}</div>`;
  } else if (s.type === 'lobby') {
    h = `<div class="t-lobby"><div class="l"><h1>Sumo in anime and manga</h1><div class="low"><div class="in"><p class="sub">and a little real life</p>
      ${IS_LOCAL ? '' : `<p class="count">${V.players.length ? plural(V.players.length, 'person').replace('persons', 'people') + ' in so far' : 'Scan the code to get your name up here'}</p>`}
      <div class="flags">${V.players.slice(-40).reverse().map(p => `<span class="flag">${esc(p.name)}</span>`).join('')}</div></div><img class="zuna" src="${CLUB.cowboyzuna}" alt="Dallas Sumo Club" onerror="this.remove()"></div></div>
      <div class="r">${IS_LOCAL ? '<h2>Starting soon</h2>' : `${V.join ? `<img src="${V.join}" alt="QR code to join">` : ''}<h2>Scan to play along</h2><p>${esc(SHORT_URL)}</p>`}</div></div>`;
  } else if (s.type === 'cta') {
    h = `<div class="t-lobby t-cta"><div class="l"><img src="${CLUB.wordmark}" alt="Dallas Sumo Club" onerror="this.remove()"><h1>Come train with us</h1>
      <p>${esc(PRACTICE.when)}<br>${esc(PRACTICE.where)}</p><p>${esc(PRACTICE.who)}</p><p>${esc(PRACTICE.cost)}</p><p>@dallassumoclub</p><p class="made">${esc(CREDIT.text)}, <b>${esc(CREDIT.site)}</b></p></div>
      <div class="r">${V.train ? `<img src="${V.train}" alt="QR code for training info">` : ''}<h2>Try a practice</h2><p>dallassumoclub.org/training</p></div></div>`;
  } else if (s.type === 'clip') {
    h = open || s.still
      ? clipCard(open ? s : { ...s, ...s.still })
      : `<div class="t-clip${s.file && s.tall ? ' tall' : ''}">${s.file && s.tall ? `<div><h1>${esc(s.title)}</h1><p>${esc(s.line)}</p></div>` : ''}${s.file ? `<video src="${esc(s.file)}" autoplay playsinline onerror="noFile(this)"></video>` : ytFrame(s)}</div>`;
  } else if (s.type === 'tot') {
    const pa = picks.length ? Math.round(one / picks.length * 100) : 50;
    const side = (kj, dir, txt, n, img, whole) => img
      ? `<div class="side has${whole ? ' all' : ''}" style="--n:${n}">${pic({ img: [img], glyph: kj })}${open ? '' : `<div class="pct">${n}%</div>`}<div class="bar"><h3>${esc(txt)}</h3></div></div>`
      : `<div class="side" style="--n:${n}"><div class="${open ? 'dir' : 'pct'}">${open ? `<span lang="ja">${kj}</span><small>${dir}</small>` : n + '%'}</div><h3>${esc(txt)}</h3></div>`;
    h = `<div class="t-tot"><div class="top"><h2>${esc(s.q)}</h2><p>${IS_LOCAL ? 'Hands up' : open ? voted : plural(picks.length, 'vote')}</p></div>
      <div class="sides${open ? '' : ' shown'}">${side('東', 'East', s.a, pa, s.imgA, s.wholeA)}${side('西', 'West', s.b, 100 - pa, s.imgB)}</div></div>`;
  } else if (s.type === 'rof') {
    h = open
      ? `<div class="t-rof"><div class="ask"><h2>${esc(s.statement)}</h2></div><p class="votes">${voted}</p><div class="pads"><div>${MARU}Real</div><div>${BATSU}Fake</div></div></div>`
      : `<div class="t-ans ${s.answer === 1 ? 'real' : 'fake'}${s.img ? ' haspic' : ''}${s.wide ? ' wide' : ''}"><div class="say"><p class="was">${esc(s.statement)}</p><div class="res">${s.answer === 1 ? MARU + 'Real' : BATSU + 'Fake'}</div><p class="fact">${esc(s.fact)}</p>${picks.length ? `<p class="was">${one} said real, ${two} said fake</p>` : ''}</div>${s.img ? pic(s) : ''}</div>`;
  } else if (s.type === 'podium') {
    h = `<div class="t-pod">${standings().slice(0, 3).map(p => `<div class="place"><h2>${esc(p.name)}</h2><h3 class="rec">${p.wins}-${ROF.length - p.wins}</h3><div class="dots">${p.res.map(x => `<i class="${x}"></i>`).join('')}</div></div>`).join('') || '<h2>Counting the votes</h2>'}</div>`;
  } else if (s.layout === 'pair') {
    h = `<div class="t-pair"><h2>${esc(s.title)}</h2><div class="two">${s.pair.map(p => `<article>${pic(p)}<div><h3>${esc(p.name)}</h3><p>${esc(p.text)}</p></div></article>`).join('')}</div></div>`;
  } else if (s.layout === 'names') {
    h = `<div class="t-names${open ? '' : ' told'}${s.twist ? ' bars' : ''}"><h2>${esc(open ? s.title : s.twist)}</h2><div class="row">${s.names.map((n, i) => `<div>${s.twist ? `<div class="fill" style="--p:${!open && picks.length ? Math.round(picks.filter(p => p.choice === i + 1).length / picks.length * 100) : 0}%"></div>` : ''}<div class="kj" lang="ja" style="--n:${n.kj.length}">${n.kj}</div><h3>${esc(n.who)}</h3>${s.twist && !open && picks.length ? `<p class="got">${Math.round(picks.filter(p => p.choice === i + 1).length / picks.length * 100)}% said fake</p>` : ''}<p>${s.twist && open ? '' : esc(n.name)}</p></div>`).join('')}</div>${s.twist && open ? `<p class="in">${IS_LOCAL ? 'Hands up' : voted}</p>` : ''}</div>`;
  } else if (s.layout === 'event') {
    V.event = V.event || qr(ROLLERTOWN.link);
    const back = `<img class="back" src="${ROLLERTOWN.back}" alt="" decoding="sync">`;
    const guys = `<img class="guys" src="${ROLLERTOWN.wrestlers}" alt="" decoding="sync">`, logo = `<img class="logo" src="${ROLLERTOWN.logo}" alt="5th Annual Rollertown Showdown Sumo Tournament" decoding="sync">`;
    h = open
      ? `<div class="t-event full">${back}<div class="poster">${guys}${logo}<div class="bill"><p>${ROLLERTOWN.days.map(d => `<span>${esc(d)}</span>`).join('')}</p><h1>East vs West</h1><p class="hosts">${esc(ROLLERTOWN.hosts)}</p></div></div><small>${esc(ROLLERTOWN.artist)}</small></div>`
      : `<div class="t-event">${back}${guys}<small>${esc(ROLLERTOWN.artist)}</small><div class="say"><h1>${esc(s.title)}</h1><div class="pairup">${logo}${V.event ? `<figure><img src="${V.event}" alt="QR code for Rollertown"><figcaption>Scan for details</figcaption></figure>` : ''}</div><div><p class="when">${esc(ROLLERTOWN.date)}</p><p>${esc(ROLLERTOWN.where)}<br>${esc(ROLLERTOWN.extra)}</p><p class="more">${esc(s.body[0])}</p></div></div></div>`;
  } else if (s.layout === 'table') {
    h = `<div class="t-table"><h2>${esc(s.title)}</h2><table><thead><tr>${s.cols.map(c => c ? `<th>${esc(c)}</th>` : '<td></td>').join('')}</tr></thead><tbody>${s.rows.map(r => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table></div>`;
  } else if (s.layout === 'banzuke') {
    h = `<div class="t-ban"><div class="in"><h2>${esc(s.title)}</h2><div class="sheet">${s.tiers.map(t => `<div><span class="jp" lang="ja">${t.jp}</span><span><h3>${esc(t.name)}</h3><p>${esc(t.text)}</p></span><h3 class="nar">${esc(t.nar)}</h3></div>`).join('')}</div></div></div>`;
  } else {
    h = `<div class="t-scene${s.flip ? ' flip' : ''}${s.whole ? ' whole' : ''}"><div class="say"><h2>${esc(s.title)}</h2>${s.body.map(b => `<p>${b}</p>`).join('')}${s.logos ? `<div class="logos"><img src="${CLUB.ussf}" alt="US Sumo Federation" onerror="this.remove()"><img src="${CLUB.ifs}" alt="International Sumo Federation" onerror="this.remove()"></div>` : ''}</div>${pic(s)}</div>`;
  }
  putTv($('tv-stage'), h);
  enter(s);
  wireClip();
}

/* ---------- sound, stomp, match ---------- */

let AC = null;
function wake() {
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); } catch {}
}
function tone(at, from, to, len, vol, type, out) {
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + len * .6);
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(.001, at + len);
  o.connect(g).connect(out || AC.destination);
  o.start(at); o.stop(at + len);
}
function drum(vol = 1) {
  if (!AC) return;
  const t = AC.currentTime + .01;
  tone(t, 130, 42, 1.1, .95 * vol); tone(t, 260, 70, .25, .5 * vol, 'triangle');
}
// wooden clappers, slow at first and then a rattle
function clappers() {
  if (!AC) return;
  let t = AC.currentTime + .3, gap = .85;
  for (let i = 0; i < 22; i++) {
    tone(t, 2300, 1900, .09, .5, 'triangle'); tone(t, 3400, 3000, .05, .25, 'square');
    t += gap; gap = Math.max(.07, gap * .82);
  }
}
function shake() {
  const el = $('tv-stage');
  el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
}

// front view, one leg swings up
const halfLeg = `<path class="skin ln" d="M296 356 C350 338 430 354 470 402 C488 426 480 472 470 518 L490 538 C502 552 494 562 480 562 L408 562 C396 562 393 548 396 532 C399 500 397 472 388 450 C358 448 320 434 292 414Z"/><path class="thin" d="M440 562 V552 M458 562 V551 M474 561 L473 552 M402 452 C414 446 424 436 428 424"/>`;
const halfArm = `<path class="skin ln" d="M396 206 C446 212 476 250 482 290 C487 326 478 356 464 384 C456 402 428 402 422 384 C430 354 436 326 428 304 C418 282 396 266 382 250Z"/><path class="thin" d="M436 396 C434 386 436 378 440 372 M450 394 C450 384 452 376 456 370"/><path class="tape" d="M432 338 L483 332 C482 344 480 354 477 362 L427 366Z"/>`;
const flip = x => `<g transform="translate(600 0) scale(-1 1)">${x}</g>`;
// Each piece is its own picture, so the browser draws it once and then only moves it.
const piece = (c, x) => `<svg class="${c}" viewBox="0 0 600 600">${x}</svg>`;
const SHIKO = `<div class="shiko art e" aria-hidden="true"><div class="man" id="st-man">${piece('leg l', flip(halfLeg))}${piece('leg r', halfLeg)}${piece('body', `
  <path class="belt ln" d="M264 396 L336 396 L330 462 C316 476 284 476 270 462Z"/>
  <path class="skin ln" d="M300 164 C396 164 444 232 438 302 C432 366 376 396 300 396 C224 396 168 366 162 302 C156 232 204 164 300 164Z"/>
  <path class="thin" d="M212 262 C238 292 280 290 297 268 M388 262 C362 292 320 290 303 268 M297 326 q3 8 6 0"/>
  <path class="belt ln" d="M166 330 C216 382 384 382 434 330 C440 356 430 382 412 396 C352 424 248 424 188 396 C170 382 160 356 166 330Z"/>
  <path class="fold" d="M166 348 C222 398 378 398 434 348 M174 370 C230 412 370 412 426 370"/>
  <path class="str" d="M232 414 q-6 26 -2 50 M252 418 q-4 28 0 54 M348 418 q4 28 0 54 M368 414 q6 26 2 50"/>
  ${flip(halfArm)}${halfArm}
  <circle class="skin ln" cx="238" cy="124" r="13"/><circle class="skin ln" cx="362" cy="124" r="13"/>
  <path class="hair" d="M274 54 C256 26 284 10 300 24 C316 10 344 26 326 54Z"/>
  <path class="skin ln" d="M300 50 C346 50 364 84 362 120 C360 162 336 184 300 184 C264 184 240 162 238 120 C236 84 254 50 300 50Z"/>
  <path class="hair" d="M237 112 C232 62 266 42 300 42 C334 42 368 62 363 112 C348 86 328 78 300 78 C272 78 252 86 237 112Z"/>
  <path class="brow" d="M260 104 L288 114 M340 104 L312 114"/><circle cx="277" cy="126" r="4.5"/><circle cx="323" cy="126" r="4.5"/>
  <path class="thin" d="M300 128 q9 14 -4 15"/><circle class="blush" cx="258" cy="144" r="9"/><circle class="blush" cx="342" cy="144" r="9"/>
  <path class="thin shut" d="M284 162 q16 -6 32 0"/>`)}${piece('yell', `<path class="mouth" d="M280 154 C290 148 310 148 320 154 C322 172 312 180 300 180 C288 180 278 172 280 154Z"/>`)}</div></div>`;
const SPIRIT = `<svg viewBox="0 0 120 130"><path class="gh" d="M60 6 C64 24 104 34 104 74 C104 104 86 116 74 124 C70 114 62 114 58 124 C50 116 42 112 36 120 C22 108 16 94 16 74 C16 44 44 34 60 6Z"/><path class="gl" d="M34 58 L52 68 M86 58 L68 68"/><circle cx="46" cy="76" r="5"/><circle cx="74" cy="76" r="5"/><path class="gm" d="M44 94 L50 88 L56 94 L62 88 L68 94 L76 88"/></svg>`;
// side view, locked up. Drawn once, flipped for the other guy.
const man = cls => `<g class="${cls}"><g class="body">
  <g class="far">
    <path class="skin2 ln leg2" d="M-118 -172 C-58 -190 8 -156 34 -116 C48 -92 40 -58 32 -26 C46 -20 66 -14 72 -6 C74 0 68 2 60 2 L-20 2 C-30 -16 -22 -46 -28 -66 C-62 -66 -110 -84 -132 -108Z"/>
    <path class="thin" d="M44 2 L42 -7 M56 2 L54 -6"/>
  </g>
  <path class="belt ln" d="M-112 -112 L-44 -104 C-46 -78 -62 -62 -88 -64 C-104 -68 -112 -88 -112 -112Z"/>
  <path class="skin ln leg1" d="M-66 -148 C-74 -92 -124 -58 -172 -46 C-196 -38 -214 -28 -224 -16 C-208 -12 -196 -8 -194 -2 C-194 3 -200 4 -208 4 L-262 4 C-280 2 -284 -12 -276 -26 C-264 -54 -244 -84 -216 -106 C-206 -152 -176 -196 -122 -204Z"/>
  <path class="belt ln strap" d="M-186 -178 C-200 -158 -209 -132 -215 -106 C-200 -110 -182 -124 -164 -140Z"/>
  <path class="thin" d="M-206 -84 C-196 -76 -184 -72 -172 -72 M-214 4 L-216 -5 M-204 3 L-206 -6"/>
  <path class="skin ln" d="M-170 -150 C-206 -204 -160 -266 -86 -294 C-34 -312 26 -300 38 -256 C46 -226 36 -200 14 -182 C22 -146 -2 -108 -46 -98 C-92 -90 -142 -110 -170 -150Z"/>
  <path class="shade" d="M14 -182 C22 -146 -2 -108 -46 -98 C-64 -94 -84 -96 -102 -102 C-52 -112 -18 -140 -14 -178 C-6 -176 6 -176 14 -182Z"/>
  <path class="thin" d="M14 -182 C2 -172 -18 -172 -32 -184"/>
  <path class="belt ln" d="M11 -150 C-34 -128 -122 -158 -182 -213 C-188 -194 -185 -172 -170 -150 C-142 -110 -92 -90 -46 -98 C-20 -104 2 -122 11 -150Z"/>
  <path class="fold" d="M4 -134 C-44 -114 -124 -138 -186 -196 M-10 -118 C-54 -102 -128 -118 -178 -168"/>
  <g transform="rotate(-24 -200 -192)"><rect class="belt ln" x="-224" y="-226" width="42" height="66" rx="13"/><path class="fold" d="M-211 -222 V-164 M-197 -224 V-162"/><rect class="belt ln" x="-230" y="-204" width="54" height="21" rx="9"/></g>
  <path class="str" d="M-22 -106 q6 28 -2 54 M-39 -100 q5 30 -4 58 M-56 -97 q4 30 -6 58 M-73 -96 q2 28 -8 52"/>
  <g class="head" transform="translate(34 -300) rotate(16)">
    <path class="hair" d="M-26 -52 C-46 -66 -28 -90 -6 -80 C8 -94 34 -82 24 -66 C16 -54 -8 -46 -26 -52Z"/>
    <path class="skin ln" d="M-38 -14 C-40 -52 4 -62 28 -44 C38 -36 40 -24 39 -14 L50 2 C53 9 46 12 40 11 C43 17 41 21 38 23 C41 34 32 46 12 47 C-12 48 -34 36 -40 14Z"/>
    <path class="hair" d="M-42 12 C-56 -40 -18 -66 14 -59 C28 -56 36 -48 37 -36 C18 -42 4 -34 -2 -18 C-6 -8 -14 -8 -16 4 C-20 20 -34 24 -42 12Z"/>
    <path class="skin ln s" d="M-14 -4 C-4 -10 4 0 -2 10 C-6 18 -16 16 -17 8Z"/>
    <circle class="blush" cx="20" cy="14" r="8"/>
    <g class="mad"><path class="brow" d="M13 -21 L36 -11"/><path class="eye" d="M20 -4 L35 -3"/><path class="teeth" d="M20 25 L38 20 L37 30 L23 34Z"/><path class="thin" d="M29 22 L30 32"/></g>
    <g class="oops"><path class="brow" d="M14 -20 Q24 -28 34 -20"/><circle class="white" cx="26" cy="-6" r="7.5"/><circle cx="28" cy="-6" r="2.8"/><path class="mouth" d="M24 24 C30 18 38 20 37 28 C36 36 26 36 24 24Z"/></g>
  </g>
  <path class="skin ln arm" d="M-52 -258 C-34 -294 22 -290 34 -246 C40 -222 62 -206 92 -200 L168 -190 C192 -187 197 -160 178 -151 C140 -138 62 -138 22 -162 C-12 -184 -50 -220 -52 -258Z"/>
  <path class="thin" d="M34 -246 C32 -234 26 -226 18 -222 M160 -190 C169 -184 171 -172 166 -163 M173 -188 C182 -181 184 -168 179 -159"/>
  <path class="tape" d="M124 -196 L146 -193 C151 -177 147 -158 138 -145 L116 -144 C126 -160 129 -179 124 -196Z"/>
</g></g>`;

const bales = Array.from({ length: 20 }, (_, i) => `<rect x="${-810 + i * 81}" y="26" width="80" height="34" rx="16"/>`).join('');
const heads = Array.from({ length: 34 }, (_, i) => { const r = i % 2, x = -1010 + i * 62, y = r ? -150 : -92; return `<g class="fan f${i % 5}"><circle cx="${x}" cy="${y}" r="31"/><path d="M${x - 58} ${y + 110} C${x - 56} ${y + 40} ${x - 24} ${y + 32} ${x} ${y + 32} S${x + 56} ${y + 40} ${x + 58} ${y + 110}Z"/></g>`; });
const RING = `<svg class="ring art" viewBox="-1000 -560 2000 700" aria-hidden="true">
  <g class="crowd">${heads.filter((_, i) => i % 2).join('')}${heads.filter((_, i) => !(i % 2)).join('')}</g>
  <path class="clay2" d="M-806 44 L806 44 L860 140 L-860 140Z"/><path class="clay" d="M-748 -30 L748 -30 L806 46 L-806 46Z"/><g class="bale">${bales}</g>
  <g id="m-pair"><g transform="scale(1.32)"><ellipse class="dust" cx="0" cy="4" rx="370" ry="13"/><g transform="translate(-98 0)">${man('e')}</g><g transform="translate(98 0) scale(-1 1)">${man('w')}</g></g></g></svg>`;

const M = { keys: [0, 0] };

// runs once each time the projector lands on a new step or phase
function enter(s) {
  const key = V.state.step + V.state.phase;
  if (V.key === key) return;
  V.key = key;
  if (V.stop) { V.stop(); V.stop = null; }
  const now = V.state.phase;
  if (s.type === 'intro' && now === 'open') clappers();
  if (s.type === 'intro' && now === 'revealed') { drum(); shake(); }
  if (s.type === 'stomp' && now === 'revealed') stomp(s, key);
  if (s.type === 'moves' && (now === 'revealed' || s.round === 3)) { drum(); shake(); }
  if (s.layout === 'event' && now === 'open') setTimeout(() => { if (V.key === key) { drum(); shake(); } }, 900);
  if (s.type === 'match' && now === 'live') fight(s, key);
  if (s.type === 'match' && now === 'revealed') settle(s, key);
}

// The whole routine is planned out up front on one clock: moves, drum and words.
// All times are in milliseconds. One stomp is EACH long, counted from "Leg up".
const FIRST = 5000, EACH = 7000, HOLD = 2000, DROP = 3000, HIT = 3150, LOW = 4400, RISE = 5500;
const COUNT = ['Ichi', 'Ni', 'San', 'Shi', 'Go', 'Roku'];

function stomp(s) {
  const n = s.reps, total = FIRST + EACH * n, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = $('tv-stage'), get = q => box.querySelector(q), runs = [], at = i => FIRST + EACH * i;
  const play = (el, frames) => runs.push(el.animate(frames.map(f => ({ ...f, offset: f.t / total, t: undefined })), { duration: total, fill: 'forwards' }));
  const slow = 'cubic-bezier(.35, 0, .2, 1)', flat = 'translate(0%, 0%) rotate(0deg) scale(1, 1)', low = 'translate(0%, 0%) rotate(0deg) scale(1.07, .84)';
  const man = [{ t: 0, transform: flat }], legs = { l: [{ t: 0, transform: 'rotate(0deg)' }], r: [{ t: 0, transform: 'rotate(0deg)' }] };
  const yell = [{ t: 0, opacity: 0 }], jolt = [{ t: 0, transform: 'none' }];
  for (let i = 0; i < n; i++) {
    const a = at(i), left = i % 2, d = left ? 1 : -1, leg = legs[left ? 'l' : 'r'], up = `rotate(${d * 98}deg)`, lean = `translate(${-d * 6.7}%, -5%) rotate(${d * 13}deg) scale(1, 1)`;
    man.push({ t: a, transform: flat, easing: slow }, { t: a + HOLD - 300, transform: lean }, { t: a + DROP, transform: lean, easing: 'ease-in' }, { t: a + HIT, transform: flat, easing: 'ease-out' },
      { t: a + HIT + 300, transform: low }, { t: a + RISE, transform: low, easing: slow }, { t: a + RISE + 800, transform: flat });
    leg.push({ t: a, transform: 'rotate(0deg)', easing: slow }, { t: a + HOLD - 300, transform: up }, { t: a + DROP, transform: up, easing: 'ease-in' }, { t: a + HIT, transform: 'rotate(0deg)' });
    yell.push({ t: a + HIT - 60, opacity: 0 }, { t: a + HIT - 59, opacity: 1 }, { t: a + LOW, opacity: 1 }, { t: a + LOW + 1, opacity: 0 });
    const k = .55 + .45 * i / Math.max(1, n - 1);
    jolt.push({ t: a + HIT, transform: 'none' }, ...[[60, -1.6, 2], [130, 1.4, -1.6], [210, -1, 1.2], [300, .7, -.7], [400, -.3, .3]].map(([t, x, y]) => ({ t: a + HIT + t, transform: `translate(${x * k}vw, ${y * k}vh)` })), { t: a + HIT + 500, transform: 'none' });
    const g = get('.s' + (i + 1)), side = i % 2 ? 1 : -1;
    play(g, calm ? [{ t: 0, opacity: 1 }, { t: a + HIT, opacity: 1 }, { t: a + HIT + 300, opacity: 0 }, { t: total, opacity: 0 }]
      : [{ t: 0, transform: 'none', opacity: 1 }, { t: a + HIT, transform: 'none', opacity: 1, easing: 'cubic-bezier(.2, .6, .5, 1)' }, { t: a + HIT + 900, transform: `translate(${side * 45}vw, -110vh) rotate(${side * 620}deg)`, opacity: 1 }, { t: total, transform: `translate(${side * 45}vw, -110vh) rotate(${side * 620}deg)`, opacity: 0 }]);
  }
  const end = (list, last) => [...list, { ...last, t: total }];
  play($('st-man'), end(man, { transform: flat }));
  play(get('.leg.l'), end(legs.l, { transform: 'rotate(0deg)' }));
  play(get('.leg.r'), end(legs.r, { transform: 'rotate(0deg)' }));
  play(get('.yell'), end(yell, { opacity: 0 }));
  if (!calm) play(box, end(jolt, { transform: 'none' }));

  // words
  const cues = [[0, 'Feet wide', ''], [2000, '3', ''], [3000, '2', ''], [4000, '1', '']];
  for (let i = 0; i < n; i++) {
    const a = at(i), no = `${COUNT[i] || ''}, ${i + 1} of ${n}`;
    cues.push([a, 'Leg up', no], [a + HOLD, 'Hold it...', no], [a + HIT, 'Yoisho!', no, 1], [a + LOW, 'Get low', no], i < n - 1 ? [a + RISE, 'Other leg', ''] : [a + RISE, s.done, '']);
  }
  const t0 = performance.now(), word = $('st-word'), rep = $('st-rep');
  rep.className = 'num';
  let c = 0, frame = 0;
  (function tick() {
    while (c < cues.length && performance.now() - t0 >= cues[c][0]) {
      const [, w, r, hit] = cues[c++];
      word.className = hit ? 'hit' : ''; word.textContent = w; rep.textContent = r;
    }
    if (c < cues.length) frame = requestAnimationFrame(tick); else V.busy = false;
  })();

  // drum, each one louder, and a wood block on 3, 2, 1
  let out = null;
  if (AC) {
    out = AC.createGain(); out.connect(AC.destination);
    const now = AC.currentTime;
    [2, 3, 4].forEach(x => tone(now + x, 1500, 1200, .09, .4, 'triangle', out));
    for (let i = 0; i < n; i++) {
      const v = .55 + .45 * i / Math.max(1, n - 1), t = now + (at(i) + HIT) / 1000;
      tone(t, 130, 42, 1.1, .95 * v, 'sine', out); tone(t, 260, 70, .25, .5 * v, 'triangle', out);
    }
  }
  V.busy = true;
  V.stop = () => { V.busy = false; cancelAnimationFrame(frame); runs.forEach(r => r.cancel()); if (out) out.disconnect(); };
}

async function totals(step) {
  if (!sb) return null;
  const r = await sb.rpc('dsc_match_totals', { p_step: step });
  if (r.error) return null;
  const out = [0, 0];
  (r.data || []).forEach(x => { out[x.side - 1] = x.people ? x.taps / x.people : 0; });
  return out;
}

function place(x, extra) {
  const p = $('m-pair');
  if (p) p.setAttribute('transform', `translate(${(x * 300).toFixed(1)} ${extra || 0})`);
}

// How far ahead a side has to be shrinks as time goes on, so it always ends.
function fight(s, key) {
  const step = V.state.step, t0 = performance.now(), here = () => V.key === key;
  let avg = [0, 0], x = 0, over = false;
  M.keys = [0, 0]; M.won = 0;
  drum();
  (async () => {
    while (here() && !over) {
      const t = await totals(step);
      if (t) avg = t;
      await new Promise(r => setTimeout(r, 450));
    }
  })();
  const frame = () => {
    if (!here() || over) return;
    const t = (performance.now() - t0) / 1000;
    const lead = avg[0] + M.keys[0] - avg[1] - M.keys[1];
    const need = Math.max(3, 34 - t * 1.1);
    let goal = Math.max(-1.05, Math.min(1.05, lead / need));
    if (t < 9) goal = Math.max(-.8, Math.min(.8, goal));
    x += (goal - x) * .045;
    place(x + Math.sin(t * 17) * .006, Math.sin(t * 23) * 3);
    if (Math.abs(x) >= .97 || t > 35) {
      over = true;
      finish(s, x >= 0 ? 1 : 2, key);
      return;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

function finish(s, side, key) {
  M.won = side; M.step = V.state.step;
  showWin(s, side);
  drum(); shake();
  // tells the phones to stop, if this laptop has logged in as host
  const pass = load('dsc_host_pass');
  if (IS_LOCAL) { V.state = { step: V.state.step, phase: 'revealed' }; V.key = V.state.step + 'revealed'; }
  else if (pass && V.key === key) sb.rpc('dsc_host_set', { pass, p_step: V.state.step, p_phase: 'revealed' });
}

function showWin(s, side) {
  const w = $('m-word'); if (!w) return;
  w.textContent = (side === 1 ? s.a : s.b) + ' wins!';
  w.className = 'hit ' + (side === 1 ? 'e' : 'w');
  $('m-sub').textContent = s.end;
  place(side === 1 ? 1 : -1);
  document.querySelector('.t-match').classList.add(side === 1 ? 'east-won' : 'west-won');
}

async function settle(s, key) {
  if (M.won && M.step === V.state.step) { showWin(s, M.won); return; }
  const t = await totals(V.state.step) || [0, 0];
  if (V.key !== key) return;
  const lead = t[0] + M.keys[0] - t[1] - M.keys[1];
  showWin(s, lead >= 0 ? 1 : 2);
  drum(); shake();
}

/* ---------- host ---------- */

const H_KEY = 'dsc_host_pass';
const H = { pass: '', state: { step: 0, phase: 'open' }, players: [], votes: 0, kick: null };

function bootHost() {
  $('view-host').classList.add('on');
  $('h-login-btn').onclick = () => login($('h-pass').value.trim());
  $('h-pass').addEventListener('keydown', e => { if (e.key === 'Enter') login($('h-pass').value.trim()); });
  $('h-reset').onclick = resetAll;
  $('h-now').addEventListener('click', e => { const b = e.target.closest('[data-move]'); if (b) go(b.dataset.move === 'next' ? next(H.state) : prev(H.state)); });
  $('h-list').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) go({ step: +b.dataset.i, phase: 'open' }); });
  $('h-who').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) kick(b.dataset.id); });
  const old = load(H_KEY);
  if (old) login(old); else $('h-login').hidden = false;
}

async function login(pass) {
  const { data, error } = await sb.rpc('dsc_host_check', { pass });
  if (error || !data) {
    $('h-login').hidden = false;
    $('h-login-err').textContent = error ? 'Can’t reach the database: ' + error.message : 'Wrong passcode.';
    if (!error) save(H_KEY, null);
    return;
  }
  H.pass = pass; save(H_KEY, pass);
  $('h-login').hidden = true; $('h-app').hidden = false;
  $('h-links').innerHTML = `<h3>Links</h3><p>Audience: ${esc(PLAYER_URL)}<br>Projector: <a href="?tv" target="_blank">${esc(PLAYER_URL)}?tv</a><br>Rob: ${esc(PLAYER_URL)}?rob<br>Oscar: ${esc(PLAYER_URL)}?oscar<br>If the Wi-Fi dies: open index.html?tv&amp;local from the folder on your laptop</p>`;
  onKeys(move => go(move(H.state)));
  refreshHost();
  const again = soon(refreshHost, 400);
  sb.channel('dsc-h')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'dsc_state' }, again)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'dsc_players' }, again)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'dsc_picks' }, again)
    .subscribe();
  setInterval(refreshHost, 10000);
}

async function refreshHost() {
  try {
    const st = await sb.from('dsc_state').select('step, phase').eq('id', 1).maybeSingle();
    if (st.data) H.state = st.data;
    H.players = await allRows(() => sb.from('dsc_players').select('id, name').order('created_at').order('id'));
    const c = await sb.from('dsc_picks').select('step', { count: 'exact', head: true }).eq('step', H.state.step);
    H.votes = c.count || 0;
    if (stepAt(H.state).type === 'moves') H.moves = await moveRows();
  } catch { /* timer retries */ }
  drawHost();
}

async function call(fn, args) {
  const { error } = await sb.rpc(fn, { pass: H.pass, ...args });
  $('h-err').textContent = error ? 'That didn’t work: ' + error.message : '';
  if (error) alert('That didn’t work: ' + error.message);
  return !error;
}

async function go(to) {
  if (!to || H.busy) return;
  H.busy = true;
  if (await call('dsc_host_set', { p_step: to.step, p_phase: to.phase })) { H.state = to; H.votes = 0; drawHost(); }
  H.busy = false;
  refreshHost();
}

async function kick(id) {
  if (H.kick !== id) { H.kick = id; drawHost(); setTimeout(() => { if (H.kick === id) { H.kick = null; drawHost(); } }, 4000); return; }
  H.kick = null;
  await call('dsc_host_kick', { p_id: id });
  refreshHost();
}

async function resetAll() {
  const b = $('h-reset');
  if (!b.classList.contains('armed')) {
    b.classList.add('armed'); b.textContent = 'Tap again to wipe everything';
    setTimeout(() => { b.classList.remove('armed'); b.textContent = 'Reset panel'; }, 4000);
    return;
  }
  b.classList.remove('armed'); b.textContent = 'Reset panel';
  await call('dsc_host_reset', {});
  refreshHost();
}

function drawHost() {
  const s = stepAt(H.state), to = next(H.state), open = H.state.phase === 'open';
  const label = !to ? '' : to.step === H.state.step ? (s.type === 'moves' ? 'Show the winner' : s.twist ? 'Tell them' : s.layout === 'event' ? 'Show the details' : s.type === 'intro' ? 'Bring out ' + s.name : s.type === 'stomp' ? 'Start stomping' : s.type === 'match' ? (open ? 'Start the match' : 'End it now') : s.still ? 'Next picture' : s.type === 'clip' ? 'Play the clip' : s.type === 'tot' ? 'Show the split' : 'Show the answer') : 'Next: ' + STEPS[to.step].label;
  put($('h-now'), `<div class="h-top"><span>${H.state.step + 1} of ${STEPS.length}, deck ${CODE}</span><span>${plural(H.players.length, 'player')}${hasPick(s) ? ', ' + plural(H.votes, s.type === 'match' ? 'picked' : 'vote').replace('pickeds', 'picked') : ''}</span></div>
    <h2>${esc(s.label)}</h2>
    ${s.type === 'moves' && H.moves ? `<p class="h-ans">${open && s.round < 3 ? 'Leading' : 'Move'}: ${esc(s.moves[movesLeft(s, H.moves).won - 1].en)}</p>${!open || s.round === 3 ? `<p style="margin-bottom:12px"><b>Say this:</b> ${esc(s.moves[movesLeft(s, H.moves).won - 1].say)}</p>` : ''}` : ''}
    ${s.type === 'rof' ? `<p class="h-ans">Answer: ${s.answer === 1 ? 'real' : 'fake'}</p>` : ''}
    ${s.who ? `<p style="margin-bottom:12px"><b>${NAMES[s.who]} ${s.who === 'both' ? 'are' : 'is'} talking.</b></p>` : ''}
    <p>${esc(s.notes)}</p>
    ${s.phone ? `<p style="margin-top:8px"><b>On their phones${isQ(s) || s.twist ? ' after the answer' : ''}:</b> ${esc(s.phone)}</p>` : ''}
    ${s.src ? `<p style="margin-top:8px"><a href="${esc(s.src)}" target="_blank" rel="noopener">Where this comes from</a></p>` : ''}
    ${s.yt ? `<p style="margin-top:8px"><a href="https://www.youtube.com/watch?v=${s.yt}&t=${s.start || 0}s" target="_blank" rel="noopener">Open this clip on YouTube</a></p>` : ''}
    <div class="h-row"><button class="h-btn" type="button" data-move="prev"${prev(H.state) ? '' : ' disabled'}>Back</button>${to ? `<button class="h-btn go" type="button" data-move="next">${esc(label)}</button>` : '<p>That’s the end.</p>'}</div>`);
  put($('h-list'), STEPS.map((d, i) => `<button type="button" data-i="${i}"${i === H.state.step ? ' class="on"' : ''}><i>${i + 1}</i>${esc(d.label)}${i === H.state.step ? `<em>${open ? 'now' : 'answer up'}</em>` : ''}</button>`).join(''));
  put($('h-who'), H.players.map(p => `<button type="button" data-id="${esc(p.id)}"${p.id === H.kick ? ' class="armed" style="background:#fff;color:#1A1421"' : ''}>${p.id === H.kick ? 'Remove ' : ''}${esc(p.name)}</button>`).join('') || '<p>Nobody yet.</p>');
}

/* ---------- Rob and Oscar ---------- */

const T = { state: { step: 0, phase: 'open' } };
const linesFor = v => !v ? [] : Array.isArray(v) ? v : v[TALKER] || [];
const points = v => '<ul class="say">' + linesFor(v).map(x => `<li>${esc(x)}</li>`).join('') + '</ul>';
const mine = s => s.who === TALKER || s.who === 'both';
const clickWord = s => s.type === 'rof' || s.twist ? 'After the answer' : s.type === 'tot' ? 'After the votes' : s.type === 'match' ? 'Once it starts' : s.type === 'moves' ? 'Once the move’s picked' : s.type === 'clip' && !s.still ? 'Once it plays' : 'After the click';

function bootTalk() {
  $('view-talk').classList.add('on');
  document.title = NAMES[TALKER] + '’s parts';
  $('t-name').textContent = NAMES[TALKER];
  $('t-all').innerHTML = STEPS.map((s, i) => !mine(s) && !s.jump ? '' : `<details><summary><i>${i + 1}</i>${esc(s.label)}${s.who === 'both' ? '<em>both</em>' : mine(s) ? '' : '<em>one line</em>'}</summary>${mine(s) ? part(s, true) : `<ul class="say"><li>${esc(s.jump)}</li></ul>`}</details>`).join('');
  drawTalk();
  if (!sb) return;
  refreshTalk();
  sb.channel('dsc-t')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'dsc_state' }, m => { if (m.new && m.new.phase) moveTalk(m.new); refreshTalk(); })
    .subscribe(st => { T.live = st === 'SUBSCRIBED'; });
  setInterval(() => { if (!document.hidden) refreshTalk(); }, 4000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { refreshTalk(); stayOn(); } });
  document.addEventListener('click', stayOn);
  stayOn();
}

// keeps the screen from going dark while they talk
async function stayOn() {
  try { if (!T.lock || T.lock.released) T.lock = await navigator.wakeLock.request('screen'); } catch { /* not every phone can */ }
}

function moveTalk(st) {
  if (st.step !== T.state.step) { window.scrollTo(0, 0); T.count = ''; }
  T.state = st;
  drawTalk();
}

async function refreshTalk() {
  const st = await sb.from('dsc_state').select('step, phase').eq('id', 1).maybeSingle();
  T.lost = !!st.error;
  if (st.data) moveTalk(st.data);
  const s = stepAt(T.state), step = T.state.step;
  try {
    if (s.type === 'moves') T.moves = await moveRows();
    if (hasPick(s) && T.state.phase === 'open') {
      const a = await sb.from('dsc_picks').select('step', { count: 'exact', head: true }).eq('step', step);
      const b = await sb.from('dsc_players').select('id', { count: 'exact', head: true });
      if (step === T.state.step) T.count = `${a.count || 0} of ${b.count || 0} have voted`;
    }
  } catch { /* the timer tries again */ }
  drawTalk();
}

// everything about one part, for reading ahead
function part(s, all) {
  const each = all && s.type === 'moves' ? `<h3>${s.round === 1 ? 'Whichever move wins, say this' : 'What to say about each move'}</h3><ul class="say">${s.moves.map(m => `<li><b>${esc(m.en)}</b> (${esc(m.jp)}). ${esc(m.say)}</li>`).join('')}</ul>` : '';
  return `${s.type === 'rof' ? `<p class="h-ans">Answer: ${s.answer === 1 ? 'real' : 'fake'}</p>` : ''}${points(s.talk)}${s.then ? `<h3>${clickWord(s)}</h3>${points(s.then)}` : ''}${s.crowd ? `<p class="aside"><b>If there’s time:</b> ${esc(s.crowd)}</p>` : ''}${each}`;
}

function drawTalk() {
  const i = STEPS.indexOf(stepAt(T.state)), s = STEPS[i], open = T.state.phase === 'open';
  const nextUp = STEPS.findIndex((x, n) => n > i && mine(x)), after = STEPS[i + 1];
  let h = T.lost ? '<p class="h-err">Lost the connection. Trying again. Your parts are all listed below.</p>' : '';
  if (mine(s)) {
    let now = open || !s.then ? points(s.talk) : points(s.then);
    if (s.type === 'moves' && (!open || s.round === 3) && T.moves) {
      const m = s.moves[movesLeft(s, T.moves).won - 1];
      const line = `<li><b>${esc(m.en)}</b> (${esc(m.jp)}). ${esc(m.say)}</li>`;
      // on the last one, he says it's the last one first
      now = s.round === 3 ? now.replace('</li>', '</li>' + line) : now.replace('<li>', line + '<li>');
    }
    h += `<div class="t-top"><span>${s.who === 'both' ? 'You’re both up' : 'You’re up'}</span><span>${esc(open ? T.count || '' : '')}</span></div><h2>${esc(s.label)}</h2>
      ${s.type === 'rof' ? `<p class="h-ans">Answer: ${s.answer === 1 ? 'real' : 'fake'}</p>` : ''}${now}
      ${open && s.then ? `<div class="later"><h3>${clickWord(s)}</h3>${points(s.then)}</div>` : ''}
      ${s.crowd ? `<p class="aside"><b>If there’s time:</b> ${esc(s.crowd)}</p>` : ''}
      ${s.phone ? `<p class="aside"><b>On their phones${isQ(s) || s.twist ? ' after the answer' : ''}:</b> ${esc(s.phone)}</p>` : ''}
      ${after ? `<p class="aside"><b>Next:</b> ${esc(after.label)}, ${after.who === TALKER ? 'still you' : after.who === 'both' ? 'both of you' : NAMES[after.who]}</p>` : ''}`;
  } else {
    const n = nextUp - i, up = STEPS[nextUp];
    h += `<div class="t-top off"><span>${NAMES[s.who] || 'Hang on'}’s talking</span></div><h2>${esc(s.label)}</h2>
      ${s.jump ? `<p class="h-ans">You’ve got a line here</p><ul class="say"><li>${esc(s.jump)}</li></ul>` : ''}
      ${up ? `<div class="later"><h3>${n === 1 ? 'You’re next' : `You’re up in ${n}`}: ${esc(up.label)}</h3>${part(up)}</div>` : ''}`;
  }
  $('t-now').classList.toggle('mine', mine(s));
  put($('t-now'), h);
}

if (IS_HOST) bootHost();
else if (TALKER) bootTalk();
else if (IS_TV) bootTv();
else bootPlayer();
