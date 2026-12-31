// ===== MODULE 05_prodb_users.js — قاعدة المصنع الداخلية والمستخدمين وقفل الجهاز والبصمة واللوتات والاستلام وFEFO =====
// ============================================================
// PRO SYSTEM v8 — قاعدة بيانات المصنع الداخلية (لوتات/حركات/تشغيلات/مستخدمين/تدقيق)
// ============================================================
function proUid(prefix) { return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function proToday() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function proAddDays(dateStr, days) { const d = dateStr ? new Date(dateStr + 'T00:00:00') : new Date(); if (isNaN(d)) return proToday(); d.setDate(d.getDate() + (Number(days) || 0)); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function proRound(n, d) { const p = Math.pow(10, d == null ? 3 : d); return Math.round((Number(n) || 0) * p) / p; }
function defaultProDb() {
  return {
    schema: 1, createdAt: nowISO(), updatedAt: nowISO(),
    settings: { currency: 'جنية', shelfLifeDays: 365, expiryAlertDays: 30, lowStockPct: 20, qcTolerancePct: 5, qcCriticalPct: 10, sessionTimeoutMin: 15 },
    users: [
      { id: 'u_admin', name: 'المدير العام', role: 'admin', pin: '1234', active: true },
      { id: 'u_eng', name: 'مهندس الإنتاج', role: 'engineer', pin: '1111', active: true },
      { id: 'u_store', name: 'أمين المخزن', role: 'storekeeper', pin: '2222', active: true },
      { id: 'u_op', name: 'مشرف الإنتاج', role: 'operator', pin: '3333', active: true },
    ],
    session: { currentUserId: 'u_admin' },
    lots: [], movements: [], batches: [], finished: [], shipments: [], audit: [], imports: [],
  };
}
function ensureProDb() {
  if (!STATE.proDb || typeof STATE.proDb !== 'object') STATE.proDb = defaultProDb();
  const db = STATE.proDb;
  if (!db.schema) db.schema = 1;
  db.settings = Object.assign({ currency: 'جنية', shelfLifeDays: 365, expiryAlertDays: 30, lowStockPct: 20, qcTolerancePct: 5, qcCriticalPct: 10, sessionTimeoutMin: 15 }, db.settings || {});
  ['lots', 'movements', 'batches', 'finished', 'shipments', 'audit', 'imports'].forEach(k => { if (!Array.isArray(db[k])) db[k] = []; });
  if (!Array.isArray(db.users) || !db.users.length) db.users = defaultProDb().users;
  if (!db.session || typeof db.session !== 'object') db.session = { currentUserId: db.users[0].id };
  if (!db.users.some(u => u.id === db.session.currentUserId && u.active !== false)) db.session.currentUserId = db.users[0].id;
  STATE.currentUserId = db.session.currentUserId;
  return db;
}
// ============== USER PIN SECURITY ==============
// الأرقام السرية بتتخزن مشفّرة (SHA-256) بدل النص الصريح، وبتتم ترقية أي أرقام قديمة تلقائيًا.
const DEFAULT_PINS = ['1234', '1111', '2222', '3333'];
// SHA-256 نقي بالجافاسكريبت — بيضمن نفس البصمة حتى لو WebCrypto غير متاح (فتح مباشر file://)
function _sha256Hex(bytes) {
  const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
             0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
             0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
             0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
             0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
             0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
             0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
             0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  const l = bytes.length, total = Math.ceil((l + 9) / 64) * 64;
  const m = new Uint8Array(total);
  m.set(bytes); m[l] = 0x80;
  const bitLen = l * 8;
  m[total - 1] = bitLen & 0xff; m[total - 2] = (bitLen >>> 8) & 0xff;
  m[total - 3] = (bitLen >>> 16) & 0xff; m[total - 4] = (bitLen >>> 24) & 0xff;
  const w = new Array(64);
  for (let i = 0; i < total; i += 64) {
    for (let j = 0; j < 16; j++) w[j] = (m[i + j * 4] << 24) | (m[i + j * 4 + 1] << 16) | (m[i + j * 4 + 2] << 8) | m[i + j * 4 + 3];
    for (let j = 16; j < 64; j++) {
      const s0 = rotr(w[j - 15], 7) ^ rotr(w[j - 15], 18) ^ (w[j - 15] >>> 3);
      const s1 = rotr(w[j - 2], 17) ^ rotr(w[j - 2], 19) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0;
    }
    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let j = 0; j < 64; j++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[j] + w[j]) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
async function _sha256Text(text) {
  const bytes = new TextEncoder().encode(String(text));
  try {
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', bytes);
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    }
  } catch (e) {}
  return _sha256Hex(bytes);
}
async function hashPin(pin, salt) {
  const p = String(pin == null ? '' : pin);
  if (salt) {
    // هاش مملّح ×1000 جولة (WP-6 O-03): sha256s:<salt>:<hex> — بحساب JS نقي سريع ومتسق في كل المتصفحات
    const _enc = new TextEncoder();
    let cur = _sha256Hex(_enc.encode('cfp-v2:' + salt + ':' + p));
    for (let i = 1; i < 1000; i++) cur = _sha256Hex(_enc.encode(cur + ':' + salt + ':' + p));
    return 'sha256s:' + salt + ':' + cur;
  }
  return 'sha256:' + (await _sha256Text('cfp-v1:' + p)); // قديم بدون ملح — للتحقق من الهاشات القديمة فقط
}
function _newPinSalt() {
  try {
    const a = new Uint8Array(16); crypto.getRandomValues(a);
    return [...a].map(b => b.toString(16).padStart(2, '0')).join('');
  } catch (e) { return Math.random().toString(16).slice(2) + Date.now().toString(16); }
}
async function makeSaltedPin(pin) {
  const salt = _newPinSalt();
  return { salt: salt, pinHash: await hashPin(pin, salt) };
}
async function upgradeUserPinHash(user, pin) {
  if (!user || pin == null || String(pin) === '') return false;
  if (user.pinHash && String(user.pinHash).indexOf('sha256s:') === 0) return false;
  const m = await makeSaltedPin(pin);
  user.pinSalt = m.salt; user.pinHash = m.pinHash;
  return true;
}
async function verifyPin(user, pin) {
  if (!user) return false;
  if (pin == null || String(pin) === '') return false; // الرقم الفاضي مرفوض دايمًا (WP-6 O-03)
  const p = String(pin);
  if (user.pinHash) {
    const h = String(user.pinHash);
    if (h.indexOf('sha256s:') === 0) {
      const parts = h.split(':');
      const salt = parts[1] || user.pinSalt || '';
      return !!salt && (await hashPin(p, salt)) === h;
    }
    const _legacy = await hashPin(p);
    return _legacy === h || _legacy.replace('sha256:', '') === h.replace('sha256:', ''); // هاش قديم بدون ملح (بالبادئة أو بدونها)
  }
  if (user.pin != null) return p === String(user.pin); // توافق مع نسخة قديمة قبل الترحيل
  return false;
}
async function migrateUserPins() {
  ensureProDb();
  let changed = false;
  const _legacyDefaultHashes = [];
  for (const _dp of DEFAULT_PINS) _legacyDefaultHashes.push(await hashPin(_dp));
  for (const u of STATE.proDb.users) {
    if (u.pin != null) {
      const m = await makeSaltedPin(u.pin);
      u.pinSalt = m.salt; u.pinHash = m.pinHash;
      u.defaultPin = DEFAULT_PINS.includes(String(u.pin));
      delete u.pin;
      changed = true;
    } else if (u.pinHash) {
      if (String(u.pinHash).indexOf('sha256s:') !== 0 && (_legacyDefaultHashes.includes(String(u.pinHash)) || _legacyDefaultHashes.some(_x => _x.replace('sha256:', '') === String(u.pinHash).replace('sha256:', '')))) {
        if (!u.defaultPin) { u.defaultPin = true; changed = true; }
      }
    }
  }
  if (changed) { try { await saveProDb(); } catch (e) {} }
  return changed;
}
function currentUser() { ensureProDb(); return STATE.proDb.users.find(u => u.id === STATE.currentUserId) || STATE.proDb.users[0] || null; }
function userRoleLabel(role) { return { admin: 'مدير النظام', engineer: 'مهندس إنتاج', storekeeper: 'أمين مخزن', operator: 'مشرف إنتاج', viewer: 'مشاهد' }[role] || role || ''; }
const PRO_PERMISSIONS = {
  admin: ['*'],
  engineer: ['recipe.view', 'recipe.create', 'recipe.edit', 'recipe.delete', 'recipe.approve', 'recipe.print', 'order.create', 'order.edit', 'order.execute', 'order.print', 'batch.execute', 'cost.view', 'integrity.view', 'backup.export', 'audit.view', 'finished.view', 'jar.override', 'cleaning.edit', 'finished.release', 'qc.record', 'qc.limits', 'material.link', 'settings.edit'],
  storekeeper: ['inventory.import', 'inventory.edit', 'receipt.create', 'adjustment.create', 'packaging.edit', 'cleaning.edit', 'finished.dispatch', 'sales.deliver', 'order.print', 'cost.view', 'integrity.view', 'backup.export', 'audit.view'],
  operator: ['order.execute', 'order.print', 'batch.execute', 'finished.view', 'cleaning.edit', 'qc.record'],
  viewer: ['recipe.view', 'order.print', 'finished.view'],
};
function canDo(action) { const u = currentUser(); if (!u) return false; const perms = PRO_PERMISSIONS[u.role] || []; return perms.includes('*') || perms.includes(action); }
function requireDo(action) {
  if (canDo(action)) return true;
  const u = currentUser();
  toast('⛔ صلاحية ' + userRoleLabel(u && u.role) + ' لا تسمح بهذا الإجراء. بدّل المستخدم من زر المستخدم أعلى الشاشة.', 'danger');
  try { if (typeof auditLog === 'function') auditLog('perm.denied', 'محاولة إجراء بدون صلاحية: ' + action + ' — المستخدم ' + (u ? u.name : '') + ' (' + (u ? userRoleLabel(u.role) : '') + ')', { action: action }).catch(() => {}); } catch (e) {}
  return false;
}
async function setCurrentUser(userId, pin, opts) {
  opts = opts || {};
  ensureProDb();
  const u = STATE.proDb.users.find(x => x.id === userId);
  if (!u || u.active === false) { toast('المستخدم غير موجود أو معطّل', 'danger'); return false; }
  if (!opts.skipPinCheck && pin != null) {
    if (!(await verifyPin(u, pin))) {
      toast('❌ الرقم السري غير صحيح', 'danger');
      try { await auditLog('user.pin.denied', 'محاولة دخول برقم سري خاطئ للمستخدم ' + u.name, { userId: u.id }); } catch (e) {}
      return false;
    }
    if (pin) { try { await upgradeUserPinHash(u, pin); } catch (e) {} }
  }
  STATE.proDb.session.currentUserId = u.id; STATE.currentUserId = u.id;
  await saveProDb(); updateUserChip();
  await auditLog('user.switch', 'تم التبديل إلى ' + u.name + ' (' + userRoleLabel(u.role) + ')');
  if (typeof renderPro === 'function') renderPro();
  toast('👤 المستخدم الحالي: ' + u.name, 'success');
  if (u.defaultPin && !opts.skipForcePinChange && typeof showDeviceLock === 'function') {
    showDeviceLock({ forceChangeFor: u.id });
    toast('⚠️ الرقم الحالي افتراضي — غيّره فورًا عشان تكمل', 'warning');
  }
  return true;
}
function updateUserChip() {
  const btn = document.getElementById('currentUserBtn'); if (!btn) return;
  const u = currentUser();
  btn.textContent = u ? ('👤 ' + u.name + ' • ' + userRoleLabel(u.role)) : '👤 مستخدم';
  btn.title = 'تبديل المستخدم الحالي والصلاحيات';
}

// ============== قفل الجهاز عند الفتح (WP-6 O-01/O-03) ==============
function deviceLockTimeoutMs() {
  try {
    ensureProDb();
    const raw = STATE.proDb.settings ? STATE.proDb.settings.sessionTimeoutMin : undefined;
    if (raw !== undefined && raw !== null && raw !== '' && isFinite(Number(raw))) {
      const m = Number(raw);
      return m > 0 ? m * 60000 : 0; // صفر = بدون قفل تلقائي
    }
  } catch (e) {}
  return 15 * 60000;
}
function populateDeviceLockUsers(preserveId) {
  const sel = document.getElementById('lockUser'); if (!sel) return;
  ensureProDb();
  const users = (STATE.proDb.users || []).filter(u => u.active !== false);
  const cur = preserveId || STATE.currentUserId || (STATE.proDb.session && STATE.proDb.session.currentUserId);
  sel.innerHTML = users.map(u => '<option value="' + esc(u.id) + '"' + (u.id === cur ? ' selected' : '') + '>' + esc(u.name) + ' — ' + esc(userRoleLabel(u.role)) + '</option>').join('') || '<option value="">— جاري تحميل المستخدمين —</option>';
}
function showDeviceLock(opts) {
  opts = opts || {};
  const el = document.getElementById('deviceLock'); if (!el) return;
  STATE._deviceUnlocked = false;
  populateDeviceLockUsers(opts.forceChangeFor || opts.userId);
  const main = document.getElementById('lockMainBox'), chg = document.getElementById('lockChangeBox');
  if (opts.forceChangeFor) {
    STATE._forceChangeUserId = opts.forceChangeFor;
    if (main) main.style.display = 'none';
    if (chg) chg.style.display = 'block';
    const h = document.getElementById('lockChangeMsg'); if (h) h.style.display = 'none';
    setTimeout(() => { const i = document.getElementById('lockNewPin'); if (i) i.focus(); }, 60);
  } else {
    if (main) main.style.display = 'block';
    if (chg) chg.style.display = 'none';
    setTimeout(() => { const i = document.getElementById('lockPin'); if (i) i.focus(); }, 60);
  }
  el.style.display = 'flex';
}
function hideDeviceLock() {
  const el = document.getElementById('deviceLock'); if (el) el.style.display = 'none';
}
function _lockMsg(txt) {
  const m = document.getElementById('lockMsg'); if (!m) return;
  m.textContent = txt; m.style.display = txt ? 'block' : 'none';
}
function _completeDeviceUnlock(u) {
  STATE._deviceUnlocked = true; STATE._lastActivity = Date.now();
  STATE._lockAttempts = 0; STATE._lockUntil = 0;
  hideDeviceLock();
  try { auditLog('user.unlock', 'فتح الجهاز: ' + (u ? u.name : '') + ' (' + (u ? userRoleLabel(u.role) : '') + ')').catch(() => {}); } catch (e) {}
}
function lockDevice() {
  if (STATE._deviceUnlocked) { try { auditLog('user.lock', 'قفل الجهاز يدويًا').catch(() => {}); } catch (e) {} }
  STATE._deviceUnlocked = false;
  showDeviceLock({ userId: STATE.currentUserId });
}
async function unlockDevice() {
  const sel = document.getElementById('lockUser');
  const pinEl = document.getElementById('lockPin');
  const u = (STATE.proDb.users || []).find(x => x.id === (sel ? sel.value : ''));
  if (!u) { _lockMsg('المستخدمين لسه بيتحملوا… استنى ثانية وجرّب تاني.'); return; }
  if (STATE._lockUntil && Date.now() < STATE._lockUntil) {
    _lockMsg('⛔ محاولات خاطئة كتير — استنى ' + Math.ceil((STATE._lockUntil - Date.now()) / 1000) + ' ثانية وجرّب تاني.');
    return;
  }
  const pin = pinEl ? pinEl.value : '';
  const ok = await verifyPin(u, pin);
  if (!ok) {
    STATE._lockAttempts = (STATE._lockAttempts || 0) + 1;
    if (STATE._lockAttempts >= 5) { STATE._lockUntil = Date.now() + 60000; STATE._lockAttempts = 0; }
    _lockMsg('❌ الرقم السري غير صحيح' + (STATE._lockUntil > Date.now() ? ' — تم القفل دقيقة واحدة' : ''));
    if (pinEl) { pinEl.value = ''; pinEl.focus(); }
    try { await auditLog('user.pin.denied', 'محاولة فتح جهاز برقم خاطئ للمستخدم ' + u.name, { userId: u.id }); } catch (e) {}
    return;
  }
  try { await upgradeUserPinHash(u, pin); } catch (e) {}
  const okSet = await setCurrentUser(u.id, null, { skipPinCheck: true, skipForcePinChange: true });
  if (!okSet) { _lockMsg('تعذر فتح الجلسة — جرّب تاني.'); return; }
  if (u.defaultPin) {
    _lockMsg('');
    showDeviceLock({ forceChangeFor: u.id });
    return;
  }
  _completeDeviceUnlock(u);
  toast('👋 أهلاً ' + u.name + ' — تم فتح البرنامج', 'success');
}
async function submitForcedPinChange() {
  const uid2 = STATE._forceChangeUserId || STATE.currentUserId;
  const u = (STATE.proDb.users || []).find(x => x.id === uid2);
  const m = document.getElementById('lockChangeMsg');
  const fail = t => { if (m) { m.textContent = t; m.style.display = 'block'; } };
  if (!u) { fail('المستخدم مش موجود — اقفل وافتح البرنامج تاني.'); return; }
  const n1 = (document.getElementById('lockNewPin') || {}).value || '';
  const n2 = (document.getElementById('lockNewPin2') || {}).value || '';
  if (n1.length < 4) { fail('الرقم الجديد لازم 4 أرقام على الأقل.'); return; }
  if (n1 !== n2) { fail('الرقمان الجديدان مش متطابقين.'); return; }
  if (DEFAULT_PINS.includes(n1)) { fail('ممنوع استخدام رقم افتراضي معروف (1234/1111…) — اختار رقم خاص بيك.'); return; }
  const salted = await makeSaltedPin(n1);
  u.pinSalt = salted.salt; u.pinHash = salted.pinHash; u.defaultPin = false;
  await saveProDb();
  try { await auditLog('user.pin.change', 'تغيير إجباري للرقم السري الافتراضي للمستخدم ' + u.name, { userId: u.id }); } catch (e) {}
  STATE._forceChangeUserId = '';
  _completeDeviceUnlock(u);
  toast('✅ تم تغيير الرقم السري — البرنامج مفتوح دلوقتي', 'success');
}
async function unlockBiometricFromLock() {
  const ok = await loginBiometric();
  if (!ok) return;
  const u = currentUser();
  if (u && u.defaultPin) { showDeviceLock({ forceChangeFor: u.id }); return; }
  if (u) _completeDeviceUnlock(u);
}
window.lockDevice = lockDevice;
window.unlockDevice = unlockDevice;
window.submitForcedPinChange = submitForcedPinChange;
window.unlockBiometricFromLock = unlockBiometricFromLock;
try {
  ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => { if (STATE._deviceUnlocked) STATE._lastActivity = Date.now(); }, { passive: true }));
  setInterval(() => {
    const _lt = deviceLockTimeoutMs();
    if (_lt > 0 && STATE._deviceUnlocked && STATE._lastActivity && (Date.now() - STATE._lastActivity) > _lt) {
      try { auditLog('user.lock.idle', 'قفل تلقائي بعد فترة خمول').catch(() => {}); } catch (e) {}
      lockDevice();
      toast('🔒 اتقفل الجهاز تلقائيًا بعد فترة خمول — ادخل رقمك السري تاني', 'warning');
    }
  }, 20000);
} catch (e) {}

