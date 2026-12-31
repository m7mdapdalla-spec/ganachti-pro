// ===== MODULE 10_tabs_import.js — التبويبات والبحث واستيراد المخزون وواجهة مرونة الخامات والملحقات =====
// ============== TABS ==============
$$('.tab').forEach(t => {
  t.addEventListener('click', () => {
    $$('.tab').forEach(x => x.classList.remove('active'));
    t.classList.add('active');
    const which = t.dataset.tab;
    $$('.tab-panel').forEach(p => p.classList.toggle('active', p.dataset.panel === which));
    STATE.session.last_tab = which;
    saveSession();
    // === ENHANCEMENT v2: تحديث التابات الجديدة عند التبديل ===
    if (which === 'errors' && typeof renderErrorsList === 'function') renderErrorsList();
    if (which === 'quality' && typeof renderQualityTab === 'function') renderQualityTab();
    if (which === 'packaging' && typeof renderPackaging === 'function') renderPackaging();
    if (which === 'cleaning' && typeof renderCleaning === 'function') renderCleaning();
    if (which === 'pro' && typeof renderPro === 'function') renderPro();
    if (which === 'dashboard' && typeof renderDashboard === 'function') renderDashboard();
    if (which === 'settings' && typeof renderSettings === 'function') renderSettings();
  });
});

