/* ترانيم – extras for the Android app only: floating full-screen button (keeps the screen on),
   more font options, and pinch-to-zoom. Not used on the website. */
(function () {
  'use strict';
  var A = window.AndroidPrint || {};
  var root = document.documentElement;
  var $ = function (id) { return document.getElementById(id); };
  function get(k, d) { try { var v = localStorage.getItem('hy.apk.' + k); return v === null ? d : v; } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem('hy.apk.' + k, v); } catch (e) { } }
  var AD = '٠١٢٣٤٥٦٧٨٩';
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return AD[d]; }); }

  /* ---------- keep the screen on / full screen (native) ---------- */
  var fs = false;
  function presOpen() { var p = $('pres'); return p && !p.hidden; }
  function awake() { if (A.keepAwake) A.keepAwake(fs || presOpen()); }
  function setFs(on) {
    fs = !!on; root.classList.toggle('apk-fs', fs);
    if (A.setFullscreen) A.setFullscreen(fs);
    awake();
    fsBtn.innerHTML = fs ? ICON_OUT : ICON_IN;
    fsBtn.title = fs ? 'الخروج من ملء الشاشة' : 'ملء الشاشة';
    setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 120);
  }
  window.apkExitFs = function () { if (fs) { setFs(false); return true; } if (!panel.hidden) { panel.hidden = true; return true; } return false; };
  window.apkFsState = function () { return fs; };

  /* ---------- floating buttons ---------- */
  var ICON_IN = '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  var ICON_OUT = '<svg viewBox="0 0 24 24"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
  var fab = document.createElement('div'); fab.className = 'apk-fab';
  var fsBtn = document.createElement('button'); fsBtn.innerHTML = ICON_IN; fsBtn.title = 'ملء الشاشة'; fsBtn.setAttribute('aria-label', 'ملء الشاشة');
  var fontBtn = document.createElement('button'); fontBtn.textContent = 'Aa'; fontBtn.title = 'إعدادات الخط'; fontBtn.setAttribute('aria-label', 'إعدادات الخط');
  var ICON_ROT = '<svg viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M2 12a8 8 0 0 1 3-6M22 12a8 8 0 0 1-3 6M3 4l2 2-2.5 1.2M21 20l-2-2 2.5-1.2"/></svg>';
  var rotBtn = document.createElement('button'); rotBtn.className = 'apk-rot'; rotBtn.innerHTML = ICON_ROT; rotBtn.title = 'تدوير الشاشة (اضغط مطولاً للتدوير التلقائي)'; rotBtn.setAttribute('aria-label', 'تدوير الشاشة');
  fab.appendChild(fsBtn); fab.appendChild(rotBtn); fab.appendChild(fontBtn); document.body.appendChild(fab);
  // rotation buttons also show during presentations
  var st = document.createElement('style');
  st.textContent = 'html.apk-pres .apk-fab{display:flex!important;z-index:120}html.apk-pres .apk-fab button:not(.apk-rot){display:none}' +
    '.apk-fab button.apk-rot.lock{box-shadow:0 0 0 2px #ffd77a,0 3px 10px rgba(0,0,0,.3)}';
  document.head.appendChild(st);
  var savedY = parseFloat(get('fabY', 'NaN')); if (!isNaN(savedY)) fab.style.bottom = Math.max(10, Math.min(window.innerHeight - 120, savedY)) + 'px';

  // drag the buttons up/down; a short tap is a click
  var drag = null, moved = false;
  fab.addEventListener('touchstart', function (e) { var t = e.touches[0]; drag = { y: t.clientY, b: parseFloat(getComputedStyle(fab).bottom) }; moved = false; }, { passive: true });
  fab.addEventListener('touchmove', function (e) {
    if (!drag) return; var dy = e.touches[0].clientY - drag.y;
    if (Math.abs(dy) > 8) moved = true;
    if (moved) { e.preventDefault(); fab.style.bottom = Math.max(10, Math.min(window.innerHeight - 120, drag.b - dy)) + 'px'; panel.style.bottom = fab.style.bottom; }
  }, { passive: false });
  fab.addEventListener('touchend', function () { if (moved) put('fabY', parseFloat(fab.style.bottom)); drag = null; setTimeout(function () { moved = false; }, 0); });
  fsBtn.addEventListener('click', function (e) { if (moved) return; e.stopPropagation(); setFs(!fs); });
  fontBtn.addEventListener('click', function (e) { if (moved) return; e.stopPropagation(); panel.hidden = !panel.hidden; panel.style.bottom = getComputedStyle(fab).bottom; sync(); });

  /* ---------- rotate the screen: tap = portrait/landscape, long press = automatic ---------- */
  var rot = get('rot', '');
  function setRot(m, tell) {
    rot = m; put('rot', m); rotBtn.classList.toggle('lock', !!m);
    if (A.setOrientation) A.setOrientation(m);
    if (tell) showTip(m === 'land' ? 'عرض أفقي' : m === 'port' ? 'عرض رأسي' : 'تدوير تلقائي');
    setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 400);
  }
  var lp = null, longDone = false;
  rotBtn.addEventListener('touchstart', function () { longDone = false; lp = setTimeout(function () { longDone = true; setRot('', true); }, 600); }, { passive: true });
  rotBtn.addEventListener('touchend', function () { clearTimeout(lp); });
  rotBtn.addEventListener('touchmove', function () { clearTimeout(lp); }, { passive: true });
  rotBtn.addEventListener('click', function (e) {
    e.stopPropagation(); if (moved || longDone) return;
    setRot(window.innerWidth > window.innerHeight ? 'port' : 'land', true);
  });

  /* ---------- font panel ---------- */
  var O = {
    fam: get('fam', ''), bold: get('bold', '0') === '1', lh: parseFloat(get('lh', '1.75')),
    sh: get('sh', '0') === '1'
  };
  var panel = document.createElement('div'); panel.className = 'apk-panel'; panel.hidden = true;
  panel.innerHTML =
    '<h4>إعدادات الخط <button data-x aria-label="إغلاق">✕</button></h4>' +
    '<div class="row">حجم الخط <b data-size></b> (أو باصبعين على الشاشة)</div>' +
    '<div class="seg"><button data-sz="-1">− تصغير</button><button data-sz="1">+ تكبير</button></div>' +
    '<div class="row">نوع الخط</div>' +
    '<div class="seg"><button data-fam="">الأصلي</button><button data-fam="amiri" class="f-amiri">أميري</button><button data-fam="naskh">نسخ</button><button data-fam="sys" class="f-sys">خط الجهاز</button></div>' +
    '<div class="row">سُمك الخط</div>' +
    '<div class="seg"><button data-bold="0">عادي</button><button data-bold="1">عريض</button><button data-sh="1">أوضح</button></div>' +
    '<div class="row">المسافة بين السطور</div>' +
    '<div class="seg"><button data-lh="1.45">ضيقة</button><button data-lh="1.75">عادية</button><button data-lh="2.1">واسعة</button><button data-lh="2.5">أوسع</button></div>' +
    '<button class="reset" data-reset>الرجوع للإعدادات الأصلية</button>';
  document.body.appendChild(panel);
  function apply() {
    ['amiri', 'naskh', 'sys'].forEach(function (f) { root.classList.toggle('apk-f-' + f, O.fam === f); });
    root.classList.toggle('apk-bold', O.bold);
    root.classList.toggle('apk-sh', O.sh);
    root.classList.toggle('apk-lh', O.lh !== 1.75); root.style.setProperty('--apk-lh', O.lh);
    put('fam', O.fam); put('bold', O.bold ? '1' : '0'); put('sh', O.sh ? '1' : '0'); put('lh', O.lh);
    refit(); sync();
  }
  function sync() {
    if (panel.hidden) return;
    var on = function (sel, yes) { var b = panel.querySelector(sel); if (b) b.classList.toggle('on', yes); };
    panel.querySelectorAll('[data-fam]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-fam') === O.fam); });
    on('[data-bold="0"]', !O.bold); on('[data-bold="1"]', O.bold); on('[data-sh]', O.sh);
    panel.querySelectorAll('[data-lh]').forEach(function (b) { b.classList.toggle('on', parseFloat(b.getAttribute('data-lh')) === O.lh); });
    var v = $('fsVal'); panel.querySelector('[data-size]').textContent = v && v.textContent ? ar(v.textContent) : '';
  }
  function refit() {      // the page re-measures the hymn after a font change
    setTimeout(function () { window.dispatchEvent(new Event('resize')); setTimeout(sync, 250); }, 30);
  }
  panel.addEventListener('click', function (e) {
    e.stopPropagation();
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-x')) { panel.hidden = true; return; }
    if (b.hasAttribute('data-sz')) { stepSize(+b.getAttribute('data-sz')); setTimeout(sync, 60); return; }
    if (b.hasAttribute('data-fam')) O.fam = b.getAttribute('data-fam');
    if (b.hasAttribute('data-bold')) O.bold = b.getAttribute('data-bold') === '1';
    if (b.hasAttribute('data-sh')) O.sh = !O.sh;
    if (b.hasAttribute('data-lh')) O.lh = parseFloat(b.getAttribute('data-lh'));
    if (b.hasAttribute('data-reset')) { O = { fam: '', bold: false, lh: 1.75, sh: false }; try { localStorage.setItem('hy.fsAdj', '0'); } catch (x) { } listZoom = 1; put('lz', 1); applyListZoom(); }
    apply();
    if (b.hasAttribute('data-reset')) location.reload();
  });
  document.addEventListener('click', function (e) { if (e.isTrusted && !panel.hidden && !panel.contains(e.target) && !fab.contains(e.target)) panel.hidden = true; });

  /* ---------- size steps: the hymn uses the page's own − / + ; the slides use A− / A+ ---------- */
  function view() { var v = ['vHymn', 'vBook', 'vSearch', 'vIndex']; for (var i = 0; i < v.length; i++) { var el = $(v[i]); if (el && !el.hidden) return v[i]; } return ''; }
  var listZoom = parseFloat(get('lz', '1')) || 1;
  function applyListZoom() { ['vIndex', 'vBook', 'vSearch'].forEach(function (id) { var el = $(id); if (el) el.style.zoom = listZoom === 1 ? '' : listZoom; }); }
  applyListZoom();
  var tip = document.createElement('div'); tip.className = 'apk-zoom'; document.body.appendChild(tip);
  function showTip(t) { tip.textContent = t; tip.classList.add('show'); clearTimeout(showTip.t); showTip.t = setTimeout(function () { tip.classList.remove('show'); }, 700); }
  function stepSize(d) {
    if (presOpen()) { var pb = $(d > 0 ? 'pBigger' : 'pSmaller'); if (pb) pb.click(); showTip(d > 0 ? 'A+' : 'A−'); return; }
    if (view() === 'vHymn') {
      var b = $(d > 0 ? 'fsUp' : 'fsDown'); if (b) b.click();
      var v = $('fsVal'); showTip('حجم الخط ' + ar(v && v.textContent || ''));
    } else {
      listZoom = Math.max(0.7, Math.min(2, Math.round((listZoom + d * 0.1) * 10) / 10)); put('lz', listZoom); applyListZoom();
      showTip(ar(Math.round(listZoom * 100)) + '٪');
    }
  }

  /* ---------- pinch with two fingers to make the text bigger or smaller ---------- */
  var pinch = null;
  function dist(t) { var dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY; return Math.sqrt(dx * dx + dy * dy); }
  document.addEventListener('touchstart', function (e) { if (e.touches.length === 2) pinch = { d: dist(e.touches) }; }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!pinch || e.touches.length !== 2) return;
    e.preventDefault();
    var r = dist(e.touches) / pinch.d, STEP = presOpen() ? 1.12 : 1.08;
    if (r > STEP) { stepSize(1); pinch.d = dist(e.touches); }
    else if (r < 1 / STEP) { stepSize(-1); pinch.d = dist(e.touches); }
  }, { passive: false });
  var pinched = false;
  document.addEventListener('touchstart', function (e) { if (e.touches.length === 2) pinched = true; else if (e.touches.length === 1 && !pinch) pinched = false; }, { capture: true, passive: true });
  // a pinch must not also count as a swipe to the next slide
  window.addEventListener('touchend', function (e) { if (e.touches.length < 2) pinch = null; if (pinched) { e.stopPropagation(); if (!e.touches.length) setTimeout(function () { pinched = false; }, 0); } }, { capture: true });

  /* ---------- presentation mode: hide the floating buttons, keep the screen on ---------- */
  var pres = $('pres');
  if (pres && window.MutationObserver) new MutationObserver(function () { root.classList.toggle('apk-pres', presOpen()); awake(); }).observe(pres, { attributes: true, attributeFilter: ['hidden'] });

  apply();
  if (rot) setRot(rot, false);
})();