// ============== دخول بالبصمة / Face ID (WebAuthn Passkey) ==============
function _b64urlToBuf(s) {
  s = String(s || '').replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function _bufToB64url(buf) {
  let s = ''; new Uint8Array(buf).forEach(b => { s += String.fromCharCode(b); });
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function biometricAvailable() {
  return !!(window.isSecureContext && window.PublicKeyCredential && navigator.credentials && crypto && crypto.getRandomValues);
}
async function registerBiometric(userId) {
  try {
    ensureProDb();
    const u = STATE.proDb.users.find(x => x.id === (userId || STATE.currentUserId));
    if (!u || u.active === false) { toast('المستخدم غير موجود', 'danger'); return false; }
    if (!biometricAvailable()) { toast('البصمة محتاجة رابط HTTPS (الاستضافة أو Tailscale) — مش file://', 'warning'); return false; }
    const pubKey = {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: 'Ganachti Plus' },
      user: { id: new TextEncoder().encode(u.id), name: u.id, displayName: u.name || u.id },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
      timeout: 60000,
      attestation: 'none'
    };
    const cred = await navigator.credentials.create({ publicKey: pubKey });
    if (!cred) { toast('لم يتم تسجيل البصمة', 'warning'); return false; }
    const cid = _bufToB64url(cred.rawId);
    u.webauthnIds = u.webauthnIds || [];
    if (!u.webauthnIds.includes(cid)) u.webauthnIds.push(cid);
    try {
      let _spki = '';
      if (cred.response && cred.response.getPublicKey) { const _pk = cred.response.getPublicKey(); if (_pk) _spki = _bufToB64url(_pk); }
      if (_spki) {
        u.webauthn = u.webauthn || [];
        if (!u.webauthn.some(c => c.id === cid)) u.webauthn.push({ id: cid, spki: _spki, alg: -7, createdAt: nowISO() });
      }
    } catch (e) {}
    await saveProDb();
    if (typeof auditLog === 'function') await auditLog('user.biometric.register', 'تسجيل بصمة للمستخدم ' + u.name);
    toast('✅ تم تسجيل البصمة لهذا المستخدم على الجهاز ده', 'success');
    return true;
  } catch (e) {
    toast('فشل تسجيل البصمة: ' + (e && e.message ? e.message : e), 'danger');
    return false;
  }
}
function _ecdsaDerToRaw(sig) {
  const b = new Uint8Array(sig);
  if (b.length === 64) return b;
  let p = 0;
  if (b[p++] !== 0x30) return b;
  let len = b[p++];
  if (len & 0x80) { const n = len & 0x7f; len = 0; for (let i = 0; i < n; i++) len = (len << 8) | b[p++]; }
  const readInt = () => {
    if (b[p++] !== 0x02) return null;
    const l = b[p++]; let v = b.slice(p, p + l); p += l;
    while (v.length > 32 && v[0] === 0) v = v.slice(1);
    const out = new Uint8Array(32); out.set(v, 32 - v.length); return out;
  };
  const r = readInt(), s = readInt();
  if (!r || !s) return b;
  const out = new Uint8Array(64); out.set(r, 0); out.set(s, 32); return out;
}
async function _verifyWebAuthnAssertion(assertion, user, cred, expectedChallengeBuf) {
  try {
    const clientDataJSON = new Uint8Array(assertion.response.clientDataJSON);
    const cd = JSON.parse(new TextDecoder().decode(clientDataJSON));
    if (cd.type !== 'webauthn.get') return false;
    if (cd.challenge !== _bufToB64url(expectedChallengeBuf)) return false;
    const authData = new Uint8Array(assertion.response.authenticatorData);
    if (authData.length < 37) return false;
    const flags = authData[32];
    if (!(flags & 1)) return false; // UP إلزامي — وUV مطلوب في خيارات الـceremony نفسها فيفرضه المتصفح/الأصيل قبل إصدار التوقيع
    const rpId = cd.rpId || location.hostname;
    const rpHash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rpId)));
    for (let i = 0; i < 32; i++) if (authData[i] !== rpHash[i]) return false;
    const pub = await crypto.subtle.importKey('spki', _b64urlToBuf(cred.spki), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    const clientHash = new Uint8Array(await crypto.subtle.digest('SHA-256', clientDataJSON));
    const data = new Uint8Array(authData.length + 32); data.set(authData, 0); data.set(clientHash, authData.length);
    const sig = _ecdsaDerToRaw(assertion.response.signature);
    return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, sig, data);
  } catch (e) { return false; }
}
async function loginBiometric() {
  try {
    ensureProDb();
    if (!biometricAvailable()) { toast('البصمة محتاجة رابط HTTPS — افتح البرنامج من الرابط العام أو Tailscale', 'warning'); return false; }
    const creds = [];
    (STATE.proDb.users || []).forEach(u => {
      if (u.active === false) return;
      (u.webauthnIds || []).forEach(id => creds.push({ type: 'public-key', id: _b64urlToBuf(id) }));
      (u.webauthn || []).forEach(c => { if (c && c.id && !(u.webauthnIds || []).includes(c.id)) creds.push({ type: 'public-key', id: _b64urlToBuf(c.id) }); });
    });
    if (!creds.length) { toast('مفيش بصمة مسجّلة لسه — سجل بصمة من «تبديل المستخدم» أولًا', 'warning'); return false; }
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const assertion = await navigator.credentials.get({
      publicKey: { challenge: challenge, allowCredentials: creds, userVerification: 'required', timeout: 60000 }
    });
    if (!assertion) { toast('تم إلغاء الدخول بالبصمة', 'warning'); return false; }
    const cid = _bufToB64url(assertion.rawId);
    const u = STATE.proDb.users.find(x => (x.webauthnIds || []).includes(cid) || (x.webauthn || []).some(c => c.id === cid));
    if (!u) { toast('البصمة مش مسجّلة على الجهاز ده', 'danger'); return false; }
    const cred = (u.webauthn || []).find(c => c.id === cid);
    if (!cred || !cred.spki) {
      toast('البصمة دي مسجلة من غير مفتاح تحقق — سجّل البصمة تاني من «تبديل المستخدم» عشان تتفعل', 'danger');
      try { await auditLog('user.biometric.denied', 'دخول ببصمة قديمة بدون مفتاح تحقق: ' + u.name); } catch (e) {}
      return false;
    }
    if (!(await _verifyWebAuthnAssertion(assertion, u, cred, challenge))) {
      toast('❌ فشل التحقق من توقيع البصمة — تم رفض الدخول', 'danger');
      try { await auditLog('user.biometric.denied', 'فشل التحقق من توقيع البصمة للمستخدم ' + u.name); } catch (e) {}
      return false;
    }
    await setCurrentUser(u.id, null, { skipForcePinChange: true });
    if (typeof auditLog === 'function') await auditLog('user.biometric.login', 'دخول بالبصمة: ' + u.name);
    toast('👆 تم الدخول بالبصمة: ' + u.name, 'success');
    return true;
  } catch (e) {
    toast('فشل الدخول بالبصمة: ' + (e && e.message ? e.message : e), 'danger');
    return false;
  }
}
window.registerBiometric = registerBiometric;
window.loginBiometric = loginBiometric;
window.biometricAvailable = biometricAvailable;
async function auditLog(action, details, meta) {
  try {
    ensureProDb(); const u = currentUser();
    STATE.proDb.audit.push({ id: proUid('audit'), at: nowISO(), date: proToday(), userId: u ? u.id : '', userName: u ? u.name : '', role: u ? u.role : '', deviceId: (typeof _cloudDeviceId === 'function' ? _cloudDeviceId() : ''), action: String(action || ''), details: String(details || ''), meta: meta || {} });
    if (STATE.proDb.audit.length > 20000) STATE.proDb.audit.splice(0, STATE.proDb.audit.length - 20000);
    await saveProDb();
  } catch (e) {}
}
function _deepCloneCfp(x) { try { return JSON.parse(JSON.stringify(x == null ? {} : x)); } catch (e) { return {}; } }
function _snapshotDiff(before, after, excludeKeys) {
  const ex = excludeKeys || ['updated_at', '_printLog'];
  const keys = Array.from(new Set(Object.keys(before || {}).concat(Object.keys(after || {})))).filter(k => !ex.includes(k));
  const changed = [], b = {}, a = {};
  const clip = v => { try { const t = JSON.stringify(v); return t && t.length > 1500 ? t.slice(0, 1500) + '…' : v; } catch (e) { return String(v); } };
  for (const k of keys) {
    const bv = before ? before[k] : undefined, av = after ? after[k] : undefined;
    if (JSON.stringify(bv) !== JSON.stringify(av)) { changed.push(k); b[k] = clip(bv); a[k] = clip(av); }
  }
  return { keys: changed, before: b, after: a };
}
async function auditDiff(action, text, before, after, extraMeta) {
  const d = _snapshotDiff(before || {}, after || {});
  return auditLog(action, text, Object.assign({}, extraMeta || {}, { changedKeys: d.keys, before: d.before, after: d.after }));
}
function recipeRevisionInfo(r) {
  if (!r) return { revision: 1, approvalStatus: 'approved', approvedBy: '', approvedAt: '' };
  return {
    revision: Number(r.revision) || 1,
    approvalStatus: r.approvalStatus || 'approved',
    approvedBy: r.approvedBy || '',
    approvedAt: r.approvedAt || ''
  };
}
function bumpRecipeRevision(r) {
  r.revision = (Number(r.revision) || 1) + 1;
  r.approvalStatus = 'draft'; r.approvedBy = ''; r.approvedAt = '';
}
window.approveRecipe = async (id) => {
  if (typeof requireDo === 'function' && !requireDo('recipe.approve')) return;
  const r = STATE.recipes.recipes.find(x => x.id === id);
  if (!r) return;
  const before = _deepCloneCfp(r);
  const u = currentUser();
  r.revision = Number(r.revision) || 1;
  r.approvalStatus = 'approved';
  r.approvedBy = u ? u.name : ''; r.approvedById = STATE.currentUserId || ''; r.approvedAt = nowISO();
  r.updated_at = nowISO();
  await saveRecipes();
  await auditDiff('recipe.approve', 'اعتماد التركيبة ' + (r.code || '') + ' (' + (r.name || '') + ') إصدار v' + r.revision + ' بواسطة ' + (u ? u.name : ''), before, r, { code: r.code, revision: r.revision });
  renderAll();
  toast('✅ تم اعتماد التركيبة ' + (r.code || '') + ' إصدار v' + r.revision, 'success');
};
function proCurrency() { ensureProDb(); return STATE.proDb.settings.currency || 'جنية'; }
function formatMoney(n) { return (Number(n) || 0).toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 0 }) + ' ' + proCurrency(); }
function materialKey(name) {
  const s = String(name || '').replace(/^❓\s*/, '').trim();
  const norm = (typeof normalizeMaterialName === 'function') ? normalizeMaterialName(s) : null;
  return (norm || s.replace(/\s*\([^)]*\)\s*/g, '').trim()).toLowerCase();
}

