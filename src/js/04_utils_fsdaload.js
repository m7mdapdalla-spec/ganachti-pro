// ===== MODULE 04_utils_fsdaload.js — أدوات عامة والثيم ونظام الملفات والقراءة/الكتابة وترحيلات الداتا والتحميل =====
// ============== UTILS ==============
const $ = (sel, p=document) => p.querySelector(sel);
const $$ = (sel, p=document) => [...p.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = (n, d=3) => { const s = Number(n || 0).toFixed(d); return d === 0 ? s : s.replace(/\.?0+$/, ''); };

// تحديد نوع التركيبة من الاسم/الفئة/الـtype (سبريد/شوكولاتة/زبدة/مشروب/بودر)
function inferRecipeKind(r) {
  if (!r) return '';
  const t = (r.type || '').trim();
  const c = (r.category || '').trim();
  const n = (r.name || '').trim();
  // الـtype إذا كان معبأ صح
  if (['سبريد','شوكولاتة','زبدة','مشروب','بودر'].includes(t)) return t;
  // الفئة "مشروبات"
  if (c === 'مشروبات') return 'مشروب';
  // من الاسم
  if (/^مشروب|^بودر/.test(n)) return /^بودر/.test(n) ? 'بودر' : 'مشروب';
  if (/^سبريد/.test(n)) return 'سبريد';
  if (/^شوكولاته|^شوكولاتة/.test(n)) return 'شوكولاتة';
  if (/^زبدة/.test(n)) return 'زبدة';
  return 'شوكولاتة'; // افتراضي
}

// هل التركيبة فيها مكوّن يطابق أي كلمة من القائمة؟
function recipeIngHas(r, keywords) {
  const ings = (typeof collectAllIngredients === 'function' ? collectAllIngredients(r) : (r.ings || r.ingredients || []));
  return ings.some(i => {
    const nm = (i.n || i.name || '').trim();
    return keywords.some(k => nm.includes(k));
  });
}

// نموذج المحليات بالمصنع: الحشو الأساسي (بليند/إريثريتول) جوه الـ100% بنسبة السكر،
// ومعزز التحلية (سكرالوز 0.1 جم/كجم أو ستيفيا بيور 2.5 جم/كجم) ملحق خارج الـ100% — البيور بدل السكرالوز.
function recipeSweetenerBoost(r) {
  if (!r) return 'none';
  if (['sucralose', 'stevia_pure', 'none'].includes(r.sweetenerBoost)) return r.sweetenerBoost;
  if (r.sweetenerVariant === 'stevia_pure' || /ستيفيا بيور/.test(String(r.name || '')) || recipeIngHas(r, ['ستيفيا بيور'])) return 'stevia_pure';
  if (recipeHasErythritol(r)) return 'sucralose';
  return 'none';
}
// تحديد إذا الملحق ينطبق على هذه التركيبة (قواعد آلية + appliesTo + category)
function additiveApplies(a, r) {
  if (!r) return false;
  // الشوكولاتة المشتقة (أساس شوكولاتة 80-90% + بندق/لوز/قهوة) بتتعمل في بولة وتتصب علطول —
  // من غير أي إضافات، لأن الـ PGPR والليثيسين والملح موجودين بالفعل في شوكولاتة الأساس
  if (isChocolateRecipe(r) && recipeHasBase(r)) return false;
  // 1) فئة التركيبة (عادي/حساسية/مشروبات/الكل)
  // الليثيسين أساسي في كل حاجة ما عدا المشروبات: الصويا للعادي، ودوار الشمس للحساسية والخالي من اللبن
  if (/ليثيسين/.test(a.name || '')) {
    const _h0 = (r.category === 'حلاوة') || /حلاو/i.test(r.name || '');
    const _j0 = (r.category === 'مربى') || /مرب[ىي]/i.test(r.name || '');
    if (_h0 || _j0) return false; // الحلاوة والمربى: مفيش ليثيسين نهائياً
    const _k0 = inferRecipeKind(r);
    if (_k0 === 'مشروب' || _k0 === 'بودر' || r.category === 'مشروبات') return false;
    if (recipeIngHas(r, ['ليثيسين'])) return false;
    return /دوار/.test(a.name) ? isAllergyCategory(r) : !isAllergyCategory(r);
  }
  const catMatch = !a.category || a.category === 'الكل' || a.category === r.category;
  if (!catMatch) return false;

  // 1.5) المرونة الموسمية: لو الإضافة ليها موسم محدد لازم يطابق الموسم الحالي
  //      صيف = أبريل→سبتمبر (PGPR ممنوع، والأويل بيندر يُضاف مع الهيمونة)
  const _m = new Date().getMonth() + 1;
  const _season = (_m >= 4 && _m <= 9) ? 'summer' : 'winter';
  if (a.season && a.season !== 'all' && a.season !== _season) return false;

  // 2) قواعد آلية لها الأولوية
  const rule = (a.rule || '').trim();
  const kind = inferRecipeKind(r);
  const isDrink = (kind === 'مشروب' || kind === 'بودر' || r.category === 'مشروبات');

  // ⛔ الحلاوة: هيمونة فقط (0.4%) — بدون ليثيسين وبدون أويل بيندر. المربى: بدون أي إضافات.
  const _isHalawa = (r.category === 'حلاوة') || /حلاو/i.test(r.name || '');
  const _isJam = (r.category === 'مربى') || /مرب[ىي]/i.test(r.name || '');
  if (rule === 'pure_boost') return recipeSweetenerBoost(r) === 'stevia_pure' && !isDrink;
  if (_isJam) return false; // المربى مستقلة بذاتها - ممنوع أي إضافات تلقائية
  if (_isHalawa) {
    // مسموح هيمونة فقط (تضاف كنسبة محددة في الريسيبي أو يدويًا) — نمنع أي إضافة تلقائية أخرى
    return false;
  }
  // ⛔ حارس ثابت: الهيمونة/الأويل بيندر للسبريد فقط — وظيفتهما منع فصلان الزيت في السبريد.
  //    أي تركيبة شوكولاتة أو أي تركيبة فيها زبدة كاكاو حقيقية أو كوكوماس مفيهاش فصلان زيت
  //    وممنوع يدخلوها نهائياً، مهما كانت قيمة rule أو appliesTo في ملف التركيبات.
  const _isOilBinderAdd = /هيمون|رابط الزيت|Oil Binder/i.test(a.name || '');
  const _hasRealCocoaFat = !!r.usesCocoamas ||
    recipeIngHas(r, ['كوكوماس', 'كوكو ماس', 'كاكوماس']) ||
    (r.ings || r.ingredients || []).some(i => {
      const nm = (i.n || i.name || '');
      return (nm.includes('زبدة كاكاو') || nm.includes('زبده كاكاو')) && !nm.includes('بديل');
    });
  // لو المكوّن ده مكتوب بالفعل جوه التركيبة → ما يتضافش تاني كملحق (منع التكرار)
  const _addKey = /PGPR/i.test(a.name || '') ? 'PGPR' : /ليثيسين/.test(a.name || '') ? 'ليثيسين'
                : /هيمون/.test(a.name || '') ? 'هيمون' : /رابط الزيت|Oil Binder|اويل بيندر|أويل بندر/i.test(a.name || '') ? 'رابط الزيت'
                : /^ملح$/.test((a.name||'').trim()) ? 'ملح'
                : /سكرالوز/.test(a.name || '') ? 'سكرالوز'
                : /سيليكا/.test(a.name || '') ? 'سيليكا' : null;
  if (_addKey && recipeIngHas(r, _addKey === 'رابط الزيت' ? ['رابط الزيت', 'Oil Binder', 'اويل بيندر', 'أويل بندر'] : [_addKey])) return false;

  // ⛔ PGPR للشوكولاتة بس (طول السنة) — ممنوع في السبريد والمشروبات
  if (/PGPR/i.test(a.name || '')) return isChocolateRecipe(r) && !isDrink;
  if (_isOilBinderAdd) return isSpreadKind(r) && !_hasRealCocoaFat;
  if (rule === 'spread_only')   return isSpreadKind(r) && !_hasRealCocoaFat;
  if (rule === 'chocolate_only') return isChocolateRecipe(r) && !isDrink;

  if (rule === 'drink_only')    return isDrink;
  if (rule === 'non_drink')     return !isDrink;
  // السكرالوز الملحق: 0.1 جم/كجم — يشتغل بس لو خانة «معزز التحلية» في التركيبة مضبوطة على سكرالوز (البيور بيحل محله)
  if (rule === 'if_erythritol') return recipeSweetenerBoost(r) === 'sucralose' && !isDrink;

  // 3) appliesTo القديم - حسب النوع المكتشف
  const types = (a.appliesTo || 'الكل').split(',').map(s => s.trim());
  return types.includes('الكل') || types.includes(kind) || types.includes(r.type);
}

// حساب كمية الملحق (إضافي على 100% - يحسب على وزن الإنتاج الفعلي)
function additiveAmount(a, baseQty) {
  if (a.unit === '%') return (a.value / 100) * baseQty;
  if (a.unit === 'جرام/كجم') return a.value * baseQty;
  return a.value * baseQty;
}
function additiveUnit(a, productUnit) {
  if (a.unit === 'جرام/كجم') return 'جرام';
  return productUnit || 'كجم';
}
const nowISO = () => new Date().toISOString();
const uid = () => 'ord_' + new Date().toISOString().replace(/[^0-9]/g,'').slice(0,17) + Math.floor(Math.random()*1000);

function toast(msg, kind='info') {
  const icons = { success:'✓', warning:'⚠', danger:'✕', info:'ℹ' };
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.innerHTML = `<div class="ico">${icons[kind]||'ℹ'}</div><div class="msg">${esc(msg)}</div>`;
  $('#toasts').appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 350); }, 2800);
}

// ============== THEME ==============
const CF_THEMES = [['dark', '🎵 تيك توك (أسود)'], ['light', '☀️ فاتح'], ['navy', '🌌 كحلي حديث'], ['cocoa', '🍫 شوكولاتة دافئة'], ['royal', '👑 سونج هو الملكي'], ['purple', '🟣 بنفسجي نيون'], ['emerald', '🌿 زمردي'], ['rose', '🌸 وردي ناعم'], ['shadow', '👑 ملك الظلال — جين وو'], ['factory', '🏭 مصنع جاناشتي (كريمي ذهبي)'], ['orange', '🟠 أسود برتقالي'], ['petrol', '🧪 بترولي وبرتقالي'], ['black', '🟢 أسود وأخضر'], ['navy2', '🔮 كحلي وموف'], ['violet', '💜 بنفسجي وأزرق وذهبي'], ['olive', '🫒 زيتي وهوت بينك'], ['maroon', '🍷 نبيتي وتركواز']];
function applyTheme(t) {
  if (!CF_THEMES.some(x => x[0] === t)) t = 'shadow';
  document.documentElement.setAttribute('data-theme', t);
  localStorage.setItem('cfp-theme', t);
  try { document.documentElement.classList.toggle('no-anim', localStorage.getItem('cfp-anim-off') === '1'); } catch (e) {}
  const lbl = (CF_THEMES.find(x => x[0] === t) || [])[1] || t;
  const btn = document.getElementById('themeToggle');
  if (btn) { btn.title = 'ثيم البرنامج: ' + lbl + ' — اضغط للتبديل بين الثيمات'; btn.textContent = '🎨 الثيم: ' + lbl; }
  ['payrollFrame', 'checklistsFrame', 'logbooksFrame'].forEach(id => { try { document.getElementById(id)?.contentWindow?.postMessage({ type: 'cfp-theme', theme: t }, '*'); } catch (e) {} });
}
if (!localStorage.getItem('cfp-theme-v2')) { localStorage.setItem('cfp-theme-v2', '1'); localStorage.setItem('cfp-theme', 'shadow'); }
applyTheme(localStorage.getItem('cfp-theme') || 'shadow');
$('#themeToggle').addEventListener('click', () => {
  const cur = document.documentElement.getAttribute('data-theme');
  const i = Math.max(0, CF_THEMES.findIndex(x => x[0] === cur));
  const nxt = CF_THEMES[(i + 1) % CF_THEMES.length];
  applyTheme(nxt[0]);
  toast('🎨 ثيم البرنامج: ' + nxt[1], 'success');
  if (nxt[0] === 'shadow') setTimeout(() => toast('👑 ملك الظلال — جين وو... Arise! قم!', 'success'), 400);
});
['payrollFrame', 'checklistsFrame', 'logbooksFrame'].forEach(id => { const f = document.getElementById(id); if (f) f.addEventListener('load', () => { try { f.contentWindow.postMessage({ type: 'cfp-theme', theme: document.documentElement.getAttribute('data-theme') }, '*'); } catch (e) {} }); });