// ============== SEARCH & FILTERS ==============
$('#recSearch').addEventListener('input', (e) => { STATE.search = e.target.value; renderRecipes(); });
$('#fltType').addEventListener('change', (e) => { STATE.fltType = e.target.value; renderRecipes(); });
$('#fltCat').addEventListener('change', (e) => { STATE.fltCat = e.target.value; renderRecipes(); });
$('#ordSearch').addEventListener('input', (e) => { STATE.ordSearch = e.target.value; renderOrders(); });
$('#ordStatusFlt').addEventListener('change', (e) => { STATE.ordStatusFlt = e.target.value; renderOrders(); });
// Library tab
$('#libSearch')?.addEventListener('input', () => renderLibrary());
$('#libRangeFlt')?.addEventListener('change', () => renderLibrary());
// Inventory tab
$('#invSearch')?.addEventListener('input', (e) => { STATE.invSearch = e.target.value; renderInventory(); });
$('#proSearch')?.addEventListener('input', () => { if (typeof renderPro === 'function') renderPro(); });
document.getElementById('proRestoreFile')?.addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0]; e.target.value = '';
  if (!file) return;
  if (!requireDo('backup.restore')) return;
  try {
    const obj = JSON.parse(await file.text());
    const v = validateBackupObject(obj);
    const _cur = buildBackupObject();
    const _label = { recipes: 'التركيبات', orders: 'الأوامر', inventory: 'الخامات', finished: 'مخزون تام', wip: 'وسيط', sales: 'طلبيات', daily: 'يومي', errors: 'أخطاء', packaging: 'تغليف', cleaning: 'تنظيف', quality: 'فحوصات جودة', payroll: 'مرتبات (موظفين)', proDb: 'لوتات PRO' };
    const diffRows = Object.keys(_label).map(k => {
      const curN = countBackupKey(_cur, k), newN = countBackupKey(obj, k), d = newN - curN;
      return '<tr><td style="text-align:right;padding:3px 8px;border-bottom:1px solid var(--border);">' + _label[k] + '</td><td style="padding:3px 8px;border-bottom:1px solid var(--border);">' + curN + '</td><td style="padding:3px 8px;border-bottom:1px solid var(--border);font-weight:800;">' + newN + '</td><td style="padding:3px 8px;border-bottom:1px solid var(--border);color:' + (d === 0 ? 'var(--text-3)' : (d > 0 ? 'var(--success)' : 'var(--danger)')) + ';">' + (d > 0 ? '+' : '') + d + '</td></tr>';
    }).join('');
    const body = '<div style="font-size:13px;font-weight:800;">معاينة الفروقات قبل الاستعادة (الحالي ← النسخة):</div>'
      + '<table style="width:100%;border-collapse:collapse;font-size:12.5px;margin:8px 0;"><thead><tr><th style="text-align:right;padding:4px 8px;border-bottom:2px solid var(--border-l);">البيانات</th><th style="padding:4px 8px;border-bottom:2px solid var(--border-l);">الحالي</th><th style="padding:4px 8px;border-bottom:2px solid var(--border-l);">النسخة</th><th style="padding:4px 8px;border-bottom:2px solid var(--border-l);">الفرق</th></tr></thead><tbody>' + diffRows + '</tbody></table>'
      + (v.issues.length ? v.issues.map(i => '<div class="pro-issue">' + (i.severity === 'danger' ? proBadge('خطر', '#DC2626') : proBadge('تنبيه', '#D97706')) + '<div>' + esc(i.message) + '</div></div>').join('') : '')
      + '<div style="font-size:11.5px;color:var(--warning);margin-top:6px;">⚠️ الاستعادة هتستبدل البيانات الحالية. اتعملت نسخة تلقائية من الحالي قبل الاستعادة في المتصفح.</div>';
    openModal('⬆️ معاينة استعادة النسخة الاحتياطية', body, async () => {
      await applyBackupObject(obj);
      toast('✅ تمت استعادة النسخة الاحتياطية', 'success');
    });
  } catch (err) { toast('خطأ في قراءة النسخة: ' + err.message, 'danger'); }
});
// ===== استيراد المخزون من Excel =====
function parseInvNum(v) {
  if (typeof v === 'number') return v;
  const s = String(v ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,٬\s]/g, '');
  const n = parseFloat(s);
  return isNaN(n) ? NaN : n;
}
async function importInventoryFromExcel(file) {
  const st = $('#invExcelStatus');
  try {
    if (!requireDo('inventory.import')) return;
    if (typeof XLSX === 'undefined') throw new Error('مكتبة Excel لم تُحمّل (تحقق من الإنترنت)');
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
    if (!rows.length) throw new Error('الملف فارغ');
    const parsed = parseInventoryRows(rows);
    if (!parsed.materials.length) throw new Error('لم يتم العثور على خامات صالحة — تأكد من وجود عمود الخامة وعمود الكمية');
    const cmp = compareInventoryImport((STATE.inventory && STATE.inventory.materials) || [], parsed.materials);
    const listHtml = (arr, color) => arr.length ? '<div style="font-size:12px;color:' + color + ';margin:3px 0 8px;">' + arr.slice(0, 15).map(esc).join('، ') + (arr.length > 15 ? ' ... (+' + (arr.length - 15) + ')' : '') + '</div>' : '';
    const body = `
      <div style="font-size:13px;line-height:1.9;">
        <div>📅 تاريخ الجرد المكتشف: <strong>${esc(parsed.snapshotDate)}</strong> • خامات صالحة: <strong>${parsed.materials.length}</strong> • صفوف ملاحظات/أخطاء: <strong>${parsed.issues.length}</strong></div>
        ${parsed.hasPriceColumn ? '<div style="color:var(--success);font-weight:700;">✅ تم العثور على عمود السعر وهيتسجل في كروت الخامات.</div>' : '<div style="color:var(--warning);font-weight:700;">⚠️ لا يوجد عمود سعر في الملف — التكلفة هتفضل ناقصة لحد ما تضيف الأسعار.</div>'}
        ${cmp.added.length ? '<div style="font-weight:800;margin-top:8px;">🆕 خامات جديدة (' + cmp.added.length + '):</div>' + listHtml(cmp.added, 'var(--success)') : ''}
        ${cmp.changed.length ? '<div style="font-weight:800;margin-top:8px;">✏️ خامات كميتها هتتغير (' + cmp.changed.length + '):</div><div style="font-size:12px;max-height:150px;overflow:auto;">' + cmp.changed.slice(0, 20).map(c => '<div>' + esc(c.name) + ': ' + fmt(c.before, 3) + ' ← <strong>' + fmt(c.after, 3) + '</strong>' + (Number(c.afterPrice) > 0 ? ' • سعر ' + fmt(c.afterPrice, 2) : '') + '</div>').join('') + '</div>' : ''}
        ${cmp.removed.length ? '<div style="font-weight:800;margin-top:8px;color:var(--danger);">🗑️ خامات موجودة حاليًا ومش في الملف (' + cmp.removed.length + ') — هتختفي من الجرد:</div>' + listHtml(cmp.removed, 'var(--danger)') : ''}
        ${parsed.duplicates.length ? '<div style="font-weight:800;margin-top:8px;color:var(--warning);">🔀 أسماء مكررة في الملف (هتتجمع تلقائيًا):</div>' + listHtml(parsed.duplicates, 'var(--warning)') : ''}
        ${parsed.issues.length ? '<div style="font-weight:800;margin-top:8px;color:var(--warning);">⚠️ ملاحظات على الصفوف:</div><div style="font-size:12px;max-height:120px;overflow:auto;">' + parsed.issues.slice(0, 20).map(i => '<div>صف ' + i.row + ': ' + esc(i.message) + (i.name ? ' (' + esc(i.name) + ')' : '') + '</div>').join('') + '</div>' : ''}
        ${cmp.missingPrices.length ? '<div style="font-size:12px;color:var(--text-3);margin-top:8px;">💰 خامات بدون سعر بعد الاستيراد: ' + cmp.missingPrices.length + '</div>' : ''}
        <div style="font-size:11.5px;color:var(--text-3);margin-top:8px;">قبل الاستبدال بيتم حفظ الجرد الحالي تلقائيًا وتقدر ترجعه من زر «استرجاع قبل الاستيراد».</div>
      </div>`;
    if (st) st.textContent = '⏳ راجع المعاينة ثم أكّد الاستيراد...';
    openModal('📥 معاينة استيراد المخزون من Excel', body, async () => {
      await applyInventoryImport(parsed.materials, parsed.snapshotDate, file.name);
      if (st) st.textContent = '✅ تم استيراد ' + parsed.materials.length + ' خامة بتاريخ ' + parsed.snapshotDate;
      toast('📥 تم استيراد المخزون: ' + parsed.materials.length + ' خامة', 'success');
    });
  } catch (err) {
    if (st) st.textContent = '❌ ' + err.message;
    toast('خطأ في الاستيراد: ' + err.message, 'danger');
  }
}
$('#invExcelBtn')?.addEventListener('click', () => $('#invExcelFile')?.click());
$('#invExcelFile')?.addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if (f) importInventoryFromExcel(f); e.target.value = ''; });
$('#invExcelTplBtn')?.addEventListener('click', async () => {
  try {
    const cur = ((STATE.inventory && STATE.inventory.materials) || []).slice(0, 8).map(m => [m.name, Number(m.initial) || 0, m.unit || 'كجم', Number(m.price) || 0, m.note || '']);
    const headers = ['الخامة', 'الكمية في المخزن', 'الوحدة', 'سعر الوحدة', 'ملاحظة'];
    const rows = [['رز', 100, 'كجم', 35, 'امسح المثال وحط خاماتك'], ['كاكاو اسباني', 50, 'كجم', 180, ''], ...cur];
    const wb = new ExcelJS.Workbook();
    decSheet(wb, 'الجرد', { headers, rows, widths:[30,18,10,13,32] });
    if (await decDownloadWorkbook(wb, 'قالب_جرد_المخزون.xlsx')) toast('⬇️ تم تنزيل قالب الجرد', 'success');
  } catch (err) { toast('خطأ: ' + err.message, 'danger'); }
});
$('#invStatusFlt')?.addEventListener('change', (e) => { STATE.invStatusFlt = e.target.value; renderInventory(); });
$('#invRefreshBtn')?.addEventListener('click', () => { renderInventory(); toast('تم تحديث الحساب', 'success'); });
$('#invEditSnapshotBtn')?.addEventListener('click', () => openInventoryEditor());
// Logbooks tab
$('#logbooksReloadBtn')?.addEventListener('click', () => {
  const iframe = $('#logbooksFrame');
  if (iframe) iframe.src = iframe.src;
  toast('تم تحديث الكشاكيل', 'success');
});
$('#logbooksOpenWindowBtn')?.addEventListener('click', () => {
  window.open('كشكول_الإنتاج_والمخازن.html', '_blank', 'width=1400,height=900');
});

