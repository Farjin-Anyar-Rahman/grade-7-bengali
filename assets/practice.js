/* বাংলা প্রস্তুতি — অনুশীলন পরীক্ষার কাগজ তৈরি ও নম্বর গোনা */
(function () {
  'use strict';

  var T = window.TEST;
  var root = document.getElementById('paper');
  var out = document.getElementById('result');
  var BN = '০১২৩৪৫৬৭৮৯';
  var LET = ['ক', 'খ', 'গ', 'ঘ', 'ঙ'];
  var SEC = ['ক', 'খ', 'গ', 'ঘ', 'ঙ', 'চ', 'ছ', 'জ', 'ঝ'];
  var uid = 0;
  var checks = [];   /* { sec, run() -> {got,max} } */

  function bn(n) { return String(n).replace(/\d/g, function (d) { return BN[d]; }); }
  function h(tag, cls, text) {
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

  /* ---------- বহুনির্বাচনী ---------- */
  function mcq(it, n, si) {
    var name = 'q' + (++uid);
    var fs = h('fieldset');
    fs.appendChild(h('legend', null, bn(n) + '. ' + it.q));
    var labels = [];
    it.o.forEach(function (o, oi) {
      var l = h('label', 'o');
      var inp = document.createElement('input');
      inp.type = 'radio'; inp.name = name; inp.value = oi;
      l.appendChild(inp);
      l.appendChild(document.createTextNode(LET[oi] + ')  ' + o));
      fs.appendChild(l);
      labels.push(l);
    });
    var why = h('p', 'why');
    fs.appendChild(why);
    checks.push({
      sec: si,
      run: function () {
        var sel = -1;
        labels.forEach(function (l, i) { if (l.firstChild.checked) sel = i; l.firstChild.disabled = true; });
        labels.forEach(function (l, i) {
          if (i === it.a) l.classList.add('ok');
          else if (i === sel) l.classList.add('no');
        });
        if (it.e) why.textContent = 'ব্যাখ্যা: ' + it.e;
        return { got: sel === it.a ? 1 : 0, max: 1, blank: sel === -1 ? 1 : 0 };
      }
    });
    return fs;
  }

  /* ---------- মিলাও (ড্রপডাউন) ---------- */
  function matchBlock(sec, si) {
    var rights = shuffle(sec.pairs.map(function (p) { return p[1]; }));
    var wrap = h('div', 'tw');
    var tbl = h('table');
    var tb = h('tbody');
    sec.pairs.forEach(function (p, i) {
      var tr = h('tr');
      tr.appendChild(h('td', 'n', bn(i + 1) + '.'));
      tr.appendChild(h('td', null, p[0]));
      var td = h('td');
      var sel = h('select');
      var o0 = h('option', null, '— বেছে নাও —'); o0.value = '';
      sel.appendChild(o0);
      rights.forEach(function (r) { var o = h('option', null, r); o.value = r; sel.appendChild(o); });
      td.appendChild(sel);
      var res = h('div', 'mres');
      td.appendChild(res);
      tr.appendChild(td);
      tb.appendChild(tr);
      checks.push({
        sec: si,
        run: function () {
          var ok = sel.value === p[1];
          sel.disabled = true;
          res.className = 'mres ' + (ok ? 'ok' : 'no');
          res.textContent = ok ? 'সঠিক' : 'সঠিক উত্তর: ' + p[1];
          return { got: ok ? 1 : 0, max: 1, blank: sel.value === '' ? 1 : 0 };
        }
      });
    });
    tbl.appendChild(tb); wrap.appendChild(tbl);
    return wrap;
  }

  /* ---------- শব্দ গোনা ---------- */
  function wcBox(target, rows) {
    var wrap = h('div');
    var ta = h('textarea');
    ta.rows = rows || 9;
    ta.setAttribute('lang', 'bn');
    ta.placeholder = 'এখানে লিখতে পারো (জমা হবে না; শুধু শব্দ গোনার জন্য)';
    var st = h('p', 'wc');
    function upd() {
      var t = ta.value.trim();
      var w = t ? t.split(/\s+/).length : 0;
      st.textContent = 'শব্দ ' + bn(w) + ' · লক্ষ্য ' + bn(target);
    }
    ta.addEventListener('input', upd);
    upd();
    wrap.appendChild(ta); wrap.appendChild(st);
    return wrap;
  }

  /* ---------- লিখিত উত্তর ---------- */
  function shortQ(it, n) {
    var fs = h('fieldset');
    fs.appendChild(h('legend', null, bn(n) + '. ' + it.q));
    var ta = h('textarea'); ta.rows = 4; ta.setAttribute('lang', 'bn');
    ta.placeholder = 'নিজের খাতায় বা এখানে লেখো…';
    fs.appendChild(ta);
    var rv = h('div', 'reveal');
    rv.appendChild(h('b', 't', 'নিজের উত্তরের সঙ্গে মিলিয়ে নাও'));
    if (it.model) rv.appendChild(h('p', null, it.model));
    if (it.points) {
      var ul = h('ul');
      it.points.forEach(function (p) { ul.appendChild(h('li', null, p)); });
      rv.appendChild(ul);
    }
    fs.appendChild(rv);
    return fs;
  }

  var CHECK_ESSAY = ['ভূমিকা দিয়ে শুরু করেছি', '‘পরিশেষে’ দিয়ে উপসংহার লিখেছি', 'প্রতিটি বাক্য দাঁড়ি (।) দিয়ে শেষ', 'সাধু ও চলিত মিশিয়ে ফেলিনি', 'শব্দসংখ্যা প্রায় ১২০'];
  var CHECK_LETTER = ['তারিখ ও ঠিকানা আছে', 'প্রিয় … দিয়ে সম্বোধন করেছি', 'কুশল জিজ্ঞাসা দিয়ে শুরু', 'প্রশ্নের চারটি পয়েন্টই আছে', '‘আজ আর নয়’ জাতীয় সমাপ্তি, তারপর ইতি ও নাম', 'শব্দসংখ্যা প্রায় ১০০'];

  function listOf(items, tag) {
    var l = h(tag || 'ul');
    items.forEach(function (x) { l.appendChild(h('li', null, x)); });
    return l;
  }
  function lines(txt) { var p = h('p', 'pl', txt); p.style.whiteSpace = 'pre-line'; return p; }

  function writeBlock(sec) {
    var d = h('div', 'topic');
    if (sec.topics) {
      d.appendChild(h('p', null, 'নিচের যে-কোনো একটি বিষয়ে প্রায় ' + bn(sec.words) + ' শব্দে রচনা লেখো:'));
      var ul = h('ul');
      sec.topics.forEach(function (t, i) { ul.appendChild(h('li', null, LET[i] + ') ' + t.t)); });
      d.appendChild(ul);
    }
    if (sec.prompt) {
      d.appendChild(h('p', null, sec.prompt));
      if (sec.cues) { d.appendChild(h('p', 'cues', 'চিঠিতে থাকবে:')); d.appendChild(listOf(sec.cues)); }
    }
    d.appendChild(wcBox(sec.words, sec.topics ? 9 : 11));
    var rv = h('div', 'reveal');
    if (sec.topics) {
      sec.topics.forEach(function (t) {
        rv.appendChild(h('b', 't', 'বিষয়: ' + t.t + (t.model ? ' — নমুনা রচনা' : ' — রচনার রূপরেখা')));
        if (t.model) t.model.forEach(function (p) { rv.appendChild(h('p', null, p)); });
        if (t.outline) rv.appendChild(listOf(t.outline));
      });
    } else if (sec.model) {
      rv.appendChild(h('b', 't', 'নমুনা চিঠি'));
      sec.model.forEach(function (p) { rv.appendChild(lines(p)); });
    }
    var cl = h('div', 'chk');
    cl.appendChild(h('b', 't', 'নিজের লেখা মিলিয়ে নাও'));
    (sec.topics ? CHECK_ESSAY : CHECK_LETTER).forEach(function (c) {
      var lb = h('label'); var cb = document.createElement('input'); cb.type = 'checkbox';
      lb.appendChild(cb); lb.appendChild(document.createTextNode(c)); cl.appendChild(lb);
    });
    rv.appendChild(cl);
    d.appendChild(rv);
    return d;
  }

  /* ---------- কাগজ সাজানো ---------- */
  var secInfo = [];
  T.sections.forEach(function (sec, si) {
    var head = h('h2');
    head.appendChild(h('span', 'num', SEC[si] + '.'));
    head.appendChild(document.createTextNode(sec.k));
    if (sec.note) head.appendChild(h('small', null, sec.note));
    root.appendChild(head);
    secInfo.push({ k: sec.k, link: sec.link, scored: sec.type === 'mcq' || sec.type === 'match' || sec.type === 'passage' });

    if (sec.type === 'mcq') {
      sec.items.forEach(function (it, i) { root.appendChild(mcq(it, i + 1, si)); });
    } else if (sec.type === 'match') {
      root.appendChild(matchBlock(sec, si));
    } else if (sec.type === 'passage') {
      var ps = h('div', 'passage');
      sec.text.forEach(function (p) { ps.appendChild(h('p', null, p)); });
      root.appendChild(ps);
      var n = 0;
      sec.items.forEach(function (it) { root.appendChild(mcq(it, ++n, si)); });
      (sec.shorts || []).forEach(function (it) { root.appendChild(shortQ(it, ++n)); });
    } else if (sec.type === 'short') {
      sec.items.forEach(function (it, i) { root.appendChild(shortQ(it, i + 1)); });
    } else if (sec.type === 'write') {
      root.appendChild(writeBlock(sec));
    }
  });

  var sub = h('button', 'btn solid', 'জমা দিয়ে ফল দেখো');
  sub.type = 'button';
  root.appendChild(sub);

  sub.addEventListener('click', function () {
    var got = {}, max = {}, blank = 0;
    checks.forEach(function (c) {
      var r = c.run();
      got[c.sec] = (got[c.sec] || 0) + r.got;
      max[c.sec] = (max[c.sec] || 0) + r.max;
      blank += r.blank || 0;
    });
    root.classList.add('done');
    sub.disabled = true;

    var G = 0, M = 0;
    var box = h('div', 'res');
    box.appendChild(h('h2', null, 'ফল'));
    var tbl = h('table'); var tb = h('tbody');
    var weak = [];
    secInfo.forEach(function (s, si) {
      if (!s.scored) return;
      var tr = h('tr');
      tr.appendChild(h('td', null, SEC[si] + '. ' + s.k));
      tr.appendChild(h('td', 'r', bn(got[si]) + ' / ' + bn(max[si])));
      tb.appendChild(tr);
      G += got[si]; M += max[si];
      if (got[si] < max[si] && s.link) weak.push(s);
    });
    var tot = h('tr', 'tot');
    tot.appendChild(h('td', null, 'মোট'));
    tot.appendChild(h('td', 'r', bn(G) + ' / ' + bn(M)));
    tb.appendChild(tot);
    tbl.appendChild(tb);
    var tw = h('div', 'tw'); tw.appendChild(tbl); box.appendChild(tw);

    if (blank) box.appendChild(h('p', 'small', bn(blank) + 'টি প্রশ্নের উত্তর দাওনি; সেগুলো ভুল গোনা হয়েছে।'));
    if (weak.length) {
      var p = h('p');
      p.appendChild(document.createTextNode('যেখানে নম্বর কম এসেছে, সেই অধ্যায় আবার দেখে নাও: '));
      weak.forEach(function (s, i) {
        var a = h('a', null, s.link[1]); a.href = s.link[0];
        if (i) p.appendChild(document.createTextNode('; '));
        p.appendChild(a);
      });
      box.appendChild(p);
    } else {
      box.appendChild(h('p', null, 'স্বয়ংক্রিয় অংশের সবগুলো ঠিক হয়েছে।'));
    }
    box.appendChild(h('p', 'small', 'ভুল উত্তরগুলো নিচের প্রশ্নপত্রে লাল রঙে দেখানো আছে, সঠিকটি সবুজে। রচনা, চিঠি ও লিখিত প্রশ্নের উত্তর যন্ত্র দেখে না; নিচের নমুনার সঙ্গে নিজে মিলিয়ে নাও।'));
    var again = h('button', 'btn', 'আবার চেষ্টা করো');
    again.type = 'button';
    again.addEventListener('click', function () { location.reload(); });
    box.appendChild(again);
    out.innerHTML = '';
    out.appendChild(box);
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  var file = location.pathname.split('/').pop() || 'index.html';
  Array.prototype.forEach.call(document.querySelectorAll('.menu a'), function (a) {
    if (a.getAttribute('href') === file) a.setAttribute('aria-current', 'page');
  });
})();
