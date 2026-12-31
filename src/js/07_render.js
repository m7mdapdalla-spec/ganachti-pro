// ===== MODULE 07_render.js — رسم الشاشات والداشبورد والمخزون ومخزون ديسمبر =====
// ============== RENDER ==============
function renderDashboard() {
  const el = document.getElementById('dashView');
  if (!el) return;
  try {
    const recipes = (STATE.recipes && STATE.recipes.recipes) || [];
    const orders = (STATE.orders && STATE.orders.orders) || [];
    const activeOrders = orders.filter(o => o.status !== 'منجز' && o.status !== 'ملغي');
    const doneOrders = orders.filter(o => o.status === 'منجز');
    let stockVal = null;
    try { if (typeof stockValue === 'function') { const sv = stockValue(); stockVal = (sv && typeof sv === 'object') ? sv.value : sv; } } catch (e) {}
    let outM = [], lowM = [];
    try { const st = computeInventoryStatus(); outM = st.materials.filter(m => !m.isUnmapped && m.remaining <= 0 && m.consumed > 0); lowM = st.materials.filter(m => !m.isUnmapped && m.remaining > 0 && m.remaining < 5); } catch (e) {}
    const db = ensureProDb();
    const finJars = (db.finished || []).filter(f => f.status !== 'ملغي' && f.status !== 'محجوز').reduce((s, f) => s + (Number(f.qtyRemainingJars) || 0), 0);
    const batches = db.batches || [];
    const expiredLots = (db.lots || []).filter(l => (Number(l.qtyRemaining) || 0) > 0 && isLotExpired(l));
    const recentOrders = orders.slice(-5).reverse();
    const recentAudit = (db.audit || []).slice(-5).reverse();
    const user = (typeof currentUser === 'function') ? currentUser() : null;
    const moneyTxt = stockVal == null ? '—' : ((typeof formatMoney === 'function') ? formatMoney(stockVal) : fmt(stockVal, 0) + ' جنيه');
    const pb = (p, l, fn, c) => (typeof permBtn === 'function') ? permBtn(p, l, fn, c) : `<button class="btn sm" onclick="${fn}">${l}</button>`;
    const alertRows = [
      ...outM.slice(0, 6).map(m => `<div class="dash-row"><span>🚫 ${esc(m.name)}</span><span class="dash-badge">نافد (${fmt(m.remaining, 1)})</span></div>`),
      ...lowM.slice(0, 5).map(m => `<div class="dash-row"><span>🔴 ${esc(m.name)}</span><span class="dash-badge warn">قرب يخلص (${fmt(m.remaining, 1)})</span></div>`),
      ...expiredLots.slice(0, 4).map(l => `<div class="dash-row"><span>⏰ لوت ${esc(l.code)} — ${esc(l.material)}</span><span class="dash-badge">منتهي ${esc(l.expiryDate || '')}</span></div>`)
    ].join('');
    el.innerHTML = `
      <div class="dash-head">
        <div><div class="dash-title">🏠 لوحة القيادة</div><div class="dash-sub">${esc(user ? user.name + ' • ' + userRoleLabel(user.role) : '')} — ${esc(proToday())}</div></div>
        <div class="dash-actions" style="margin-inline-start:auto;">
          <button class="btn ghost" onclick="toggleNotifPanel()">🔔 الإشعارات <span id="dashBellBadge" style="display:none;background:#FE2C55;color:#fff;border-radius:10px;font-size:11px;font-weight:800;padding:0 7px;">0</span></button>
          ${pb('order.create', '➕ أمر إنتاج جديد', "document.getElementById('newOrderBtn')?.click()", 'primary')}
          ${pb('batch.execute', '🧪 تنفيذ تشغيلة', 'openBatchChooser()')}
          ${pb('backup.export', '💾 نسخة احتياطية', 'createBackup()')}
        </div>
      </div>
      <div class="dash-kpis">
        <div class="dash-kpi" onclick="document.querySelector('[data-tab=recipes]')?.click()"><div class="lbl">🧪 الريسيبيهات</div><div class="val" data-count="${recipes.length}">${fmt(recipes.length, 0)}</div><div class="hint">تركيبة مسجلة</div></div>
        <div class="dash-kpi" onclick="document.querySelector('[data-tab=orders]')?.click()"><div class="lbl">🏭 أوامر نشطة</div><div class="val" data-count="${activeOrders.length}">${fmt(activeOrders.length, 0)}</div><div class="hint">منجزة: ${fmt(doneOrders.length, 0)}</div></div>
        <div class="dash-kpi" onclick="document.querySelector('[data-tab=inventory]')?.click()"><div class="lbl">💰 قيمة المخزون المتاح</div><div class="val">${esc(moneyTxt)}</div><div class="hint">بالجنيه</div></div>
        <div class="dash-kpi" onclick="document.querySelector('[data-tab=inventory]')?.click()"><div class="lbl">🚫 خامات نافدة</div><div class="val" style="color:${outM.length ? 'var(--danger)' : ''}">${fmt(outM.length, 0)}</div><div class="hint">${outM.length ? esc(outM.slice(0, 2).map(m => m.name).join(' • ')) : 'المخزون تمام'}</div></div>
        <div class="dash-kpi" onclick="document.querySelector('[data-tab=pro]')?.click()"><div class="lbl">📦 منتج نهائي متاح</div><div class="val" data-count="${finJars}">${fmt(finJars, 0)}</div><div class="hint">برطمان جاهز للشحن</div></div>
        <div class="dash-kpi" onclick="document.querySelector('[data-tab=pro]')?.click()"><div class="lbl">🧪 تشغيلات منفذة</div><div class="val" data-count="${batches.length}">${fmt(batches.length, 0)}</div><div class="hint">تشغيلة فعلية مسجلة</div></div>
      </div>
      ${dashChartsHTML()}
      <div class="dash-grid">
        <div>
          <div class="dash-card"><h3>🏭 آخر الأوامر</h3>${recentOrders.length ? recentOrders.map(o => `<div class="dash-row"><span><strong>#${esc(o.number)}</strong> ${esc(o.recipe_name || (STATE.recipes.recipes.find(r => r.id === o.recipe_id) || {}).name || '')} <span style="color:var(--text-3)">(${fmt(o.quantity, 1)} ${esc(o.unit || '')})</span></span><span class="dash-badge ${o.status === 'منجز' ? 'ok' : 'warn'}">${esc(o.status || '')}</span></div>`).join('') : '<div style="color:var(--text-3)">لا توجد أوامر بعد.</div>'}</div>
          <div class="dash-card"><h3>🧾 أحدث العمليات</h3>${recentAudit.length ? recentAudit.map(a => `<div class="dash-row"><span>${esc(a.action)}</span><span style="color:var(--text-3);font-size:11.5px">${esc(String(a.at || '').slice(0, 16).replace('T', ' '))}</span></div>`).join('') : '<div style="color:var(--text-3)">لا توجد عمليات مسجلة بعد.</div>'}</div>
        </div>
        <div>
          <div class="dash-card"><h3>🚨 تنبيهات المخزون</h3>${alertRows || '<div style="color:var(--success);font-weight:800;">✅ كل المخزون تمام</div>'}</div>
          <div class="dash-card"><h3>⚡ إجراءات سريعة</h3><div class="dash-actions">
            ${pb('receipt.create', '📥 استلام خامة', "document.querySelector('[data-tab=pro]')?.click(); setTimeout(() => { if (typeof openReceiptModal === 'function') openReceiptModal(); }, 80)")}
            ${pb('inventory.import', '📥 استيراد جرد Excel', "document.querySelector('[data-tab=inventory]')?.click()")}
            ${pb('recipe.view', '📕 PDF كل الريسيبيهات', 'exportAllRecipesPDF()')}
            ${pb('integrity.view', '🔍 فحص السلامة الشامل', 'openIntegrityReport()')}
            <button class="btn ghost sm" onclick="openTraceability()">🔎 تتبع لوت / استدعاء</button>
          </div></div>
        </div>
      </div>`;
    try { countUpDash(el); } catch (_) {}
  } catch (e) { el.innerHTML = '<div class="dash-card">تعذر تحميل لوحة القيادة: ' + esc(e.message) + '</div>'; }
}
function countUpDash(root) {
  try {
    const els = (root || document).querySelectorAll('[data-count]');
    if (!els.length) return;
    if (document.documentElement.classList.contains('no-anim')) return;
    els.forEach(el => {
      const target = Number(el.dataset.count) || 0;
      if (!target) return;
      const t0 = performance.now(), dur = 750;
      const step = t => {
        const k = Math.min(1, (t - t0) / dur);
        const e2 = 1 - Math.pow(1 - k, 3);
        el.textContent = fmt(Math.round(target * e2), 0);
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  } catch (e) {}
}
function setSettingValue(key, val, kind) {
  if (typeof requireDo === 'function' && !requireDo('settings.edit')) { renderSettings(); return; }
  ensureProDb();
  const db = STATE.proDb;
  db.settings = db.settings || {};
  if (kind === 'num') {
    const n = Number(val);
    if (!isFinite(n) || n < 0) { toast('قيمة الإعداد غير صالحة', 'danger'); renderSettings(); return; }
    db.settings[key] = n;
  } else if (kind === 'bool') {
    db.settings[key] = !!val;
  } else {
    db.settings[key] = String(val == null ? '' : val).trim();
  }
  saveProDb().then(() => {
    toast('✅ اتحفظ الإعداد', 'success');
    renderAll();
  }).catch(() => { toast('❌ فشل حفظ الإعداد', 'danger'); renderSettings(); });
}
window.setSettingValue = setSettingValue;
function setAnimOff(off) {
  try { localStorage.setItem('cfp-anim-off', off ? '1' : '0'); } catch (e) {}
  document.documentElement.classList.toggle('no-anim', !!off);
  toast(off ? '🔇 الأنيميشن اتقفل' : '✨ الأنيميشن اتشغّل', 'success');
}
window.setAnimOff = setAnimOff;
function renderSettings() {
  const el = document.getElementById('settingsView');
  if (!el) return;
  ensureProDb();
  const st = STATE.proDb.settings || {};
  const canEdit = (typeof canDo === 'function') ? canDo('settings.edit') : false;
  const dis = canEdit ? '' : 'disabled title="تعديل الإعدادات للمدير/المهندس فقط"';
  const curTheme = document.documentElement.getAttribute('data-theme') || 'shadow';
  const themeOpts = CF_THEMES.map(x => `<option value="${x[0]}" ${x[0] === curTheme ? 'selected' : ''}>${esc(x[1])}</option>`).join('');
  const timeoutVal = (st.sessionTimeoutMin === undefined || st.sessionTimeoutMin === null) ? 15 : Number(st.sessionTimeoutMin);
  const tOpt = (v, l) => `<option value="${v}" ${timeoutVal === v ? 'selected' : ''}>${l}</option>`;
  const printDesigns = [['a', '🏛️ كلاسيكي رسمي'], ['b', '🎵 حديث'], ['c', '🛠️ تشغيلي'], ['d', '📊 مرجعي شامل'], ['e', '🎫 تشغيل سريع']];
  let printCur = 'a';
  try { printCur = localStorage.getItem('cfp-print-design') || 'a'; } catch (e) {}
  const printOpts = printDesigns.map(x => `<option value="${x[0]}" ${x[0] === printCur ? 'selected' : ''}>${x[1]}</option>`).join('');
  const animOff = (() => { try { return localStorage.getItem('cfp-anim-off') === '1'; } catch (e) { return false; } })();
  const q = (typeof qcSettings === 'function') ? qcSettings() : { tol: 5, crit: 10 };
  let healthLines = '';
  try {
    const h = _saveHealth || {};
    const rows = Object.entries(h.files || {}).slice(0, 14).map(([n, f]) => `<div style="display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:3px 0;border-bottom:1px dashed var(--border);"><span dir="ltr">${esc(n)}</span><span style="color:${f && f.ok === false ? 'var(--danger)' : 'var(--text-3)'};">${f && f.at ? esc(String(f.at).slice(0, 19).replace('T', ' ')) : '—'}</span></div>`).join('');
    healthLines = rows ? rows : '<div style="font-size:12px;color:var(--text-3);">لسه مفيش عمليات حفظ متسجلة في الجلسة دي.</div>';
    healthLines += `<div style="font-size:12px;margin-top:6px;color:var(--text-2);">آخر نسخة احتياطية: <strong>${esc(h.lastBackupAt || '—')}</strong> • فشل حفظ في الجلسة: <strong>${esc(h.failures || 0)}</strong></div>`;
  } catch (e) {}
  const btnDis = a => (typeof canDo === 'function' && canDo(a)) ? '' : 'disabled title="صلاحيتك الحالية لا تسمح"';
  el.innerHTML = `
    <div class="pro-card settings-card" style="margin-bottom:14px;">
      <h3 style="margin:0 0 4px;">⚙️ الإعدادات</h3>
      <div style="font-size:12px;color:var(--text-3);margin-bottom:12px;">👤 ${esc((currentUser() || {}).name || '—')} • ${esc(userRoleLabel((currentUser() || {}).role))} — الإعدادات بتتحفظ وتتسجل في سجل التدقيق.</div>
      <div class="set-row">
        <div class="set-fld"><label>🎨 ثيم البرنامج</label><select class="set-inp" onchange="applyTheme(this.value)">${themeOpts}</select></div>
        <div class="set-fld"><label>🖨️ تصميم الطباعة</label><select class="set-inp" onchange="if(typeof setPrintDesign==='function')setPrintDesign(this.value);">${printOpts}</select></div>
        <div class="set-fld"><label>🔒 قفل تلقائي بعد خمول (دقيقة)</label><select class="set-inp" ${dis} onchange="setSettingValue('sessionTimeoutMin',this.value,'num')">${tOpt(5, '5 دقائق')}${tOpt(15, '15 دقيقة')}${tOpt(30, '30 دقيقة')}${tOpt(60, 'ساعة')}${tOpt(0, 'بدون قفل تلقائي')}</select></div>
      </div>
      <label class="set-switch"><input type="checkbox" ${animOff ? '' : 'checked'} onchange="setAnimOff(!this.checked)"> ✨ الأنيميشن والحركات</label>
      <div class="set-note">زرار «🎨 الثيم» فوق بيلف على كل الثيمات بالترتيب، والقايمة دي بتختار أي ثيم مباشرة.</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;">
        <button class="btn ghost sm" onclick="lockDevice()">🔒 قفل الجهاز دلوقتي</button>
        <button class="btn ghost sm" onclick="openSwitchUser()">👤 تبديل المستخدم</button>
        <button class="btn ghost sm" onclick="openUserManager()" ${btnDis('admin.users')}>👥 إدارة المستخدمين والصلاحيات</button>
        <button class="btn ghost sm" onclick="loginBiometric()">👆 دخول بالبصمة</button>
        <button class="btn ghost sm" onclick="registerBiometric()">🔐 تسجيل بصمة للمستخدم الحالي</button>
      </div>
    </div>

    <div class="pro-card settings-card" style="margin-bottom:14px;">
      <h3 style="margin:0 0 8px;">🤖 الأتمتة والمزامنة السحابية</h3>
      <label class="set-switch"><input type="checkbox" ${dis} ${st.autoSyncEnabled === false ? '' : 'checked'} onchange="setSettingValue('autoSyncEnabled',this.checked,'bool')"> ☁️ مزامنة تلقائية مع كل حفظ (Google Drive)</label>
      <label class="set-switch"><input type="checkbox" ${dis} ${st.autoBackupEnabled === false ? '' : 'checked'} onchange="setSettingValue('autoBackupEnabled',this.checked,'bool')"> 💾 نسخ احتياطي تلقائي كل 12 ساعة</label>
      <div style="font-size:12.5px;color:var(--text-2);margin:8px 0;">حالة السحابة: <strong>[data-cloud-status-inline] ${esc(typeof cloudStatusText === 'function' ? cloudStatusText() : '—')}</strong></div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;">
        <button class="btn primary sm" onclick="cloudSyncNow()">☁️ مزامنة الآن</button>
        <button class="btn ghost sm" onclick="cloudBackupNow()">⬆️ رفع للسحابة</button>
        <button class="btn ghost sm" onclick="cloudRestoreNow()">⬇️ معاينة واسترجاع</button>
        <button class="btn ghost sm" onclick="cloudSignIn()">🔑 دخول جوجل</button>
        <button class="btn ghost sm" onclick="createBackup()">💾 نسخة احتياطية محلية</button>
        <button class="btn ghost sm" onclick="downloadBackupJSON()">⬇️ تنزيل JSON</button>
      </div>
      <div class="set-note">لو ظهر تعارض مزامنة، البرنامج بيوقف وبيعرض اختيار النسخة لكل ملف — مفيش حاجة بتتكتب فوقها من غير قرارك. ملف الجلسة (آخر تبويب) محلي لكل جهاز ومش بيتزامن.</div>
    </div>

    <div class="pro-card settings-card" style="margin-bottom:14px;">
      <h3 style="margin:0 0 8px;">🧪 حدود الجودة والمخزون</h3>
      <div class="set-row">
        <div class="set-fld"><label>عملة العرض</label><input class="set-inp" value="${esc(st.currency || 'جنية')}" ${dis} onchange="setSettingValue('currency',this.value,'str')"></div>
        <div class="set-fld"><label>تنبيه قرب الانتهاء (يوم)</label><input class="set-inp" type="number" min="0" step="1" value="${Number(st.expiryAlertDays) || 30}" ${dis} onchange="setSettingValue('expiryAlertDays',this.value,'num')"></div>
        <div class="set-fld"><label>حد المخزون المنخفض %</label><input class="set-inp" type="number" min="0" step="1" value="${Number(st.lowStockPct) || 20}" ${dis} onchange="setSettingValue('lowStockPct',this.value,'num')"></div>
        <div class="set-fld"><label>صلاحية افتراضية لاستلام من غير تاريخ (يوم)</label><input class="set-inp" type="number" min="1" step="1" value="${Number(st.defaultLotShelfDays) || 365}" ${dis} onchange="setSettingValue('defaultLotShelfDays',this.value,'num')"></div>
        <div class="set-fld"><label>حد قبول انحراف الوزن %</label><input class="set-inp" type="number" min="0.5" step="0.5" value="${q.tol}" ${dis} onchange="setQcTolerance(this.value,'tol')"></div>
        <div class="set-fld"><label>الحد الحرج %</label><input class="set-inp" type="number" min="0.5" step="0.5" value="${q.crit}" ${dis} onchange="setQcTolerance(this.value,'crit')"></div>
      </div>
      <div class="set-note">حدود القياسات لكل عائلة (pH/Brix/aw ورطوبة ونعومة) وصلاحية كل عائلة بتتعدّل من تبويب «الجودة والحساسيات» — قسم SPC تحت الرسم. تغيير أي حد بيعيد تقييم حكم التشغيلات فورًا.</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">
        <button class="btn ghost sm" onclick="document.querySelector('[data-tab=quality]')?.click()">✅ حدود القياسات والصلاحية</button>
        <button class="btn ghost sm" onclick="openMaterialQueue()" ${btnDis('material.link')}>🔗 خامات مش مربوطة بالمخزون</button>
        <button class="btn ghost sm" onclick="openIntegrityReport()" ${btnDis('integrity.view')}>🔍 فحص السلامة الشامل</button>
      </div>
    </div>

    <div class="pro-card settings-card">
      <h3 style="margin:0 0 8px;">🩺 صحة التخزين والحفظ</h3>
      ${healthLines}
    </div>`;
}

function renderAll() {
  renderStats();
  renderRecipes();
  renderOrders();
  renderAdditives();
  renderLibrary();
  renderInventory();
  // === ENHANCEMENT v2 ===
  if (typeof renderErrorsList === 'function') renderErrorsList();
  if (typeof renderQualityTab === 'function') renderQualityTab();
  if (typeof renderPackaging === 'function') renderPackaging();
  if (typeof renderCleaning === 'function') renderCleaning();
  try { ensureMaterialsDatalist(); renderStockAlerts(false); } catch (_) {}
  try { if (typeof renderDashboard === 'function') renderDashboard(); } catch (_) {}
  try { if (typeof renderSettings === 'function') renderSettings(); } catch (_) {}
  try { updateUserChip(); } catch (_) {}
  if (typeof renderPro === 'function') { try { renderPro(); } catch (_) {} }
  if (STATE.currentRecipeId) {
    const r = STATE.recipes.recipes.find(x => x.id === STATE.currentRecipeId);
    if (r) showRecipe(r);
  }
}

// ============== INVENTORY RENDERING ==============
function renderInventory() {
  const list = document.getElementById('invList');
  if (!list) return;
  const status = computeInventoryStatus();
  const snapEl = document.getElementById('invSnapshotDate');
  if (snapEl) snapEl.textContent = status.snapshot_date || '—';

  const search = (document.getElementById('invSearch')?.value || '').toLowerCase();
  const filter = document.getElementById('invStatusFlt')?.value || 'all';

  let materials = status.materials.slice();
  if (search) {
    materials = materials.filter(m => m.name.toLowerCase().includes(search));
  }
  if (filter === 'ok') materials = materials.filter(m => m.remaining >= 5 && !m.isUnmapped);
  else if (filter === 'low') materials = materials.filter(m => m.initial > 0 && (m.remaining / m.initial) < 0.2 && m.remaining > 0);
  else if (filter === 'critical') materials = materials.filter(m => m.remaining > 0 && m.remaining < 5 && !m.isUnmapped);
  else if (filter === 'negative') materials = materials.filter(m => m.remaining <= 0 && !m.isUnmapped);
  else if (filter === 'unmapped') materials = materials.filter(m => m.isUnmapped);

  // ترتيب: غير معرفة → منتهية → حرجة → منخفضة → عادي
  materials.sort((a, b) => {
    const score = (m) => {
      if (m.isUnmapped) return 0;
      if (m.remaining <= 0) return 1;
      if (m.remaining < 5) return 2;
      if (m.initial > 0 && (m.remaining / m.initial) < 0.2) return 3;
      return 4;
    };
    return score(a) - score(b) || (b.consumed - a.consumed);
  });

  // KPIs
  const totalInitial = status.materials.reduce((s, m) => s + (m.isUnmapped ? 0 : m.initial), 0);
  const totalConsumed = status.materials.reduce((s, m) => s + m.consumed, 0);
  const totalRemaining = status.materials.reduce((s, m) => s + (m.isUnmapped ? 0 : m.remaining), 0);
  document.getElementById('invKpiMaterials').textContent = status.materials.filter(m => !m.isUnmapped).length;
  document.getElementById('invKpiInitial').textContent = fmt(totalInitial, 1);
  document.getElementById('invKpiConsumed').textContent = fmt(totalConsumed, 1);
  document.getElementById('invKpiRemaining').textContent = fmt(totalRemaining, 1);
  const invValEl = document.getElementById('invKpiValue');
  if (invValEl) { try { const v = status.materials.reduce((s, m) => s + (m.isUnmapped ? 0 : Math.max(0, Number(m.remaining) || 0) * (Number(m.price) > 0 ? convertQtyForPrice(1, m.unit) * Number(m.price) : 0)), 0); invValEl.textContent = formatMoney(v); } catch (_) { invValEl.textContent = '—'; } }
  const bInv = document.getElementById('bInv');
  if (bInv) {
    const critical = status.materials.filter(m => !m.isUnmapped && m.remaining <= 0).length;
    bInv.textContent = critical || status.materials.filter(m => !m.isUnmapped).length;
    bInv.style.background = critical ? 'var(--danger)' : '';
  }

  if (!materials.length) {
    list.innerHTML = '<div class="empty"><div class="emo">📦</div><h4>لا توجد خامات تطابق الفلتر</h4><p>غيّر الفلتر أو البحث لعرض الخامات</p></div>';
    return;
  }

  list.innerHTML = `
    <table class="inv-tbl" style="width:100%;border-collapse:collapse;background:var(--surface);border-radius:12px;overflow:hidden;border:1px solid var(--border);">
      <thead>
        <tr style="background:var(--bg-2);">
          <th style="padding:12px;text-align:right;font-size:12px;font-weight:700;color:var(--text-2);">الخامة</th>
          <th style="padding:12px;text-align:center;font-size:12px;font-weight:700;color:var(--text-2);">📥 الجرد الأولي</th>
          <th style="padding:12px;text-align:center;font-size:12px;font-weight:700;color:var(--text-2);">🔥 المستهلك</th>
          <th style="padding:12px;text-align:center;font-size:12px;font-weight:700;color:var(--text-2);">✅ المتاح</th>
          <th style="padding:12px;text-align:center;font-size:12px;font-weight:700;color:var(--text-2);">💰 سعر الوحدة</th>
          <th style="padding:12px;text-align:center;font-size:12px;font-weight:700;color:var(--text-2);">🧮 القيمة المتاحة</th>
          <th style="padding:12px;text-align:center;font-size:12px;font-weight:700;color:var(--text-2);">📊 الحالة</th>
          <th style="padding:12px;text-align:center;font-size:12px;font-weight:700;color:var(--text-2);">🏭 الأوامر</th>
        </tr>
      </thead>
      <tbody>
        ${materials.map(m => {
          let badge = '', badgeBg = '', rowBg = '';
          if (m.isUnmapped) {
            badge = '❓ غير معرفة';
            badgeBg = 'background:#7C3AED;color:white;';
            rowBg = 'background:rgba(124,58,237,0.08);';
          } else if (m.remaining <= 0) {
            badge = '🚫 نفذت';
            badgeBg = 'background:var(--danger);color:white;';
            rowBg = 'background:var(--danger-soft);';
          } else if (m.remaining < 5) {
            badge = '🔴 حرجة';
            badgeBg = 'background:#DC2626;color:white;';
            rowBg = 'background:rgba(220,38,38,0.08);';
          } else if (m.initial > 0 && (m.remaining / m.initial) < 0.2) {
            badge = '⚠️ منخفضة';
            badgeBg = 'background:var(--warning);color:white;';
            rowBg = 'background:var(--warning-soft);';
          } else {
            badge = '✅ متاحة';
            badgeBg = 'background:var(--success);color:white;';
          }
          const ordersDetail = m.orders.length
            ? `<details><summary style="cursor:pointer;font-size:11px;color:var(--info);">${m.orders.length} أمر</summary>
                <div style="font-size:10px;padding:6px;background:var(--bg-2);border-radius:6px;margin-top:4px;max-height:120px;overflow:auto;">
                  ${m.orders.map(o => `#${o.number}: ${fmt(o.amount, 2)} ${m.unit}`).join('<br>')}
                </div>
              </details>`
            : '<span style="color:var(--muted);font-size:11px;">—</span>';
          const remainColor = m.remaining <= 0 ? 'var(--danger)' : m.remaining < 5 ? '#DC2626' : 'var(--success)';
          return `
            <tr style="${rowBg}border-bottom:1px solid var(--border);">
              <td style="padding:10px 12px;font-weight:700;color:var(--text);">
                ${esc(m.name)}
                ${m.note ? `<div style="font-size:10px;color:var(--muted);font-weight:400;margin-top:2px;">${esc(m.note)}</div>` : ''}
              </td>
              <td style="padding:10px 12px;text-align:center;font-family:'JetBrains Mono',monospace;color:var(--text-2);">${fmt(m.initial, 3)} ${esc(m.unit)}</td>
              <td style="padding:10px 12px;text-align:center;font-family:'JetBrains Mono',monospace;color:var(--warning);font-weight:700;">${fmt(m.consumed, 3)} ${esc(m.unit)}</td>
              <td style="padding:10px 12px;text-align:center;font-family:'JetBrains Mono',monospace;color:${remainColor};font-weight:800;font-size:15px;">${fmt(m.remaining, 3)} ${esc(m.unit)}${Number(m.movementNet) ? `<div style="font-size:9.5px;font-weight:600;color:var(--text-3);">حركات PRO: ${Number(m.movementNet) > 0 ? '+' : ''}${fmt(m.movementNet, 2)}</div>` : ''}</td>
              <td style="padding:10px 12px;text-align:center;font-size:12px;color:var(--text-2);">${Number(m.price) > 0 ? esc(formatMoney(m.price)) : '<span style="color:var(--warning);font-weight:700;">غير مسجل</span>'}</td>
              <td style="padding:10px 12px;text-align:center;font-size:12px;font-weight:700;color:var(--text);">${Number(m.price) > 0 && Number(m.remaining) > 0 ? esc(formatMoney(Math.max(0, Number(m.remaining)) * convertQtyForPrice(1, m.unit) * Number(m.price))) : '—'}</td>
              <td style="padding:10px 12px;text-align:center;"><span style="padding:4px 10px;border-radius:12px;font-size:11px;font-weight:700;${badgeBg}">${badge}</span></td>
              <td style="padding:10px 12px;text-align:center;">${ordersDetail}</td>
            </tr>
          `;
        }).join('')}
      </tbody>
    </table>
    <div style="margin-top:14px;padding:12px;background:var(--bg-2);border-radius:8px;font-size:12px;color:var(--text-3);">
      📊 <strong>إجمالي الأوامر المحسوبة:</strong> ${status.ordersCount} أمر إنتاج بعد ${status.snapshot_date}
      <br>⚠️ <strong>ملاحظة:</strong> الخامات بعلامة ❓ موجودة في الريسيبيهات لكن لا تطابق أي خامة في الجرد - راجع التسمية أو أضفها للجرد.
    </div>
  `;
  renderFinishedWip();
}

// ===== مخزون ديسمبر 2026: التام + الوسيط + مكان العينات/العملاء + سجل يومى =====
function finSizesText(it) {
  if (!it || !Array.isArray(it.sizes) || !it.sizes.length) return '—';
  return it.sizes.map(s => {
    if (s.net !== null && s.net !== undefined) return `${esc(s.label || '')}: صافى ${fmt(s.net, 0)} (عدد ${fmt(s.qty, 0)})`;
    return `${esc(s.label || '')}: ${fmt(s.qty, 0)}`;
  }).join(' · ');
}
function renderFinishedWip() {
  const fb = document.getElementById('finBlock');
  const wb = document.getElementById('wipBlock');
  if (fb) {
    const items = (STATE.finished && STATE.finished.items) || [];
    if (!items.length) {
      fb.innerHTML = '<div class="empty" style="margin-top:20px;"><div class="emo">🏁</div><h4>لا توجد بيانات مخزون تام</h4><p>تُقرأ من finished.json (جرد ديسمبر 2026)</p></div>';
    } else {
      const groups = {};
      items.forEach((it, idx) => {
        const gk = (it.location || 'مصنع') + '||' + (it.category || 'عام');
        (groups[gk] = groups[gk] || []).push({ it, idx });
      });
      let totalNet = 0;
      let html = '<div class="pro-sec-title" style="margin-top:26px;">🏁 المخزون التام — جاهز للبيع (جرد ديسمبر 2026)</div>';
      Object.keys(groups).sort().forEach(gk => {
        const parts = gk.split('||');
        const loc = parts[0], cat = parts[1] || '';
        const rows = groups[gk];
        const gNet = rows.reduce((s, r) => s + (Number(r.it.net) || 0), 0);
        totalNet += gNet;
        html += `<details open style="margin-bottom:10px;background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:10px 12px;">
          <summary style="cursor:pointer;font-weight:800;color:var(--text);">${esc(loc)} — ${esc(cat)} <span style="color:var(--muted);font-weight:600;">(${rows.length} صنف · الصافى الكلى ${fmt(gNet, 0)})</span></summary>
          <div style="overflow:auto;"><table class="inv-tbl" style="width:100%;border-collapse:collapse;margin-top:8px;min-width:640px;">
            <thead><tr style="background:var(--bg-2);">
              <th style="padding:8px;text-align:right;font-size:12px;color:var(--text-2);">الصنف</th>
              <th style="padding:8px;text-align:center;font-size:12px;color:var(--text-2);">العبوه</th>
              <th style="padding:8px;text-align:center;font-size:12px;color:var(--text-2);">الباركود</th>
              <th style="padding:8px;text-align:center;font-size:12px;color:var(--text-2);">التفاصيل</th>
              <th style="padding:8px;text-align:center;font-size:12px;color:var(--text-2);">الصافى ✏️</th>
            </tr></thead><tbody>
            ${rows.map(r => `<tr style="border-bottom:1px solid var(--border);">
              <td style="padding:8px 10px;font-weight:700;color:var(--text);">${esc(r.it.name)}</td>
              <td style="padding:8px;text-align:center;color:var(--text-2);">${esc(r.it.pack || '—')}</td>
              <td style="padding:8px;text-align:center;color:var(--text-2);font-family:'JetBrains Mono',monospace;">${(r.it.barcode && r.it.barcode !== '0') ? esc(r.it.barcode) : '—'}</td>
              <td style="padding:8px;text-align:center;color:var(--text-2);font-size:12px;">${finSizesText(r.it)}</td>
              <td style="padding:8px;text-align:center;"><input type="number" step="1" value="${Number(r.it.net) || 0}" onchange="setFinishedNet(${r.idx}, this.value)" style="width:88px;padding:5px 6px;text-align:center;font-weight:800;border:1px solid var(--border);border-radius:8px;background:var(--bg-2);color:var(--text);"></td>
            </tr>`).join('')}
            </tbody></table></div></details>`;
      });
      html += `<div style="font-size:12px;color:var(--muted);">إجمالي الصافى (قطع/عبوات): <strong style="color:var(--text);">${fmt(totalNet, 0)}</strong> — تعديل الصافى يحفظ تلقائياً في finished.json</div>`;
      fb.innerHTML = html;
    }
  }
  if (wb) {
    const items = (STATE.wip && STATE.wip.items) || [];
    if (!items.length) {
      wb.innerHTML = '<div class="empty" style="margin-top:16px;"><div class="emo">🫙</div><h4>لا توجد بيانات وسيط</h4><p>تُقرأ من wip.json (جرد ديسمبر 2026)</p></div>';
    } else {
      const groups = {};
      items.forEach((it, idx) => {
        const gk = it.category || 'عام';
        (groups[gk] = groups[gk] || []).push({ it, idx });
      });
      let totalNet = 0;
      let html = '<div class="pro-sec-title" style="margin-top:26px;">🫙 المخزون الوسيط — جالونات (جرد ديسمبر 2026)</div>';
      Object.keys(groups).sort().forEach(cat => {
        const rows = groups[cat];
        const gNet = rows.reduce((s, r) => s + (Number(r.it.net) || 0), 0);
        totalNet += gNet;
        html += `<details open style="margin-bottom:10px;background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:10px 12px;">
          <summary style="cursor:pointer;font-weight:800;color:var(--text);">${esc(cat)} <span style="color:var(--muted);font-weight:600;">(${rows.length} صنف · الصافى الكلى ${fmt(gNet, 1)} كجم)</span></summary>
          <div style="overflow:auto;"><table class="inv-tbl" style="width:100%;border-collapse:collapse;margin-top:8px;min-width:560px;">
            <thead><tr style="background:var(--bg-2);">
              <th style="padding:8px;text-align:right;font-size:12px;color:var(--text-2);">الصنف</th>
              <th style="padding:8px;text-align:center;font-size:12px;color:var(--text-2);">العبوه</th>
              <th style="padding:8px;text-align:center;font-size:12px;color:var(--text-2);">العدد</th>
              <th style="padding:8px;text-align:center;font-size:12px;color:var(--text-2);">الكميه (كجم)</th>
              <th style="padding:8px;text-align:center;font-size:12px;color:var(--text-2);">الصافى (كجم) ✏️</th>
            </tr></thead><tbody>
            ${rows.map(r => `<tr style="border-bottom:1px solid var(--border);">
              <td style="padding:8px 10px;font-weight:700;color:var(--text);">${esc(r.it.name)}</td>
              <td style="padding:8px;text-align:center;color:var(--text-2);">${esc(r.it.pack || '—')}</td>
              <td style="padding:8px;text-align:center;color:var(--text-2);">${fmt(r.it.count || 0, 0)}</td>
              <td style="padding:8px;text-align:center;color:var(--text-2);">${fmt(r.it.qty || 0, 2)}</td>
              <td style="padding:8px;text-align:center;"><input type="number" step="0.01" value="${Number(r.it.net) || 0}" onchange="setWipNet(${r.idx}, this.value)" style="width:104px;padding:5px 6px;text-align:center;font-weight:800;border:1px solid var(--border);border-radius:8px;background:var(--bg-2);color:var(--text);"></td>
            </tr>`).join('')}
            </tbody></table></div></details>`;
      });
      html += `<div style="font-size:12px;color:var(--muted);">إجمالي الصافى: <strong style="color:var(--text);">${fmt(totalNet, 1)} كجم</strong> — تعديل الصافى يحفظ تلقائياً في wip.json</div>`;
      wb.innerHTML = html;
    }
  }
}
async function setFinishedNet(idx, val) {
  const it = STATE.finished && STATE.finished.items && STATE.finished.items[idx];
  if (!it) return;
  it.net = Number(val) || 0;
  await saveFinished();
  toast('تم حفظ صافى «' + it.name + '» = ' + fmt(it.net, 0), 'success');
}
async function setWipNet(idx, val) {
  const it = STATE.wip && STATE.wip.items && STATE.wip.items[idx];
  if (!it) return;
  it.net = Number(val) || 0;
  await saveWip();
  toast('تم حفظ صافى «' + it.name + '» = ' + fmt(it.net, 2) + ' كجم', 'success');
}
function setOrdView(v) { STATE.ordView = v; renderOrders(); }
function renderSalesOrders() {
  const sb = document.getElementById('salesBlock');
  if (!sb) return;
  const orders = (STATE.sales && STATE.sales.orders) || [];
  if (!orders.length) {
    sb.innerHTML = '<div class="empty"><div class="emo">🛒</div><h4>لا توجد طلبات عملاء بعد</h4><p>تُقرأ من sales.json (طلبيات العملاء سبتمبر — ديسمبر)</p></div>';
    return;
  }
  const byClient = {};
  const clientOrder = [];
  orders.forEach(o => {
    if (!byClient[o.client]) { byClient[o.client] = []; clientOrder.push(o.client); }
    byClient[o.client].push(o);
  });
  let html = `<div style="font-size:13px;color:var(--text-2);margin-bottom:10px;">🛒 طلبات العملاء — <strong>${orders.length}</strong> طلبية · <strong>${Object.keys(byClient).length}</strong> عميل (من ملفات الطلبيات سبتمبر — ديسمبر 2026)</div>`;
  clientOrder.forEach(client => {
    const os = byClient[client];
    const totQty = os.reduce((s, o) => s + (o.items || []).reduce((a, i) => a + (Number(i.qty) || 0), 0), 0);
    html += `<details open style="margin-bottom:10px;background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:10px 12px;">
      <summary style="cursor:pointer;font-weight:800;color:var(--text);">👥 ${esc(client)} <span style="color:var(--muted);font-weight:600;">(${os.length} طلبية · إجمالي الكميات ${fmt(totQty, 0)})</span></summary>
      ${os.map(o => `<details style="margin-top:8px;background:var(--bg-2);border:1px solid var(--border);border-radius:10px;padding:8px 12px;">
        <summary style="cursor:pointer;font-weight:700;color:var(--text);font-size:13px;">
          ${o.orderDate ? '📅 طلبيه ' + esc(o.orderDate) : '📅 بدون تاريخ'}${o.shipDate ? ' ← تسليم ' + esc(o.shipDate) : ''}${o.note ? ' · إذن ' + esc(o.note) : ''}${o.month ? ' · <span style="color:var(--muted);">' + esc(o.month) + '</span>' : ''}
          <span style="color:var(--muted);font-weight:600;">(${(o.items || []).length} صنف)</span>
        </summary>
        <div style="margin-top:6px;">${o.delivered ? '<span style="color:var(--success);font-weight:800;font-size:12px;">🚚 سُلّمت ' + esc(o.deliveredAt || '') + '</span>' : '<button class="btn success sm" onclick="deliverSalesOrder(' + STATE.sales.orders.indexOf(o) + ')">🚚 تسليم وخصم من التام</button>'}</div>
        <div style="overflow:auto;margin-top:6px;"><table style="width:100%;border-collapse:collapse;min-width:520px;">
          <thead><tr style="background:var(--surface);">
            <th style="padding:7px;text-align:right;font-size:12px;color:var(--text-2);">الصنف</th>
            <th style="padding:7px;text-align:center;font-size:12px;color:var(--text-2);">العبوه</th>
            <th style="padding:7px;text-align:center;font-size:12px;color:var(--text-2);">الباركود</th>
            <th style="padding:7px;text-align:center;font-size:12px;color:var(--text-2);">العدد</th>
          </tr></thead><tbody>
          ${(o.items || []).map(i => `<tr style="border-bottom:1px solid var(--border);">
            <td style="padding:7px 10px;font-weight:600;color:var(--text);">${esc(i.name)}${i.note ? `<div style="font-size:10px;color:var(--muted);font-weight:400;">${esc(i.note)}</div>` : ''}</td>
            <td style="padding:7px;text-align:center;color:var(--text-2);">${esc(i.pack || '—')}</td>
            <td style="padding:7px;text-align:center;color:var(--text-2);font-family:'JetBrains Mono',monospace;">${(i.barcode && i.barcode !== '0') ? esc(i.barcode) : '—'}</td>
            <td style="padding:7px;text-align:center;font-weight:800;color:var(--text);">${fmt(i.qty || 0, 0)}</td>
          </tr>`).join('')}
          </tbody></table></div>
      </details>`).join('')}
    </details>`;
  });
  sb.innerHTML = html;
}
function renderSamplesBlock() {
  const sb = document.getElementById('salesBlock');
  if (!sb) return;
  const samples = (STATE.daily && STATE.daily.samples) || [];
  if (!samples.length) {
    sb.innerHTML = '<div class="empty"><div class="emo">🧪</div><h4>لا توجد عينات مسجلة</h4><p>تُستخرج من سجل العمل اليومى (daily.json)</p></div>';
    return;
  }
  sb.innerHTML = `<div style="font-size:13px;color:var(--text-2);margin-bottom:10px;">🧪 العينات المسجلة — <strong>${samples.length}</strong> عينة (من سجل العمل اليومى)</div>
    <div style="overflow:auto;background:var(--surface);border:1px solid var(--border);border-radius:12px;">
    <table style="width:100%;border-collapse:collapse;min-width:620px;">
      <thead><tr style="background:var(--bg-2);">
        <th style="padding:9px;text-align:right;font-size:12px;color:var(--text-2);">التاريخ</th>
        <th style="padding:9px;text-align:right;font-size:12px;color:var(--text-2);">الصنف</th>
        <th style="padding:9px;text-align:center;font-size:12px;color:var(--text-2);">الكميه</th>
        <th style="padding:9px;text-align:right;font-size:12px;color:var(--text-2);">البيان</th>
        <th style="padding:9px;text-align:center;font-size:12px;color:var(--text-2);">التنفيذ</th>
      </tr></thead><tbody>
      ${samples.map(s => `<tr style="border-bottom:1px solid var(--border);">
        <td style="padding:8px 10px;color:var(--text-2);">${esc(s.date || '—')}</td>
        <td style="padding:8px 10px;font-weight:700;color:var(--text);">${esc(s.item || '')}</td>
        <td style="padding:8px;text-align:center;color:var(--text-2);">${esc(String(s.qty ?? '—'))}</td>
        <td style="padding:8px 10px;color:var(--text-2);">${esc(s.note || '—')}</td>
        <td style="padding:8px;text-align:center;color:var(--text-2);">${esc(s.exec || '—')}</td>
      </tr>`).join('')}
      </tbody></table></div>`;
}
function renderDailyViewer() {
  const el = document.getElementById('dailyViewerBody');
  if (!el) return;
  const entries = (STATE.daily && STATE.daily.entries) || [];
  if (!entries.length) {
    el.innerHTML = '<div class="pro-empty">لا توجد بيانات عمل يومى (daily.json فارغ أو غير موجود)</div>';
    return;
  }
  const months = [...new Set(entries.map(e => e.month).filter(Boolean))].sort();
  const stores = [...new Set(entries.map(e => e.store).filter(Boolean))].sort();
  const mf = STATE.dailyMonthFlt || 'all';
  const sf = STATE.dailyStoreFlt || 'all';
  let rows = entries.filter(e => (mf === 'all' || e.month === mf) && (sf === 'all' || e.store === sf));
  const total = rows.length;
  rows = rows.slice(0, 300);
  el.innerHTML = `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;align-items:center;">
      <select onchange="STATE.dailyMonthFlt=this.value;renderDailyViewer()" style="padding:6px 10px;">
        <option value="all" ${mf === 'all' ? 'selected' : ''}>كل الشهور</option>
        ${months.map(m => `<option value="${esc(m)}" ${mf === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}
      </select>
      <select onchange="STATE.dailyStoreFlt=this.value;renderDailyViewer()" style="padding:6px 10px;">
        <option value="all" ${sf === 'all' ? 'selected' : ''}>كل المخازن</option>
        ${stores.map(s => `<option value="${esc(s)}" ${sf === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
      </select>
      <span style="color:var(--muted);font-size:12px;">عرض ${rows.length} من ${total} حركة</span>
    </div>
    <div style="max-height:440px;overflow:auto;border:1px solid var(--border);border-radius:12px;">
    <table class="pro-table" style="width:100%;">
      <thead><tr><th>التاريخ</th><th>المخزن</th><th>الطلب / الصنف</th><th>الكميه</th><th>الحاله</th><th>البيان</th><th>التنفيذ</th></tr></thead>
      <tbody>${rows.map(e => `<tr>
        <td>${esc(e.date || '—')}</td><td>${esc(e.store || '—')}</td><td><strong>${esc(e.item || '')}</strong></td>
        <td>${esc(String(e.qty ?? '—'))}</td><td>${esc(e.status || '—')}</td><td>${esc(e.note || '—')}</td><td>${esc(e.exec || '—')}</td>
      </tr>`).join('')}</tbody>
    </table></div>`;
}

function styleSheetA4(ws, opts){
  opts = opts || {};
  const ref = ws['!ref'] ? XLSX.utils.decode_range(ws['!ref']) : { s:{r:0,c:0}, e:{r:0,c:0} };
  const rowCnt = ref.e.r - ref.s.r + 1;
  const colCnt = ref.e.c - ref.s.c + 1;
  if (!ws['!cols'] || ws['!cols'].length < colCnt) {
    const existing = ws['!cols'] || [];
    const autoCols = [];
    for (let c = ref.s.c; c <= ref.e.c; c++) {
      let w = (existing[c] && existing[c].wch) ? existing[c].wch : 10;
      for (let r = ref.s.r; r <= Math.min(ref.e.r, ref.s.r + 120); r++) {
        const cell = ws[XLSX.utils.encode_cell({r, c})];
        if (!cell || cell.v == null) continue;
        const txt = String(cell.v);
        const maxLine = txt.split(/\r?\n/).reduce((m, s) => Math.max(m, s.length), 0);
        w = Math.max(w, Math.min(48, Math.ceil(maxLine * 1.18 + 3)));
      }
      autoCols.push({ wch: w });
    }
    ws['!cols'] = autoCols;
  }
  const singlePage = (opts.fitToHeight !== undefined) ? opts.fitToHeight : (rowCnt <= 44 ? 1 : 0);
  const autoLand = (opts.landscape !== undefined) ? opts.landscape : (colCnt >= 8);
  ws['!margins'] = { left:0.25, right:0.25, top:0.35, bottom:0.35, header:0.15, footer:0.15 };
  ws['!pageSetup'] = { orientation: autoLand ? 'landscape' : 'portrait', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: singlePage };
  ws['!sheetViews'] = ws['!sheetViews'] || [{ rightToLeft:true }];
  if (ws['!sheetViews'][0]) ws['!sheetViews'][0].rightToLeft = true;
  if (!ws['!freeze']) ws['!freeze'] = { xSplit:0, ySplit:1, topLeftCell:'A2', activePane:'bottomLeft', state:'frozen' };
  return ws;
}
function setCols(ws, widths){ ws['!cols'] = widths.map(w=>({wch:w})); return ws; }
function autoFitCols(aoa, maxW){
  maxW = maxW || 46;
  const cols=[]; (aoa||[]).forEach(row=>{ (row||[]).forEach((v,i)=>{ const len = String(v==null?'':v).length; const w = Math.min(maxW, Math.max(cols[i]||10, Math.min(36, len*1.15+3))); cols[i]=Math.max(cols[i]||10,w); }); });
  return cols.map(w=>({wch:Math.ceil(w)}));
}
function writeA4Workbook(wb, filename, opts){
  (wb.SheetNames||[]).forEach(n=>{ const ws=wb.Sheets[n]; if(ws) styleSheetA4(ws, opts); });
  XLSX.writeFile(wb, filename);
}