// Checklists tab
$('#checklistsReloadBtn')?.addEventListener('click', () => {
  const iframe = $('#checklistsFrame');
  if (iframe) iframe.src = iframe.src;
  toast('تم تحديث الشيك ليستات', 'success');
});
$('#checklistsOpenWindowBtn')?.addEventListener('click', () => {
  window.open('شيك_ليستات_المصنع.html', '_blank', 'width=1400,height=900');
});

// Payroll tab
$('#payrollReloadBtn')?.addEventListener('click', () => {
  const iframe = $('#payrollFrame');
  if (iframe) iframe.src = iframe.src; // reload
  toast('تم تحديث نظام المرتبات', 'success');
});
$('#payrollOpenWindowBtn')?.addEventListener('click', () => {
  window.open('GanachtiPlus.html?v=' + Date.now(), 'GanachtiPlus', 'width=1400,height=900');
});

// ============== HEADER ACTIONS ==============
$('#btnPayroll').addEventListener('click', () => {
  // افتح نظام الحضور والمرتبات في نافذة منفصلة (app-like)
  const url = 'GanachtiPlus.html?v=' + Date.now();
  const w = window.open(url, 'GanachtiPlus', 'width=1400,height=900,menubar=no,toolbar=no,location=no,status=no');
  if (!w) {
    toast('المتصفح منع النافذة الجديدة - افتح GanachtiPlus.html يدوياً', 'warning');
  } else {
    toast('تم فتح نظام الحضور والمرتبات', 'success');
  }
});
$('#btnRecords')?.addEventListener('click', () => {
  const w = window.open('سجلات_المصنع.html?v=' + Date.now(), 'FactoryRecords', 'width=1400,height=900');
  if (!w) toast('المتصفح منع النافذة - افتح سجلات_المصنع.html يدوياً', 'warning');
  else toast('تم فتح سجلات المصنع', 'success');
});
$('#btnBackup').addEventListener('click', createBackup);
$('#btnReload').addEventListener('click', async () => {
  if (STATE.dirHandle) {
    await loadAll();
    toast('تم تحديث البيانات', 'success');
  }
});
$('#btnExport').addEventListener('click', () => { downloadBackupJSON(); });


// ============== مرونة الخامات v6 — الواجهة ==============
// قائمة اختيارات عامة لأسماء الخامات (تظهر في أي خانة اسم مكوّن)
function ensureMaterialsDatalist() {
  let dl = document.getElementById('matList');
  if (!dl) { dl = document.createElement('datalist'); dl.id = 'matList'; document.body.appendChild(dl); }
  const names = new Set();
  inventoryMaterialNames().forEach(n => names.add(recipeNameForMaterial(n)));
  getFamilies().forEach(f => (f.members || []).forEach(n => names.add(recipeNameForMaterial(n))));
  ['PGPR', 'ليثيسين صويا', 'ليثيسين دوار الشمس', 'هيمونة', 'رابط الزيت (Oil Binder)'].forEach(n => names.add(n));
  dl.innerHTML = [...names].sort().map(n => `<option value="${esc(n)}"></option>`).join('');
}

