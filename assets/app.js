/* বাংলা প্রস্তুতি — অনুশীলনের ইঞ্জিন (কোনো লাইব্রেরি লাগে না) */
(function () {
  'use strict';

  var BN = '০১২৩৪৫৬৭৮৯';
  function bn(n) { return String(n).replace(/\d/g, function (d) { return BN[d]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function tableRows(sel) {
    return $$('tbody tr', $(sel)).map(function (tr) {
      return $$('td', tr).map(function (td) { return td.textContent.trim(); });
    });
  }
  function fresh(host) {
    var old = $('.body', host);
    if (old) old.remove();
    var b = el('div', 'body');
    host.appendChild(b);
    return b;
  }
  function flash(node, cls, ms) {
    node.classList.add(cls);
    setTimeout(function () { node.classList.remove(cls); }, ms || 700);
  }

  var LABEL = {
    dropfill: 'টেনে বসাও',
    cloze: 'শূন্যস্থান পূরণ',
    buckets: 'ভাগ করো',
    order: 'সাজাও',
    mcq: 'বেছে নাও',
    evidence: 'উত্তর খুঁজে নাও',
    wordcount: 'নিজে লেখো'
  };

  /* ---------- টেনে বসাও / শূন্যস্থান পূরণ ---------- */
  function buildDrop(host, cfg) {
    var body = fresh(host);
    var rows = cfg.rows || [];
    if (cfg.fromTable) {
      var all = tableRows(cfg.fromTable).slice(cfg.from || 0, cfg.to || undefined);
      rows = all.map(function (r) {
        var ans = r[cfg.chipCol];
        return { prompt: r[cfg.promptCol], answer: cfg.split ? ans.split(cfg.split).map(function (x) { return x.trim(); }) : [ans] };
      });
    }
    var bank = el('div', 'bank');
    var msg = el('p', 'msg');
    var total = 0, done = 0, wrong = 0, sel = null, drag = null;
    var chipTexts = [];

    function place(slot, chip) {
      if (!chip || slot.classList.contains('ok')) return;
      if (chip.textContent === slot.dataset.ans) {
        slot.textContent = chip.textContent;
        slot.classList.add('ok');
        chip.hidden = true;
        chip.classList.remove('sel');
        if (sel === chip) sel = null;
        done++;
      } else {
        wrong++;
        flash(slot, 'no');
        if (sel) { sel.classList.remove('sel'); sel = null; }
      }
      update();
    }
    function mkSlot(ans) {
      var s = el('span', 'slot');
      s.dataset.ans = ans;
      s.tabIndex = 0;
      s.setAttribute('role', 'button');
      s.setAttribute('aria-label', 'খালি ঘর');
      s.addEventListener('click', function () { if (sel) place(s, sel); });
      s.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && sel) { e.preventDefault(); place(s, sel); } });
      s.addEventListener('dragover', function (e) { e.preventDefault(); s.classList.add('over'); });
      s.addEventListener('dragleave', function () { s.classList.remove('over'); });
      s.addEventListener('drop', function (e) { e.preventDefault(); s.classList.remove('over'); place(s, drag); });
      total++;
      chipTexts.push(ans);
      return s;
    }

    var list;
    if (cfg.text) {                       /* শূন্যস্থান পূরণ */
      list = el('p', 'cloze');
      cfg.text.split(/\[\[(.+?)\]\]/g).forEach(function (part, i) {
        if (i % 2) list.appendChild(mkSlot(part));
        else list.appendChild(document.createTextNode(part));
      });
    } else {
      list = el('div', 'rows');
      rows.forEach(function (r) {
        var row = el('div', 'row');
        row.appendChild(el('span', 'p', r.prompt));
        row.appendChild(el('span', 'eq2', cfg.joiner || '→'));
        r.answer.forEach(function (a, i) {
          if (i) row.appendChild(el('span', 'eq2', '+'));
          row.appendChild(mkSlot(a));
        });
        list.appendChild(row);
      });
    }
    (cfg.extra || []).forEach(function (x) { chipTexts.push(x); });

    shuffle(chipTexts).forEach(function (t) {
      var c = el('button', 'chip', t);
      c.type = 'button';
      c.draggable = true;
      c.addEventListener('click', function () {
        if (sel === c) { c.classList.remove('sel'); sel = null; return; }
        if (sel) sel.classList.remove('sel');
        sel = c; c.classList.add('sel');
      });
      c.addEventListener('dragstart', function (e) {
        drag = c;
        try { e.dataTransfer.setData('text/plain', t); e.dataTransfer.effectAllowed = 'move'; } catch (x) {}
      });
      c.addEventListener('dragend', function () { drag = null; });
      bank.appendChild(c);
    });

    function update() {
      if (done === total) {
        msg.className = 'msg ok';
        msg.textContent = 'সবগুলো বসানো হয়েছে। ভুল চেষ্টা: ' + bn(wrong) + ' বার।';
      } else {
        msg.className = 'msg' + (wrong ? ' no' : '');
        msg.textContent = 'বসেছে ' + bn(done) + '/' + bn(total) + (wrong ? ' · ভুল চেষ্টা ' + bn(wrong) : '');
      }
    }
    update();

    var rb = el('button', 'btn', 'নতুন করে সাজাও');
    rb.type = 'button';
    rb.addEventListener('click', function () { buildDrop(host, cfg); });
    body.appendChild(bank);
    body.appendChild(list);
    body.appendChild(msg);
    body.appendChild(rb);
  }

  /* ---------- ভাগ করো (বালতি) ---------- */
  function buildBuckets(host, cfg) {
    var body = fresh(host);
    var items = cfg.items;
    if (cfg.fromTable) {
      items = tableRows(cfg.fromTable).map(function (r) {
        return { t: r[cfg.itemCol], b: cfg.buckets.indexOf(r[cfg.bucketCol]), hint: r[cfg.hintCol] };
      });
    }
    var bank = el('div', 'bank');
    var grid = el('div', 'buckets');
    var msg = el('p', 'msg');
    var done = 0, wrong = 0, sel = null, drag = null;
    var boxes = [];

    function place(bi, chip) {
      if (!chip) return;
      var it = chip._it;
      if (it.b === bi) {
        var s = el('span', null, chip.textContent);
        boxes[bi].appendChild(s);
        chip.hidden = true; chip.classList.remove('sel');
        if (sel === chip) sel = null;
        done++;
      } else {
        wrong++;
        flash(grid.children[bi], 'no');
        msg.className = 'msg no';
        msg.textContent = 'এখানে নয়' + (it.hint && cfg.hintLabel ? ' · ' + cfg.hintLabel + ' ' + it.hint : '') + '। আবার ভাবো।';
        if (sel) { sel.classList.remove('sel'); sel = null; }
        return;
      }
      update();
    }
    cfg.buckets.forEach(function (name, bi) {
      var b = el('div', 'bucket');
      b.appendChild(el('h4', null, name));
      var p = el('div', 'placed');
      boxes.push(p);
      b.appendChild(p);
      b.addEventListener('click', function () { if (sel) place(bi, sel); });
      b.addEventListener('dragover', function (e) { e.preventDefault(); b.classList.add('over'); });
      b.addEventListener('dragleave', function () { b.classList.remove('over'); });
      b.addEventListener('drop', function (e) { e.preventDefault(); b.classList.remove('over'); place(bi, drag); });
      grid.appendChild(b);
    });
    shuffle(items).forEach(function (it) {
      var c = el('button', 'chip', it.t);
      c.type = 'button'; c.draggable = true; c._it = it;
      c.addEventListener('click', function () {
        if (sel === c) { c.classList.remove('sel'); sel = null; return; }
        if (sel) sel.classList.remove('sel');
        sel = c; c.classList.add('sel');
      });
      c.addEventListener('dragstart', function (e) { drag = c; try { e.dataTransfer.setData('text/plain', it.t); } catch (x) {} });
      c.addEventListener('dragend', function () { drag = null; });
      bank.appendChild(c);
    });
    function update() {
      msg.className = 'msg' + (done === items.length ? ' ok' : '');
      msg.textContent = done === items.length
        ? 'সবগুলো ঠিক জায়গায় গেছে। ভুল চেষ্টা: ' + bn(wrong) + ' বার।'
        : 'বসেছে ' + bn(done) + '/' + bn(items.length) + (wrong ? ' · ভুল চেষ্টা ' + bn(wrong) : '');
    }
    update();
    var rb = el('button', 'btn', 'নতুন করে সাজাও');
    rb.type = 'button';
    rb.addEventListener('click', function () { buildBuckets(host, cfg); });
    body.appendChild(bank); body.appendChild(grid); body.appendChild(msg); body.appendChild(rb);
  }

  /* ---------- সাজাও ---------- */
  function buildOrder(host, cfg) {
    var body = fresh(host);
    var items = cfg.items;
    if (cfg.fromParas) items = $$('p', $(cfg.fromParas)).map(function (p) { return p.textContent.trim(); });
    var objs = items.map(function (t, i) { return { t: t, i: i }; });
    var sh;
    do { sh = shuffle(objs); } while (objs.length > 1 && sh.every(function (o, k) { return o.i === k; }));

    var ol = el('ol', 'ord');
    var dragEl = null;
    sh.forEach(function (o) {
      var li = el('li');
      li.dataset.i = o.i; li.draggable = true;
      li.appendChild(el('span', 'ot', o.t));
      var ctl = el('span', 'ctl');
      var up = el('button', null, '↑'); up.type = 'button'; up.setAttribute('aria-label', 'ওপরে নাও');
      var dn = el('button', null, '↓'); dn.type = 'button'; dn.setAttribute('aria-label', 'নিচে নাও');
      up.addEventListener('click', function () { var p = li.previousElementSibling; if (p) ol.insertBefore(li, p); });
      dn.addEventListener('click', function () { var n = li.nextElementSibling; if (n) ol.insertBefore(n, li); });
      ctl.appendChild(up); ctl.appendChild(dn); li.appendChild(ctl);
      li.addEventListener('dragstart', function (e) { dragEl = li; li.classList.add('drag'); try { e.dataTransfer.setData('text/plain', ''); } catch (x) {} });
      li.addEventListener('dragend', function () { li.classList.remove('drag'); dragEl = null; });
      ol.appendChild(li);
    });
    ol.addEventListener('dragover', function (e) {
      e.preventDefault();
      if (!dragEl) return;
      var after = null, best = -Infinity;
      $$('li', ol).forEach(function (li) {
        if (li === dragEl) return;
        var box = li.getBoundingClientRect();
        var off = e.clientY - box.top - box.height / 2;
        if (off < 0 && off > best) { best = off; after = li; }
      });
      if (after) ol.insertBefore(dragEl, after); else ol.appendChild(dragEl);
    });

    var msg = el('p', 'msg');
    var chk = el('button', 'btn solid', 'মিলিয়ে দেখো');
    chk.type = 'button';
    chk.addEventListener('click', function () {
      var good = 0;
      $$('li', ol).forEach(function (li, k) {
        var ok = +li.dataset.i === k;
        li.classList.remove('ok', 'no');
        li.classList.add(ok ? 'ok' : 'no');
        if (ok) good++;
      });
      msg.className = 'msg ' + (good === items.length ? 'ok' : 'no');
      msg.textContent = good === items.length ? 'ক্রম পুরোপুরি ঠিক হয়েছে।' : bn(good) + '/' + bn(items.length) + ' ঠিক জায়গায় আছে। লাল ঘরগুলো সরাও।';
    });
    var rb = el('button', 'btn', 'আবার এলোমেলো করো');
    rb.type = 'button';
    rb.addEventListener('click', function () { buildOrder(host, cfg); });
    body.appendChild(ol); body.appendChild(chk); body.appendChild(rb); body.appendChild(msg);
  }

  /* ---------- বহুনির্বাচনী ---------- */
  var LET = ['ক', 'খ', 'গ', 'ঘ', 'ঙ'];
  function buildMcq(host, cfg) {
    var body = fresh(host);
    var score = 0, answered = 0, n = cfg.items.length;
    var msg = el('p', 'msg');
    cfg.items.forEach(function (it, qi) {
      var box = el('div', 'mq');
      box.appendChild(el('p', 'mq-q', bn(qi + 1) + '. ' + it.q));
      var opts = [];
      var why = el('p', 'why');
      it.o.forEach(function (o, oi) {
        var b = el('button', 'opt', LET[oi] + '.  ' + o);
        b.type = 'button';
        b.addEventListener('click', function () {
          if (box.dataset.done) return;
          box.dataset.done = '1'; answered++;
          if (oi === it.a) { b.classList.add('ok'); score++; }
          else { b.classList.add('no'); opts[it.a].classList.add('ok'); }
          if (it.e) why.textContent = it.e;
          msg.className = 'msg' + (answered === n ? ' ok' : '');
          msg.textContent = 'সঠিক ' + bn(score) + '/' + bn(answered) + (answered === n ? ' · শেষ' : '');
        });
        opts.push(b); box.appendChild(b);
      });
      box.appendChild(why);
      body.appendChild(box);
    });
    body.appendChild(msg);
    var rb = el('button', 'btn', 'আবার করো');
    rb.type = 'button';
    rb.addEventListener('click', function () { buildMcq(host, cfg); });
    body.appendChild(rb);
  }

  /* ---------- উত্তর কোন বাক্যে? ---------- */
  function buildEvidence(host, cfg) {
    var body = fresh(host);
    var qi = 0, found = [];
    var qline = el('p', 'mq-q');
    var pass = el('p', 'passage');
    var msg = el('p', 'msg');
    var spans = cfg.sentences.map(function (s, i) {
      var sp = el('span', 's');
      var sup = el('sup', null, bn(i + 1));
      sp.appendChild(sup); sp.appendChild(document.createTextNode(s + ' '));
      sp.addEventListener('click', function () { pick(i, sp); });
      pass.appendChild(sp);
      return sp;
    });
    var next = el('button', 'btn solid', 'পরের প্রশ্ন');
    next.type = 'button'; next.hidden = true;
    next.addEventListener('click', function () { qi++; show(); });

    function show() {
      found = [];
      spans.forEach(function (s) { s.classList.remove('ok', 'no'); });
      next.hidden = true;
      if (qi >= cfg.qs.length) {
        qline.textContent = 'সব প্রশ্ন শেষ।';
        msg.className = 'msg ok'; msg.textContent = 'প্রশ্নের শব্দ ধরে উত্তরের বাক্য খোঁজার অভ্যাসটাই পরীক্ষায় কাজে লাগবে।';
        return;
      }
      qline.textContent = 'প্রশ্ন ' + bn(qi + 1) + '/' + bn(cfg.qs.length) + ' — ' + cfg.qs[qi].q;
      msg.className = 'msg'; msg.textContent = 'অনুচ্ছেদে যে বাক্যে উত্তর আছে তাতে ক্লিক বা ট্যাপ করো।';
    }
    function pick(i, sp) {
      if (qi >= cfg.qs.length) return;
      var a = cfg.qs[qi].a;
      if (a.indexOf(i) > -1) {
        if (found.indexOf(i) < 0) found.push(i);
        sp.classList.add('ok');
        if (found.length === a.length) {
          msg.className = 'msg ok'; msg.textContent = 'ঠিক ধরেছ। ' + (cfg.qs[qi].why || '');
          next.hidden = false;
        } else {
          msg.className = 'msg ok'; msg.textContent = 'এটা ঠিক। উত্তরের আরও একটি অংশ অন্য বাক্যে আছে।';
        }
      } else {
        flash(sp, 'no');
        msg.className = 'msg no'; msg.textContent = 'এই বাক্যে প্রশ্নের উত্তর নেই। প্রশ্নের মূল শব্দ ধরে আবার খোঁজো।';
      }
    }
    body.appendChild(qline); body.appendChild(pass); body.appendChild(msg); body.appendChild(next);
    show();
  }

  /* ---------- শব্দ গোনা ---------- */
  function buildWC(host, cfg) {
    var body = fresh(host);
    var ta = el('textarea');
    ta.rows = cfg.rows || 9;
    ta.placeholder = cfg.placeholder || 'এখানে লেখো…';
    ta.setAttribute('lang', 'bn');
    var meter = el('div', 'meter'); var bar = el('i'); meter.appendChild(bar);
    var stat = el('p', 'wc');
    var key = cfg.key ? 'bp-' + cfg.key : null;
    try { if (key && localStorage.getItem(key)) ta.value = localStorage.getItem(key); } catch (e) {}
    function upd() {
      var t = ta.value.trim();
      var w = t ? t.split(/\s+/).length : 0;
      var s = (ta.value.match(/[।?!]/g) || []).length;
      var left = cfg.target - w;
      stat.textContent = 'শব্দ ' + bn(w) + ' · বাক্য ' + bn(s) + ' · লক্ষ্য ' + bn(cfg.target) +
        (w === 0 ? '' : left > 0 ? ' (আর ' + bn(left) + 'টি শব্দ বাকি)' : left === 0 ? ' (ঠিক লক্ষ্যে)' : ' (' + bn(-left) + 'টি বেশি)');
      bar.style.width = Math.min(100, w / cfg.target * 100) + '%';
      try { if (key) localStorage.setItem(key, ta.value); } catch (e) {}
    }
    ta.addEventListener('input', upd);
    body.appendChild(ta); body.appendChild(meter); body.appendChild(stat);
    upd();
  }

  /* ---------- শুরু ---------- */
  var BUILD = { dropfill: buildDrop, cloze: buildDrop, buckets: buildBuckets, order: buildOrder, mcq: buildMcq, evidence: buildEvidence, wordcount: buildWC };

  function init() {
    var file = location.pathname.split('/').pop() || 'index.html';
    $$('.menu a').forEach(function (a) { if (a.getAttribute('href') === file) a.setAttribute('aria-current', 'page'); });

    $$('.act').forEach(function (host) {
      var type = host.dataset.type;
      var s = $('script[type="application/json"]', host);
      var cfg = {};
      try { cfg = s ? JSON.parse(s.textContent) : {}; } catch (e) { console.error('অনুশীলনের JSON ভুল', e); return; }
      var head = el('div', 'act-h');
      head.appendChild(el('span', 'act-k', 'অনুশীলন · ' + (LABEL[type] || '')));
      if (cfg.title) head.appendChild(el('strong', 'act-t', cfg.title));
      host.insertBefore(head, host.firstChild);
      if (cfg.help) host.insertBefore(el('p', 'act-help', cfg.help), head.nextSibling);
      if (BUILD[type]) BUILD[type](host, cfg);
    });

    $$('[data-cover]').forEach(function (btn) {
      var t = $(btn.dataset.cover);
      btn.addEventListener('click', function () {
        var on = t.classList.toggle('covered');
        btn.textContent = on ? 'উত্তর দেখাও' : 'উত্তর ঢাকো';
        $$('td.ans', t).forEach(function (td) { td.classList.remove('show'); });
      });
    });
    $$('td.ans').forEach(function (td) { td.addEventListener('click', function () { td.classList.toggle('show'); }); });

    /* রচনার শব্দসংখ্যা */
    $$('[data-count]').forEach(function (node) {
      var src = $(node.dataset.count);
      var w = $$('p', src).map(function (p) { return p.textContent.trim(); }).join(' ').split(/\s+/).filter(Boolean).length;
      node.textContent = 'শব্দ: প্রায় ' + bn(w);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