function ensureInventoryMaterial(name, unit, price) {
  if (!STATE.inventory) STATE.inventory = JSON.parse(JSON.stringify(DEFAULT_INVENTORY));
  if (!Array.isArray(STATE.inventory.materials)) STATE.inventory.materials = [];
  const clean = String(name || '').trim(); if (!clean) return null;
  let m = STATE.inventory.materials.find(x => x.name === clean);
  if (!m) { m = { name: clean, initial: 0, unit: unit || 'كجم', note: '', price: Number(price) || 0 }; STATE.inventory.materials.push(m); return m; }
  if (price != null && Number(price) > 0 && !(Number(m.price) > 0)) m.price = Number(price);
  if (!m.unit && unit) m.unit = unit;
  return m;
}
function addMovement(data) {
  ensureProDb();
  const type = data.type || 'adjustment';
  const rawQty = Number(data.qty) || 0;
  let signed = rawQty;
  if (['receipt', 'return'].includes(type)) signed = Math.abs(rawQty);
  else if (['waste', 'consumption_actual'].includes(type)) signed = -Math.abs(rawQty);
  const mv = {
    id: proUid('mv'), at: nowISO(), date: data.date || proToday(), type,
    material: String(data.material || '').trim(), qty: proRound(signed), absQty: proRound(Math.abs(signed)),
    unit: data.unit || 'كجم', refType: data.refType || '', refId: data.refId || '', refCode: data.refCode || '',
    reason: data.reason || '', lotId: data.lotId || '', lotCode: data.lotCode || '', supplier: data.supplier || '',
    price: Number(data.price) || 0, createdBy: data.createdBy || (currentUser() ? currentUser().name : ''),
    createdById: data.createdById || STATE.currentUserId || '',
  };
  STATE.proDb.movements.push(mv);
  return mv;
}
async function recordMovement(data) { const mv = addMovement(data); await saveProDb(); return mv; }
function movementTypeLabel(t) { return { receipt: '📥 استلام', adjustment: '✏️ تسوية', waste: '🗑️ هالك', return: '↩️ مرتجع/إرجاع', correction: '🔧 تصحيح', consumption_actual: '🏭 صرف فعلي (تشغيلة)', consumption_planned: '📋 صرف نظري' }[t] || t; }
function createReceipt(data) {
  ensureProDb();
  const material = String(data.material || '').trim();
  const qty = Number(data.qty) || 0;
  if (!material) throw new Error('اختر اسم الخامة');
  if (!(qty > 0)) throw new Error('كمية الاستلام لازم تكون أكبر من صفر');
  const date = data.date || proToday();
  let expiryDate = data.expiryDate ? String(data.expiryDate) : '', expiryEstimated = false;
  if (expiryDate && expiryDate <= String(date)) throw new Error('تاريخ صلاحية اللوت لازم يكون بعد تاريخ الاستلام (' + date + ') — راجع التاريخ');
  if (!expiryDate) {
    expiryDate = proAddDays(date, Number(STATE.proDb.settings.defaultLotShelfDays) || 365);
    expiryEstimated = true;
  }
  const existing = ensureInventoryMaterial(material);
  const unit = data.unit || (existing && existing.unit) || 'كجم';
  const mat = ensureInventoryMaterial(material, unit, data.price);
  const sameDay = STATE.proDb.lots.filter(l => (l.date || '') === date).length;
  const code = data.code || ('GRN-' + date.replace(/-/g, '') + '-' + String(sameDay + 1).padStart(3, '0'));
  const lot = {
    id: proUid('lot'), code, material: mat.name, unit: mat.unit || unit,
    supplier: data.supplier || '', invoiceNo: data.invoiceNo || '', date,
    expiryDate, expiryEstimated: expiryEstimated || undefined, location: data.location || '',
    qtyReceived: proRound(qty), qtyRemaining: proRound(qty),
    price: Number(data.price) || Number(mat.price) || 0,
    coa: data.coa || '', note: data.note || '',
    receivedBy: data.receivedBy || (currentUser() ? currentUser().name : ''), createdAt: nowISO(), status: 'متاح',
  };
  STATE.proDb.lots.push(lot);
  addMovement({ type: 'receipt', material: lot.material, qty, unit: lot.unit, date, refType: 'lot', refId: lot.id, refCode: code, lotId: lot.id, lotCode: code, supplier: lot.supplier, price: lot.price, reason: data.note || 'استلام مخزون' });
  return lot;
}
function isLotExpired(lot) { if (!lot || !lot.expiryDate) return false; return String(lot.expiryDate) < proToday(); }
function allocateLotsFEFO(material, qtyKg) {
  ensureProDb();
  let need = Number(qtyKg) || 0; const allocations = [];
  if (!(need > 0)) return { allocations, unallocated: 0 };
  const key = materialKey(material);
  const lots = STATE.proDb.lots.filter(l => materialKey(l.material) === key && (Number(l.qtyRemaining) || 0) > 0 && !isLotExpired(l))
    .sort((a, b) => {
      const xa = isLotExpired(a) ? 1 : 0, xb = isLotExpired(b) ? 1 : 0;
      if (xa !== xb) return xa - xb;
      const ea = a.expiryDate || '0000-01-01', eb = b.expiryDate || '0000-01-01'; // لوتات قديمة من غير تاريخ بتتقدم أولًا عشان متتخبيش في الآخر
      return ea < eb ? -1 : ea > eb ? 1 : String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
    });
  for (const lot of lots) {
    if (need <= 1e-9) break;
    const take = proRound(Math.min(need, Number(lot.qtyRemaining) || 0));
    if (take <= 0) continue;
    lot.qtyRemaining = proRound((Number(lot.qtyRemaining) || 0) - take);
    if (lot.qtyRemaining <= 0) { lot.qtyRemaining = 0; lot.status = 'مستهلك'; }
    allocations.push({ lotId: lot.id, lotCode: lot.code, supplier: lot.supplier || '', expiryDate: lot.expiryDate || '', qty: take, unit: lot.unit || 'كجم' });
    need = proRound(need - take);
  }
  return { allocations, unallocated: proRound(Math.max(0, need)) };
}
function getLatestBatchForOrder(orderId) {
  ensureProDb();
  const bs = STATE.proDb.batches.filter(b => b.orderId === orderId && b.status !== 'ملغي');
  if (!bs.length) return null;
  return bs.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))[0];
}
function getBatchConsumptionForOrder(order) {
  if (!order || !order.id) return null;
  const b = getLatestBatchForOrder(order.id); if (!b || !Array.isArray(b.ingredients)) return null;
  const cons = {};
  b.ingredients.forEach(i => { const amt = Number(i.actual) || 0; if (amt > 0) { const mn = (typeof normalizeMaterialName === 'function' ? normalizeMaterialName(i.material) : null) || i.material; cons[mn] = (cons[mn] || 0) + amt; } });
  return Object.keys(cons).length ? cons : null;
}