// ---------- صندوق الخامات والبدائل داخل أمر الإنتاج ----------
window.__orderDraftId = null;
function subsBoxHTML(r, qty, subs, orderId) {
  if (!r) return '';
  subs = subs || {};
  const st = computeInventoryStatus(orderId);
  const avail = {}; st.materials.forEach(m => avail[m.name] = m.remaining);
  const used = {};   // الكمية اللي اتحجزت من كل خامة في الصفوف اللي قبل كده (لو خامة اتكررت)
  const rows = applySubs(r, {}).ingredients.map((ing, idx) => {
    const orig = ing.name || ing.n;
    const pct = Number(ing.percentage ?? ing.pct) || 0;
    const kg = pct / 100 * qty;
    const isBase = STATE.recipes.recipes.some(x => x.id !== r.id && (x.name === orig || x.code === orig));
    if (isBase) {
      return `<tr><td>${idx + 1}</td><td>${esc(orig)} <span style="font-size:10px;color:#1E40AF;">(أساس — بيتفكك لخاماته)</span></td><td>${fmt(kg, 3)}</td><td colspan="2" style="color:var(--text-3);font-size:11px;">بيتحسب من خامات الأساس</td></tr>`;
    }
    const baseMat = ingredientMaterial(r, { name: orig });
    const fam = familyOfMaterial(baseMat);
    const chosen = subs[orig] || baseMat;
    const need = kg;
    const a = avail[chosen] === undefined ? undefined : avail[chosen] - (used[chosen] || 0);
    if (chosen) used[chosen] = (used[chosen] || 0) + need;
    let status;
    if (!chosen) status = '<span style="color:#7C3AED;font-weight:700;">❓ مش متسجلة في الجرد</span>';
    else if (a === undefined) status = '<span style="color:var(--danger);font-weight:700;">🚫 مش في الجرد</span>';
    else if (a < need) status = `<span style="color:var(--danger);font-weight:800;">🚫 ناقص ${fmt(need - Math.max(a, 0), 3)} (المتاح ${fmt(a, 3)})</span>`;
    else status = `<span style="color:var(--success);font-weight:700;">✅ متاح ${fmt(a, 3)}</span>`;
    let sel = '—';
    if (fam) {
      const opts = [...new Set([baseMat, ...fam.members])].map(m => {
        const av = avail[m];
        const lbl = (m === baseMat ? '★ ' : '') + m + (av === undefined ? ' — مش في الجرد' : ` — متاح ${fmt(av, 2)}`) + (av !== undefined && av < need ? ' ⚠️' : '');
        return `<option value="${esc(m)}" ${m === chosen ? 'selected' : ''}>${esc(lbl)}</option>`;
      }).join('');
      sel = `<select class="sub-sel" data-ing="${esc(orig)}" data-base="${esc(baseMat)}" style="width:100%;padding:4px;">${opts}</select>`;
    }
    const rowBg = (chosen && a !== undefined && a >= need) ? '' : 'background:var(--danger-soft);';
    return `<tr style="${rowBg}"><td>${idx + 1}</td><td><b>${esc(orig)}</b><div style="font-size:10px;color:var(--text-3);">${pct}%${fam ? ' • مجموعة ' + esc(fam.name) : ''}</div></td><td>${fmt(need, 3)}</td><td>${sel}</td><td>${status}</td></tr>`;
  }).join('');
  // ملحقات بتتخصم
  const addCons = additivesConsumption(r, qty);
  const addRows = Object.keys(addCons).map(m => {
    const a = avail[m] === undefined ? undefined : avail[m] - (used[m] || 0);
    const ok = a !== undefined && a >= addCons[m];
    return `<tr style="${ok ? '' : 'background:var(--danger-soft);'}"><td>+</td><td>${esc(m)} <span style="font-size:10px;color:var(--warning);">(ملحق)</span></td><td>${fmt(addCons[m], 3)}</td><td>—</td><td>${ok ? `<span style="color:var(--success);font-weight:700;">✅ متاح ${fmt(a, 3)}</span>` : `<span style="color:var(--danger);font-weight:800;">🚫 ناقص (المتاح ${fmt(a || 0, 3)})</span>`}</td></tr>`;
  }).join('');
  return `
    <div style="font-weight:700;color:var(--primary);margin-bottom:6px;font-size:13px;">🧪 الخامات والبدائل — مقارنة بالمخزون</div>
    <div style="font-size:11px;color:var(--text-3);margin-bottom:6px;">لو خامة ناقصة اختار بديل من نفس المجموعة (★ = الخامة الأصلية). التبديل ده للأمر ده بس — التركيبة الأصلية مبتتغيرش.</div>
    <div style="overflow:auto;max-height:320px;">
    <table style="width:100%;border-collapse:collapse;font-size:12px;">
      <thead><tr style="background:var(--bg-2);"><th>#</th><th style="text-align:right;">المكوّن</th><th>المطلوب (كجم)</th><th style="min-width:180px;">الخامة المستخدمة</th><th>الحالة</th></tr></thead>
      <tbody>${rows}${addRows}</tbody>
    </table></div>`;
}
function readSubsFromForm() {
  const subs = {};
  document.querySelectorAll('#fSubsBox .sub-sel').forEach(s => {
    if (s.value && s.value !== s.dataset.base) subs[s.dataset.ing] = s.value;
  });
  return subs;
}
function renderSubsBox(subs) {
  const box = document.getElementById('fSubsBox');
  if (!box) return;
  const r = STATE.recipes.recipes.find(x => x.id === (document.getElementById('fRecipe') || {}).value);
  const qty = Number((document.getElementById('fQty') || {}).value) || 0;
  box.innerHTML = subsBoxHTML(r, qty, subs === undefined ? readSubsFromForm() : subs, window.__orderDraftId);
}
function initSubsBox(o) {
  window.__orderDraftId = o ? o.id : null;
  window.__orderDraftRecipe = o ? o.recipe_id : null;
  renderSubsBox(o ? (o.subs || {}) : {});
}
document.addEventListener('change', (e) => {
  if (!e.target) return;
  if (e.target.id === 'fRecipe') renderSubsBox({});
  else if (e.target.classList && e.target.classList.contains('sub-sel')) renderSubsBox();
});
document.addEventListener('input', (e) => {
  if (e.target && e.target.id === 'fQty') renderSubsBox();
});
// تأكيد قبل حفظ أمر فيه نقص
function confirmOrderStock(draft) {
  const res = orderShortages(draft);
  if (!res.short.length && !res.unknown.length) return true;
  let msg = '';
  if (res.short.length) {
    msg += '⚠️ في خامات ناقصة في المخزون:\n' + res.short.map(s => `• ${s.name}: مطلوب ${fmt(s.need, 3)} — المتاح ${fmt(Math.max(s.avail, 0), 3)} كجم`).join('\n') + '\n\n';
    msg += 'تقدر تبدّلها من جدول «الخامات والبدائل» في نفس الشاشة.\n\n';
  }
  if (res.unknown.length) {
    msg += '❓ خامات مش متسجلة في الجرد (مش هتتخصم):\n' + res.unknown.map(s => `• ${s.name}: ${fmt(s.need, 3)} كجم`).join('\n') + '\n\n';
  }
  if (!res.short.length) { toast('❓ في خامات مش متسجلة في الجرد: ' + res.unknown.map(s => s.name).join('، '), 'warning'); return true; }
  return confirm(msg + 'تحفظ الأمر برضه؟');
}

