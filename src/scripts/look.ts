/**
 * THE INTERACTIVE LAYER on the site's own design (28 Dec 2026): a colour on a real room, short questions, the house
 * plan, the finish light, tappable towns, services and photographs. Everything here adds to plain HTML that already
 * reads without it. The quote list itself is public/look/tlf.js: these parts talk to it with two events (ix-add,
 * ix-drop) and hear one back (ix-list). Answers live in page memory only.
 */
type Paint = { id: string; name: string; from: string; wall: string; deep: string; tint: string };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
document.documentElement.classList.add('lk');

/* ---- the job list ---- */
const slug = (s: string) => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48).replace(/-+$/, '');
const onList = new Set<string>();
const hear: (() => void)[] = [];
document.addEventListener('ix-list', (e) => { onList.clear(); (e as CustomEvent).detail.ids.forEach((i: string) => onList.add(i)); hear.forEach((f) => f()); });
/** One button that puts the current choice on the list and takes it back. `now` gives the choice as it stands. */
function putButton(b: HTMLButtonElement, part: string, q: string, now: () => { c: string; text: string } | null, only = true) {
  const word = b.textContent!.trim();
  b.dataset.event = 'click_ui'; b.dataset.cta = `${part}.add`;
  const draw = () => { const n = now(); const on = !!n && onList.has(`${q}:${slug(n.c)}`); b.classList.toggle('is-in', on); b.textContent = on ? 'In Your Quote' : word; b.setAttribute('aria-pressed', String(on)); };
  b.addEventListener('click', () => {
    const n = now(); if (!n) return;
    const on = onList.has(`${q}:${slug(n.c)}`);
    document.dispatchEvent(new CustomEvent(on ? 'ix-drop' : 'ix-add', { detail: { part, q, c: n.c, text: n.text, only, words: word } }));
  });
  hear.push(draw);
  return draw;
}