function getMaterialPrice(material) {
  const clean = String(material || '').replace(/^❓\s*/, '').trim();
  const mats = (STATE.inventory && STATE.inventory.materials) || [];
  let m = mats.find(x => x.name === clean);
  if (!m) { const k = materialKey(clean); m = mats.find(x => materialKey(x.name) === k); }
  if (!m) { const norm = (typeof normalizeMaterialName === 'function') ? normalizeMaterialName(clean) : null; if (norm) m = mats.find(x => x.name === norm); }
  return { price: m ? (Number(m.price) || 0) : 0, unit: (m && m.unit) || 'كجم', found: !!m, materialName: m ? m.name : clean };
}
function convertQtyForPrice(qtyKg, priceUnit) {
  const u = String(priceUnit || 'كجم');
  if (/ملل|مللي|ml/i.test(u)) return qtyKg * 1000;
  if (/جرام|جم/.test(u) && !/كجم|كيلو|kg/i.test(u)) return qtyKg * 1000;
  if (/طن|ton/i.test(u)) return qtyKg / 1000;
  return qtyKg;
}
function consumptionCostLines(cons) {
  const lines = [];
  Object.keys(cons || {}).forEach(mat => {
    const kg = Number(cons[mat]) || 0; if (!(kg > 0)) return;
    const p = getMaterialPrice(mat);
    const qtyForPrice = convertQtyForPrice(kg, p.unit);
    lines.push({ material: p.materialName || mat, sourceMaterial: mat, kg: proRound(kg), priceUnit: p.unit, unitPrice: p.price, qtyForPrice: proRound(qtyForPrice), cost: proRound(qtyForPrice * p.price, 2), priced: p.price > 0 });
  });
  return lines;
}
function consumptionCost(cons) {
  const lines = consumptionCostLines(cons);
  return { lines, total: proRound(lines.reduce((s, l) => s + l.cost, 0), 2), missingPrices: lines.filter(l => !l.priced).map(l => l.material) };
}
function recipeCost(r, qtyKg) {
  if (!r) return { total: 0, perKg: 0, lines: [], missingPrices: [] };
  const qty = Number(qtyKg) || 100;
  const cons = calcOrderConsumption({ recipe_id: r.id, quantity: qty });
  const c = consumptionCost(cons);
  return { total: c.total, perKg: qty > 0 ? proRound(c.total / qty, 2) : 0, lines: c.lines, missingPrices: c.missingPrices, consumption: cons };
}
function orderCost(o) {
  if (!o) return { total: 0, perJar: 0, jars: 0, lines: [], missingPrices: [] };
  const cons = getBatchConsumptionForOrder(o) || calcOrderConsumption(o);
  const c = consumptionCost(cons);
  let jars = 0;
  try { const r = orderRecipe(o); const j = (r && typeof calcJarsFromOrder === 'function') ? calcJarsFromOrder(o, r) : null; jars = j ? (Number(j.count) || 0) : 0; } catch (e) {}
  return { total: c.total, perJar: jars > 0 ? proRound(c.total / jars, 2) : 0, jars, lines: c.lines, missingPrices: c.missingPrices, consumption: cons };
}
function stockValue() {
  const st = computeInventoryStatus();
  let value = 0; const missing = [];
  st.materials.forEach(m => { if (m.isUnmapped) return; const price = Number(m.price) || 0; if (price > 0) value += Math.max(0, Number(m.remaining) || 0) * convertQtyForPrice(1, m.unit) * price; else if ((Number(m.remaining) || 0) > 0) missing.push(m.name); });
  return { value: proRound(value, 2), missingPrices: missing, materials: st.materials };
}
function proRecipeCostHTML(r, qty) {
  const q = Number(qty) || STATE.qty || 100;
  const c = recipeCost(r, q);
  return `
    <h3 class="section-title">💰 تكلفة الخامات التقديرية</h3>
    <div class="calc-box" style="align-items:flex-start;">
      <div style="flex:1;min-width:200px;">
        <div style="font-size:12px;color:var(--text-3);">تكلفة الكيلو من ${esc(r.unit || 'كجم')}</div>
        <div style="font-size:24px;font-weight:900;color:var(--primary);">${formatMoney(c.perKg)}</div>
        <div style="font-size:12px;color:var(--text-2);">إجمالي خامات ${fmt(q, 1)} ${esc(r.unit || 'كجم')}: <strong>${formatMoney(c.total)}</strong></div>
        ${c.missingPrices.length ? `<div style="margin-top:6px;font-size:11.5px;color:var(--warning);">⚠️ أسعار ناقصة لـ ${c.missingPrices.length} خامة: ${esc(c.missingPrices.slice(0, 6).join('، '))}${c.missingPrices.length > 6 ? '...' : ''} — املأ سعر الوحدة من تعديل الجرد.</div>` : '<div style="margin-top:6px;font-size:11.5px;color:var(--success);">✅ كل الخامات المستهلكة ليها سعر مسجل.</div>'}
      </div>
    </div>`;
}

