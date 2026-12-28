(()=>{"use strict";
const m_core = (() => {
const all = (sel, root = document) => [...root.querySelectorAll(sel)];

function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) n.addEventListener(ev, fn);
    else if (k === 'text') n.textContent = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.filter((x) => x !== null && x !== undefined));
  return n;
}

function svg(tag, attrs = {}, ...kids) {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.append(...kids);
  return n;
}

const slug = (s, max = 48) =>
  String(s).toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max).replace(/-+$/, '');
function hash(s) {
  let h = 2166136261;
  for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return (h ^ (h >>> 15)) >>> 0;
}

const clean = (s) => String(s).replace(/\s+/g, ' ').trim();
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let uid = 0;
const newId = (p) => `tlf-${p}-${++uid}`;
const OFF_LIMITS = new RegExp([
  '\\bbudget', 'price (range|bracket)', '\\bdeadline', '\\basap\\b', 'as soon as possible', '\\b(how|is (it|this|that)) urgent', '\\burgency\\b',
  'how (soon|quickly|fast)\\b', 'how long can (you|it|the (work|job)) wait', 'time ?-?(scale|frame|line)',
  '(start|finish|completion|preferred|ideal|target) date', '\\byou\\b.*\\b(spend|afford)\\b', 'how much (do|would|can|could|will|are|were) you\\b.*\\b(pay|invest|put)',
  '\\bwhen (do|would|will|are|should|could|can|must|is)\\b(?!.*\\b(hear|notice|see|smell|feel)\\b).*\\b(want|need|start|begin|like|look|hop(e|ing)|plan|finish|done|complete[d]?|book|move in)',
  'need (it|this|us|them|the (work|job))\\b.*\\b(today|tonight|tomorrow|this (week|month)|next (week|month)|by )',
].join('|'), 'i');
const asksWhenOrMoney = (root) =>
  [root.getAttribute('data-title'), root.getAttribute('data-ask'), ...all('summary, thead th, tr:first-child th', root).map((n) => n.textContent)]
    .some((t) => t && OFF_LIMITS.test(t));

const FORMS = {
  picker: ['tabs', 'cards', 'single', 'finder', 'line', 'cover', 'spots', 'sift'],
  steps: ['rail', 'timeline', 'tap', 'drawing', 'spread'],
  compare: ['cards', 'toggle', 'slider', 'grow'],
  checklist: ['ticks', 'cards', 'quick'],
  gauge: ['dial', 'bar', 'moving'],
  beforeafter: ['wipe', 'swap'],
  builder: ['sheet', 'stages', 'areas'],
  months: ['bars'],
  bill: ['slide'],
  size: ['draw'],
};
const DRAWN = { steps: { drawing: 'figure svg', spread: 'figure svg' }, gauge: { moving: 'figure svg [data-move]' }, picker: { spots: 'figure [data-spot]', sift: '[data-for]' }, builder: { areas: 'figure [data-area]' } };
const SHELLS = {
  picker: ['open', 'card', 'band', 'photo', 'aside'],
  steps: ['open', 'band', 'card'],
  compare: ['open', 'card', 'band'],
  checklist: ['card', 'open', 'aside', 'photo'],
  gauge: ['band', 'card', 'open', 'aside'],
  beforeafter: ['band', 'open', 'card'],
  builder: ['card', 'open', 'band'],
  months: ['band', 'open', 'card'],
  bill: ['card', 'open', 'band'],
  size: ['open', 'band', 'card'],
};
const SMALL = ['single', 'line', 'bar', 'quick', 'ticks'];
function planShells(parts, seed) {
  let last = '';
  const used = {};
  return parts.map(({ kind, form, photo }, n) => {
    const can = SHELLS[kind].filter((x) => x !== last && (x !== 'photo' || photo) && x !== 'aside' && (n || x !== 'card'));
    const best = can.slice().sort((a, b) => (b === 'photo') - (a === 'photo') || (used[a] || 0) - (used[b] || 0) || hash(`${seed}${n}${a}`) - hash(`${seed}${n}${b}`))[0] || 'open';
    used[best] = (used[best] || 0) + 1;
    last = best;
    return best;
  });
}

function settings() {
  const host = document.querySelector('[data-tlf-site]') || document.body;
  const get = (k, d = '') => host.getAttribute(`data-tlf-${k}`) ?? d;
  const lists = (text, known) => {
    const out = {};
    for (const part of text.split(';')) {
      const [kind, list] = part.split('=').map((x) => x && x.trim());
      if (known[kind] && list) out[kind] = list.split(',').map((x) => x.trim()).filter((x) => known[kind].includes(x));
    }
    return out;
  };
  return {
    site: get('site', location.hostname),
    niche: get('niche'),
    service: get('service'),
    quote: get('quote', '#quote'),
    tray: get('tray', 'pill'),
    trayName: get('tray-name', 'My quote'),
    formAt: get('form-at'),
    sentWhen: get('sent-when'),
    quoteOpen: get('quote-open'),
    callAt: get('call-at'),
    track: get('track', 'on'),
    trayAbove: get('tray-above'),
    keep: get('keep', 'visit'),
    forms: lists(get('forms'), FORMS),
    shells: lists(get('shells'), SHELLS),
  };
}

function chooseForm(root, kind, nth, set) {
  const asked = root.getAttribute('data-form');
  const drawn = DRAWN[kind] || {};
  if (FORMS[kind].includes(asked) && (!drawn[asked] || root.querySelector(drawn[asked]))) return asked;
  const list = FORMS[kind].filter((f) => !drawn[f]);
  const own = set.forms[kind]?.filter((f) => !drawn[f]);
  if (own && own.length) return own[nth % own.length];
  return list[(hash(set.site + location.pathname + kind) + nth) % list.length];
}
function stack(parts, fit) {
  const box = el('div', { class: fit ? 'tlf-stack tlf-fit' : 'tlf-stack' }, ...parts);
  const show = (i) =>
    parts.forEach((p, n) => {
      p.classList.toggle('tlf-now', n === i);
      p.inert = n !== i;
    });
  show(0);
  return { box, show };
}
let shelf = null;
function openShelf(keep) {
  shelf = null;
  if (keep === 'page') return;
  try { sessionStorage.setItem('tlf-try', '1'); sessionStorage.removeItem('tlf-try'); shelf = sessionStorage; } catch { /* blocked: this page only */ }
}
const carries = () => !!shelf;
const stored = (k) => { try { return shelf && JSON.parse(shelf.getItem(k)); } catch { return null; } };
const store = (k, v) => { try { if (shelf) v === null ? shelf.removeItem(k) : shelf.setItem(k, JSON.stringify(v)); } catch { /* full or blocked */ } };
function roving(list, buttons) {
  const go = (i) => {
    const b = buttons[(i + buttons.length) % buttons.length];
    buttons.forEach((x) => (x.tabIndex = x === b ? 0 : -1));
    b.focus();
  };
  list.addEventListener('keydown', (e) => {
    const i = buttons.indexOf(document.activeElement);
    if (i < 0) return;
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (step) go(i + step);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(buttons.length - 1);
    else return;
    e.preventDefault();
  });
}
function onSight(node, run) {
  const eye = new IntersectionObserver((seen) => { if (seen.some((s) => s.isIntersecting)) { eye.disconnect(); run(); } }, { threshold: 0.45 });
  eye.observe(node);
}
function nudge(node, range, paint) {
  if (calm()) return;
  const from = Number(range.value), step = Number(range.step) || 1, span = Number(range.max) - Number(range.min);
  const by = Math.max(step, Math.round(span / 40 / step) * step), far = Math.min(Number(range.max), from + span / 4);
  let mine = true, out = true;
  const stop = () => { mine = false; };
  ['pointerdown', 'keydown', 'input'].forEach((e) => range.addEventListener(e, stop));
  const go = () => {
    if (!mine) return;
    const v = Number(range.value) + (out ? by : -by);
    if (out && v > far) out = false;
    else { range.value = String(Math.max(from, v)); paint(); if (!out && v <= from) return; }
    setTimeout(go, Math.min(260, 2600 * by / span));
  };
  onSight(node, () => setTimeout(go, 500));
}

let live;
function say(text) {
  if (!live || !live.isConnected) {
    live = el('div', { class: 'tlf-sr', role: 'status', 'aria-live': 'polite' });
    document.body.append(live);
  }
  live.textContent = '';
  setTimeout(() => (live.textContent = text), 60);
}