/* ---- a colour on a real room: a roller goes over the walls ---- */
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const near = (el: Element, f: () => void) => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); f(); } }, { rootMargin: '500px 0px' }); io.observe(el); };
for (const r of $$('[data-paint-room]')) near(r, () => startRoom(r));
async function startRoom(root: HTMLElement) {
  const cv = $<HTMLCanvasElement>('[data-cv]', root)!, img = $<HTMLImageElement>('[data-room-box] img', root)!, box = $('[data-room-box]', root)!, cap = $('[data-cap]', root)!;
  const chips = $$<HTMLButtonElement>('[data-paint]', root), paints: Paint[] = chips.map((c) => JSON.parse(c.dataset.paint!));
  let at = 0, want = 0, busy = false, touched = false;
  const draw = putButton($<HTMLButtonElement>('[data-put]', root)!, 'paint-card', 'wall-colour', () => ({ c: paints[want].id, text: `Colour in mind: something like your ${paints[want].name.toLowerCase()}` }));
  const S = 1000, make = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  let base: HTMLImageElement, src: Uint8ClampedArray, alpha: Uint8ClampedArray;
  try {
    let mask: HTMLImageElement; [base, mask] = await Promise.all([load(img.src), load(img.dataset.mask!)]);
    const read = (i: CanvasImageSource) => { const x = make().getContext('2d', { willReadFrequently: true })!; x.drawImage(i, 0, 0, S, S); return x.getImageData(0, 0, S, S).data; };
    src = read(base); alpha = read(mask);
  } catch { return; }
  // How light the wall is on average, so each colour comes out as its own swatch and not a brighter one.
  let sum = 0, n = 0; for (let i = 0; i < src.length; i += 64) if (alpha[i] > 200) { sum += src[i] * 0.299 + src[i + 1] * 0.587 + src[i + 2] * 0.114; n++; }
  const mid = n ? sum / n : 128;
  const rooms = new Map<string, CanvasImageSource>([[paints[0].id, base]]);
  /** The same photograph with its walls in another colour: the light and shadow on the plaster stay as they were. */
  const room = (p: Paint) => {
    const had = rooms.get(p.id); if (had) return had;
    const [r, g, b] = rgb(p.wall), out = new ImageData(S, S), o = out.data;
    for (let i = 0; i < src.length; i += 4) {
      const a = alpha[i] / 255, l = src[i] * 0.299 + src[i + 1] * 0.587 + src[i + 2] * 0.114;
      let sh = l / mid; sh = sh > 1 ? 1 + (sh - 1) * 0.62 : sh;
      const hi = Math.max(0, sh - 1.12) * 70, k = 1 - a;
      // White woodwork picks up a little of whatever is on the walls, so take the green back out of it.
      const cast = Math.max(0, src[i + 1] - Math.max(src[i], src[i + 2])) * 0.85;
      o[i] = (r * sh + hi) * a + src[i] * k; o[i + 1] = (g * sh + hi) * a + (src[i + 1] - cast) * k; o[i + 2] = (b * sh + hi) * a + src[i + 2] * k; o[i + 3] = 255;
    }
    const c = make(); c.getContext('2d')!.putImageData(out, 0, 0); rooms.set(p.id, c); return c;
  };
  cv.width = cv.height = S; const ctx = cv.getContext('2d')!, M = make(), T = make();
  ctx.drawImage(base, 0, 0, S, S); box.classList.add('is-live');
  const roller = (x: number, y: number, w: number, c: string) => {
    const h = w * 0.3; ctx.save(); ctx.translate(x, y);
    ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = w * 0.12; ctx.shadowOffsetY = w * 0.06;
    const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.35, 'rgba(255,255,255,.05)'); g.addColorStop(1, 'rgba(0,0,0,.45)');
    ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h * 0.35); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#c9ccd1'; ctx.lineWidth = Math.max(3, w * 0.035); ctx.lineJoin = 'round'; ctx.beginPath();
    ctx.moveTo(w / 2, 0); ctx.lineTo(w * 0.62, 0); ctx.lineTo(w * 0.62, h * 1.25); ctx.lineTo(0, h * 1.25); ctx.lineTo(0, h * 2); ctx.stroke();
    ctx.fillStyle = '#17181a'; ctx.beginPath(); ctx.roundRect(-w * 0.055, h * 2, w * 0.11, w * 0.5, w * 0.04); ctx.fill(); ctx.restore();
  };
  const roll = () => {
    busy = true; const to = paints[want], A = room(paints[at]), B = room(to);
    const done = () => { at = paints.indexOf(to); ctx.drawImage(B, 0, 0, S, S); busy = false; if (paints[want] !== to) roll(); };
    if (calm) return done();
    const mx = M.getContext('2d')!, tx = T.getContext('2d')!; mx.clearRect(0, 0, S, S);
    const cols = 5, w = S / cols, pass = 250, start = performance.now(); let lastY = -w, lastC = 0;
    const stroke = (c: number, y0: number, y1: number) => {
      const x = c * w, top = Math.min(y0, y1) - w * 0.15, h = Math.abs(y1 - y0) + w * 0.3;
      mx.fillStyle = '#000'; mx.fillRect(x - w * 0.04, top, w * 1.08, h);
      for (let y = top; y < top + h; y += 7) { mx.globalAlpha = 0.6; mx.fillRect(x + w * 1.02, y, w * 0.09 * Math.random(), 5); } mx.globalAlpha = 1;
    };
    const step = (t: number) => {
      const q = Math.max(0, t - start) / pass, c = Math.min(cols - 1, Math.floor(q));
      if (q >= cols) return done();
      while (lastC < c) { stroke(lastC, lastY, lastC % 2 ? -w : S + w); lastC++; lastY = lastC % 2 ? S + w : -w; }
      const f = q - c, e = f * f * (3 - 2 * f), y = c % 2 ? S + w - e * (S + 2 * w) : -w + e * (S + 2 * w);
      stroke(c, lastY, y); lastY = y;
      tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, S, S); tx.drawImage(B, 0, 0, S, S); tx.globalCompositeOperation = 'destination-in'; tx.drawImage(M, 0, 0);
      ctx.drawImage(A, 0, 0, S, S); ctx.drawImage(T, 0, 0); roller(c * w + w / 2, y, w * 1.02, to.wall);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const pick = (i: number) => {
    want = i; chips.forEach((c, n) => c.setAttribute('aria-pressed', String(n === i))); draw();
    cap.textContent = i ? `${paints[i].name}. ${paints[i].from}. This is a preview on a photograph.` : 'A real TrueLine Finishes bedroom, in its real colour.';
    if (!busy && i !== at) roll();
  };
  chips.forEach((c, i) => c.addEventListener('click', () => { touched = true; pick(i); }));
  // Once, so nobody has to be told what the colours do: the first other colour goes on by itself.
  if (!calm) { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); setTimeout(() => { if (!touched) pick(1); }, 700); } }, { threshold: 0.6 }); io.observe(box); }
}