function parseInventoryRows(rows) {
  rows = Array.isArray(rows) ? rows : [];
  const issues = []; const duplicates = [];
  let snapshotDate = proToday();
  rows.slice(0, 6).forEach(r => (r || []).forEach(c => { const m = String(c || '').match(/(20\d{2})[-\/](\d{1,2})[-\/](\d{1,2})/); if (m) snapshotDate = m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0'); }));
  const norm = s => String(s || '').replace(/\s+/g, '');
  let hi = -1, cName = 0, cQty = 1, cUnit = 2, cPrice = -1, cNote = 3;
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const cells = (rows[i] || []).map(norm);
    const nIdx = cells.findIndex(c => /الخامة|الصنف|المادة|المكون/.test(c));
    const qIdx = cells.findIndex(c => /الكمية|الرصيد|المتاح|المخزون|العدد/.test(c));
    if (nIdx >= 0 && (qIdx >= 0 || cells.length > 1)) {
      hi = i; cName = nIdx; if (qIdx >= 0) cQty = qIdx;
      const uIdx = cells.findIndex(c => /الوحدة/.test(c)); if (uIdx >= 0) cUnit = uIdx;
      const pIdx = cells.findIndex(c => /السعر|سعر|التكلفة|price/i.test(c)); if (pIdx >= 0) cPrice = pIdx;
      const noIdx = cells.findIndex(c => /ملاحظة|بيان/.test(c)); if (noIdx >= 0) cNote = noIdx;
      break;
    }
  }
  const byName = new Map();
  const start = hi >= 0 ? hi + 1 : 0;
  for (let i = start; i < rows.length; i++) {
    const r = rows[i] || [];
    const hasAny = r.some(c => String(c || '').trim() !== '');
    if (!hasAny) continue;
    const name = String(r[cName] || '').trim();
    if (!name) { issues.push({ row: i + 1, message: 'اسم الخامة فارغ وتم تخطي الصف', name: '' }); continue; }
    if (/الإجمالي|المجموع|total/i.test(name)) continue;
    const qty = parseInvNum(r[cQty]);
    if (!isFinite(qty)) { issues.push({ row: i + 1, message: 'الكمية غير صالحة وتم تخطي الصف', name }); continue; }
    let price = 0;
    if (cPrice >= 0 && String(r[cPrice] ?? '').trim() !== '') { const p = parseInvNum(r[cPrice]); if (isFinite(p)) price = p; else issues.push({ row: i + 1, message: 'سعر غير صالح وتم اعتباره صفر', name }); }
    const unit = cUnit >= 0 ? (String(r[cUnit] || 'كجم').trim() || 'كجم') : 'كجم';
    const note = cNote >= 0 ? String(r[cNote] || '').trim() : '';
    if (byName.has(name)) {
      if (!duplicates.includes(name)) duplicates.push(name);
      const old = byName.get(name);
      const oldQty = Number(old.initial) || 0;
      const newQty = oldQty + qty;
      old.price = newQty > 0 ? proRound(((old.price || 0) * oldQty + price * qty) / newQty, 4) : (price || old.price || 0);
      old.initial = proRound(newQty);
      if (note && !String(old.note || '').includes(note)) old.note = [old.note, note].filter(Boolean).join(' | ');
    } else {
      byName.set(name, { name, initial: proRound(qty), unit, price: proRound(price, 4), note });
    }
  }
  return { snapshotDate, materials: [...byName.values()], issues, duplicates, headerFound: hi >= 0, headerRow: hi >= 0 ? hi + 1 : null, hasPriceColumn: cPrice >= 0, totalRows: rows.length };
}
function compareInventoryImport(currentMaterials, incomingMaterials) {
  const cur = new Map((currentMaterials || []).map(m => [m.name, m]));
  const inc = new Map((incomingMaterials || []).map(m => [m.name, m]));
  const changed = [], added = [], removed = [];
  (incomingMaterials || []).forEach(m => {
    if (!cur.has(m.name)) added.push(m.name);
    else {
      const old = cur.get(m.name);
      if (proRound(m.initial, 3) !== proRound(old.initial, 3) || proRound(m.price || 0, 4) !== proRound(old.price || 0, 4)) changed.push({ name: m.name, before: Number(old.initial) || 0, after: Number(m.initial) || 0, beforePrice: Number(old.price) || 0, afterPrice: Number(m.price) || 0 });
    }
  });
  (currentMaterials || []).forEach(m => { if (!inc.has(m.name)) removed.push(m.name); });
  return { added, removed, changed, unchanged: Math.max(0, (incomingMaterials || []).length - added.length - changed.length), missingPrices: (incomingMaterials || []).filter(m => !(Number(m.price) > 0)).map(m => m.name) };
}
async function applyInventoryImport(materials, snapshotDate, source) {
  ensureProDb();
  try { localStorage.setItem('cfp_pre_import_inventory_v1', JSON.stringify({ at: nowISO(), inventory: STATE.inventory })); } catch (e) {}
  const families = (STATE.inventory && STATE.inventory.families) || [];
  const beforeCount = ((STATE.inventory && STATE.inventory.materials) || []).length;
  STATE.inventory = { snapshot_date: snapshotDate, materials: JSON.parse(JSON.stringify(materials)), families };
  STATE.proDb.imports.push({ id: proUid('imp'), at: nowISO(), date: snapshotDate, source: source || 'Excel', materialsCount: materials.length, beforeCount, snapshotDate });
  await saveInventory();
  await auditLog('inventory.import', 'استيراد جرد Excel: ' + materials.length + ' خامة بتاريخ ' + snapshotDate, { snapshotDate, source: source || 'Excel' });
  renderAll();
  if (typeof updateInventoryBar === 'function') updateInventoryBar();
}
async function restorePreImportInventory() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem('cfp_pre_import_inventory_v1') || 'null'); } catch (e) {}
  if (!saved || !saved.inventory) { toast('لا توجد نسخة قبل آخر استيراد في هذا المتصفح', 'danger'); return false; }
  STATE.inventory = saved.inventory;
  await saveInventory();
  await auditLog('inventory.restore_pre_import', 'استرجاع الجرد قبل الاستيراد من نسخة ' + (saved.at || ''));
  renderAll();
  toast('↩️ تم استرجاع الجرد السابق', 'success');
  return true;
}
function findDuplicateMaterials() {
  const groups = new Map();
  ((STATE.inventory && STATE.inventory.materials) || []).forEach(m => {
    const k = materialKey(m.name);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(m);
  });
  return [...groups.entries()].filter(([, arr]) => arr.length > 1).map(([key, arr]) => ({ key, items: arr }));
}
function mergeDuplicateMaterials() {
  ensureProDb();
  if (!STATE.inventory || !Array.isArray(STATE.inventory.materials)) return { groups: 0, removed: 0 };
  const groups = findDuplicateMaterials();
  let removed = 0;
  groups.forEach(g => {
    let keep = g.items.find(m => String(m.name).trim().toLowerCase() === g.key) || g.items[0];
    const totalQty = g.items.reduce((s, m) => s + (Number(m.initial) || 0), 0);
    const weightedPrice = totalQty > 0 ? g.items.reduce((s, m) => s + (Number(m.price) || 0) * (Number(m.initial) || 0), 0) / totalQty : ((g.items.find(m => Number(m.price) > 0) || {}).price || 0);
    keep.initial = proRound(totalQty); keep.price = proRound(weightedPrice, 4);
    keep.note = [...new Set(g.items.map(m => m.note).filter(Boolean))].join(' | ');
    const removedItems = g.items.filter(m => m !== keep);
    const oldNames = [...new Set(removedItems.map(m => m.name))].filter(n => n !== keep.name);
    STATE.inventory.materials = STATE.inventory.materials.filter(m => m === keep || !removedItems.includes(m));
    removed += removedItems.length;
    STATE.proDb.lots.forEach(l => { if (oldNames.includes(l.material)) l.material = keep.name; });
    STATE.proDb.movements.forEach(mv => { if (oldNames.includes(mv.material)) mv.material = keep.name; });
  });
  return { groups: groups.length, removed };
}