return { all, el, svg, slug, hash, clean, calm, newId, OFF_LIMITS, asksWhenOrMoney, FORMS, DRAWN, SHELLS, SMALL, planShells, settings, chooseForm, stack, openShelf, carries, stored, store, roving, onSight, nudge, say };
})();
const m_words = (() => {
const { hash } = m_core;

const WORDS = {
  picker: [
    ['Put this in my quote', 'add'], ['Get a quote for this', 'go'], ['Find out how much', 'go'],
    ['Ask about this', 'add'], ['This is my problem', 'add'], ['Get this priced', 'go'],
  ],
  compare: [
    ['Ask about this one', 'add'], ['Put this in my quote', 'add'], ['Get a price for this', 'go'],
    ['This sounds like mine', 'add'], ['Find out how much', 'go'],
  ],
  checklist: [
    ['Add to my list', 'add'], ['Mention this for me', 'add'], ['Put this in my quote', 'add'], ['Tell them this', 'add'],
  ],
  gauge: [
    ['Send this reading', 'go'], ['Put my reading in the quote', 'add'], ['Ask about this reading', 'add'],
    ['Find out how much to fix', 'go'],
  ],
  beforeafter: [['I want this done', 'add'], ['Get a quote for this', 'go'], ['Ask about this', 'add']],
  builder: [
    ['Put this job in my quote', 'add'], ['Get a price for this job', 'go'], ['Find out how much', 'go'],
    ['Send this job over', 'go'],
  ],
  bill: [['Ask about this', 'add'], ['Put this in my quote', 'add'], ['Get this priced', 'go']],
  size: [['Put this size in my quote', 'add'], ['Get a price for this size', 'go'], ['Ask about a job this size', 'add']],
  link: [
    ['Add this to my quote', 'add'], ['Put this in my quote', 'add'], ['Add to my list', 'add'], ['Ask about this', 'add'],
  ],
};

const MAIN_CTA = 'Quick Quote Online';

const used = new Set();
const forgetWords = () => used.clear();
function wordFor(kind, site, page, nth, own) {
  const list = WORDS[kind] || WORDS.link;
  if (own) return list.find((w) => w[0].toLowerCase() === own.toLowerCase()) || [own, 'add'];
  const start = hash(`${site}|${page}|${kind}|${nth}`);
  for (let i = 0; i < list.length; i++) {
    const w = list[(start + i) % list.length];
    if (!used.has(w[0])) return used.add(w[0]), w;
  }
  return list[start % list.length];
}

return { WORDS, MAIN_CTA, forgetWords, wordFor };
})();
const m_track = (() => {
let base = {};
const once = new Set();

function trackStart(set) {
  base = { site: set.site, niche: set.niche, service: set.service, off: set.track === 'off' };
  once.clear();
}

function hub() {
  for (const s of document.querySelectorAll('script[data-site][src]')) {
    if (s.type && !/^(module|text\/javascript|application\/javascript)$/i.test(s.type)) continue;
    let end = s.getAttribute('data-endpoint');
    if (!end && /\/tracker(\.min)?\.js/.test(s.src) && new URL(s.src).origin !== location.origin) end = new URL(s.src).origin;
    if (end) return { site: s.getAttribute('data-site'), url: `${end.replace(/\/$/, '')}/track` };
  }
  return null;
}
function track(event, d = {}, key) {
  if (key) {
    const k = `${event}|${key}`;
    if (once.has(k)) return;
    once.add(k);
  }
  const meta = { niche: base.niche || null, service: base.service || null };
  for (const k of ['element', 'kind', 'form', 'question', 'choice', 'wording', 'via', 'act', 'items', 'count'])
    if (d[k] !== undefined && d[k] !== null) meta[k] = typeof d[k] === 'string' ? d[k].slice(0, 60) : d[k];
  document.dispatchEvent(new CustomEvent('tlf-event', { detail: { event, site: base.site, page: location.pathname, ...meta } }));
  if (base.off) return;
  const h = hub();
  if (!h) return;
  const body = JSON.stringify({
    site: h.site, event, page: location.pathname, referrer: document.referrer.split(/[?#]/)[0],
    cta: [d.element, d.question, d.choice].filter(Boolean).join('.').slice(0, 120) || null,
    wd: navigator.webdriver ? 1 : 0, meta,
  });
  try {
    if (!(navigator.sendBeacon && navigator.sendBeacon(h.url, body)))
      fetch(h.url, { method: 'POST', body, keepalive: true }).catch(() => {});
  } catch { /* tracking must never break the page */ }
}
function watchShown(root, ctx) {
  if (!('IntersectionObserver' in window)) return;
  let timer;
  const io = new IntersectionObserver((list) => {
    const e = list[list.length - 1];
    const good = e.isIntersecting && (e.intersectionRatio >= 0.5 || e.intersectionRect.height >= innerHeight * 0.5);
    clearTimeout(timer);
    if (good) timer = setTimeout(() => {
      if (document.visibilityState !== 'visible') return;
      io.disconnect();
      for (const q of ctx.asks || [ctx.q]) track('question_shown', about(ctx, { question: q }), `${ctx.id}|${q}`);
    }, 1000);
  }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.75, 1] });
  io.observe(root);
}

const about = (ctx, more = {}) => ({
  element: ctx.id, kind: ctx.kind, form: ctx.form, question: ctx.q, wording: ctx.word && ctx.word[0], act: ctx.word && ctx.word[1], ...more,
});

const answered = (ctx, choice, q = ctx.q) =>
  track('question_answered', about(ctx, { question: q, choice }), `${ctx.id}|${q}|${choice}`);

return { trackStart, hub, track, watchShown, about, answered };
})();
const m_tray = (() => {
const { all, el, clean, say, calm, newId, stored, store, carries } = m_core;
const { track, about } = m_track;
const { MAIN_CTA, wordFor } = m_words;

const KEY = 'tlf-list';
let set = {};
let items = [];
const hear = new Set();

const read = () => { const v = stored(KEY); return Array.isArray(v) ? v.filter((i) => i && ['id', 'q', 'c', 'text'].every((k) => typeof i[k] === 'string')) : []; };
const write = () => store(KEY, items);

const listItems = () => items.slice();
const onList = (fn) => (hear.add(fn), fn(items));
const changed = () => { write(); hear.forEach((fn) => fn(items)); };
const safe = (t) => clean(t).replace(/https?:\/\/\S+|www\.\S+|\S+@\S+|\+?\d[\d\s().-]{8,}\d/gi, '').slice(0, 140).trim();

function putItem(ctx, { q = ctx.q, c, text, only, quiet }) {
  text = safe(text);
  if (!text) return;
  const id = `${q}:${c}`;
  const had = items.find((i) => i.id === id);
  if (had && had.text === text) return;
  items = items.filter((i) => i.id !== id && !(only && i.q === q));
  items.push({ id, q, c, text });
  changed();
  if (!had && !quiet) track('added_to_quote', about(ctx, { question: q, choice: c }), id);
}
function dropItem(id) { items = items.filter((i) => i.id !== id); changed(); }
function clearList() { items = []; changed(); }
const has = (id) => items.some((i) => i.id === id);
const tidyPath = (p) => p.replace(/index\.html?$/, '').replace(/\/+$/, '') || '/';
function quoteHere() {
  try { const u = new URL(set.quote, location.href); return u.origin === location.origin && tidyPath(u.pathname) === tidyPath(location.pathname); } catch { return false; }
}
const quoteId = () => (quoteHere() ? decodeURIComponent((set.quote.split('#')[1] || '').trim()) : '');
function quoteSpot() {
  const id = quoteId();
  return (id && document.getElementById(id)) || document.querySelector('[data-lead-form]');
}
const reachable = (n) => n.getClientRects().length > 0 && getComputedStyle(n).visibility !== 'hidden' && !n.closest('[aria-hidden="true"]');
let ours = false;
const callCard = () => { const spot = quoteSpot(); return (set.callAt && quoteHere() && !(spot && reachable(spot)) && all(set.callAt).find(reachable)) || null; };
let ready;
function onCard() {
  const card = callCard();
  if (!card || !items.length) { if (ready) { ready.remove(); ready = null; } return card; }
  if (!ready) ready = el('div', { class: 'tlf-ready' });
  ready.replaceChildren(el('p', { class: 'tlf-ready-h', text: 'Have these ready when you ring' }), el('ul', {}, ...items.map((i) => el('li', { text: i.text }))));
  if (ready.parentElement !== card) card.append(ready);
  return card;
}
function goTo(n) {
  shut();
  n.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
  if (!n.hasAttribute('tabindex')) n.tabIndex = -1;
  n.focus({ preventScroll: true });
}
function openHidden(spot) {
  const by = set.quoteOpen && all(set.quoteOpen).find((n) => n.getClientRects().length);
  const box = spot.closest('dialog, details, [popover]');
  if (by) { shut(); ours = true; by.click(); ours = false; return; }
  if (box && box.tagName === 'DIALOG' && box.showModal && !box.open) { shut(); box.showModal(); return; }
  if (box && box.tagName === 'DETAILS') { shut(); box.open = true; spot.scrollIntoView({ block: 'start' }); return; }
  if (box && box.showPopover) { shut(); try { box.showPopover(); } catch { /* open already */ } return; }
  console.warn('the quote form is hidden. Set data-tlf-quote-open to the button that opens it.');
  byHand.hidden = false;
  note.textContent = 'The form is closed at the moment. Your choices are put in when you open it, or copy them here.';
  unfold();
}
const willReach = () => carries() && !quoteHere();
function openQuote(via, ctx) {
  track('quote_opened', ctx ? about(ctx, { via }) : { via, wording: MAIN_CTA }, `${via}|${ctx ? ctx.id : ''}`);
  const spot = quoteSpot(), card = onCard();
  if (card) return goTo(card);
  if (!spot) {
    if (willReach() || !items.length || (via === 'tray' && !quoteHere())) return location.assign(set.quote);
    if (quoteHere()) console.warn(`no quote form found at "${set.quote}". Set data-tlf-quote to where it is.`);
    return unfold();
  }
  if (!reachable(spot)) return openHidden(spot);
  goTo(spot);
}
const HEAD = 'What I need help with:';
const lineFor = (i) => `- ${i.text}`;
const asText = (list) => (list.length ? [HEAD, ...list.map(lineFor)].join('\n') : '');
function copyButton(getList, from) {
  const b = el('button', { type: 'button', class: 'tlf-quiet', text: 'Copy these for the form', 'data-event': 'click_ui', 'data-cta': 'quote-list.copy', on: { click: async () => {
    try { await navigator.clipboard.writeText(asText(getList())); b.textContent = 'Copied. Paste them into the form'; say('Copied'); }
    catch {
      const r = document.createRange(); r.selectNodeContents(from);
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      b.textContent = 'Selected. Copy and paste them into the form';
    }
  } } });
  return b;
}
function addButton(ctx, { q = ctx.q, c, text: words, only }) {
  const text = () => (typeof words === 'function' ? words() : words);
  const [word, act] = ctx.word;
  const id = `${q}:${c}`;
  const label = el('span', { class: 'tlf-add-t', text: word });
  const b = el('button', { type: 'button', class: 'tlf-add', 'aria-pressed': 'false', 'data-tlf-item': id, 'data-event': 'click_ui', 'data-cta': `${ctx.id}.add` },
    el('span', { class: 'tlf-add-i', 'aria-hidden': 'true' }), label);
  const more = el('span', { class: 'tlf-sr', text: `: ${text()}` });
  b.append(more);
  b.addEventListener('click', () => {
    if (has(id)) { dropItem(id); say(`Taken off: ${text()}`); return; }
    putItem(ctx, { q, c, text: text(), only });
    say(`Added to ${set.trayName}: ${text()}`);
    if (act === 'go') openQuote('element', ctx);
  });
  hear.add((list) => {
    const inIt = list.some((i) => i.id === id);
    b.setAttribute('aria-pressed', String(inIt));
    label.textContent = inIt ? 'On your list' : word;
  });
  const inIt = has(id);
  b.setAttribute('aria-pressed', String(inIt));
  if (inIt) label.textContent = 'On your list';
  return b;
}
function swapAdds(ctx, root, opts = {}) {
  const links = all('a[data-add]', root).filter((a) => !a.hasAttribute('href'));
  for (const a of links) {
    const text = a.getAttribute('data-add');
    const own = a.getAttribute('data-words');
    const b = addButton(own ? { ...ctx, word: wordFor(ctx.kind, '', '', 0, own) } : ctx, { ...opts, c: opts.c || a.getAttribute('data-choice') || text.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48), text });
    const p = a.parentElement;
    a.replaceWith(b);
    if (p && p.tagName === 'P' && p.textContent === b.textContent) p.classList.add('tlf-act');
  }
  return links.length;
}

let panel, opener, head, note, byHand;
const unfold = () => {
  panel.hidden = false;
  opener.setAttribute('aria-expanded', 'true');
  head.focus({ preventScroll: true });
};
const shut = (back) => {
  if (!panel || panel.hidden) return;
  panel.hidden = true;
  opener.setAttribute('aria-expanded', 'false');
  if (back) opener.focus();
};

function startTray(settings) {
  set = settings;
  items = read();
  hear.clear();
  const count = el('span', { class: 'tlf-tray-n' });
  const rows = el('ul', { class: 'tlf-tray-list' });
  const go = el('a', { href: set.quote, class: 'tlf-go', 'data-event': 'click_quote_cta', 'data-cta': 'quote-list.quote', text: MAIN_CTA });
  note = el('p', { class: 'tlf-tray-note' });
  byHand = el('p', { class: 'tlf-tray-hand' }, copyButton(listItems, rows));
  const pid = newId('tray');
  opener = el('button', { type: 'button', class: 'tlf-tray-open', 'aria-expanded': 'false', 'aria-controls': pid, 'data-event': 'click_ui', 'data-cta': 'quote-list.open' },
    el('span', { class: 'tlf-tray-name', text: set.trayName }), count);
  head = el('p', { class: 'tlf-tray-head', tabindex: '-1', text: set.trayName });
  panel = el('div', { class: 'tlf-tray-panel', id: pid, role: 'group', 'aria-label': set.trayName, hidden: true },
    el('div', { class: 'tlf-tray-top' }, head,
      el('button', { type: 'button', class: 'tlf-tray-shut', 'aria-label': 'Close', 'data-event': 'click_ui', 'data-cta': 'quote-list.close', on: { click: () => shut(true) } })),
    rows,
    note, byHand,
    el('div', { class: 'tlf-tray-foot' },
      go,
      el('button', { type: 'button', class: 'tlf-quiet', 'data-event': 'click_ui', 'data-cta': 'quote-list.clear', text: 'Clear all', on: { click: () => { clearList(); say('List cleared'); } } })));
  const tray = el('div', { role: 'complementary', class: `tlf-tray tlf-tray-${['pill', 'bar', 'slip'].includes(set.tray) ? set.tray : 'pill'}`, 'aria-label': set.trayName, hidden: true }, panel, opener);
  document.body.append(tray);

  opener.addEventListener('click', () => {
    if (!panel.hidden) return shut();
    unfold();
  });
  tray.addEventListener('keydown', (e) => e.key === 'Escape' && shut(true));
  go.addEventListener('click', (e) => { if (!go.getAttribute('href').startsWith('tel:')) { e.preventDefault(); openQuote('tray'); } });
  const near = new Set();
  const aside = () => {
    const danger = all('.tlf-safety').some((n) => !n.closest('[inert]') && !n.closest('details:not([open])') && n.getClientRects().length);
    if (danger) shut();
    const on = danger || near.size > 0;
    tray.classList.toggle('tlf-away', on);
    tray.inert = on;
  };

  let last = -1;
  const draw = (list) => {
    tray.hidden = !list.length;
    if (!list.length) shut();
    count.textContent = String(list.length);
    const spot = quoteSpot(), card = onCard(), lost = !card && !spot && !willReach();
    byHand.hidden = !lost;
    note.textContent = card ? 'Have these ready when you ring. They are on the card with the number too.'
      : !lost ? 'These go into the quote form for you. You can change them there.'
      : quoteHere() ? 'There is no form on this page to put these in. Copy them, or read them out when you ring.'
        : 'Your browser will not carry these to the form. Copy them here, then paste them in.';
    const ring = (card && card.querySelector('a[href^="tel:"]')) || ((lost || card) && quoteHere() && document.querySelector('a[href^="tel:"]'));
    go.textContent = ring ? `Call ${ring.getAttribute('href').slice(4)}` : MAIN_CTA;
    go.setAttribute('href', ring ? ring.getAttribute('href') : set.quote);
    opener.setAttribute('aria-label', `${set.trayName}, ${list.length} ${list.length === 1 ? 'thing' : 'things'}. Open the list`);
    rows.replaceChildren(...list.map((i, n) =>
      el('li', {}, el('span', { text: i.text }),
        el('button', { type: 'button', class: 'tlf-tray-x', 'aria-label': `Take off: ${i.text}`, 'data-event': 'click_ui', 'data-cta': 'quote-list.remove', on: { click: () => {
          dropItem(i.id);
          say(`Taken off: ${i.text}`);
          const next = rows.querySelectorAll('button')[Math.min(n, items.length - 1)];
          if (next) next.focus(); 
        } } }))));
    if (last >= 0 && list.length > last && !calm()) { opener.classList.remove('tlf-bump'); void opener.offsetWidth; opener.classList.add('tlf-bump'); }
    last = list.length;
    if (list.length) lift(tray);
    document.body.classList.toggle('tlf-has-bar', set.tray === 'bar' && !!list.length);
  };
  onList(draw);
  aside();
  let was = callCard();
  addEventListener('resize', () => { const is = callCard(); if (is !== was) { was = is; draw(items); } if (!tray.hidden) lift(tray); }, { passive: true });
  let t; const soon = () => { clearTimeout(t); t = setTimeout(() => { aside(); if (!tray.hidden) lift(tray); }, 120); };
  addEventListener('scroll', soon, { passive: true });
  for (const e of ['transitionend', 'animationend']) document.addEventListener(e, (x) => tray.contains(x.target) || soon());
  new MutationObserver((l) => l.some((m) => !tray.contains(m.target)) && soon()).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open', 'inert'] });
  addEventListener('pageshow', (e) => { if (e.persisted && carries()) { items = read(); hear.forEach((fn) => fn(items)); } });

  const ends = [quoteSpot(), ...(set.callAt ? all(set.callAt) : [])].filter(Boolean);
  if (ends.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((e) => { e.forEach((x) => near[x.isIntersecting ? 'add' : 'delete'](x.target)); aside(); }, { rootMargin: '0px 0px -25% 0px' });
    ends.forEach((n) => io.observe(n));
  }
}
function lift(tray) {
  const pinned = (n) => { for (; n && n !== document.body; n = n.parentElement) if (/fixed|sticky/.test(getComputedStyle(n).position)) return n; return null; };
  let bars = [];
  if (set.trayAbove) bars = all(set.trayAbove);
  else for (const x of [0.12, 0.5, 0.94]) for (const up of [6, 40]) for (const n of document.elementsFromPoint(innerWidth * x, innerHeight - up)) { const b = !tray.contains(n) && pinned(n); if (b) bars.push(b); }
  const tops = bars.filter((b) => b.getClientRects().length && !b.contains(tray)).map((b) => b.getBoundingClientRect()).filter((r) => r.height < innerHeight * 0.3 && r.bottom > innerHeight - 40).map((r) => r.top);
  tray.style.setProperty('--tlf-lift', `${tops.length ? Math.max(0, Math.round(innerHeight - Math.min(...tops))) : 0}px`);
}
function watchQuoteLinks() {
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || ours || a.closest('.tlf-tray')) return;
    const h = a.getAttribute('href');
    if (/^(tel|mailto|sms|whatsapp):|\/\/(wa\.me|api\.whatsapp\.com)\b/i.test(h)) return;
    if (h === set.quote || a.closest('p.cta') || (set.quote.includes('#') && h.endsWith(`#${set.quote.split('#')[1]}`)))
      track('quote_opened', { via: 'link', wording: clean(a.textContent).slice(0, 40) }, 'link');
  });
}

