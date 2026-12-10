/* ==========================================================================
   کتاب «طرح‌های آزمایشی در علوم کشاورزی» — reader logic (Mobile & Perf Optimized v2.1)
   ========================================================================== */
(function () {
  'use strict';

  var BOOK = window.BOOK;
  if (!BOOK) {
    document.body.innerHTML = '<p style="padding:2rem;text-align:center">دادهٔ کتاب بارگذاری نشد. لطفاً صفحه را تازه‌سازی کنید.</p>';
    return;
  }

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- helpers ---------- */
  var FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  function fa(n) { return String(n).replace(/[0-9]/g, function (d) { return FA_DIGITS[+d]; }); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var isMobileViewport = function () { return window.innerWidth <= 1024; };

  /* ---------- view mode management state ---------- */
  var currentGlobalView = isMobileViewport() ? 'text' : 'split';
  try {
    var savedView = localStorage.getItem('book.viewMode');
    if (savedView && (savedView === 'split' || savedView === 'text' || savedView === 'scan')) {
      currentGlobalView = savedView;
    }
  } catch (e) {}
  document.body.className = 'mode-' + currentGlobalView;

  /* ---------- persian normalization for search ---------- */
  var PERSIAN_MAP = {
    'ي': 'ی', 'ى': 'ی', 'ك': 'ک', 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا',
    'ة': 'ه', 'ؤ': 'و', 'ئ': 'ی', 'ۀ': 'ه'
  };
  function normalizeWithMap(str) {
    var out = [], map = [];
    for (var i = 0; i < str.length; i++) {
      var ch = str[i];
      if (ch === '\u200c' || ch === '\u200f' || ch === '\u200e' || ch === '\u0640' || ch === '\ufeff') continue;
      if (/[\u064B-\u065F\u0670]/.test(ch)) continue;
      if (ch >= '۰' && ch <= '۹') ch = String(FA_DIGITS.indexOf(ch));
      ch = PERSIAN_MAP[ch] || ch;
      if (/\s/.test(ch)) {
        if (!out.length || out[out.length - 1] === ' ') continue;
        ch = ' ';
      }
      out.push(ch.toLowerCase());
      map.push(i);
    }
    return { text: out.join(''), map: map };
  }
  function norm(str) { return normalizeWithMap(str).text; }
  function stripTags(s) {
    return String(s || '')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\u200e|\u200f|\u200c/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function imgName(i) { return 'assets/img/pages/p' + ('00' + i).slice(-3) + '.jpg'; }

  var pages = [];
  (function () {
    var byI = {};
    BOOK.pages.forEach(function (pg) { byI[pg.i] = pg; });
    var last = BOOK.pages[BOOK.pages.length - 1].i;
    for (var i = 1; i <= last; i++) {
      pages.push(byI[i] || { n: i - 13, i: i, img: imgName(i), hv: false, fz: false, b: [], gap: true });
    }
  })();

  function pageLabel(n) {
    if (n > 0) return 'صفحهٔ ' + fa(n);
    if (n === 0) return 'صفحهٔ آغازین بخش';
    return 'برگ ' + fa(n + 13) + ' (پیش از متن)';
  }

  // find part subtitles
  var subAfter = {};
  pages.forEach(function (pg) {
    for (var i = 0; i < pg.b.length; i++) {
      var b = pg.b[i];
      if (b.t === 'h' && b.l === 1 && b.id) {
        for (var j = i + 1; j < Math.min(pg.b.length, i + 4); j++) {
          if (pg.b[j].t === 'h' && pg.b[j].l === 15) { subAfter[b.id] = pg.b[j].x; break; }
          if (pg.b[j].t === 'h') break;
        }
      }
    }
  });

  /* running header, the way the book prints it at the head of every page */
  var secMeta = {};
  BOOK.sections.forEach(function (s) { secMeta[s.id] = s; });
  var running = {};
  (function () {
    var part = '', psub = '';
    pages.forEach(function (pg) {
      pg.b.forEach(function (b) {
        if (b.t === 'h' && b.id && secMeta[b.id]) {
          var m = secMeta[b.id];
          if (m.l === 1) { part = m.t; psub = subAfter[m.id] || ''; }
        }
      });
      running[pg.i] = part ? part + (psub ? ' — ' + psub : '') : '';
    });
  })();

  /* ---------- lightweight metadata, search index & lazy DOM shell ---------- */
  var bookEl = $('#book');
  var frag = document.createDocumentFragment();
  var pageSections = {};    // pg.i -> section element
  var hydratedPages = {};   // pg.i -> boolean
  var sectionPageMap = {};  // sectionId -> pg.i
  var searchIndex = [];
  var currentSection = null;
  var wordCount = 0, figCount = 0;

  // hero
  var hero = document.createElement('div');
  hero.className = 'hero';
  hero.innerHTML =
    '<div class="hero-cover"><img src="' + imgName(1) + '" alt="جلد کتاب" width="1200" height="1617" decoding="async"></div>' +
    '<div class="kicker">دانشگاه تهران · مؤسسة انتشارات</div>' +
    '<h1>' + esc(BOOK.meta.title) + '</h1>' +
    '<p class="author">' + esc(BOOK.meta.author) + '</p>' +
    '<p class="pub">' + esc(BOOK.meta.publisher) + ' — ویراست سوم · چاپ پنجم</p>' +
    '<div class="chips">' +
    '<span class="chip"><b>' + fa(pages.length) + '</b> برگ کتاب</span>' +
    '<span class="chip"><b>' + fa(BOOK.sections.filter(function (s) {
      return s.l === 1 && s.t.indexOf('ضمائم') === -1;
    }).length) + '</b> بخش + ضمائم</span>' +
    '<span class="chip"><b>' + fa(BOOK.sections.length) + '</b> سرفصل</span>' +
    '<span class="chip">نمایش هوشمند متن و اسکرین‌شات اصلی</span>' +
    '</div>';
  frag.appendChild(hero);

  var curSecTitle = '';

  pages.forEach(function (pg) {
    var hasContent = pg.b && pg.b.length > 0;
    var kind = hasContent ? currentGlobalView : 'scan';
    var label = pageLabel(pg.n);

    var sec = document.createElement('section');
    sec.className = 'page view-' + kind;
    sec.id = 'pg' + pg.i;
    sec.setAttribute('data-kind', kind);
    sec.setAttribute('data-pg-i', pg.i);
    sec.setAttribute('data-has-content', hasContent ? '1' : '0');

    // Page Header / Running Head
    var mark = document.createElement('div');
    mark.className = 'pg-mark';
    mark.id = 'p' + pg.i;
    mark.innerHTML =
      (running[pg.i] ? '<span class="run">' + esc(running[pg.i]) + '</span>' : '') +
      '<span class="n">' + esc(label) + '</span>' +
      (hasContent ?
        '<div class="pg-actions">' +
          '<button type="button" class="btn-pg-view' + (kind === 'split' ? ' active' : '') + '" data-pg="' + pg.i + '" data-mode="split" title="نمایش متن و اسکن کنار هم">متن + اسکن</button>' +
          '<button type="button" class="btn-pg-view' + (kind === 'text' ? ' active' : '') + '" data-pg="' + pg.i + '" data-mode="text" title="نمایش فقط متن">متن</button>' +
          '<button type="button" class="btn-pg-view' + (kind === 'scan' ? ' active' : '') + '" data-pg="' + pg.i + '" data-mode="scan" title="نمایش فقط اسکن کتاب">اسکن</button>' +
          '<button type="button" class="btn-pg-zoom" data-pg="' + pg.i + '" title="بزرگ‌نمایی اسکن صفحه">🔍</button>' +
        '</div>' : '');
    sec.appendChild(mark);

    // Build lightweight anchors & pure-data search index (NO heavy DOM creation!)
    pg.b.forEach(function (b) {
      if (b.t === 'h' && b.l !== 15 && b.id) {
        sectionPageMap[b.id] = pg.i;
        var anchor = document.createElement('span');
        anchor.className = 'sec-anchor';
        anchor.id = b.id;
        anchor.setAttribute('data-sec', b.id);
        sec.appendChild(anchor);
        if (secMeta[b.id]) curSecTitle = secMeta[b.id].t;
      }
      if (b.t === 'i') {
        figCount++;
      }

      var rawTxt = '';
      if (b.t === 'f' && Array.isArray(b.x)) {
        rawTxt = b.x.map(stripTags).join(' ');
      } else if (b.t === 'i') {
        rawTxt = b.cap || '';
      } else {
        rawTxt = stripTags(b.x);
      }
      if (rawTxt) {
        if (b.t !== 'h') wordCount += rawTxt.split(/\s+/).filter(Boolean).length;
        searchIndex.push({
          page: pg.i,
          pn: pg.n,
          img: pg.img || '',
          label: label,
          text: rawTxt,
          ntext: norm(rawTxt),
          sec: curSecTitle || running[pg.i] || 'پیش از متن'
        });
      }
    });

    var placeholder = document.createElement('div');
    placeholder.className = 'page-placeholder';
    placeholder.textContent = 'در حال آماده‌سازی ' + label + '…';
    sec.appendChild(placeholder);

    pageSections[pg.i] = sec;
    frag.appendChild(sec);
  });

  bookEl.appendChild(frag);

  /* ---------- Lazy Page Hydration + Per-Page KaTeX Rendering ---------- */
  function renderKatexOn(el) {
    if (!window.renderMathInElement || !el) return;
    var txt = el.textContent || '';
    if (txt.indexOf('$') === -1 && txt.indexOf('\\(') === -1 && txt.indexOf('\\[') === -1) return;
    try {
      window.renderMathInElement(el, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false },
          { left: '\\(', right: '\\)', display: false },
          { left: '\\[', right: '\\]', display: true }
        ],
        ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'option'],
        throwOnError: false
      });
    } catch (err) {
      // ignore katex render edge error
    }
  }

  function hydratePage(pgIndex) {
    if (hydratedPages[pgIndex]) return;
    var pg = pages[pgIndex - 1];
    var sec = pageSections[pgIndex];
    if (!pg || !sec) return;
    hydratedPages[pgIndex] = true;

    var label = pageLabel(pg.n);
    var cols = document.createElement('div');
    cols.className = 'page-cols';

    // 1) Text Layer (HTML)
    var layer = document.createElement('div');
    layer.className = 'txtlayer';

    var groupedBlocks = [];
    var lGroup = null;
    pg.b.forEach(function (b) {
      if (b.t === 'l') {
        if (!lGroup) lGroup = { t: 'l_group', lines: [] };
        lGroup.lines.push(b.x);
      } else {
        if (lGroup) { groupedBlocks.push(lGroup); lGroup = null; }
        groupedBlocks.push(b);
      }
    });
    if (lGroup) groupedBlocks.push(lGroup);

    groupedBlocks.forEach(function (b, bi) {
      var el = null;
      if (b.t === 'h') {
        if (b.l === 1) {
          el = document.createElement('h1');
          el.className = 'part page-heading';
          el.innerHTML = b.x;
        } else if (b.l === 15) {
          el = document.createElement('p');
          el.className = 'part-sub';
          el.textContent = b.x;
        } else if (b.l === 2) {
          el = document.createElement('h2');
          el.className = 'sec page-heading';
          el.innerHTML = b.x;
        } else {
          el = document.createElement('h3');
          el.className = 'sub page-heading';
          el.innerHTML = b.x;
        }
        if (b.l !== 15 && b.id) {
          // remove placeholder anchor so real heading owns the ID
          var oldAnchor = sec.querySelector('.sec-anchor[data-sec="' + b.id + '"]');
          if (oldAnchor) oldAnchor.remove();
          el.id = b.id;
          el.setAttribute('data-sec', b.id);
        }
      } else if (b.t === 'p' || b.t === 'x') {
        el = document.createElement('p');
        if (b.t === 'x') el.className = 'strong';
        el.innerHTML = b.x;
      } else if (b.t === 'c') {
        el = document.createElement('div');
        el.className = 'cap';
        el.innerHTML = b.x;
      } else if (b.t === 'q') {
        el = document.createElement('pre');
        el.innerHTML = b.x;
      } else if (b.t === 'tb') {
        el = document.createElement('div');
        el.className = 'tbl-wrap';
        var tblHtml = b.x;
        if (tblHtml.indexOf('<th') === -1 && tblHtml.indexOf('<tr>') !== -1) {
          tblHtml = tblHtml.replace(/<tr>([\s\S]*?)<\/tr>/, function (m0, r0) {
            return '<thead><tr>' + r0.replace(/<td\b([^>]*)>/gi, '<th$1>').replace(/<\/td>/gi, '</th>') + '</tr></thead>';
          });
        }
        el.innerHTML = tblHtml;
      } else if (b.t === 'i') {
        el = document.createElement('figure');
        el.className = 'figure';
        var figImg = document.createElement('img');
        figImg.src = b.s;
        figImg.loading = 'lazy';
        figImg.decoding = 'async';
        figImg.alt = b.cap || 'شکل کتاب';
        figImg.addEventListener('click', function () {
          openLightbox(b.s, b.cap || 'شکل کتاب', pg.i);
        });
        el.appendChild(figImg);
        if (b.cap) {
          var fc = document.createElement('figcaption');
          fc.className = 'fcap';
          fc.textContent = b.cap;
          el.appendChild(fc);
        }
      } else if (b.t === 'eq') {
        el = document.createElement('div');
        el.className = 'eq';
        el.innerHTML = b.x;
      } else if (b.t === 'side') {
        el = document.createElement('div');
        el.className = 'side-calc-wrap';
        el.innerHTML = b.x;
      } else if (b.t === 'l_group') {
        el = document.createElement('div');
        el.className = 'math-block';
        el.setAttribute('dir', 'ltr');
        var rows = b.lines.map(function (lx) {
          var clean = lx.replace(/\u200e\s*\)\s*\u200e/g, ')').replace(/\u200e\s*\(\s*\u200e/g, '(');
          return '<div class="eq-row">' + clean + '</div>';
        }).join('');
        el.innerHTML = rows;
      } else if (b.t === 'f') {
        el = document.createElement('div');
        el.className = 'footnotes';
        var fnRows = b.x.map(function (t) { return '<div>' + t + '</div>'; }).join('');
        el.innerHTML = '<div class="fn-h">پانویس صفحه</div>' + fnRows;
      }

      if (!el) return;
      if (b.t !== 'h') el.setAttribute('data-bi', bi);
      layer.appendChild(el);
    });

    cols.appendChild(layer);

    // 2) Facsimile / Book Screenshot Layer
    if (pg.img) {
      var fig = document.createElement('figure');
      fig.className = 'facade';
      var im = document.createElement('img');
      im.src = pg.img;
      im.loading = 'lazy';
      im.decoding = 'async';
      im.width = 1200;
      im.height = 1697;
      im.alt = 'اسکرین‌شات ' + label + ' از کتاب';
      im.addEventListener('click', function () {
        openLightbox(pg.img, label + ' — اسکرین‌شات صفحهٔ کتاب', pg.i);
      });
      fig.appendChild(im);
      var cap = document.createElement('figcaption');
      cap.innerHTML = '<span>' + esc(label) + ' — اسکرین‌شات اصلی کتاب</span>' +
        '<button type="button" class="btn-zoom-mini" title="بزرگ‌نمایی اسکرین‌شات">🔍 بزرگ‌نمایی</button>';
      var zoomBtn = cap.querySelector('.btn-zoom-mini');
      if (zoomBtn) {
        zoomBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          openLightbox(pg.img, label + ' — اسکرین‌شات اصلی کتاب', pg.i);
        });
      }
      fig.appendChild(cap);
      cols.appendChild(fig);
    }

    var ph = sec.querySelector('.page-placeholder');
    if (ph) ph.replaceWith(cols);
    else sec.appendChild(cols);

    renderKatexOn(layer);
  }

  function hydrateWindow(centerPg, radius) {
    var r = typeof radius === 'number' ? radius : 2;
    var start = Math.max(1, centerPg - r);
    var end = Math.min(pages.length, centerPg + r);
    for (var i = start; i <= end; i++) {
      hydratePage(i);
    }
  }

  function hydrateAll() {
    for (var i = 1; i <= pages.length; i++) {
      hydratePage(i);
    }
  }

  // IntersectionObserver for smooth lazy page hydration
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) {
          var sec = entries[i].target;
          var pgI = +sec.getAttribute('data-pg-i');
          hydratePage(pgI);
          io.unobserve(sec);
        }
      }
    }, { rootMargin: '900px 0px' });

    for (var pi = 1; pi <= pages.length; pi++) {
      if (pageSections[pi]) io.observe(pageSections[pi]);
    }
  } else {
    hydrateAll();
  }

  // Hydrate initial visible pages immediately
  hydrateWindow(1, 3);

  /* ---------- TOC ---------- */
  var tocEl = $('#toc');
  (function buildToc() {
    var parts = [], curPart = null, curSec = null;
    BOOK.sections.forEach(function (s) {
      if (s.l === 1) {
        curPart = { s: s, subs: [], sub: subAfter[s.id] || '' };
        parts.push(curPart); curSec = null;
      } else if (s.l === 2) {
        curSec = { s: s, kids: [] };
        if (curPart) curPart.subs.push(curSec);
      } else if (s.l === 3) {
        if (curSec) curSec.kids.push(s);
        else if (curPart) { curSec = { s: s, kids: [] }; curPart.subs.push(curSec); }
      }
    });

    function item(s) {
      return '<a class="toc-item" href="#' + s.id + '" data-id="' + s.id + '">' +
        '<span class="t">' + esc(s.t) + '</span>' +
        '<span class="pg-n">' + (s.p > 0 ? fa(s.p) : '') + '</span></a>';
    }

    var html = '<ul class="toc-l0">';
    var front = [];
    for (var i = 0; i < BOOK.sections.length; i++) {
      if (BOOK.sections[i].l === 1) break;
      front.push(BOOK.sections[i]);
    }
    if (front.length) {
      html += '<li class="toc-group"><span class="toc-group-title">پیش از متن</span><ul>';
      front.forEach(function (s) { html += '<li>' + item(s) + '</li>'; });
      html += '</ul></li>';
    }

    parts.forEach(function (p) {
      html += '<li class="toc-l1">' +
        item(p.s) +
        (p.sub ? '<div class="toc-part-sub">' + esc(p.sub) + '</div>' : '');
      if (p.subs.length) {
        html += '<ul class="toc-l2-wrap">';
        p.subs.forEach(function (sec) {
          var hasKids = sec.kids.length > 0;
          html += '<li class="toc-l2' + (hasKids ? ' has-kids' : '') + '">' +
            item(sec.s) +
            (hasKids ? '<button type="button" class="toc-toggle" aria-label="گسترش">▾</button>' : '');
          if (hasKids) {
            html += '<ul class="toc-l3-wrap">';
            sec.kids.forEach(function (k) { html += '<li class="toc-l3">' + item(k) + '</li>'; });
            html += '</ul>';
          }
          html += '</li>';
        });
        html += '</ul>';
      }
      html += '</li>';
    });
    html += '</ul>';
    tocEl.innerHTML = html;
  })();

  // stats
  var stPages = $('#stPages'), stSections = $('#stSections'), stWords = $('#stWords'), stImages = $('#stImages');
  if (stPages) stPages.textContent = fa(pages.length);
  if (stSections) stSections.textContent = fa(BOOK.sections.length);
  if (stWords) stWords.textContent = fa(Math.round(wordCount / 1000) * 1000);
  if (stImages) stImages.textContent = fa(figCount > 0 ? figCount : 29);
  var tocStats = $('#tocStats');
  if (tocStats) tocStats.textContent = fa(BOOK.sections.length) + ' سرفصل در ' + fa(pages.length) + ' برگ کتاب';

  /* ---------- view mode functions ---------- */
  function setPageMode(sec, mode) {
    if (!sec) return;
    var pgI = +sec.getAttribute('data-pg-i');
    if (pgI) hydratePage(pgI);
    sec.classList.remove('view-split', 'view-text', 'view-scan');
    sec.classList.add('view-' + mode);
    $$('.btn-pg-view', sec).forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-mode') === mode);
    });
  }

  function setGlobalView(mode) {
    currentGlobalView = mode;
    document.body.classList.remove('mode-split', 'mode-text', 'mode-scan');
    document.body.classList.add('mode-' + mode);
    $$('.view-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-view') === mode);
    });
    for (var pi = 1; pi <= pages.length; pi++) {
      var sec = pageSections[pi];
      if (!sec || sec.getAttribute('data-has-content') !== '1') continue;
      sec.classList.remove('view-split', 'view-text', 'view-scan');
      sec.classList.add('view-' + mode);
      $$('.btn-pg-view', sec).forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-mode') === mode);
      });
    }
    try { localStorage.setItem('book.viewMode', mode); } catch (e) {}
  }

  // Topbar view controls (desktop + mobile)
  function bindViewControl(ctrlEl) {
    if (!ctrlEl) return;
    ctrlEl.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('.view-btn');
      if (btn) setGlobalView(btn.getAttribute('data-view'));
    });
    $$('.view-btn', ctrlEl).forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-view') === currentGlobalView);
    });
  }
  bindViewControl($('#viewCtrl'));
  bindViewControl($('#mobileViewCtrl'));

  // Page marker action clicks
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.btn-pg-view');
    if (b) {
      var sec = document.getElementById('pg' + b.getAttribute('data-pg'));
      if (sec) setPageMode(sec, b.getAttribute('data-mode'));
      return;
    }
    var z = e.target.closest && e.target.closest('.btn-pg-zoom');
    if (z) {
      var pgId = +z.getAttribute('data-pg');
      var pg = pages[pgId - 1];
      if (pg && pg.img) {
        openLightbox(pg.img, pageLabel(pg.n) + ' — اسکرین‌شات اصلی کتاب', pgId);
      }
      return;
    }
  });

  // Keyboard shortcut V to cycle view modes
  document.addEventListener('keydown', function (e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.key === 'v' || e.key === 'V') {
      var modes = ['split', 'text', 'scan'];
      var next = modes[(modes.indexOf(currentGlobalView) + 1) % modes.length];
      setGlobalView(next);
    }
  });

  function revealEl(el) {
    var sec = el && el.closest ? el.closest('.page') : null;
    if (sec) {
      var pgI = +sec.getAttribute('data-pg-i');
      if (pgI) hydrateWindow(pgI, 2);
      if (sec.classList.contains('view-scan') && sec.getAttribute('data-has-content') === '1') {
        setPageMode(sec, currentGlobalView === 'scan' ? (isMobileViewport() ? 'text' : 'split') : currentGlobalView);
      }
    }
    return sec;
  }

  function goToPage(pgI) {
    hydrateWindow(pgI, 2);
    var sec = pageSections[pgI];
    if (!sec) return;
    currentPageIdx = pgI;
    updateMobilePageBar(pgI);
    revealEl(sec);
    setTimeout(function () {
      sec.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }, 25);
  }

  function goToSectionId(secId) {
    var pgI = sectionPageMap[secId];
    if (pgI) {
      hydrateWindow(pgI, 2);
      currentPageIdx = pgI;
      updateMobilePageBar(pgI);
    }
    var el = document.getElementById(secId);
    if (!el && pgI) el = pageSections[pgI];
    if (!el) return;
    revealEl(el);
    setTimeout(function () {
      var target = document.getElementById(secId) || el;
      target.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }, 30);
  }

  /* ---------- theme & font ---------- */
  var root = document.documentElement;
  function setTheme(t) {
    root.setAttribute('data-theme', t);
    try { localStorage.setItem('book.theme', t); } catch (e) {}
    $('#btnTheme').title = t === 'dark' ? 'حالت روز' : 'حالت شب';
  }
  try {
    var savedTheme = localStorage.getItem('book.theme');
    if (savedTheme) root.setAttribute('data-theme', savedTheme);
    else if (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) root.setAttribute('data-theme', 'dark');
  } catch (e) {}
  $('#btnTheme').addEventListener('click', function () {
    setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });

  var fs = isMobileViewport() ? 15.5 : 17;
  try {
    var savedFs = localStorage.getItem('book.fs');
    if (savedFs) fs = +savedFs;
  } catch (e) {}
  function setFs(v) {
    fs = Math.min(24, Math.max(13, v));
    root.style.setProperty('--fs', fs + 'px');
    try { localStorage.setItem('book.fs', fs); } catch (e) {}
  }
  setFs(fs);
  $('#fontPlus').addEventListener('click', function () { setFs(fs + 1); });
  $('#fontMinus').addEventListener('click', function () { setFs(fs - 1); });

  window.addEventListener('beforeprint', hydrateAll);
  $('#btnPrint').addEventListener('click', function () {
    hydrateAll();
    setTimeout(function () { window.print(); }, 50);
  });

  /* ---------- sidebar / toc + mobile backdrop ---------- */
  var sidebar = $('#sidebar');
  var backdrop = document.createElement('div');
  backdrop.className = 'sidebar-backdrop';
  document.body.appendChild(backdrop);

  function openToc() {
    sidebar.classList.add('open');
    backdrop.classList.add('show');
    if (isMobileViewport()) document.body.style.overflow = 'hidden';
  }
  function closeToc() {
    sidebar.classList.remove('open');
    backdrop.classList.remove('show');
    document.body.style.overflow = '';
  }
  $('#btnToc').addEventListener('click', function () {
    if (isMobileViewport()) {
      if (sidebar.classList.contains('open')) closeToc();
      else openToc();
    } else {
      document.body.classList.toggle('toc-hidden');
    }
  });
  window.addEventListener('resize', function () {
    if (!isMobileViewport() && sidebar.classList.contains('open')) {
      closeToc();
    }
  });
  $('#btnCloseToc').addEventListener('click', closeToc);
  backdrop.addEventListener('click', closeToc);

  // toc click & accordion toggle
  tocEl.addEventListener('click', function (e) {
    var tog = e.target.closest && e.target.closest('.toc-toggle');
    if (tog) {
      e.preventDefault();
      var li = tog.closest('li');
      if (li) li.classList.toggle('collapsed');
      return;
    }
    var a = e.target.closest && e.target.closest('.toc-item');
    if (!a) return;
    e.preventDefault();
    var secId = a.getAttribute('data-id');
    if (secId) goToSectionId(secId);
    if (isMobileViewport()) closeToc();
  });

  // toc filter
  var tocFilter = $('#tocFilter');
  tocFilter.addEventListener('input', function () {
    var q = norm(this.value);
    var items = $$('.toc li', tocEl);
    if (!q) {
      items.forEach(function (li) { li.style.display = ''; });
      return;
    }
    items.forEach(function (li) { li.style.display = 'none'; });
    $$('.toc-item', tocEl).forEach(function (a) {
      var t = norm(a.querySelector('.t').textContent);
      if (t.indexOf(q) >= 0) {
        a.parentElement.style.display = '';
        var p = a.parentElement.parentElement.closest('li');
        while (p) { p.style.display = ''; p = p.parentElement.parentElement.closest('li'); }
      }
    });
  });

  /* ---------- lightweight scroll progress + active TOC + save position ---------- */
  var bar = $('#progress i');
  var toTop = $('#toTop');
  var ticking = false;
  var tocUpdateTimer = null;

  var orderedSectionIds = BOOK.sections.map(function (s) { return s.id; });

  function updateActiveAndPosition() {
    var curSec = null;
    for (var i = 0; i < orderedSectionIds.length; i++) {
      var id = orderedSectionIds[i];
      var el = document.getElementById(id);
      if (!el) continue;
      if (el.getBoundingClientRect().top <= 160) curSec = id;
      else break;
    }
    if (curSec && curSec !== currentSection) {
      currentSection = curSec;
      $$('.toc-item', tocEl).forEach(function (a) {
        a.classList.toggle('active', a.getAttribute('data-id') === curSec);
      });
      if (!isMobileViewport()) {
        var act = $('.toc-item.active', tocEl);
        if (act) {
          var top = act.offsetTop - tocEl.clientHeight / 2;
          tocEl.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        }
      }
    }

    // Save current page position & update mobile reader bar
    for (var p = 1; p <= pages.length; p++) {
      var sec = pageSections[p];
      if (!sec) continue;
      var rect = sec.getBoundingClientRect();
      if (rect.bottom > 120) {
        currentPageIdx = p;
        updateMobilePageBar(p);
        try { localStorage.setItem('book.pos', 'pg' + p); } catch (e) {}
        break;
      }
    }
  }

  /* ---------- mobile reader bottom bar & quick jump ---------- */
  var currentPageIdx = 1;
  var mrbPageLabel = $('#mrbPageLabel');
  var jumpOverlay = $('#jumpOverlay');
  var jumpInput = $('#jumpInput');
  var jumpForm = $('#jumpForm');

  function updateMobilePageBar(pgI) {
    if (!mrbPageLabel) return;
    var pg = pages[pgI - 1];
    if (!pg) return;
    mrbPageLabel.textContent = pg.n > 0 ? ('صفحهٔ ' + fa(pg.n) + ' از ' + fa(BOOK.meta.pages || 422)) : pageLabel(pg.n);
  }
  updateMobilePageBar(1);

  var mrbPrev = $('#mrbPrev');
  var mrbNext = $('#mrbNext');
  var mrbPageBtn = $('#mrbPageBtn');
  var mrbScanCurrent = $('#mrbScanCurrent');

  if (mrbPrev) {
    mrbPrev.addEventListener('click', function () {
      var target = Math.max(1, currentPageIdx - 1);
      currentPageIdx = target;
      updateMobilePageBar(target);
      goToPage(target);
    });
  }
  if (mrbNext) {
    mrbNext.addEventListener('click', function () {
      var target = Math.min(pages.length, currentPageIdx + 1);
      currentPageIdx = target;
      updateMobilePageBar(target);
      goToPage(target);
    });
  }
  if (mrbScanCurrent) {
    mrbScanCurrent.addEventListener('click', function () {
      var pg = pages[currentPageIdx - 1];
      if (pg && pg.img) {
        openLightbox(pg.img, pageLabel(pg.n) + ' — اسکن اصلی کتاب', currentPageIdx);
      }
    });
  }

  function openJump() {
    if (!jumpOverlay) return;
    closeToc();
    jumpOverlay.hidden = false;
    document.body.style.overflow = 'hidden';
    if (jumpInput) {
      var pg = pages[currentPageIdx - 1];
      jumpInput.value = pg && pg.n > 0 ? String(pg.n) : '';
      setTimeout(function () { jumpInput.focus(); jumpInput.select(); }, 30);
    }
  }
  function closeJump() {
    if (!jumpOverlay) return;
    jumpOverlay.hidden = true;
    document.body.style.overflow = '';
  }
  if (mrbPageBtn) mrbPageBtn.addEventListener('click', openJump);
  var jumpClose = $('#jumpClose');
  if (jumpClose) jumpClose.addEventListener('click', closeJump);
  if (jumpOverlay) {
    jumpOverlay.addEventListener('click', function (e) {
      if (e.target === jumpOverlay) closeJump();
      var sc = e.target.closest && e.target.closest('[data-jump-page]');
      if (sc) {
        var bookPageNum = +sc.getAttribute('data-jump-page');
        var idx = Math.min(pages.length, Math.max(1, bookPageNum + 13));
        closeJump();
        currentPageIdx = idx;
        updateMobilePageBar(idx);
        goToPage(idx);
      }
    });
  }
  if (jumpForm) {
    jumpForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var val = parseInt(String(jumpInput.value || '').replace(/[۰-۹]/g, function (d) { return String(FA_DIGITS.indexOf(d)); }), 10);
      if (!isNaN(val) && val >= 1) {
        var idx = Math.min(pages.length, Math.max(1, val + 13));
        closeJump();
        currentPageIdx = idx;
        updateMobilePageBar(idx);
        goToPage(idx);
      }
    });
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var p = h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0;
      bar.style.width = p.toFixed(1) + '%';
      toTop.classList.toggle('show', window.scrollY > 500);
      ticking = false;
    });
    if (!tocUpdateTimer) {
      tocUpdateTimer = setTimeout(function () {
        tocUpdateTimer = null;
        updateActiveAndPosition();
      }, 350);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  // Restore hash or saved reading position
  function jumpInitialTarget() {
    if (location.hash) {
      var hashId = decodeURIComponent(location.hash.slice(1));
      if (/^pg(\d+)$/.test(hashId)) {
        var pNum = +RegExp.$1;
        hydrateWindow(pNum, 2);
        currentPageIdx = pNum;
        updateMobilePageBar(pNum);
        var pgEl = pageSections[pNum];
        if (pgEl) setTimeout(function () { pgEl.scrollIntoView(); }, 40);
        return;
      }
      if (/^p(\d+)$/.test(hashId)) {
        var pNum2 = +RegExp.$1;
        hydrateWindow(pNum2, 2);
        currentPageIdx = pNum2;
        updateMobilePageBar(pNum2);
        var pgEl2 = pageSections[pNum2];
        if (pgEl2) setTimeout(function () { pgEl2.scrollIntoView(); }, 40);
        return;
      }
      if (sectionPageMap[hashId]) {
        goToSectionId(hashId);
        return;
      }
      var targetEl = document.getElementById(hashId);
      if (targetEl) {
        revealEl(targetEl);
        setTimeout(function () { targetEl.scrollIntoView(); }, 40);
        return;
      }
    }

    try {
      var pos = localStorage.getItem('book.pos');
      if (pos) {
        var m = pos.match(/^p(?:g)?(\d+)$/);
        if (m) {
          var savedPg = +m[1];
          if (savedPg > 1 && savedPg <= pages.length) {
            hydrateWindow(savedPg, 2);
            currentPageIdx = savedPg;
            updateMobilePageBar(savedPg);
            var savedEl = pageSections[savedPg];
            if (savedEl) setTimeout(function () { savedEl.scrollIntoView(); }, 60);
          }
        }
      }
    } catch (e) {}
  }
  jumpInitialTarget();

  /* ---------- lightbox (with mobile swipe support) ---------- */
  var lb = $('#lightbox'), lbImg = $('#lbImg'), lbCap = $('#lbCap');
  var lbIdx = -1;
  function openLightbox(src, cap, idx) {
    lbImg.src = src;
    lbCap.textContent = cap || '';
    lbIdx = typeof idx === 'number' ? idx : -1;
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeLightbox() {
    lb.hidden = true;
    lbImg.removeAttribute('src');
    document.body.style.overflow = '';
  }
  function stepScan(d) {
    if (lb.hidden || lbIdx < 0) return;
    var i = lbIdx + d;
    while (i >= 1 && i <= pages.length && !pages[i - 1].img) i += d;
    var pg = pages[i - 1];
    if (!pg || !pg.img) return;
    lbIdx = i;
    lbImg.src = pg.img;
    lbCap.textContent = pageLabel(pg.n) + ' — اسکرین‌شات اصلی کتاب';
  }
  lb.addEventListener('click', function (e) {
    if (e.target === lb || e.target.id === 'lbClose') { closeLightbox(); return; }
    if (e.target.id === 'lbPrev' || (e.target.closest && e.target.closest('#lbPrev'))) stepScan(-1);
    if (e.target.id === 'lbNext' || (e.target.closest && e.target.closest('#lbNext'))) stepScan(1);
  });
  var touchStartX = 0;
  lb.addEventListener('touchstart', function (e) {
    if (e.touches && e.touches.length === 1) touchStartX = e.touches[0].clientX;
  }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (!e.changedTouches || !e.changedTouches.length) return;
    var dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 55) {
      stepScan(dx > 0 ? 1 : -1);
    }
  }, { passive: true });

  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') { closeLightbox(); return; }
    if (e.key === 'ArrowLeft') { stepScan(1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { stepScan(-1); e.preventDefault(); }
  });

  /* ---------- search ---------- */
  var overlay = $('#searchOverlay'), input = $('#searchInput');
  var resEl = $('#searchResults'), metaEl = $('#searchMeta');
  var results = [], lastQuery = '', lastTokens = [];

  function openSearch() {
    closeToc();
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(function () { input.focus(); input.select(); }, 30);
  }
  function closeSearch() {
    overlay.hidden = true;
    document.body.style.overflow = '';
  }
  $('#searchOpen').addEventListener('click', openSearch);
  $('#searchClose').addEventListener('click', closeSearch);
  overlay.addEventListener('click', function (e) { if (e.target === overlay) closeSearch(); });

  var PAGE_ROWS = 40, SNIPS = 3;

  function spansOf(nm, raw, needle) {
    var out = [], p = 0, i;
    while ((i = nm.text.indexOf(needle, p)) >= 0) {
      var s = nm.map[i];
      var e = nm.map[i + needle.length - 1] !== undefined ? nm.map[i + needle.length - 1] + 1 : raw.length;
      if (s !== undefined) out.push([s, e]);
      p = i + needle.length;
    }
    return out;
  }

  function markPiece(piece, q, tokens) {
    var np = normalizeWithMap(piece);
    var spans = spansOf(np, piece, q);
    if (!spans.length) {
      tokens.forEach(function (t) { spans = spans.concat(spansOf(np, piece, t)); });
    }
    if (!spans.length) return esc(piece);
    spans.sort(function (a, b) { return a[0] - b[0]; });
    var merged = [];
    spans.forEach(function (sp) {
      if (!merged.length) { merged.push(sp); return; }
      var last = merged[merged.length - 1];
      if (sp[0] <= last[1]) last[1] = Math.max(last[1], sp[1]);
      else merged.push(sp);
    });
    var out = '', cur = 0;
    merged.forEach(function (m) {
      out += esc(piece.slice(cur, m[0]));
      out += '<mark>' + esc(piece.slice(m[0], m[1])) + '</mark>';
      cur = m[1];
    });
    out += esc(piece.slice(cur));
    return out;
  }

  function snippet(raw, q, tokens) {
    var np = normalizeWithMap(raw);
    var hit = np.text.indexOf(q);
    if (hit < 0 && tokens.length) hit = np.text.indexOf(tokens[0]);
    if (hit < 0) return esc(raw.slice(0, 160));
    var rawHit = np.map[hit] || 0;
    var start = Math.max(0, rawHit - 60);
    var end = Math.min(raw.length, rawHit + 100);
    var piece = raw.slice(start, end);
    return (start > 0 ? '… ' : '') + markPiece(piece, q, tokens) + (end < raw.length ? ' …' : '');
  }

  function runSearch(query) {
    query = (query || '').trim();
    if (!query) {
      results = [];
      resEl.innerHTML = '';
      metaEl.textContent = 'برای جستجو تایپ کنید؛ نتایج هم‌زمان با تایپ نمایش داده می‌شوند.';
      return;
    }
    var qn = norm(query);
    var tokens = qn.split(/\s+/).filter(function (t) { return t.length >= 2; });
    lastQuery = qn; lastTokens = tokens;
    var byPage = {};

    searchIndex.forEach(function (item) {
      var score = 0;
      var pos = item.ntext.indexOf(qn);
      if (pos >= 0) {
        score += 100 - Math.min(pos, 50);
      } else {
        var allTok = true;
        tokens.forEach(function (t) {
          if (item.ntext.indexOf(t) >= 0) score += 10;
          else allTok = false;
        });
        if (!allTok && tokens.length > 1) score = 0;
      }
      if (score > 0) {
        if (!byPage[item.page]) {
          byPage[item.page] = { page: item.page, pn: item.pn, label: item.label, sec: item.sec, hits: [], score: 0 };
        }
        byPage[item.page].hits.push({ item: item, score: score });
        byPage[item.page].score += score;
      }
    });

    results = Object.keys(byPage).map(function (k) { return byPage[k]; });
    results.sort(function (a, b) { return b.score - a.score; });

    metaEl.textContent = 'یافت شد: ' + fa(results.length) + ' صفحه برای «' + query + '»';
    renderSearchResults();
  }

  function renderSearchResults() {
    if (!results.length) {
      resEl.innerHTML = '<div style="padding:1.4rem;text-align:center;color:var(--muted)">موردی یافت نشد.</div>';
      return;
    }
    var html = '';
    results.slice(0, PAGE_ROWS).forEach(function (r, ri) {
      html += '<div class="sr" data-ri="' + ri + '">';
      html += '<div class="sr-top">' +
        '<span class="sr-sec">' + esc(r.sec) + '</span>' +
        '<span class="sr-badge">' + esc(r.label) + '</span>' +
        '<span class="sr-count">' + fa(r.hits.length) + ' مورد</span>' +
        '<button type="button" class="sr-img" data-page="' + r.page + '">مشاهدهٔ تصویر</button>' +
        '</div>';
      r.hits.slice(0, SNIPS).forEach(function (h) {
        html += '<button type="button" class="sr-hit" data-page="' + r.page + '">' +
          snippet(h.item.text, lastQuery, lastTokens) + '</button>';
      });
      html += '</div>';
    });
    resEl.innerHTML = html;
  }

  var searchDebounce = null;
  input.addEventListener('input', function () {
    clearTimeout(searchDebounce);
    var v = this.value;
    searchDebounce = setTimeout(function () { runSearch(v); }, 140);
  });

  resEl.addEventListener('click', function (e) {
    var imgBtn = e.target.closest && e.target.closest('.sr-img');
    if (imgBtn) {
      var pno = +imgBtn.getAttribute('data-page');
      var pg = pages[pno - 1];
      if (pg && pg.img) {
        closeSearch();
        openLightbox(pg.img, pageLabel(pg.n) + ' — اسکرین‌شات اصلی کتاب', pno);
      }
      return;
    }
    var hit = e.target.closest && e.target.closest('.sr-hit');
    if (hit) {
      var pno2 = +hit.getAttribute('data-page');
      closeSearch();
      goToPage(pno2);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (jumpOverlay && !jumpOverlay.hidden) { closeJump(); return; }
      if (!overlay.hidden) { closeSearch(); return; }
      if (sidebar.classList.contains('open')) { closeToc(); return; }
    }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      openSearch();
    }
    if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && e.target.tagName !== 'INPUT') {
      e.preventDefault();
      $('#btnToc').click();
    }
  });

})();