// ---------- تنبيه الخامات اللي نفذت ----------
function renderStockAlerts(showToast) {
  let bar = document.getElementById('stockAlertBar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'stockAlertBar';
    bar.style.cssText = 'display:none;';
    bar.title = 'اضغط لفتح المخزون';
    bar.addEventListener('click', (e) => {
      if (e.target.classList && e.target.classList.contains('sab-x')) { STATE._alertHiddenKey = bar.dataset.key || ''; bar.style.display = 'none'; return; }
      const t = document.querySelector('.tab[data-tab="inventory"]'); if (t) t.click();
    });
    const mainEl = document.querySelector('.main');
    if (mainEl) mainEl.insertBefore(bar, mainEl.firstChild);
  }
  if (!STATE.inventory) { bar.style.display = 'none'; return; }
  const st = computeInventoryStatus();
  const out = st.materials.filter(m => !m.isUnmapped && m.remaining <= 0 && m.consumed > 0);
  const used = st.materials.filter(m => !m.isUnmapped && m.consumed > 0 && m.remaining > 0 && m.remaining < 5);
  let expLots = [];
  try { if (typeof isLotExpired === 'function' && STATE.proDb) expLots = (STATE.proDb.lots || []).filter(l => isLotExpired(l) && (Number(l.qtyRemaining) || 0) > 0); } catch (e) {}
  STATE._expLots = expLots;
  try { STATE._qcCrit = executedBatches('').filter(b => { const q = batchQc(b); return q && q.status === 'critical'; }).slice(-5).reverse(); } catch (e) { STATE._qcCrit = []; }
  if (typeof updateBellBadges === 'function') updateBellBadges(out.length + used.length + expLots.length + (STATE._qcCrit || []).length);
  if (!out.length && !used.length) { bar.style.display = 'none'; return; }
  const key = out.map(m => m.name).join('|') + '#' + used.map(m => m.name).join('|');
  bar.dataset.key = key;
  if (STATE._alertHiddenKey === key) { bar.style.display = 'none'; return; }
  const shortList = arr => arr.slice(0, 3).map(m => `${esc(m.name)} (${fmt(m.remaining, 1)})`).join(' • ') + (arr.length > 3 ? ' • +' + (arr.length - 3) + ' أخرى' : '');
  let html = '<span class="sab-txt">';
  if (out.length) html += '🚫 خامات نفذت: ' + shortList(out);
  if (used.length) html += (out.length ? ' &nbsp;|&nbsp; ' : '') + '🔴 قربت تخلص: ' + shortList(used);
  html += '</span><button type="button" class="sab-x" title="إخفاء">✕</button>';
  bar.innerHTML = html;
  bar.style.display = 'flex';
  if (showToast && out.length) toast('🚫 نفذ من المخزون: ' + out.map(m => m.name).join('، '), 'danger');
}
function updateBellBadges(n) {
  ['bellBadge', 'dashBellBadge'].forEach(id => { const b = document.getElementById(id); if (b) { b.textContent = n; b.style.display = n > 0 ? '' : 'none'; } });
}
function toggleNotifPanel(force) {
  const p = document.getElementById('notifPanel');
  if (!p) return;
  const show = force !== undefined ? force : p.style.display === 'none';
  if (!show) { p.style.display = 'none'; return; }
  const body = document.getElementById('notifBody');
  renderStockAlerts(false);
  let rows = '';
  try {
    const st = computeInventoryStatus();
    const out = st.materials.filter(m => !m.isUnmapped && m.remaining <= 0 && m.consumed > 0);
    const used = st.materials.filter(m => !m.isUnmapped && m.consumed > 0 && m.remaining > 0 && m.remaining < 5);
    out.forEach(m => { rows += `<div class="notif-row" onclick="toggleNotifPanel(false);document.querySelector('[data-tab=inventory]')?.click()"><span>🚫 <b>${esc(m.name)}</b> نفذت</span><span class="notif-badge stop">المتبقي ${fmt(m.remaining, 1)}</span></div>`; });
    used.forEach(m => { rows += `<div class="notif-row" onclick="toggleNotifPanel(false);document.querySelector('[data-tab=inventory]')?.click()"><span>🔴 <b>${esc(m.name)}</b> قربت تخلص</span><span class="notif-badge warn">المتبقي ${fmt(m.remaining, 1)}</span></div>`; });
    (STATE._expLots || []).slice(0, 8).forEach(l => { rows += `<div class="notif-row" onclick="toggleNotifPanel(false);document.querySelector('[data-tab=inventory]')?.click()"><span>⌛ لوت <b>${esc(l.code || '')}</b> — ${esc(l.material)}</span><span class="notif-badge">منتهي ${esc(l.expiryDate || '')}</span></div>`; });
    (STATE._qcCrit || []).forEach(b => { const q = batchQc(b); if (q && q.worst) rows += `<div class="notif-row" onclick="toggleNotifPanel(false);document.querySelector('[data-tab=quality]')?.click()"><span>🚨 ضبط جودة حرج: أمر <b>#${esc(b.orderNumber != null ? b.orderNumber : '')}</b> — ${esc(q.worst.material)}</span><span class="notif-badge stop">انحراف ${esc(q.worst.pct)}%</span></div>`; });
  } catch (e) {}
  body.innerHTML = rows || '<div style="padding:14px;color:var(--text-3);text-align:center;">✅ مفيش تنبيهات دلوقتي — المخزون تمام</div>';
  p.style.display = 'flex';
}
function orderShortBadge(o) {
  if (!o || o.status === 'منجز' || o.status === 'ملغي') return '';
  if (!STATE.inventory || (o.date || '') < (STATE.inventory.snapshot_date || '')) return '';
  try {
    const st = computeInventoryStatus();
    const map = {}; st.materials.forEach(m => map[m.name] = m);
    const cons = calcOrderConsumption(o);
    const bad = Object.keys(cons).filter(k => !k.startsWith('❓') && map[k] && map[k].remaining < 0);
    if (!bad.length) return '';
    const pills = bad.map(k => `<span class="short-pill">${esc(k)} (${fmt(map[k].remaining, 2)})</span>`).join('');
    return `<div class="order-shortage" title="${esc(bad.join('، '))}">🚫 نقص مخزون: ${pills}</div>`;
  } catch (_) { return ''; }
}