return { listItems, onList, putItem, dropItem, clearList, has, quoteHere, quoteId, quoteSpot, openQuote, HEAD, lineFor, asText, copyButton, addButton, swapAdds, startTray, watchQuoteLinks };
})();
const m_carry = (() => {
const { all, el, stored, store } = m_core;
const { listItems, onList, clearList, quoteSpot, quoteId, copyButton, asText, lineFor, HEAD } = m_tray;
const { track } = m_track;

const LAST = 'tlf-put';
let set = {};
const touched = new WeakSet();
const mine = new WeakMap();
const framed = new WeakMap();

const seen = (f) => !!f && !f.disabled && !f.readOnly && f.type !== 'hidden' && f.getClientRects().length > 0 &&
  getComputedStyle(f).visibility !== 'hidden' && !f.closest('[aria-hidden="true"]');
const trap = (f) => /captcha|honey|hp_|website|url/i.test(`${f.name} ${f.id}`) || f.tabIndex < 0;

function findForm() {
  const usable = (n) => { const f = n.tagName === 'FORM' ? n : n.querySelector('form') || n; return f.querySelector('textarea, select') ? f : null; };
  const spot = quoteId() ? document.getElementById(quoteId()) : null;
  const near = spot ? [spot.matches('form, [data-lead-form]') ? spot : null, ...all('[data-lead-form], form', spot)].filter(Boolean) : [];
  if (!set.formAt && near.length) return near.map(usable).find(Boolean) || null;
  for (const p of [set.formAt, '[data-lead-form]', 'form[data-form="quote"]', '#quote form', '#contact form', '#quote-form form', '#quote-form-card form'].filter(Boolean))
    for (const n of all(p)) { const f = usable(n); if (f) return f; }
  return null;
}

function roomIn(box) {
  if (box.maxLength > 0) return box.maxLength;
  const m = /\/\s*([\d,]+)\s*$/.exec((box.parentElement && box.parentElement.querySelector('.lf-n') || {}).textContent || '');
  return m ? Number(m[1].replace(/,/g, '')) : 4000;
}

function set_(field, value, quiet) {
  const proto = field.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLSelectElement;
  Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(field, value);
  field.dispatchEvent(new Event('input', { bubbles: !quiet }));
  if (!quiet) field.dispatchEvent(new Event('change', { bubbles: true }));
}
const wrote = new WeakMap();
function memory(box) {
  if (wrote.has(box)) return wrote.get(box);
  const m = { put: [], left: [] };
  const old = stored(LAST);
  if (box.value && old && old.at === location.pathname && Array.isArray(old.put)) {
    const lines = box.value.split('\n');
    m.put = old.put.filter((i) => i && typeof i.text === 'string' && lines.includes(lineFor(i)));
    if (m.put.length) m.left = old.put.filter((i) => i && !m.put.includes(i)).map((i) => i.id);
  }
  if (old && Array.isArray(old.left)) m.left.push(...old.left.filter((id) => typeof id === 'string'));
  wrote.set(box, m);
  return m;
}

const keepNote = (m) => store(LAST, { at: location.pathname, put: m.put, left: m.left });
function notice(box) {
  const m = memory(box), lines = box.value.split('\n');
  for (const i of m.put.slice()) if (!lines.includes(lineFor(i))) { m.put.splice(m.put.indexOf(i), 1); m.left.push(i.id); }
  return m;
}

function fillMessage(box, list, quiet) {
  const now = box.value, m = notice(box);
  const lines = now ? now.split('\n') : [];
  m.left = m.left.filter((id) => list.some((i) => i.id === id));
  const theirs = lines.filter((l) => l !== HEAD && !m.put.some((i) => lineFor(i) === l)).join('').trim();

  for (const i of m.put.slice()) {
    const same = list.find((x) => x.id === i.id), at = lines.indexOf(lineFor(i));
    if (same && same.text !== i.text) { lines[at] = lineFor(same); i.text = same.text; }
    if (!same) { lines.splice(at, 1); m.put.splice(m.put.indexOf(i), 1); }
  }
  const room = roomIn(box), size = () => lines.join('\n').length, unfit = [];
  for (const i of list) {
    if (m.put.some((x) => x.id === i.id) || m.left.includes(i.id)) continue;
    if (lines.includes(lineFor(i))) { m.put.push({ id: i.id, text: i.text }); continue; }
    let at = m.put.length ? lines.indexOf(lineFor(m.put[m.put.length - 1])) : lines.indexOf(HEAD);
    while (at >= 0 && /^- /.test(lines[at + 1] || '')) at++;
    const add = at >= 0 || m.put.length ? [lineFor(i)] : [...(lines.join('').trim() ? [''] : []), HEAD, lineFor(i)];
    if (size() + add.join('\n').length + (lines.length ? 1 : 0) > room) { unfit.push(i); continue; }
    if (at >= 0) lines.splice(at + 1, 0, ...add); else lines.push(...add);
    m.put.push({ id: i.id, text: i.text });
  }
  const top = lines.indexOf(HEAD);
  if (!m.put.length && top >= 0 && !/^- /.test(lines[top + 1] || '')) lines.splice(top, 1);
  let next = lines.join('\n');
  if (!m.put.length && next !== now) next = theirs ? next.replace(/^\n+|\n+$/g, '') : '';
  keepNote(m);
  if (next !== now) set_(box, next, quiet);
  return unfit;
}

const tokens = (s) => new Set(String(s).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/)
  .map((w) => w.replace(/(ings?|ation|ed|s)$/, '')).filter((w) => w.length > 2 && !['the', 'and', 'for', 'our', 'other', 'your'].includes(w)));
function bestOption(options, phrases) {
  for (const p of phrases) {
    const exact = options.find((o) => o.trim().toLowerCase() === p.trim().toLowerCase());
    if (exact) return exact;
  }
  for (const p of phrases) {
    const want = tokens(p);
    const hits = options.map((o) => [o, tokens(o)]).filter(([, t]) => t.size && [...t].every((w) => want.has(w)));
    const most = Math.max(0, ...hits.map(([, t]) => t.size));
    const top = hits.filter(([, t]) => t.size === most);
    if (top.length === 1) return top[0][0];
  }
  return null;
}

function fillSelects(form, list, quiet) {
  const phrases = [set.service, ...list.map((i) => i.text)].filter(Boolean);
  for (const s of all('select', form)) {
    const tiles = s.parentElement && s.parentElement.querySelector('.lf-g');
    const name = `${s.name} ${s.getAttribute('aria-label') || ''} ${(s.labels && s.labels[0] && s.labels[0].textContent) || ''}`;
    if (/budget|start|when|date|time|soon|urgen/i.test(name)) continue;
    if ((!seen(s) && !tiles) || touched.has(s) || (s.value && s.value !== (mine.get(s) || {}).now)) continue;
    const options = [...s.options].filter((o) => o.value && !o.disabled);
    const hit = bestOption(options.map((o) => o.textContent), phrases);
    const opt = hit && options.find((o) => o.textContent === hit);
    const next = opt ? opt.value : mine.has(s) ? mine.get(s).was : s.value;
    if (next === s.value) continue;
    const was = mine.has(s) ? mine.get(s).was : s.value;
    set_(s, next, quiet);
    if (opt) mine.set(s, { now: next, was }); else mine.delete(s);
    if (tiles) all('button', tiles).forEach((b) => b.setAttribute('aria-pressed', String(b.value === s.value)));
  }
}

let copy;
function showCopy(before, list, title = 'Your choices so far') {
  if (!list.length) { if (copy) copy.remove(); copy = null; return; }
  if (!copy || !copy.isConnected) {
    const ul = el('ul');
    copy = el('div', { class: 'tlf-copy' }, el('p', { class: 'tlf-copy-h' }), ul);
    copy.append(copyButton(() => copy.list, ul));
    before.before(copy);
  }
  copy.list = list;
  copy.firstChild.textContent = title;
  copy.querySelector('ul').replaceChildren(...list.map((i) => el('li', { text: i.text })));
}
function prefillFrame(frame, list) {
  const key = frame.getAttribute('data-tlf-prefill');
  if (framed.has(frame)) return framed.get(frame) === asText(list);
  if (!key || !list.length) return false;
  const u = new URL(frame.src, location.href);
  const text = asText(list);
  if (text.length > 1500) return false;
  u.searchParams.set(key, text);
  framed.set(frame, text);
  frame.src = u.href;
  return true;
}
const boxIn = (form) => all('textarea', form).find((t) => wrote.has(t)) || all('textarea', form).find((t) => seen(t) && !trap(t)) || null;

function apply(late) {
  const list = listItems();
  const form = findForm();
  if (form) {
    const box = boxIn(form);
    const quiet = form.classList.contains('lf-f') || !!form.querySelector('.lf-f');
    fillSelects(form, list, quiet);
    if (box) { const over = fillMessage(box, list, quiet); showCopy(form, over, over.length === list.length ? undefined : 'These did not fit in the message'); return; }
    if (late) showCopy(form.closest('[data-lead-form]') || form, list);
    return;
  }
  const spot = quoteSpot();
  const frame = spot && (spot.tagName === 'IFRAME' ? spot : spot.querySelector('iframe'));
  if (frame) { if (!prefillFrame(frame, list)) showCopy(frame, list); }
  else if (late && spot) showCopy(spot.querySelector('[data-lead-form]') || spot.lastElementChild || spot, list);
}

const DONE = '.lf-m, .elementor-message-success, .wpforms-confirmation-container-full, .wpcf7-mail-sent-ok, .gform_confirmation_message, [data-form-success]';
const PEND = 'tlf-sending';
const THANKS = /(^|[/_-])(thank-?you|thanks)([/._-]|$)|[/_-](success|sent)([/.]|$)/i;
function inForm() {
  const f = findForm(), box = f && boxIn(f);
  if (!box) return [];
  const lines = box.value.split('\n');
  return memory(box).put.filter((i) => lines.includes(lineFor(i))).map((i) => i.id);
}

function sent(had) {
  store(PEND, null);
  const ids = [];
  for (const i of had) if (JSON.stringify([...ids, i]).length < 700) ids.push(i);
  track('form_sent', { items: ids, count: had.length, form: 'quote' }, 'sent');
  store(LAST, null);
  clearList();
}

const showing = (n) => n.getClientRects().length > 0 && !!n.textContent.trim();
const WRAP = '[data-lead-form], .wpforms-container, .gform_wrapper, .wpcf7, .elementor-widget-form';
function watchSent(spot) {
  let try_ = null;
  const marks = () => all(set.sentWhen ? `${DONE}, ${set.sentWhen}` : DONE).filter(showing);
  document.addEventListener('submit', (e) => {
    const f = e.target;
    if (!f || !f.closest || !(f === findForm() || (spot && spot.contains(f)))) return;
    const wrap = f.closest(WRAP) || f;
    try_ = { at: Date.now(), had: inForm(), f, slot: f.closest('[data-lead-form]'), near: wrap.parentElement, old: new Set(marks()) };
    store(PEND, { at: try_.at, had: try_.had });
  }, true);
  return () => {
    if (!try_ || Date.now() - try_.at > 45000) return;
    const { f, slot, near, old, had } = try_;
    const formlane = slot && slot !== f && !slot.querySelector('form') && slot.querySelector('.lf-m');
    const said = !(slot && slot !== f) && marks().some((n) => {
      if (old.has(n)) return false;
      if (set.sentWhen && n.matches(set.sentWhen)) return true;
      const other = n.closest('form');
      return f.contains(n) || (near && near.contains(n) && (!other || other === f));
    });
    if (formlane || said) { try_ = null; sent(had); }
  };
}

function startCarry(settings) {
  set = settings;
  copy = null;
  const p = stored(PEND);
  if (p && Date.now() - p.at < 60000 && (document.querySelector('[data-tlf-sent]') || THANKS.test(location.pathname))) sent(Array.isArray(p.had) ? p.had : []);
  else if (p) store(PEND, null);

  document.addEventListener('input', (e) => {
    if (!e.isTrusted) return;
    if (e.target.tagName === 'SELECT') touched.add(e.target);
    if (wrote.has(e.target)) keepNote(notice(e.target));
  }, true);
  document.addEventListener('click', (e) => {
    const tile = e.isTrusted && e.target.closest && e.target.closest('.lf-g button');
    if (tile) all('select', tile.closest('.lf-g').parentElement).forEach((s) => touched.add(s));
  }, true);

  const spot = quoteSpot();
  const look = watchSent(spot);
  let had = null, wait;
  let late = false;
  const check = () => {
    look();
    const f = findForm(), box = f && boxIn(f);
    if (f && (box || f) !== had) { had = box || f; apply(late); }
  };
  const soon = () => { clearTimeout(wait); wait = setTimeout(check, 40); };
  new MutationObserver(soon).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'style', 'open', 'aria-hidden'] });
  document.addEventListener('focusin', soon);
  document.addEventListener('transitionend', soon);
  onList((list) => {
    const o = stored(LAST);
    if (o && Array.isArray(o.left) && o.left.some((id) => !list.some((i) => i.id === id))) store(LAST, { ...o, left: o.left.filter((id) => list.some((i) => i.id === id)) });
    apply(late);
  });
  setTimeout(() => { late = true; apply(true); }, 6000);
}