function buildBackupObject() {
  ensureProDb();
  const clone = v => { try { return JSON.parse(JSON.stringify(v)); } catch (e) { return v; } };
  const out = { app: 'Ganachti Plus', schema: 8, backupVersion: 2, exportedAt: nowISO(), files: [] };
  for (const name of DATA_FILES) {
    const key = BACKUP_KEY_BY_FILE[name];
    const val = backupStateForFile(name);
    out[key] = clone(val);
    let bytes = 0;
    try { bytes = JSON.stringify(val || null).length; } catch (e) {}
    out.files.push({ name: name, key: key, exists: val != null, bytes: bytes });
  }
  out.payrollBlob = out.payroll;
  return out;
}
function countBackupKey(obj, key) {
  if (!obj || typeof obj !== 'object') return 0;
  const d = obj[key];
  if (!d || typeof d !== 'object') return 0;
  if (key === 'recipes') return Array.isArray(d.recipes) ? d.recipes.length : 0;
  if (key === 'orders') return Array.isArray(d.orders) ? d.orders.length : 0;
  if (key === 'inventory') return Array.isArray(d.materials) ? d.materials.length : 0;
  if (key === 'errors') return Array.isArray(d.errors) ? d.errors.length : 0;
  if (key === 'packaging' || key === 'cleaning') return Array.isArray(d.items) ? d.items.length : 0;
  if (key === 'quality') return Array.isArray(d.checks) ? d.checks.length : 0;
  if (key === 'finished' || key === 'wip') return Array.isArray(d.items) ? d.items.length : 0;
  if (key === 'sales') return Array.isArray(d.orders) ? d.orders.length : 0;
  if (key === 'daily') return Array.isArray(d.entries) ? d.entries.length : 0;
  if (key === 'payroll') return Array.isArray(d.emps) ? d.emps.length : 0;
  if (key === 'proDb') return Array.isArray(d.lots) ? d.lots.length : 0;
  return 0;
}
function validateBackupObject(obj) {
  const issues = [];
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, issues: [{ severity: 'danger', message: 'الملف ليس نسخة احتياطية صالحة' }], counts: {} };
  const counts = {
    recipes: countBackupKey(obj, 'recipes'),
    orders: countBackupKey(obj, 'orders'),
    materials: countBackupKey(obj, 'inventory'),
    lots: countBackupKey(obj, 'proDb'),
    batches: Array.isArray(obj.proDb && obj.proDb.batches) ? obj.proDb.batches.length : 0,
    audit: Array.isArray(obj.proDb && obj.proDb.audit) ? obj.proDb.audit.length : 0,
    finished: countBackupKey(obj, 'finished'),
    wip: countBackupKey(obj, 'wip'),
    sales: countBackupKey(obj, 'sales'),
    daily: countBackupKey(obj, 'daily'),
    errorsList: countBackupKey(obj, 'errors'),
    packagingItems: countBackupKey(obj, 'packaging'),
    cleaningItems: countBackupKey(obj, 'cleaning'),
    qualityChecks: countBackupKey(obj, 'quality'),
    payrollEmps: countBackupKey(obj, 'payroll'),
  };
  if (!obj.recipes || !Array.isArray(obj.recipes.recipes)) issues.push({ severity: 'danger', message: 'لا توجد قائمة تركيبات صالحة في النسخة' });
  if (!obj.orders || !Array.isArray(obj.orders.orders)) issues.push({ severity: 'danger', message: 'لا توجد قائمة أوامر صالحة في النسخة' });
  if (!obj.inventory) issues.push({ severity: 'warn', message: 'النسخة لا تحتوي مخزونًا — سيبقى المخزون الحالي كما هو' });
  if (!obj.proDb) issues.push({ severity: 'warn', message: 'النسخة قديمة ولا تحتوي قاعدة بيانات PRO — سيتم إنشاء قاعدة جديدة' });
  if (!obj.finished) issues.push({ severity: 'warn', message: 'النسخة لا تحتوي مخزونًا تامًا — سيبقى الحالي كما هو' });
  if (!obj.wip) issues.push({ severity: 'warn', message: 'النسخة لا تحتوي مخزون وسيط — سيبقى الحالي كما هو' });
  if (!obj.sales) issues.push({ severity: 'warn', message: 'النسخة لا تحتوي طلبيات مبيعات — سيبقى الحالي كما هو' });
  if (!obj.daily) issues.push({ severity: 'warn', message: 'النسخة لا تحتوي سجلات العمل اليومي — سيبقى الحالي كما هو' });
  return { ok: !issues.some(i => i.severity === 'danger'), issues, counts };
}
async function applyBackupObject(obj) {
  const v = validateBackupObject(obj);
  if (!v.ok) throw new Error('نسخة غير صالحة: ' + v.issues.filter(i => i.severity === 'danger').map(i => i.message).join(' — '));
  try { localStorage.setItem('cfp_pre_restore_backup_v1', JSON.stringify({ at: nowISO(), backup: buildBackupObject() })); } catch (e) {}
  const clone = x => JSON.parse(JSON.stringify(x));
  if (obj.recipes) STATE.recipes = clone(obj.recipes);
  if (obj.orders) STATE.orders = clone(obj.orders);
  if (obj.session) STATE.session = clone(obj.session);
  if (obj.inventory) STATE.inventory = clone(obj.inventory);
  if (obj.errors) STATE.errors = clone(obj.errors);
  if (obj.packaging) STATE.packaging = clone(obj.packaging);
  if (obj.cleaning) STATE.cleaning = clone(obj.cleaning);
  if (obj.quality) STATE.quality = clone(obj.quality);
  if (obj.finished) STATE.finished = clone(obj.finished);
  if (obj.wip) STATE.wip = clone(obj.wip);
  if (obj.sales) STATE.sales = clone(obj.sales);
  if (obj.daily) STATE.daily = clone(obj.daily);
  STATE.proDb = obj.proDb ? clone(obj.proDb) : defaultProDb(); ensureProDb();
  await migrateUserPins();
  try { if (STATE._corruptFiles) { for (const fn of DATA_FILES) delete STATE._corruptFiles[fn]; } } catch (e) {}
  await saveRecipes(); await saveOrders(); await saveSession(); await saveInventory();
  await saveErrors(); await savePackaging(); await saveCleaning(); await saveQuality(); await saveProDb();
  await saveFinished(); await saveWip(); await saveSales(); await saveDaily();
  // استرجاع بيانات الحضور/المرتبات كمان لو النسخة الاحتياطية فيها
  if (obj.payroll && typeof obj.payroll === 'object') {
    try { localStorage.setItem(PAYROLL_LS_KEY, JSON.stringify(obj.payroll)); _payrollMirrorRaw = ''; await mirrorPayrollToFile(true); } catch (e) {}
  }
  await auditLog('backup.restore', 'استعادة نسخة احتياطية بتاريخ ' + (obj.exportedAt || obj.backup_at || ''), { counts: v.counts });
  renderAll(); updateUserChip();
  return v;
}
function downloadBackupJSON() {
  const blob = new Blob([JSON.stringify(buildBackupObject(), null, 2)], { type: 'application/json' });
  const fname = 'GanachtiPlus_Backup_' + proToday() + '.json';
  triggerBlobDownload(blob, fname);
  _saveHealth.lastBackupAt = nowISO(); persistSaveHealth();
  auditLog('backup.export', 'تصدير نسخة احتياطية JSON كاملة: ' + fname);
  return fname;
}

