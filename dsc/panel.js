const SUPABASE_URL = 'https://pnymbstjrbfnalajvqef.supabase.co';
const SUPABASE_KEY = 'sb_publishable_rd536yZBzcnnatxXhJYt5w_8Vf0IuWQ';

const params = new URLSearchParams(location.search);
const IS_HOST = params.has('host');
const IS_TV = params.has('tv');
const IS_LOCAL = params.has('local');
// without a connection there are no scores, so the podium goes too
const STEPS = DECK.filter(s => !s.skip && !(IS_LOCAL && s.type === 'podium'));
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
const stepAt = st => STEPS[st.step] || STEPS[0];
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
  const s = stepAt(st), half = s.type === 'rof' || s.type === 'clip' || (s.type === 'tot' && !IS_LOCAL);
  if (half && st.phase === 'open') return { step: st.step, phase: 'revealed' };
  return st.step < STEPS.length - 1 ? { step: st.step + 1, phase: 'open' } : null;
};
// going back never reopens voting once people have seen the answer
const prev = st => {
  if (stepAt(st).type === 'clip' && st.phase === 'revealed') return { step: st.step, phase: 'open' };
  if (st.step < 1) return null;
  return { step: st.step - 1, phase: isQ(STEPS[st.step - 1]) ? 'revealed' : 'open' };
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

const FRONT = [['Tetsu', 'iron'], ['Rai', 'thunder'], ['Kuro', 'black'], ['Aka', 'red'], ['Ao', 'blue'], ['Gin', 'silver'], ['Tora', 'tiger'], ['Oni', 'demon'], ['Hoshi', 'star'], ['Kiri', 'mist'], ['Haya', 'fast'], ['Yuki', 'snow'], ['Taka', 'hawk'], ['Koto', 'harp']];
const BACK = [['ryū', 'dragon'], ['hō', 'giant bird'], ['fuji', 'Mount Fuji'], ['umi', 'sea'], ['yama', 'mountain'], ['zakura', 'cherry tree'], ['nishiki', 'brocade'], ['arashi', 'storm']];

function rollName() {
  const f = FRONT[Math.random() * FRONT.length | 0], b = BACK[Math.random() * BACK.length | 0];
  $('p-name').value = f[0] + b[0];
  $('p-mean').textContent = f[0] + b[0] + ' means ' + f[1] + ' ' + b[1] + '. Tap again for another.';
}

function bootPlayer() {
  $('view-player').classList.add('on');
  $('p-roll').onclick = rollName;
  $('p-go').onclick = join;
  $('p-name').addEventListener('keydown', e => { if (e.key === 'Enter') join(); });
  $('p-edit').onclick = () => { $('p-join').hidden = false; $('p-stage').hidden = true; $('p-me').hidden = true; $('p-name').value = me ? me.name : ''; };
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
  if (st.step !== P.state.step) { P.pick = null; P.failed = false; window.scrollTo(0, 0); }
  P.state = st;
  drawPlayer();
}

async function refreshPlayer() {
  if (!sb || !me) return;
  const st = await sb.from('dsc_state').select('step, phase').eq('id', 1).maybeSingle();
  if (st.data) movePlayer(st.data);
  const s = stepAt(P.state), step = P.state.step;
  if (isQ(s) && !P.sending) {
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
  } else if (s.type === 'slide') {
    h = `<h2>${esc(s.title)}</h2>${s.words ? '<p>Some words for this part:</p>' : ''}${wordList(s)}`;
  } else if (s.still) {
    h = `<h2>${esc(s.title)}</h2>${wordList(s)}`;
  } else if (s.type === 'clip') {
    h = `<h2>${esc(s.title)}</h2><p>Eyes up, this one’s a video.</p>`;
  } else if (s.type === 'tot') {
    h = `<p class="q">${esc(s.q)}</p>${btn(1, 'pink tall', esc(s.a))}${btn(2, 'white tall', esc(s.b))}<p class="note">${open ? said : 'Voting’s closed. Check the screen.'}</p>`;
  } else if (s.type === 'rof' && open) {
    h = `<p class="q">${esc(s.statement)}</p>${btn(1, 'pink tall', MARU + 'Real')}${btn(2, 'white tall', BATSU + 'Fake')}<p class="note">${said}</p>`;
  } else if (s.type === 'rof') {
    const c = !P.pick ? 'n' : P.pick === s.answer ? 'w' : 'l';
    const truth = s.answer === 1 ? 'It’s real' : 'It’s fake';
    h = `<div class="star ${c}"><i></i><b>${c === 'w' ? truth + '. You got it.' : c === 'l' ? truth + '. That’s a loss.' : truth + '.'}</b></div><p>${esc(s.fact)}</p>`;
  } else if (s.type === 'podium') {
    const res = ROF.map(i => !P.mine[i] ? 'n' : P.mine[i] === STEPS[i].answer ? 'w' : 'l');
    const w = res.filter(x => x === 'w').length, r = rankFor(w, ROF.length);
    h = `<h2>${w}-${ROF.length - w}</h2><div class="dots">${res.map(x => `<i class="${x}"></i>`).join('')}</div><p>White is a win, black is a loss. A dotted one means you sat out, and that counts as a loss too.</p><h3>${r[0]}</h3><p>${r[1]}</p>${watchList()}`;
  } else {
    h = `<h2>Come train with us</h2><p>${esc(PRACTICE.when)}<br>${esc(PRACTICE.where)}</p><p style="margin-top:14px">${esc(PRACTICE.who)} ${esc(PRACTICE.cost)}</p><a class="btn pink" style="margin-top:22px" href="${TRAINING_URL}" target="_blank" rel="noopener">How to join</a>${watchList()}`;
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
    [s, s.still, ...(s.pair || [])].forEach(x => x && x.img && add(x.img[0]));
    add(s.imgA); add(s.imgB); add(s.file);
    if (s.type === 'clip' && !s.img) yt(s.yt).forEach(add);
  });
  [CLUB.wordmark, CLUB.ussf, CLUB.ifs].forEach(add);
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
      const r = await fetch(u);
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
  $('tv-start').onclick = () => { $('tv-start').hidden = true; const f = document.documentElement.requestFullscreen; if (f) f.call(document.documentElement).catch(() => {}); };
  onKeys(async move => {
    $('tv-start').hidden = true;
    const to = move(V.state);
    if (!to) return;
    if (IS_LOCAL) { V.state = to; drawTv(); return; }
    const pass = load('dsc_host_pass');
    if (pass) await sb.rpc('dsc_host_set', { pass, p_step: to.step, p_phase: to.phase });
  });
  drawTv();
  preload((n, all) => { $('tv-start').innerHTML = n < all ? `<span>Loading pictures, ${n} of ${all}</span>` : '<span>Ready. Click to go full screen</span>'; });
  if (STEPS.some(s => s.type === 'clip' && !s.still)) ytReady(() => {});
  if (!sb) return;
  refreshTv();
  const again = soon(refreshTv, 300);
  sb.channel('dsc-tv')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'dsc_state' }, m => { if (m.new && m.new.phase) { V.state = m.new; drawTv(); } again(); })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'dsc_players' }, again)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'dsc_picks' }, again)
    .subscribe();
  setInterval(refreshTv, 10000);
}