return { findForm, fillMessage, bestOption, startCarry };
})();
const m_picker = (() => {
const { all, el, slug, clean, newId, stack, roving } = m_core;
const { answered } = m_track;
const { addButton, swapAdds } = m_tray;
const DANGER = /\bsmell\w*( of)?( the)? gas\b|\bgas (smell|leak|escap)|\bcarbon monoxide\b|\bco (alarm|detector)\b/i;
const isDanger = (d, label) => (d.hasAttribute('data-safety') ? d.getAttribute('data-safety') !== 'no' : DANGER.test(label));

function parts(ctx) {
  return all(':scope > details', ctx.root).map((d) => {
    const s = d.querySelector('summary');
    const label = clean(s.textContent);
    const c = d.getAttribute('data-choice') || slug(label);
    const body = el('div', { class: 'tlf-body' });
    body.append(...[...d.childNodes].filter((n) => n !== s));
    if (isDanger(d, label)) {
      body.classList.add('tlf-safety');
      all('a[data-add]', body).forEach((a) => { const p = a.parentElement; a.remove(); if (p.tagName === 'P' && !clean(p.textContent)) p.remove(); });
    } else if (!swapAdds(ctx, body, { c })) body.append(el('p', { class: 'tlf-act' }, addButton(ctx, { c, text: label })));
    return { d, s, label, c, body };
  });
}

const attrs = (ctx, c) => ({ type: 'button', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${c}` });

function tabs(ctx, items) {
  const btns = items.map((i, n) => {
    i.id = newId('tab'); i.pid = newId('panel');
    return el('button', { ...attrs(ctx, i.c), role: 'tab', id: i.id, 'aria-controls': i.pid, 'aria-selected': String(n === 0), tabindex: n ? '-1' : '0', class: 'tlf-tab', text: i.label });
  });
  const panels = items.map((i) => el('div', { role: 'tabpanel', id: i.pid, 'aria-labelledby': i.id, tabindex: '0', class: 'tlf-panel' },
    el('p', { class: 'tlf-answer', text: i.label }), i.body));
  const { box, show } = stack(panels);
  const list = el('div', { role: 'tablist', 'aria-labelledby': ctx.titleId, class: 'tlf-tabs' }, ...btns);
  btns.forEach((b, n) => b.addEventListener('click', () => {
    btns.forEach((x, m) => { x.setAttribute('aria-selected', String(m === n)); x.tabIndex = m === n ? 0 : -1; });
    show(n);
    answered(ctx, items[n].c);
  }));
  roving(list, btns);
  return el('div', { class: 'tlf-split' }, list, box);
}

function cards(ctx, items) {
  return el('ul', { class: 'tlf-cards' }, ...items.map((i, n) => {
    i.body.id = newId('card');
    i.body.hidden = true;
    const b = el('button', { ...attrs(ctx, i.c), class: 'tlf-card-b', 'aria-expanded': 'false', 'aria-controls': i.body.id },
      el('span', { class: 'tlf-no', 'aria-hidden': 'true', text: String(n + 1) }), el('span', { text: i.label }), el('span', { class: 'tlf-plus', 'aria-hidden': 'true' }));
    const li = el('li', { class: 'tlf-card' }, b, i.body);
    b.addEventListener('click', () => {
      const open = i.body.hidden;
      i.body.hidden = !open;
      li.classList.toggle('tlf-open', open);
      b.setAttribute('aria-expanded', String(open));
      if (open) answered(ctx, i.c);
    });
    return li;
  }));
}

function single(ctx, items) {
  const btns = items.map((i) => el('button', { ...attrs(ctx, i.c), class: 'tlf-opt', text: i.label }));
  const ask = el('div', { class: 'tlf-ask', role: 'group', 'aria-labelledby': ctx.titleId }, ...btns);
  const answers = items.map((i, n) => {
    i.head = el('p', { class: 'tlf-answer', tabindex: '-1', text: i.label });
    return el('div', { class: 'tlf-reply' },
      el('button', { ...attrs(ctx, 'back'), class: 'tlf-quiet tlf-back', text: 'Pick a different one', on: { click: () => { show(0); btns[n].focus({ preventScroll: true }); } } }), i.head, i.body);
  });
  const { box, show } = stack([ask, ...answers], true);
  btns.forEach((b, n) => b.addEventListener('click', () => { show(n + 1); items[n].head.focus({ preventScroll: true }); answered(ctx, items[n].c); }));
  return box;
}

function finder(ctx, items) {
  const box = el('input', { type: 'search', id: newId('find'), class: 'tlf-find', autocomplete: 'off', spellcheck: 'false', placeholder: 'Type a word that fits', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.find` });
  const note = el('p', { class: 'tlf-found', role: 'status', text: `${items.length} to look through` });
  const none = el('p', { class: 'tlf-none', hidden: true, text: 'Nothing here matches that word. Try another, or describe it in the quote form.' });
  for (const i of items) {
    i.d.append(i.body);
    i.d.classList.add('tlf-row');
    i.s.setAttribute('data-event', 'click_ui');
    i.s.setAttribute('data-cta', `${ctx.id}.${i.c}`);
    i.words = `${i.label} ${i.body.textContent}`.toLowerCase();
    i.d.addEventListener('toggle', () => i.d.open && answered(ctx, i.c));
  }
  box.addEventListener('input', () => {
    const want = box.value.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
    let n = 0;
    for (const i of items) { const ok = want.every((w) => i.words.includes(w)); i.d.hidden = !ok; n += ok; }
    note.textContent = want.length ? `${n} of ${items.length} match` : `${items.length} to look through`;
    none.hidden = n > 0;
  });
  return el('div', { class: 'tlf-finder' },
    el('div', { class: 'tlf-find-bar' }, el('label', { for: box.id, text: 'What are you noticing?' }), box, note),
    el('div', { class: 'tlf-rows' }, ...items.map((i) => i.d), none));
}
function line(ctx, items) {
  const id = newId('line');
  const pick = el('select', { id, class: 'tlf-line-s', 'aria-labelledby': `${ctx.titleId} ${id}-t`, 'data-event': 'click_ui', 'data-cta': `${ctx.id}.pick` },
    el('option', { value: '', text: ctx.root.getAttribute('data-first') || 'choose what fits' }), ...items.map((i, n) => el('option', { value: String(n), text: i.label.charAt(0).toLowerCase() + i.label.slice(1) })));
  const say = ctx.root.getAttribute('data-say');
  const panels = items.map((i) => el('div', { class: 'tlf-reply' }, i.body));
  const { box, show } = stack([el('p', { class: 'tlf-hint', text: 'Pick the closest. The answer comes up here.' }), ...panels], true);
  box.setAttribute('aria-live', 'polite');
  pick.addEventListener('change', () => { const n = pick.value === '' ? -1 : Number(pick.value); show(n + 1); pick.classList.toggle('tlf-set', n >= 0); if (n >= 0) answered(ctx, items[n].c); });
  return el('div', { class: 'tlf-lined' }, el('p', { class: 'tlf-line-p' }, say ? el('label', { for: id, id: `${id}-t`, text: say }) : el('span', { id: `${id}-t`, class: 'tlf-sr', text: 'Choose' }), ' ', pick), box);
}
function cover(ctx, items) {
  const btns = items.map((i, n) => el('button', { ...attrs(ctx, i.c), role: 'radio', 'aria-checked': 'false', tabindex: n ? '-1' : '0', class: 'tlf-tab', text: i.label }));
  const list = el('div', { class: 'tlf-tabs', role: 'radiogroup', 'aria-labelledby': ctx.titleId }, ...btns);
  const { box, show } = stack([el('p', { class: 'tlf-wait', text: 'Tap the closest answer.' }), ...items.map((i) => el('div', { class: 'tlf-reply' }, el('p', { class: 'tlf-answer', text: i.label }), i.body))]);
  box.setAttribute('aria-live', 'polite');
  const surface = ctx.root.getAttribute('data-surface');
  const wall = el('div', { class: `tlf-wall tlf-wall-${['brick', 'boards'].includes(surface) ? surface : 'tiles'}` }, el('span', { class: 'tlf-coat', 'aria-hidden': 'true' }), box);
  btns.forEach((b, n) => b.addEventListener('click', () => {
    btns.forEach((x, m) => { x.setAttribute('aria-checked', String(m === n)); x.tabIndex = m === n ? 0 : -1; });
    show(n + 1);
    wall.classList.remove('tlf-covered'); void wall.offsetWidth; wall.classList.add('tlf-covered'); // so it sweeps again
    answered(ctx, items[n].c);
  }));
  roving(list, btns);
  return el('div', { class: 'tlf-split' }, list, wall);
}
function spots(ctx, items) {
  const figure = ctx.root.querySelector('figure'), marks = all('[data-spot]', figure);
  const at = (m) => Number(m.getAttribute('data-spot')) - 1;
  const btns = items.map((i, n) => el('button', { ...attrs(ctx, i.c), role: 'radio', 'aria-checked': 'false', tabindex: n ? '-1' : '0', class: 'tlf-tab', text: i.label }));
  const list = el('div', { class: 'tlf-tabs', role: 'radiogroup', 'aria-labelledby': ctx.titleId }, ...btns);
  const { box, show } = stack([el('p', { class: 'tlf-wait', text: 'Tap the picture, or choose from the list.' }), ...items.map((i) => el('div', { class: 'tlf-reply' }, el('p', { class: 'tlf-answer', text: i.label }), i.body))]);
  box.setAttribute('aria-live', 'polite');
  const go = (n) => {
    btns.forEach((x, m) => { x.setAttribute('aria-checked', String(m === n)); x.tabIndex = m === n ? 0 : -1; });
    marks.forEach((m) => m.classList.toggle('tlf-spot-on', at(m) === n));
    figure.setAttribute('data-now', String(n + 1));
    show(n + 1);
    answered(ctx, items[n].c);
  };
  btns.forEach((b, n) => b.addEventListener('click', () => go(n)));
  marks.forEach((m) => {
    if (!items[at(m)]) return;
    m.classList.add('tlf-spot');
    const [x, y] = (m.getAttribute('data-at') || '').split(' ');
    if (y) { m.classList.add('tlf-pin'); m.setAttribute('aria-hidden', 'true'); m.style.setProperty('left', `${x}%`); m.style.setProperty('top', `${y}%`); }
    m.addEventListener('click', () => go(at(m)));
  });
  roving(list, btns);
  figure.classList.add('tlf-spots-f');
  return el('div', { class: 'tlf-spots' }, figure, el('div', {}, list, box));
}
function sift(ctx, items) {
  const rows = all('[data-for]', ctx.root), list = rows[0].closest('ul, ol') || rows[0].parentElement;
  const wanted = (r) => r.getAttribute('data-for').split(/\s+/).map((n) => Number(n) - 1);
  const btns = items.map((i) => el('button', { ...attrs(ctx, i.c), class: 'tlf-tab', 'aria-pressed': 'false', text: i.label }));
  const replies = items.map((i) => el('div', { class: 'tlf-reply' }, i.body));
  const { box, show } = stack([el('p', { class: 'tlf-hint', text: 'Pick the closest, and the services that deal with it stand out below.' }), ...replies], true);
  const found = el('p', { class: 'tlf-found', role: 'status' });
  let now = -1;
  const go = (n) => {
    now = n === now ? -1 : n;
    btns.forEach((b, m) => b.setAttribute('aria-pressed', String(m === now)));
    show(now + 1);
    let hits = 0;
    rows.forEach((r) => { const on = now >= 0 && wanted(r).includes(now); hits += on; r.classList.toggle('tlf-sift-on', on); });
    list.classList.toggle('tlf-sifting', now >= 0 && hits > 0);
    found.textContent = now < 0 || !hits ? '' : `${hits} of ${rows.length} ${hits === 1 ? 'deals' : 'deal'} with this`;
    if (now >= 0) answered(ctx, items[now].c);
  };
  btns.forEach((b, n) => b.addEventListener('click', () => go(n)));
  list.classList.add('tlf-sift-l');
  return el('div', { class: 'tlf-sift' }, el('div', { class: 'tlf-sift-q', role: 'group', 'aria-labelledby': ctx.titleId }, ...btns), box, found, list);
}

function picker(ctx) {
  const items = parts(ctx);
  if (items.length < 2) return null;
  const made = { tabs, cards, single, finder, line, cover, spots, sift }[ctx.form](ctx, items);
  if (ctx.form !== 'finder') items.forEach((i) => i.d.remove());
  return made;
}

return { picker };
})();
const m_steps = (() => {
const { all, el, calm, newId, onSight } = m_core;
const { swapAdds } = m_tray;

function tidy(li, n, ctx) {
  swapAdds(ctx, li, { only: ctx.form === 'spread' });
  const name = li.querySelector(':scope > strong, :scope > p:first-child > strong');
  const body = el('div', { class: 'tlf-step-b' });
  body.append(...li.childNodes);
  if (name) { name.classList.add('tlf-step-t'); body.prepend(name); }
  li.append(el('span', { class: 'tlf-step-n', 'aria-hidden': 'true', text: String(n + 1) }), body);
  li.classList.add('tlf-step');
}

function rail(ctx, ol, lis) {
  const box = el('div', { class: 'tlf-rail' }, el('span', { class: 'tlf-line', 'aria-hidden': 'true' }), ol);
  let busy = false;
  const draw = () => {
    busy = false;
    const r = ol.getBoundingClientRect();
    if (r.bottom < -200 || r.top > innerHeight + 200) return;
    const at = innerHeight * 0.62;
    box.style.setProperty('--tlf-fill', String(Math.max(0, Math.min(1, (at - r.top) / r.height)).toFixed(3)));
    lis.forEach((li) => li.classList.toggle('tlf-lit', li.getBoundingClientRect().top < at));
  };
  const ask = () => { if (!busy) { busy = true; requestAnimationFrame(draw); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask, { passive: true });
  requestAnimationFrame(draw);
  return box;
}

const nav = (ctx, dir, text) => el('button', { type: 'button', class: `tlf-nav tlf-nav-${dir}`, 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${dir}`, text });

function timeline(ctx, ol, lis) {
  const back = nav(ctx, 'back', 'Back'), next = nav(ctx, 'next', 'Next');
  const count = el('span', { class: 'tlf-count', role: 'status' });
  ol.classList.add('tlf-slide');
  ol.tabIndex = 0;
  ol.setAttribute('aria-labelledby', ctx.titleId);
  let at = 0;
  const width = () => (lis[1] ? lis[1].offsetLeft - lis[0].offsetLeft : 0) || ol.clientWidth || 1; // 0 until the styles land
  const paint = () => {
    const end = ol.scrollLeft + ol.clientWidth >= ol.scrollWidth - 4;
    const seen = Math.max(1, Math.round(ol.clientWidth / width()));
    at = Math.round(ol.scrollLeft / width());
    const from = at + 1, to = end ? lis.length : Math.min(lis.length, at + seen);
    const t = from >= to ? `Step ${to} of ${lis.length}` : `Steps ${from} to ${to} of ${lis.length}`;
    if (count.textContent !== t) count.textContent = t;
    back.disabled = ol.scrollLeft < 4; next.disabled = end;
    lis.forEach((li, n) => li.classList.toggle('tlf-lit', n < to));
  };
  const go = (d) => ol.scrollTo({ left: (at + d) * width(), behavior: calm() ? 'auto' : 'smooth' });
  back.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  let t; ol.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(paint, 60); }, { passive: true });
  addEventListener('resize', paint, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(paint).observe(ol); // the styles can load after the script
  requestAnimationFrame(paint);
  return el('div', { class: 'tlf-timeline' }, ol, el('div', { class: 'tlf-navs' }, count, back, next));
}

function tap(ctx, ol, lis) {
  ol.classList.add('tlf-stack', 'tlf-taps');
  const back = nav(ctx, 'back', 'Back'), next = nav(ctx, 'next', 'Next');
  const count = el('span', { class: 'tlf-count', role: 'status' });
  const bars = lis.map(() => el('span'));
  let at = 0;
  const show = (n) => {
    at = Math.max(0, Math.min(lis.length - 1, n));
    lis.forEach((li, i) => { li.classList.toggle('tlf-now', i === at); li.inert = i !== at; });
    bars.forEach((b, i) => b.classList.toggle('tlf-lit', i <= at));
    count.textContent = `Step ${at + 1} of ${lis.length}`;
    back.disabled = at === 0;
    next.disabled = at === lis.length - 1;
  };
  back.addEventListener('click', () => { show(at - 1); if (back.disabled) next.focus(); });
  next.addEventListener('click', () => { show(at + 1); if (next.disabled) back.focus(); });
  show(0);
  return el('div', { class: 'tlf-tap' }, el('div', { class: 'tlf-bars', 'aria-hidden': 'true' }, ...bars), ol, el('div', { class: 'tlf-navs' }, count, back, next));
}
function drawing(ctx, ol, lis) {
  const art = ctx.root.querySelector('figure'), pic = art.querySelector('svg');
  const some = all('[data-on]', pic).map((n) => ({ n, on: n.getAttribute('data-on').split(/\s+/).map(Number) }));
  let timer = 0, held = false;
  const btns = lis.map((li, n) => {
    const name = li.querySelector('.tlf-step-t'), num = li.querySelector('.tlf-step-n');
    const b = el('button', { type: 'button', class: 'tlf-step-go', 'aria-pressed': 'false', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.step-${n + 1}`, on: { click: () => { held = true; clearTimeout(timer); show(n); } } },
      num, el('span', { class: 'tlf-step-t', text: name ? name.textContent : `Step ${n + 1}` }));
    if (name) name.remove();
    li.prepend(b);
    return b;
  });
  const show = (n) => {
    pic.setAttribute('data-step', String(n + 1));
    some.forEach((x) => x.n.classList.toggle('tlf-off', !x.on.includes(n + 1)));
    btns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === n)));
    lis.forEach((li, i) => li.classList.toggle('tlf-now', i === n));
  };
  const rest = Math.max(0, Math.min(lis.length, Number(ctx.root.getAttribute('data-rest')) || lis.length) - 1);
  if (calm()) show(rest);
  else {
    show(0);
    const play = (n) => { if (held) return; show(n); if (n < lis.length - 1) timer = setTimeout(() => play(n + 1), 2400); else if (rest !== n) timer = setTimeout(() => !held && show(rest), 2400); };
    onSight(art, () => play(0));
  }
  return el('div', { class: 'tlf-drawn' }, art, ol);
}
function spread(ctx, ol, lis) {
  const art = ctx.root.querySelector('figure'), top = lis.length - 1;
  const read = (k) => all(`[data-${k}]`, art).map((n) => [n, ...n.getAttribute(`data-${k}`).trim().split(/\s+/).map(Number)]);
  const grows = read('grows'), fades = read('fades'), shifts = read('shift');
  const names = lis.map((li, n) => (li.querySelector('.tlf-step-t') || { textContent: `Stage ${n + 1}` }).textContent.trim().replace(/[.:]$/, ''));
  const id = newId('spread');
  const r = el('input', { type: 'range', id, class: 'tlf-range', min: '0', max: String(top), step: '0.02', value: '0', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.drag` });
  let at = -1, frame = 0;
  const part = (v, k) => (k < 1 ? 1 : Math.max(0, Math.min(1, (v - k + 0.75) / 0.75)));
  const put = (v) => {
    r.value = String(v);
    r.style.setProperty('--tlf-at', String(v / top));
    for (let k = 1; k <= top; k++) art.style.setProperty(`--tlf-s${k}`, part(v, k).toFixed(3));
    grows.forEach(([n, k]) => { n.style.opacity = String(part(v, k)); });
    fades.forEach(([n, k]) => { n.style.opacity = String(1 - part(v, k)); });
    shifts.forEach(([n, k, x = 0, y = 0, turn = 0]) => { const s = part(v, k); n.style.transform = `translate(${x * s}px, ${y * s}px) rotate(${turn * s}deg)`; });
    const now = Math.round(v);
    if (now === at) return;
    at = now;
    lis.forEach((li, i) => { li.classList.toggle('tlf-now', i === at); li.inert = i !== at; });
    btns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === at)));
    r.setAttribute('aria-valuetext', names[at]);
  };
  const glide = (to) => {
    cancelAnimationFrame(frame);
    if (calm()) { put(to); return; }
    const from = Number(r.value), began = performance.now();
    const go = (t) => { const p = Math.max(0, Math.min(1, (t - began) / 650)); put(from + (to - from) * (1 - (1 - p) ** 3)); if (p < 1) frame = requestAnimationFrame(go); };
    frame = requestAnimationFrame(go);
  };
  const btns = names.map((n, i) => el('button', { type: 'button', class: 'tlf-tab', 'aria-pressed': 'false', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.stop-${i + 1}`, text: n, on: { click: () => glide(i) } }));
  r.addEventListener('input', () => { cancelAnimationFrame(frame); put(Number(r.value)); });
  r.addEventListener('change', () => { if (Number(r.value) % 1) glide(Math.round(Number(r.value))); });
  r.addEventListener('keydown', (e) => {
    const to = { ArrowRight: at + 1, ArrowUp: at + 1, ArrowLeft: at - 1, ArrowDown: at - 1, Home: 0, End: top }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    glide(Math.max(0, Math.min(top, to)));
  });
  ol.classList.add('tlf-stack', 'tlf-taps');
  ol.setAttribute('aria-live', 'polite');
  put(0);
  return el('div', { class: 'tlf-spread' }, art, el('div', { class: 'tlf-spread-c' },
    el('label', { for: id, class: 'tlf-hint', text: ctx.root.getAttribute('data-ask') || 'Slide along to see what happens next' }), r, el('div', { class: 'tlf-spread-s' }, ...btns), ol));
}