/* ---- the questions ---- */
for (const a of $$('section.ask')) {
  const q = a.dataset.ask!, multi = a.hasAttribute('data-multi'), list = $('.ask__opts', a)!, out = $('[data-out]', a)!, rows = $$('.ask__o', a), pics = $$<HTMLImageElement>('[data-pic]', a);
  const line = () => `${a.dataset.label}: ${[...on].sort().map((i) => o[i].add).join(', ')}`;
  const o = rows.map((r) => ({ t: $('.ask__h', r)!.textContent!, say: $('.ask__a', r)!.textContent!, add: r.dataset.addText! }));
  const on = new Set<number>();
  const say = document.createElement('p'); say.className = 'ask__say'; say.setAttribute('aria-live', 'polite');
  const put = document.createElement('button'); put.type = 'button'; put.className = 'put'; put.textContent = a.dataset.button!;
  const draw = putButton(put, `ask-${q}`, q, () => (on.size ? { c: multi ? 'picked' : o[[...on][0]].t, text: multi ? line() : o[[...on][0]].add } : null));
  const btns = rows.map((r, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ask__b'; b.setAttribute('aria-pressed', 'false'); b.textContent = o[i].t; b.dataset.event = 'click_ui'; b.dataset.cta = `ask-${q}.${slug(o[i].t)}`;
    b.addEventListener('click', () => {
      if (multi) on.has(i) ? on.delete(i) : on.add(i); else { on.clear(); on.add(i); }
      btns.forEach((x, n) => x.setAttribute('aria-pressed', String(on.has(n))));
      say.textContent = on.has(i) || !on.size ? (on.size ? o[i].say : 'Nothing picked yet.') : o[[...on].pop()!].say;
      put.disabled = !on.size; out.hidden = false; a.classList.add('is-answered'); draw();
      // Taking a line off the list when the choice behind it changes keeps the two in step.
      if (multi && onList.has(`${q}:picked`)) document.dispatchEvent(new CustomEvent(on.size ? 'ix-add' : 'ix-drop', { detail: { part: `ask-${q}`, q, c: 'picked', text: line(), only: true } }));
      const p = pics.find((x) => x.dataset.pic === String(i));
      if (p && !p.classList.contains('is-on')) { pics.forEach((x) => { x.classList.toggle('was-on', x.classList.contains('is-on')); x.classList.remove('is-on'); }); p.classList.add('is-on'); }
    });
    r.classList.add('is-btn'); r.replaceChildren(b); return b;
  });
  out.append(say, put); list.setAttribute('role', 'group');
}

/* ---- the house ---- */
for (const h of $$('[data-house]')) {
  const bs = $$<HTMLButtonElement>('[data-room]', h), say = $('[data-say]', h)!, put = $<HTMLButtonElement>('[data-put]', h)!, on: string[] = [];
  const line = () => `Rooms to paint: ${on.join(', ')}`;
  const draw = putButton(put, 'house-plan', 'rooms', () => (on.length ? { c: 'picked', text: line() } : null));
  bs.forEach((b) => b.addEventListener('click', () => {
    const n = b.dataset.room!, i = on.indexOf(n); i < 0 ? on.push(n) : on.splice(i, 1);
    b.setAttribute('aria-pressed', String(i < 0)); put.disabled = !on.length;
    const plain = on.filter((x) => !/too|woodwork|whole|sure/i.test(x)).length;
    say.textContent = !on.length ? 'Nothing picked yet. One room is fine, and so is every room.' : on.includes('Not sure yet') ? 'That is fine. The rooms, colours and finish get talked through before anything is quoted.' : on.includes('The whole house') || plain >= 5 ? 'Right through the house, then. Filling, sanding and caulking come with every room.' : plain > 1 ? `${plain} rooms so far. Each one is filled, sanded and caulked before the first coat.` : 'Filled, sanded and caulked first, then painted. Add another room if you like.';
    if (onList.has('rooms:picked')) document.dispatchEvent(new CustomEvent(on.length ? 'ix-add' : 'ix-drop', { detail: { part: 'house-plan', q: 'rooms', c: 'picked', text: line(), only: true } }));
    draw();
  }));
}

/* ---- the finish, and the light on it ---- */
for (const s of $$('[data-sheen]')) {
  const w = $('[data-light]', s)!, bs = $$<HTMLButtonElement>('[data-s]', s), say = $('[data-say]', s)!; let n = 0;
  const draw = putButton($<HTMLButtonElement>('[data-put]', s)!, 'finish', 'finish-wanted', () => ({ c: bs[n].textContent!.trim(), text: `Finish: ${bs[n].dataset.text}` }));
  const set = (i: number) => { n = i; s.dataset.n = String(i); bs.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); say.textContent = bs[i].dataset.d!; draw(); };
  bs.forEach((b, i) => b.addEventListener('click', () => set(i))); set(0);
  const light = (e: PointerEvent) => { const b = w.getBoundingClientRect(); w.style.setProperty('--x', `${((e.clientX - b.left) / b.width) * 100}%`); w.style.setProperty('--y', `${((e.clientY - b.top) / b.height) * 100}%`); };
  w.addEventListener('pointermove', light); w.addEventListener('pointerdown', light);
}