// ============== FILE SYSTEM ==============
// 🧠 تذكّر آخر مجلد: بنحفظ "مقبض المجلد" في IndexedDB عشان البرنامج يفتح عليه تلقائيًا
// (المتصفح لسه بيطلب تأكيد مرة واحدة لكل جلسة جديدة — لكن من غير ما تدور على المجلد تاني)
function idbOpen() {
  return new Promise((res, rej) => {
    if (!('indexedDB' in window)) return rej(new Error('no-idb'));
    const rq = indexedDB.open('cfp-fs', 1);
    rq.onupgradeneeded = () => { try { rq.result.createObjectStore('handles'); } catch (e) {} };
    rq.onsuccess = () => res(rq.result);
    rq.onerror = () => rej(rq.error);
    rq.onblocked = () => rej(new Error('idb-blocked'));
  });
}
async function idbPut(key, val) {
  try {
    const db = await idbOpen();
    return await new Promise((res, rej) => {
      const tx = db.transaction('handles', 'readwrite');
      tx.objectStore('handles').put(val, key);
      tx.oncomplete = () => res(true);
      tx.onerror = () => rej(tx.error);
    });
  } catch (e) { return false; }
}
async function idbGet(key) {
  try {
    const db = await idbOpen();
    return await new Promise((res, rej) => {
      const tx = db.transaction('handles', 'readonly');
      const rq = tx.objectStore('handles').get(key);
      rq.onsuccess = () => res(rq.result || null);
      rq.onerror = () => rej(rq.error);
    });
  } catch (e) { return null; }
}
async function resumeFolder() {
  const h = await idbGet('dir');
  if (!h) return false;
  try {
    let perm = await h.queryPermission({ mode: 'readwrite' });
    if (perm !== 'granted') perm = await h.requestPermission({ mode: 'readwrite' });
    if (perm !== 'granted') { toast('لازم تسمح للمتصفح بالوصول للمجلد عشان يفتح البيانات', 'warning'); return false; }
    STATE.dirHandle = h;
    await loadAll();
    $('#connectPrompt').classList.remove('show');
    toast('⚡ تم فتح آخر مجلد تلقائيًا: ' + h.name, 'success');
    return true;
  } catch (e) {
    return false;
  }
}
async function pickFolder() {
  try {
    STATE.dirHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
    await idbPut('dir', STATE.dirHandle);
    await loadAll();
    $('#connectPrompt').classList.remove('show');
    toast('تم الاتصال بالمجلد بنجاح', 'success');
  } catch (e) {
    if (e.name !== 'AbortError') toast('فشل فتح المجلد: ' + e.message, 'danger');
  }
}

const DATA_FILES = ['recipes.json', 'orders.json', 'session.json', 'inventory.json', 'errors.json', 'packaging.json', 'cleaning.json', 'quality.json', 'factory_pro_db.json', 'finished.json', 'wip.json', 'sales.json', 'daily.json', 'payroll.json'];
const BACKUP_KEY_BY_FILE = { 'recipes.json': 'recipes', 'orders.json': 'orders', 'session.json': 'session', 'inventory.json': 'inventory', 'errors.json': 'errors', 'packaging.json': 'packaging', 'cleaning.json': 'cleaning', 'quality.json': 'quality', 'factory_pro_db.json': 'proDb', 'finished.json': 'finished', 'wip.json': 'wip', 'sales.json': 'sales', 'daily.json': 'daily', 'payroll.json': 'payroll' };
function backupStateForFile(name) {
  switch (name) {
    case 'recipes.json': return STATE.recipes;
    case 'orders.json': return STATE.orders;
    case 'session.json': return STATE.session;
    case 'inventory.json': return STATE.inventory;
    case 'errors.json': return STATE.errors;
    case 'packaging.json': return STATE.packaging;
    case 'cleaning.json': return STATE.cleaning;
    case 'quality.json': return STATE.quality;
    case 'factory_pro_db.json': return STATE.proDb;
    case 'finished.json': return STATE.finished;
    case 'wip.json': return STATE.wip;
    case 'sales.json': return STATE.sales;
    case 'daily.json': return STATE.daily;
    case 'payroll.json': {
      try { const b = JSON.parse(localStorage.getItem(PAYROLL_LS_KEY) || 'null'); if (b) return b; } catch (e) {}
      const m = _readLocal('payroll.json');
      return m === undefined ? null : m;
    }
  }
  return null;
}
const SAVE_HEALTH_KEY = 'GANACHTI_SAVE_HEALTH_V1';
let _saveHealth = { files: {}, failures: 0, lastBackupAt: null };
try { const _h = JSON.parse(localStorage.getItem(SAVE_HEALTH_KEY) || 'null'); if (_h && typeof _h === 'object') _saveHealth = Object.assign(_saveHealth, _h); } catch (e) {}
let _sessionFailures = 0;
function persistSaveHealth() { try { localStorage.setItem(SAVE_HEALTH_KEY, JSON.stringify(_saveHealth)); } catch (e) {} }
function noteSaveResult(name, ok, errorMsg) {
  _saveHealth.files = _saveHealth.files || {};
  const rec = _saveHealth.files[name] || (_saveHealth.files[name] = {});
  rec.lastTryAt = new Date().toISOString();
  if (ok) { rec.lastOkAt = rec.lastTryAt; rec.lastError = null; }
  else { rec.lastErrorAt = rec.lastTryAt; rec.lastError = String(errorMsg || 'failed').slice(0, 200); _saveHealth.failures = (_saveHealth.failures || 0) + 1; _sessionFailures++; }
  persistSaveHealth();
}
function storageUsage() {
  let bytes = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && (k.indexOf('GANACHTI_DB_') === 0 || k === 'GANACHTI_MONTHLY_BROWSER_V1')) {
      const v = localStorage.getItem(k) || '';
      bytes += (k.length + v.length) * 2;
    }
  }
  return { bytes: bytes, budget: 5242880 };
}
function showSaveBanner(msg) {
  let b = document.getElementById('saveErrorBanner');
  if (!b) {
    b = document.createElement('div');
    b.id = 'saveErrorBanner';
    b.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99999;background:#B91C1C;color:#fff;font-weight:800;font-size:13px;padding:9px 44px 9px 14px;text-align:center;box-shadow:0 4px 18px rgba(0,0,0,.35)';
    b.innerHTML = '<button type="button" aria-label="إغلاق" style="position:absolute;left:8px;top:5px;background:transparent;border:0;color:#fff;font-size:17px;cursor:pointer">✕</button><span></span>';
    b.querySelector('button').onclick = () => b.remove();
    document.body.appendChild(b);
  }
  b.querySelector('span').textContent = msg;
}
function markCorrupt(name, rawText) {
  STATE._corruptFiles = STATE._corruptFiles || {};
  if (STATE._corruptFiles[name]) return;
  STATE._corruptFiles[name] = new Date().toISOString();
  try { localStorage.setItem('GANACHTI_DB_' + name + '.corrupt-' + Date.now(), String(rawText || '').slice(0, 2000000)); } catch (e) {}
  showSaveBanner('⚠️ ملف تالف: ' + name + ' — اتحفظت نسخة منه ولم تتم الكتابة فوقه. راجع النسخة الاحتياطية قبل أي حفظ.');
}
const SERVER_MODE = (location.protocol === 'http:' || location.protocol === 'https:');
let _apiAvailable = null; // null=unknown, true/false
let _staticJsonAvailable = null; // null=unknown, true/false (cache static 404 once)
async function _probeApi() {
  if (_apiAvailable !== null) return _apiAvailable;
  if (!SERVER_MODE) { _apiAvailable = false; return false; }
  try {
    const r = await fetch('/__api/read?name=__probe__', { credentials: 'same-origin', cache: 'no-store' });
    // our server returns 200 "null" for missing; 401 when not authed. Static hosts return 404/405.
    _apiAvailable = (r.status === 200 || r.status === 401 || r.status === 403);
  } catch (e) { _apiAvailable = false; }
  return _apiAvailable;
}
function _readLocal(name) {
  try { const ls = localStorage.getItem('GANACHTI_DB_' + name); if (ls) return JSON.parse(ls); }
  catch (e) { try { markCorrupt(name, localStorage.getItem('GANACHTI_DB_' + name)); } catch (_) {} }
  return undefined;
}
function _writeLocal(name, data) {
  try { localStorage.setItem('GANACHTI_DB_' + name, JSON.stringify(data)); return true; }
  catch (e) { console.warn('localStorage write failed', name, e); return false; }
}
async function readJSON(name, fallback) {
  const _seed = () => {
    try { if (window.__SEED_DATA__ && window.__SEED_DATA__[name] != null) return JSON.parse(JSON.stringify(window.__SEED_DATA__[name])); } catch (e) {}
    const local = _readLocal(name);
    if (local !== undefined) return local;
    return fallback;
  };
  if (SERVER_MODE) {
    const hasApi = await _probeApi();
    if (hasApi) {
      try {
        const r = await fetch('/__api/read?name=' + encodeURIComponent(name), { credentials: 'same-origin', cache: 'no-store' });
        if (r.status === 401) { window.location.href = '/__login'; return fallback; }
        if (!r.ok) { const local = _readLocal(name); return local !== undefined ? local : _seed(); }
        const txt = await r.text();
        if (!txt || txt === 'null') { const local = _readLocal(name); return local !== undefined ? local : _seed(); }
        let data;
        try { data = JSON.parse(txt); } catch (e) { markCorrupt(name, txt); const local = _readLocal(name); return local !== undefined ? local : _seed(); }
        _writeLocal(name, data); // keep a local mirror for offline/cloud mode
        return data;
      } catch (e) { const local = _readLocal(name); return local !== undefined ? local : _seed(); }
    }
    // Static hosting (no backend API): use local mirror, then try static JSON file, then seed
    const local = _readLocal(name);
    if (local !== undefined) return local;
    // Static host without data files: remember after first 404 instead of retrying for every file
    if (_staticJsonAvailable === false) return _seed();
    try {
      const r = await fetch('./' + encodeURIComponent(name), { cache: 'no-store' });
      if (r.status === 404 || r.status === 405) { _staticJsonAvailable = false; return _seed(); }
      if (r.ok) {
        const txt = await r.text();
        if (txt && txt !== 'null') {
          let data;
          try { data = JSON.parse(txt); } catch (e) { markCorrupt(name, txt); const local = _readLocal(name); return local !== undefined ? local : _seed(); }
          _writeLocal(name, data);
          return data;
        }
      }
    } catch (e) { _staticJsonAvailable = false; }
    return _seed();
  }
  if (!STATE.dirHandle) {
    // وضع أوفلاين / هاتف فقط: استرجاع البيانات من مخزن المتصفح كمان عشان التعديلات متضيعش
    const local = _readLocal(name);
    if (local !== undefined) return local;
    return _seed();
  }
  try {
    const fh = await STATE.dirHandle.getFileHandle(name);
    const file = await fh.getFile();
    const txt = await file.text();
    const data = JSON.parse(txt);
    _writeLocal(name, data);
    return data;
  } catch (e) {
    return fallback;
  }
}