function steps(ctx) {
  const ol = ctx.root.querySelector('ol');
  const lis = ol ? all(':scope > li', ol) : [];
  if (lis.length < 2) return null;
  lis.forEach((li, n) => tidy(li, n, ctx));
  return { rail, timeline, tap, drawing, spread }[ctx.form](ctx, ol, lis);
}

return { steps };
})();
const m_compare = (() => {
const { all, el, slug, clean, newId, stack, roving } = m_core;
const { answered } = m_track;
const { addButton, swapAdds } = m_tray;

function grid(table, by) {
  let m = all('tr', table).map((r) => all('th,td', r));
  if (by === 'column') m = m[0].map((_, i) => m.map((r) => r[i]));
  const [head, ...rows] = m;
  return { head: head.map((h) => clean(h.textContent)), rows: rows.filter((r) => r.length === head.length) };
}

const copyOf = (cell) => { const s = el('span'); s.append(...[...cell.childNodes].map((n) => n.cloneNode(true))); return s; };

function asCards(ctx, table, g) {
  table.setAttribute('role', 'table');
  all('thead,tbody', table).forEach((n) => n.setAttribute('role', 'rowgroup'));
  all('tr', table).forEach((n) => n.setAttribute('role', 'row'));
  all('thead th', table).forEach((n) => n.setAttribute('role', 'columnheader'));
  all('tbody tr', table).forEach((tr) => [...tr.children].forEach((c, i) => {
    c.setAttribute('role', i ? 'cell' : 'rowheader');
    if (g.head[i]) c.setAttribute('data-label', g.head[i]);
  }));
  swapAdds(ctx, table);
  return el('div', { class: 'tlf-table' }, table);
}

function verdicts(ctx, g) {
  return g.rows.map((r) => {
    const label = clean(r[0].textContent), c = slug(label);
    const own = r.map((x) => x.querySelector('a[data-add]')).find(Boolean);
    const facts = el('dl', { class: 'tlf-facts' });
    r.slice(1).forEach((cell, i) => {
      const v = copyOf(cell); all('a[data-add]', v).forEach((a) => a.remove());
      facts.append(el('div', {}, el('dt', { text: g.head[i + 1] }), el('dd', {}, v)));
    });
    return { label, c, view: el('div', { class: 'tlf-verdict' }, el('p', { class: 'tlf-answer', text: label }), facts,
      el('p', { class: 'tlf-act' }, addButton(ctx, { c, text: own ? own.getAttribute('data-add') : label, only: true }))) };
  });
}

function whole(table, words = 'See them all side by side') {
  all('a[data-add]', table).forEach((a) => a.remove());
  return el('details', { class: 'tlf-whole' }, el('summary', { text: words, 'data-event': 'click_ui' }), el('div', { class: 'tlf-scroll', tabindex: '0', role: 'region', 'aria-label': 'Full table' }, table));
}

function toggle(ctx, table, g) {
  const v = verdicts(ctx, g);
  const { box, show } = stack(v.map((x) => x.view));
  const name = newId('cmp');
  const btns = v.map((x, n) => el('button', { type: 'button', role: 'radio', 'aria-checked': String(n === 0), tabindex: n ? '-1' : '0', class: 'tlf-tab', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${x.c}`, text: x.label }));
  const list = el('div', { class: 'tlf-tabs', role: 'radiogroup', 'aria-labelledby': name }, ...btns);
  btns.forEach((b, n) => b.addEventListener('click', () => {
    btns.forEach((x, m) => { x.setAttribute('aria-checked', String(m === n)); x.tabIndex = m === n ? 0 : -1; });
    show(n); answered(ctx, v[n].c);
  }));
  roving(list, btns);
  return el('div', {}, el('div', { class: 'tlf-split' }, el('div', {}, el('p', { class: 'tlf-hint', id: name, text: g.head[0] || 'Pick one' }), list), box), whole(table));
}

function slider(ctx, table, g) {
  const v = verdicts(ctx, g);
  const { box, show } = stack(v.map((x) => x.view));
  const id = newId('range');
  const r = el('input', { type: 'range', id, class: 'tlf-range', min: '0', max: String(v.length - 1), step: '1', value: '0', 'aria-valuetext': v[0].label, 'data-event': 'click_ui', 'data-cta': `${ctx.id}.slide` });
  const paint = () => { const n = Number(r.value); show(n); r.setAttribute('aria-valuetext', v[n].label); r.style.setProperty('--tlf-at', String(n / (v.length - 1))); };
  r.addEventListener('input', paint);
  r.addEventListener('change', () => answered(ctx, v[Number(r.value)].c));
  paint();
  const ticks = v.map((x, i) => el('span', { text: x.label, on: { click: () => { r.value = String(i); paint(); answered(ctx, x.c); } } }));
  r.addEventListener('input', () => ticks.forEach((t, i) => t.classList.toggle('tlf-lit', i === Number(r.value))));
  ticks[0].classList.add('tlf-lit');
  return el('div', {}, el('div', { class: 'tlf-slider' },
    el('label', { for: id, class: 'tlf-hint', text: `${g.head[0] || 'Slide'}: slide to yours` }), r,
    el('div', { class: 'tlf-ticks', 'aria-hidden': 'true' }, ...ticks), box), whole(table));
}

function grow(ctx, table, g) {
  const v = verdicts(ctx, g);
  const row = el('ul', { class: v.length > 4 ? 'tlf-grow tlf-grow-many' : 'tlf-grow' });
  const cards = v.map((x, n) => {
    const art = g.rows[n][0].querySelector('svg, img');
    x.view.querySelector('.tlf-answer').remove();
    x.view.id = newId('grow');
    const b = el('button', { type: 'button', class: 'tlf-grow-b', 'aria-controls': x.view.id, 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${x.c}` }, art && el('span', { class: 'tlf-grow-art', 'aria-hidden': 'true' }, art), el('span', { class: 'tlf-grow-n', text: x.label }));
    return { b, view: x.view, li: el('li', { class: 'tlf-grow-c' }, b, x.view) };
  });
  const set = (card, on) => { card.view.hidden = !on; card.li.classList.toggle('tlf-open', on); card.b.setAttribute('aria-expanded', String(on)); };
  cards.forEach((card, n) => {
    set(card, !n);
    card.b.addEventListener('click', () => {
      if (getComputedStyle(row).display === 'flex') cards.forEach((c) => set(c, c === card));
      else set(card, card.view.hidden);
      if (!card.view.hidden) answered(ctx, v[n].c);
    });
  });
  row.append(...cards.map((c) => c.li));
  return el('div', { class: 'tlf-grow-w' }, row);
}

function compare(ctx) {
  const table = ctx.root.querySelector('table');
  if (!table) return null;
  const g = grid(table, ctx.root.getAttribute('data-by'));
  if (g.rows.length < 2 || g.head.length < 2) return null;
  return { cards: asCards, toggle, slider, grow }[ctx.form](ctx, table, g);
}

return { whole, compare };
})();
const m_checklist = (() => {
const { all, el, slug, clean, say, newId, stack } = m_core;
const { answered } = m_track;
const { swapAdds, openQuote, putItem, dropItem, listItems, onList, has } = m_tray;
const { MAIN_CTA } = m_words;

function read(ctx, ul, signs) {
  return all(':scope > li', ul).map((li) => {
    if (signs) {
      const a = li.querySelector('a[data-add]:not([href])');
      const say = a && a.getAttribute('data-add');
      if (a) a.remove();
      const text = clean(li.textContent);
      return { li, extra: null, c: slug(text), text: say || text };
    }
    const extra = el('span', { class: 'tlf-act' });
    swapAdds(ctx, li);
    extra.append(...all('.tlf-add', li));
    const c = slug(li.textContent);
    return { li, extra: extra.childNodes.length ? extra : null, c };
  });
}

const ready = (ctx) => el('p', { class: 'tlf-ready' }, el('span', { text: "That's everything. You're ready to ask for a price." }), ' ',
  el('button', { type: 'button', class: 'tlf-go', 'data-event': 'click_quote_cta', 'data-cta': `${ctx.id}.quote`, text: MAIN_CTA, on: { click: () => openQuote('checklist', ctx) } }));
function sender(ctx, items, ticked) {
  const label = el('span', { class: 'tlf-add-t', text: ctx.word[0] });
  const b = el('button', { type: 'button', class: 'tlf-add', 'aria-pressed': 'false', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.add` }, el('span', { class: 'tlf-add-i', 'aria-hidden': 'true' }), label);
  let live = items.some((i) => has(`${ctx.q}:${i.c}`));
  const put = () => items.forEach((i, n) => {
    const id = `${ctx.q}:${i.c}`;
    if (ticked(n)) putItem(ctx, { c: i.c, text: i.text });
    else if (has(id)) dropItem(id);
  });
  b.addEventListener('click', () => {
    const on = listItems().filter((i) => i.q === ctx.q);
    if (on.length) { live = false; on.forEach((i) => dropItem(i.id)); say('Taken off your list'); return; }
    live = true; put(); say('Added to your list');
    if (ctx.word[1] === 'go') openQuote('element', ctx);
  });
  onList((l) => {
    const on = l.some((i) => i.q === ctx.q);
    b.setAttribute('aria-pressed', String(on));
    label.textContent = on ? 'On your list' : ctx.word[0];
  });
  return { b, follow: () => { if (live && !listItems().some((i) => i.q === ctx.q)) live = false; if (live) put(); } };
}

function list(ctx, ul, items, look, signs) {
  const n = el('b', { text: '0' }), bar = el('span', { class: 'tlf-bar', 'aria-hidden': 'true' });
  const count = el('p', { class: 'tlf-tally', role: 'status' }, n, signs ? ' ticked' : ` of ${items.length} ready`);
  const send = signs && sender(ctx, items, (i) => boxes[i].checked);
  const foot = stack([el('p', { class: 'tlf-hint', text: signs ? 'Tick any you have noticed.' : 'Tick what you have. A few gaps are fine.' }), signs ? el('p', { class: 'tlf-ready' }, send.b) : ready(ctx)]);
  foot.box.classList.add('tlf-check-foot');
  const boxes = items.map((i) => {
    const id = newId('tick');
    const box = el('input', { type: 'checkbox', id, 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${i.c}` });
    const label = el('label', { for: id }); label.append(...i.li.childNodes);
    i.li.append(box, label); if (i.extra) i.li.append(i.extra);
    box.addEventListener('change', () => {
      paint();
      if (send) send.follow();
      if (box.checked) answered(ctx, i.c);
    });
    return box;
  });
  const paint = () => {
    const done = boxes.filter((b) => b.checked).length;
    n.textContent = String(done);
    bar.style.setProperty('--tlf-fill', String(done / items.length));
    items.forEach((i, k) => i.li.classList.toggle('tlf-done', boxes[k].checked));
    foot.show(done >= (signs ? 1 : items.length) ? 1 : 0);
  };
  if (signs) { items.forEach((i, k) => { boxes[k].checked = has(`${ctx.q}:${i.c}`); }); paint(); }
  return el('div', { class: `tlf-check tlf-check-${look}` }, el('div', { class: 'tlf-check-top' }, count, signs ? null : bar), ul, foot.box);
}