/* ---- towns: tap yours ---- */
const towns = $('[data-section="areas"] .ar__list');
if (towns) {
  const out = document.createElement('div'); out.className = 'ar__out'; out.hidden = true;
  const say = document.createElement('p'); say.setAttribute('aria-live', 'polite');
  const put = document.createElement('button'); put.type = 'button'; put.className = 'put'; put.textContent = 'Put My Town in My Quote'; let now = '';
  const draw = putButton(put, 'towns', 'property-town', () => (now ? { c: now, text: `The property is in or near ${now}` } : null));
  const bs = $$('li', towns).map((li) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = li.textContent; b.setAttribute('aria-pressed', 'false'); b.dataset.event = 'click_ui'; b.dataset.cta = 'towns.pick';
    b.addEventListener('click', () => { now = b.textContent!; bs.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); say.textContent = `Yes, ${now} is covered, and the towns around it.`; out.hidden = false; draw(); });
    li.replaceChildren(b); return b;
  });
  out.append(say, put); towns.classList.add('is-tap'); towns.after(out);
}

/* ---- services: put one in the quote without leaving the page ---- */
for (const t of $$('.sv__tile')) {
  const name = $('.sv__title', t)!.textContent!.trim(), b = document.createElement('button'); b.type = 'button'; b.className = 'sv__add'; b.textContent = 'Add to My Quote';
  $('.sv__cap', t)!.append(b);
  const draw = putButton(b, 'services', 'service', () => ({ c: name, text: `Interested in ${name.toLowerCase()}` }), false);
  hear.push(() => t.classList.toggle('is-picked', onList.has(`service:${slug(name)}`))); draw();
}

/* ---- the work: narrow it down, and point at the ones you like ---- */
for (const f of $$('[data-kinds]')) {
  const ul = f.nextElementSibling as HTMLElement, items = $$('li', ul), kinds: string[] = JSON.parse(f.dataset.kinds!); let now = '', all = false;
  const more = document.createElement('button'); more.type = 'button'; more.className = 'wg__more'; more.dataset.event = 'click_ui'; more.dataset.cta = 'gallery.more';
  const show = () => {
    let n = 0; items.forEach((li) => { const fit = !now || li.dataset.kind === now; li.hidden = !fit || (!all && !now && ++n > 10); });
    more.hidden = !!now || all; more.textContent = 'Show More Photographs'; ul.classList.toggle('is-cut', !!now);
  };
  f.setAttribute('role', 'group'); f.setAttribute('aria-label', 'Show photographs of');
  const bs = ['Everything', ...kinds].map((k, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = k; b.setAttribute('aria-pressed', String(!i)); b.dataset.event = 'click_ui'; b.dataset.cta = 'gallery.filter'; b.addEventListener('click', () => { now = i ? k : ''; bs.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); show(); }); return b; });
  f.append(...bs); more.addEventListener('click', () => { const next = items.find((li) => li.hidden); all = true; show(); next && $('button', next)?.focus({ preventScroll: true }); }); ul.after(more); show();
  items.forEach((li) => {
    const alt = $('img', li)!.getAttribute('alt')!, b = document.createElement('button'); b.type = 'button'; b.className = 'wg__like'; b.textContent = 'I Like This'; li.append(b);
    b.setAttribute('aria-label', `I like this: ${alt}`);
    putButton(b, 'gallery', 'liked', () => ({ c: slug(alt), text: `Likes this job of yours: ${alt}` }), false)();
  });
}

/* ---- how far down an article you are, and which part ---- */
const read = $('[data-read]');
if (read) {
  const bar = document.createElement('div'); bar.className = 'readbar'; bar.setAttribute('aria-hidden', 'true'); document.body.append(bar);
  const links = $$<HTMLAnchorElement>('.art__toc a'), heads = links.map((l) => document.getElementById(l.hash.slice(1)));
  let t = false; const go = () => { t = false; const b = read.getBoundingClientRect(); bar.style.setProperty('--r', String(Math.min(1, Math.max(0, (innerHeight * 0.6 - b.top) / b.height)))); let n = -1; heads.forEach((h, i) => { if (h && h.getBoundingClientRect().top < innerHeight * 0.4) n = i; }); links.forEach((l, i) => l.toggleAttribute('data-on', i === n)); };
  addEventListener('scroll', () => { if (!t) { t = true; requestAnimationFrame(go); } }, { passive: true }); go();
}

/* ---- photographs are rolled on as they arrive ---- */
if (!calm && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-rolled'); io.unobserve(e.target); } }), { threshold: 0.15 });
  $$('.hp__img, .sb3__ifig, .art__fig, .ask__pics').forEach((n) => { n.classList.add('roll'); io.observe(n); });
}
