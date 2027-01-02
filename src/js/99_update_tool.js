// ===== MODULE 99_update_tool.js — أداة تحديث النسخة ومسح الكاش =====
  /* ===== أداة التحديث: تضيف زر نسخة وتمسح الكاش القديم تلقائيًا ===== */
  const APP_BUILD = '2027-01-02a';
  window.forceProgramUpdate = function (silent) {
    try { localStorage.setItem('GANACHTI_BUILD', APP_BUILD); } catch (e) {}
    // تنظيف الكاش والـ SW بدون انتظار قبل إعادة التحميل
    try {
      if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())).catch(() => {});
      if ('caches' in window) caches.keys().then(ks => ks.forEach(k => caches.delete(k))).catch(() => {});
    } catch (e) {}
    const u = new URL(location.href);
    u.searchParams.set('_build', APP_BUILD);
    if (!silent && typeof toast === 'function') toast('تم مسح الكاش القديم — جاري تحميل النسخة الجديدة...', 'info');
    setTimeout(() => location.replace(u.href), silent ? 300 : 800);
  };
  (function () {
    let old = '';
    try { old = localStorage.getItem('GANACHTI_BUILD') || ''; } catch (e) {}
    const b = document.getElementById('btnVersion');
    if (b) { b.textContent = 'v23'; b.title = 'النسخة 2027-01-02a — طباعة A4 واحدة + تصنيف المكونات + الكونش الفعلي'; }
    if (old !== APP_BUILD) setTimeout(() => window.forceProgramUpdate(true), 900);
  })();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js')
      .then(() => console.log('SW registered'))
      .catch(() => console.log('SW registration failed'));
  }

  /* ===== PWA install (works on Android Chrome / Samsung Internet / iOS Safari) ===== */
  let cfpInstallPrompt = window.__cfpInstallPrompt || null;
  function cfpIsStandalone() {
    return !!(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  }
  function cfpIsMobile() {
    return (window.matchMedia && window.matchMedia('(max-width: 900px)').matches) || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  }
  function cfpSyncInstallUI() {
    const standalone = cfpIsStandalone();
    const isHttp = /^https?:$/i.test(location.protocol);
    const b = document.getElementById('btnInstallApp');
    if (b) b.style.display = (!standalone && isHttp) ? '' : 'none';
    const banner = document.getElementById('mInstallBanner');
    if (banner) {
      let dismissed = false;
      try { dismissed = localStorage.getItem('cfp_install_dismissed') === '1'; } catch (e) {}
      banner.classList.toggle('show', !standalone && isHttp && !dismissed);
    }
    document.querySelectorAll('.m-sheet-action[data-install-action]').forEach(el => {
      el.style.display = standalone ? 'none' : '';
    });
  }
  window.dismissInstallBanner = function () {
    try { localStorage.setItem('cfp_install_dismissed', '1'); } catch (e) {}
    const banner = document.getElementById('mInstallBanner');
    if (banner) banner.classList.remove('show');
  };
  function cfpShowInstallHelp() {
    const existing = document.getElementById('cfpInstallHelp');
    if (existing) existing.remove();
    const ua = navigator.userAgent || '';
    const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isSamsung = /SamsungBrowser/i.test(ua);
    const inApp = /FBAN|FBAV|FB_IAB|Instagram|Line\/|WhatsApp|; wv\)/i.test(ua);
    let steps;
    if (inApp) steps = 'أنت فاتح الرابط من داخل تطبيق (واتساب/فيسبوك/إنستجرام...). اضغط زر القائمة (⋮) واختر «فتح في المتصفح» مثل Chrome، وبعدين ثبّت التطبيق من هناك.';
    else if (isIOS) steps = 'على الآيفون من Safari: اضغط زر المشاركة (⬆️) تحت، ثم «إضافة إلى الشاشة الرئيسية» ← «إضافة».';
    else if (isSamsung) steps = 'من قائمة متصفح سامسونج (⋮) تحت: اختار «إضافة صفحة إلى» ← «الشاشة الرئيسية» ← «إضافة».';
    else steps = 'من قائمة المتصفح (⋮): اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية» ← «تثبيت».';
    const wrap = document.createElement('div');
    wrap.id = 'cfpInstallHelp';
    wrap.className = 'm-sheet open';
    wrap.style.zIndex = '1600';
    const bd = document.createElement('div'); bd.className = 'm-sheet-backdrop';
    bd.addEventListener('click', () => wrap.remove());
    const panel = document.createElement('div'); panel.className = 'm-sheet-panel';
    panel.innerHTML = '<div class="m-sheet-handle"></div>' +
      '<div class="m-sheet-title"><span>📲 تثبيت التطبيق على الفون</span><button type="button" id="cfpInstallHelpX" aria-label="إغلاق">✕</button></div>' +
      '<div id="cfpInstallHelpTxt" style="font-size:13.5px;line-height:1.9;color:var(--text-2);padding:2px 4px 6px;"></div>' +
      '<button class="btn primary" id="cfpInstallHelpOk" type="button" style="width:100%;margin-top:10px;">تمام</button>';
    wrap.appendChild(bd); wrap.appendChild(panel);
    document.body.appendChild(wrap);
    const txt = document.getElementById('cfpInstallHelpTxt');
    if (txt) txt.textContent = steps;
    const close = () => wrap.remove();
    const x = document.getElementById('cfpInstallHelpX'); if (x) x.addEventListener('click', close);
    const ok = document.getElementById('cfpInstallHelpOk'); if (ok) ok.addEventListener('click', close);
  }
  window.installFactoryApp = async function () {
    if (cfpIsStandalone()) {
      if (typeof toast === 'function') toast('✅ البرنامج مفتوح بالفعل كتطبيق مثبت', 'info');
      return;
    }
    const prompt = cfpInstallPrompt || window.__cfpInstallPrompt;
    if (prompt) {
      try {
        prompt.prompt();
        const choice = await prompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          window.__cfpInstallPrompt = null;
          cfpSyncInstallUI();
        }
      } catch (e) {}
      cfpInstallPrompt = null;
      window.__cfpInstallPrompt = null;
      cfpSyncInstallUI();
      return;
    }
    if (cfpIsMobile()) { cfpShowInstallHelp(); return; }
    const ua = navigator.userAgent || '';
    const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    let msg = '📲 لتثبيت البرنامج كتطبيق: من قائمة المتصفح (⋮) اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».';
    if (isIOS) msg = '📲 على الآيفون: اضغط زر المشاركة (⬆️) في Safari ثم «إضافة إلى الشاشة الرئيسية».';
    if (typeof toast === 'function') toast(msg, 'info');
  };
  window.addEventListener('cfp-install-available', () => { cfpInstallPrompt = window.__cfpInstallPrompt; cfpSyncInstallUI(); });
  window.addEventListener('cfp-app-installed', () => {
    cfpInstallPrompt = null; window.__cfpInstallPrompt = null; cfpSyncInstallUI();
    if (typeof toast === 'function') toast('📲 تم تثبيت التطبيق على الجهاز', 'success');
  });

  /* ===== Mobile bottom nav + all-tools sheet ===== */
  (function () {
    const tabsBar = document.querySelector('.tabs-bar');
    const bottomNav = document.getElementById('mBottomNav');
    const sheet = document.getElementById('mMoreSheet');
    const sheetTabs = document.getElementById('mSheetTabs');
    const sheetActions = document.getElementById('mSheetActions');
    if (!tabsBar || !bottomNav || !sheet) return;
    const origTabs = () => Array.from(tabsBar.querySelectorAll('.tab'));
    const badgeIds = { recipes: 'bRec', orders: 'bOrd', library: 'bLib', inventory: 'bInv', pro: 'bPro', errors: 'bErr', quality: 'bQua', packaging: 'bPkg', cleaning: 'bCln' };
    const primary = [
      { id: 'dashboard', ico: '🏠', lbl: 'الرئيسية' },
      { id: 'recipes', ico: '🍫', lbl: 'الريسيبيهات' },
      { id: 'orders', ico: '🏭', lbl: 'الأوامر' },
      { id: 'inventory', ico: '📦', lbl: 'المخزون' },
      { id: '__more', ico: '☰', lbl: 'المزيد' }
    ];
    function metaFor(id) {
      const t = origTabs().find(x => x.dataset.tab === id);
      if (!t) return { ico: '•', lbl: id };
      const ico = (t.querySelector('.tab-ico')?.textContent || '').trim() || '•';
      const lbl = (t.querySelector('.tab-lbl')?.textContent || t.textContent || '').replace(/\d+/g, '').trim() || id;
      return { ico, lbl };
    }
    function goTab(id) {
      const t = origTabs().find(x => x.dataset.tab === id);
      if (!t) return;
      t.click();
      if (id === 'recipes' && window.innerWidth <= 900) {
        const rp = document.querySelector('.tab-panel[data-panel="recipes"]');
        if (rp) rp.classList.remove('m-recipe-open');
      }
      requestAnimationFrame(() => {
        const p = document.querySelector('.tab-panel.active');
        const sc = p && p.querySelector('.orders-view, .dash-wrap, .detail, .recipe-list');
        if (sc) sc.scrollTop = 0;
      });
    }
    function syncNav() {
      const active = tabsBar.querySelector('.tab.active')?.dataset.tab;
      bottomNav.querySelectorAll('.m-nav-btn').forEach(b => b.classList.toggle('active', b.dataset.mtab === active));
      sheet.querySelectorAll('.m-sheet-tab').forEach(b => b.classList.toggle('active', b.dataset.mtab === active));
      document.querySelectorAll('[data-mbadge]').forEach(el => {
        const src = document.getElementById(el.dataset.mbadge);
        const n = src ? (parseInt((src.textContent || '0').replace(/[^\d]/g, ''), 10) || 0) : 0;
        const holder = el.closest('.m-nav-btn, .m-sheet-tab');
        const badge = holder && holder.querySelector('.m-badge');
        if (badge) badge.textContent = n > 99 ? '99+' : String(n);
        if (holder) holder.classList.toggle('has-badge', n > 0);
      });
    }
    primary.forEach(item => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'm-nav-btn'; b.dataset.mtab = item.id;
      if (item.id !== '__more' && badgeIds[item.id]) b.dataset.mbadge = badgeIds[item.id];
      b.innerHTML = '<span class="m-ico">' + item.ico + '</span><span class="m-lbl">' + item.lbl + '</span><span class="m-badge"></span>';
      b.addEventListener('click', () => {
        if (item.id === '__more') { window.openMoreSheet(); return; }
        goTab(item.id);
      });
      bottomNav.appendChild(b);
    });
    origTabs().forEach(t => {
      const id = t.dataset.tab; const m = metaFor(id);
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'm-sheet-tab'; b.dataset.mtab = id;
      if (badgeIds[id]) b.dataset.mbadge = badgeIds[id];
      b.innerHTML = '<span class="m-ico">' + m.ico + '</span><span>' + m.lbl + '</span><span class="m-badge"></span>';
      b.addEventListener('click', () => { closeSheet(); goTab(id); });
      sheetTabs.appendChild(b);
    });
    const actions = [
      { ico: '👆', label: 'دخول بالبصمة', cls: 'primary', run: () => loginBiometric() },
      { ico: '🔐', label: 'دخول جوجل', cls: 'primary', run: () => cloudSignIn() },
      { ico: '☁️', label: 'رفع للسحابة', run: () => cloudBackupNow() },
      { ico: '📲', label: 'تثبيت التطبيق', cls: 'primary', install: true, run: () => installFactoryApp() },
      { ico: '👤', label: 'تبديل المستخدم', run: () => document.getElementById('currentUserBtn')?.click() },
      { ico: '🧾', label: 'الحضور والمرتبات', run: () => document.getElementById('btnPayroll')?.click() },
      { ico: '🗂️', label: 'سجلات المصنع', run: () => document.getElementById('btnRecords')?.click() },
      { ico: '💾', label: 'نسخة احتياطية', run: () => document.getElementById('btnBackup')?.click() },
      { ico: '📤', label: 'تصدير JSON', run: () => document.getElementById('btnExport')?.click() },
      { ico: '🔄', label: 'إعادة تحميل', run: () => document.getElementById('btnReload')?.click() },
      { ico: '🎨', label: 'تبديل الثيم', run: () => document.getElementById('themeToggle')?.click() },
      { ico: '🔔', label: 'الإشعارات', run: () => document.getElementById('bellBtn')?.click() }
    ];
    actions.forEach(a => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'm-sheet-action' + (a.cls ? ' ' + a.cls : '');
      if (a.install) b.dataset.installAction = '1';
      b.innerHTML = '<span class="m-ico">' + a.ico + '</span><span>' + a.label + '</span>';
      b.addEventListener('click', () => { closeSheet(); a.run(); });
      sheetActions.appendChild(b);
    });
    function closeSheet() { sheet.classList.remove('open'); sheet.setAttribute('aria-hidden', 'true'); }
    window.closeMoreSheet = closeSheet;
    window.openMoreSheet = function () { cfpSyncInstallUI(); syncNav(); sheet.classList.add('open'); sheet.setAttribute('aria-hidden', 'false'); };
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
    tabsBar.addEventListener('click', () => setTimeout(syncNav, 0));
    const mo = new MutationObserver(() => syncNav());
    const badgeWatch = origTabs().map(t => t.querySelector('.badge')).filter(Boolean);
    origTabs().forEach(t => mo.observe(t, { attributes: true, attributeFilter: ['class'] }));
    badgeWatch.forEach(el => mo.observe(el, { childList: true, characterData: true, subtree: true }));
    syncNav();
    cfpSyncInstallUI();
    window.addEventListener('resize', () => { if (window.innerWidth > 900) closeSheet(); syncNav(); });
  })();

  /* ===== Mobile recipes: full-screen detail with back button ===== */
  (function () {
    const panel = document.querySelector('.tab-panel[data-panel="recipes"]');
    if (!panel) return;
    const back = document.getElementById('mRecipeBack');
    const openDetail = () => panel.classList.add('m-recipe-open');
    const closeDetail = () => panel.classList.remove('m-recipe-open');
    if (back) back.addEventListener('click', () => {
      closeDetail();
      const active = panel.querySelector('.recipe-card.active');
      if (active) active.scrollIntoView({ block: 'nearest' });
    });
    const recList = document.getElementById('recList');
    if (recList) recList.addEventListener('click', e => { if (e.target.closest('.recipe-card')) openDetail(); });
    if (typeof window.showRecipe === 'function') {
      const origShow = window.showRecipe;
      window.showRecipe = function (r) {
        const res = origShow.apply(this, arguments);
        openDetail();
        return res;
      };
    }
  })();

  /* ===== Embedded tools (payroll / checklists / logbooks) — compact, phone-friendly ===== */
  (function () {
    const frameCss = [
      'html{-webkit-text-size-adjust:100%!important;text-size-adjust:100%!important}',
      'body{margin:0!important;overflow-x:hidden!important}',
      'header{padding:10px 12px!important;gap:6px 10px!important;position:static!important;flex-wrap:wrap!important}',
      'header h1{font-size:17px!important;min-width:0!important;flex:1 1 100%!important;line-height:1.4!important}',
      'header .meta-inputs,header .hmeta{display:flex!important;flex-wrap:wrap!important;gap:6px 8px!important;width:100%!important}',
      'header .meta-inputs>div,header .hmeta>div{flex:1 1 120px!important;min-width:0!important}',
      'header .meta-inputs input,header .meta-inputs select,header .hmeta input,header .hmeta select{width:100%!important;max-width:100%!important;box-sizing:border-box!important;font-size:14px!important}',
      'header .badge{font-size:11px!important;padding:4px 10px!important}',
      'header>.mut{font-size:10.5px!important;line-height:1.5!important;flex:1 1 100%!important}',
      '.wrap{display:block!important;min-height:0!important}',
      'aside{display:flex!important;overflow-x:auto!important;gap:6px!important;padding:8px 10px!important;-webkit-overflow-scrolling:touch;scrollbar-width:none}',
      'aside::-webkit-scrollbar{display:none}',
      'aside button{width:auto!important;flex:0 0 auto!important;margin:0!important;padding:8px 12px!important;font-size:12.5px!important;white-space:nowrap!important}',
      'aside .note{display:none!important}',
      '.main{padding:10px 10px 30px!important}',
      '.main h2{font-size:18px!important;line-height:1.4!important}',
      '.card{padding:12px!important;border-radius:14px!important}',
      '.grid{grid-template-columns:repeat(auto-fit,minmax(130px,1fr))!important;gap:8px!important}',
      '.grid input,.grid select{width:100%!important;min-width:0!important;box-sizing:border-box!important;font-size:16px!important}',
      'input,select{max-width:100%!important}',
      '.toolbar{display:flex!important;flex-wrap:wrap!important;gap:6px!important}',
      '.toolbar .btn,.toolbar button{padding:8px 11px!important;font-size:12.5px!important}',
      'table{max-width:100%!important}',
      '.tbl{overflow-x:auto!important;-webkit-overflow-scrolling:touch;max-width:100%!important}'
    ].join('\n');
    function enhanceFrame(fr) {
      if (!fr) return;
      try {
        const doc = fr.contentDocument;
        if (!doc || !doc.head) return;
        doc.documentElement.style.webkitTextSizeAdjust = '100%';
        let st = doc.getElementById('cfpFrameMobileCss');
        if (!st) {
          st = doc.createElement('style');
          st.id = 'cfpFrameMobileCss';
          st.textContent = frameCss;
          doc.head.appendChild(st);
        }
      } catch (e) {}
    }
    ['payrollFrame', 'checklistsFrame', 'logbooksFrame'].forEach(id => {
      const fr = document.getElementById(id);
      if (!fr) return;
      enhanceFrame(fr);
      fr.addEventListener('load', () => enhanceFrame(fr));
    });
  })();

  cfpSyncInstallUI();