function quick(ctx, ul, items, signs) {
  const got = items.map(() => null);
  const count = el('span', { class: 'tlf-count', role: 'status' });
  const bars = items.map(() => el('span'));
  const sum = el('p', { class: 'tlf-answer', tabindex: '-1' }), left = el('ul', { class: 'tlf-left' });
  const again = el('button', { type: 'button', class: 'tlf-quiet', text: 'Go through it again', on: { click: () => go(0) } });
  const send = signs && sender(ctx, items, (i) => got[i]);
  const last = el('div', { class: 'tlf-quick-end' }, sum, left, el('p', { class: 'tlf-act' },
    signs ? send.b : el('button', { type: 'button', class: 'tlf-go', 'data-event': 'click_quote_cta', 'data-cta': `${ctx.id}.quote`, text: MAIN_CTA, on: { click: () => openQuote('checklist', ctx) } }), again));
  const views = items.map((i, n) => {
    const p = el('div', { class: 'tlf-quick-q' }); p.append(...i.li.childNodes);
    const say = (yes) => { got[n] = yes; answered(ctx, `${i.c.slice(0, 40)}-${yes ? 'yes' : 'no'}`); go(n + 1); };
    return el('div', { class: 'tlf-quick' }, p, i.extra,
      el('div', { class: 'tlf-yn' },
        el('button', { type: 'button', class: 'tlf-opt', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${i.c}.yes`, text: signs ? 'Yes' : 'Got it', on: { click: () => say(true) } }),
        el('button', { type: 'button', class: 'tlf-opt', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${i.c}.no`, text: signs ? 'No' : 'Not yet', on: { click: () => say(false) } })));
  });
  const { box, show } = stack([...views, last], true);
  const paint = (n) => {
    show(n);
    bars.forEach((b, i) => b.classList.toggle('tlf-lit', i < n));
    count.textContent = n < items.length ? `${n + 1} of ${items.length}` : 'Done';
    if (n < items.length) return;
    const have = got.filter(Boolean).length;
    if (signs) { send.b.hidden = !have; send.follow(); }
    sum.textContent = signs ? (have ? `You've noticed ${have} of ${items.length}.` : "You haven't noticed any of these.") : have === items.length ? `You've got all ${have}. You're ready to ask for a price.` : `You've got ${have} of ${items.length}. Send what you have, the rest can follow.`;
    left.replaceChildren(...views.filter((_, i) => (signs ? got[i] : !got[i])).map((v) => el('li', { text: clean(v.querySelector('.tlf-quick-q').textContent) })));
  };
  const go = (n) => { paint(n); (n < items.length ? views[n].querySelector('.tlf-opt') : sum).focus({ preventScroll: true }); };
  paint(0);
  ul.remove();
  return el('div', { class: 'tlf-check' }, el('div', { class: 'tlf-bars', 'aria-hidden': 'true' }, ...bars), count, box);
}

function checklist(ctx) {
  const ul = ctx.root.querySelector('ul');
  if (!ul) return null;
  const signs = ctx.root.getAttribute('data-list') === 'signs';
  const items = read(ctx, ul, signs);
  if (items.length < 2) return null;
  return ctx.form === 'quick' ? quick(ctx, ul, items, signs) : list(ctx, ul, items, ctx.form, signs);
}