function runIntegrityCheck() {
  ensureProDb();
  const issues = [];
  const add = (severity, category, message, ref) => issues.push({ severity, category, message, ref: ref || '' });
  const recipes = (STATE.recipes && STATE.recipes.recipes) || [];
  const orders = (STATE.orders && STATE.orders.orders) || [];
  const keyOf = s => String(s == null ? '' : s).trim().toLowerCase();
  const dupMap = (arr, keyFn, label) => {
    const seen = new Map();
    arr.forEach(x => { const k = keyOf(keyFn(x)); if (!k) return; seen.set(k, (seen.get(k) || 0) + 1); });
    [...seen.entries()].filter(([, n]) => n > 1).forEach(([k, n]) => add('warn', label, 'تكرار ' + n + ' مرات: ' + k, k));
  };
  dupMap(recipes, r => r.code, 'تركيبات');
  dupMap(recipes, r => r.name, 'تركيبات');
  dupMap(orders, o => o.number, 'أوامر');
  const invNames = new Set(((STATE.inventory && STATE.inventory.materials) || []).map(m => m.name));
  recipes.forEach(r => {
    let ings = [];
    try { ings = collectAllIngredients(r); } catch (e) {}
    const total = ings.reduce((s, i) => s + (Number(i.percentage) || 0), 0);
    if (total < 95 || total > 105) add('warn', 'تركيبات', 'مجموع نسب "' + r.name + '" = ' + fmt(total, 2) + '% بدل حوالي 100%', r.code || r.id);
    const unmapped = [];
    ings.forEach(ing => {
      const nm = ing.name || '';
      if ((typeof findRecipeByExactName === 'function') && findRecipeByExactName(nm)) return;
      const mat = (typeof normalizeMaterialName === 'function') ? normalizeMaterialName(nm) : null;
      if (!mat || !invNames.has(mat)) unmapped.push(mat || nm);
    });
    if (unmapped.length) add('warn', 'ربط مخزون', 'تركيبة "' + r.name + '" فيها مكونات غير مربوطة بالمخزون: ' + [...new Set(unmapped)].slice(0, 5).join('، '), r.code || r.id);
  });
  const lotCounts = new Map();
  orders.forEach(o => {
    if (o.lot) lotCounts.set(o.lot, (lotCounts.get(o.lot) || 0) + 1);
    let r = null;
    try { r = orderRecipe(o); } catch (e) {}
    if (!r) add('danger', 'أوامر', 'أمر #' + o.number + ' بدون تركيبة صالحة', String(o.id || ''));
    if (!(Number(o.quantity) > 0)) add('danger', 'أوامر', 'أمر #' + o.number + ' كميته صفر أو غير صالحة', String(o.id || ''));
    if (!o.date) add('warn', 'أوامر', 'أمر #' + o.number + ' بدون تاريخ', String(o.id || ''));
  });
  [...lotCounts.entries()].filter(([, n]) => n > 1).forEach(([lot, n]) => add('danger', 'تتبع', 'LOT مكرر ' + n + ' مرات: ' + lot, lot));
  let status = null;
  try { status = computeInventoryStatus(); } catch (e) {}
  if (status) {
    status.materials.filter(m => !m.isUnmapped && m.remaining < -1e-9).forEach(m => add('danger', 'مخزون', 'رصيد سالب: ' + m.name + ' = ' + fmt(m.remaining, 3) + ' ' + m.unit, m.name));
    const unmapped = status.materials.filter(m => m.isUnmapped);
    if (unmapped.length) add('warn', 'مخزون', 'خامات غير معرفة في الجرد: ' + unmapped.map(m => m.name.replace('❓ ', '')).slice(0, 6).join('، '), '');
    const missingPrice = status.materials.filter(m => !m.isUnmapped && (Number(m.remaining) || 0) > 0 && !(Number(m.price) > 0));
    if (missingPrice.length) add('warn', 'تكاليف', missingPrice.length + ' خامة متاحة بدون سعر مسجل: ' + missingPrice.map(m => m.name).slice(0, 6).join('، '), '');
    const lowPct = Number(STATE.proDb.settings.lowStockPct) || 20;
    status.materials.filter(m => !m.isUnmapped && m.initial > 0 && m.remaining > 0 && (m.remaining / (m.initial + (m.movementNet || 0))) * 100 < lowPct).forEach(m => add('warn', 'مخزون', 'مخزون منخفض: ' + m.name + ' متاح ' + fmt(m.remaining, 2) + ' ' + m.unit, m.name));
  }
  findDuplicateMaterials().forEach(g => add('warn', 'مخزون', 'خامات مكررة بعد التوحيد: ' + g.items.map(m => m.name).join(' | '), g.key));
  const today = proToday(); const alertDate = proAddDays(today, Number(STATE.proDb.settings.expiryAlertDays) || 30);
  STATE.proDb.lots.forEach(l => {
    const rem = Number(l.qtyRemaining) || 0, rec = Number(l.qtyReceived) || 0;
    if (rem < -1e-9) add('danger', 'لوتات', 'لوت ' + l.code + ' رصيده سالب', l.code);
    if (rem > rec + 1e-9) add('danger', 'لوتات', 'لوت ' + l.code + ' المتبقي أكبر من المستلم', l.code);
    if (rem > 0 && l.expiryDate && l.expiryDate < today) add('danger', 'صلاحية', 'لوت منتهي: ' + l.code + ' (' + l.material + ') انتهى ' + l.expiryDate, l.code);
    else if (rem > 0 && l.expiryDate && l.expiryDate <= alertDate) add('warn', 'صلاحية', 'لوت يقرب ينتهي: ' + l.code + ' (' + l.material + ') في ' + l.expiryDate, l.code);
    if (rem > 0 && !l.expiryDate) add('warn', 'لوتات', 'لوت ' + l.code + ' (' + l.material + ') بدون تاريخ صلاحية', l.code);
  });
  STATE.proDb.batches.forEach(b => {
    const t = b.totals || {};
    if (Math.abs(Number(t.variancePct) || 0) > 10) add('warn', 'تشغيلات', 'فرق كبير في تشغيلة أمر #' + b.orderNumber + ': ' + fmt(t.variancePct, 1) + '%', b.code || b.lotCode || '');
    const wastePct = Number(b.producedKg) > 0 ? (Number(b.wasteKg) || 0) / Number(b.producedKg) * 100 : 0;
    if (wastePct > 5) add('warn', 'هالك', 'هالك ' + fmt(wastePct, 1) + '% في أمر #' + b.orderNumber, b.code || b.lotCode || '');
  });
  STATE.proDb.finished.forEach(f => {
    if (f.status !== 'ملغي' && (Number(f.qtyRemainingJars) || 0) < 0) add('danger', 'منتج نهائي', 'رصيد سالب للتشغيلة ' + f.code, f.code);
    if (f.status !== 'ملغي' && (Number(f.qtyRemainingJars) || 0) > 0 && f.expiryDate && f.expiryDate < today) add('danger', 'صلاحية منتج', 'منتج نهائي منتهي: ' + f.code + ' (' + f.product + ')', f.code);
  });
  STATE.proDb.users.forEach(u => { if (u.defaultPin || DEFAULT_PINS.includes(String(u.pin))) add('warn', 'أمان', 'المستخدم ' + u.name + ' لسه بيستخدم الرقم السري الافتراضي — غيّره من إدارة المستخدمين', u.id); });
  const counts = { danger: issues.filter(i => i.severity === 'danger').length, warn: issues.filter(i => i.severity === 'warn').length, ok: 0, total: issues.length };
  return { checkedAt: nowISO(), issues, counts };
}