// ---------- محرر مجموعات البدائل ----------
function openFamiliesEditor() {
  const fams = getFamilies();
  const names = inventoryMaterialNames();
  const html = `
    <div style="font-size:12px;color:var(--text-3);margin-bottom:8px;">كل مجموعة = خامات تقدر تعوّض بعض. اكتب أسماء الخامات زي ما هي في الجرد، وافصل بينها بفاصلة ( ، أو , ).</div>
    <div id="famRows">
      ${fams.map((f, i) => `
        <div class="fam-row" style="display:grid;grid-template-columns:160px 1fr 36px;gap:6px;margin-bottom:6px;">
          <input class="fam-name" value="${esc(f.name)}" placeholder="اسم المجموعة">
          <input class="fam-members" value="${esc((f.members || []).join('، '))}" placeholder="خامة، خامة، ...">
          <button type="button" class="btn danger sm" onclick="this.parentElement.remove()">✕</button>
        </div>`).join('')}
    </div>
    <button type="button" class="btn ghost sm" id="famAdd">+ مجموعة جديدة</button>
    <details style="margin-top:10px;"><summary style="cursor:pointer;font-size:12px;">📦 أسماء الخامات في الجرد (${names.length})</summary>
      <div style="font-size:11px;line-height:1.9;color:var(--text-2);">${names.map(esc).join(' • ')}</div></details>`;
  openModal('🔁 مجموعات البدائل', html, async () => {
    const out = [];
    document.querySelectorAll('#famRows .fam-row').forEach(row => {
      const name = row.querySelector('.fam-name').value.trim();
      const members = row.querySelector('.fam-members').value.split(/[،,]/).map(s => s.trim()).filter(Boolean);
      if (name && members.length > 1) out.push({ name, members });
    });
    STATE.inventory.families = out;
    await saveInventory();
    renderAll();
    toast('تم حفظ مجموعات البدائل', 'success');
  });
  document.getElementById('famAdd')?.addEventListener('click', () => {
    document.getElementById('famRows').insertAdjacentHTML('beforeend', `
      <div class="fam-row" style="display:grid;grid-template-columns:160px 1fr 36px;gap:6px;margin-bottom:6px;">
        <input class="fam-name" placeholder="اسم المجموعة"><input class="fam-members" placeholder="خامة، خامة، ...">
        <button type="button" class="btn danger sm" onclick="this.parentElement.remove()">✕</button></div>`);
  });
}

// ---------- تبديل دائم لخامة داخل التركيبة ----------
window.openRecipeSwap = (rid) => {
  const r = STATE.recipes.recipes.find(x => x.id === rid);
  if (!r) return;
  const st = computeInventoryStatus();
  const avail = {}; st.materials.forEach(m => avail[m.name] = m.remaining);
  const ings = r.ingredients || r.ings || [];
  const rows = ings.map((ing, i) => {
    const nm = ing.name || ing.n;
    const mat = normalizeMaterialName(nm);
    const fam = familyOfMaterial(mat);
    if (!fam) return '';
    const opts = [...new Set([mat, ...fam.members])].map(m =>
      `<option value="${esc(m)}" ${m === mat ? 'selected' : ''}>${m === mat ? '★ ' : ''}${esc(m)}${avail[m] === undefined ? ' — مش في الجرد' : ' — متاح ' + fmt(avail[m], 2)}</option>`).join('');
    return `<tr><td><b>${esc(nm)}</b> <span style="font-size:10px;color:var(--text-3);">${Number(ing.percentage ?? ing.pct) || 0}%</span></td>
      <td><select class="rswap" data-i="${i}" data-base="${esc(mat)}" style="width:100%;">${opts}</select></td></tr>`;
  }).join('');
  const html = rows ? `
    <div class="rule-box" style="background:var(--warning-soft);border:1px dashed var(--warning);color:var(--text);font-size:12px;margin-bottom:8px;">
      ⚠️ ده تبديل <b>دائم</b> في التركيبة — هيسري على كل الأوامر الجاية. لو عايز تبدّل لباتش واحد بس، بدّل من شاشة أمر الإنتاج. هيتعمل نسخة احتياطية قبل الحفظ.</div>
    <table style="width:100%;font-size:13px;"><thead><tr><th style="text-align:right;">المكوّن الحالي</th><th>بدّله بـ</th></tr></thead><tbody>${rows}</tbody></table>`
    : '<div class="empty"><p>مفيش مكونات في التركيبة دي ليها مجموعة بدائل.</p></div>';
  openModal(`🔁 تبديل خامات — ${r.code} ${r.name}`, html, async () => {
    const changes = [];
    document.querySelectorAll('.rswap').forEach(s => {
      if (s.value === s.dataset.base) return;
      const ing = ings[Number(s.dataset.i)];
      const oldName = ing.name || ing.n;
      const newName = recipeNameForMaterial(s.value);
      if ('name' in ing) ing.name = newName; else ing.n = newName;
      changes.push(`${oldName} ← ${newName}`);
    });
    if (!changes.length) return;
    await createBackup();
    r.notes = ((r.notes || '') + `\n🔁 تبديل ${new Date().toISOString().slice(0, 10)}: ` + changes.join(' • ')).trim();
    r.updated_at = nowISO();
    await saveRecipes();
    renderAll();
    showRecipe(r);
    toast('تم التبديل: ' + changes.join(' • '), 'success');
  });
};

document.getElementById('invFamiliesBtn')?.addEventListener('click', () => openFamiliesEditor());


// ============== v7: الملحقات جوه جدول المكونات + إذن صرف الخامات التلقائي ==============
// الملحقات كصفوف في جدول المكونات (نسبة مكافئة: جرام/كجم ÷ 10 = %)
function additivesAsIngredients(adds) {
  return (adds || []).map(a => ({
    name: a.name,
    percentage: a.unit === '%' ? Number(a.value) || 0 : a.unit === 'جرام/كجم' ? (Number(a.value) || 0) / 10 : 0,
    cat: 'ملحق', _add: true, _addRef: `${a.value} ${a.unit}`,
  }));
}
// الصفوف المرتبة (مكونات + ملحقات) لأي تركيبة
function orderedIngredientsWithAdds(r) {
  const adds = (STATE.recipes.additives || []).filter(a => additiveApplies(a, r));
  return sortIngredientsForProduction([...collectAllIngredients(r), ...additivesAsIngredients(adds)]);
}