return { checklist };
})();
const m_seeds = (() => {
const { all, el, svg, slug, clean, newId, stack, nudge, OFF_LIMITS } = m_core;
const { answered } = m_track;
const { addButton, swapAdds, putItem, onList, listItems, openQuote, dropItem } = m_tray;
function gauge(ctx) {
  const { root } = ctx;
  const ul = root.querySelector('ul');
  const lis = ul ? all(':scope > li', ul) : [];
  const num = (k, d) => Number(root.getAttribute(`data-${k}`) ?? d);
  const min = num('min', 0), max = num('max', 10), step = num('step', 1), unit = root.getAttribute('data-unit') || '';
  if (lis.length < 2 || !(max > min)) return null;
  const say = (v) => `${v.toFixed(step < 1 ? 1 : 0)}${unit ? ` ${unit}` : ''}`;
  let from = min;
  const zones = lis.map((li) => {
    const name = li.querySelector('strong'), label = clean((name || li).textContent);
    const a = li.querySelector('a[data-add]');
    const z = { label, c: slug(label), from, to: Math.min(max, Number(li.getAttribute('data-to') || max)), tone: li.getAttribute('data-tone') || 'good', text: a ? a.getAttribute('data-add') : `${ctx.title} ${label}` };
    from = z.to;
    if (a) a.remove();
    if (name) name.remove();
    const body = el('div', { class: 'tlf-body' }); body.append(...li.childNodes);
    z.say = () => `${z.text} (${say(Number(r.value))})`;
    z.act = el('p', { class: 'tlf-act' });
    z.view = el('div', { class: `tlf-zone tlf-tone-${z.tone}` }, el('p', { class: 'tlf-answer', text: label }), body, z.act);
    return z;
  });
  const { box, show } = stack(zones.map((z) => z.view));
  const id = newId('gauge');
  const r = el('input', { type: 'range', id, class: 'tlf-range', min: String(min), max: String(max), step: String(step), value: String(num('value', min)), 'data-event': 'click_ui', 'data-cta': `${ctx.id}.set` });
  const out = el('output', { for: id, class: 'tlf-read' });
  let face, needle, moves;
  const share = (v) => (v - min) / (max - min);
  if (ctx.form === 'dial') {
    const pt = (s, rad) => { const t = Math.PI * (0.8 + 1.4 * s); return [100 + rad * Math.cos(t), 100 + rad * Math.sin(t)]; };
    const arc = (a, b, rad) => { const [x1, y1] = pt(a, rad), [x2, y2] = pt(b, rad); return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${rad} ${rad} 0 ${b - a > 0.714 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`; };
    face = svg('svg', { viewBox: '0 0 200 200', class: 'tlf-dial', 'aria-hidden': 'true', focusable: 'false' }, svg('circle', { cx: 100, cy: 100, r: 97, class: 'tlf-dial-face' }));
    zones.forEach((z) => face.append(svg('path', { d: arc(share(z.from), share(z.to), 80), class: `tlf-arc tlf-tone-${z.tone}` })));
    const big = [1, 2, 5, 10, 20, 50].find((s) => (max - min) / s <= 8) || (max - min) / 5;
    for (let v = min; v <= max + 1e-9; v += big / 5) {
      const main = Math.abs((v - min) / big - Math.round((v - min) / big)) < 1e-6, [x1, y1] = pt(share(v), 72), [x2, y2] = pt(share(v), main ? 62 : 67);
      face.append(svg('line', { x1, y1, x2, y2, class: main ? 'tlf-mark tlf-mark-main' : 'tlf-mark' }));
      if (main) { const [x, y] = pt(share(v), 51), t = svg('text', { x, y: y + 4.5, class: 'tlf-dial-n' }); t.textContent = String(Math.round(v * 10) / 10); face.append(t); }
    }
    needle = svg('g', { class: 'tlf-needle' }, svg('path', { d: 'M96.5 112 L98.9 34 L101.1 34 L103.5 112 Z' }), svg('circle', { cx: 100, cy: 100, r: 8 }));
    face.append(needle);
  } else if (ctx.form === 'moving') {
    face = root.querySelector('figure');
    const pairs = (n, k) => n.getAttribute(k).trim().split(/\s+/);
    const rate = num('rate', 1), rateUnit = root.getAttribute('data-rate-unit') || unit;
    const go = all('[data-move]', face).map((n) => [n, pairs(n, 'data-move').map(Number)]);
    const change = all('[data-set]', face).map((n) => [n, pairs(n, 'data-set')]);
    const amount = all('[data-amount]', face);
    moves = (v) => {
      const s = share(v);
      go.forEach(([n, [x, y = 0]]) => { n.style.transform = `translate(${x * s}px, ${y * s}px)`; });
      change.forEach(([n, [k, a, b]]) => n.setAttribute(k, String(+a + (b - a) * s)));
      amount.forEach((n) => { n.textContent = `${(v * rate).toFixed(1).replace(/\.0$/, '')} ${rateUnit}`; });
    };
  } else {
    face = el('div', { class: 'tlf-scale', 'aria-hidden': 'true' }, ...zones.map((z) => { const s = el('span', { class: `tlf-tone-${z.tone}`, text: z.label }); s.style.setProperty('flex-grow', String(share(z.to) - share(z.from))); return s; }));
  }
  zones.forEach((z) => z.act.append(addButton(ctx, { c: z.c, text: z.say, only: true })));
  let at = -1, live = false;
  const paint = () => {
    const v = Number(r.value), n = Math.max(0, zones.findIndex((z, i) => v < z.to || i === zones.length - 1));
    out.textContent = say(v);
    r.setAttribute('aria-valuetext', `${say(v)}, ${zones[n].label}`);
    r.style.setProperty('--tlf-at', String(share(v)));
    if (needle) needle.style.transform = `rotate(${-126 + 252 * share(v)}deg)`;
    if (moves) moves(v);
    if (n !== at) { at = n; show(n); }
    if (live && listItems().some((i) => i.q === ctx.q)) putItem(ctx, { c: zones[n].c, text: zones[n].say(), only: true, quiet: true });
  };
  r.addEventListener('input', paint);
  r.addEventListener('change', () => answered(ctx, zones[at].c));
  paint();
  live = true;
  ul.remove();
  if (moves) nudge(root, r, paint);
  return el('div', { class: `tlf-gauge tlf-gauge-${ctx.form}` },
    el('div', { class: 'tlf-gauge-face' }, face, out, el('label', { for: id, class: 'tlf-hint', text: root.getAttribute('data-ask') || 'Set it to match yours' }), r), box);
}
function beforeafter(ctx) {
  const [a, b] = all('figure', ctx.root);
  if (!a || !b) return null;
  const cap = (f, d) => clean((f.querySelector('figcaption') || {}).textContent || d);
  const names = [cap(a, 'Before'), cap(b, 'After')];
  all('figcaption', ctx.root).forEach((c) => c.remove());
  a.classList.add('tlf-ba-a'); b.classList.add('tlf-ba-b');
  const pic = el('div', { class: 'tlf-ba-pic' }, a, b);
  const rest = el('div', { class: 'tlf-body' }); 
  let control;
  if (ctx.form === 'wipe') {
    const id = newId('wipe');
    const r = el('input', { type: 'range', id, class: 'tlf-range', min: '0', max: '100', value: '50', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.wipe` });
    const paint = () => { pic.style.setProperty('--tlf-cut', `${r.value}%`); r.style.setProperty('--tlf-at', String(r.value / 100)); r.setAttribute('aria-valuetext', `${r.value}% ${names[0]}`); };
    r.addEventListener('input', paint); paint();
    pic.append(el('label', { class: 'tlf-sr', for: id, text: 'Slide between the two pictures' }), r,
      el('span', { class: 'tlf-ba-bar', 'aria-hidden': 'true' }, el('span', { class: 'tlf-ba-knob' })),
      ...names.map((n, i) => el('span', { class: `tlf-ba-n tlf-ba-n${i}`, text: n })));
    control = null;
  } else {
    const btns = names.map((n, i) => el('button', { type: 'button', class: 'tlf-tab', 'aria-pressed': String(i === 0), 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${i ? 'after' : 'before'}`, text: n, on: { click: () => {
      btns.forEach((x, m) => x.setAttribute('aria-pressed', String(m === i)));
      pic.style.setProperty('--tlf-cut', i ? '0%' : '100%');
    } } }));
    pic.style.setProperty('--tlf-cut', '100%');
    control = el('div', { class: 'tlf-tabs tlf-ba-t' }, ...btns);
  }
  rest.append(...ctx.root.childNodes);
  swapAdds(ctx, rest);
  return el('div', { class: `tlf-ba tlf-ba-${ctx.form}` }, el('div', { class: 'tlf-ba-w' }, ...[pic, control].filter(Boolean)), rest);
}
function builder(ctx) {
  const groups = all('[data-group]', ctx.root).map((g) => ({ name: g.getAttribute('data-group'), ask: clean((g.querySelector('p') || {}).textContent || g.getAttribute('data-group')), many: g.getAttribute('data-pick') === 'many', opts: all('li', g).map((l) => clean(l.textContent)), root: g }))
    .filter((g) => g.opts.length > 1 && !OFF_LIMITS.test(`${g.name} ${g.ask}`));
  if (!groups.length) return null;
  const rows = el('dl', { class: 'tlf-sheet-rows' });
  const send = el('button', { type: 'button', class: 'tlf-add', 'aria-disabled': 'true', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.add` }, el('span', { class: 'tlf-add-i', 'aria-hidden': 'true' }), el('span', { class: 'tlf-add-t', text: ctx.word[0] }));
  const hint = el('p', { class: 'tlf-hint', role: 'status', text: 'Pick something first' });
  const sheet = el('div', { class: 'tlf-sheet' }, el('p', { class: 'tlf-sheet-h', text: 'Your job so far' }), rows, el('p', { class: 'tlf-act' }, send), hint);
  let inList = false;
  const picks = (g) => g.boxes.filter((b) => b.checked).map((b) => b.value);
  const q = (g) => g.root.getAttribute('data-q') || slug(`${ctx.q.slice(0, 24)} ${g.name}`);
  ctx.asks = groups.map(q);
  const put = () => groups.forEach((g) => {
    const p = picks(g);
    if (p.length) putItem(ctx, { q: q(g), c: p.map((x) => slug(x, 20)).join('+').slice(0, 60), text: `${g.name}: ${p.join(', ')}`, only: true });
    else listItems().filter((i) => i.q === q(g)).forEach((i) => dropItem(i.id));
  });
  const paint = () => {
    const some = groups.some((g) => picks(g).length);
    groups.forEach((g) => { const p = picks(g); g.dd.textContent = p.length ? p.join(', ') : 'Not picked yet'; g.dd.classList.toggle('tlf-empty', !p.length); });
    send.setAttribute('aria-disabled', String(!some));
    hint.textContent = some ? (inList ? 'On your list. Change anything above and it updates.' : 'Skip anything you are not sure about') : 'Pick something first';
    if (inList) put();
  };
  groups.forEach((g) => {
    const name = newId('grp');
    g.dd = el('dd'); g.line = el('div', {}, el('dt', { text: g.name }), g.dd); rows.append(g.line);
    g.boxes = g.opts.map((o) => el('input', { type: g.many ? 'checkbox' : 'radio', name, value: o, id: newId('opt'), 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${slug(g.name)}.${slug(o)}`, on: { change: (e) => { if (e.target.checked) answered(ctx, slug(o), q(g)); paint(); } } }));
    g.view = el('fieldset', { class: 'tlf-group' }, el('legend', { text: g.ask }), g.many ? el('p', { class: 'tlf-hint', text: 'Pick as many as fit' }) : null,
      el('div', { class: 'tlf-opts' }, ...g.boxes.map((b) => el('span', { class: 'tlf-chip' }, b, el('label', { for: b.id, text: b.value })))));
  });
  send.addEventListener('click', () => {
    if (send.getAttribute('aria-disabled') === 'true') return;
    inList = true; put(); paint();
    if (ctx.word[1] === 'go') openQuote('element', ctx);
  });
  onList((l) => {
    const on = groups.some((g) => l.some((i) => i.q === q(g)));
    if (inList && !on) { inList = false; paint(); }
    send.setAttribute('aria-pressed', String(on));
    send.lastChild.textContent = on ? 'On your list' : ctx.word[0];
  });
  paint();
  groups.forEach((g) => g.root.remove());
  if (ctx.form === 'areas') return areas(ctx, groups, sheet, paint);
  if (ctx.form === 'sheet') return el('div', { class: 'tlf-build' }, el('div', { class: 'tlf-groups' }, ...groups.map((g) => g.view)), sheet);

  const { box, show } = stack(groups.map((g) => g.view));
  const bars = [...groups, 0].map(() => el('span'));
  const count = el('span', { class: 'tlf-count', role: 'status' });
  const nav = (dir, d, text) => el('button', { type: 'button', class: `tlf-nav tlf-nav-${dir}`, 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${dir}`, text, on: { click: () => go(at + d) } });
  let at = 0;
  const back = nav('back', -1, 'Back'), next = nav('next', 1, 'Next');
  const go = (n) => {
    at = Math.max(0, Math.min(groups.length, n)); const end = at === groups.length;
    box.hidden = end; sheet.hidden = !end; if (!end) show(at);
    bars.forEach((b, i) => b.classList.toggle('tlf-lit', i <= at));
    count.textContent = at < groups.length ? `Question ${at + 1} of ${groups.length}` : 'Your job';
    const f = document.activeElement;
    back.disabled = at === 0; next.disabled = at === groups.length;
    if (f === next && next.disabled) back.focus(); if (f === back && back.disabled) next.focus();
  };
  go(0);
  return el('div', { class: 'tlf-build tlf-build-stages' }, el('div', { class: 'tlf-bars', 'aria-hidden': 'true' }, ...bars), box, sheet, el('div', { class: 'tlf-navs' }, count, back, next));
}

function areas(ctx, groups, sheet, paint) {
  const figure = ctx.root.querySelector('figure');
  const none = el('p', { class: 'tlf-hint', text: 'Tap each place you want done, on the drawing or here.' });
  const spots = all('[data-area]', figure);
  const on = (g) => g.boxes.some((b) => b.checked);
  const show = () => {
    groups.forEach((g) => {
      const o = on(g);
      g.view.hidden = !o; g.line.hidden = !o;
      g.btn.setAttribute('aria-pressed', String(o));
      g.at.forEach((s) => s.classList.toggle('tlf-spot-on', o));
    });
    none.hidden = groups.some(on);
  };
  const flip = (g) => {
    if (on(g)) g.boxes.forEach((b) => { b.checked = false; });
    else { const usual = g.root.getAttribute('data-usual'), b = g.boxes.find((x) => x.value === usual) || g.boxes[0]; b.checked = true; answered(ctx, slug(b.value), g.root.getAttribute('data-q') || slug(`${ctx.q.slice(0, 24)} ${g.name}`)); }
    paint(); show();
  };
  groups.forEach((g) => {
    g.at = spots.filter((s) => clean(s.getAttribute('data-area')) === g.name);
    g.btn = el('button', { type: 'button', class: 'tlf-tab', 'aria-pressed': 'false', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${slug(g.name)}`, text: g.name, on: { click: () => flip(g) } });
    g.at.forEach((s) => { s.classList.add('tlf-spot'); s.addEventListener('click', () => flip(g)); });
    g.boxes.forEach((b) => b.addEventListener('change', show));
  });
  show();
  figure.classList.add('tlf-spots-f');
  return el('div', { class: 'tlf-areas' }, el('div', {}, figure, el('div', { class: 'tlf-tabs', role: 'group', 'aria-labelledby': ctx.titleId }, ...groups.map((g) => g.btn))),
    el('div', {}, none, el('div', { class: 'tlf-groups' }, ...groups.map((g) => g.view)), sheet));
}

return { gauge, beforeafter, builder };
})();
const m_figures = (() => {
const { all, el, clean, newId, stack, nudge } = m_core;
const { answered } = m_track;
const { addButton, swapAdds } = m_tray;
const { whole } = m_compare;

const cells = (tr) => [...tr.children];
const num = (s) => { const m = /\d+(\.\d+)?/.exec(s); return m ? Number(m[0]) : NaN; };
function months(ctx) {
  const table = ctx.root.querySelector('table'), source = ctx.root.querySelector('.info-source');
  if (!table || !source) return null;
  const [top, ...rows] = all('tr', table).map(cells);
  if (!top || rows.length !== 12 || rows.some((r) => r.length !== top.length)) return null;
  const text = rows.map((r) => r.map((c) => clean(c.textContent)));
  const sets = top.slice(1).map((h, i) => ({ i: i + 1, name: clean(h.textContent).replace(/\s*\(.*\)$/, ''), unit: (/\((.+)\)/.exec(h.textContent) || [])[1] || '' }))
    .filter((s) => text.every((r) => /^((under|about|over) )?\d/i.test(r[s.i])));
  if (!sets.length || sets.length > 2) return null;
  const fixed = Number(ctx.root.getAttribute('data-top')) || 0;
  sets.forEach((s) => { s.top = fixed || Math.max(...text.map((r) => num(r[s.i]))) || 1; });

  const name = newId('month'), now = new Date().getMonth();
  const { box, show } = stack(rows.map((r, n) => {
    const facts = el('dl', { class: 'tlf-year-f' }, ...sets.map((s) => el('div', {}, el('dt', { text: s.name }), el('dd', { text: `${text[n][s.i]} ${s.unit}`.trim() }))));
    const words = r.map((c, i) => [c, i]).filter(([, i]) => i && !sets.some((s) => s.i === i)).map(([c]) => { const d = el('div', { class: 'tlf-body' }); d.append(...[...c.childNodes].map((x) => x.cloneNode(true))); return d; });
    const view = el('div', {}, el('p', { class: 'tlf-answer', text: text[n][0] }), facts, ...words);
    swapAdds(ctx, view);
    return view;
  }));
  box.setAttribute('aria-live', 'polite');
  const picks = rows.map((_, n) => {
    const input = el('input', { type: 'radio', name, value: String(n), id: newId('m'), checked: n === now, 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${n + 1}`, on: { change: () => show(n) } });
    const bars = el('span', { class: 'tlf-year-b', 'aria-hidden': 'true' }, ...sets.map((s, i) => { const b = el('i', { class: `tlf-year-${i}` }); b.style.setProperty('--tlf-h', String(Math.min(1, num(text[n][s.i]) / s.top))); return b; }));
    return el('span', { class: 'tlf-year-m' }, input, el('label', { for: input.id }, bars, el('span', { 'aria-hidden': 'true', text: text[n][0].slice(0, 3) }), el('span', { class: 'tlf-sr', text: text[n][0] })));
  });
  show(now);
  const key = el('p', { class: 'tlf-year-k', 'aria-hidden': 'true' }, ...sets.map((s, i) => el('span', { class: `tlf-year-${i}`, text: s.unit ? `${s.name}, ${s.unit}` : s.name })));
  const rest = [...ctx.root.childNodes].filter((n) => n !== table && n !== source);
  return el('div', { class: 'tlf-year' }, ...rest, key,
    el('div', { class: 'tlf-year-g' }, el('fieldset', {}, el('legend', { class: 'tlf-sr', text: 'Pick a month' }), ...picks), box), source, whole(table, 'See all twelve months'));
}
function bill(ctx) {
  const { root } = ctx, table = root.querySelector('table'), source = root.querySelector('.info-source');
  const first = root.querySelector('tr[data-first]'), each = root.querySelector('tr[data-each]');
  if (!table || !source || !first || !each) return null;
  const price = (tr) => /^([£$€])\s?(\d[\d,]*(?:\.\d{2})?)$/.exec(clean(tr.lastElementChild.textContent));
  const a = price(first), b = price(each), from = Number(first.getAttribute('data-first')), step = Number(each.getAttribute('data-each')), max = Number(root.getAttribute('data-max'));
  if (!a || !b || !(from > 0) || !(step > 0) || !(max > from)) return null;
  const worth = (m) => Math.round(Number(m[2].replace(/,/g, '')) * 100);
  const money = (p) => a[1] + (p % 100 ? (p / 100).toFixed(2) : String(p / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const unit = root.getAttribute('data-unit') || 'hours', one = unit.replace(/s$/, '');
  const size = (v) => `${Math.floor(v) || ''}${{ 0.25: '¼', 0.5: '½', 0.75: '¾' }[v % 1] || (v % 1 ? (v % 1).toFixed(2).slice(1) : '')} ${v <= 1 ? one : unit}`;
  const id = newId('bill');
  const r = el('input', { type: 'range', id, class: 'tlf-range', min: '0', max: String(Math.floor((max - from) / step + 1e-9)), step: '1', value: '0', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.slide` });
  const how = el('p', { class: 'tlf-hint' }), total = el('output', { for: id, class: 'tlf-read' });
  const lines = all('tr', table).filter((tr) => tr.querySelector('td')).map((tr) => ({ tr, dd: el('dd', { text: clean(tr.lastElementChild.textContent) }), name: clean(tr.firstElementChild.textContent) }));
  const sum = () => worth(a) + Number(r.value) * worth(b);
  const time = () => size(from + Number(r.value) * step);
  const paint = () => {
    const n = Number(r.value);
    how.textContent = time(); total.textContent = money(sum());
    lines.find((l) => l.tr === each).dd.textContent = n ? `${n} × ${money(worth(b))} = ${money(n * worth(b))}` : 'none';
    r.style.setProperty('--tlf-at', String(n / Number(r.max)));
    r.setAttribute('aria-valuetext', `${time()}, ${money(sum())}`);
  };
  r.addEventListener('input', paint);
  r.addEventListener('change', () => answered(ctx, `step-${r.value}`));
  paint(); nudge(root, r, paint);
  const ask = root.getAttribute('data-ask') || 'Slide to see the price';
  const act = el('p', { class: 'tlf-act' }, addButton(ctx, { c: 'price', text: () => `${ask}: ${time()} (${money(sum())} on the price list)`, only: true }));
  const rest = [...root.childNodes].filter((n) => n !== table && n !== source);
  return el('div', { class: 'tlf-billed' }, ...rest, el('div', { class: 'tlf-bill-g' },
    el('div', {}, el('label', { for: id, class: 'tlf-bill-q', text: ask }), r, el('p', { class: 'tlf-bill-e', 'aria-hidden': 'true' }, el('span', { text: size(from) }), el('span', { text: size(from + Number(r.max) * step) })), source),
    el('div', { class: 'tlf-sheet' }, how, total, el('dl', { class: 'tlf-sheet-rows' }, ...lines.map((l) => el('div', {}, el('dt', { text: l.name }), l.dd))), act)), whole(table, 'See the price list'));
}

return { months, bill };
})();
const m_size = (() => {
const { all, el, svg, clean, newId, nudge } = m_core;
const { answered } = m_track;
const { addButton, listItems, putItem } = m_tray;
function size(ctx) {
  const { root } = ctx;
  const three = (k) => (root.getAttribute(`data-${k}`) || '').trim().split(/\s+/).map(Number);
  const [w, h] = [three('wide'), three('tall')];
  if ([w, h].some((x) => x.length !== 3 || x.some((n) => !(n > 0)) || x[1] <= x[0])) return null;
  const unit = root.getAttribute('data-unit') === 'ft' ? 'ft' : 'm', square = unit === 'ft' ? 'sq ft' : 'm²';
  const wall = root.getAttribute('data-view') === 'wall', tallest = unit === 'ft' ? 5.6 : 1.7, step = unit === 'ft' ? 1 : 0.1;
  const source = root.querySelector('.info-source'), list = root.querySelector('ul');
  const counts = source ? all('li[data-per]', root).map((li) => ({ per: Number(li.getAttribute('data-per')), name: clean(li.textContent), dd: el('dd') })).filter((c) => c.per > 0) : [];
  const tidy = (v) => String(Math.round(v * 10) / 10);
  const people = (n) => (n >= 1000 ? Math.round(n / 10) * 10 : Math.round(n)).toLocaleString('en-GB');

  const FLOOR = 206, face = svg('svg', { viewBox: '0 0 480 234', class: 'tlf-size-pic', 'aria-hidden': 'true', focusable: 'false' });
  const [cw, ch] = three('cell'), pid = newId('cell');
  const line = svg('path', { class: 'tlf-size-cell' }), cell = svg('pattern', { id: pid, patternUnits: 'userSpaceOnUse', x: 24, y: FLOOR }, line);
  const tiled = cw > 0 && ch > 0;
  if (tiled) face.append(svg('defs', {}, cell));
  const shape = svg('rect', { x: 24, class: 'tlf-size-s' }), skin = svg('rect', { x: 24, fill: tiled ? `url(#${pid})` : 'none' });
  const across = svg('text', { class: 'tlf-size-n', y: FLOOR + 22 }), up = svg('text', { class: 'tlf-size-n' });
  face.append(shape, skin, across, up);
  const body = wall ? svg('path', { class: 'tlf-size-who', d: 'M0-100a7 7 0 1 1 .1 0zM-10-82q10-7 20 0l3 36h-5L6-66 7 0H1l-1-42L-1 0h-6l1-66-2 20h-5z' }) : null;
  if (body) face.append(svg('path', { d: `M8 ${FLOOR}H472`, class: 'tlf-size-floor' }), body);

  const slider = (name, [min, max, start]) => {
    const id = newId('size'), out = el('output', { for: id });
    const r = el('input', { type: 'range', id, class: 'tlf-range', min: String(min), max: String(max), step: String(step), value: String(start), 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${name.toLowerCase()}` });
    return { name, r, out, row: el('div', { class: 'tlf-size-r' }, el('label', { for: id, text: name }), out, r) };
  };
  const wide = slider(root.getAttribute('data-wide-name') || (wall ? 'Length' : 'Width'), w), tall = slider(root.getAttribute('data-tall-name') || (wall ? 'Height' : 'Length'), h);
  const total = el('output', { for: `${wide.r.id} ${tall.r.id}`, class: 'tlf-read' });
  const area = () => Number(wide.r.value) * Number(tall.r.value);
  const paint = () => {
    const a = Number(wide.r.value), b = Number(tall.r.value);
    [wide, tall].forEach((s) => { s.out.textContent = `${tidy(Number(s.r.value))} ${unit}`; s.r.setAttribute('aria-valuetext', s.out.textContent); s.r.style.setProperty('--tlf-at', String((s.r.value - s.r.min) / (s.r.max - s.r.min))); });
    const k = Math.min((wall ? 370 : 430) / Math.max(a, w[1] / 4), 172 / Math.max(b, h[1] / 4, wall ? tallest : 0));
    for (const n of [shape, skin]) { n.setAttribute('width', a * k); n.setAttribute('height', b * k); n.setAttribute('y', FLOOR - b * k); }
    if (tiled) { // every other row starts half way along, as bricks and most tiles do
      const x = cw * k, y = ch * k;
      cell.setAttribute('width', x); cell.setAttribute('height', y * 2);
      line.setAttribute('d', `M0 0H${x}M0 ${y}H${x}M0 0V${y}M${x / 2} ${y}V${y * 2}`);
    }
    across.setAttribute('x', 24 + a * k / 2); across.textContent = wide.out.textContent;
    up.setAttribute('x', 24 + a * k / 2); up.setAttribute('y', FLOOR - b * k - 8); up.textContent = tall.out.textContent;
    if (body) body.setAttribute('transform', `translate(${24 + a * k + 30} ${FLOOR}) scale(${tallest * k / 114})`);
    total.textContent = `${tidy(area())} ${square}`;
    counts.forEach((c) => { c.dd.textContent = `about ${people(area() * c.per)}`; });
  };
  const words = () => `${root.getAttribute('data-say') || 'Size'}: ${wide.name.toLowerCase()} ${wide.out.textContent}, ${tall.name.toLowerCase()} ${tall.out.textContent} (${total.textContent})`;
  const moved = () => { paint(); if (listItems().some((i) => i.q === ctx.q)) putItem(ctx, { c: 'size', text: words(), only: true, quiet: true }); };
  for (const s of [wide, tall]) { s.r.addEventListener('input', moved); s.r.addEventListener('change', () => answered(ctx, `about-${Math.round(area())}`)); }
  const act = el('p', { class: 'tlf-act' }, addButton(ctx, { c: 'size', text: words, only: true }));
  paint(); nudge(root, wide.r, paint);
  const rest = [...root.childNodes].filter((n) => n !== list && n !== source);
  return el('div', { class: 'tlf-sized' }, el('div', { class: 'tlf-size-d' }, face, wide.row, tall.row),
    el('div', {}, ...rest, el('p', { class: 'tlf-hint', text: 'That comes to' }), total, counts.length ? el('dl', { class: 'tlf-sheet-rows' }, ...counts.map((c) => el('div', {}, el('dt', { text: c.name }), c.dd))) : null, act, source));
}

return { size };
})();
const m_own = (() => {
const { el, slug, say, OFF_LIMITS } = m_core;
const { putItem, dropItem, listItems, onList, openQuote } = m_tray;

const ID = 'set'; // one answer to each question, so a new answer takes the place of the old one
const words = 'On your list';

function ownParts() {
  const ctx = (q) => ({ id: `own-${q}`, kind: 'own', form: 'own', q, word: ['', 'add'] });
  const put = (question, text) => {
    const q = slug(question);
    if (!q || !text) return false;
    if (OFF_LIMITS.test(question) || OFF_LIMITS.test(text)) { console.warn(`"${question}" asks when or how much money, so it was left out`); return false; }
    putItem(ctx(q), { c: ID, text: `${question}: ${text}`, only: true });
    return true;
  };
  const drop = (question) => listItems().filter((i) => i.q === slug(question)).forEach((i) => dropItem(i.id));
  const api = {
    put, drop,
    list: listItems,
    on: onList,
    open: () => openQuote('element'),
    button(node, answers) {
      const label = el('span'); label.append(...node.childNodes); node.append(label);
      const first = label.textContent;
      let on = false, known = [];
      const send = () => {
        const now = answers();
        known.filter((q) => !now.some(([x]) => x === q)).forEach(drop);
        known = now.filter(([q, t]) => put(q, t)).map(([q]) => q);
        if (!known.length) on = false;
      };
      const paint = () => { node.setAttribute('aria-pressed', String(on)); label.textContent = on ? words : first; };
      node.addEventListener('click', () => {
        on = !on;
        if (on) send(); else { const was = known; known = []; was.forEach(drop); }
        paint(); say(on ? words : 'Taken off');
      });
      onList((list) => { if (on && known.length && !known.some((q) => list.some((i) => i.q === slug(q)))) { on = false; known = []; paint(); } });
      paint();
      return { update() { if (on) { send(); paint(); } } };
    },
  };
  window.tlfQuote = api;
  document.dispatchEvent(new Event('tlf-ready'));
}

return { ownParts };
})();
const m_gallery = (() => {
const { all, el, slug } = m_core;
const { addButton } = m_tray;

function gallery() {
  const roots = all('.tlf-gallery');
  if (!roots.length || typeof HTMLDialogElement === 'undefined') return;
  let links = [], at = 0;
  const img = el('img', { alt: '' }), cap = el('p', { class: 'tlf-big-cap', 'aria-live': 'polite' });
  const button = (text, label, go) => { const b = el('button', { type: 'button', class: 'tlf-big-b', 'aria-label': label, text }); b.addEventListener('click', go); return b; };
  const like = el('p', { class: 'tlf-big-like', hidden: true }), likes = new Map();
  const show = (i) => {
    at = (i + links.length) % links.length;
    const small = links[at].querySelector('img');
    img.src = links[at].getAttribute('href'); img.alt = small.alt;
    cap.textContent = `${links[at].parentElement.querySelector('figcaption')?.textContent || small.alt} (${at + 1} of ${links.length})`;
    const words = links[at].closest('.tlf-gallery').getAttribute('data-like'), held = like.contains(document.activeElement);
    like.hidden = !words;
    if (!words) return;
    if (!likes.has(small.alt)) likes.set(small.alt, addButton({ q: 'photo-liked', id: 'gallery', kind: 'gallery', form: 'large', word: [words, 'add'] }, { c: slug(small.alt), text: `I like the one in this photo: ${small.alt}`, only: true }));
    like.replaceChildren(likes.get(small.alt));
    if (held) like.firstChild.focus();
  };
  const box = el('dialog', { class: 'tlf-big', 'aria-label': 'Photos' }, img, cap, like, el('div', { class: 'tlf-big-nav' }, button('‹', 'Previous photo', () => show(at - 1)), button('Close', 'Close photos', () => box.close()), button('›', 'Next photo', () => show(at + 1))));
  box.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  document.body.append(box);
  for (const root of roots) root.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a || !a.querySelector('img') || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    links = [...root.querySelectorAll('figure > a')];
    show(links.indexOf(a)); box.showModal();
  });
}

return { gallery };
})();
const m_kv = (() => {
const { all, el, slug, clean, newId, settings, chooseForm, asksWhenOrMoney, planShells, openShelf, SHELLS, SMALL } = m_core;
const { wordFor, forgetWords } = m_words;
const { trackStart, watchShown } = m_track;
const { startTray, addButton, watchQuoteLinks, putItem, dropItem, onList } = m_tray;
const { startCarry } = m_carry;
const { picker } = m_picker;
const { steps } = m_steps;
const { compare } = m_compare;
const { checklist } = m_checklist;
const { gauge, beforeafter, builder } = m_seeds;
const { months, bill } = m_figures;
const { size } = m_size;
const { ownParts } = m_own;
const { gallery } = m_gallery;

const MAKE = { picker, steps, compare, checklist, gauge, beforeafter, builder, months, bill, size };

function start() {
  if (document.body.hasAttribute('data-tlf-on')) return;
  document.body.setAttribute('data-tlf-on', '');
  const set = settings();
  const page = location.pathname;
  forgetWords();
  openShelf(set.keep);
  trackStart(set);
  startTray(set);

  const count = {}, todo = [];
  for (const root of all(Object.keys(MAKE).map((k) => `.ix-${k}`).join(','))) {
    const kind = Object.keys(MAKE).find((k) => root.classList.contains(`ix-${k}`));
    const nth = count[kind] = (count[kind] ?? -1) + 1;
    if (asksWhenOrMoney(root)) continue;
    todo.push({ root, kind, nth, form: chooseForm(root, kind, nth, set), photo: root.getAttribute('data-photo') });
  }
  const plan = planShells(todo, set.site + page);
  todo.forEach(({ root, kind, nth, form, photo }, i) => {
    const title = clean(root.getAttribute('data-title') || '');
    const titleId = newId('title');
    const ctx = { root, kind, nth, title, titleId, id: root.getAttribute('data-id') || `${kind}-${nth + 1}`, form, q: root.getAttribute('data-q') || slug(title) || `${kind}-${nth + 1}` };
    if (kind !== 'steps') ctx.word = wordFor(kind, set.site, page, nth, root.getAttribute('data-words'));
    else ctx.word = ['Ask about this', 'add'];
    const keep = root.innerHTML;
    let made = null;
    try { made = MAKE[kind](ctx); } catch (e) { root.innerHTML = keep; console.warn(`${kind} left as plain reading`, e); }
    if (!made) { if (root.innerHTML !== keep) root.innerHTML = keep; return; }
    const own = set.shells[kind];
    const asked = root.getAttribute('data-shell');
    let shell = SHELLS[kind].includes(asked) ? asked : own && own.length ? own[nth % own.length] : plan[i];
    if ((shell === 'photo' && !photo) || (shell === 'aside' && !SMALL.includes(form))) shell = 'open';
    root.classList.add('tlf-on', `tlf-${kind}`, `tlf-is-${form}`, `tlf-in-${shell}`, `tlf-n${i % 4}`);
    root.setAttribute('role', 'group');
    root.setAttribute('aria-labelledby', titleId);
    const inner = el('div', { class: 'tlf-in' }, el('p', { class: 'tlf-title', id: titleId, text: title || 'Pick one' }), made);
    root.replaceChildren(...(shell === 'photo' ? [el('figure', { class: 'tlf-photo' }, el('img', { src: photo, alt: root.getAttribute('data-photo-alt') || '', loading: 'lazy', decoding: 'async' }))] : []), inner);
    if (kind !== 'steps' && root.querySelector('.tlf-add, .tlf-tab, .tlf-range, .tlf-check')) watchShown(root, ctx);
  });

  all('.tlf-in-aside').forEach(settle);
  let n = 0;
  for (const a of all('a[data-add]')) {
    if (a.hasAttribute('href')) continue;
    const text = a.getAttribute('data-add'), c = a.getAttribute('data-choice') || slug(text);
    const ctx = { root: a, kind: 'link', form: 'button', id: `link-${n + 1}`, q: a.getAttribute('data-q') || 'add-this', word: wordFor('link', set.site, page, n, a.getAttribute('data-words')) };
    n += 1;
    const b = addButton(ctx, { c, text });
    a.replaceWith(b);
    watchShown(b, ctx);
  }
  ownParts();
  watchQuoteLinks();
  startCarry(set);
  gallery();
  partEvents();
}
function partEvents() {
  document.addEventListener('ix-add', ({ detail: d }) => {
    if (!d || !d.q || !d.c || !d.text) return;
    const id = slug(d.part || 'own');
    putItem({ id, kind: id, form: 'own', q: String(d.q), word: [d.words || 'Put this in my quote', 'add'] }, { c: slug(d.c), text: String(d.text), only: !!d.only });
  });
  document.addEventListener('ix-drop', ({ detail: d }) => d && dropItem(`${d.q}:${slug(d.c)}`));
  onList((list) => document.dispatchEvent(new CustomEvent('ix-list', { detail: { ids: list.map((i) => i.id) } })));
}
function settle(root) {
  let last = null;
  for (let n = root.nextElementSibling; n && /^(P|UL|OL|H[23])$/.test(n.tagName); n = n.nextElementSibling) last = n;
  if (getComputedStyle(root).float === 'none') return;
  if (!last || last.getBoundingClientRect().bottom < root.getBoundingClientRect().bottom - 60) root.classList.replace('tlf-in-aside', 'tlf-in-open');
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();

return { start };
})();
})();
