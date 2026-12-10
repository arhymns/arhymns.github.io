/* ترانيم – works fully offline. */
(function () {
  'use strict';
  var CREDIT = '';                       // e.g. 'إعداد الأب ...' – shown under the title, in the footer and on prints
  var APP = 'ترانيم';
  var H = window.HYMNS || [];            // books: [name, short, sections[[title, sub, epigraph, hymns[[title, tune[], notes[], blocks]]]]]
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- helpers ---------- */
  var AD = '٠١٢٣٤٥٦٧٨٩';
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return AD[d]; }); }
  function esc(s) { return ar(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var TASH = /[ً-ٰٟۖ-ۭـ]/g;
  function norm(s) {
    return s.replace(TASH, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[٠-٩]/g, function (d) { return AD.indexOf(d); });
  }
  function toast(m) { var t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('show'); }, 1500); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem('hy.' + k); localStorage.setItem('hy.' + k, v); } catch (e) { return null; } }
  function img(n) { return (window.HYMN_IMG && window.HYMN_IMG[n]) || 'images/' + n; }
  function plain(s) { return String(s).replace(/<\/?(?:b|sup)>/g, ''); }
  function cnt(n, one, two, pl, many) { return n === 2 ? two : ar(n) + ' ' + (n === 1 ? one : (n % 100 >= 3 && n % 100 <= 10) ? pl : many); }

  /* ---------- flat list of hymns ---------- */
  var ALL = [];                // {b, s, k (index in section), n (number in book), h}
  var BOOKN = [];
  H.forEach(function (bk, b) {
    var n = 0;
    bk[2].forEach(function (sec, s) { sec[3].forEach(function (h, k) { n++; ALL.push({ b: b, s: s, k: k, n: n, h: h }); }); });
    BOOKN.push(n);
  });
  function labName(l) { return l === 'ق' ? 'القرار' : l ? ar(l) : ''; }

  /* ---------- views & history ---------- */
  var state = { view: 'vIndex', b: 0, id: -1, sel: [], hits: [], hitPos: -1, fromSearch: false, qn: null };
  function show(v) {
    ['vIndex', 'vBook', 'vHymn', 'vSearch'].forEach(function (id) { $(id).hidden = id !== v; });
    state.view = v; updateWhere();
    ['fsDown', 'fsUp'].forEach(function (id) { $(id).style.display = v === 'vHymn' ? '' : 'none'; });
    $('hitBar').hidden = !(v === 'vHymn' && state.fromSearch && state.hits.length);
  }
  function push(h) { try { if (location.hash !== h) history.pushState(null, '', h); } catch (e) {} }
  window.addEventListener('popstate', route);
  function route() {
    var h = location.hash, m;
    closePres(true);
    if ((m = h.match(/^#h\/(\d+)/))) return openHymn(+m[1], true, state.fromSearch);
    if ((m = h.match(/^#b\/(\d+)(?:\/(\d+))?/))) return openBook(+m[1], m[2] !== undefined ? +m[2] : -1, true);
    if (h.indexOf('#search') === 0) return openSearch(true);
    openIndex(true);
  }
  function updateWhere() {
    var w = $('where');
    if (state.view === 'vHymn') { var x = ALL[state.id]; w.textContent = H[x.b][1] + ' · ' + (H[x.b][2][x.s][0] || H[x.b][0]); }
    else if (state.view === 'vBook') w.textContent = H[state.b][0];
    else if (state.view === 'vSearch') w.textContent = 'البحث في الترانيم';
    else w.textContent = APP;
  }

  /* ---------- index ---------- */
  function openIndex(noPush) {
    $('books').innerHTML = H.map(function (bk, b) {
      return '<button class="bcard k' + (b % 5) + '" data-b="' + b + '">' + (bk[4] ? '<img class="cv" loading="lazy" src="' + img(bk[4]) + '" alt="">' : '') + '<span class="tx"><b>' + esc(bk[0]) + '</b><small>' +
        cnt(BOOKN[b], 'ترنيمة', 'ترنيمتان', 'ترانيم', 'ترنيمة') + (bk[2].length > 1 ? ' · ' + cnt(bk[2].length, 'قسم', 'قسمان', 'أقسام', 'قسمًا') : '') + '</small></span></button>';
    }).join('');
    var last = +store('last');
    if (store('last') !== null && ALL[last]) { $('resume').hidden = false; $('resume').innerHTML = '<button data-h="' + last + '">متابعة: ' + esc(ALL[last].h[0]) + '</button>'; }
    show('vIndex'); if (!noPush) push('#'); window.scrollTo(0, 0);
  }
  $('vIndex').addEventListener('click', function (e) {
    var t = e.target.closest('[data-b]'); if (t) return openBook(+t.dataset.b, -1);
    var r = e.target.closest('[data-h]'); if (r) openHymn(+r.dataset.h);
  });

  /* ---------- book ---------- */
  var FIRST = [];     // global index of the first hymn of each book
  (function () { var i = 0; H.forEach(function (bk, b) { FIRST[b] = i; i += BOOKN[b]; }); })();
  function openBook(b, sec, noPush) {
    if (!H[b]) b = 0;
    state.b = b;
    var bk = H[b];
    $('bookName').textContent = bk[0];
    $('bookName').parentNode.className = 'book-head k' + (b % 5);
    $('bookInfo').textContent = cnt(BOOKN[b], 'ترنيمة', 'ترنيمتان', 'ترانيم', 'ترنيمة') + (bk[2].length > 1 ? ' · ' + cnt(bk[2].length, 'قسم', 'قسمان', 'أقسام', 'قسمًا') : '');
    $('secNav').innerHTML = bk[2].length > 1 ? bk[2].map(function (s, i) { return '<button data-sec="' + i + '">' + esc(s[0] || bk[1]) + '</button>'; }).join('') : '';
    var gi = FIRST[b], h = '';
    bk[2].forEach(function (s, si) {
      h += '<div class="sec" id="sec' + si + '">' + (s[4] || []).map(function (im) { return '<img class="sec-img" loading="lazy" src="' + img(im) + '" alt="">'; }).join('') + (s[0] ? '<h3>' + esc(s[0]) + '</h3>' : '') + (s[1] ? '<div class="sub">' + esc(s[1]) + '</div>' : '') +
        (s[2] ? '<div class="ep">' + esc(s[2]) + '</div>' : '') + '<ul class="tlist">';
      s[3].forEach(function (hy) { h += '<li><a href="#h/' + gi + '" data-h="' + gi + '"><span class="n">' + ar(ALL[gi].n) + '</span><span>' + esc(hy[0]) + '</span></a></li>'; gi++; });
      h += '</ul></div>';
    });
    $('secList').innerHTML = h;
    show('vBook'); if (!noPush) push('#b/' + b + (sec >= 0 ? '/' + sec : ''));
    if (sec >= 0 && $('sec' + sec)) setTimeout(function () { var el = $('sec' + sec); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - $('vBook').offsetTop + 4); }, 10);
    else window.scrollTo(0, 0);
  }
  $('secNav').addEventListener('click', function (e) { var t = e.target.closest('[data-sec]'); if (t) openBook(state.b, +t.dataset.sec); });
  $('secList').addEventListener('click', function (e) { var a = e.target.closest('[data-h]'); if (a) { e.preventDefault(); openHymn(+a.dataset.h); } });

  /* ---------- hymn ---------- */
  function lineHtml(s, q, lab) {
    var p = s.split('\t'), lb = '<span class="lb">' + esc(ar(lab || '')) + '</span>';
    if (p.length > 1) return '<div class="ln">' + lb + '<span class="a">' + hl(p[0], q) + '</span><span class="b">' + hl(p[1], q) + '</span></div>';
    return '<div class="ln">' + lb + '<span class="c">' + hl(p[0], q) + '</span></div>';
  }
  function openHymn(id, noPush, keepHits) {
    if (!ALL[id]) id = 0;
    var x = ALL[id], hy = x.h, bk = H[x.b], sec = bk[2][x.s];
    var changed = id !== state.id || state.view !== 'vHymn';
    state.id = id; state.b = x.b;
    if (!keepHits) state.fromSearch = false;
    if (changed) clearSel();
    var q = state.fromSearch ? state.qn : null;
    $('crumb').innerHTML = '<a data-go="b' + x.b + '">' + esc(bk[0]) + '</a>' + (sec[0] ? ' › <a data-go="s' + x.b + '/' + x.s + '">' + esc(sec[0]) + '</a>' : '') + ' › ' + ar(x.n);
    $('hTitle').innerHTML = hl(hy[0], q);
    state.base = bk[3] || 18;
    var bimg = (sec[4] && sec[4][0]) || bk[4];
    $('banner').hidden = !bimg;
    if (bimg) { $('bannerImg').src = img(bimg); $('bannerTxt').textContent = sec[0] || bk[0]; }
    $('hMeta').innerHTML = hy[2].map(function (t) { return '<span class="note">' + esc(t) + '</span>'; }).join('');
    $('hFoot').innerHTML = hy[1].map(function (t, i) { return '<div>(' + ar(i + 1) + ') ' + esc(t) + '</div>'; }).join('');
    var h = '', first = -1;
    hy[3].forEach(function (bl, i) {
      if (bl.n) { h += '<div class="hnote">' + esc(bl.n) + '</div>'; return; }
      if (bl.p) { h += '<div class="prose st" data-i="' + i + '">' + hl(bl.p, q) + '</div>'; if (q && first < 0 && matches(norm(plain(bl.p)), q)) first = i; return; }
      var raw = bl[2] || (bl[0] === 'ق' ? '(ق)' : bl[0] ? bl[0] + '-' : '');
      h += '<div class="st" data-i="' + i + '">' + bl[1].map(function (l, k) { return lineHtml(l, q, k ? '' : raw); }).join('') + '</div>';
      if (q && first < 0 && matches(norm(plain(bl[1].join(' '))), q)) first = i;
    });
    $('hBody').innerHTML = h;
    $('prevH').disabled = id === 0; $('nextH').disabled = id === ALL.length - 1;
    show('vHymn'); fitText();
    if (!noPush) push('#h/' + id);
    store('last', id);
    if (first >= 0) {
      var el = $('hBody').querySelector('[data-i="' + first + '"]');
      setTimeout(function () { el.scrollIntoView({ block: 'center' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }, 30);
    } else window.scrollTo(0, 0);
  }
  $('crumb').addEventListener('click', function (e) {
    var a = e.target.closest('[data-go]'); if (!a) return;
    var g = a.dataset.go; if (g[0] === 'b') openBook(+g.slice(1), -1); else { var p = g.slice(1).split('/'); openBook(+p[0], +p[1]); }
  });
  $('prevH').onclick = function () { openHymn(state.id - 1); };
  $('nextH').onclick = function () { openHymn(state.id + 1); };
  document.addEventListener('keydown', function (e) {
    if (!$('pres').hidden || state.view !== 'vHymn' || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.key === 'ArrowLeft' && state.id < ALL.length - 1) openHymn(state.id + 1); else if (e.key === 'ArrowRight' && state.id > 0) openHymn(state.id - 1);
  });

  /* ---------- text for copy / print ---------- */
  function blockText(bl) {
    if (bl.n) return '(' + bl.n.replace(/^\(|\)$/g, '') + ')';
    if (bl.p) return ar(plain(bl.p));
    var t = ar(plain(bl[1].map(function (l) { return l.split('\t').join('\n'); }).join('\n')));
    return bl[0] === 'ق' ? 'القرار:\n' + t : t;
  }
  function hymnText(id, idxs, withTitle) {
    var hy = ALL[id].h, parts = [];
    if (withTitle) parts.push('«' + ar(hy[0]) + '»');
    hy[3].forEach(function (bl, i) { if (!idxs || idxs.indexOf(i) >= 0) parts.push(blockText(bl)); });
    return parts.join('\n\n');
  }
  function copy(t) {
    if (window.AndroidPrint && window.AndroidPrint.copy) { window.AndroidPrint.copy(t); toast('تم النسخ'); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).catch(function () {
      var ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (x) {} ta.remove();
    });
    toast('تم النسخ');
  }
  function share(t) {
    if (window.AndroidPrint && window.AndroidPrint.share) { window.AndroidPrint.share(t); return; }
    if (navigator.share) navigator.share({ text: t }).catch(function () {}); else copy(t);
  }
  function printHymn(id, idxs) {
    var x = ALL[id], hy = x.h, h = '<h2>' + esc(hy[0]) + '</h2><div class="pm">' + esc(H[x.b][0]) + (hy[1].length ? ' · ' + esc(hy[1].join(' · ')) : '') + '</div>';
    hy[3].forEach(function (bl, i) {
      if (idxs && idxs.indexOf(i) < 0) return;
      if (bl.n) { h += '<div class="pm">' + esc(bl.n) + '</div>'; return; }
      if (bl.p) { h += '<p class="pst">' + bl.p + '</p>'; return; }
      h += '<div class="pst' + (bl[0] === 'ق' ? ' ch' : '') + '">' + (bl[0] ? '<div class="plab">' + labName(bl[0]) + '</div>' : '') +
        bl[1].map(function (l) { var p = l.split('\t'); return p.length > 1 ? '<div class="pln"><span>' + ar(p[0]) + '</span><span>' + ar(p[1]) + '</span></div>' : '<div class="pln one">' + ar(p[0]) + '</div>'; }).join('') + '</div>';
    });
    h += '<div class="pby">' + APP + (CREDIT ? ' · ' + esc(CREDIT) : '') + '</div>';
    $('printArea').innerHTML = h;
    if (window.AndroidPrint && window.AndroidPrint.print) window.AndroidPrint.print(hy[0]); else window.print();
  }
  $('tCopy').onclick = function () { copy(hymnText(state.id, null, true)); };
  $('tShare').onclick = function () { share(hymnText(state.id, null, true)); };
  $('tPrint').onclick = function () { printHymn(state.id, null); };
  $('tPres').onclick = function () { openPres(state.id, 0); };

  /* ---------- selecting stanzas ---------- */
  $('hBody').addEventListener('click', function (e) {
    var el = e.target.closest('.st'); if (!el) return;
    var i = +el.dataset.i, k = state.sel.indexOf(i);
    if (k >= 0) { state.sel.splice(k, 1); el.classList.remove('sel'); } else { state.sel.push(i); el.classList.add('sel'); }
    state.sel.sort(function (a, b) { return a - b; }); updSel();
  });
  function clearSel() { state.sel = []; document.querySelectorAll('.st.sel').forEach(function (e) { e.classList.remove('sel'); }); updSel(); }
  function updSel() {
    var on = state.sel.length > 0;
    $('selBar').hidden = !on;
    if (on) $('selInfo').textContent = 'المحدد: ' + cnt(state.sel.length, 'مقطع', 'مقطعان', 'مقاطع', 'مقطعًا');
    $('hitBar').hidden = on || !(state.view === 'vHymn' && state.fromSearch && state.hits.length);
  }
  $('cpSel').onclick = function () { copy(hymnText(state.id, state.sel, false)); };
  $('cpSelT').onclick = function () { copy(hymnText(state.id, state.sel, true)); };
  $('prSel').onclick = function () { printHymn(state.id, state.sel); };
  $('shSel').onclick = function () { share(hymnText(state.id, state.sel, true)); };
  $('selClear').onclick = clearSel;

  /* ---------- search ---------- */
  var IDX = null;    // per hymn: normalised title and body
  function buildIdx() {
    IDX = ALL.map(function (x) {
      var body = plain(x.h[3].map(function (bl) { return bl.n ? '' : bl.p ? bl.p : bl[1].join('\n').replace(/\t/g, ' … '); }).join('\n'));
      return [norm(x.h[0]), norm(body), body];
    });
  }
  function terms(q) {
    var ph = [], rest = q.replace(/["«»“”]([^"«»“”]+)["«»“”]/g, function (_, p) { ph.push(norm(p).trim()); return ' '; });
    return ph.concat(norm(rest).split(/\s+/).filter(Boolean));
  }
  function wordRe(t) { return new RegExp('(^|[\\s،؛:.,!؟?«»()\\[\\]\\-])' + t.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&') + '(?=$|[\\s،؛:.,!؟?«»()\\[\\]\\-0-9])'); }
  var RES = [];
  function matches(n, ts) {
    var whole = $('wholeWord').checked;
    for (var k = 0; k < ts.length; k++) { if (whole ? !wordRe(ts[k]).test(n) : n.indexOf(ts[k]) < 0) return false; }
    return true;
  }
  var sAll = [], sFilter = -1, sShown = 0, PAGE = 40, scope = -1;
  function runSearch() {
    var q = $('q').value.trim();
    $('qClear').hidden = !q; store('q', q);
    $('sResults').innerHTML = ''; $('sBooks').innerHTML = ''; $('sMore').hidden = true;
    if (!q) { $('sStatus').innerHTML = 'اكتب كلمة أو جزءًا من عنوان الترنيمة.'; state.hits = []; sAll = []; return; }
    if (!IDX) buildIdx();
    var ts = terms(q); state.qn = ts; if (!ts.length) return;
    var tOnly = $('titlesOnly').checked, inTitle = [], inBody = [];
    for (var i = 0; i < ALL.length; i++) {
      if (scope >= 0 && ALL[i].b !== scope) continue;
      if (matches(IDX[i][0], ts)) inTitle.push(i);
      else if (!tOnly && matches(IDX[i][0] + '\n' + IDX[i][1], ts)) inBody.push(i);
    }
    sAll = inTitle.concat(inBody); state.nTitle = inTitle.length;
    var counts = {}, order = [];
    sAll.forEach(function (i) { var b = ALL[i].b; if (!(b in counts)) { counts[b] = 0; order.push(b); } counts[b]++; });
    order.sort(function (a, b) { return a - b; });
    sFilter = -1;
    if (order.length > 1) $('sBooks').innerHTML = '<button class="on" data-f="-1">الكل<small>' + ar(sAll.length) + '</small></button>' +
      order.map(function (b) { return '<button data-f="' + b + '">' + esc(H[b][1]) + '<small>' + ar(counts[b]) + '</small></button>'; }).join('');
    $('sStatus').innerHTML = '<b>' + cnt(sAll.length, 'ترنيمة', 'ترنيمتان', 'ترانيم', 'ترنيمة') + '</b>' + (inTitle.length && inBody.length ? ' · ' + ar(inTitle.length) + ' في العنوان' : '') +
      ' · في ' + (scope >= 0 ? esc(H[scope][0]) : 'كل الكتب');
    applyFilter();
  }
  function applyFilter() {
    state.hits = sFilter < 0 ? sAll.slice() : sAll.filter(function (i) { return ALL[i].b === sFilter; });
    $('sResults').innerHTML = state.hits.length ? '' : '<div class="empty">لا توجد نتائج</div>';
    sShown = 0; moreHits();
  }
  function snippet(i) {
    var lines = IDX[i][2].split('\n');
    for (var k = 0; k < lines.length; k++) { if (lines[k] && matchesAny(norm(lines[k]), state.qn)) return lines[k]; }
    return lines[0] || '';
  }
  function matchesAny(n, ts) { for (var k = 0; k < ts.length; k++) if (n.indexOf(ts[k]) >= 0) return true; return false; }
  function moreHits() {
    var f = document.createDocumentFragment(), end = Math.min(sShown + PAGE, state.hits.length);
    for (var k = sShown; k < end; k++) {
      var i = state.hits[k], x = ALL[i], el = document.createElement('div');
      el.className = 'hit k' + (x.b % 5); el.dataset.k = k;
      el.innerHTML = '<div class="h-ref">' + hl(x.h[0], state.qn) + '<small>' + esc(H[x.b][1]) + ' · ' + ar(x.n) + '</small></div><div class="h-txt">' + hl(snippet(i), state.qn) + '</div>';
      f.appendChild(el);
    }
    $('sResults').appendChild(f); sShown = end;
    $('sMore').hidden = sShown >= state.hits.length;
  }
  // highlight the search terms in text that keeps its tashkeel (and <b>/<sup> tags)
  function hl(text, ts) {
    var toks = String(text).split(/(<\/?(?:b|sup)>)/), chars = [], tagAt = {};
    toks.forEach(function (t) { if (/^<\/?(?:b|sup)>$/.test(t)) { (tagAt[chars.length] = tagAt[chars.length] || []).push(t); } else Array.from(t).forEach(function (c) { chars.push(c); }); });
    var marks = new Array(chars.length).fill(false);
    if (ts && ts.length) {
      var n = '', map = [];
      for (var c = 0; c < chars.length; c++) { var p = norm(chars[c]); for (var z = 0; z < p.length; z++) map.push(c); n += p; }
      ts.forEach(function (t) { var from = 0, i; while (t && (i = n.indexOf(t, from)) >= 0) { for (var a = map[i]; a <= map[i + t.length - 1]; a++) marks[a] = true; from = i + t.length; } });
      for (var k = 1; k < chars.length; k++) if (!marks[k] && marks[k - 1] && /[ً-ٰٟۖ-ۭـ]/.test(chars[k])) marks[k] = true;
    }
    var out = '', open = false;
    for (var j = 0; j <= chars.length; j++) {
      if (tagAt[j]) { if (open) { out += '</mark>'; open = false; } out += tagAt[j].join(''); }
      if (j === chars.length) break;
      if (marks[j] && !open) { out += '<mark>'; open = true; } else if (!marks[j] && open) { out += '</mark>'; open = false; }
      out += esc(ar(chars[j]));
    }
    return out + (open ? '</mark>' : '');
  }
  var timer;
  $('q').addEventListener('input', function () { if (state.view !== 'vSearch' && $('q').value.trim()) { clearSel(); show('vSearch'); push('#search'); } clearTimeout(timer); timer = setTimeout(runSearch, 250); });
  $('q').addEventListener('keydown', function (e) { if (e.key === 'Enter') { clearTimeout(timer); if (state.view !== 'vSearch') { show('vSearch'); push('#search'); } runSearch(); $('q').blur(); } });
  $('qClear').onclick = function () { $('q').value = ''; runSearch(); $('q').focus(); };
  $('wholeWord').onchange = runSearch; $('titlesOnly').onchange = runSearch;
  $('scopeSel').innerHTML += H.map(function (bk, b) { return '<option value="' + b + '">' + esc(bk[1]) + '</option>'; }).join('');
  $('scopeSel').onchange = function () { scope = +this.value; if ($('q').value.trim()) { if (state.view !== 'vSearch') openSearch(); runSearch(); } };
  $('optBtn').onclick = function () { var p = $('optPanel'); p.hidden = !p.hidden; this.classList.toggle('on', !p.hidden); };
  $('sBooks').addEventListener('click', function (e) {
    var t = e.target.closest('[data-f]'); if (!t) return;
    sFilter = +t.dataset.f; document.querySelectorAll('#sBooks button').forEach(function (x) { x.classList.toggle('on', x === t); });
    applyFilter();
  });
  $('sMore').onclick = moreHits;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { if (e[0].isIntersecting && !$('sMore').hidden) moreHits(); }, { rootMargin: '500px' }).observe($('sMore'));
  $('sResults').addEventListener('click', function (e) { var h = e.target.closest('.hit'); if (h) openHit(+h.dataset.k); });
  var searchScroll = 0;
  function openHit(k) {
    if (k < 0 || k >= state.hits.length) return;
    if (state.view === 'vSearch') searchScroll = window.scrollY;
    state.hitPos = k; state.fromSearch = true;
    openHymn(state.hits[k], false, true);
    $('hitPos').textContent = ar(k + 1) + ' من ' + ar(state.hits.length);
    $('hitBar').hidden = false;
  }
  $('hitNext').onclick = function () { openHit(state.hitPos + 1); };
  $('hitPrev').onclick = function () { openHit(state.hitPos - 1); };
  $('hitBack').onclick = function () { openSearch(); setTimeout(function () { window.scrollTo(0, searchScroll); }, 20); };
  $('hitClose').onclick = function () { state.fromSearch = false; $('hitBar').hidden = true; openHymn(state.id, true); };
  function openSearch(noPush) {
    clearSel(); show('vSearch'); if (!noPush) push('#search');
    if (!state.hits.length && !$('q').value) { var last = store('q'); if (last) $('q').value = last; runSearch(); }
  }

  /* ---------- picker (books & sections) ---------- */
  function openPicker() {
    $('pickBody').innerHTML = H.map(function (bk, b) {
      return '<div class="pk-book"><b>' + esc(bk[0]) + '</b><div class="pk-secs">' +
        bk[2].map(function (s, i) { return '<button data-b="' + b + '" data-s="' + i + '">' + (s[4] && s[4][0] ? '<img loading="lazy" src="' + img(s[4][0]) + '" alt="">' : '') + esc(s[0] || bk[1]) + '<small>' + ar(s[3].length) + '</small></button>'; }).join('') + '</div></div>';
    }).join('');
    $('picker').hidden = false;
  }
  $('pickBody').addEventListener('click', function (e) { var t = e.target.closest('[data-s]'); if (t) { $('picker').hidden = true; openBook(+t.dataset.b, +t.dataset.s); } });
  $('pickClose').onclick = function () { $('picker').hidden = true; };
  $('picker').addEventListener('click', function (e) { if (e.target === $('picker')) $('picker').hidden = true; });
  $('btnIndex').onclick = function () { openIndex(); };
  $('btnSecs').onclick = openPicker;
  $('where').onclick = openPicker;

  /* ---------- presentation mode ---------- */
  var P = { id: -1, slides: [], i: 0, scale: parseFloat(store('pscale')) || 1, chorus: store('pchorus') !== '0', theme: store('ptheme') || '' };
  function buildSlides(id) {
    var hy = ALL[id].h, sl = [], chorus = null;
    hy[3].forEach(function (bl) { if (!bl.n && !bl.p && bl[0] === 'ق' && !chorus) chorus = bl; });
    sl.push({ title: true });
    var lastWasChorus = false;
    hy[3].forEach(function (bl, i) {
      if (bl.n) return;
      if (bl.p) { sl.push({ p: bl.p }); return; }
      if (bl[1].length > 8) {         // split very long stanzas in two
        var half = Math.ceil(bl[1].length / 2);
        sl.push({ lab: bl[0], lines: bl[1].slice(0, half) }); sl.push({ lab: '', lines: bl[1].slice(half), cont: true });
      } else sl.push({ lab: bl[0], lines: bl[1] });
      var isCh = bl[0] === 'ق';
      var nxt = hy[3][i + 1];
      if (P.chorus && chorus && !isCh && bl[0] && !(nxt && !nxt.n && !nxt.p && nxt[0] === 'ق')) sl.push({ lab: 'ق', lines: chorus[1], rep: true });
      lastWasChorus = isCh;
    });
    return sl;
  }
  function openPres(id, i) {
    P.id = id; P.slides = buildSlides(id); P.i = i || 0;
    $('pres').hidden = false; $('pres').className = 'pres ' + P.theme;
    $('pChorus').classList.toggle('on', P.chorus);
    $('pTitle').textContent = ALL[id].h[0];
    document.body.style.overflow = 'hidden';
    renderSlide(); poke();
    if (!noFull && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(function () {});
  }
  var noFull = false;
  function closePres(fromRoute) {
    if ($('pres').hidden) return;
    $('pres').hidden = true; document.body.style.overflow = '';
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
  }
  function renderSlide() {
    var s = P.slides[P.i], hy = ALL[P.id].h, el = $('pSlide'), h = '';
    el.className = 'p-slide';
    if (s.title) {
      h = '<div class="p-ttl">' + esc(hy[0]) + '</div>' + (hy[1].length ? '<div class="p-tune">♪ ' + esc(hy[1].join(' · ')) + '</div>' : '');
    } else if (s.p) {
      h = ar(s.p);
    } else {
      h = (s.lab ? '<div class="p-lab">' + labName(s.lab) + '</div>' : '') +
        s.lines.map(function (l) { var p = l.split('\t'); return '<span class="pl"><span class="pa">' + ar(p[0]) + '</span>' + (p[1] ? '<span class="pb">' + ar(p[1]) + '</span>' : '') + '</span>'; }).join('');
    }
    el.innerHTML = h;
    $('pCount').textContent = ar(P.i + 1) + ' من ' + ar(P.slides.length);
    fit();
  }
  function fit() {
    var st = $('pStage'), el = $('pSlide');
    var W = st.clientWidth * 0.94, Hh = st.clientHeight * 0.94, s = P.slides[P.i];
    var cap = Math.min(W / 9, Hh / 4) * P.scale * (s.title ? 1.3 : 1);
    function best(two) {
      el.classList.toggle('two', two);
      var lo = 8, hi = cap;
      for (var k = 0; k < 14; k++) {
        var mid = (lo + hi) / 2; el.style.fontSize = mid + 'px';
        if (el.scrollWidth <= W && el.scrollHeight <= Hh) lo = mid; else hi = mid;
      }
      return lo;
    }
    var one = best(false), two = s.title || s.p ? 0 : best(true);
    var useTwo = two > one * 1.15;          // both hemistichs on one line unless stacking is clearly bigger
    el.classList.toggle('two', useTwo);
    el.style.fontSize = (useTwo ? two : one) + 'px';
  }
  function go(d) { var n = P.i + d; if (n < 0 || n >= P.slides.length) return; P.i = n; renderSlide(); }
  $('pNext').onclick = function (e) { e.stopPropagation(); go(1); };
  $('pPrev').onclick = function (e) { e.stopPropagation(); go(-1); };
  $('pBigger').onclick = function (e) { e.stopPropagation(); P.scale = Math.min(2.2, P.scale * 1.1); store('pscale', P.scale); fit(); };
  $('pSmaller').onclick = function (e) { e.stopPropagation(); P.scale = Math.max(0.5, P.scale / 1.1); store('pscale', P.scale); fit(); };
  $('pChorus').onclick = function (e) {
    e.stopPropagation(); P.chorus = !P.chorus; store('pchorus', P.chorus ? '1' : '0'); this.classList.toggle('on', P.chorus);
    var keep = P.i; P.slides = buildSlides(P.id); P.i = Math.min(keep, P.slides.length - 1); renderSlide();
  };
  $('pTheme').onclick = function (e) {
    e.stopPropagation(); var order = ['', 'black', 'light']; P.theme = order[(order.indexOf(P.theme) + 1) % 3]; store('ptheme', P.theme);
    $('pres').className = 'pres ' + P.theme;
  };
  $('pFull').onclick = function (e) {
    e.stopPropagation();
    if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {});
  };
  $('pExit').onclick = function (e) { e.stopPropagation(); closePres(); };
  $('pStage').addEventListener('click', function (e) {
    var r = $('pStage').getBoundingClientRect();
    if (e.clientX < r.left + r.width / 2) go(1); else go(-1);      // RTL: left half = next
  });
  var tx = null;
  $('pres').addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
  $('pres').addEventListener('touchend', function (e) {
    if (tx === null) return; var dx = e.changedTouches[0].clientX - tx; tx = null;
    if (Math.abs(dx) > 50) { go(dx > 0 ? 1 : -1); e.preventDefault(); }
  });
  document.addEventListener('keydown', function (e) {
    if ($('pres').hidden) return;
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'PageDown' || k === ' ' || k === 'Enter' || k === 'ArrowDown') { go(1); e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'PageUp' || k === 'ArrowUp' || k === 'Backspace') { go(-1); e.preventDefault(); }
    else if (k === 'Home') { P.i = 0; renderSlide(); } else if (k === 'End') { P.i = P.slides.length - 1; renderSlide(); }
    else if (k === 'Escape') closePres();
    else if (k === '+' || k === '=') $('pBigger').click(); else if (k === '-') $('pSmaller').click();
    else if (k === 'n' || k === 'N') { if (P.id < ALL.length - 1) openPres(P.id + 1, 0); }
    poke();
  });
  var idleT;
  function poke() { $('pres').classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(function () { $('pres').classList.add('idle'); }, 3000); }
  $('pres').addEventListener('mousemove', poke);
  window.addEventListener('resize', function () { if (!$('pres').hidden) fit(); });
  document.addEventListener('fullscreenchange', function () { if (!$('pres').hidden) setTimeout(fit, 50); });

  /* ---------- font size: as large as the page allows, then − / + ---------- */
  var adj = parseFloat(store('fsAdj')) || 0;
  function setFsVar(pt) { document.documentElement.style.setProperty('--fs', pt + 'pt'); }
  // true when no line sticks out of the hymn box on either side (a centred grid can overflow both ways)
  function fitsIn(body) {
    var br = body.getBoundingClientRect(), cs = getComputedStyle(body);
    var left = br.left + parseFloat(cs.paddingLeft) - 1, right = br.right - parseFloat(cs.paddingRight) + 1;
    var els = body.querySelectorAll('.ln > span');
    for (var i = 0; i < els.length; i++) { var r = els[i].getBoundingClientRect(); if (r.width && (r.left < left || r.right > right)) return false; }
    return body.scrollWidth <= body.clientWidth + 1;
  }
  function fitText() {
    var body = $('hBody'); if (state.view !== 'vHymn' && body.offsetParent === null && !body.children.length) return;
    var lo = 8, hi = 40, fit = state.base || 18;
    if (body.offsetWidth) {
      body.classList.add('measure');
      for (var k = 0; k < 9; k++) {            // largest size whose lines still fit the page width
        var mid = (lo + hi) / 2; setFsVar(mid);
        if (fitsIn(body)) lo = mid; else hi = mid;
      }
      fit = Math.min(lo, 28);
      body.classList.remove('measure');
    }
    var pt = Math.max(8, Math.floor(fit * 0.98 + adj));
    setFsVar(pt); $('fsVal').textContent = pt; $('fsVal').title = 'حجم الخط: ' + pt;
  }
  $('fsUp').onclick = function () { adj += 1; store('fsAdj', adj); fitText(); };
  $('fsDown').onclick = function () { adj -= 1; store('fsAdj', adj); fitText(); };
  if (document.fonts) { document.fonts.ready.then(function () { if (state.view === 'vHymn') fitText(); }); document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', function () { if (state.view === 'vHymn') fitText(); }); }
  window.addEventListener('resize', function () { clearTimeout(fitText.t); fitText.t = setTimeout(function () { if (state.view === 'vHymn') fitText(); }, 150); });

  /* ---------- PowerPoint: one slide per stanza, chorus repeated ---------- */
  function pptLines(lines) {
    // returns runs for pptxgenjs from our small HTML lines
    var runs = [];
    lines.forEach(function (l, li) {
      var halves = l.split('\t');
      halves.forEach(function (hv, hi) {
        var toks = hv.split(/(<\/?(?:b|sup)>)/), b = false, s = false;
        toks.forEach(function (t) {
          if (t === '<b>') b = true; else if (t === '</b>') b = false; else if (t === '<sup>') s = true; else if (t === '</sup>') s = false;
          else if (t) runs.push({ text: ar(t), options: { bold: b, superscript: s } });
        });
        if (hi < halves.length - 1) runs.push({ text: '\u2003\u2003', options: {} });
      });
      if (li < lines.length - 1) runs[runs.length - 1].options.breakLine = true;
    });
    return runs;
  }
  function pptSize(lines) {
    var longest = 0;
    lines.forEach(function (l) { var n = plain(l).replace(/\t/, '    ').replace(/[ً-ٰٟۖ-ۭـ]/g, '').length; if (n > longest) longest = n; });
    var byW = 12.2 * 72 / (0.36 * Math.max(longest, 8)), byH = 6.1 * 72 / (1.45 * Math.max(lines.length, 1));
    return Math.max(18, Math.min(60, Math.floor(Math.min(byW, byH))));
  }
  function makePpt(id) {
    if (!window.PptxGenJS) { toast('جارٍ التحميل… حاول مرة أخرى'); return; }
    var x = ALL[id], hy = x.h, bk = H[x.b], sec = bk[2][x.s], bimg = (sec[4] && sec[4][0]) || bk[4];
    var pptx = new PptxGenJS(); pptx.layout = 'LAYOUT_WIDE'; pptx.rtlMode = true; pptx.title = plain(hy[0]);
    var FONT = 'Arabic Typesetting', BG = '0B1A36';
    // title slide
    var s0 = pptx.addSlide(); s0.background = { color: BG };
    if (bimg) s0.addImage({ path: img(bimg), x: 0, y: 0, w: 13.333, h: 7.5, sizing: { type: 'cover', w: 13.333, h: 7.5 }, transparency: 55 });
    s0.addShape(pptx.ShapeType.rect, { x: 0, y: 2.3, w: 13.333, h: 2.9, fill: { color: BG, transparency: 25 } });
    s0.addText(plain(hy[0]), { x: 0.5, y: 2.4, w: 12.33, h: 1.9, fontFace: 'PT Bold Heading', fontSize: 54, bold: true, color: 'FFD77A', align: 'center', valign: 'middle', rtlMode: true });
    s0.addText(bk[0] + (sec[0] ? ' · ' + sec[0] : ''), { x: 0.5, y: 4.25, w: 12.33, h: 0.8, fontFace: FONT, fontSize: 24, color: 'E8EEFC', align: 'center', rtlMode: true });
    // stanza slides
    var chorus = null;
    hy[3].forEach(function (bl) { if (!bl.n && !bl.p && bl[0] === 'ق' && !chorus) chorus = bl; });
    function slide(lines, label, isChorus) {
      var s = pptx.addSlide(); s.background = { color: BG };
      s.addText(plain(hy[0]), { x: 0.4, y: 0.15, w: 12.5, h: 0.5, fontFace: FONT, fontSize: 16, color: '8FA6CF', align: 'right', rtlMode: true });
      if (label) s.addText(label, { x: 5.67, y: 0.65, w: 2, h: 0.5, fontFace: 'Sakkal Majalla', fontSize: 18, color: isChorus ? 'FFD77A' : 'CFE0FF', align: 'center', rtlMode: true });
      s.addText(pptLines(lines), { x: 0.4, y: 1.15, w: 12.53, h: 6.0, fontFace: FONT, fontSize: pptSize(lines), color: isChorus ? 'FFE7A8' : 'FFFFFF', align: 'center', valign: 'middle', rtlMode: true, lineSpacingMultiple: 1.05 });
    }
    hy[3].forEach(function (bl, i) {
      if (bl.n) return;
      if (bl.p) { slide([bl.p], '', false); return; }
      var isCh = bl[0] === 'ق';
      slide(bl[1], isCh ? 'القرار' : (bl[0] ? ar(bl[0]) : ''), isCh);
      var nxt = hy[3][i + 1];
      if (chorus && !isCh && bl[0] && !(nxt && !nxt.n && !nxt.p && nxt[0] === 'ق')) slide(chorus[1], 'القرار', true);
    });
    var name = plain(hy[0]).replace(/[\\/:*?"<>|()\[\]]/g, '').trim().slice(0, 60) + '.pptx';
    if (window.AndroidPrint && window.AndroidPrint.saveFile) {
      pptx.write({ outputType: 'base64' }).then(function (b64) { window.AndroidPrint.saveFile(name, b64, 'application/vnd.openxmlformats-officedocument.presentationml.presentation'); });
    } else pptx.writeFile({ fileName: name }).then(function () { toast('تم حفظ ملف الباوربوينت'); }, function (e) { toast('تعذّر إنشاء الملف'); console.error(e); });
  }
  $('tPpt').onclick = function () { makePpt(state.id); };

  /* ---------- theme ---------- */
  function setTheme(d) {
    document.documentElement.classList.toggle('dark', d); $('themeBtn').textContent = d ? '☀' : '☾'; $('themeBtn').title = d ? 'الوضع النهاري' : 'الوضع الليلي'; store('dark', d ? '1' : '0');
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = d ? '#0b1a36' : '#123a7a';
  }
  $('themeBtn').onclick = function () { setTheme(!document.documentElement.classList.contains('dark')); };
  $('stack').onchange = function () { document.documentElement.classList.toggle('stack', this.checked); store('stack', this.checked ? '1' : '0'); };

  /* ---------- start ---------- */
  
  setTheme(store('dark') === '1');
  $('stack').checked = store('stack') === '1'; document.documentElement.classList.toggle('stack', $('stack').checked);
  route();
  setTimeout(function () { if (!IDX) buildIdx(); }, 1500);
})();
