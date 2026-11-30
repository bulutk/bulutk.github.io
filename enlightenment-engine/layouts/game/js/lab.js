/* The layout lab's glue (EE-119, 2026-11-30). Not part of the game: it only exists in this lab copy.
 *
 * It does three things:
 *   1. Layouts 1–5: one class on the game's root (#app[data-lay]) plus the numbers CSS cannot know (where the ring's
 *      words end, how tall the line is), set from the game's own ringBox() through UI.layoutHook. css/layouts.css has
 *      the rest.
 *      1 today · 2 under the ring · 3 subtitle band at the stage foot · 4 top of the stage, the ring sized to clear it ·
 *      5 beside the ring (wide), falling back to 2 when the column beside the ring is too narrow.
 *   2. States: built with the game's own dev tools (EE.dev.jump, card, fast, pause) in a fresh run under the lab's own
 *      storage keys (ee.lab.*), then held still so the layouts can be compared.
 *   3. EE.lab.measure(): plain facts for the checks (text against the ring's outer rings, card against the line, cut off).
 * Every line it shows comes from js/story.js.
 * The lab page (../index.html) talks to it with postMessage; ?lay=&state=&mods= in the URL do the same on load.
 */
(function () {
  'use strict';
  var EE = window.EE, UI = EE.ui;
  var params = new URLSearchParams(location.search);
  if (params.get('lab') !== '1') return;
  /* sound off by default in the lab (the game's own button still turns it on) */
  try { if (localStorage.getItem('ee.lab.muted') === null) localStorage.setItem('ee.lab.muted', '1'); } catch (e) { /* fine */ }

  function $(id) { return document.getElementById(id); }
  var LAY = clampLay(+params.get('lay') || 1);
  function clampLay(n) { return Math.max(1, Math.min(5, Math.round(n) || 1)); }
  var lab = EE.lab = { lay: LAY, eff: LAY, ready: false, state: params.get('state') || 'a1', mods: (params.get('mods') || '').split(',').filter(Boolean), log: [] };

  /* ───────────── 1. the layouts ───────────── */
  var RING = { x: 0.5, y: 0.5, k: 1 }, ringSig = '';
  function setRing(x, y, k, box) {
    var sig = [x.toFixed(4), y.toFixed(4), k.toFixed(4)].join(',');
    if (sig === ringSig) return;
    ringSig = sig; RING = { x: x, y: y, k: k };
    EE.game.V('set', { ringX: x, ringY: y, ringK: k });
    if (box) box.at = 0;            /* ringBox() recomputes on its next call, with the ring where it now is */
  }
  function visPlate() {
    var vo = $('voice'), p = vo.querySelector('.plate:not(.gone)');
    if (!p || vo.classList.contains('out') || !vo.className) return null;
    return p;
  }
  function plateH() { var p = visPlate(); return p ? p.offsetHeight : 0; }
  function captionH() { var c = $('caption'); return c.classList.contains('on') ? c.offsetHeight : 0; }
  function px(n) { return Math.round(n) + 'px'; }
  /* a three-line line's height in the slot, for the room layout 4 keeps under the act's title */
  /* (four on a phone, where a long line wraps to four; the ring keeps its size there either way) */
  function threeLines(wide) { return wide ? 3 * 1.2 * 16 * 1.45 + 20 : 4 * 17 * 1.45 + 20; }

  UI.layoutHook = function (box) {
    var st = $('stage'), app = $('app'), vo = $('voice'), wide = UI.wide, W = box.w, H = box.h;
    var base = Math.min(W, H), R0 = Math.max(44, 0.13 * base), eff = LAY;
    /* 5 needs a column beside the ring of at least 220 px */
    var colW = 0.58 * W - 1.5 * R0 - 40;
    if (LAY === 5 && (!wide || colW < 220)) eff = 2;
    lab.eff = eff;
    if (app.getAttribute('data-lay') !== String(eff)) app.setAttribute('data-lay', String(eff));
    app.setAttribute('data-pick', String(LAY));
    box.extra = 0; box.cardFoot = 0;
    var bayExtra = 0;
    if (eff === 1) setRing(0.5, wide ? 0.42 : 0.5, 1, box);
    else if (eff === 2) {
      setRing(0.5, wide ? 0.38 : 0.44, 1, box);
      var top2 = box.labelBottom + 4, ph = plateH();
      vo.style.top = px(top2); vo.style.height = '0px';
      st.style.setProperty('--voice-top', px(top2));
      box.extra = ph ? ph + 8 : 0;
      box.labelBottom += box.extra;
      st.style.setProperty('--card-top', px(box.labelBottom + 6));
    } else if (eff === 3) {
      setRing(0.5, wide ? 0.42 : 0.46, 1, box);
      var band = Math.max(plateH(), captionH());
      box.cardFoot = Math.max(58, 16 + (band ? band + 10 : 0));
      st.style.setProperty('--card-foot', px(box.cardFoot));
      bayExtra = band ? band + 14 : 0;
    } else if (eff === 4) {
      /* the band starts under the act's title and keeps room for three lines; the ring (and the whole Circle with it)
       * is sized so its outer rings (1.5 × its radius) start 8 px under that band, and its words end by 67% of the
       * stage on a laptop (where the cards rise today), by its foot on a phone */
      var at = $('actTitle'), T = at.offsetTop + Math.max(at.offsetHeight, 16) + 8;
      var bandBottom = T + threeLines(wide), Lmax = wide ? 0.67 * H : H - 8;
      var Rmax = (Lmax - bandBottom - 84) / 2.62, k = Math.min(1, Math.max(0.4, Rmax / (0.13 * base)));
      var R = Math.max(44, 0.13 * base * k), cy = bandBottom + 8 + 1.5 * R;
      setRing(0.5, Math.max(0.3, Math.min(0.6, cy / H)), k, box);
      vo.style.top = px(T); vo.style.height = '0px';
      st.style.setProperty('--voice-top', px(T));
    } else if (eff === 5) {
      setRing(0.58, 0.42, 1, box);
      var cx = 0.58 * W, zone = 1.5 * box.r, cw = Math.min(380, Math.max(160, cx - zone - 40));
      vo.style.top = px(box.y - 300); vo.style.height = '600px';
      st.style.setProperty('--col-w', px(cw));
      st.style.setProperty('--voice-mid', px(box.y));
      var dl = 24 + cw + 16;
      st.style.setProperty('--dock-l', px(dl));
      st.style.setProperty('--dock-w', px(Math.max(260, W - dl - 20)));
    }
    if (eff !== 2 && eff !== 4 && eff !== 5) { /* the game's own placement of the slot stands (1), or the css does (3) */ }
    if (UI.bayExtra !== bayExtra) { UI.bayExtra = bayExtra; if (!wide && UI.fitStage) setTimeout(UI.fitStage, 0); }
  };

  function relayout() {
    UI.ringBox = null;
    if (UI.ringBox === null && EE.game && EE.game.s) {
      /* the hook runs inside ringBox(); placeCard calls it and lifts the ring if the card does not fit */
      var c = document.querySelector('#cards .card:not(.out)');
      /* placeCard un-scales a lifted ring by UI.liftK, which the game keeps at 1 (it never re-places a card while
       * lifted); the lab does, so it hands over the ring's real scale first */
      if (c && UI.liftK) {
        var g = EE.visual.geom(), cv = document.getElementById('cv');
        var r0 = Math.max(44, 0.13 * Math.min(cv.clientWidth, cv.clientHeight) * RING.k);
        if (g && r0 > 0) UI.liftK = Math.max(0.05, Math.min(1, g.R / r0));
      }
      if (c && UI.placeCard) UI.placeCard(c);
      else if (UI.fitStage) UI.fitStage();
    }
  }
  lab.setLayout = function (n) {
    LAY = lab.lay = clampLay(n);
    /* the lift the last layout chose is let go first, so the new one decides afresh */
    EE.game.V('set', { lift: { k: 0 } }); UI.liftK = 0;
    relayout();
    setTimeout(relayout, 120); setTimeout(relayout, 700);
  };
  lab.relayout = function () { relayout(); setTimeout(relayout, 150); setTimeout(relayout, 700); };
  window.addEventListener('resize', function () { setTimeout(function () { ringSig = ''; lab.relayout(); }, 0); });

  /* ───────────── 2. the states ───────────── */
  var ST = EE.story;
  var LINES = {
    a1: ST.firstBreaths[2],                                   /* "In. That's most of it, honestly." */
    a2: ST.thoughts.filter(function (t) { return t.id === 'knee'; })[0].pass,     /* Bulut's screenshot */
    a4: ST.act4.open[1],                                      /* "> one person, sitting still, for one breath, on purpose." */
    long: ST.act1.upgrades.group.log                          /* three lines on a laptop */
  };
  lab.lines = LINES;
  function wait(ms) { return new Promise(function (r) { window.setTimeout(r, ms); }); }
  async function until(fn, ms) { var t0 = performance.now(); while (!fn()) { if (performance.now() - t0 > ms) return false; await wait(50); } return true; }
  function say(text) {
    var G = EE.game, was = G.fastText;
    EE.dev.fast(true);                                        /* whole at once: a held clock would stop the typing */
    UI.voice({ k: 'lab', text: text });
    EE.dev.fast(was);
    lab.line = text;
    UI.ringBox = null;
  }
  function calm(s) { s.queue.length = 0; if (s.dir) { s.dir.q = []; } }
  /* a fixed seed for the bot that plays up to the act, so every load of a state is the same run */
  function jump(where) {
    var real = Date.now; Date.now = function () { return 1196; };
    try { EE.dev.jump(where, 'plain'); } finally { Date.now = real; }
  }
  async function showCard() {
    var s = EE.dev.state();
    if (EE.dev.paused()) EE.dev.resume();
    calm(s); if (s.dir) s.dir.card = null;                 /* nothing else in the queue: this thought is the card */
    EE.dev.card({ k: 'thought', id: 'knee' });
    s.dir.lastCard = -999; s.dir.quiet = 0; s.dir.busy = 0; UI.nextCardAt = 0;
    var ok = await until(function () {
      /* an offer the economy raises meanwhile waits: this thought is the card */
      for (var i = s.queue.length - 1; i >= 0; i--) if (s.queue[i].k !== 'thought') s.queue.splice(i, 1);
      if (UI.card && UI.card.card.k !== 'thought') UI.closeCard(true);
      if (s.dir && s.dir.card && s.dir.card.k !== 'thought') s.dir.card = null;
      return !!document.querySelector('#cards .card.thought:not(.out)');
    }, 6000);
    if (!ok) lab.log.push('card did not rise');
    await wait(900);                                          /* its rise */
  }
  async function build() {
    await until(function () { return EE.game && EE.game.s && UI.ringBox !== undefined && document.readyState === 'complete'; }, 8000);
    var st = lab.state, s;
    if (st === 'a1' || st === 'a1card') {
      UI.skipIntro();
      await wait(2900);                                       /* the first screen goes (2.7 s) */
      /* two breaths: no card yet. Act I's card is the one the game raises after the third: the Metronome's offer */
      for (var i = 0; i < (st === 'a1card' ? 3 : 2); i++) { EE.dev.press(true); await wait(60); }
      s = EE.dev.state();
      if (st === 'a1card') {
        if (!(await until(function () { return !!document.querySelector('#cards .card.offer:not(.out)'); }, 8000))) lab.log.push('offer did not rise');
        await wait(900);
      } else calm(s);
    } else if (st === 'a2') {
      jump('act2'); s = EE.dev.state(); calm(s);
      s.flags.handover = 1; s.up.listen = Math.max(16, s.up.listen || 0); s.up.head = 1;
    } else if (st === 'a3') {
      jump('act3b'); s = EE.dev.state(); calm(s);
    } else if (st === 'a4') {
      jump('late4'); s = EE.dev.state(); calm(s);
    }
    await wait(400);
    var mods = lab.mods.slice();
    if (mods.indexOf('card') >= 0) await showCard();
    /* the line (or, in Act III, the world line) */
    var line = mods.indexOf('long') >= 0 ? LINES.long : st === 'a3' ? null : LINES[st === 'a1card' ? 'a1' : st];
    if (line) say(line);
    else if (st === 'a3') {
      var w = EE.dir.worldLine(EE.dev.state()) || ST.act3.open[0];
      lab.line = w;
      UI.caption({ text: w });
    }
    await wait(250);
    if (!EE.dev.paused()) EE.dev.pause();                     /* held still: the clock, the director, the cards */
    lab.relayout();
    await wait(1400);                                         /* the plate's rise, the ring's ease, the purchases' fade-in */
    lab.relayout();
    await wait(800);
    lab.ready = true;
    try { parent.postMessage({ lab: 'ready', state: lab.state, mods: lab.mods, eff: lab.eff }, '*'); } catch (e) { /* fine */ }
  }
  lab.hold = function (on) { if (on && !EE.dev.paused()) EE.dev.pause(); if (!on && EE.dev.paused()) EE.dev.resume(); return EE.dev.paused(); };

  window.addEventListener('message', function (e) {
    var m = e.data || {};
    if (m.lay) lab.setLayout(+m.lay);
    if (m.relayout) lab.relayout();
    if (m.hold !== undefined) lab.hold(!!m.hold);
  });

  /* ───────────── 3. measuring ───────────── */
  function visible(el) {
    if (!el || el.hidden) return false;
    for (var n = el; n && n !== document.body; n = n.parentElement) {
      var cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false;
    }
    return true;
  }
  function rectOf(el, cv) {
    var r = el.getBoundingClientRect();
    return { x0: r.left - cv.left, y0: r.top - cv.top, x1: r.right - cv.left, y1: r.bottom - cv.top, vx0: r.left, vy0: r.top, vx1: r.right, vy1: r.bottom };
  }
  function textRect(el, cv) {
    var rg = document.createRange(); rg.selectNodeContents(el);
    var r = rg.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return null;
    return { x0: r.left - cv.left, y0: r.top - cv.top, x1: r.right - cv.left, y1: r.bottom - cv.top };
  }
  /* how far a box is from the ring's centre (0 inside it) */
  function distTo(b, g) {
    var dx = Math.max(b.x0 - g.x, 0, g.x - b.x1), dy = Math.max(b.y0 - g.y, 0, g.y - b.y1);
    return Math.sqrt(dx * dx + dy * dy);
  }
  function overlap(a, b) { return a && b && a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1; }
  lab.measure = function () {
    var cv = $('cv').getBoundingClientRect(), st = $('stage').getBoundingClientRect(), g = EE.visual.geom();
    var out = { lay: LAY, eff: lab.eff, state: lab.state, mods: lab.mods, vw: innerWidth, vh: innerHeight, geom: g, line: lab.line || null, texts: {}, facts: {} };
    var texts = {};
    var p = visPlate();
    if (p && visible(p)) texts.voice = rectOf(p, cv);
    var cap = $('caption');
    if (cap.classList.contains('on') && visible(cap)) { var tr = textRect(cap.firstChild, cv); if (tr) { var cr = rectOf(cap, cv); cr.x0 = tr.x0; cr.x1 = tr.x1; cr.y0 = tr.y0; cr.y1 = tr.y1; texts.caption = cr; } }
    var card = document.querySelector('#cards .card:not(.out)');
    if (card && visible(card)) { texts.card = rectOf(card, cv); texts.card.scrolls = card.scrollHeight > card.clientHeight + 2; }
    out.texts = texts;
    /* other words on the stage the line must not cross */
    var others = {};
    ['verb', 'onword', 'change', 'legend', 'actTitle'].forEach(function (id) {
      var el = $(id); if (!el || !visible(el) || !el.textContent.trim()) return;
      var r = textRect(el, cv); if (r) others[id] = r;
    });
    var pp = $('pips');
    if (pp && visible(pp) && pp.firstElementChild) {
      var a = pp.firstElementChild.getBoundingClientRect(), z = pp.lastElementChild.getBoundingClientRect();
      others.pips = { x0: a.left - cv.left, y0: a.top - cv.top, x1: z.right - cv.left, y1: z.bottom - cv.top };
    }
    out.others = others;
    var f = out.facts;
    ['voice', 'caption', 'card'].forEach(function (k) {
      var b = texts[k]; if (!b) return;
      var d = distTo(b, g);
      f[k] = {
        ringGap: Math.round(d - g.zone),                  /* < 0: on the ring or its outer rings */
        crowdGap: g.crowd ? Math.round(d - g.crowd) : null,
        ornGap: g.orn ? Math.round(d - g.orn) : null,
        cutStage: b.vy0 < st.top - 0.5 || b.vy1 > st.bottom + 0.5 || b.vx0 < st.left - 0.5 || b.vx1 > st.right + 0.5,
        cutView: b.vy0 < -0.5 || b.vy1 > innerHeight + 0.5 || b.vx0 < -0.5 || b.vx1 > innerWidth + 0.5,
        scrolls: !!b.scrolls,
        overText: Object.keys(others).filter(function (o) { return overlap(b, others[o]); })
      };
    });
    f.cardOverVoice = !!(texts.card && (overlap(texts.card, texts.voice) || overlap(texts.card, texts.caption)));
    f.lifted = !!UI.liftK;
    return out;
  };

  if (document.readyState === 'complete') build(); else window.addEventListener('load', function () { build(); });
})();