function createFinishedFromBatch(batch, data) {
  ensureProDb();
  const jars = Math.max(0, Number(data.jarsProduced) || 0);
  const kg = Math.max(0, Number(data.producedKg) || 0);
  if (!(jars > 0 || kg > 0)) return null;
  const productionDate = data.productionDate || batch.date || proToday();
  const fam = qcFamilyOf(batch);
  const shelf = shelfLifeForFamily(fam);
  const computedExpiry = proAddDays(productionDate, shelf);
  let expiryDate = computedExpiry, expiryClamped = false;
  if (data.expiryDate) {
    if (String(data.expiryDate) <= computedExpiry) expiryDate = String(data.expiryDate);
    else { expiryDate = computedExpiry; expiryClamped = true; }
  }
  const qcNow = (typeof batchQc === 'function') ? batchQc(batch) : null;
  const f = {
    id: proUid('fin'), code: data.finishedCode || batch.lotCode || batch.code || proUid('LOT'),
    product: batch.recipeName || data.product || '', recipeId: batch.recipeId || '', recipeCode: data.recipeCode || '',
    orderId: batch.orderId || '', orderNumber: batch.orderNumber || '', batchId: batch.id || '',
    productionDate, expiryDate, expiryClamped: expiryClamped || undefined, shelfLifeDays: shelf, family: fam,
    totalJars: jars, qtyRemainingJars: jars, totalKg: proRound(kg), jarSize: data.jarSize || '',
    unit: data.unit || 'كجم', status: 'محجوز', holdReason: qcHoldReason(qcNow, batch), qcVerdict: qcNow ? qcNow.verdict : '',
    releasedBy: '', releasedAt: '', location: data.location || '', createdAt: nowISO(), createdBy: currentUser() ? currentUser().name : '',
  };
  STATE.proDb.finished.push(f);
  return f;
}
function dispatchFinished(finishedId, data) {
  ensureProDb();
  const f = STATE.proDb.finished.find(x => x.id === finishedId);
  if (!f) throw new Error('التشغيلة غير موجودة');
  if (f.status === 'ملغي') throw new Error('التشغيلة ملغية');
  if (f.status === 'محجوز') throw new Error('المنتج محجوز لحد الإفراج — أفرج عنه الأول. السبب: ' + (f.holdReason || 'حكم الجودة غير مكتمل'));
  if (!['متاح', 'متاح (جزئي)', ''].includes(f.status || '')) throw new Error('حالة المنتج لا تسمح بالشحن: ' + f.status);
  const qty = Number(data.qtyJars) || 0;
  if (!(qty > 0)) throw new Error('كمية الشحن لازم تكون أكبر من صفر');
  if (qty > (Number(f.qtyRemainingJars) || 0) + 1e-9) throw new Error('الكمية المطلوبة أكبر من المتاح (' + f.qtyRemainingJars + ')');
  f.qtyRemainingJars = proRound((Number(f.qtyRemainingJars) || 0) - qty);
  f.status = f.qtyRemainingJars <= 0 ? 'مشحون بالكامل' : 'متاح (جزئي)';
  const ship = {
    id: proUid('ship'), date: data.date || proToday(), finishedId: f.id, finishedCode: f.code, product: f.product,
    customer: data.customer || '', qtyJars: proRound(qty), vehicle: data.vehicle || '', notes: data.notes || '',
    createdBy: currentUser() ? currentUser().name : '', createdAt: nowISO(),
  };
  STATE.proDb.shipments.push(ship);
  return ship;
}

function qcSettings() { try { ensureProDb(); } catch (e) {} const s = (STATE.proDb && STATE.proDb.settings) || {}; const tol = Math.max(0.1, Number(s.qcTolerancePct) || 5); const crit = Math.max(tol, Number(s.qcCriticalPct) || 10); return { tol, crit }; }