const _cfpTabId = (() => { try { let t = sessionStorage.getItem('cfp_tab_id'); if (!t) { t = 'tab_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); sessionStorage.setItem('cfp_tab_id', t); } return t; } catch (e) { return 'tab_' + Math.random().toString(36).slice(2, 10); } })();
async function _cfpAcquireLocalLock(timeoutMs) {
  const KEY = 'cfp_write_lock_v1'; const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    let cur = null;
    try { cur = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!cur || cur.tab === _cfpTabId || (Date.now() - Number(cur.at || 0) > 15000)) {
      try { localStorage.setItem(KEY, JSON.stringify({ tab: _cfpTabId, at: Date.now() })); } catch (e) {}
      const hb = setInterval(() => { try { const c2 = JSON.parse(localStorage.getItem(KEY) || 'null'); if (c2 && c2.tab === _cfpTabId) localStorage.setItem(KEY, JSON.stringify({ tab: _cfpTabId, at: Date.now() })); } catch (e) {} }, 4000);
      return () => { clearInterval(hb); try { const c3 = JSON.parse(localStorage.getItem(KEY) || 'null'); if (c3 && c3.tab === _cfpTabId) localStorage.removeItem(KEY); } catch (e) {} };
    }
    await new Promise(r => setTimeout(r, 40));
  }
  return null;
}
async function writeJSON(name, data) {
  try {
    if (window.navigator && navigator.locks && navigator.locks.request && !(typeof STATE !== 'undefined' && STATE._cfpInWriteLock)) {
      return await navigator.locks.request('ganachti-pro-write', { mode: 'exclusive' }, async () => {
        STATE._cfpInWriteLock = true;
        try { return await _cfpWriteJSONImpl(name, data); } finally { STATE._cfpInWriteLock = false; }
      });
    }
  } catch (e) { /* fall through to localStorage lock */ }
  const _rel = await _cfpAcquireLocalLock(6000);
  if (!_rel) {
    const msg = 'حفظ مرفوض مؤقتًا للملف: ' + name + ' — تبويب آخر بيحفظ دلوقتي. جرّب تاني بعد ثواني.';
    try { if (typeof noteSaveResult === 'function') noteSaveResult(name, false, msg); if (typeof showSaveBanner === 'function') showSaveBanner('⛔ ' + msg); } catch (e) {}
    writeJSON.lastResult = { ok: false, mode: 'tab-lock-timeout', error: msg, file: name, at: new Date().toISOString() };
    return false;
  }
  try { return await _cfpWriteJSONImpl(name, data); } finally { _rel(); }
}
async function _cfpWriteJSONImpl(name, data) {
  if (STATE._corruptFiles && STATE._corruptFiles[name] && !(data && data.__forceWrite)) {
    const msg = 'حفظ مرفوض للملف التالف: ' + name + ' — استعد من نسخة احتياطية أولًا';
    noteSaveResult(name, false, msg);
    showSaveBanner('⛔ ' + msg);
    writeJSON.lastResult = { ok: false, mode: 'blocked-corrupt', error: msg, file: name, at: new Date().toISOString() };
    return false;
  }
  const localOk = _writeLocal(name, data); // always keep a local mirror
  // schedule cloud sync (debounced) when signed in
  try { if (typeof cloudSchedulePush === 'function') cloudSchedulePush(name); } catch (e) {}
  if (SERVER_MODE) {
    const hasApi = await _probeApi();
    if (hasApi) {
      try {
        const r = await fetch('/__api/write?name=' + encodeURIComponent(name), {
          method: 'POST', credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data, null, 2)
        });
        if (r.status === 401) { window.location.href = '/__login'; return false; }
        if (r.ok) { noteSaveResult(name, true); writeJSON.lastResult = { ok: true, mode: 'server', file: name, at: new Date().toISOString() }; return true; }
        noteSaveResult(name, localOk, localOk ? null : 'server write failed (status ' + r.status + ')');
        if (!localOk) showSaveBanner('⚠️ فشل حفظ الملف: ' + name + ' — مساحة التخزين ممتلئة غالبًا. صدّر نسخة احتياطية فورًا.');
        writeJSON.lastResult = { ok: !!localOk, mode: 'local-fallback', error: localOk ? null : 'write failed', file: name, at: new Date().toISOString() };
        return localOk; // API failed: keep local
      } catch (e) {
        noteSaveResult(name, localOk, localOk ? null : ('network: ' + (e && e.message || e)));
        if (!localOk) showSaveBanner('⚠️ فشل حفظ الملف: ' + name + ' — مساحة تخزين المتصفح ممتلئة. صدّر نسخة احتياطية فورًا.');
        writeJSON.lastResult = { ok: !!localOk, mode: 'local-catch', error: localOk ? null : String(e && e.message || e), file: name, at: new Date().toISOString() };
        return localOk;
      }
    }
    // Static hosting (no backend): local mirror is the source of truth
    noteSaveResult(name, localOk, localOk ? null : 'localStorage write failed (quota?)');
    if (!localOk) showSaveBanner('⚠️ فشل حفظ الملف: ' + name + ' — مساحة تخزين المتصفح ممتلئة. صدّر نسخة احتياطية فورًا.');
    writeJSON.lastResult = { ok: !!localOk, mode: 'local', error: localOk ? null : 'write failed', file: name, at: new Date().toISOString() };
    return localOk;
  }
  if (!STATE.dirHandle) {
    noteSaveResult(name, localOk, localOk ? null : 'localStorage write failed (quota?)');
    if (!localOk) showSaveBanner('⚠️ فشل حفظ الملف: ' + name + ' — مساحة تخزين المتصفح ممتلئة. صدّر نسخة احتياطية فورًا.');
    writeJSON.lastResult = { ok: !!localOk, mode: 'local', error: localOk ? null : 'write failed', file: name, at: new Date().toISOString() };
    if (localOk) return true;
    toast('فشل: مسافة التخزين ممتلئة', 'danger'); return false;
  }
  try {
    const fh = await STATE.dirHandle.getFileHandle(name, { create: true });
    const w = await fh.createWritable();
    await w.write(JSON.stringify(data, null, 2));
    await w.close();
    return true;
  } catch (e) {
    toast('فشل: حفظ - ' + e.message, 'danger');
    return localOk;
  }
}

const PAYROLL_LS_KEY = 'GANACHTI_MONTHLY_BROWSER_V1';
async function restorePayrollFromFile() {
  // Also run in cloud/local mode (no dirHandle) so payroll can restore from local/cloud mirror
  // if (!STATE.dirHandle) return false;
  try {
    const fileData = await readJSON('payroll.json', null);
    if (!fileData || typeof fileData !== 'object') return false;
    const current = localStorage.getItem(PAYROLL_LS_KEY);
    const fileEmps = ((fileData.emps) || []).length;
    // بنسترجع بس لو المتصفح فاضي تمامًا (كاش/بروفايل اتمسح) — مش بنفرض نسخة فوق شغل موجود
    if (fileEmps && !current) {
      localStorage.setItem(PAYROLL_LS_KEY, JSON.stringify(fileData));
      _payrollMirrorRaw = JSON.stringify(fileData);
      toast('♻️ تم استرجاع بيانات الحضور والمرتبات من ملف payroll.json', 'success');
      return true;
    }
  } catch (e) {}
  return false;
}
async function mirrorPayrollToFile(force) {
  // WP-7 (D-07): المرآة بتتكتب دايمًا في localStorage (ومنها للسحابة) — مش بس لما في مجلد مربوط، عشان مرتبات الموبايل تترفع
  try {
    const raw = localStorage.getItem(PAYROLL_LS_KEY);
    if (!raw) return false;
    if (!force && raw === _payrollMirrorRaw) return false;
    const data = JSON.parse(raw);
    // حماية: مانمسحش ملف فيه موظفين بسبب نسخة فاضية في المتصفح
    if (((data.emps) || []).length === 0) {
      const existing = _readLocal('payroll.json');
      if (existing && ((existing.emps) || []).length > 0) {
        toast('⚠️ بيانات المرتبات في المتصفح فاضية — لم يتم استبدال ملف payroll.json الموجود لحماية بياناتك', 'warning');
        _payrollMirrorRaw = raw;
        return false;
      }
    }
    const ok = await writeJSON('payroll.json', data);
    if (ok) _payrollMirrorRaw = raw;
    return ok;
  } catch (e) { return false; }
}

// ترحيل آمن لبيانات الحلاوة بالشوكولاتة (R061): الأساس = الحلاوة السادة + 6% إسباني + 7% هولندي
function migrateBaseQtyRecipes(){
  const _rv = (STATE.recipes && STATE.recipes.schemaVersion) || 1;
  const _ov = (STATE.orders && STATE.orders.schemaVersion) || 1;
  if (_rv >= 5 && _ov >= 5) return false;
  let _beforeR = null, _beforeO = null;
  try {
    _beforeR = JSON.stringify(STATE.recipes || null);
    _beforeO = JSON.stringify(STATE.orders || null);
    try { localStorage.setItem('cfp_pre_migration_v2', JSON.stringify({ at: new Date().toISOString(), recipes: STATE.recipes, orders: STATE.orders }).slice(0, 4500000)); } catch(e) {}
  } catch(e) {}
  try {
    const recs=(STATE.recipes&&STATE.recipes.recipes)||[];
    const r=recs.find(x=>x && (x.id==='rec_0061' || x.code==='R061'));
    if(r){
      const names=(r.ingredients||[]).map(i=>String(i.name||'').trim());
      const looksOld = !r.qtyMode || (r.ingredients||[]).some(i=>Math.abs(Number(i.percentage)-88.4956)<0.01);
      const looksBase = names[0]==='حلاوة طحينية اسبريد سادة' && (r.ingredients||[]).some(i=>Number(i.percentage)===6) && (r.ingredients||[]).some(i=>Number(i.percentage)===7);
      if(looksOld || (looksBase && r.qtyMode!=='base')){
        r.qtyMode='base';
        r.ingredients=[
          {name:'حلاوة طحينية اسبريد سادة', percentage:100},
          {name:'كاكاو اسباني', percentage:6, cat:'كاكاو'},
          {name:'كاكاو هولندي', percentage:7, cat:'كاكاو'}
        ];
        r.notes='مشتق حلاوة بالشوكولاتة (منتج نهائي): كمية الأمر = كمية الحلاوة السادة. يضاف عليها 6% كاكاو إسباني + 7% كاكاو هولندي (من وزن الحلاوة السادة). مثال: 20 كجم حلاوة + 1.2 كجم إسباني + 1.4 كجم هولندي = 22.6 كجم إجمالي.';
      }
    }
    // R057 حلاوة طحينية اسبريد سادة: توحيد النسب الصحيحة (إزالة الكسور)
    const r57=recs.find(x=>x && (x.id==='rec_0057' || x.code==='R057'));
    if(r57){
      const ings=r57.ingredients||[];
      const hasOld = ings.some(i=>Math.abs(Number(i.percentage)-68.8553)<0.01 || Math.abs(Number(i.percentage)-68.855)<0.01 || Math.abs(Number(i.percentage)-9.8365)<0.01);
      const already = ings.some(i=>String(i.name||'').includes('سمسم') && Number(i.percentage)===70) && ings.some(i=>String(i.name||'').includes('إريثريتول') && Number(i.percentage)===5);
      if(hasOld || !already){
        r57.ingredients=[
          {name:'سمسم فاتح',percentage:70,cat:'مكسرات وحبوب'},
          {name:'شورتنج',percentage:10,cat:'زيوت ودهون'},
          {name:'جوز هند',percentage:6.5,cat:'زيوت ودهون'},
          {name:'بولي (بولي ديكستروز)',percentage:10,cat:'ألياف'},
          {name:'سكر اريثريتول',percentage:5,cat:'محليات'},
          {name:'مستخلص سكرالوز',percentage:0.05,cat:'محليات'},
          {name:'ملح',percentage:0.1,cat:'إضافات'},
          {name:'فانيليا',percentage:0.05,cat:'إضافات'},
          {name:'هيمونه',percentage:0.5,cat:'إضافات'}
        ];
        const extra='المكونات الصغيرة محسوبة على 80 كجم: فانيليا 40جم (0.05%)، ملح 80جم (0.1%)، سكرالوز 40جم (0.05%)، هيمونة 400جم (0.5%).';
        if(!String(r57.notes||'').includes(extra)) r57.notes=((r57.notes? r57.notes+'\n':'' )+extra);
      }
    }
    // R058 حلاوة طحينية اسبريد بالبندق: الأساس = الحلاوة السادة (100%) + 10% بندق (7.5% مجروش + 2.5% نخالة)
    const r58=recs.find(x=>x && (x.id==='rec_0058' || x.code==='R058'));
    if(r58){
      const ings58=r58.ingredients||[];
      const already58 = r58.qtyMode==='base'
        && ings58.length===3
        && ings58.some(i=>String(i.name||'').includes('مجروش') && Number(i.percentage)===7.5)
        && ings58.some(i=>String(i.name||'').includes('نخالة') && Number(i.percentage)===2.5);
      if(!already58){
        r58.qtyMode='base';
        r58.ingredients=[
          {name:'حلاوة طحينية اسبريد سادة', percentage:100},
          {name:'مجروش بندق', percentage:7.5, cat:'مكسرات'},
          {name:'نخالة بندق', percentage:2.5, cat:'مكسرات'}
        ];
        r58.notes='مشتق حلاوة بالبندق (منتج نهائي): كمية الأمر = كمية الحلاوة السادة (100%). يضاف عليها 10% بندق من وزن الحلاوة السادة (7.5% مجروش بندق + 2.5% نخالة بندق). مثال: 40 كجم حلاوة + 3 كجم مجروش بندق + 1 كجم نخالة بندق = 44 كجم إجمالي.';
        r58.updated_at=new Date().toISOString();
      }
    }
    const orders=(STATE.orders&&STATE.orders.orders)||[];
    orders.forEach(o=>{
      if(o && o.number===56 && !String(o.konshActual||'').includes('نقص')){
        o.konshActual = (String(o.konshActual||'').trim() + ' (السبب: نقص الإريثريتول في المخزن — حوالي 4 كجم فقط — فتم الاستكمال ببولي ديكستروز وستيفيا بليند لمعادلة كمية المواد الصلبة في التركيبة)').trim();
      }
      if(o && o.number===57 && !String(o.konshActual||'').includes('نقص')){
        o.konshActual = (String(o.konshActual||'').trim() + ' (السبب: نقص الإريثريتول في المخزن، فتم الاستكمال ببولي ديكستروز وستيفيا بليند لمعادلة كمية المواد الصلبة في التركيبة)').trim();
      }
      if(o && (o.recipe_id==='rec_0058' || o.code==='R058') && o.number===73 && !o._r058NoteAdded){
        o.quantityNote='كمية الأساس = 40 كجم حلاوة سادة + 4 كجم بندق (3 كجم مجروش + 1 كجم نخالة) = 44 كجم إجمالي';
        o._r058NoteAdded=true;
      }
      if(o && o.recipe_id==='rec_0061' && !o._baseQtyMigrated){
        const q=Number(o.quantity)||0;
        if(o.number===68 && Math.abs(q-23)<0.5){ o.quantity=+(q/1.13).toFixed(3); o._baseQtyMigrated=true; o.quantityNote='كمية الأساس (الحلاوة السادة) — الكاكاو 6%+7% يضاف عليها'; }
        else if(Math.abs(q-28.25)<0.5){ o.quantity=25; o._baseQtyMigrated=true; o.quantityNote='كمية الأساس (الحلاوة السادة) — الكاكاو 6%+7% يضاف عليها'; }
      }
    });
    /*DEC2026_SYNC_V2*/
    // R059 حلاوة باللوز: أساس 100% + 10% لوز
    const r59=recs.find(x=>x && (x.id==='rec_0059' || x.code==='R059'));
    if(r59 && (r59.qtyMode!=='base' || !(r59.ingredients||[]).some(i=>Number(i.percentage)===10))){
      r59.qtyMode='base';
      r59.ingredients=[
        {name:'حلاوة طحينية اسبريد سادة', percentage:100},
        {name:'لوز', percentage:10, cat:'مكسرات'}
      ];
      r59.notes='مشتق حلاوة باللوز (منتج نهائي): كمية الأمر = كمية الحلاوة السادة (100%). يضاف عليها 10% لوز من وزن الحلاوة السادة نفسها (إجمالي 110% من الأساس).';
      r59.updated_at='2026-12-23T11:00:00.000Z';
    }
    // R060 حلاوة بالسوداني: أساس 100% + 10% فول سوداني
    const r60=recs.find(x=>x && (x.id==='rec_0060' || x.code==='R060'));
    if(r60 && (r60.qtyMode!=='base' || !(r60.ingredients||[]).some(i=>Number(i.percentage)===10))){
      r60.qtyMode='base';
      r60.ingredients=[
        {name:'حلاوة طحينية اسبريد سادة', percentage:100},
        {name:'فول سوداني', percentage:10, cat:'مكسرات'}
      ];
      r60.notes='مشتق حلاوة بالسوداني (منتج نهائي): كمية الأمر = كمية الحلاوة السادة (100%). يضاف عليها 10% فول سوداني من وزن الحلاوة السادة نفسها (إجمالي 110% من الأساس).';
      r60.updated_at='2026-12-23T11:00:00.000Z';
    }
    // نسخ الستيفيا بيور الموازية (R068..R073) + R074 دارك قهوة تركي
    const _newRecs = [{"id": "rec_0068", "code": "R068", "name": "حلاوة طحينية اسبريد سادة (ستيفيا بيور)", "unit": "كجم", "type": "أساسي", "category": "حلاوة", "ingredients": [{"name": "سمسم فاتح", "percentage": 70, "cat": "مكسرات وحبوب"}, {"name": "شورتنج", "percentage": 10, "cat": "زيوت ودهون"}, {"name": "جوز هند", "percentage": 6.5, "cat": "زيوت ودهون"}, {"name": "بولي (بولي ديكستروز)", "percentage": 10, "cat": "ألياف"}, {"name": "سكر اريثريتول", "percentage": 5, "cat": "محليات"}, {"name": "ستيفيا بيور", "percentage": 0.125, "cat": "محليات"}, {"name": "ملح", "percentage": 0.1, "cat": "إضافات"}, {"name": "فانيليا", "percentage": 0.05, "cat": "إضافات"}, {"name": "هيمونه", "percentage": 0.5, "cat": "إضافات"}], "notes": "نسخة موازية بالستيفيا بيور من R057 (حلاوة طحينية اسبريد سادة): 0.05% سكرالوز → 0.125% ستيفيا بيور (ضعف ونصف = 2.5× نسبة السكرالوز — لا يُضاف سكرالوز تلقائيًا). اسبريد الحلاوة السادة (منتج تام + وسيط لمشتقات الحلاوة). طريقة التحضير: (1) المطحنة: زيت جوز هند 1300 جم + شورتنج 2000 جم + سمسم 14000 جم = 17.3 كجم/دفعة طحن، تُكرر 4 مرات (إجمالي 69.2 كجم) وتُنقل كل دفعة بعد الطحن للكونش 80 كجم. (2) الكونش (بعد تجميع 4 دفعات الطحن): يضاف بولي ديكستروز 8000 جم + إريثريتول مطحون 4000 جم + مستخلص سكرالوز 30 جم (أو بديل: مستخلص ستيفيا 80 جم) + ملح 60 جم + فانيليا 40 جم. إجمالي الدفعة = 81.33 كجم. ملاحظة: كل الكميات محسوبة لكونش 80 كجم (دفعة فعلية ~81.33 كجم). | تحديث: يُضاف هيمونة 0.4% فقط. بدون ليثيسين وبدون أويل بيندر. | تصنيف: تُباع كمنتج نهائي وتُستخدم كوسيط داخل مشتقات الحلاوة.\nالمكونات الصغيرة محسوبة على 80 كجم: فانيليا 40جم (0.05%)، ملح 80جم (0.1%)، سكرالوز 40جم (0.05%)، هيمونة 400جم (0.5%).", "created_at": "2026-12-23T11:00:00.000Z", "updated_at": "2026-12-23T11:00:00.000Z", "qualityChecks": [], "productionSteps": [], "sweet": "", "sweetPct": 0, "coconut": 0, "spreadOil": 0, "olein": 0, "cbutter": 0, "cbutterType": "بديل زبدة كاكاو", "coconutChoc": 0, "usesCocoamas": false, "cocoamasPct": 0, "productKind": "both", "variantOf": "R057", "sweetenerVariant": "stevia_pure", "skipAutoSucralose": true}, {"id": "rec_0069", "code": "R069", "name": "مربى فراولة (ستيفيا بيور)", "unit": "كجم", "type": "أساسي", "category": "مربى", "ingredients": [{"name": "فراولة", "cat": "فواكه", "percentage": 75.5544}, {"name": "ايزومالت", "cat": "محليات", "percentage": 3.7777}, {"name": "بولي (بولي ديكستروز)", "cat": "ألياف", "percentage": 18.8886}, {"name": "بكتين", "cat": "إضافات", "percentage": 1.1333}, {"name": "ستيفيا بيور", "percentage": 0.0945, "cat": "محليات"}, {"name": "حمض ستريك", "cat": "إضافات", "percentage": 0.5667}, {"name": "سوربات بوتاسيوم", "cat": "إضافات", "percentage": 0.0378}, {"name": "انتي فومنج", "cat": "إضافات", "percentage": 0.0038}], "notes": "نسخة موازية بالستيفيا بيور من R062 (مربى فراولة (ستيفيا/بدون سكر مضاف)): 0.0378% سكرالوز → 0.0945% ستيفيا بيور (ضعف ونصف = 2.5× نسبة السكرالوز — لا يُضاف سكرالوز تلقائيًا). مربى فراولة بالستيفيا/سكرالوز (دفعة مرجعية 20 كجم فاكهة). النسب لكل 1 كجم فاكهة: إيزومالت 5% من وزن الفاكهة (يُضاف بعد 90°م بعد الطحن والتسوية)؛ بكتين 15 جم/كجم فاكهة (بعد 90°م)؛ بولي ديكستروز 25% من وزن الفاكهة (يُضاف بالتدريج قبل 90°م لمنع التكتل)؛ سكرالوز 0.5 جم/كجم فاكهة؛ حمض ستريك 0.5 جم لكل 1 جم بكتين (يُذاب في محلول 50:50 ماء)؛ سوربات بوتاسيوم 0.5 جم/كجم فاكهة (محلول 50:50 ماء)؛ انتي فومنج 1 جم للتركيبة كلها. تُصب ساخنة في برطمانات زجاج. تنبيه تطوير: يُفضّل قياس الـ Brix/pH (هدف pH ~3.2-3.5) والبسترة حراريًا حسب سمك المربى؛ يمكن استبدال جزء من البوليديكستروز بألياف فاكهة لتحسين القوام وتقليل التبلور. | تحديث: مربى مستقلة بذاتها - لا يُضاف أي إضافات أخرى غير المذكورة في التركيبة (بدون ليثيسين/هيمونة/أويل بيندر/PGPR).", "created_at": "2026-12-23T11:00:00.000Z", "updated_at": "2026-12-23T11:00:00.000Z", "qualityChecks": [], "productionSteps": [], "sweet": "", "sweetPct": 0, "coconut": 0, "spreadOil": 0, "olein": 0, "cbutter": 0, "cbutterType": "بديل زبدة كاكاو", "coconutChoc": 0, "usesCocoamas": false, "cocoamasPct": 0, "variantOf": "R062", "sweetenerVariant": "stevia_pure", "skipAutoSucralose": true}, {"id": "rec_0070", "code": "R070", "name": "مربى تين (ستيفيا بيور)", "unit": "كجم", "type": "أساسي", "category": "مربى", "ingredients": [{"name": "تين", "cat": "فواكه", "percentage": 75.5544}, {"name": "ايزومالت", "cat": "محليات", "percentage": 3.7777}, {"name": "بولي (بولي ديكستروز)", "cat": "ألياف", "percentage": 18.8886}, {"name": "بكتين", "cat": "إضافات", "percentage": 1.1333}, {"name": "ستيفيا بيور", "percentage": 0.0945, "cat": "محليات"}, {"name": "حمض ستريك", "cat": "إضافات", "percentage": 0.5667}, {"name": "سوربات بوتاسيوم", "cat": "إضافات", "percentage": 0.0378}, {"name": "انتي فومنج", "cat": "إضافات", "percentage": 0.0038}], "notes": "نسخة موازية بالستيفيا بيور من R063 (مربى تين (ستيفيا/بدون سكر مضاف)): 0.0378% سكرالوز → 0.0945% ستيفيا بيور (ضعف ونصف = 2.5× نسبة السكرالوز — لا يُضاف سكرالوز تلقائيًا). مربى تين بالستيفيا/سكرالوز (دفعة مرجعية 20 كجم فاكهة). النسب لكل 1 كجم فاكهة: إيزومالت 5% من وزن الفاكهة (يُضاف بعد 90°م بعد الطحن والتسوية)؛ بكتين 15 جم/كجم فاكهة (بعد 90°م)؛ بولي ديكستروز 25% من وزن الفاكهة (يُضاف بالتدريج قبل 90°م لمنع التكتل)؛ سكرالوز 0.5 جم/كجم فاكهة؛ حمض ستريك 0.5 جم لكل 1 جم بكتين (يُذاب في محلول 50:50 ماء)؛ سوربات بوتاسيوم 0.5 جم/كجم فاكهة (محلول 50:50 ماء)؛ انتي فومنج 1 جم للتركيبة كلها. تُصب ساخنة في برطمانات زجاج. تنبيه تطوير: يُفضّل قياس الـ Brix/pH (هدف pH ~3.2-3.5) والبسترة حراريًا حسب سمك المربى؛ يمكن استبدال جزء من البوليديكستروز بألياف فاكهة لتحسين القوام وتقليل التبلور. | تحديث: مربى مستقلة بذاتها - لا يُضاف أي إضافات أخرى غير المذكورة في التركيبة (بدون ليثيسين/هيمونة/أويل بيندر/PGPR).", "created_at": "2026-12-23T11:00:00.000Z", "updated_at": "2026-12-23T11:00:00.000Z", "qualityChecks": [], "productionSteps": [], "sweet": "", "sweetPct": 0, "coconut": 0, "spreadOil": 0, "olein": 0, "cbutter": 0, "cbutterType": "بديل زبدة كاكاو", "coconutChoc": 0, "usesCocoamas": false, "cocoamasPct": 0, "variantOf": "R063", "sweetenerVariant": "stevia_pure", "skipAutoSucralose": true}, {"id": "rec_0071", "code": "R071", "name": "سبريد ساده حساسيه ستيفيا (ستيفيا بيور)", "unit": "كجم", "type": "أساسي", "category": "حساسية", "ingredients": [{"name": "زيت جوز هند", "cat": "زيوت ودهون", "percentage": 18}, {"name": "زيت سبريد", "cat": "زيوت ودهون", "percentage": 10}, {"name": "شورتنج", "cat": "زيوت ودهون", "percentage": 5}, {"name": "كاكاو اسباني", "cat": "كاكاو", "percentage": 2}, {"name": "كاكاو هولندي", "cat": "كاكاو", "percentage": 5}, {"name": "بولي ديكستروز", "cat": "ألياف", "percentage": 8}, {"name": "رز مطحون", "cat": "نشويات", "percentage": 30}, {"name": "ستيفيا بيور", "percentage": 0.025, "cat": "محليات"}], "notes": "نسخة موازية بالستيفيا بيور من R005 (سبريد ساده حساسيه ستيفيا): 0.01% سكرالوز (تلقائي/محلّي) → 0.025% ستيفيا بيور (ضعف ونصف = 2.5× نسبة السكرالوز — لا يُضاف سكرالوز تلقائيًا).", "created_at": "2026-12-23T11:00:00.000Z", "updated_at": "2026-12-23T11:00:00.000Z", "qualityChecks": [], "productionSteps": [], "sweet": "erythritol_stevia_pure", "sweetPct": 22, "coconut": 0, "spreadOil": 0, "olein": 0, "cbutter": 0, "cbutterType": "بديل زبدة كاكاو", "coconutChoc": 0, "usesCocoamas": false, "cocoamasPct": 0, "variantOf": "R005", "sweetenerVariant": "stevia_pure", "skipAutoSucralose": true}, {"id": "rec_0072", "code": "R072", "name": "شوكولاته ابيض استيفيا (ستيفيا بيور)", "unit": "كجم", "type": "أساسي", "category": "عادي", "ingredients": [{"name": "بديل زبدة كاكاو", "cat": "زيوت ودهون", "percentage": 26}, {"name": "زيت جوز هند", "cat": "زيوت ودهون", "percentage": 9}, {"name": "لبن", "cat": "ألبان", "percentage": 45}, {"name": "شرش", "cat": "ألبان", "percentage": 5}, {"name": "PGPR", "cat": "مستحلب", "percentage": 0.3}, {"name": "ستيفيا بيور", "percentage": 0.025, "cat": "محليات"}], "notes": "نسخة موازية بالستيفيا بيور من R049 (شوكولاته ابيض استيفيا): 0.01% سكرالوز (تلقائي/محلّي) → 0.025% ستيفيا بيور (ضعف ونصف = 2.5× نسبة السكرالوز — لا يُضاف سكرالوز تلقائيًا). شوكولاتة بيضاء ستيفيا - المجموع 100% + ملحقات تلقائية (ليثيسين صويا 0.5% + PGPR 0.3%). لا تستخدم هيمونة (للسبريدات فقط).", "created_at": "2026-12-23T11:00:00.000Z", "updated_at": "2026-12-23T11:00:00.000Z", "sweet": "erythritol_stevia_pure", "sweetPct": 15, "coconut": 0, "spreadOil": 0, "olein": 0, "cbutter": 0, "cbutterType": "بديل زبدة كاكاو", "coconutChoc": 0, "usesCocoamas": false, "cocoamasPct": 0, "qualityChecks": [], "productionSteps": [], "packagingSteps": [], "variantOf": "R049", "sweetenerVariant": "stevia_pure", "skipAutoSucralose": true}, {"id": "rec_0073", "code": "R073", "name": "سبريد بندق حساسيه ستيفيا (ستيفيا بيور)", "unit": "كجم", "type": "أساسي", "category": "حساسية", "ingredients": [{"name": "زيت جوز هند", "cat": "زيوت ودهون", "percentage": 20}, {"name": "زيت سبريد", "cat": "زيوت ودهون", "percentage": 5}, {"name": "شورتنج", "cat": "زيوت ودهون", "percentage": 5}, {"name": "كاكاو اسباني", "cat": "كاكاو", "percentage": 2}, {"name": "كاكاو هولندي", "cat": "كاكاو", "percentage": 5}, {"name": "بندق مطحون", "cat": "مكسرات", "percentage": 8}, {"name": "بولي ديكستروز", "cat": "ألياف", "percentage": 7}, {"name": "اريثيرتول", "cat": "محليات", "percentage": 22}, {"name": "رز مطحون", "cat": "نشويات", "percentage": 26}, {"name": "ستيفيا بيور", "percentage": 0.025, "cat": "محليات"}], "notes": "نسخة موازية بالستيفيا بيور من R007 (سبريد بندق حساسيه ستيفيا): 0.01% سكرالوز (تلقائي/محلّي) → 0.025% ستيفيا بيور (ضعف ونصف = 2.5× نسبة السكرالوز — لا يُضاف سكرالوز تلقائيًا).", "created_at": "2026-12-23T11:00:00.000Z", "updated_at": "2026-12-23T11:00:00.000Z", "sweet": "stevia_blend", "sweetPct": 0, "coconut": 0, "spreadOil": 0, "olein": 0, "cbutter": 0, "cbutterType": "بديل زبدة كاكاو", "coconutChoc": 0, "usesCocoamas": false, "cocoamasPct": 0, "variantOf": "R007", "sweetenerVariant": "stevia_pure", "skipAutoSucralose": true}, {"id": "rec_0074", "code": "R074", "name": "اسبريد دارك قهوة تركي — حديثة", "unit": "كجم", "type": "إضافية", "category": "قهوة", "ingredients": [{"name": "اسبريد دارك مخزن", "cat": "أساس جاهز", "percentage": 45.4615}, {"name": "اسبريد دارك مخزن عبوة 350 جم", "cat": "عبوات جاهزة", "percentage": 29.6154}, {"name": "قهوة بيور", "cat": "قهوة", "percentage": 18.7692}, {"name": "اسبريد دارك قهوة عبوة 200 جم", "cat": "عبوات جاهزة", "percentage": 6.1538}], "notes": "أُضيفت من ملف (تركيبة اسبريد دارك قهوة تركي — حديثة) بتاريخ 2026-12-21. إجمالي المرجع 13.00 كجم (5.91 + 3.85 + 2.44 + 0.80).", "created_at": "2026-12-21T12:00:00.000Z", "updated_at": "2026-12-23T11:00:00.000Z", "qualityChecks": [], "productionSteps": [], "sweet": "", "sweetPct": 0, "coconut": 0, "spreadOil": 0, "olein": 0, "cbutter": 0, "cbutterType": "بديل زبدة كاكاو", "coconutChoc": 0, "usesCocoamas": false, "cocoamasPct": 0}];
    _newRecs.forEach(nr=>{
      if(!recs.some(x=>x && (x.code===nr.code || x.id===nr.id))){ recs.push(nr); }
    });
    // مطابقة أوامر ديسمبر 2026 مع ملف الإكسيل (مرة واحدة فقط دون المساس بالريسيبي القياسية)
    if(!localStorage.getItem('ganachti_dec2026_excel_sync_v2')){
      const _nonDec = ((STATE.orders&&STATE.orders.orders)||[]).filter(o=>!String(o&&o.date||'').startsWith('2026-12'));
      const _decSync = [{"id": "ord_20261202092537229780", "number": 56, "date": "2026-12-02", "molding_date": "2026-12-02", "conching_date": "", "start_time": "", "end_time": "", "duration": "", "recipe_id": "rec_0049", "recipe_name": "شوكولاته ابيض استيفيا", "code": "R049", "quantity": 150, "unit": "كجم", "operator": "", "qa_operator": "", "status": "منجز", "lot": "L261202-001", "batch": "B043", "exp": "2027-12-02", "notes": "", "prod_maker": "", "prod_pourer": "", "prod_weigher": "", "prod_wiper": "", "prod_top_labeler": "", "prod_side_labeler": "", "prod_reviewer": "", "subs": {}, "konshActual": "أُضيف فعليًا: بولي ديكستروز 8 كجم + ستيفيا بليند 7 كجم + سكر إريثريتول 7.5 كجم + ليثيسين صويا 0.75 كجم + سكرالوز 0.015 كجم + ملح 0.15 كجم، بدل PGPR المذكور في التركيبة. الباقي (بديل زبدة 39 + زيت جوز هند 13.5 + لبن 67.5 + شرش 7.5) مطابق. (السبب: نقص كمية الإريثريتول في المخزن — حوالي 4 كجم فقط — فتم الاستكمال ببولي ديكستروز وستيفيا بليند لمعادلة كمية المواد الصلبة في التركيبة)", "created_at": "2026-12-02T09:25:37.230Z", "updated_at": "2026-12-23T11:00:00.000Z"}, {"id": "ord_2026120200069123456", "number": 69, "date": "2026-12-02", "molding_date": "2026-12-02", "conching_date": "", "start_time": "", "end_time": "", "duration": "", "recipe_id": "rec_0057", "recipe_name": "حلاوة طحينية اسبريد سادة", "code": "R057", "quantity": 60, "unit": "كجم", "operator": "", "qa_operator": "", "status": "منجز", "lot": "L261202-002", "batch": "B051", "exp": "2027-12-02", "notes": "تركيبة الحلاوة السادة (1 من 3 — الأولى): 60 كجم أساس (الفعلي 61.320 كجم)", "prod_maker": "", "prod_pourer": "", "prod_weigher": "", "prod_wiper": "", "prod_top_labeler": "", "prod_side_labeler": "", "prod_reviewer": "", "subs": {}, "konshActual": "", "created_at": "2026-12-02T10:00:00.000Z", "updated_at": "2026-12-23T11:00:00.000Z"}, {"id": "ord_20261206113238065384", "number": 57, "date": "2026-12-06", "molding_date": "2026-12-06", "conching_date": "", "start_time": "", "end_time": "", "duration": "", "recipe_id": "rec_0043", "recipe_name": "شوكولاته حساسيه ساده ستيفيا", "code": "R043", "quantity": 50, "unit": "كجم", "operator": "", "qa_operator": "", "status": "منجز", "lot": "L261206-001", "batch": "B044", "exp": "2027-12-06", "notes": "خامات مطابقة لريسيبي شوكولاته حساسيه ساده ستيفيا.", "prod_maker": "", "prod_pourer": "", "prod_weigher": "", "prod_wiper": "", "prod_top_labeler": "", "prod_side_labeler": "", "prod_reviewer": "", "subs": {}, "konshActual": "نقّص الإريثريتول 4 كجم وعوّضها: بولي ديكستروز 4 كجم + ستيفيا بليند 3 كجم + ليثيسين صويا 0.25 كجم + سكرالوز 0.005 كجم + ملح 0.5 كجم. (السبب: نقص كمية الإريثريتول في المخزن، فتم الاستكمال ببولي ديكستروز وستيفيا بليند لمعادلة كمية المواد الصلبة في التركيبة)", "created_at": "2026-12-06T11:32:38.066Z", "updated_at": "2026-12-23T11:00:00.000Z"}, {"id": "ord_2026121308260878470", "number": 58, "date": "2026-12-13", "molding_date": "2026-12-13", "conching_date": "", "start_time": "", "end_time": "", "duration": "", "recipe_id": "rec_0002", "recipe_name": "سبريد دارك ساده", "code": "R002", "quantity": 30, "unit": "كجم", "operator": "", "qa_operator": "", "status": "منجز", "lot": "L261213-001", "batch": "B045", "exp": "2027-12-13", "notes": "خامات مطابقة لنسب ريسيبي سبريد دارك ساده.", "prod_maker": "", "prod_pourer": "", "prod_weigher": "", "prod_wiper": "", "prod_top_labeler": "", "prod_side_labeler": "", "prod_reviewer": "", "subs": {}, "konshActual": "", "created_at": "2026-12-13T08:26:08.784Z", "updated_at": "2026-12-23T11:00:00.000Z"}, {"id": "ord_20261214132508770876", "number": 59, "date": "2026-12-14", "molding_date": "2026-12-14", "conching_date": "", "start_time": "", "end_time": "", "duration": "", "recipe_id": "rec_0006", "recipe_name": "سبريد ساده حساسيه سكر عادي", "code": "R006", "quantity": 50, "unit": "كجم", "operator": "", "qa_operator": "", "status": "منجز", "lot": "L261214-001", "batch": "B046", "exp": "2027-12-14", "notes": "", "prod_maker": "", "prod_pourer": "", "prod_weigher": "", "prod_wiper": "", "prod_top_labeler": "", "prod_side_labeler": "", "prod_reviewer": "", "subs": {}, "konshActual": "", "created_at": "2026-12-14T13:25:08.783Z", "updated_at": "2026-12-23T11:00:00.000Z"}, {"id": "ord_20261214202822929999", "number": 60, "date": "2026-12-14", "molding_date": "2026-12-14", "conching_date": "", "start_time": "", "end_time": "", "duration": "", "recipe_id": "rec_0056", "recipe_name": "سبريد غزه حساسيه ساده ستيفيا", "code": "R056", "quantity": 800, "unit": "كجم", "operator": "", "qa_operator": "", "status": "منجز", "lot": "L261214-002", "batch": "B047", "exp": "2027-12-14", "notes": "", "prod_maker": "", "prod_pourer": "", "prod_weigher": "", "prod_wiper": "", "prod_top_labeler": "", "prod_side_labeler": "", "prod_reviewer": "", "subs": {}, "konshActual": "", "created_at": "2026-12-14T20:28:22.943Z", "updated_at": "2026-12-23T11:00:00.000Z"}, {"id": "ord_20261214204944288882", "number": 61, "date": "2026-12-14", "molding_date": "2026-12-14", "conching_date": "", "start_time": "", "end_time": "", "duration": "", "recipe_id": "rec_0032", "recipe_name": "قهوه تركي بيور", "code": "R032", "quantity": 13, "unit": "كجم", "operator": "", "qa_operator": "", "status": "منجز", "lot": "L261214-003", "batch": "B048", "exp": "2027-12-14", "notes": "", "prod_maker": "", "prod_pourer": "", "prod_weigher": "", "prod_wiper": "", "prod_top_labeler": "", "prod_side_labeler": "", "prod_reviewer": "", "subs": {}, "konshActual": "", "created_at": "2026-12-14T20:49:44.289Z", "updated_at": "2026-12-23T11:00:00.000Z"}, {"id": "ord_20261214213644672821", "number": 62, "date": "2026-12-14", "molding_date": "2026-12-14", "conching_date": "", "start_time": "", "end_time": "", "duration": "", "recipe_id": "rec_0062", "recipe_name": "مربى فراولة (ستيفيا/بدون سكر مضاف)", "code": "R062", "quantity": 60.444, "unit": "كجم", "operator": "", "qa_operator": "", "status": "منجز", "lot": "L261214-004", "batch": "B049", "exp": "2027-12-14", "notes": "نظام الأساس: 60.444 كجم فراولة (100%) + إضافات 32.3503% = 79.998 كجم مربى (≈80 كجم)؛ الإيزومالت الفعلي 3.022 كجم مطابق للريسيبي؛ انتي فومنج 0.181 جم (3 جم/طن فاكهة = 3 ppm).", "prod_maker": "", "prod_pourer": "", "prod_weigher": "", "prod_wiper": "", "prod_top_labeler": "", "prod_side_labeler": "", "prod_reviewer": "", "subs": {}, "konshActual": "", "created_at": "2026-12-14T21:36:44.673Z", "updated_at": "2026-12-23T11:00:00.000Z"}, {"id": "ord_2026121500070123456", "number": 70, "date": "2026-12-15", "molding_date": "2026-12-15", "conching_date": "", "start_time": "", "end_time": "", "duration": "", "recipe_id": "rec_0057", "recipe_name": "حلاوة طحينية اسبريد سادة", "code": "R057", "quantity": 80, "unit": "كجم", "operator": "", "qa_operator": "", "status": "منجز", "lot": "L261215-001", "batch": "B052", "exp": "2027-12-15", "notes": "تركيبة الحلاوة السادة (2 من 3): كمية الأساس 80 كجم (الفعلي 81.760 كجم)", "prod_maker": "", "prod_pourer": "", "prod_weigher": "", "prod_wiper": "", "prod_top_labeler": "", "prod_side_labeler": "", "prod_reviewer": "", "subs": {}, "konshActual": "", "created_at": "2026-12-15T10:00:00.000Z", "updated_at": "2026-12-23T11:00:00.000Z"}, {"id": "ord_20261216122244146874", "number": 65, "date": "2026-12-16", "molding_date": "2026-12-16", "conching_date": "", "start_time": "", "end_time": "", "duration": "", "recipe_id": "rec_0001", "recipe_name": "سبريد دارك بندق", "code": "R001", "quantity": 30, "unit": "كجم", "operator": "م.آيه", "qa_operator": "", "status": "منجز", "lot": "L261216-002", "batch": "B052", "exp": "2027-12-16", "notes": "", "prod_maker": "", "prod_pourer": "", "prod_weigher": "", "prod_wiper": "", "prod_top_labeler": "", "prod_side_labeler": "", "prod_reviewer": "", "subs": {}, "konshActual": "", "created_at": "2026-12-16T12:22:44.146Z", "updated_at": "2026-12-23T11:00:00.000Z"}, {"id": "ord_20261218214854196676", "number": 66, "date": "2026-12-18", "molding_date": "2026-12-18", "conching_date": "", "start_time": "", "end_time": "", "duration": "", "recipe_id": "rec_0060", "recipe_name": "حلاوة طحينية اسبريد بالسوداني", "code": "R060", "quantity": 20, "unit": "كجم", "operator": "", "qa_operator": "", "status": "قيد التنفيذ", "lot": "L261218-001", "batch": "B053", "exp": "2027-12-18", "notes": "كمية الأساس 20 كجم حلاوة + 2 كجم فول سوداني (10%) = 22.000 كجم إجمالي فعلي", "prod_maker": "", "prod_pourer": "", "prod_weigher": "", "prod_wiper": "", "prod_top_labeler": "", "prod_side_labeler": "", "prod_reviewer": "", "subs": {}, "konshActual": "", "created_at": "2026-12-18T21:48:54.197Z", "updated_at": "2026-12-23T11:00:00.000Z"}, {"id": "ord_20261220084317041845", "number": 68, "date": "2026-12-20", "molding_date": "2026-12-20", "conching_date": "", "start_time": "", "end_time": "", "duration": "", "recipe_id": "rec_0061", "recipe_name": "حلاوة طحينية اسبريد بالشوكولاتة", "code": "R061", "quantity": 20.354, "unit": "كجم", "operator": "", "qa_operator": "", "status": "قيد التنفيذ", "lot": "L261220-001", "batch": "B054", "exp": "2027-12-20", "notes": "كمية الأساس 20.354 كجم حلاوة + 6% إسباني + 7% هولندي = 23.000 كجم إجمالي فعلي", "prod_maker": "", "prod_pourer": "", "prod_weigher": "", "prod_wiper": "", "prod_top_labeler": "", "prod_side_labeler": "", "prod_reviewer": "", "subs": {}, "konshActual": "", "created_at": "2026-12-20T08:43:17.043Z", "updated_at": "2026-12-23T11:00:00.000Z"}, {"id": "ord_2026122000071123456", "number": 71, "date": "2026-12-20", "molding_date": "2026-12-20", "conching_date": "", "start_time": "", "end_time": "", "duration": "", "recipe_id": "rec_0057", "recipe_name": "حلاوة طحينية اسبريد سادة", "code": "R057", "quantity": 80, "unit": "كجم", "operator": "", "qa_operator": "", "status": "منجز", "lot": "L261220-002", "batch": "B053", "exp": "2027-12-20", "notes": "تركيبة الحلاوة السادة (3 من 3): كمية الأساس 80 كجم (الفعلي 81.760 كجم)", "prod_maker": "", "prod_pourer": "", "prod_weigher": "", "prod_wiper": "", "prod_top_labeler": "", "prod_side_labeler": "", "prod_reviewer": "", "subs": {}, "konshActual": "", "created_at": "2026-12-20T10:00:00.000Z", "updated_at": "2026-12-23T11:00:00.000Z"}, {"id": "ord_2026122100072", "number": 72, "date": "2026-12-21", "molding_date": "2026-12-21", "conching_date": "", "start_time": "", "end_time": "", "duration": "", "recipe_id": "rec_0074", "recipe_name": "اسبريد دارك قهوة تركي — حديثة", "code": "R074", "quantity": 13, "unit": "كجم", "operator": "", "qa_operator": "", "status": "تركيبة جديدة", "lot": "—", "batch": "—", "exp": "—", "notes": "أُضيفت من ملف تركيبة اسبريد دارك قهوة تركي (2026-12-21)", "prod_maker": "", "prod_pourer": "", "prod_weigher": "", "prod_wiper": "", "prod_top_labeler": "", "prod_side_labeler": "", "prod_reviewer": "", "subs": {}, "konshActual": "", "created_at": "2026-12-21T10:00:00.000Z", "updated_at": "2026-12-23T11:00:00.000Z"}, {"id": "ord_2026122200074", "number": 74, "date": "2026-12-22", "molding_date": "2026-12-22", "conching_date": "", "start_time": "", "end_time": "", "duration": "", "recipe_id": "rec_0007", "recipe_name": "سبريد بندق حساسيه ستيفيا", "code": "R007", "quantity": 50, "unit": "كجم", "operator": "ايه", "qa_operator": "", "status": "قيد التنفيذ", "lot": "L261222-001", "batch": "B057", "exp": "2027-12-22", "notes": "رقم الأمر في صورة التطبيق الأصلية: #71 | 142 برطمان × 350 جم | الفعلي 50.555 كجم", "prod_maker": "", "prod_pourer": "", "prod_weigher": "", "prod_wiper": "", "prod_top_labeler": "", "prod_side_labeler": "", "prod_reviewer": "", "subs": {}, "konshActual": "", "created_at": "2026-12-22T10:00:00.000Z", "updated_at": "2026-12-23T11:00:00.000Z"}, {"id": "ord_2026122300073", "number": 73, "date": "2026-12-23", "molding_date": "2026-12-23", "conching_date": "", "start_time": "", "end_time": "", "duration": "", "recipe_id": "rec_0058", "recipe_name": "حلاوة طحينية اسبريد بالبندق", "code": "R058", "quantity": 40, "unit": "كجم", "operator": "", "qa_operator": "", "status": "قيد التنفيذ", "lot": "L261223-001", "batch": "B059", "exp": "2027-12-23", "notes": "كمية الأساس 40 كجم حلاوة + 4 كجم بندق (3 كجم مجروش + 1 كجم نخالة) = 44.000 كجم إجمالي فعلي", "prod_maker": "", "prod_pourer": "", "prod_weigher": "", "prod_wiper": "", "prod_top_labeler": "", "prod_side_labeler": "", "prod_reviewer": "", "subs": {}, "konshActual": "", "created_at": "2026-12-23T10:00:00.000Z", "updated_at": "2026-12-23T11:00:00.000Z"}];
      // دمج آمن: لا نكتب فوق أوامر موجودة (ملف orders.json / مزامنة Drive هو المصدر)
      const _existing = new Set(STATE.orders.orders.map(o=>Number(o&&o.number)));
      _decSync.forEach(o=>{ if(!_existing.has(Number(o.number))) STATE.orders.orders.push(o); });
      STATE.orders.next_number = Math.max(75, Number(STATE.orders.next_number)||75);
      localStorage.setItem('ganachti_dec2026_excel_sync_v2', '2026-12-23T11:00:00.000Z');
    }
    if(!localStorage.getItem('ganachti_dec2026_sync_v3_ord75')){
      const _o75 = {"id": "ord_2026122600075", "number": 75, "date": "2026-12-26", "molding_date": "2026-12-26", "conching_date": "2026-12-26", "start_time": "", "end_time": "", "duration": "", "recipe_id": "rec_0002", "recipe_name": "سبريد دارك ساده", "code": "R002", "quantity": 50, "unit": "كجم", "operator": "", "qa_operator": "", "status": "قيد التنفيذ", "lot": "L261226-001", "batch": "B060", "exp": "2027-12-26", "notes": "أمر إنتاج للإدارة (تشغيلة طارئة — لا يؤثر على ريسيبي R002 القياسي): المتاح في المخزن 1 كجم كاكاو هولندي فقط (بدل 11 كجم)، فتم تعويض النقص (+10 كجم) بكاكاو إسباني ليصبح الفعلي: 1 كجم كاكاو هولندي + 15 كجم كاكاو إسباني (إجمالي الكاكاو 16 كجم = 32%).", "actualOverrides": {"كاكاو هولندي": 1, "كاكاو اسباني": 15}, "konshActual": "تعديل فعلي طارئ لعدم توفر الهولندي بالمخزن (لا يغيّر الريسيبي): كاكاو هولندي 1.000 كجم (بدل 11.000 كجم) + كاكاو اسباني 15.000 كجم (5.000 أساسي + 10.000 تعويض) — باقي المكونات مطابقة لـ R002 (زيت جوز هند 9 كجم + زيت سبريد 6.5 كجم + شورتنج 2.5 كجم + بولي ديكستروز 3.5 كجم + إريثريتول 12.5 كجم).", "prod_maker": "", "prod_pourer": "", "prod_weigher": "", "prod_wiper": "", "prod_top_labeler": "", "prod_side_labeler": "", "prod_reviewer": "", "subs": {}, "created_at": "2026-12-26T03:55:00.000Z", "updated_at": "2026-12-26T03:55:00.000Z"};
      const _ords = (STATE.orders && STATE.orders.orders) || [];
      const _i75 = _ords.findIndex(x => x && Number(x.number) === 75);
      if (_i75 >= 0) _ords[_i75] = _o75; else _ords.push(_o75);
      STATE.orders.next_number = Math.max(76, Number(STATE.orders.next_number) || 76);
      const _r69 = {"id": "rec_0069", "code": "R069", "name": "مربى فراولة (ستيفيا بيور)", "unit": "كجم", "type": "أساسي", "category": "مربى", "ingredients": [{"name": "فراولة", "cat": "فواكه", "percentage": 100.0}, {"name": "ايزومالت", "cat": "محليات", "percentage": 5.0}, {"name": "بولي (بولي ديكستروز)", "cat": "ألياف", "percentage": 25.0}, {"name": "بكتين", "cat": "إضافات", "percentage": 1.5}, {"name": "ستيفيا بيور", "cat": "محليات", "percentage": 0.125}, {"name": "حمض ستريك", "cat": "إضافات", "percentage": 0.75}, {"name": "سوربات بوتاسيوم", "cat": "إضافات", "percentage": 0.05}, {"name": "انتي فومنج", "cat": "إضافات", "percentage": 0.0003}], "notes": "نسخة موازية بالستيفيا بيور من R062 (نظام الأساس 100% فاكهة): استبدال 0.05% سكرالوز بـ 0.125% ستيفيا بيور (ضعف ونصف). مربى فراولة بالستيفيا/سكرالوز — نظام الأساس (qtyMode: base): كمية الأمر = وزن الفراولة (100% أساس)، وكل الإضافات تُحسب على وزن الفراولة وتُضاف فوق الأساس (إجمالي 132.3503% ≈ 79.998 كجم مربى لكل 60.444 كجم فراولة). النسب من الأساس: إيزومالت 5% (بعد 90°م)؛ بولي ديكستروز 25% (بالتدريج قبل 90°م)؛ بكتين 15 جم/كجم فاكهة = 1.5% (بعد 90°م)؛ مستخلص سكرالوز 0.5 جم/كجم = 0.05%؛ حمض ستريك 0.5 جم لكل 1 جم بكتين = 7.5 جم/كجم = 0.75% (محلول 50:50 ماء)؛ سوربات بوتاسيوم 0.5 جم/كجم = 0.05% (محلول 50:50 ماء)؛ انتي فومنج 0.003 جم/كجم = 3 جم/طن = 0.0003% (E900، السقف القانوني 10 ppm؛ 0.181 جم لـ 60.444 كجم). تُصب ساخنة في برطمانات زجاج (هدف pH ~3.2–3.5). بدون ليثيسين/هيمونة/أويل بيندر/PGPR.", "created_at": "2026-12-14T11:54:26.000Z", "updated_at": "2026-12-26T03:55:00.000Z", "qualityChecks": [], "productionSteps": [], "sweet": "", "sweetPct": 0, "coconut": 0, "spreadOil": 0, "olein": 0, "cbutter": 0, "cbutterType": "بديل زبدة كاكاو", "coconutChoc": 0, "usesCocoamas": false, "cocoamasPct": 0, "qtyMode": "base", "baseIngredient": "فراولة", "variantOf": "R062", "sweetenerVariant": "stevia_pure", "skipAutoSucralose": true};
      if (_r69 && _r69.code) {
        const _ir69 = recs.findIndex(x => x && x.code === 'R069');
        if (_ir69 >= 0) recs[_ir69] = _r69; else recs.push(_r69);
      }
      localStorage.setItem('ganachti_dec2026_sync_v3_ord75', '2026-12-26T03:55:00.000Z');
    }
    try { ensureRecipeSteps(); } catch(e){}
    try { recs.forEach(r => { try { stampBaseRecipeIds(r.ingredients || r.ings || [], r.id); } catch(e){} }); } catch(e){}
    try {
      for (const r of recs) {
        if (!Number(r.revision)) r.revision = 1;
        if (!r.approvalStatus) { r.approvalStatus = 'approved'; if (!r.approvedBy) r.approvedBy = 'النظام (ترحيل WP-6)'; }
      }
    } catch(e) {}
    try {
      for (const r of recs) {
        const _hasPure = (r.ingredients || []).some(i => /ستيفيا بيور/.test(i.name || i.n || ''));
        const _isPureVar = r.sweetenerVariant === 'stevia_pure' || /ستيفيا بيور/.test(r.name || '');
        if (_isPureVar || _hasPure) {
          r.sweetenerBoost = 'stevia_pure';
          if (Array.isArray(r.ingredients)) r.ingredients = r.ingredients.filter(i => !/ستيفيا بيور/.test(i.name || i.n || ''));
        } else if (!['sucralose', 'stevia_pure', 'none'].includes(r.sweetenerBoost)) {
          r.sweetenerBoost = recipeHasErythritol(r) ? 'sucralose' : 'none';
        }
        if (['erythritol_stevia', 'erythritol_sucralose', 'erythritol_stevia_pure'].includes(r.sweet)) r.sweet = 'erythritol';
      }
    } catch(e) {}
    try {
      if (STATE.recipes && typeof STATE.recipes === 'object') STATE.recipes.schemaVersion = 5;
      if (STATE.orders && typeof STATE.orders === 'object') STATE.orders.schemaVersion = 5;
      const _pend = STATE._pendingMigrationAudits || (STATE._pendingMigrationAudits = []);
      try {
        const _bR = _beforeR ? JSON.parse(_beforeR) : null;
        const _bBy = new Map(((_bR && _bR.recipes) || []).map(x => [x.code, JSON.stringify(x)]));
        for (const r of ((STATE.recipes && STATE.recipes.recipes) || [])) {
          const b = _bBy.get(r.code);
          if (!b) _pend.push({ action: 'recipe.migration', text: 'ترحيل schema v5: أُضيفت التركيبة ' + r.code + ' (' + (r.name || '') + ')', meta: { code: r.code, schemaVersion: 5 } });
          else if (b !== JSON.stringify(r)) _pend.push({ action: 'recipe.migration', text: 'ترحيل schema v5: تم تحديث التركيبة ' + r.code + ' (' + (r.name || '') + ')', meta: { code: r.code, schemaVersion: 5 } });
        }
        const _bO = _beforeO ? JSON.parse(_beforeO) : null;
        const _boBy = new Map(((_bO && _bO.orders) || []).map(x => [x.number, JSON.stringify(x)]));
        for (const o of ((STATE.orders && STATE.orders.orders) || [])) {
          const b = _boBy.get(o.number);
          if (!b) _pend.push({ action: 'order.migration', text: 'ترحيل schema v5: أُضيف الأمر #' + o.number + ' (' + (o.code || '') + ')', meta: { number: o.number, schemaVersion: 5 } });
          else if (b !== JSON.stringify(o)) _pend.push({ action: 'order.migration', text: 'ترحيل schema v5: تم تحديث الأمر #' + o.number + ' (' + (o.code || '') + ')', meta: { number: o.number, schemaVersion: 5 } });
        }
      } catch(e) {}
    } catch(e) {}
    return true;
  } catch(e){ console.warn('migrateBaseQtyRecipes', e); return false; }
}
async function loadAll() {
  STATE.recipes = await readJSON('recipes.json', { additives: [], recipes: [] });
  STATE.orders = await readJSON('orders.json', { orders: [], next_number: 1 });
  STATE.session = await readJSON('session.json', { last_tab: 0, last_recipe: null });
  STATE.inventory = await readJSON('inventory.json', null);
  if (!STATE.inventory) {
    // الجرد الأولي من المستخدم (17/5/2026) - يُحفظ تلقائياً عند أول تشغيل
    STATE.inventory = JSON.parse(JSON.stringify(DEFAULT_INVENTORY));
    await saveInventory();
  }
  STATE.currentRecipeId = STATE.session.last_recipe;
  // === ENHANCEMENT v2: تحميل ملفات الإضافات الجديدة ===
  STATE.errors = await readJSON('errors.json', { errors: [], customTypes: [] });
  const _migRan = migrateBaseQtyRecipes();
  if (_migRan) { try { if (!((STATE._corruptFiles || {})['recipes.json'])) await saveRecipes(); if (!((STATE._corruptFiles || {})['orders.json'])) await saveOrders(); } catch(e){} }
  STATE.packaging = await readJSON('packaging.json', null);
  if (!STATE.packaging) {
    STATE.packaging = { items: JSON.parse(JSON.stringify(DEFAULT_PACKAGING)), transactions: [] };
    await savePackaging();
  }
  STATE.cleaning = await readJSON('cleaning.json', null);
  if (!STATE.cleaning) {
    STATE.cleaning = { items: JSON.parse(JSON.stringify(DEFAULT_CLEANING)), transactions: [] };
    await saveCleaning();
  }
  STATE.quality = await readJSON('quality.json', { checks: [], allergens: [] });
  // === PRO SYSTEM v8: قاعدة بيانات المصنع الداخلية ===
  STATE.proDb = await readJSON('factory_pro_db.json', null);
  if (!STATE.proDb) { STATE.proDb = defaultProDb(); await saveProDb().catch(() => {}); }
  ensureProDb();
  await migrateUserPins();
  try { if (typeof populateDeviceLockUsers === 'function') populateDeviceLockUsers(); } catch(e){}
  try { const _pa = STATE._pendingMigrationAudits || []; STATE._pendingMigrationAudits = []; for (const _a of _pa) { try { await auditLog(_a.action, _a.text, _a.meta || {}); } catch(e){} } } catch(e){}
  autoBackupIfDue().catch(() => {});
  // === مخزون ديسمبر 2026: التام + الوسيط + طلبيات العملاء + العمل اليومى ===
  STATE.finished = await readJSON('finished.json', { items: [] });
  STATE.wip = await readJSON('wip.json', { items: [] });
  STATE.sales = await readJSON('sales.json', { orders: [] });
  STATE.daily = await readJSON('daily.json', { entries: [], samples: [] });
  STATE.currentUserId = (STATE.proDb.session && STATE.proDb.session.currentUserId) || (STATE.proDb.users[0] && STATE.proDb.users[0].id) || null;
  // استرجاع بيانات الحضور من الملف لو المتصفح فاضي (حماية من مسح الكاش)
  await restorePayrollFromFile();
  // قراءة الموظفين من نظام الحضور المخزن في localStorage
  try {
    const payrollRaw = localStorage.getItem('GANACHTI_MONTHLY_BROWSER_V1');
    if (payrollRaw) {
      const pr = JSON.parse(payrollRaw);
      STATE.workers = { emps: pr.emps || [] };
    }
  } catch (_) { STATE.workers = { emps: [] }; }
  renderAll();
  try { renderStockAlerts(true); } catch (_) {}
}

async function saveRecipes() { return await writeJSON('recipes.json', STATE.recipes); }
async function saveOrders() { return await writeJSON('orders.json', STATE.orders); }
async function saveSession() { return await writeJSON('session.json', STATE.session); }
async function saveInventory() { return await writeJSON('inventory.json', STATE.inventory); }
// === ENHANCEMENT v2: حفظ ملفات الإضافات ===
async function saveErrors() { return await writeJSON('errors.json', STATE.errors); }
async function savePackaging() { return await writeJSON('packaging.json', STATE.packaging); }
async function saveCleaning() { return await writeJSON('cleaning.json', STATE.cleaning); }
async function saveQuality() { return await writeJSON('quality.json', STATE.quality); }
async function saveProDb() { return await writeJSON('factory_pro_db.json', STATE.proDb); }
async function saveFinished() { return await writeJSON('finished.json', STATE.finished); }
async function saveWip() { return await writeJSON('wip.json', STATE.wip); }
async function autoBackupIfDue(force) {
  ensureProDb();
  const settings = STATE.proDb.settings || (STATE.proDb.settings = {});
  if (!force && settings.autoBackupEnabled === false) return { done: false, reason: 'disabled' };
  const nowMs = Date.now();
  const _lastB = [settings.lastAutoBackup, _saveHealth.lastBackupAt].filter(Boolean).sort().pop();
  if (!force && _lastB && (nowMs - new Date(_lastB).getTime()) < 12 * 3600 * 1000) return { done: false, reason: 'not-due' };
  if (!STATE.dirHandle) {
    const fname = downloadBackupJSON();
    settings.lastAutoBackup = nowISO();
    await saveProDb().catch(() => {});
    await auditLog(force ? 'backup.auto_force' : 'backup.auto', 'نسخة احتياطية تلقائية (تنزيل مباشر): ' + fname);
    return { done: true, file: fname, via: 'blob' };
  }
  const stamp = nowISO().replace(/[:T]/g, '-').slice(0, 19);
  const fname = 'auto_backup_' + stamp + '.json';
  const data = buildBackupObject();
  try {
    let handle = STATE.dirHandle;
    try { handle = await STATE.dirHandle.getDirectoryHandle('backups', { create: true }); } catch (e) {}
    const fh = await handle.getFileHandle(fname, { create: true });
    const ws = await fh.createWritable();
    await ws.write(JSON.stringify(data, null, 2));
    await ws.close();
    if (handle !== STATE.dirHandle) {
      try {
        const entries = [];
        for await (const e of handle.values()) { if (e.kind === 'file' && e.name.startsWith('auto_backup_')) entries.push(e.name); }
        entries.sort();
        while (entries.length > 20) { const oldName = entries.shift(); try { await handle.removeEntry(oldName); } catch (e) {} }
      } catch (e) {}
    }
  } catch (e) { return { done: false, reason: 'write-failed: ' + e.message }; }
  settings.lastAutoBackup = nowISO();
  await saveProDb().catch(() => {});
  await auditLog(force ? 'backup.auto_force' : 'backup.auto', 'نسخة احتياطية تلقائية: ' + fname);
  return { done: true, file: fname };
}
async function autoBackupNow() {
  const r = await autoBackupIfDue(true);
  if (r.done) toast('🗓️ تم إنشاء النسخة الاحتياطية التلقائية: ' + r.file, 'success');
  else toast('⚠️ تعذر إنشاء النسخة الاحتياطية: ' + (r.reason || ''), 'danger');
  renderAll();
}

async function createBackup() {
  if (!STATE.dirHandle) { const f = downloadBackupJSON(); toast('📱 لا يوجد مجلد مربوط — تم تنزيل النسخة الاحتياطية: ' + f, 'success'); return true; }
  try {
    const ts = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
    const backupsDir = await STATE.dirHandle.getDirectoryHandle('backups', { create: true });
    const thisBackup = await backupsDir.getDirectoryHandle(ts, { create: true });
    // نسخ ملفات JSON الأصلية (القائمة المركزية DATA_FILES)
    for (const name of DATA_FILES.filter(n => n !== 'payroll.json')) {
      try {
        const src = await STATE.dirHandle.getFileHandle(name);
        const file = await src.getFile();
        const dst = await thisBackup.getFileHandle(name, { create: true });
        const w = await dst.createWritable();
        await w.write(await file.text());
        await w.close();
      } catch (_) {
        try {
          const val = backupStateForFile(name);
          if (val != null) { const dst = await thisBackup.getFileHandle(name, { create: true }); const w = await dst.createWritable(); await w.write(JSON.stringify(val, null, 2)); await w.close(); }
        } catch (__) {}
      }
    }
    // إضافة snapshot من نظام الحضور (localStorage)
    try {
      const payrollStored = localStorage.getItem('GANACHTI_MONTHLY_BROWSER_V1');
      if (payrollStored) {
        const dst = await thisBackup.getFileHandle('payroll.json', { create: true });
        const w = await dst.createWritable();
        await w.write(payrollStored);
        await w.close();
      }
    } catch (_) {}
    // ملف موحّد للنسخة الاحتياطية (نفس buildBackupObject المركزي بكل الملفات)
    try {
      const dst = await thisBackup.getFileHandle('unified-backup.json', { create: true });
      const w = await dst.createWritable();
      await w.write(JSON.stringify(buildBackupObject(), null, 2));
      await w.close();
    } catch (_) {}
    _saveHealth.lastBackupAt = nowISO(); persistSaveHealth();
    toast('تم حفظ نسخة احتياطية موحدة كاملة (تركيبات + أوامر + مخزون + لوتات وتشغيلات + حضور)', 'success');
    return true;
  } catch (e) {
    toast('فشل النسخ الاحتياطي: ' + e.message, 'danger');
    return false;
  }
}