async function refreshTv() {
  try {
    const st = await sb.from('dsc_state').select('step, phase').eq('id', 1).maybeSingle();
    if (st.data) V.state = st.data;
    const s = stepAt(V.state), step = V.state.step;
    V.players = await allRows(() => sb.from('dsc_players').select('id, name').order('created_at').order('id'));
    if (isQ(s)) V.picks = await allRows(() => sb.from('dsc_picks').select('step, player_id, choice').eq('step', step).order('player_id'));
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
  const im = list.length ? `<img src="${esc(list[0])}" alt="" data-more="${esc(JSON.stringify(list.slice(1)))}" onload="checkPic(this)" onerror="nextPic(this)">` : '';
  return `<div class="pic${list.length ? '' : ' bare'}">${g}${im}${s.credit ? `<small>${esc(s.credit)}</small>` : ''}</div>`;
}

const ytSrc = s => `https://www.youtube.com/embed/${s.yt}?autoplay=1&enablejsapi=1&start=${s.start || 0}${s.end && !s.slow ? '&end=' + s.end : ''}${s.slow ? '&mute=1&controls=0' : ''}&rel=0&playsinline=1&iv_load_policy=3`;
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
  const s = stepAt(V.state);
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
      onError: () => { const box = f.closest('.t-clip') || $('tv-stage').querySelector('.t-clip'); if (box) box.outerHTML = clipCard(s); }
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

function drawTv() {
  const s = stepAt(V.state), open = V.state.phase === 'open';
  const picks = V.picks.filter(p => p.step === V.state.step);
  const one = picks.filter(p => p.choice === 1).length, two = picks.length - one;
  const voted = IS_LOCAL ? '' : `${picks.length} of ${V.players.length} in`;
  $('tv-ticker').hidden = s.type !== 'lobby' && s.type !== 'cta';
  let h = '';

  if (s.type === 'lobby') {
    h = `<div class="t-lobby"><div class="l"><h1>Sumo in anime and real life</h1>
      ${IS_LOCAL ? '' : `<p class="count">${V.players.length ? plural(V.players.length, 'person').replace('persons', 'people') + ' in so far' : 'Scan the code to get your name up here'}</p>`}
      <div class="flags">${V.players.slice(-40).reverse().map(p => `<span class="flag">${esc(p.name)}</span>`).join('')}</div></div>
      <div class="r">${IS_LOCAL ? '<h2>Starting soon</h2>' : `${V.join ? `<img src="${V.join}" alt="QR code to join">` : ''}<h2>Scan to play along</h2><p>${esc(SHORT_URL)}</p>`}</div></div>`;
  } else if (s.type === 'cta') {
    h = `<div class="t-lobby t-cta"><div class="l"><img src="${CLUB.wordmark}" alt="Dallas Sumo Club" onerror="this.remove()"><h1>Come train with us</h1>
      <p>${esc(PRACTICE.when)}<br>${esc(PRACTICE.where)}</p><p>${esc(PRACTICE.who)}</p><p>${esc(PRACTICE.cost)}</p><p>@dallassumoclub</p></div>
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
    h = `<div class="t-names"><h2>${esc(s.title)}</h2><div class="row">${s.names.map(n => `<div><div class="kj${n.kj.length > 1 ? ' s' : ''}" lang="ja">${n.kj}</div><h3>${esc(n.who)}</h3><p>${esc(n.name)}</p></div>`).join('')}</div></div>`;
  } else if (s.layout === 'table') {
    h = `<div class="t-table"><h2>${esc(s.title)}</h2><table><thead><tr>${s.cols.map(c => c ? `<th>${esc(c)}</th>` : '<td></td>').join('')}</tr></thead><tbody>${s.rows.map(r => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table></div>`;
  } else if (s.layout === 'banzuke') {
    h = `<div class="t-ban"><div class="in"><h2>${esc(s.title)}</h2><div class="sheet">${s.tiers.map(t => `<div><span class="jp" lang="ja">${t.jp}</span><span><h3>${esc(t.name)}</h3><p>${esc(t.text)}</p></span><h3 class="nar">${esc(t.nar)}</h3></div>`).join('')}</div></div></div>`;
  } else {
    h = `<div class="t-scene${s.flip ? ' flip' : ''}${s.whole ? ' whole' : ''}"><div class="say"><h2>${esc(s.title)}</h2>${s.body.map(b => `<p>${b}</p>`).join('')}${s.logos ? `<div class="logos"><img src="${CLUB.ussf}" alt="US Sumo Federation" onerror="this.remove()"><img src="${CLUB.ifs}" alt="International Sumo Federation" onerror="this.remove()"></div>` : ''}</div>${pic(s)}</div>`;
  }
  putTv($('tv-stage'), h);
  wireClip();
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
  $('h-links').innerHTML = `<h3>Links</h3><p>Audience: ${esc(PLAYER_URL)}<br>Projector: <a href="?tv" target="_blank">${esc(PLAYER_URL)}?tv</a><br>If the Wi-Fi dies: open index.html?tv&amp;local from the folder on your laptop</p>`;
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
  const label = !to ? '' : to.step === H.state.step ? (s.still ? 'Next picture' : s.type === 'clip' ? 'Play the clip' : s.type === 'tot' ? 'Show the split' : 'Show the answer') : 'Next: ' + STEPS[to.step].label;
  put($('h-now'), `<div class="h-top"><span>${H.state.step + 1} of ${STEPS.length}</span><span>${plural(H.players.length, 'player')}${isQ(s) ? ', ' + plural(H.votes, 'vote') : ''}</span></div>
    <h2>${esc(s.label)}</h2>
    ${s.type === 'rof' ? `<p class="h-ans">Answer: ${s.answer === 1 ? 'real' : 'fake'}</p>` : ''}
    <p>${esc(s.notes)}</p>
    ${s.src ? `<p style="margin-top:8px"><a href="${esc(s.src)}" target="_blank" rel="noopener">Where this comes from</a></p>` : ''}
    ${s.yt ? `<p style="margin-top:8px"><a href="https://www.youtube.com/watch?v=${s.yt}&t=${s.start || 0}s" target="_blank" rel="noopener">Open this clip on YouTube</a></p>` : ''}
    <div class="h-row"><button class="h-btn" type="button" data-move="prev"${prev(H.state) ? '' : ' disabled'}>Back</button>${to ? `<button class="h-btn go" type="button" data-move="next">${esc(label)}</button>` : '<p>That’s the end.</p>'}</div>`);
  put($('h-list'), STEPS.map((d, i) => `<button type="button" data-i="${i}"${i === H.state.step ? ' class="on"' : ''}><i>${i + 1}</i>${esc(d.label)}${i === H.state.step ? `<em>${open ? 'now' : 'answer up'}</em>` : ''}</button>`).join(''));
  put($('h-who'), H.players.map(p => `<button type="button" data-id="${esc(p.id)}"${p.id === H.kick ? ' class="armed" style="background:#fff;color:#1A1421"' : ''}>${p.id === H.kick ? 'Remove ' : ''}${esc(p.name)}</button>`).join('') || '<p>Nobody yet.</p>');
}

if (IS_HOST) bootHost();
else if (IS_TV) bootTv();
else bootPlayer();