// إذن صرف مخزن الخامات لأمر إنتاج — نفس شكل الإذن الورقي (كل الأصناف) والكميات بتتعبّى تلقائي
const VOUCHER_GROUPS = [
  ['كاكاو ومشتقاته', [['كاكاو اسباني', 'كاكاو اسباني'], ['كاكاو هولندي', 'كاكاو هولندي'], ['كاكاو هولندي فاتح', 'كاكاو فاتح هولندي'], ['كوكو ماس (عجينة)', 'كوكو ماس']]],
  ['زيوت ودهون', [['زيت جوز هند', 'جوز هند'], ['زيت اسبريد', 'زيت اسبريد'], ['زيت اولين', 'زيت اولين'], ['زيت بارافين', 'زيت بارافين'], ['زبدة شورتنج', 'شورتنج'], ['زبدة كاكاو بديل', 'بديل (بديل زبدة كاكاو)'], ['زبدة كاكاو مكافئ', 'زبده كاكاو مكافى']]],
  ['محليات وسكريات', [['سكر اريثريتول', 'ايرثيرتول'], ['سكر ستيفيا بليند', 'سكر ستيفيا'], ['سكر ايزومالت', 'ايزومالت'], ['سكر بولي ديكستروز', 'بولي (بولي ديكستروز)'], ['سكر عادي', 'سكر ابيض'], ['سكر تمر', 'سكر تمر'], ['سكر سربيتول', 'سربيتول'], ['دبس تمر', 'دبس تمر'], ['عسل أبيض', 'عسل ابيض']]],
  ['مكسرات وبذور وحبوب', [['بندق', 'بندق'], ['لوز', 'لوز'], ['فول سوداني', 'فول سوداني'], ['سمسم غامق', 'سمسم غامق'], ['سمسم فاتح', 'سمسم فاتح'], ['لب عباد', 'لب عباد'], ['لب قرع', 'لب قرع'], ['أرز', 'رز'], ['أرز كرسبي', 'ارز كرسبى'], ['نوى بلح', 'نوا بلح']]],
  ['ألبان وبروتين', [['لبن', 'لبن'], ['لبن فونتيرا', 'لبن فونترا'], ['شرش', 'شرش'], ['كريم شانتيه', 'كريم شانتيه'], ['بروتين ايزو', 'بروتين ايزو'], ['بروتين كونس', 'بروتين كونس']]],
  ['قهوة وتوابل', [['قهوة تركي', 'قهوه تركي'], ['قهوة عربي', 'قهوه عربي'], ['نسكافيه', 'نسكافيه'], ['قرفة', 'قرفه'], ['زنجبيل', 'جنزبيل']]],
  ['أعشاب', [['بذور شيا', 'بذور شيا'], ['بذور كتان', 'بذور كتان'], ['حب رشاد', 'حب رشاد'], ['خروب', 'خروب'], ['دوم', 'دوم'], ['روز ماري', 'روز ماري'], ['كركديه', 'كركاديه']]],
  ['مستحلبات ومساعدات تصنيع', [['ليثيسين صويا', 'ليثيسين صويا'], ['ليثيسين دوار الشمس', 'ليثيسين دوار الشمس'], ['PGPR', 'PGPR'], ['هيمونة', 'هيمونه'], ['سيليكا', 'سيليكه'], ['ملح', 'ملح'], ['سكرالوز', 'سكرالوز']]],
];
function buildIssueVoucherHTML(o, r, logoHTML) {
  const qty = Number(o.quantity) || 0;
  const cons = calcOrderConsumption(o);
  // الملحقات اللي مالهاش رصيد في الجرد بتتكتب في الإذن برضه (من غير خصم)
  if (!recipeHasBase(r)) {
    const invN = new Set(inventoryMaterialNames());
    (STATE.recipes.additives || []).filter(a => additiveApplies(a, r)).forEach(a => {
      const m = normalizeMaterialName(a.name);
      if (m && invN.has(m)) return;
      const amt = a.unit === '%' ? (Number(a.value) / 100) * qty : a.unit === 'جرام/كجم' ? (Number(a.value) * qty) / 1000 : 0;
      const key = '❓ ' + (m || a.name);
      if (amt > 0) cons[key] = (cons[key] || 0) + amt;
    });
  }
  // تجميع الاستهلاك باسم الخامة
  const need = {}, unknown = {};
  Object.keys(cons).forEach(k => {
    if (k.startsWith('❓')) { const n = k.slice(2); need[n] = (need[n] || 0) + cons[k]; unknown[n] = true; }
    else need[k] = (need[k] || 0) + cons[k];
  });
  const before = {};
  computeInventoryStatus(o.id).materials.forEach(m => before[m.name] = m.remaining);
  const subsTo = new Set(Object.values(o.subs || {}));
  const inTracking = STATE.inventory && (o.date || '') >= (STATE.inventory.snapshot_date || '') && o.status !== 'ملغي';
  const used = new Set();
  // خامات محسوبة مش في قايمة الإذن → تتضاف في آخر مجموعة «أصناف أخرى»
  const listed = new Set();
  VOUCHER_GROUPS.forEach(g => g[1].forEach(([, m]) => listed.add(m)));
  const extras = Object.keys(need).filter(n => !listed.has(n)).map(n => [n, n]);
  const groups = extras.length ? [...VOUCHER_GROUPS, ['أصناف أخرى', extras]] : VOUCHER_GROUPS;

  let n = 0, filled = 0, total = 0;
  const td = (v, st) => `<td style="${st || ''}">${v}</td>`;
  const rowsHTML = groups.map(([g, items]) => {
    const head = `<tr class="vg"><td colspan="7">${esc(g)}   —   ${items.length} ${items.length > 2 && items.length < 11 ? 'أصناف' : 'صنف'}</td></tr>`;
    return head + items.map(([label, mat]) => {
      n++;
      const q = need[mat];
      const has = q !== undefined && q > 0;
      let note = '';
      if (has) {
        filled++; total += q;
        if (unknown[mat]) note = 'غير مسجلة في الجرد — لا تُخصم';
        else {
          const b = before[mat] === undefined ? 0 : before[mat];
          note = `الرصيد: ${fmt(b, 2)} ← ${fmt(b - q, 2)}`;
          if (b - q < 0) note += ' 🚫 لا يكفي';
        }
        if (subsTo.has(mat)) note += ' • 🔁 بديل';
      }
      const bad = has && !unknown[mat] && ((before[mat] || 0) - q < 0);
      const st = has ? (bad ? 'background:#FEE2E2;' : 'background:#FFF7E0;') : '';
      return `<tr style="${st}">${td(n)}${td(esc(label), 'text-align:right;font-weight:700;')}${td('كجم', 'color:#555;font-size:9px;')}${td('')}${td(has ? '<b>' + fmt(q, 3) + '</b>' : '', 'font-size:11px;')}${td(has ? esc(o.lot || '') : '', 'font-size:9px;')}${td(note, 'font-size:9px;text-align:right;')}</tr>`;
    }).join('');
  }).join('');

  const d = o.date ? new Date(o.date + 'T00:00:00') : null;
  const day = d ? d.toLocaleDateString('ar-EG', { weekday: 'long' }) : '';
  const [yy, mm, dd] = (o.date || '').split('-');
  const info = (l, v) => `<td class="vl">${l}</td><td class="vv" dir="auto">${v}</td>`;
  return `
    <div class="sheet voucher-sheet">
      <style>
        #printOverlay .voucher-sheet .vhead { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:8px; }
        #printOverlay .voucher-sheet .vhead .vlogo { width:80px; height:80px; }
        #printOverlay .voucher-sheet .vco { text-align:center; flex:1; }
        #printOverlay .voucher-sheet .vco .n { font-size:22px; font-weight:900; color:#5B3A29; }
        #printOverlay .voucher-sheet .vco .a { font-size:10px; color:#444; }
        #printOverlay .voucher-sheet .vbar { background:#5B3A29 !important; color:#fff !important; text-align:center; font-size:17px; font-weight:800; padding:6px; margin:6px 0 8px; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
        #printOverlay .voucher-sheet table.vt { width:100%; border-collapse:collapse; font-size:10px; }
        #printOverlay .voucher-sheet table.vt td, #printOverlay .voucher-sheet table.vt th { border:1px solid #9A8B80; padding:2px 4px; text-align:center; color:#000 !important; }
        #printOverlay .voucher-sheet table.vt th { background:#F3E3C6 !important; font-weight:800; }
        #printOverlay .voucher-sheet td.vl { background:#F3E3C6 !important; font-weight:800; width:14%; text-align:right; }
        #printOverlay .voucher-sheet td.vv { width:19%; font-weight:700; }
        #printOverlay .voucher-sheet tr.vg td { background:#EFE6D8 !important; font-weight:800; color:#5B3A29 !important; }
        #printOverlay .voucher-sheet tr.vtot td { background:#F3E3C6 !important; font-weight:900; font-size:11px; }
      </style>
      <div class="vhead">
        <div class="vlogo logo-box">${logoHTML}</div>
        <div class="vco">
          <div class="n">شركة جاناشتي بلس للشوكولاته</div>
          <div class="a">قطعة 244 المنطقة الصناعية — التجمّع الثالث — القاهرة الجديدة</div>
          <div class="a" style="font-weight:700;">الإدارة المالية</div>
        </div>
        <div style="width:80px;"></div>
      </div>
      <div class="vbar">إذن صرف مخزن الخامات — أمر #${o.number} (${esc(r.name)} · ${esc(r.code)})</div>
      <table class="vt" style="margin-bottom:8px;">
        <tr>${info('رقم إذن الصرف', 'SR-' + o.number)}${info('التاريخ', dd ? `${dd} / ${mm} / ${yy}` : '&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;/')}${info('اليوم', esc(day))}</tr>
        <tr>${info('القسم', 'الإنتاج')}${info('المخزن', 'مخزن الخامات')}${info('أمر الإنتاج / الطلبية', '#' + o.number + ' — ' + esc(r.code))}</tr>
        <tr>${info('المنتج', esc(r.name))}${info('LOT / BATCH', esc(o.lot || '—') + ' / ' + esc(o.batch || '—'))}${info('كمية الإنتاج', fmt(qty, 2) + ' ' + esc(o.unit || 'كجم'))}</tr>
      </table>
      <table class="vt">
        <thead>
          <tr><th rowspan="2" style="width:4%;">م</th><th rowspan="2" style="width:26%;">الصنف</th><th rowspan="2" style="width:6%;">الوحدة</th><th colspan="2">الكمية المنصرفة</th><th rowspan="2" style="width:15%;">رقم التشغيلة / اللوط</th><th rowspan="2">الملاحظات</th></tr>
          <tr><th style="width:7%;">عدد</th><th style="width:10%;">كجم</th></tr>
        </thead>
        <tbody>
          ${rowsHTML}
          <tr class="vtot"><td colspan="4">الإجمالي — ${n} خامة (المنصرف منها ${filled})</td><td>${fmt(total, 3)}</td><td colspan="2"></td></tr>
        </tbody>
      </table>
      <table class="vt" style="margin-top:10px;">
        <tr><th colspan="3">التوقيعات والاعتمادات</th></tr>
        <tr style="height:30px;"><td style="text-align:right;vertical-align:top;">المستلم ${esc(o.prod_maker || '')}</td><td style="text-align:right;vertical-align:top;">أمين المخزن</td><td style="text-align:right;vertical-align:top;">إدارة الجودة ${esc(o.qa_operator || '')}</td></tr>
        <tr style="height:30px;"><td style="text-align:right;vertical-align:top;">إدارة الإنتاج ${esc(o.operator || '')}</td><td style="text-align:right;vertical-align:top;">إدارة التكاليف</td><td style="text-align:right;vertical-align:top;">مراجعة الرصيد</td></tr>
      </table>
      <div style="font-size:9px;font-style:italic;color:#333;margin-top:4px;">
        الكميات محسوبة تلقائي من تركيبة الأمر + الملحقات${Object.keys(o.subs || {}).length ? ' + البدائل المختارة' : ''}.
        ${inTracking ? 'وبتتخصم من رصيد مخزن الخامات في البرنامج (جرد ' + esc(STATE.inventory.snapshot_date) + ').' : 'الأمر قبل تاريخ آخر جرد أو ملغي — للعرض فقط ومش بتتخصم.'}
        • طُبع في: ${new Date().toLocaleString('en-GB')}
      </div>
    </div>`;
}

// printVoucherOnly موحدة أسفل مع prepareA4Print('voucher')
