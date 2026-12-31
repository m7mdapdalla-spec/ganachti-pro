// ===== MODULE 13_print_official.js — مولّد المستندات الرسمية A4 واحدة وسجل الطباعة والتوقيع الإلكتروني =====
// ===== ورقة A4 كاملة لكل نسخة: العامل / المهندس / إذن الصرف، كل مستند لوحده =====
function applyFitA4(ov, mode, forPdfCanvas) {
  const pagePx = (297 - 12) / 25.4 * 96;
  const allSheets = Array.from(ov.querySelectorAll('.sheet'));
  allSheets.forEach(sh => {
    sh.classList.remove('last-visible-sheet');
    sh.style.zoom = '';
    sh.style.removeProperty('--fit');
    sh.style.width = '198mm';
    sh.style.maxWidth = '198mm';
    sh.style.margin = '0 auto';
  });
  const vis = allSheets.filter(sh => {
    if (mode === 'eng') return sh.classList.contains('eng-sheet');
    if (mode === 'worker') return sh.classList.contains('worker-sheet') || sh.classList.contains('wk');
    if (mode === 'voucher') return sh.classList.contains('voucher-sheet');
    return true;
  });
  if (vis.length) vis[vis.length - 1].classList.add('last-visible-sheet');
  if (forPdfCanvas) return;
  vis.forEach(sh => {
    const h = sh.scrollHeight || 1;
    let z = pagePx / h;
    if (z > 1) z = 1;
    if (z < 0.45) z = 0.45;
    z = Math.floor(z * 985) / 1000;
    sh.style.setProperty('--fit', z);
    sh.style.zoom = z;
  });
}
window.printOrderOnePage = function () { const o = window.__currentPrintOrder; if (o) openOfficialPrint(o.id, ['eng']); else window.print(); };
window.printVoucherOnly = function () { const o = window.__currentPrintOrder; if (o) openOfficialPrint(o.id, ['voucher']); else window.print(); };
window.printWorkerOnly  = function () { const o = window.__currentPrintOrder; if (o) openOfficialPrint(o.id, ['worker']); else window.print(); };
window.printOrderBoth   = function () { const o = window.__currentPrintOrder; if (o) openOfficialPrint(o.id, ['voucher', 'worker', 'eng']); else window.print(); };

window.addEventListener('afterprint', () => {
  const ov = document.getElementById('printOverlay');
  if (!ov) return;
  ov.querySelectorAll('.sheet').forEach(sheet => {
    sheet.style.removeProperty('--fit');
    sheet.style.zoom = '';
    sheet.style.width = '';
    sheet.style.margin = '';
  });
  ov.classList.remove('pfit', 'onepage', 'eng-only', 'voucher-only', 'worker-only');
});

window.addStep = () => {
  const v = document.getElementById('newStepInput').value.trim();
  if (!v) return;
  window.__currentPrintRecipe.productionSteps.push(v);
  document.getElementById('newStepInput').value = '';
  printOrder(window.__currentPrintOrder.id);
};
window.removeStep = (i) => {
  window.__currentPrintRecipe.productionSteps.splice(i, 1);
  printOrder(window.__currentPrintOrder.id);
};
window.addCheck = () => {
  const v = document.getElementById('newCheckInput').value.trim();
  if (!v) return;
  window.__currentPrintRecipe.qualityChecks.push(v);
  document.getElementById('newCheckInput').value = '';
  printOrder(window.__currentPrintOrder.id);
};
window.removeCheck = (i) => {
  window.__currentPrintRecipe.qualityChecks.splice(i, 1);
  printOrder(window.__currentPrintOrder.id);
};

window.addPkg = () => {
  const v = document.getElementById('newPkgInput').value.trim();
  if (!v) return;
  window.__currentPrintRecipe.packagingSteps = window.__currentPrintRecipe.packagingSteps || [];
  window.__currentPrintRecipe.packagingSteps.push(v);
  document.getElementById('newPkgInput').value = '';
  printOrder(window.__currentPrintOrder.id);
};
window.removePkg = (i) => {
  window.__currentPrintRecipe.packagingSteps = window.__currentPrintRecipe.packagingSteps || [];
  window.__currentPrintRecipe.packagingSteps.splice(i, 1);
  printOrder(window.__currentPrintOrder.id);
};

window.savePrintEdits = async (orderId) => {
  // كل التعديلات على productionSteps و qualityChecks تُحفظ في التركيبة
  await saveRecipes();
  toast('تم حفظ التعديلات في التركيبة', 'success');
  renderAll();
};

window.closePrintOverlay = () => {
  const overlay = document.getElementById('printOverlay');
  if (overlay) overlay.style.display = 'none';
  window.__currentPrintRecipe = null;
  window.__currentPrintOrder = null;
};

// ============== ADDITIVES ==============
function additiveFormHTML(a) {
  a = a || { name:'', value:0, unit:'%', category:'الكل', note:'' };
  return `
    <div class="form-grid">
      <div><label>اسم البند</label><input id="aName" value="${esc(a.name)}"></div>
      <div class="row">
        <div><label>القيمة</label><input id="aValue" type="number" step="0.01" value="${a.value}"></div>
        <div><label>الوحدة</label><select id="aUnit">
          <option ${a.unit==='%'?'selected':''}>%</option>
          <option ${a.unit==='جرام/كجم'?'selected':''}>جرام/كجم</option>
        </select></div>
      </div>
      <div><label>الفئة</label><select id="aCat">
        <option ${a.category==='الكل'?'selected':''}>الكل</option>
        <option ${a.category==='عادي'?'selected':''}>عادي</option>
        <option ${a.category==='حساسية'?'selected':''}>حساسية</option>
        <option ${a.category==='مشروبات'?'selected':''}>مشروبات</option>
      </select></div>
      <div><label>ملاحظات</label><input id="aNote" value="${esc(a.note || '')}"></div>
    </div>
  `;
}
$('#newAddBtn').addEventListener('click', () => {
  openModal('إضافة ملحق', additiveFormHTML(), async () => {
    const n = $('#aName').value.trim();
    if (!n) { toast('الاسم مطلوب', 'warning'); return false; }
    STATE.recipes.additives.push({
      name: n,
      value: Number($('#aValue').value) || 0,
      unit: $('#aUnit').value,
      category: $('#aCat').value,
      note: $('#aNote').value.trim(),
    });
    await saveRecipes();
    renderAll();
    toast('تم الإضافة', 'success');
  });
});
window.editAdditive = (i) => {
  const a = STATE.recipes.additives[i];
  if (!a) return;
  openModal('تعديل ملحق', additiveFormHTML(a), async () => {
    a.name = $('#aName').value.trim();
    a.value = Number($('#aValue').value) || 0;
    a.unit = $('#aUnit').value;
    a.category = $('#aCat').value;
    a.note = $('#aNote').value.trim();
    await saveRecipes();
    renderAll();
    toast('تم التعديل', 'success');
  });
};
window.deleteAdditive = async (i) => {
  if (!confirm('تأكيد الحذف؟')) return;
  STATE.recipes.additives.splice(i, 1);
  await saveRecipes();
  renderAll();
  toast('تم الحذف', 'success');
};

// ============== INIT ==============
$('#connectBtn').addEventListener('click', async () => {
  const btn = $('#connectBtn');
  if (btn) btn.disabled = true;
  let ok = false;
  try { ok = await resumeFolder(); } catch (e) { ok = false; }
  if (!ok) await pickFolder();
  if (btn) btn.disabled = false;
});
$('#connectChangeBtn')?.addEventListener('click', () => { pickFolder(); });

window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    $('#recSearch').focus();
  }
  if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
});

// ============================================================
// 🚀 UPGRADE PACK v9 — رسوم بيانية + تتبع/استدعاء + جرد فعلي
// ============================================================

/* ---------- 1) رسوم بيانية للوحة القيادة ---------- */
function _cfpLastDays(n) {
  const out = []; const base = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - i);
    const iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    out.push({ iso, short: d.getDate() + '/' + (d.getMonth() + 1) });
  }
  return out;
}
function _cfpDailySeries(n) {
  const days = _cfpLastDays(n);
  const batches = ((STATE.proDb && STATE.proDb.batches) || []).filter(b => b.status !== 'ملغي');
  const orders = ((STATE.orders && STATE.orders.orders) || []).filter(o => o.status !== 'ملغي');
  return days.map(d => {
    const bs = batches.filter(b => String(b.date || b.productionDate || '').slice(0, 10) === d.iso);
    const os = orders.filter(o => String(o.date || '').slice(0, 10) === d.iso);
    let produced = bs.reduce((s, b) => s + (Number(b.producedKg) || 0), 0);
    if (!bs.length) produced = os.reduce((s, o) => s + (Number(o.quantity) || 0), 0);
    const waste = bs.length ? bs.reduce((s, b) => s + (Number((b.totals || {}).wastePct) || 0), 0) / bs.length : null;
    let cost = bs.reduce((s, b) => s + (Number((b.totals || {}).actualCost) || 0), 0);
    if (!bs.length) { try { cost = os.reduce((s, o) => s + (Number(orderCost(o)) || 0), 0); } catch (e) {} }
    return { iso: d.iso, short: d.short, produced, waste, cost, orders: os.length, batches: bs.length };
  });
}
function _cfpSvg(series, opt) {
  opt = opt || {};
  const w = 340, h = opt.height || 112, pl = 8, pr = 8, pt = 12, pb = 20;
  const vals = series.map(p => Number(p.value) || 0);
  const max = Math.max(0.0001, ...vals);
  const bw = (w - pl - pr) / Math.max(1, vals.length);
  let g = '';
  for (let k = 1; k <= 3; k++) { const y = pt + (h - pt - pb) * k / 4; g += `<line x1="${pl}" y1="${y}" x2="${w - pr}" y2="${y}" stroke="var(--border)" stroke-width=".5" opacity=".6"/>`; }
  if (opt.kind === 'line') {
    const X = i => pl + bw * i + bw / 2, Y = v => h - pb - (h - pt - pb) * (v / max);
    const line = vals.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join(' ');
    g += `<path d="${line} L${X(vals.length - 1).toFixed(1)} ${h - pb} L${X(0).toFixed(1)} ${h - pb} Z" fill="${opt.color || 'var(--accent)'}" opacity=".12"/>`;
    g += `<path d="${line}" fill="none" stroke="${opt.color || 'var(--accent)'}" stroke-width="2"/>`;
    vals.forEach((v, i) => { if (i === vals.length - 1) g += `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="3.4" fill="${opt.color || 'var(--accent)'}"><title>${esc(series[i].label)}: ${fmt(v, 2)}${opt.unit ? ' ' + opt.unit : ''}</title></circle>`; });
  } else {
    vals.forEach((v, i) => {
      const bh = (h - pt - pb) * (v / max);
      const x = pl + i * bw + bw * 0.16;
      const y = h - pb - bh;
      g += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw * 0.68).toFixed(1)}" height="${Math.max(1, bh).toFixed(1)}" rx="2.5" fill="${opt.color || 'var(--primary)'}" opacity="${v ? 0.85 : 0.15}"><title>${esc(series[i].label)}: ${fmt(v, 2)}${opt.unit ? ' ' + opt.unit : ''}</title></rect>`;
    });
  }
  g += `<text x="${pl}" y="${h - 5}" font-size="9.5" fill="var(--text-3)">${esc(series[0] ? series[0].short : '')}</text>`;
  g += `<text x="${w - pr}" y="${h - 5}" font-size="9.5" text-anchor="end" fill="var(--text-3)">${esc(series[series.length - 1] ? series[series.length - 1].short : '')}</text>`;
  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;">${g}</svg>`;
}
function dashChartsHTML() {
  try {
    const s = _cfpDailySeries(14);
    const hasBatches = ((STATE.proDb && STATE.proDb.batches) || []).some(b => b.status !== 'ملغي');
    const totalProd = s.reduce((a, b) => a + b.produced, 0);
    const totalCost = s.reduce((a, b) => a + b.cost, 0);
    const totalOrders = s.reduce((a, b) => a + b.orders, 0);
    const wastePts = s.filter(d => d.waste != null);
    const avgWaste = wastePts.length ? wastePts.reduce((a, b) => a + b.waste, 0) / wastePts.length : null;
    const card = (title, big, svg, sub) => `<div style="background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:12px 14px;min-width:0;">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:6px;">
        <div style="font-size:12.5px;font-weight:800;color:var(--text-2);">${title}</div>
        <div style="font-size:15px;font-weight:900;color:var(--primary);white-space:nowrap;">${big}</div>
      </div>
      ${svg}
      <div style="font-size:10.5px;color:var(--text-3);margin-top:4px;">${sub}</div>
    </div>`;
    const prodSeries = s.map(d => ({ value: d.produced, label: d.iso, short: d.short }));
    const costSeries = s.map(d => ({ value: d.cost, label: d.iso, short: d.short }));
    const wasteSeries = s.map(d => ({ value: d.waste == null ? 0 : d.waste, label: d.iso, short: d.short }));
    const ordersSeries = s.map(d => ({ value: d.orders, label: d.iso, short: d.short }));
    const third = hasBatches
      ? card('📉 متوسط الهالك اليومي', (avgWaste == null ? '—' : fmt(avgWaste, 1) + '%'), _cfpSvg(wasteSeries, { kind: 'line', color: 'var(--danger)', unit: '%' }), 'متوسط نسبة الهالك في التشغيلات المنفذة (آخر 14 يوم)')
      : card('🧾 أوامر الإنتاج اليومية', fmt(totalOrders, 0) + ' أمر', _cfpSvg(ordersSeries, { kind: 'bar', color: 'var(--accent)' }), 'عدد الأوامر المسجلة يوميًا (آخر 14 يوم) — نفّذ تشغيلة عشان يظهر الهالك والتكلفة الفعلية');
    const _mNames = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    const _months = [];
    {
      const _nowD = new Date();
      const _allB = ((STATE.proDb && STATE.proDb.batches) || []).filter(b => b.status !== 'ملغي');
      const _allO = ((STATE.orders && STATE.orders.orders) || []).filter(o => o.status !== 'ملغي');
      for (let mi = 5; mi >= 0; mi--) {
        const dd = new Date(_nowD.getFullYear(), _nowD.getMonth() - mi, 1);
        const key = dd.getFullYear() + '-' + String(dd.getMonth() + 1).padStart(2, '0');
        const bv = _allB.filter(b => String(b.productionDate || b.date || '').slice(0, 7) === key);
        let v = bv.reduce((a, b) => a + (Number(b.producedKg) || 0), 0);
        if (!bv.length) v = _allO.filter(o => String(o.date || '').slice(0, 7) === key).reduce((a, o) => a + (Number(o.quantity) || 0), 0);
        _months.push({ value: v, label: _mNames[dd.getMonth()] + ' ' + dd.getFullYear(), short: _mNames[dd.getMonth()] });
      }
    }
    const _monthTotal = _months.reduce((a, m) => a + m.value, 0);
    const _ordAll = ((STATE.orders && STATE.orders.orders) || []).filter(o => o.status !== 'ملغي');
    const _ordCan = ((STATE.orders && STATE.orders.orders) || []).filter(o => o.status === 'ملغي').length;
    const _stG = [
      ['منجز', _ordAll.filter(o => o.status === 'منجز').length, 'var(--success)'],
      ['قيد التنفيذ / نشط', _ordAll.filter(o => o.status !== 'منجز').length, 'var(--primary)'],
      ['ملغي', _ordCan, 'var(--danger)'],
    ];
    const _tot2 = Math.max(1, _stG.reduce((a, x) => a + x[1], 0));
    const _C2 = 2 * Math.PI * 34;
    let _off2 = 0;
    const _donutParts = _stG.map(g => {
      const len = _C2 * g[1] / _tot2;
      const dash = len.toFixed(1) + ' ' + Math.max(0, _C2 - len).toFixed(1);
      const off = _off2; _off2 += len;
      return `<circle r="34" cx="50" cy="50" fill="none" stroke="${g[2]}" stroke-width="13" stroke-dasharray="${dash}" stroke-dashoffset="${(-off).toFixed(1)}" transform="rotate(-90 50 50)"/>`;
    }).join('');
    const _donut = `<svg viewBox="0 0 100 100" style="width:118px;height:118px;display:block;margin:2px auto;">${_donutParts}<text x="50" y="47" text-anchor="middle" font-size="15" font-weight="900" fill="var(--text)">${fmt(_tot2, 0)}</text><text x="50" y="62" text-anchor="middle" font-size="8" fill="var(--text-3)">أمر</text></svg><div style="font-size:11px;line-height:1.8;text-align:center;">${_stG.map(g => `<span style="color:${g[2]};font-weight:800;">●</span> ${esc(g[0])}: ${fmt(g[1], 0)}`).join(' &nbsp; ')}</div>`;
    const _vB = ((STATE.proDb && STATE.proDb.batches) || []).filter(b => b.status !== 'ملغي');
    const _qcC = { pass: 0, warning: 0, critical: 0, legacy: 0 };
    _vB.forEach(b => {
      const q = (typeof batchQc === 'function') ? batchQc(b) : null;
      if (!q) return;
      if (q.measurementStatus === 'legacy') _qcC.legacy++;
      else if (q.status === 'critical') _qcC.critical++;
      else if (q.status === 'warning') _qcC.warning++;
      else _qcC.pass++;
    });
    const _qcMax = Math.max(1, _qcC.pass, _qcC.warning, _qcC.critical, _qcC.legacy);
    const _qcBar = (lbl, n, color) => `<div style="display:flex;align-items:center;gap:8px;font-size:11.5px;margin:4px 0;"><span style="min-width:78px;color:var(--text-2);">${lbl}</span><div style="flex:1;height:9px;background:var(--bg-3);border-radius:99px;overflow:hidden;"><div style="height:100%;width:${Math.round(n / _qcMax * 100)}%;background:${color};border-radius:99px;"></div></div><strong style="min-width:26px;">${fmt(n, 0)}</strong></div>`;
    const _qcHtml = _qcBar('✅ سليم', _qcC.pass, 'var(--success)') + _qcBar('⚠️ تنبيه', _qcC.warning, 'var(--warning)') + _qcBar('🚨 حرج', _qcC.critical, 'var(--danger)') + _qcBar('📜 قديم', _qcC.legacy, 'var(--text-3)');
    return `<div class="dash-chart-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin-bottom:14px;">
      ${card(hasBatches ? '🏭 الإنتاج الفعلي (آخر 14 يوم)' : '📝 كميات الأوامر (آخر 14 يوم)', fmt(totalProd, 0) + ' كجم', _cfpSvg(prodSeries, { kind: 'bar', color: 'var(--primary)', unit: 'كجم' }), hasBatches ? 'إجمالي الإنتاج الفعلي المسجّل من التشغيلات يوميًا' : 'كميات أوامر الإنتاج المسجلة — نفّذ تشغيلة عشان تتحول لإنتاج فعلي')}
      ${card(hasBatches ? '💰 التكلفة الفعلية (آخر 14 يوم)' : '💰 التكلفة التقديرية (آخر 14 يوم)', formatMoney(totalCost), _cfpSvg(costSeries, { kind: 'line', color: 'var(--success)' }), hasBatches ? 'التكلفة الفعلية للتشغيلات المنفذة' : 'تكلفة نظرية محسوبة من الريسيبيهات والأسعار')}
      ${third}
    </div>
    <div class="dash-chart-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin-bottom:14px;">
      ${card('🏭 الإنتاج الشهري (آخر 6 شهور)', fmt(_monthTotal, 0) + ' كجم', _cfpSvg(_months, { kind: 'bar', color: 'var(--accent)', unit: 'كجم' }), hasBatches ? 'إجمالي الإنتاج الفعلي الشهري من التشغيلات' : 'كميات الأوامر الشهرية — نفّذ تشغيلات عشان تتحول لإنتاج فعلي')}
      ${card('🍩 حالات الأوامر', fmt(_tot2, 0) + ' أمر', _donut, 'توزيع كل الأوامر حسب الحالة')}
      ${card('🧪 حكم الجودة للتشغيلات', fmt(_vB.length, 0) + ' تشغيلة', _qcHtml, 'الحكم الحالي بيتحسب من القياسات والحدود — بيتحدّث تلقائيًا مع أي تغيير')}
    </div>`;
  } catch (e) { return ''; }
}

/* ---------- 2) تتبع اللوتات والاستدعاء ---------- */
function _trLotLine(l) {
  return `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:6px 9px;background:var(--bg-0);border:1px solid var(--border);border-radius:8px;font-size:12px;margin-bottom:5px;">
    <span style="font-family:'JetBrains Mono',monospace;font-weight:800;" dir="ltr">${esc(l.code)}</span>
    <span style="font-weight:700;">${esc(l.material)}</span>
    <span style="color:var(--text-3);">${esc(l.supplier || 'مورد غير مسجل')}${l.invoiceNo ? ' • فاتورة ' + esc(l.invoiceNo) : ''}</span>
    <span style="margin-inline-start:auto;color:var(--text-3);">${l.expiryDate ? 'صلاحية ' + esc(l.expiryDate) : 'بدون صلاحية'}</span>
  </div>`;
}
function traceabilityHTML(qRaw) {
  const q = String(qRaw || '').trim().toLowerCase();
  const db = ensureProDb();
  const empty = msg => `<div style="padding:18px;text-align:center;color:var(--text-3);font-size:13px;">${msg}</div>`;
  if (!q) return empty('🔎 اكتب كود لوت أو تشغيلة أو منتج نهائي أو رقم أمر، واضغط تتبع.');
  const qn = q.replace(/^#/, '');
  // مطابقة الأوامر برقمها (بالشكل #536 أو 536) عشان التتبع يبدأ من الأمر نفسه
  const orderMatches = ((STATE.orders && STATE.orders.orders) || []).filter(o => String(o.number) === qn);
  const orderNums = new Set(orderMatches.map(o => String(o.number)));
  const lots = (db.lots || []).filter(l => [l.code, l.material, l.supplier].some(x => String(x || '').toLowerCase().includes(q)));
  const batches = (db.batches || []).filter(b => [b.code, b.lotCode, b.recipeName, b.orderNumber].some(x => String(x || '').toLowerCase().includes(q)) || orderNums.has(String(b.orderNumber)));
  const fins = (db.finished || []).filter(f => [f.code, f.product].some(x => String(x || '').toLowerCase().includes(q)));
  if (!lots.length && !batches.length && !fins.length && !orderMatches.length) return empty('لا توجد نتائج مطابقة لـ «' + esc(qRaw) + '» — جرّب كود اللوت أو رقم الأمر.');
  const batchIds = new Set(batches.map(b => b.id));
  lots.forEach(l => (db.batches || []).forEach(b => { if ((b.ingredients || []).some(i => (i.allocations || []).some(a => a.lotId === l.id))) batchIds.add(b.id); }));
  fins.forEach(f => { if (f.batchId) batchIds.add(f.batchId); });
  const chain = (db.batches || []).filter(b => batchIds.has(b.id)).slice(0, 10);
  if (!chain.length) {
    if (orderMatches.length) {
      return orderMatches.slice(0, 6).map(o => `<div style="padding:11px;margin-bottom:8px;background:var(--bg-1);border:1px solid var(--border);border-radius:10px;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;font-size:12.5px;">
            <span class="pro-badge">أمر #${esc(o.number)}</span>
            <b>${esc(o.recipe_name || '—')}</b>
            <span style="color:var(--text-3);">${esc(o.date || '')} • ${fmt(o.quantity, 2)} كجم • الحالة: ${esc(o.status || '—')}</span>
          </div>
          <div style="font-size:12px;color:var(--warning);margin-top:7px;">⚠️ الأمر ده لسه ملهوش تشغيلة مسجّلة — لما تنفّذه من تاب الأوامر هتظهر هنا شجرة اللوتات والمنتج النهائي والعملاء.</div>
        </div>`).join('');
    }
    return `<div style="font-size:12.5px;">تم العثور على ${fins.length} منتج نهائي بدون تشغيلة مرتبطة:</div>` + fins.map(f => `<div style="padding:9px;margin-top:6px;background:var(--bg-1);border:1px solid var(--border);border-radius:8px;"><b dir="ltr">${esc(f.code)}</b> — ${esc(f.product)} • متاح ${fmt(f.qtyRemainingJars, 0)} برطمان</div>`).join('');
  }
  const block = b => {
    const ids = new Set();
    (b.ingredients || []).forEach(i => (i.allocations || []).forEach(a => a.lotId && ids.add(a.lotId)));
    const rawLots = (db.lots || []).filter(l => ids.has(l.id));
    const fin = (db.finished || []).filter(f => f.batchId === b.id && f.status !== 'ملغي');
    const ships = (db.shipments || []).filter(s => fin.some(f => f.id === s.finishedId));
    const up = rawLots.length ? rawLots.map(_trLotLine).join('') : '<div style="font-size:12px;color:var(--warning);">⚠️ مفيش لوتات مخصّصة لهذه التشغيلة (اتعملت قبل تشغيل نظام اللوتات)</div>';
    const mid = `<div style="display:flex;gap:8px;flex-wrap:wrap;font-size:12px;align-items:center;">
        <span style="font-family:'JetBrains Mono',monospace;font-weight:800;" dir="ltr">${esc(b.lotCode || b.code)}</span>
        <span class="pro-badge">أمر #${esc(b.orderNumber)}</span>
        <span class="pro-badge">${esc(b.recipeName || '')}</span>
        <span style="color:var(--text-3);">${esc(b.date || '')} • ${fmt(b.producedKg, 2)} كجم • هالك ${fmt((b.totals || {}).wastePct, 1)}%</span>
      </div>`;
    const down = fin.length ? fin.map(f => `<div style="display:flex;gap:8px;flex-wrap:wrap;font-size:12px;align-items:center;padding:6px 9px;background:var(--bg-0);border:1px solid var(--border);border-radius:8px;margin-bottom:5px;">
        <span style="font-family:'JetBrains Mono',monospace;font-weight:800;" dir="ltr">${esc(f.code)}</span>
        <span style="font-weight:700;">${esc(f.product)}</span>
        <span style="color:var(--text-3);">متاح ${fmt(f.qtyRemainingJars, 0)} / ${fmt(f.totalJars, 0)} برطمان</span>
        <span style="margin-inline-start:auto;color:var(--text-3);">صلاحية ${esc(f.expiryDate || '—')}</span>
      </div>`).join('') : '<div style="font-size:12px;color:var(--text-3);">لم يُسجَّل منتج نهائي لهذه التشغيلة بعد</div>';
    const cust = ships.length ? ships.map(s => `<div style="font-size:12px;padding:5px 8px;border-bottom:1px solid var(--border);">🚚 <b>${esc(s.customer || '—')}</b> — ${fmt(s.qtyJars, 0)} برطمان • ${esc(s.date || '')}${s.vehicle ? ' • ' + esc(s.vehicle) : ''}</div>`).join('') : '<div style="font-size:12px;color:var(--text-3);">لا توجد شحنات مسجلة</div>';
    const col = (t, inner, c) => `<div style="background:var(--bg-1);border:1px solid var(--border);border-radius:10px;padding:9px 11px;min-width:0;">
      <div style="font-size:11.5px;font-weight:900;color:${c};margin-bottom:7px;">${t}</div>${inner}</div>`;
    return `<div style="border:1px solid var(--border);border-radius:12px;padding:11px;margin-bottom:11px;background:var(--surface);">
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:9px;">
        ${col('⬆️ المصادر (موردين ولوتات)', up, 'var(--primary)')}
        ${col('⚙️ التشغيلة', mid, 'var(--accent)')}
        ${col('⬇️ المنتج النهائي', down, 'var(--success)')}
        ${col('🚚 العملاء', cust, 'var(--warning)')}
      </div>
    </div>`;
  };
  return `<div style="font-size:12px;color:var(--text-3);margin-bottom:8px;">نتائج «${esc(qRaw)}» — ${chain.length} تشغيلة${lots.length ? ' • ' + lots.length + ' لوت' : ''}${fins.length ? ' • ' + fins.length + ' منتج' : ''}</div>` + chain.map(block).join('');
}
function openTraceability(prefill) {
  const db = ensureProDb();
  const items = [];
  (db.lots || []).forEach(l => items.push({ v: l.code, t: 'لوت خامة — ' + (l.material || '') }));
  (db.batches || []).forEach(b => items.push({ v: b.lotCode || b.code, t: 'تشغيلة — ' + (b.recipeName || '') }));
  (db.finished || []).forEach(f => items.push({ v: f.code, t: 'منتج نهائي — ' + (f.product || '') }));
  ((STATE.orders && STATE.orders.orders) || []).slice(-60).forEach(o => items.push({ v: '#' + o.number, t: 'أمر إنتاج — ' + (o.recipe_name || '') }));
  const seen = new Set(); const uniq = [];
  items.forEach(i => { if (i.v && !seen.has(i.v)) { seen.add(i.v); uniq.push(i); } });
  const body = `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">
      <input id="trInput" list="trList" value="${esc(prefill || '')}" onkeydown="if(event.key==='Enter'){event.preventDefault();renderTraceResults();}" placeholder="كود لوت / تشغيلة / منتج / رقم أمر..." style="flex:1;min-width:220px;padding:10px;background:var(--bg-1);border:1px solid var(--border);border-radius:8px;color:var(--text);font-weight:700;">
      <datalist id="trList">${uniq.slice(0, 400).map(i => `<option value="${esc(i.v)}">${esc(i.t)}</option>`).join('')}</datalist>
      <button class="btn primary sm" onclick="renderTraceResults()">🔎 تتبع</button>
      <button class="btn ghost sm" onclick="printTraceability()">🖨️ طباعة</button>
    </div>
    <div id="trResults">${traceabilityHTML(prefill || '')}</div>`;
  openModal('🔎 تتبع اللوت والاستدعاء (Traceability)', body, null);
}
function renderTraceResults() {
  const q = (document.getElementById('trInput') || {}).value || '';
  const box = document.getElementById('trResults');
  if (box) box.innerHTML = traceabilityHTML(q);
}
function printTraceability() {
  const q = (document.getElementById('trInput') || {}).value || '';
  const base = pdfAppBaseHref();
  const doc = `<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8">${base ? `<base href="${base}">` : ''}<title>تتبع ${esc(q)}</title>
    <link href="vendor/fonts.css" rel="stylesheet">
    <style>${reportPDFBaseCSS()} :root{--bg-0:#fff;--bg-1:#FAF6F1;--surface:#fff;--border:#DFD5C9;--text:#1F1612;--text-2:#4A2E21;--text-3:#6B5E56;--primary:#B88642;--accent:#4A2E21;--success:#137333;--warning:#B45309;--danger:#B91C1C}
    .doc-page{width:297mm;height:209.5mm;padding:7mm 8mm;display:flex;flex-direction:column}
    .doc-fit{flex:0 1 auto}
    @page{size:A4 landscape;margin:0}</style></head>
    <body><section class="doc-page doc-land"><div class="doc-fit">
      <div class="rpt-banner"><div style="display:flex;align-items:center;gap:10px;"><div class="rb-logo"><img src="logo.svg" alt=""></div><div><h1>🔎 تقرير تتبع واستدعاء اللوت — ${esc(q)}</h1><div class="rb-sub">شركة جاناشتي بلس للشوكولاتة والسبريد • Traceability & Recall Report</div></div></div><div class="rb-meta">${esc(new Date().toLocaleString('ar-EG-u-nu-latn'))}</div></div>
      ${traceabilityHTML(q)}
    </div><div class="doc-foot" style="margin-top:auto;"><div class="footer">Ganachti Plus — Chocolate Factory Pro</div></div></section><script>${UNIVERSAL_FIT_SCRIPT}<\/script></body></html>`;
  const w = (typeof cfpIsMobile === 'function' && cfpIsMobile()) ? null : window.open('', '_blank', 'width=1050,height=780');
  if (!w) { openDocPreview(doc, 'تتبع لوت ' + q, pdfCleanName(`تتبع_لوت_${q}`, 'trace.pdf')); return; }
  w.document.open(); w.document.write(doc); w.document.close();
  setTimeout(() => { try { w.print(); } catch (e) {} }, 650);
}

/* ---------- 3) الجرد الفعلي (Stocktake) ---------- */
function openStocktakeModal() {
  if (!requireDo('adjustment.create')) return;
  const status = computeInventoryStatus();
  const mats = status.materials.filter(m => !m.isUnmapped).sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar'));
  const rows = mats.map(m => `<tr>
      <td style="padding:7px 9px;font-weight:700;">${esc(m.name)}</td>
      <td style="padding:7px 9px;text-align:center;color:var(--text-3);">${fmt(m.remaining, 3)} ${esc(m.unit)}</td>
      <td style="padding:7px 9px;text-align:center;"><input class="stk-actual" type="number" step="0.001" placeholder="—" data-name="${esc(m.name)}" data-unit="${esc(m.unit)}" data-theo="${m.remaining}" style="width:110px;padding:6px 8px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);text-align:center;"></td>
    </tr>`).join('');
  const body = `<div style="font-size:12.5px;color:var(--text-2);margin-bottom:10px;">عدّ المخزون فعليًا واكتب الكمية الحقيقية جنب كل خامة. البرنامج هيسجّل الفرق كتسوية جرد موثّقة في سجل التدقيق (بدون ما يضيّع تاريخ الاستهلاك). الخانات الفاضية بتتجاهل.</div>
    <div style="max-height:46vh;overflow:auto;border:1px solid var(--border);border-radius:10px;">
      <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
        <thead><tr style="position:sticky;top:0;background:var(--bg-2);z-index:1;">
          <th style="padding:8px 9px;text-align:right;">الخامة</th><th style="padding:8px 9px;text-align:center;">رصيد النظام</th><th style="padding:8px 9px;text-align:center;">الكمية الفعلية</th>
        </tr></thead><tbody>${rows || '<tr><td colspan="3" style="padding:14px;text-align:center;">لا توجد خامات</td></tr>'}</tbody>
      </table>
    </div>`;
  openModal('🧮 جرد فعلي — عدّ المخزون', body, async () => {
    const inputs = [...document.querySelectorAll('.stk-actual')];
    const diffs = [];
    inputs.forEach(inp => {
      if (inp.value === '') return;
      const actual = Number(inp.value);
      if (!isFinite(actual)) return;
      const theo = Number(inp.dataset.theo) || 0;
      const diff = actual - theo;
      if (Math.abs(diff) > 0.0005) diffs.push({ material: inp.dataset.name, unit: inp.dataset.unit, theo, actual, diff });
    });
    if (!diffs.length) { toast('✅ مفيش فروق — كل الأرقام مطابقة للنظام', 'success'); return false; }
    const today = proToday();
    diffs.forEach(d => addMovement({ type: 'adjustment', material: d.material, qty: d.diff, unit: d.unit, date: today, refType: 'stocktake', refCode: 'STK-' + today, reason: 'جرد فعلي ' + today }));
    await saveProDb();
    await auditLog('inventory.stocktake', 'جرد فعلي: تعديل ' + diffs.length + ' خامة بتاريخ ' + today, { count: diffs.length });
    renderAll();
    toast('✅ تم اعتماد الجرد: ' + diffs.length + ' خامة اتعملها تسوية', 'success');
    setTimeout(() => showStocktakeReport(diffs, today), 220);
    return true;
  });
}
function showStocktakeReport(diffs, date) {
  STATE._lastStocktake = { date, diffs };
  const val = diffs.reduce((s, d) => { try { const p = getMaterialPrice(d.material); return s + convertQtyForPrice(d.diff, d.unit) * (Number(p.price) || 0); } catch (e) { return s; } }, 0);
  const rows = diffs.map(d => {
    let v = 0;
    try { const p = getMaterialPrice(d.material); v = convertQtyForPrice(d.diff, d.unit) * (Number(p.price) || 0); } catch (e) {}
    return `<tr>
      <td style="padding:6px 8px;font-weight:700;">${esc(d.material)}</td>
      <td style="padding:6px 8px;text-align:center;">${fmt(d.theo, 3)}</td>
      <td style="padding:6px 8px;text-align:center;">${fmt(d.actual, 3)}</td>
      <td style="padding:6px 8px;text-align:center;font-weight:800;color:${d.diff > 0 ? 'var(--success)' : 'var(--danger)'};">${d.diff > 0 ? '+' : ''}${fmt(d.diff, 3)} ${esc(d.unit)}</td>
      <td style="padding:6px 8px;text-align:center;">${formatMoney(v)}</td>
    </tr>`;
  }).join('');
  const body = `<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">
      <span class="pro-badge">التاريخ: ${esc(date)}</span>
      <span class="pro-badge">${diffs.length} خامة</span>
      <span class="pro-badge" style="background:${val < 0 ? '#b91c1c' : '#047857'}">فرق القيمة: ${formatMoney(val)}</span>
      <button class="btn ghost sm" style="margin-inline-start:auto;" onclick="exportStocktakeExcel()">📊 تصدير Excel</button>
    </div>
    <div style="max-height:46vh;overflow:auto;border:1px solid var(--border);border-radius:10px;">
      <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
        <thead><tr style="position:sticky;top:0;background:var(--bg-2);"><th style="padding:7px 8px;text-align:right;">الخامة</th><th style="padding:7px 8px;">النظام</th><th style="padding:7px 8px;">الفعلي</th><th style="padding:7px 8px;">الفرق</th><th style="padding:7px 8px;">قيمة الفرق</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <div style="font-size:11px;color:var(--text-3);margin-top:8px;">اتسجّلت كل الفروق كحركات تسوية (stocktake) في سجل الحركات وسجل التدقيق — تقدر ترجّعها بمرتجع/تسوية لو حصل خطأ في العدّ.</div>`;
  openModal('📋 تقرير الجرد الفعلي', body, null);
}
async function exportStocktakeExcel() {
  const st = STATE._lastStocktake;
  if (!st || !st.diffs.length) { toast('مفيش تقرير جرد لتصديره', 'warning'); return; }
  if (typeof ExcelJS === 'undefined') { toast('مكتبة Excel مش محمّلة — حاول تحديث الصفحة', 'danger'); return; }
  const headers = ['الخامة', 'الوحدة', 'رصيد النظام', 'الكمية الفعلية', 'الفرق', 'قيمة الفرق', 'التاريخ'];
  const rows = st.diffs.map(d => {
    let v = 0;
    try { const p = getMaterialPrice(d.material); v = convertQtyForPrice(d.diff, d.unit) * (Number(p.price) || 0); } catch (e) {}
    return [d.material, d.unit, Number(d.theo) || 0, Number(d.actual) || 0, Number(d.diff) || 0, Number(v.toFixed(2)), st.date];
  });
  const wb = new ExcelJS.Workbook();
  decSheet(wb, 'جرد فعلي', { headers, rows, widths:[32,10,14,16,12,14,12], landscape:true,
    title:'تقرير الجرد الفعلي — ' + (st.date || ''), subtitle: rows.length + ' خامة بها فروق' });
  if (await decDownloadWorkbook(wb, 'stocktake_' + st.date + '.xlsx')) toast('✅ تم تصدير تقرير الجرد', 'success');
}

(async function init() {
  try { if (typeof showDeviceLock === 'function') showDeviceLock({}); } catch (e) {}
  // Server/internet mode: data is stored on the server (protected by PIN). No local folder picker needed.
  if (typeof SERVER_MODE !== 'undefined' && SERVER_MODE) {
    try {
      await loadAll();
      $('#connectPrompt').classList.remove('show');
      const badge = document.querySelector('.connect-badge');
      if (badge) { badge.innerHTML = '<span class="dot" style="background:#10b981"></span><span>متصل بالسيرفر (محمي)</span>'; }
      const cb = $('#connectChangeBtn'); if (cb) cb.style.display = 'none';
      toast('تم الدخول بنجاح', 'success');
    } catch (e) {
      console.error(e);
      $('#connectPrompt').classList.add('show');
      $('#connectPrompt h2').textContent = 'تعذر تحميل البيانات';
      $('#connectPrompt p').textContent = 'حدث خطأ أثناء الاتصال بالسيرفر. أعد تحميل الصفحة.';
      $('#connectBtn').style.display = 'none';
      try { hideDeviceLock(); } catch (e) {}
    }
    return;
  }
  if (!STATE.hasFS) {
    // الفون / المتصفح اللي مش بيدعم مجلدات: نشغل التطبيق مستقل بالذاكرة المحلية
    try {
      await loadAll();
      $('#connectPrompt').classList.remove('show');
      const badge = document.querySelector('.connect-badge');
      if (badge) { badge.innerHTML = '<span class="dot" style="background:#f59e0b"></span><span>وضع الفون — حفظ محلي</span>'; }
      const cb = $('#connectChangeBtn'); if (cb) cb.style.display = 'none';
      toast('التطبيق شغال مستقل — البيانات محفوظة على الجهاز', 'success');
    } catch (e) {
      console.error(e);
      $('#connectPrompt').classList.add('show');
      $('#connectPrompt h2').textContent = 'تعذر تحميل البيانات';
      $('#connectPrompt p').textContent = 'حدث خطأ. أعد تحميل الصفحة.';
      try { hideDeviceLock(); } catch (e) {}
    }
    return;
  }
  // try to restore saved folder
  try {
    const h = await idbGet('dir');
    if (h) {
      const perm = await h.queryPermission({ mode: 'readwrite' });
      if (perm === 'granted') {
        STATE.dirHandle = h;
        await loadAll();
        $('#connectPrompt').classList.remove('show');
        toast('تم ربط مجلد البيانات: ' + h.name, 'success');
        return;
      }
      const btn = $('#connectBtn');
      if (btn) btn.textContent = 'استكمال ربط المجلد';
      const changeBtn = $('#connectChangeBtn');
      if (changeBtn) changeBtn.style.display = '';
      const p = $('#connectPrompt p');
      if (p) p.innerHTML = 'آخر مجلد: <strong>' + esc(h.name) + '</strong> - اضغط للمتابعة.';
    }
  } catch (e) {}
  // على الفون: نفتح التطبيق مستقل بالبيانات المدمجة بدل ما نقف عند شاشة اختيار مجلد
  const _isPhone = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || Math.min(window.innerWidth, window.innerHeight) < 600;
  if (_isPhone) {
    try {
      await loadAll();
      $('#connectPrompt').classList.remove('show');
      const badge = document.querySelector('.connect-badge');
      if (badge) { badge.innerHTML = '<span class="dot" style="background:#f59e0b"></span><span>وضع الفون — حفظ محلي</span>'; }
      const cb = $('#connectChangeBtn'); if (cb) cb.style.display = 'none';
      toast('التطبيق شغال مستقل — البيانات محفوظة على الجهاز', 'success');
      return;
    } catch (e) { console.error(e); try { hideDeviceLock(); } catch (_) {} }
  }
  $('#connectPrompt').classList.add('show');
})();


// 💾 مرآة تلقائية لبيانات الحضور/المرتبات إلى ملف payroll.json جوه مجلد البيانات
setInterval(() => { mirrorPayrollToFile(); }, 20000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') mirrorPayrollToFile(); });
window.addEventListener('beforeunload', () => { try { mirrorPayrollToFile(); } catch (e) {} });
// أول ما تطبيق الحضور (iframe) يحفظ أي تعديل، ننسخه للملف فورًا
window.addEventListener('storage', e => { if (e.key === PAYROLL_LS_KEY) mirrorPayrollToFile(); });

/* ============== ✨ ANIMATIONS ENGINE ============== */

// === 1) 3D Tilt على الكروت (mousemove parallax) ===
function attachTilt(el, maxDeg = 5.5) {
  if (el.dataset.tilt) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  el.dataset.tilt = '1';
  let raf = null;
  el.addEventListener('mousemove', (e) => {
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      el.style.transform = `perspective(1000px) rotateX(${-y * maxDeg}deg) rotateY(${x * maxDeg}deg) scale(1.03)`;
    });
  });
  el.addEventListener('mouseleave', () => {
    if (raf) cancelAnimationFrame(raf);
    el.style.transform = '';
  });
}

// راقب أي كروت جديدة تتضاف للـ DOM وطبق التلت
const tiltObserver = new MutationObserver((mutations) => {
  for (const m of mutations) {
    m.addedNodes.forEach(node => {
      if (node.nodeType !== 1) return;
      if (node.matches && node.matches('.recipe-card, .ord-card')) attachTilt(node);
      if (node.querySelectorAll) {
        node.querySelectorAll('.recipe-card, .ord-card').forEach(c => attachTilt(c));
      }
    });
  }
});
tiltObserver.observe(document.body, { childList: true, subtree: true });
// طبقها على الكروت الموجودة دلوقتي
document.querySelectorAll('.recipe-card, .ord-card').forEach(c => attachTilt(c));

// === 2) Confetti burst (احتفال عند إنشاء أمر/حفظ) ===
window.celebrate = function(count = 60) {
  count = Math.min(count, 70);
  let box = document.getElementById('confettiBox');
  if (!box) {
    box = document.createElement('div');
    box.id = 'confettiBox';
    document.body.appendChild(box);
  }
  const colors = ['#F59E0B','#FBBF24','#10B981','#8B5CF6','#EF4444','#06B6D4','#EC4899'];
  for (let i = 0; i < count; i++) {
    const c = document.createElement('div');
    c.className = 'confetti-piece';
    c.style.left = (Math.random() * 100) + 'vw';
    c.style.background = colors[i % colors.length];
    c.style.animationDelay = (Math.random() * 0.3) + 's';
    c.style.animationDuration = (1.6 + Math.random() * 1.4) + 's';
    c.style.transform = `rotate(${Math.random() * 360}deg)`;
    c.style.borderRadius = (Math.random() > 0.5 ? '50%' : '2px');
    c.style.width = (6 + Math.random() * 8) + 'px';
    c.style.height = (10 + Math.random() * 8) + 'px';
    box.appendChild(c);
    setTimeout(() => c.remove(), 2200);
  }
};

// === 3) عداد متحرك للأرقام (للـ stat-pills) ===
function animateCount(el, target, duration = 1000) {
  if (!el) return;
  const start = parseFloat(el.dataset.lastVal || 0);
  const t0 = performance.now();
  function step(now) {
    const p = Math.min(1, (now - t0) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(start + (target - start) * eased);
    if (p < 1) requestAnimationFrame(step);
    else { el.textContent = target; el.dataset.lastVal = target; }
  }
  requestAnimationFrame(step);
}

// hook على renderAll عشان لما تتحدث الأرقام تطلع متحركة
(function() {
  const ids = ['stRec','stOrd','stInv','stMat'];
  let prev = {};
  setInterval(() => {
    ids.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      const v = parseFloat(el.textContent) || 0;
      if (prev[id] !== undefined && prev[id] !== v) {
        el.dataset.lastVal = prev[id];
        animateCount(el, v, 700);
      }
      prev[id] = v;
    });
  }, 500);
})();

// === 4) Auto-celebrate لما يتعمل أمر جديد ===
const _origToast = window.toast;
if (typeof _origToast === 'function') {
  window.toast = function(msg, kind) {
    _origToast(msg, kind);
    if (kind === 'success' && /إنشاء أمر إنتاج|تم إنشاء|تم الحفظ|تم الإضافة/.test(msg)) {
      window.celebrate(60);
    }
  };
}

// === 5) Magnetic buttons - حركة خفيفة جداً ناحية الماوس (رايقة) ===
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) document.querySelectorAll('.header .btn, button[id$="Btn"]').forEach(btn => {
  btn.addEventListener('mousemove', (e) => {
    const rect = btn.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    btn.style.transform = `translate(${x * 0.18}px, ${y * 0.22}px)`;
  });
  btn.addEventListener('mouseleave', () => {
    btn.style.transform = '';
  });
});

// === 5.5) أيقونات تابات موحدة (v5) ===
(function() {
  const tabIcons = { dashboard: '🏠', recipes: '🧪', orders: '🏭', library: '📚', inventory: '📦', pro: '🛡️', payroll: '💰', checklists: '✅', logbooks: '📓', additives: '⚗️', errors: '🚨', quality: '🛡️', packaging: '🏷️', cleaning: '🧼' };
  document.querySelectorAll('.tab').forEach(t => {
    const ic = tabIcons[t.dataset.tab];
    if (!ic || !t.firstChild || t.firstChild.nodeType !== 3) return;
    const node = t.firstChild;
    const rest = node.textContent.replace(/^\S+\s*/, '');
    const ico = document.createElement('span'); ico.className = 'tab-ico'; ico.textContent = ic;
    const lbl = document.createElement('span'); lbl.className = 'tab-lbl'; lbl.textContent = rest;
    t.insertBefore(ico, node);
    t.insertBefore(lbl, node);
    node.remove();
  });
  const statIcons = ['🧪', '🏭', '⚡'];
  document.querySelectorAll('.stat-pill .ico').forEach((el, i) => { if (statIcons[i]) el.textContent = statIcons[i]; });
})();

// === 6) Floating Action Button (FAB) ===
window.toggleFab = function() {
  const fab = document.getElementById('fabContainer');
  if (fab) fab.classList.toggle('open');
};
// إغلاق الـ FAB لو ضغطت برّه
document.addEventListener('click', (e) => {
  const fab = document.getElementById('fabContainer');
  if (fab && !fab.contains(e.target) && fab.classList.contains('open')) {
    fab.classList.remove('open');
  }
});

// === 7) Click Ripple على أي عنصر تفاعلي ===
document.addEventListener('click', (e) => {
  const target = e.target.closest('button, .recipe-card, .ord-card, .stat-pill, .tab, .cell, .fab-action');
  if (!target) return;
  if (target.classList.contains('fab-main') || target.classList.contains('close')) return;
  const rect = target.getBoundingClientRect();
  const ripple = document.createElement('span');
  ripple.className = 'click-ripple';
  const size = Math.max(rect.width, rect.height);
  ripple.style.width = size * 0.4 + 'px';
  ripple.style.height = size * 0.4 + 'px';
  ripple.style.left = (e.clientX - rect.left - size * 0.2) + 'px';
  ripple.style.top = (e.clientY - rect.top - size * 0.2) + 'px';
  if (getComputedStyle(target).position === 'static') target.style.position = 'relative';
  target.appendChild(ripple);
  setTimeout(() => ripple.remove(), 700);
});

// === 8) Click على stat-pills يبدّل التبويب المناسب ===
document.addEventListener('click', (e) => {
  const pill = e.target.closest('.stat-pill');
  if (!pill) return;
  const id = pill.querySelector('.num')?.id;
  const mapping = { 'stRec': 'recipes', 'stOrd': 'orders', 'stInv': 'inventory', 'stMat': 'inventory' };
  const tab = mapping[id];
  if (tab) {
    const tabEl = document.querySelector(`[data-tab="${tab}"]`);
    if (tabEl) tabEl.click();
  }
});

// === 9) كيبورد شورتكتس ===
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea, select, [contenteditable]')) return;
  if (e.ctrlKey || e.altKey || e.metaKey) return;

  // N = ريسيبي جديد
  if (e.key === 'n' || e.key === 'N') {
    document.getElementById('newRecipeBtn')?.click();
  }
  // O = أمر جديد
  if (e.key === 'o' || e.key === 'O') {
    document.getElementById('newOrderBtn')?.click();
  }
  // 1/2/3 = تبويبات
  if (['1','2','3','4','5'].includes(e.key)) {
    const tabs = document.querySelectorAll('.tab');
    const idx = parseInt(e.key) - 1;
    if (tabs[idx]) tabs[idx].click();
  }
  // / = focus على البحث
  if (e.key === '/') {
    e.preventDefault();
    const search = document.querySelector('input[type="search"], #recSearch, #ordSearch');
    if (search) search.focus();
  }
  // ? = show shortcuts
  if (e.key === '?' && e.shiftKey) {
    showShortcuts();
  }
});

function showShortcuts() {
  toast('🎹 شورتكتس: N=ريسيبي | O=أمر | 1-5=تبويبات | /=بحث | Ctrl+Shift+E=تصدير Excel', 'info');
}

// === 10) Helpful hint at startup ===
setTimeout(() => {
  if (typeof toast === 'function' && STATE.dirHandle) {
    toast('💡 جرّب Ctrl+K للأوامر السريعة | الزرار العائم (+) شمال أسفل لإجراءات سريعة', 'info');
  }
}, 3500);

// ============== 📊 EXPORT SYSTEM (PDF + Excel) ==============

// ============== 📄 تنزيل PDF مباشر (سيرفر + بديل محلي) ==============
function pdfCleanName(name, fallback) {
  let s = String(name || fallback || 'report.pdf').trim();
  s = s.replace(/[\\/:*?"<>|\r\n]+/g, '_').replace(/\s+/g, ' ').trim();
  if (!s) s = fallback || 'report.pdf';
  if (!/\.pdf$/i.test(s)) s += '.pdf';
  if (s.length > 150) s = s.slice(0, 146) + '.pdf';
  return s;
}
function xlsxCleanName(name, fallback) {
  let s = String(name || fallback || 'report.xlsx').trim();
  s = s.replace(/[\\/:*?"<>|\r\n]+/g, '_').replace(/\s+/g, ' ').trim();
  if (!s) s = fallback || 'report.xlsx';
  if (!/\.xlsx$/i.test(s)) s += '.xlsx';
  if (s.length > 150) s = s.slice(0, 145) + '.xlsx';
  return s;
}
function pdfAppBaseHref() {
  try { return new URL('./', location.href).href; } catch (e) { return ''; }
}
function buildStandaloneHTML(title, bodyHtml, extraCSS) {
  const base = pdfAppBaseHref();
  return `<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8"><meta name="color-scheme" content="light only"><title>${esc(title || 'Ganachti Plus')}</title>${base ? `<base href="${base}">` : ''}<link href="vendor/fonts.css" rel="stylesheet"><style>${extraCSS || ''}</style></head><body>${bodyHtml}</body></html>`;
}
function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.style.display = 'none';
  document.body.appendChild(a); a.click();
  try { toast('✅ تم تنزيل الملف: ' + filename + ' (في مجلد التنزيلات)', 'success'); } catch (e) {}
  setTimeout(() => { try { a.remove(); } catch (e) {} URL.revokeObjectURL(url); }, 8000);
}
function pdfLocalFallback(html, filename) {
  return new Promise((resolve, reject) => {
    const ifr = document.createElement('iframe');
    ifr.setAttribute('aria-hidden', 'true');
    ifr.style.cssText = 'position:fixed;left:-12000px;top:0;width:820px;height:1160px;border:0;opacity:0;pointer-events:none;background:#fff;';
    document.body.appendChild(ifr);
    let done = false;
    const finish = (fn, val) => { if (done) return; done = true; setTimeout(() => { try { ifr.remove(); } catch (e) {} }, 500); fn(val); };
    const run = async () => {
      try {
        const idoc = ifr.contentDocument;
        const iwin = ifr.contentWindow;
        if (!idoc || !iwin) throw new Error('تعذر تجهيز مستند PDF');
        if (!iwin.html2pdf) {
          if (typeof html2pdf !== 'undefined') {
            iwin.html2pdf = html2pdf;
          } else {
            await new Promise((res, rej) => {
              const sc = idoc.createElement('script');
              sc.src = new URL('vendor/html2pdf.bundle.min.js', location.href).href;
              sc.onload = res;
              sc.onerror = () => rej(new Error('تعذر تحميل مكتبة PDF'));
              idoc.head.appendChild(sc);
            });
          }
        }
        try { if (idoc.fonts && idoc.fonts.ready) await idoc.fonts.ready; } catch (e) {}
        try {
          const stab = idoc.createElement('style');
          stab.textContent = `html,body,*{font-family:'Cairo','Tajawal','IBM Plex Sans Arabic','Segoe UI',Tahoma,Arial,sans-serif !important;letter-spacing:0 !important;word-spacing:0 !important;}
          .doc-page,.sheet{transform:none !important;zoom:1 !important;height:auto !important;min-height:0 !important;overflow:visible !important;box-shadow:none !important;}
          .doc-fit{transform:none !important;zoom:1 !important;}
          @page{size:A4 portrait;margin:0}`;
          idoc.head.appendChild(stab);
        } catch (e) {}
        await Promise.all([...idoc.images].map(img => (img.complete ? Promise.resolve() : new Promise(r => { img.onload = img.onerror = r; }))));
        await new Promise(r => setTimeout(r, 340));
        const h2p = iwin.html2pdf;
        if (!h2p) throw new Error('مكتبة PDF غير محملة');

        // اجمع كل الصفحات المستقلة: .doc-page (التقارير والريسيبي وأوامر الإنتاج الرسمية) أو #printOverlay .sheet
        let pageEls = [...idoc.querySelectorAll('.doc-page')].filter(el => {
          const cs = iwin.getComputedStyle(el);
          return cs.display !== 'none' && el.scrollHeight > 20;
        });
        if (!pageEls.length) {
          pageEls = [...idoc.querySelectorAll('#printOverlay .sheet')].filter(el => {
            const cs = iwin.getComputedStyle(el);
            return cs.display !== 'none' && el.scrollHeight > 20;
          });
        }

        if (pageEls.length >= 1) {
          const isLandscape = pageEls[0].classList.contains('doc-land');
          const orient = isLandscape ? 'landscape' : 'portrait';
          const w1 = h2p().set({
            margin: 0,
            image: { type: 'jpeg', quality: 0.96 },
            html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false, scrollX: 0, scrollY: 0, windowWidth: isLandscape ? 1123 : 794 },
            jsPDF: { unit: 'mm', format: 'a4', orientation: orient, compress: true }
          }).from(pageEls[0]).toPdf();
          const pdf = await w1.get('pdf');
          await w1.toCanvas().get('canvas');
          const h2c = iwin.html2canvas;
          if (typeof h2c === 'function') {
            while (pdf.internal.getNumberOfPages() > 1) pdf.deletePage(pdf.internal.getNumberOfPages());
            for (let si = 0; si < pageEls.length; si++) {
              const el = pageEls[si];
              const elLand = el.classList.contains('doc-land');
              if (si > 0) pdf.addPage('a4', elLand ? 'landscape' : 'portrait');
              const pageW = pdf.internal.pageSize.getWidth();
              const pageH = pdf.internal.pageSize.getHeight();
              const pad = 4;
              const maxW = pageW - pad * 2;
              const maxH = pageH - pad * 2;
              const wPx = Math.max(el.scrollWidth, el.offsetWidth, elLand ? 1060 : 760);
              const hPx = Math.max(el.scrollHeight, el.offsetHeight, 100);
              const scale = (typeof cfpIsMobile === 'function' && cfpIsMobile()) ? 1.85 : 2;
              const canvas = await h2c(el, { scale, useCORS: true, backgroundColor: '#ffffff', logging: false, scrollX: 0, scrollY: 0, width: wPx, height: hPx, windowWidth: wPx });
              const imgData = canvas.toDataURL('image/jpeg', 0.95);
              // ملاءمة دقيقة داخل صفحة A4 واحدة بدون أي ترحيل لصفحة ثانية
              const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
              const drawW = canvas.width * ratio;
              const drawH = canvas.height * ratio;
              const x = (pageW - drawW) / 2;
              const y = pad;
              pdf.addImage(imgData, 'JPEG', x, y, drawW, drawH, undefined, 'FAST');
            }
            pdf.save(filename);
            finish(resolve, true);
            return;
          }
        }

        // Fallback للملفات متعددة الصفحات المفتوحة بدون .doc-page
        await h2p().set({
          margin: [6, 6, 6, 6],
          filename: filename,
          image: { type: 'jpeg', quality: 0.95 },
          html2canvas: { scale: 1.75, useCORS: true, backgroundColor: '#ffffff', logging: false, scrollX: 0, scrollY: 0, windowWidth: 794 },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
          pagebreak: { mode: ['css', 'legacy'], avoid: ['tr', '.item-wrap', '.sheet', '.recipe', '.doc-page', '.notes', '.tot'] }
        }).from(idoc.body).save();
        finish(resolve, true);
      } catch (err) { finish(reject, err); }
    };
    ifr.onload = run;
    try { ifr.srcdoc = html; } catch (e) { finish(reject, e); }
  });
}

// نافذة معاينة طباعة داخل التطبيق (ممتازة للفون وتعمل حتى لو المتصفح منع الـ Popup)
window.openDocPreview = function(html, title, pdfFilename) {
  const old = document.getElementById('docPreviewOverlay');
  if (old) old.remove();
  const ov = document.createElement('div');
  ov.id = 'docPreviewOverlay';
  ov.innerHTML = `<div class="dp-bar">
    <div class="dp-title">🖨️ ${esc(title || 'معاينة الطباعة A4')}</div>
    <button type="button" class="pdf" id="dpPdfBtn">📄 تنزيل PDF</button>
    <button type="button" id="dpPrintBtn">🖨️ طباعة</button>
    <button type="button" class="close" id="dpCloseBtn">✕ إغلاق</button>
  </div><iframe id="dpFrame"></iframe>`;
  document.body.appendChild(ov);
  const fr = ov.querySelector('#dpFrame');
  try { fr.srcdoc = html; } catch (e) { fr.contentDocument.open(); fr.contentDocument.write(html); fr.contentDocument.close(); }
  ov.querySelector('#dpCloseBtn').onclick = () => ov.remove();
  ov.querySelector('#dpPrintBtn').onclick = () => {
    try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { toast('استخدم زر تنزيل PDF للطباعة من الهاتف', 'info'); }
  };
  ov.querySelector('#dpPdfBtn').onclick = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { toast('استخدم زر الطباعة ثم اختر حفظ كـ PDF', 'info'); } };
};

async function downloadPDFFromHTML(html, filename) {
  const safe = pdfCleanName(filename, 'report.pdf');
  const isLocal = (location.hostname === '127.0.0.1' || location.hostname === 'localhost');
  if (isLocal) {
    toast('⏳ جاري تجهيز ملف PDF...', 'info');
    try {
      const res = await fetch('/__api/pdf?name=' + encodeURIComponent(safe), {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
        body: html
      });
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (res.ok && ct.indexOf('application/pdf') >= 0) {
        const blob = await res.blob();
        if (blob && blob.size > 400) {
          triggerBlobDownload(blob, safe);
          return true;
        }
      }
    } catch (e) { console.warn('PDF server endpoint failed, falling back to print preview', e); }
  }
  // Static hosting (Pages/phone) or no local API server: in-page print preview.
  // The browser renders a real text PDF (Arabic shapes correctly) via "Save as PDF".
  // The old canvas fallback reversed Arabic text and is no longer used here.
  if (typeof openDocPreview === 'function') {
    toast('🖨️ هتفتح معاينة الطباعة — اختر «حفظ كـ PDF» من نافذة الطباعة', 'info');
    openDocPreview(html, safe.replace(/\.pdf$/i, ''), safe);
    return true;
  }
  const w = window.open('', '_blank');
  if (!w) { toast('تعذر تجهيز PDF — اسمح بالنوافذ المنبثقة', 'danger'); return false; }
  w.document.open(); w.document.write(html); w.document.close();
  setTimeout(() => { try { w.print(); } catch (e) {} }, 700);
  return true;
}
function reportPDFBaseCSS() {
  return `
  *{margin:0;padding:0;box-sizing:border-box;letter-spacing:0!important;word-spacing:0!important;}
  html,body{background:#fff;color:#1F1612}
  body{font-family:'Cairo','Tajawal','IBM Plex Sans Arabic','Segoe UI',Tahoma,Arial,sans-serif;direction:rtl;padding:5mm;font-size:10px;line-height:1.4}
  .rpt-banner{background:#2B1B14;color:#fff;padding:10px 14px;border-bottom:3.5px solid #B88642;border-radius:8px;margin-bottom:8px;display:flex;align-items:center;justify-content:space-between;gap:12px;}
  .rpt-banner .rb-logo{width:46px;height:46px;background:#FAF6F1;border:1.5px solid #B88642;border-radius:8px;padding:3px;flex:0 0 46px;}
  .rpt-banner .rb-logo img{width:100%;height:100%;object-fit:contain;display:block;}
  .rpt-banner h1{font-size:17px;color:#fff;font-weight:900;border:0;margin:0;padding:0;}
  .rpt-banner .rb-sub{font-size:9.5px;color:#F1E5D5;margin-top:2px;font-weight:600;}
  .rpt-banner .rb-meta{text-align:left;font-size:9px;color:#F1E5D5;background:#4A2E21;border:1px solid #B88642;border-radius:6px;padding:4px 9px;white-space:nowrap;}
  h1{font-size:16px;color:#2B1B14;font-weight:900;margin-bottom:2px;border-bottom:2.5px solid #B88642;padding-bottom:4px;}
  .sub{color:#6B5E56;font-size:9.5px;font-weight:700;margin-bottom:6px}
  h3{font-size:11.5px;color:#fff;background:#4A2E21;border-right:4px solid #B88642;border-radius:5px;padding:4px 10px;margin:8px 0 3px}
  table{width:100%;border-collapse:collapse;border:1px solid #DFD5C9;table-layout:fixed;margin-bottom:6px}
  thead{display:table-header-group} tfoot{display:table-footer-group}
  thead tr{background:#4A2E21;color:#fff}
  th{padding:4.5px 5px;font-size:9.5px;font-weight:800;text-align:center;border-bottom:2px solid #B88642}
  td{padding:3.8px 5px;border-bottom:1px solid #DFD5C9;font-size:9.5px;vertical-align:middle;word-break:break-word;text-align:center}
  tbody tr:nth-child(even){background:#FAF6F1}
  .tot td{background:#F1E5D5!important;color:#2B1B14!important;font-weight:900;border-top:1.5px solid #4A2E21;border-bottom:2px solid #2B1B14}
  .cat-tr td{background:#F7EFE2!important;color:#4A2E21!important;font-weight:800;text-align:right!important;border-right:4px solid #B88642;padding:3px 8px;font-size:9.5px;}
  .footer{margin-top:8px;padding-top:4px;border-top:1px dashed #DFD5C9;text-align:center;font-size:8.5px;color:#6B5E56}
  .item-wrap{break-inside:avoid-page;page-break-inside:avoid;margin:0 0 9px}
  .doc-page{width:210mm;min-height:290mm;padding:7mm 8mm;background:#fff;page-break-after:always;break-after:page;}
  .doc-page:last-child{page-break-after:auto;break-after:auto;}
  .page-break,.pdf-page-break{break-after:page;page-break-after:always;height:0}
  tr{break-inside:avoid;page-break-inside:avoid}
  @page{size:A4 portrait;margin:5mm}
  @media print{*{-webkit-print-color-adjust:exact !important;print-color-adjust:exact !important} body{padding:0}}
  `;
}
window.printReportHTML = function(title, subtitle, bodyHtml, filename) {
  const stamp = new Date().toLocaleString('ar-EG-u-nu-latn');
  const html = buildStandaloneHTML(title,
    `<h1>${esc(title)}</h1><div class="sub">${esc(subtitle || '')} · ${esc(stamp)}</div>${bodyHtml}`,
    reportPDFBaseCSS());
  if (typeof openDocPreview === 'function') { openDocPreview(html, title, filename); return true; }
  const w = window.open('', '_blank');
  if (!w) { toast('اسمح بالنوافذ المنبثقة عشان الطباعة', 'warning'); return false; }
  w.document.open(); w.document.write(html); w.document.close();
  try { w.onload = () => w.print(); } catch (e) { setTimeout(() => w.print(), 400); }
  return true;
};
async function exportReportPDF(title, subtitle, bodyHtml, filename) {
  const stamp = new Date().toLocaleString('ar-EG-u-nu-latn');
  const banner = `<div class="rpt-banner">
    <div style="display:flex;align-items:center;gap:10px;">
      <div class="rb-logo"><img src="logo.svg" alt=""></div>
      <div><h1>${esc(title)}</h1><div class="rb-sub">شركة جاناشتي بلس للشوكولاتة والسبريد • ${esc(subtitle || '')}</div></div>
    </div>
    <div class="rb-meta">${esc(stamp)}</div>
  </div>`;
  const footer = `<div class="footer">Ganachti Plus — Chocolate Factory Pro • ${esc(stamp)}</div>`;
  const doc = buildStandaloneHTML(title, banner + bodyHtml + footer, reportPDFBaseCSS());
  return downloadPDFFromHTML(doc, filename);
}

// ===== مولّد صفحة ريسيبي موحّد A4 واحدة (مكونات كاملة + تصنيف قياسي + ملحقات + نسب فعلية 100%) =====
function buildRecipeDocPageHTML(r, refQty) {
  const ings = collectAllIngredients(r);
  const groups = groupIngredientsCanonically(ings);
  const baseTotal = ings.reduce((s, i) => s + (Number(i.percentage) || 0), 0);
  const adds = recipeAdditivesFor(r);
  const addPctSum = adds.reduce((s, a) => s + (a.unit === '%' ? (Number(a.value) || 0) : a.unit === 'جرام/كجم' ? (Number(a.value) || 0) / 10 : 0), 0);
  const baseMode = isBaseQtyMode(r);
  const q = (Number(refQty) > 0) ? Number(refQty) : 100;
  const unit = r.unit || 'كجم';
  const jar = Number(r.jarSize || r.size || r.jar_size_g) || 0;
  let idx = 0;

  const groupedRows = groups.map(grp => {
    const g = grp.group;
    const gAct = baseTotal > 0 ? (grp.sumPct / baseTotal * 100) : 0;
    const hdr = `<tr class="cat-band"><td colspan="5" style="border-right:4px solid ${g.color};background:${g.bg};color:${g.text};">${g.ico} ${g.order}. ${esc(g.label)} <span class="cat-cnt">${grp.items.length}</span><span class="cat-sub">${fmt(grp.sumPct, 2)}% | فعلي ${fmt(gAct, 2)}% | ${fmt((grp.sumPct/100)*q, 3)} ${esc(unit)}</span></td></tr>`;
    const rows = grp.items.map(i => {
      idx++;
      const p = Number(i.percentage) || 0;
      const ap = baseTotal > 0 ? (p / baseTotal * 100) : 0;
      const kg = (p / 100) * q;
      const kgTxt = (kg > 0 && kg < 0.01) ? (fmt(kg * 1000, 3) + ' جم') : (fmt(kg, 3) + ' ' + unit);
      return `<tr>
        <td class="c-idx">${idx}</td>
        <td class="c-nm">${esc(i.name)}</td>
        <td class="c-pct">${fmt(p, p > 0 && p < 0.01 ? 4 : 2)}%</td>
        <td class="c-act">${fmt(ap, ap > 0 && ap < 0.01 ? 4 : 2)}%</td>
        <td class="c-kg">${esc(kgTxt)}</td>
      </tr>`;
    }).join('');
    return hdr + rows;
  }).join('');

  const addRows = adds.map((a, ai) => {
    const apct = a.unit === '%' ? (Number(a.value) || 0) : (a.unit === 'جرام/كجم' ? (Number(a.value) || 0) / 10 : 0);
    const kg = (apct / 100) * q;
    const kgTxt = (kg > 0 && kg < 0.01) ? (fmt(kg * 1000, 3) + ' جم') : (fmt(kg, 3) + ' ' + unit);
    return `<tr>
      <td class="c-idx">${ai + 1}</td>
      <td class="c-nm">${esc(a.name)} <span class="addtag">ملحق تلقائي</span></td>
      <td class="c-pct">${esc(a.value)} ${esc(a.unit)}</td>
      <td class="c-act">${fmt(apct, 3)}%</td>
      <td class="c-kg">${esc(kgTxt)}</td>
    </tr>`;
  }).join('');

  const lt = arr => (arr || []).map(x => typeof x === 'string' ? x : (x && (x.title || x.name || x.text || x.step || ''))).filter(Boolean);
  const st = lt(r.productionSteps), qc = lt(r.qualityChecks);

  return `<section class="doc-page">
    <div class="doc-fit">
      <div class="r-banner">
        <div class="r-logo"><img src="logo.svg" alt=""></div>
        <div class="r-title">
          <div class="r-co">شركة جاناشتي بلس لتصنيع الشوكولاتة والسبريد • بطاقة تركيبة قياسية معتمدة</div>
          <h1>${esc(r.code)} — ${esc(r.name)}</h1>
          <div class="r-badges">
            <span class="r-badge gold">${esc(r.code)}</span>
            <span class="r-badge">النوع: ${esc(r.type || '—')}</span>
            <span class="r-badge">الفئة: ${esc(r.category || '—')}</span>
            <span class="r-badge">الوحدة: ${esc(unit)}</span>
            ${baseMode ? '<span class="r-badge warn">نظام الأساس 100%+</span>' : ''}
            ${jar ? `<span class="r-badge">برطمان ${jar} جم</span>` : ''}
          </div>
        </div>
        <div class="r-kpi">
          <div class="rk-l">الإجمالي الفعلي</div>
          <div class="rk-v">${baseMode ? (fmt(baseTotal, 1) + '%') : '100%'}</div>
          <div class="rk-s">أساسي ${fmt(baseTotal, 2)}%</div>
        </div>
      </div>

      <div class="r-stats">
        <div><span class="rs-l">عدد المكونات</span><span class="rs-v">${ings.length}</span></div>
        <div><span class="rs-l">المجموعات</span><span class="rs-v">${groups.length}</span></div>
        <div><span class="rs-l">إجمالي التركيبة %</span><span class="rs-v">${fmt(baseTotal, 2)}%</span></div>
        <div><span class="rs-l">الملحقات التلقائية</span><span class="rs-v">+${fmt(addPctSum, 3)}%</span></div>
        <div><span class="rs-l">وزن المرجع</span><span class="rs-v">${fmt(q, 2)} ${esc(unit)}</span></div>
      </div>

      <div class="r-sec">📋 المكونات الأساسية مصنّفة قياسيًا (دهون وزيوت ← مستحلبات ← مكسرات ← كاكاو ← سكريات ← ...)</div>
      <table class="r-tbl">
        <thead><tr>
          <th style="width:5%;">#</th>
          <th style="width:43%;">المكوّن</th>
          <th style="width:17%;">نسبة التركيبة %</th>
          <th style="width:17%;">النسبة الفعلية %</th>
          <th style="width:18%;">لكل ${fmt(q, 2)} ${esc(unit)}</th>
        </tr></thead>
        <tbody>
          ${groupedRows}
          <tr class="r-tot">
            <td colspan="2" style="text-align:right;padding-right:10px;">إجمالي المكونات الأساسية (${ings.length} مكون)</td>
            <td>${fmt(baseTotal, 2)}%</td>
            <td class="ok-cell">${baseMode ? (fmt(baseTotal, 2) + '%*') : '100.00%'}</td>
            <td>${fmt((baseTotal / 100) * q, 3)} ${esc(unit)}</td>
          </tr>
        </tbody>
      </table>

      ${adds.length ? `
      <div class="r-sec teal">⚗️ الملحقات التلقائية (إضافية على 100% — لا تُغيّر نسب التركيبة الأساسية)</div>
      <table class="r-tbl">
        <thead><tr>
          <th style="width:5%;">#</th>
          <th style="width:43%;">الملحق</th>
          <th style="width:17%;">المقدار القياسي</th>
          <th style="width:17%;">مكافئ %</th>
          <th style="width:18%;">لكل ${fmt(q, 2)} ${esc(unit)}</th>
        </tr></thead>
        <tbody>
          ${addRows}
          <tr class="r-tot">
            <td colspan="3" style="text-align:right;padding-right:10px;">إجمالي الملحقات التلقائية (${adds.length}) • إجمالي الخليط الكلي</td>
            <td>+${fmt(addPctSum, 3)}%</td>
            <td>${fmt(((baseTotal + addPctSum) / 100) * q, 3)} ${esc(unit)}</td>
          </tr>
        </tbody>
      </table>` : ''}

      ${(st.length || qc.length) ? `<div class="r-cols2">
        ${st.length ? `<div class="r-box"><div class="rb-t">🏭 خطوات التصنيع القياسية</div><ol>${st.slice(0,8).map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>` : ''}
        ${qc.length ? `<div class="r-box"><div class="rb-t">🛡 فحوصات الجودة</div><ul>${qc.slice(0,6).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      </div>` : ''}

      ${r.notes ? `<div class="r-notes"><strong>📝 ملاحظات التركيبة:</strong> ${esc(r.notes)}</div>` : ''}
    </div>
    <div class="doc-foot">
      <div class="r-sigs">
        <div>إعداد (قسم التطوير / R&D)</div>
        <div>اعتماد مدير الإنتاج</div>
        <div>اعتماد إدارة الجودة</div>
      </div>
      <div class="r-foot">🔒 الريسيبي الأساسية ثابتة ولا تتغيّر بأي تعديل تشغيلي في الكونش • جاناشتي بلس • ${esc(r.code)} • طُبع في: ${esc(new Date().toLocaleString('ar-EG-u-nu-latn'))}</div>
    </div>
  </section>`;
}

const RECIPE_DOC_CSS = `
*{margin:0;padding:0;box-sizing:border-box;letter-spacing:0!important;word-spacing:0!important}
html,body{background:#fff;color:#1F1612;font-family:'Cairo','Tajawal','IBM Plex Sans Arabic','Segoe UI',Tahoma,Arial,sans-serif;direction:rtl}
@page{size:A4 portrait;margin:0}
.doc-page{width:210mm;height:296.8mm;padding:7mm 8.5mm;display:flex;flex-direction:column;page-break-after:always;break-after:page;overflow:hidden;background:#fff}
.doc-page:last-child{page-break-after:auto;break-after:auto}
.doc-fit{flex:0 1 auto;transform-origin:top center}
.doc-foot{margin-top:auto}
.r-banner{display:grid;grid-template-columns:56px 1fr auto;gap:12px;align-items:center;background:#2B1B14;color:#fff;border-bottom:4px solid #B88642;border-radius:9px;padding:10px 13px;margin-bottom:8px}
.r-logo{width:56px;height:56px;background:#FAF6F1;border:2px solid #B88642;border-radius:8px;padding:3px}
.r-logo img{width:100%;height:100%;object-fit:contain;display:block}
.r-co{font-size:9.5px;color:#E7D5BC;font-weight:700}
.r-title h1{font-size:18px;font-weight:900;color:#fff;margin-top:1px;line-height:1.2}
.r-badges{display:flex;gap:5px;flex-wrap:wrap;margin-top:5px}
.r-badge{background:#4A2E21;color:#F6EBD8;border:1px solid #6F4B3B;padding:1px 8px;border-radius:99px;font-size:9.5px;font-weight:700}
.r-badge.gold{background:#B88642;color:#fff;border-color:#B88642;font-weight:900}
.r-badge.warn{background:#D97706;color:#fff;border-color:#D97706}
.r-kpi{background:#FAF6F1;color:#2B1B14;border:2px solid #B88642;border-radius:8px;padding:5px 12px;text-align:center;min-width:96px}
.rk-l{font-size:9px;color:#6B5E56;font-weight:800}.rk-v{font-size:19px;font-weight:900;color:#137333;line-height:1.1}.rk-s{font-size:8.5px;color:#4A2E21;font-weight:700}
.r-stats{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-bottom:7px}
.r-stats>div{background:#FAF6F1;border:1px solid #DFD5C9;border-top:2.5px solid #B88642;border-radius:6px;padding:4px 6px;text-align:center}
.rs-l{display:block;font-size:8.5px;color:#6B5E56;font-weight:700}.rs-v{display:block;font-size:12px;font-weight:900;color:#2B1B14;direction:ltr;unicode-bidi:isolate}
.r-sec{background:#4A2E21;color:#fff;border-right:5px solid #B88642;border-radius:5px;padding:4px 9px;font-size:10.5px;font-weight:800;margin:6px 0 3px}
.r-sec.teal{background:#0F4C4A;border-right-color:#14B8A6}
.r-tbl{width:100%;border-collapse:collapse;border:1.3px solid #4A2E21;font-size:10.5px;margin-bottom:4px}
.r-tbl thead th{background:#2B1B14;color:#F8EFE2;padding:5px 6px;font-size:10px;font-weight:800;text-align:center;border-bottom:2px solid #B88642}
.r-tbl td{padding:3.6px 6px;border-bottom:1px solid #DFD5C9;color:#1F1612;vertical-align:middle}
.r-tbl tbody tr:nth-child(even) td{background:#FCF9F5}
.r-tbl tr.cat-band td{padding:3.5px 8px;font-size:10px;font-weight:900;border-bottom:1px solid #D5C8B7;border-top:1.2px solid #BFA992}
.cat-cnt{display:inline-block;background:rgba(0,0,0,0.08);border-radius:99px;padding:0 6px;font-size:8.5px;margin:0 4px}
.cat-sub{float:left;font-size:9px;font-weight:800;opacity:0.9;direction:ltr;unicode-bidi:isolate}
.c-idx{text-align:center;color:#6B5E56;font-weight:700;font-size:9.5px}
.c-nm{text-align:right;font-weight:800}
.c-pct,.c-act,.c-kg{text-align:center;font-weight:800;direction:ltr;unicode-bidi:isolate;white-space:nowrap}
.c-act{color:#4A2E21}
.r-tot td{background:#F1E5D5!important;color:#2B1B14!important;font-weight:900;border-top:1.8px solid #4A2E21;border-bottom:2px solid #2B1B14;padding:5px 6px;font-size:10.5px;text-align:center}
.r-tot td.ok-cell{background:#E6F4EA!important;color:#137333!important}
.addtag{background:#0F766E;color:#fff;font-size:8px;font-weight:800;padding:1px 6px;border-radius:99px;margin-right:4px}
.r-cols2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px}
.r-box{background:#FAF6F1;border:1px solid #DFD5C9;border-top:2.5px solid #4A2E21;border-radius:6px;padding:5px 9px}
.rb-t{font-size:10px;font-weight:900;color:#2B1B14;margin-bottom:3px}
.r-box ol,.r-box ul{padding-right:16px;font-size:9.2px;line-height:1.38;color:#2E221B}
.r-box li{margin-bottom:1.5px}
.r-notes{margin-top:6px;padding:6px 10px;background:#FAF6F1;border:1px solid #DFD5C9;border-right:4px solid #B88642;border-radius:6px;font-size:9.3px;line-height:1.45;white-space:pre-line}
.r-sigs{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:10px}
.r-sigs>div{border-top:1.5px solid #2B1B14;padding-top:3px;text-align:center;font-size:9.5px;font-weight:800;color:#4A2E21}
.r-foot{margin-top:6px;padding-top:4px;border-top:1px dashed #CBBFA9;text-align:center;font-size:8.5px;color:#6B5E56;font-weight:600}
tr{break-inside:avoid;page-break-inside:avoid}
.cover{background:#2B1B14;color:#fff;text-align:center;border-bottom:5px solid #B88642;border-radius:10px;padding:14px 16px;margin-bottom:10px}
.cover h1{color:#fff;font-size:21px;font-weight:900}.cover .sub{color:#F1E5D5;margin-top:3px;font-size:10.5px}
@media print{*{print-color-adjust:exact!important;-webkit-print-color-adjust:exact!important}}
`;

const UNIVERSAL_FIT_SCRIPT = "(function(){function fit(){document.querySelectorAll('.doc-page').forEach(function(pg){var f=pg.querySelector('.doc-fit'),foot=pg.querySelector('.doc-foot');if(!f)return;f.style.transform='';f.style.marginBottom='';var cs=getComputedStyle(pg);var footH=foot?foot.offsetHeight:0;var avail=pg.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-footH-8;var h=f.scrollHeight;if(h>avail&&avail>80){var z=Math.max(0.48,Math.floor((avail/h)*985)/1000);f.style.transform='scale('+z+')';f.style.transformOrigin='top center';f.style.marginBottom=-(h*(1-z))+'px';}});}function run(){fit();if(document.fonts&&document.fonts.ready){document.fonts.ready.then(function(){setTimeout(fit,40);});}setTimeout(fit,300);}if(document.readyState==='complete')run();else window.addEventListener('load',run);})();";

window.buildRecipePDFHTML = function(id, refQty) {
  const r = STATE.recipes.recipes.find(x => x.id === id);
  if (!r) return null;
  const base = pdfAppBaseHref();
  return `<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8"><meta name="color-scheme" content="light only">
<title>ريسيبي ${esc(r.code)} — ${esc(r.name)}</title>${base ? `<base href="${base}">` : ''}
<link href="vendor/fonts.css" rel="stylesheet"><style>${RECIPE_DOC_CSS}</style></head>
<body>${buildRecipeDocPageHTML(r, refQty || STATE.qty || 100)}<script>${UNIVERSAL_FIT_SCRIPT}<\/script></body></html>`;
};

window.printRecipeSingle = function(id) {
  const r = STATE.recipes.recipes.find(x => x.id === id);
  if (!r) { toast('الريسيبي مش موجود', 'danger'); return; }
  const html = window.buildRecipePDFHTML(id, STATE.qty || 100);
  const fname = pdfCleanName(`ريسيبي_${r.code}_${r.name}`, 'recipe.pdf');
  const w = (typeof cfpIsMobile === 'function' && cfpIsMobile()) ? null : window.open('', '_blank');
  if (!w) { openDocPreview(html, `ريسيبي ${r.code} — ${r.name}`, fname); return; }
  w.document.open(); w.document.write(html); w.document.close();
  setTimeout(() => { try { w.print(); } catch (e) {} }, 850);
};

// ===== تصدير ريسيبي مفرد لـ PDF (صفحة A4 واحدة + كل المكونات + التصنيف القياسي + الملحقات) =====
window.exportRecipePDF = async function(id) {
  const r = STATE.recipes.recipes.find(x => x.id === id);
  if (!r) { toast('الريسيبي مش موجود', 'danger'); return; }
  const html = window.buildRecipePDFHTML(id, STATE.qty || 100);
  await downloadPDFFromHTML(html, pdfCleanName(`ريسيبي_${r.code}_${r.name}`, 'recipe.pdf'));
};

// ===== تصدير ريسيبي مفرد لـ Excel (A4 واحدة + تصنيف قياسي + معادلات حية + بدون عمود لكل 1 كجم) =====
window.exportRecipeExcel = async function(id) {
  if (typeof ExcelJS === 'undefined') { toast('مكتبة Excel غير محملة بعد', 'danger'); return; }
  const r = STATE.recipes.recipes.find(x => x.id === id);
  if (!r) { toast('الريسيبي مش موجود', 'danger'); return; }
  const q = Number(STATE.qty) > 0 ? Number(STATE.qty) : 100;
  const unit = r.unit || 'كجم';
  const base = collectAllIngredients(r);
  const groups = groupIngredientsCanonically(base);
  const adds = recipeAdditivesFor(r);
  const wb = new ExcelJS.Workbook();
  wb.title = `ريسيبي ${r.code || ''} — ${r.name || ''}`;
  const ws = wb.addWorksheet(decTruncSheetName(`${r.code || 'R'}_${r.name || ''}`, 'ريسيبي'));
  buildStyledRecipeSheet(ws, r, groups, adds, [], q, unit);
  const xlsName = xlsxCleanName(`ريسيبي_${r.code}_${r.name}`, 'recipe.xlsx');
  if (await decDownloadWorkbook(wb, xlsName)) toast('✅ تم تصدير الـ Excel (صفحة A4 واحدة منظّمة)', 'success');
};

function buildStyledRecipeSheet(ws, r, groups, adds, ords, refQty, unit) {
  const hasOrds = Array.isArray(ords) && ords.length > 0;
  const baseCols = hasOrds ? 5 : 5;
  const ncols = baseCols + (hasOrds ? ords.length : 0);
  const q = Number(refQty) > 0 ? Number(refQty) : 100;
  const baseMode = isBaseQtyMode(r);
  const widths = [6, 32, 18, 13, 14].concat(hasOrds ? ords.map(() => 18) : []);
  ws.columns = widths.map(w => ({ width: w }));
  const bdr = decThinBorder();
  const solid = hex => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + hex } });
  const fnt = (sz, bld, col) => ({ name: 'Segoe UI', size: sz || 10, bold: !!bld, color: { argb: 'FF' + (col || '1F1612') } });
  const aln = (h, v, wrap) => ({ horizontal: h || 'center', vertical: v || 'middle', wrapText: wrap !== false, readingOrder: 'rightToLeft' });

  let rr = 1;
  // Banner Title
  ws.mergeCells(rr, 1, rr, ncols);
  const tCell = ws.getCell(rr, 1);
  tCell.value = `🍫 جاناشتي بلس  |  تركيبة ${r.code || ''} — ${r.name || ''}`;
  tCell.font = fnt(13, true, 'FFFFFF'); tCell.fill = solid(DEC_XL.title); tCell.alignment = aln('right');
  tCell.border = { bottom: { style: 'medium', color: { argb: 'FF' + DEC_XL.gold } } };
  ws.getRow(rr).height = 28; rr++;

  // Metadata Subtitle
  ws.mergeCells(rr, 1, rr, ncols);
  const sCell = ws.getCell(rr, 1);
  const totIngCount = groups.reduce((s, g) => s + g.items.length, 0);
  sCell.value = `النوع: ${r.type || '—'}  •  الفئة: ${r.category || '—'}  •  الوحدة: ${unit}  •  المكونات: ${totIngCount}${adds.length ? ' + ملحقات: ' + adds.length : ''}${baseMode ? '  •  نظام الأساس 100%+' : ''}`;
  sCell.font = fnt(9.5, true, '4A2E21'); sCell.fill = solid(DEC_XL.soft); sCell.alignment = aln('right');
  sCell.border = bdr;
  ws.getRow(rr).height = 20; rr++;

  // Reference Qty cell row (live editable formula input!)
  ws.getCell(rr, 1).value = 'المرجع'; ws.getCell(rr, 1).font = fnt(9, true, '4A2E21'); ws.getCell(rr, 1).fill = solid(DEC_XL.total); ws.getCell(rr, 1).alignment = aln('center'); ws.getCell(rr, 1).border = bdr;
  ws.mergeCells(rr, 2, rr, 3);
  ws.getCell(rr, 2).value = `كمية المرجع (${unit}) — غيّر الرقم يتحدّث الجدول`; ws.getCell(rr, 2).font = fnt(9, true, '6B5E56'); ws.getCell(rr, 2).fill = solid(DEC_XL.soft); ws.getCell(rr, 2).alignment = aln('right'); ws.getCell(rr, 2).border = bdr;
  ws.getCell(rr, 4).value = q; ws.getCell(rr, 4).numFmt = '#,##0.000'; ws.getCell(rr, 4).font = fnt(10, true, '1D4ED8'); ws.getCell(rr, 4).fill = solid('EEF4FF'); ws.getCell(rr, 4).alignment = aln('center'); ws.getCell(rr, 4).border = bdr;
  const qtyRef = `$D$${rr}`;
  ws.getCell(rr, 5).value = unit; ws.getCell(rr, 5).font = fnt(9.5, true, '4A2E21'); ws.getCell(rr, 5).fill = solid(DEC_XL.soft); ws.getCell(rr, 5).alignment = aln('center'); ws.getCell(rr, 5).border = bdr;
  if (hasOrds) {
    ords.forEach((o, oi) => {
      const c = ws.getCell(rr, 6 + oi);
      c.value = Number(o.quantity) || 0; c.numFmt = '#,##0.000';
      c.font = fnt(10, true, '1D4ED8'); c.fill = solid('EEF4FF'); c.alignment = aln('center'); c.border = bdr;
    });
  }
  const refRow = rr;
  ws.getRow(rr).height = 20; rr++;

  // Table Headers
  const hdrRow = rr;
  const hdrs = ['#', 'المكوّن', 'نسبة التركيبة %', 'النسبة الفعلية %', hasOrds ? 'المرجع (' + unit + ')' : `لكل مرجع (${unit})`];
  if (hasOrds) ords.forEach(o => hdrs.push(`#${o.number} (${String(o.date || '').slice(5)})`));
  hdrs.forEach((h, i) => {
    const c = ws.getCell(hdrRow, i + 1);
    c.value = h; c.font = fnt(10, true, 'FFFFFF'); c.fill = solid(DEC_XL.head); c.alignment = aln('center');
    c.border = { top: { style: 'thin', color: { argb: 'FF2B1B14' } }, bottom: { style: 'medium', color: { argb: 'FF' + DEC_XL.gold } }, left: { style: 'thin', color: { argb: 'FF5C3D2E' } }, right: { style: 'thin', color: { argb: 'FF5C3D2E' } } };
  });
  ws.getRow(hdrRow).height = 28; rr++;

  // Track ingredient rows for exact SUM formulas
  const dataRowNums = [];
  const totalBasePctVal = groups.reduce((s, g) => s + g.sumPct, 0);
  const baseTotalRowEst = (() => {
    let rCnt = hdrRow + 1;
    groups.forEach(g => { rCnt += 1 + g.items.length; });
    return rCnt;
  })();

  let seq = 0;
  groups.forEach(grp => {
    const g = grp.group;
    ws.mergeCells(rr, 1, rr, ncols);
    const gc = ws.getCell(rr, 1);
    gc.value = `${g.ico} ${g.order}. ${g.label} (${grp.items.length}) — ${fmt(grp.sumPct, 2)}%`;
    gc.font = fnt(9.5, true, g.text.replace('#', ''));
    gc.fill = solid(g.bg.replace('#', ''));
    gc.alignment = aln('right');
    gc.border = { right: { style: 'medium', color: { argb: 'FF' + g.color.replace('#', '') } }, top: { style: 'thin', color: { argb: 'FFD5C8B7' } }, bottom: { style: 'thin', color: { argb: 'FFD5C8B7' } }, left: { style: 'thin', color: { argb: 'FFD5C8B7' } } };
    ws.getRow(rr).height = 18; rr++;

    grp.items.forEach((it, ii) => {
      seq++;
      dataRowNums.push(rr);
      const pDec = (Number(it.percentage) || 0) / 100;
      const zebra = ii % 2 === 1;
      const c1 = ws.getCell(rr, 1); c1.value = seq; c1.font = fnt(9.5, false, '6B5E56'); c1.alignment = aln('center');
      const c2 = ws.getCell(rr, 2); c2.value = it.name; c2.font = fnt(10, true, '1F1612'); c2.alignment = aln('right');
      const c3 = ws.getCell(rr, 3); c3.value = pDec; c3.numFmt = pDec > 0 && pDec < 0.001 ? '0.0000%' : '0.00%'; c3.font = fnt(10, false, '1F1612'); c3.alignment = aln('center');
      const c4 = ws.getCell(rr, 4); c4.value = { formula: `IF(C$${baseTotalRowEst}>0,C${rr}/C$${baseTotalRowEst},0)`, result: totalBasePctVal > 0 ? (it.percentage / totalBasePctVal) : 0 }; c4.numFmt = '0.00%'; c4.font = fnt(10, true, '4A2E21'); c4.alignment = aln('center');
      const c5 = ws.getCell(rr, 5); c5.value = { formula: `C${rr}*${qtyRef}`, result: +(pDec * q).toFixed(4) }; c5.numFmt = '#,##0.000'; c5.font = fnt(10, true, '1F1612'); c5.alignment = aln('center');
      for (let col = 1; col <= 5; col++) {
        const cc = ws.getCell(rr, col);
        if (zebra) cc.fill = solid(DEC_XL.band);
        cc.border = bdr;
      }
      if (hasOrds) {
        ords.forEach((o, oi) => {
          const colIdx = 6 + oi;
          const colLet = ws.getColumn(colIdx).letter;
          const ov = o.actualOverrides || {};
          const hasOv = Object.prototype.hasOwnProperty.call(ov, it.name);
          const cc = ws.getCell(rr, colIdx);
          if (hasOv) {
            cc.value = Number(ov[it.name]) || 0;
            cc.fill = solid(DEC_XL.actual);
            cc.font = fnt(10, true, '92400E');
          } else {
            cc.value = { formula: `C${rr}*${colLet}$${refRow}`, result: +(pDec * (Number(o.quantity) || 0)).toFixed(4) };
            if (zebra) cc.fill = solid(DEC_XL.band);
            cc.font = fnt(10, false, '1F1612');
          }
          cc.numFmt = '#,##0.000'; cc.alignment = aln('center'); cc.border = bdr;
        });
      }
      ws.getRow(rr).height = 17.5; rr++;
    });
  });

  // Base Total row (with LIVE SUM formulas!)
  const sumExpr = colLet => dataRowNums.length ? dataRowNums.map(rn => `${colLet}${rn}`).join('+') : '0';
  const btRow = rr;
  ws.mergeCells(btRow, 1, btRow, 2);
  const btl = ws.getCell(btRow, 1); btl.value = `إجمالي المكونات الأساسية (${seq} مكون)`; btl.font = fnt(10.5, true, '2B1B14'); btl.alignment = aln('right');
  const btc = ws.getCell(btRow, 3); btc.value = { formula: sumExpr('C'), result: totalBasePctVal / 100 }; btc.numFmt = '0.00%'; btc.font = fnt(10.5, true, '2B1B14'); btc.alignment = aln('center');
  const btd = ws.getCell(btRow, 4); btd.value = { formula: sumExpr('D'), result: 1 }; btd.numFmt = '0.00%'; btd.font = fnt(10.5, true, '137333'); btd.alignment = aln('center');
  const bte = ws.getCell(btRow, 5); bte.value = { formula: sumExpr('E'), result: (totalBasePctVal / 100) * q }; bte.numFmt = '#,##0.000'; bte.font = fnt(10.5, true, '2B1B14'); bte.alignment = aln('center');
  for (let col = 1; col <= 5; col++) {
    const cc = ws.getCell(btRow, col);
    cc.fill = solid(col === 4 ? 'E6F4EA' : DEC_XL.total);
    cc.border = { top: { style: 'thin', color: { argb: 'FF4A2E21' } }, bottom: { style: 'double', color: { argb: 'FF2B1B14' } }, left: { style: 'thin', color: { argb: 'FFDFD5C9' } }, right: { style: 'thin', color: { argb: 'FFDFD5C9' } } };
  }
  if (hasOrds) {
    ords.forEach((o, oi) => {
      const colIdx = 6 + oi; const colLet = ws.getColumn(colIdx).letter;
      const cc = ws.getCell(btRow, colIdx);
      cc.value = { formula: sumExpr(colLet), result: (totalBasePctVal / 100) * (Number(o.quantity) || 0) };
      cc.numFmt = '#,##0.000'; cc.font = fnt(10.5, true, '2B1B14'); cc.fill = solid(DEC_XL.total); cc.alignment = aln('center');
      cc.border = { top: { style: 'thin', color: { argb: 'FF4A2E21' } }, bottom: { style: 'double', color: { argb: 'FF2B1B14' } }, left: { style: 'thin', color: { argb: 'FFDFD5C9' } }, right: { style: 'thin', color: { argb: 'FFDFD5C9' } } };
    });
  }
  ws.getRow(btRow).height = 21; rr++;

  // Auto-applied Additives section
  if (adds.length) {
    rr++;
    ws.mergeCells(rr, 1, rr, ncols);
    const ah = ws.getCell(rr, 1); ah.value = '⚗️ الملحقات التلقائية (إضافية على 100% — لا تُغيّر نسب التركيبة الأساسية)';
    ah.font = fnt(10, true, 'FFFFFF'); ah.fill = solid('0F4C4A'); ah.alignment = aln('right');
    ah.border = { right: { style: 'medium', color: { argb: 'FF14B8A6' } } };
    ws.getRow(rr).height = 20; rr++;
    const addRows = [];
    adds.forEach((a, ai) => {
      addRows.push(rr);
      const apct = (a.unit === '%' ? (Number(a.value) || 0) : (a.unit === 'جرام/كجم' ? (Number(a.value) || 0) / 10 : 0)) / 100;
      ws.getCell(rr, 1).value = ai + 1; ws.getCell(rr, 1).font = fnt(9.5, false, '6B5E56'); ws.getCell(rr, 1).alignment = aln('center');
      ws.getCell(rr, 2).value = `${a.name} (ملحق تلقائي)`; ws.getCell(rr, 2).font = fnt(10, true, '0F4C4A'); ws.getCell(rr, 2).alignment = aln('right');
      ws.getCell(rr, 3).value = apct; ws.getCell(rr, 3).numFmt = '0.000%'; ws.getCell(rr, 3).font = fnt(10, false, '0F4C4A'); ws.getCell(rr, 3).alignment = aln('center');
      ws.getCell(rr, 4).value = `${a.value} ${a.unit}`; ws.getCell(rr, 4).font = fnt(9, true, '6B5E56'); ws.getCell(rr, 4).alignment = aln('center');
      ws.getCell(rr, 5).value = { formula: `C${rr}*${qtyRef}`, result: +(apct * q).toFixed(4) }; ws.getCell(rr, 5).numFmt = '#,##0.000'; ws.getCell(rr, 5).font = fnt(10, true, '0F4C4A'); ws.getCell(rr, 5).alignment = aln('center');
      for (let col = 1; col <= 5; col++) { ws.getCell(rr, col).fill = solid('EDF7F6'); ws.getCell(rr, col).border = bdr; }
      if (hasOrds) {
        ords.forEach((o, oi) => {
          const colIdx = 6 + oi; const colLet = ws.getColumn(colIdx).letter;
          const cc = ws.getCell(rr, colIdx);
          cc.value = { formula: `C${rr}*${colLet}$${refRow}`, result: +(apct * (Number(o.quantity) || 0)).toFixed(4) };
          cc.numFmt = '#,##0.000'; cc.font = fnt(10, false, '0F4C4A'); cc.fill = solid('EDF7F6'); cc.alignment = aln('center'); cc.border = bdr;
        });
      }
      ws.getRow(rr).height = 17.5; rr++;
    });
    const addSum = colLet => addRows.map(rn => `${colLet}${rn}`).join('+');
    ws.mergeCells(rr, 1, rr, 2);
    ws.getCell(rr, 1).value = 'الإجمالي الكلي (أساسي + ملحقات)'; ws.getCell(rr, 1).font = fnt(10.5, true, '2B1B14'); ws.getCell(rr, 1).alignment = aln('right');
    ws.getCell(rr, 3).value = { formula: `C${btRow}+(${addSum('C')})` }; ws.getCell(rr, 3).numFmt = '0.000%'; ws.getCell(rr, 3).font = fnt(10.5, true, '2B1B14'); ws.getCell(rr, 3).alignment = aln('center');
    ws.getCell(rr, 4).value = '';
    ws.getCell(rr, 5).value = { formula: `E${btRow}+(${addSum('E')})` }; ws.getCell(rr, 5).numFmt = '#,##0.000'; ws.getCell(rr, 5).font = fnt(10.5, true, '2B1B14'); ws.getCell(rr, 5).alignment = aln('center');
    for (let col = 1; col <= 5; col++) { ws.getCell(rr, col).fill = solid(DEC_XL.total); ws.getCell(rr, col).border = bdr; }
    if (hasOrds) {
      ords.forEach((o, oi) => {
        const colIdx = 6 + oi; const colLet = ws.getColumn(colIdx).letter;
        const cc = ws.getCell(rr, colIdx);
        cc.value = { formula: `${colLet}${btRow}+(${addSum(colLet)})` };
        cc.numFmt = '#,##0.000'; cc.font = fnt(10.5, true, '2B1B14'); cc.fill = solid(DEC_XL.total); cc.alignment = aln('center'); cc.border = bdr;
      });
    }
    ws.getRow(rr).height = 20; rr++;
  }

  // Notes & Actual Conche summary
  rr++;
  if (r.notes) {
    ws.mergeCells(rr, 1, rr, ncols);
    const nc = ws.getCell(rr, 1); nc.value = `📝 ملاحظات التركيبة: ${r.notes}`;
    nc.font = fnt(9, false, '2B1B14'); nc.fill = solid(DEC_XL.soft); nc.alignment = aln('right'); nc.border = bdr;
    ws.getRow(rr).height = Math.max(24, Math.ceil(String(r.notes).length / 90) * 14 + 8); rr++;
  }
  const konshTxt = hasOrds ? ords.filter(o => (o.konshActual || '').trim()).map(o => `#${o.number}: ${o.konshActual}`).join('\n') : '';
  if (konshTxt) {
    ws.mergeCells(rr, 1, rr, ncols);
    const kc = ws.getCell(rr, 1); kc.value = `⚗️ الموضوع فعليًا في الكونش (لا يغيّر الريسيبي الأساسية):\n${konshTxt}`;
    kc.font = fnt(9, true, '92400E'); kc.fill = solid(DEC_XL.actual); kc.alignment = aln('right');
    kc.border = { right: { style: 'medium', color: { argb: 'FFD97706' } }, top: { style: 'thin', color: { argb: 'FFD97706' } }, bottom: { style: 'thin', color: { argb: 'FFD97706' } }, left: { style: 'thin', color: { argb: 'FFD97706' } } };
    ws.getRow(rr).height = Math.max(26, konshTxt.split('\n').length * 16 + 10); rr++;
  }

  // Signature Strip
  rr++;
  ws.mergeCells(rr, 1, rr, 2); ws.getCell(rr, 1).value = 'إعداد (R&D / التطوير): ________________';
  ws.mergeCells(rr, 3, rr, 4); ws.getCell(rr, 3).value = 'اعتماد الإنتاج: ________________';
  if (ncols >= 5) { ws.mergeCells(rr, 5, rr, ncols); ws.getCell(rr, 5).value = 'اعتماد الجودة: ________________'; }
  for (let col = 1; col <= ncols; col++) { const c = ws.getCell(rr, col); c.font = fnt(9, true, '4A2E21'); c.alignment = aln('center'); }
  ws.getRow(rr).height = 20;

  ws.views = [{ rightToLeft: true, showGridLines: true }];
  ws.pageSetup = { paperSize: 9, orientation: ncols >= 7 ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 1, horizontalCentered: true };
  ws.pageSetUpPr = { fitToPage: true };
  ws.pageMargins = { left: 0.25, right: 0.25, top: 0.3, bottom: 0.3, header: 0.1, footer: 0.1 };
  try { ws.oddFooter.center.text = `Ganachti Plus • ${r.code || ''} • صفحة &P من &N`; } catch (e) {}
}

// ===== تصدير كل الريسيبيهات لـ Excel (تنسيق Cocoa & Espresso + تصنيف قياسي + شيت 1×1 A4 لكل ريسيبي) =====
window.exportAllRecipesExcel = async function() {
  if (typeof ExcelJS === 'undefined') { toast('مكتبة Excel غير محملة بعد', 'danger'); return; }
  const recipes = (STATE.recipes.recipes || []).slice().sort((a, b) => String(a.code).localeCompare(String(b.code), 'ar'));
  if (!recipes.length) { toast('مفيش ريسيبيهات للتصدير', 'warning'); return; }
  const orders = (STATE.orders.orders || []).slice().sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  const pct = i => Number(i.percentage ?? i.pct) || 0;
  const stamp = new Date().toLocaleString('ar-EG-u-nu-latn');
  const wb = new ExcelJS.Workbook();
  wb.title = 'تركيبات جاناشتي بلس — كل ريسيبي في شيت';
  const sumHeaders = ['الكود', 'اسم التركيبة', 'النوع', 'الفئة', 'الوحدة', 'مكونات', 'ملحقات', 'أساسي %', 'إجمالي مع الملحقات %', 'آخر تعديل'];
  const sumRows = recipes.map(r => {
    const base = collectAllIngredients(r);
    const addsList = additivesAsIngredients(recipeAdditivesFor(r));
    const bt = base.reduce((a, i) => a + pct(i), 0);
    const at = addsList.reduce((a, i) => a + pct(i), 0);
    return [r.code || '', r.name || '', r.type || '—', r.category || '—', r.unit || 'كجم', base.length, addsList.length, Number(bt.toFixed(2)), Number((bt + at).toFixed(3)), r.updated_at ? String(r.updated_at).slice(0, 10) : ''];
  });
  decSheet(wb, 'الملخص', {
    title: '🍫 جاناشتي بلس — فهرس التركيبات القياسية (كل ريسيبي في شيت A4 مستقل)',
    subtitle: `تاريخ التصدير: ${stamp}  |  عدد التركيبات: ${recipes.length}  |  الريسيبي الأساسية ثابتة ومصنّفة قياسيًا`,
    headers: sumHeaders, rows: sumRows, widths: [9, 34, 11, 13, 8, 9, 9, 11, 17, 12], landscape: true, fitHeight: 0
  });
  recipes.forEach((r, ri) => {
    const base = collectAllIngredients(r);
    const groups = groupIngredientsCanonically(base);
    const adds = recipeAdditivesFor(r);
    const ords = orders.filter(o => o.recipe_id === r.id || o.code === r.code);
    const ws = wb.addWorksheet(decTruncSheetName(`${r.code || ('R' + ri)}_${r.name || ''}`, 'R' + ri));
    buildStyledRecipeSheet(ws, r, groups, adds, ords, 100, r.unit || 'كجم');
  });
  if (await decDownloadWorkbook(wb, `تركيبات_جاناشتي_بلس_${new Date().toISOString().slice(0, 10)}.xlsx`)) toast(`✅ تم تصدير ${recipes.length} ريسيبي — كل ريسيبي في شيت A4 مصنّف قياسيًا`, 'success');
};

// ===== تصدير كل التركيبات PDF: ملف واحد شامل =====
// ================= PRO SYSTEM v8: واجهة مركز الاحتراف =================
function proBadge(text, bg) { return '<span class="pro-badge" style="background:' + (bg || 'var(--primary)') + '">' + esc(text) + '</span>'; }
function proExpiryBadge(dateStr, remaining) {
  const rem = Number(remaining) || 0;
  if (!(rem > 0)) return proBadge('مستهلك', '#6B7280');
  if (!dateStr) return proBadge('بدون صلاحية', '#D97706');
  const today = proToday();
  if (dateStr < today) return proBadge('منتهي ' + dateStr, '#DC2626');
  if (dateStr <= proAddDays(today, Number(ensureProDb().settings.expiryAlertDays) || 30)) return proBadge('يقرب ينتهي ' + dateStr, '#D97706');
  return proBadge('صالح حتى ' + dateStr, '#059669');
}
function proMatches(q, obj) {
  if (!q) return true;
  const hay = Object.values(obj || {}).join(' ').toLowerCase();
  return hay.includes(q);
}
function renderPro() {
  const view = document.getElementById('proView'); if (!view) return;
  ensureProDb(); updateUserChip();
  const db = STATE.proDb;
  const q = ((document.getElementById('proSearch')?.value || '') + '').trim().toLowerCase();
  let status = { materials: [] };
  try { status = computeInventoryStatus(); } catch (e) {}
  const stockVal = status.materials.reduce((s, m) => s + (m.isUnmapped ? 0 : Math.max(0, Number(m.remaining) || 0) * (Number(m.price) > 0 ? convertQtyForPrice(1, m.unit) * Number(m.price) : 0)), 0);
  const missingPriceCount = status.materials.filter(m => !m.isUnmapped && (Number(m.remaining) || 0) > 0 && !(Number(m.price) > 0)).length;
  const negative = status.materials.filter(m => !m.isUnmapped && (Number(m.remaining) || 0) < -1e-9);
  const today = proToday(); const alertDate = proAddDays(today, Number(db.settings.expiryAlertDays) || 30);
  const expiredLots = db.lots.filter(l => (Number(l.qtyRemaining) || 0) > 0 && l.expiryDate && l.expiryDate < today);
  const nearLots = db.lots.filter(l => (Number(l.qtyRemaining) || 0) > 0 && l.expiryDate && l.expiryDate >= today && l.expiryDate <= alertDate);
  const orders = STATE.orders.orders || [];
  const activeOrders = orders.filter(o => o.status === 'قيد التنفيذ').length;
  const doneOrders = orders.filter(o => o.status === 'منجز').length;
  const validBatches = db.batches.filter(b => b.status !== 'ملغي');
  const sumPlanned = validBatches.reduce((s, b) => s + (Number(b.totals && b.totals.planned) || 0), 0);
  const sumActual = validBatches.reduce((s, b) => s + (Number(b.totals && b.totals.actual) || 0), 0);
  const sumWaste = validBatches.reduce((s, b) => s + (Number(b.wasteKg) || 0), 0);
  const sumProduced = validBatches.reduce((s, b) => s + (Number(b.producedKg) || 0), 0);
  const avgVariance = sumPlanned > 0 ? (sumActual - sumPlanned) / sumPlanned * 100 : 0;
  const avgWaste = sumProduced > 0 ? sumWaste / sumProduced * 100 : 0;
  const finishedJars = db.finished.filter(f => f.status !== 'ملغي' && f.status !== 'محجوز').reduce((s, f) => s + (Number(f.qtyRemainingJars) || 0), 0);
  const dangerAlerts = negative.length + expiredLots.length;
  const bPro = document.getElementById('bPro');
  if (bPro) { bPro.textContent = dangerAlerts || (expiredLots.length + nearLots.length); bPro.style.background = dangerAlerts ? 'var(--danger)' : ''; }
  const u = currentUser();
  const permBtn = (action, label, onclick, cls) => canDo(action)
    ? '<button class="btn ' + (cls || 'ghost') + ' sm" onclick="' + onclick + '">' + label + '</button>'
    : '<button class="btn ' + (cls || 'ghost') + ' sm" disabled title="صلاحيتك الحالية لا تسمح بهذا الإجراء">' + label + '</button>';
  view.innerHTML = `
    <div class="pro-card" style="margin-bottom:14px;">
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
        <div style="flex:1;min-width:220px;">
          <div style="font-weight:900;font-size:15px;">👤 ${esc(u ? u.name : '—')} <span style="color:var(--text-3);font-weight:700;font-size:12px;">(${esc(userRoleLabel(u && u.role))})</span></div>
          <div style="font-size:12px;color:var(--text-3);margin-top:3px;">قاعدة البيانات الداخلية: <strong dir="ltr">factory_pro_db.json</strong> • Schema v${esc(db.schema)} • لوتات ${db.lots.length} • حركات ${db.movements.length} • تشغيلات ${validBatches.length} • تدقيق ${db.audit.length}</div>
          <div style="font-size:12px;color:var(--text-3);">المخزون = الجرد الأساسي + الاستلام والتسويات بعد تاريخ الجرد − استهلاك الأوامر (الفعلي للتشغيلات المنفذة، والنظري للي لسه ما تنفذتش).</div>
        </div>
        ${proBadge('أسعار ناقصة: ' + missingPriceCount, missingPriceCount ? '#D97706' : '#059669')}
        ${proBadge('سالب: ' + negative.length, negative.length ? '#DC2626' : '#059669')}
        ${proBadge('منتهي: ' + expiredLots.length, expiredLots.length ? '#DC2626' : '#059669')}
      </div>
    </div>
    <div class="pro-kpis">
      <div class="pro-kpi"><div class="lbl">قيمة المخزون المتاح</div><div class="val">${formatMoney(stockVal)}</div></div>
      <div class="pro-kpi"><div class="lbl">أوامر نشطة / منجزة</div><div class="val">${activeOrders} / ${doneOrders}</div></div>
      <div class="pro-kpi"><div class="lbl">متوسط فرق التشغيلات</div><div class="val" style="color:${Math.abs(avgVariance) > 10 ? 'var(--danger)' : 'var(--text)'};">${validBatches.length ? fmt(avgVariance, 1) + '%' : '—'}</div></div>
      <div class="pro-kpi"><div class="lbl">متوسط الهالك</div><div class="val" style="color:${avgWaste > 5 ? 'var(--danger)' : 'var(--text)'};">${validBatches.length ? fmt(avgWaste, 1) + '%' : '—'}</div></div>
      <div class="pro-kpi"><div class="lbl">منتج نهائي متاح (برطمان)</div><div class="val">${fmt(finishedJars, 0)}</div></div>
      <div class="pro-kpi"><div class="lbl">لوتات متاحة</div><div class="val">${db.lots.filter(l => (Number(l.qtyRemaining) || 0) > 0).length}</div></div>
    </div>
    <div class="pro-card" style="margin-bottom:12px;">
      <div style="font-weight:800;font-size:13px;margin-bottom:8px;">💾 صحة التخزين والنسخ الاحتياطي</div>
      ${(() => { const u = storageUsage(); const pct = Math.min(100, Math.round(u.bytes / 5242880 * 1000) / 10); const lh = _saveHealth || { files: {} }; const lastOk = Object.values(lh.files || {}).map(f => f.lastOkAt).filter(Boolean).sort().pop(); const failedFiles = Object.entries(lh.files || {}).filter(([, f]) => f.lastError).map(([n]) => n); return '<div style="font-size:12px;line-height:1.9;">مساحة البيانات: <strong>' + (u.bytes / 1048576).toFixed(2) + ' MB</strong> من ~5 MB (' + pct + '%)' + (pct >= 80 ? ' <span style="color:var(--danger);font-weight:900;">⚠️ قربت تمتلئ — اعمل نسخة احتياطية</span>' : '') + '<br>آخر حفظ ناجح: <strong>' + esc(lastOk || '—') + '</strong> • آخر نسخة احتياطية: <strong>' + esc(lh.lastBackupAt || '—') + '</strong><br>فشل حفظ (الكل): <strong>' + (lh.failures || 0) + '</strong> • الجلسة دي: <strong>' + (_sessionFailures || 0) + '</strong>' + (failedFiles.length ? '<br>ملفات عليها أخطاء: <strong>' + esc(failedFiles.join(', ')) + '</strong>' : '') + '</div><div style="height:8px;background:var(--bg-3);border-radius:99px;margin-top:6px;overflow:hidden;"><div style="height:100%;width:' + pct + '%;background:' + (pct >= 80 ? 'var(--danger)' : (pct >= 50 ? 'var(--warning)' : 'var(--success)')) + ';"></div></div>'; })()}
    </div>
    <div class="pro-card" style="margin-bottom:12px;">
      <div style="font-weight:800;font-size:13px;margin-bottom:8px;">☁️ المزامنة السحابية — نفس حساب جوجل على اللاب والفون</div>
      <div class="pro-actions" style="margin:0;">
        <button class="btn ghost sm" onclick="cloudSignIn()">☁️ دخول جوجل</button>
        <button class="btn primary sm" onclick="cloudBackupNow()">☁️ رفع للسحابة</button>
        <button class="btn ghost sm" onclick="cloudRestoreNow()">☁️ استرجاع من السحابة</button>
        <button class="btn ghost sm" onclick="cloudResetAuth()" title="يمسح إعداد الدخول القديم ويستخدم Client ID الافتراضي">🔧 إعادة ضبط الدخول</button>
        <span data-cloud-status style="font-size:11.5px;color:var(--text-3);align-self:center;">Cloud: غير مفعّلة</span>
      </div>
    </div>
    <div class="pro-actions">
      ${permBtn('receipt.create', '📥 استلام خامة', 'openReceiptModal()', 'primary')}
      ${permBtn('adjustment.create', '⚖️ تسوية / هالك / مرتجع', 'openAdjustmentModal()')}
      ${permBtn('batch.execute', '🧪 تنفيذ تشغيلة لأمر', 'openBatchChooser()', 'primary')}
      ${permBtn('integrity.view', '🔍 فحص السلامة الشامل', 'openIntegrityReport()')}
      <button class="btn ghost sm" onclick="openTraceability()" title="تتبع أي لوت من المورد لحد العميل">🔎 تتبع لوت / استدعاء</button>
      ${permBtn('backup.export', '💾 نسخ احتياطي كامل', 'createBackup()')}
      ${permBtn('backup.export', '🗓️ نسخة تلقائية الآن', 'autoBackupNow()')}
      ${permBtn('backup.export', '⬇️ تصدير نسخة JSON', 'downloadBackupJSON()')}
      ${permBtn('backup.restore', '⬆️ استعادة نسخة', "document.getElementById('proRestoreFile')?.click()")}
      ${permBtn('inventory.import', '↩️ استرجاع قبل الاستيراد', 'restorePreImportPrompt()')}
      ${permBtn('admin.users', '👥 إدارة المستخدمين', 'openUserManager()')}
      <button class="btn ghost sm" onclick="openSwitchUser()">🔁 تبديل المستخدم</button>
      ${permBtn('inventory.edit', '🔀 دمج الخامات المكررة', 'openMergeDuplicates()')}
      ${permBtn('finished.dispatch', '🚚 تشغيلات المنتج النهائي بالأسفل', "document.getElementById('proFinishedTitle')?.scrollIntoView({behavior:'smooth'})" )}
    </div>
    <div class="pro-sec-title">📤 مركز التصدير — كل بيانات البرنامج (Excel / PDF)</div>
    <div class="pro-actions" style="margin-bottom:14px;">
      ${permBtn('backup.export', '📊 الريسيبيهات Excel', 'exportAllRecipesExcel()', 'primary')}
      ${permBtn('backup.export', '📄 الريسيبيهات PDF', 'exportAllRecipesPDF()')}
      ${permBtn('backup.export', '📊 الأوامر Excel', 'exportAllOrdersExcel()')}
      ${permBtn('backup.export', '📄 الأوامر PDF', 'exportAllOrdersPDF()')}
      ${permBtn('backup.export', '📊 المخزون Excel', 'exportInventoryExcel()')}
      ${permBtn('backup.export', '📄 المخزون PDF', 'exportInventoryPDF()')}
      ${permBtn('backup.export', '📊 التشغيلات Excel', 'exportBatchesExcel()')}
      ${permBtn('backup.export', '📄 التشغيلات PDF', 'exportBatchesPDF()')}
      ${permBtn('backup.export', '🏁 المخزون التام Excel', 'exportFinishedExcel()')}
      ${permBtn('backup.export', '🫙 الوسيط Excel', 'exportWipExcel()')}
      ${permBtn('backup.export', '🖨️ التام PDF', 'exportFinishedPDF()')}
      ${permBtn('backup.export', '🖨️ الوسيط PDF', 'exportWipPDF()')}
      ${permBtn('backup.export', '🖨️ المبيعات PDF', 'exportSalesPDF()')}
      ${permBtn('inventory.import', '📥 استيراد شهري (إكسيل)', 'openMonthlyImport()')}
            ${permBtn('material.link', '🔗 خامات مش مربوطة', 'openMaterialQueue()')}
      <button class="btn accent sm" onclick="document.getElementById('autoImportFile')?.click()" title="استيراد وتحديث تلقائي بدون معاينة — سمّي الملف خامات/وسيط/تام">⚡ استيراد تلقائي</button>
      <input type="file" id="monthlyImportFile" accept=".xlsx,.xls" multiple style="display:none" onchange="handleMonthlyImport(this)">
      <input type="file" id="autoImportFile" accept=".xlsx,.xls,.json" multiple style="display:none" onchange="handleAutoImport(this)">
      <button class="btn ghost sm" onclick="cloudSignIn()" title="مزامنة سحابية بين الفون واللاب">☁️ مزامنة سحابية (جوجل)</button>
      <button class="btn ghost sm" onclick="cloudBackupNow()" title="رفع البيانات للسحابة">☁️ رفع للسحابة</button>
      <button class="btn ghost sm" onclick="cloudRestoreNow()" title="تنزيل أحدث نسخة من السحابة">☁️ استرجاع من السحابة</button>
      <button class="btn ghost sm" onclick="cloudResetAuth()" title="يمسح إعداد الدخول القديم ويستخدم Client ID الافتراضي">🔧 إعادة ضبط الدخول</button>
      <button class="btn ghost sm" onclick="printReportHTML('تقرير جاناشتي بلس','كل البيانات',document.getElementById('proDynamicTables')?.innerHTML||'','report')" title="طباعة/حفظ PDF من المتصفح — دقيقة أكتر على الموبايل">🖨️ طباعة PDF</button>
      <span data-cloud-status style="font-size:11.5px;color:var(--text-3);align-self:center;" id="cloudStatusLbl">Cloud: غير مفعّلة</span>

      ${permBtn('backup.export', '🛒 طلبات العملاء Excel', 'exportSalesExcel()')}
    </div>
    <div class="pro-sec-title">📓 سجل العمل اليومى (أكتوبر — ديسمبر 2026)</div>
    <div id="dailyViewerBody" style="margin-bottom:16px;"></div>
    <div id="proDynamicTables">
      ${proLotsTable(q)}
      ${proMovementsTable(q)}
      ${proBatchesTable(q)}
      ${proFinishedTable(q)}
      ${proShipmentsTable(q)}
      ${proAuditTable(q)}
    </div>`;
  { const _cl = document.getElementById('cloudStatusLbl'); if (_cl) _cl.textContent = 'Cloud: ' + (typeof cloudStatusText === 'function' ? cloudStatusText() : 'غير مفعّلة'); }
  renderDailyViewer();
}
function proTableWrap(title, head, rowsHtml, emptyMsg) {
  return `<h3 class="pro-sec-title">${title}</h3>` + (rowsHtml ? `<div style="overflow:auto;"><table class="pro-table"><thead><tr>${head}</tr></thead><tbody>${rowsHtml}</tbody></table></div>` : `<div class="pro-empty">${emptyMsg}</div>`);
}
function proLotsTable(q) {
  ensureProDb();
  const arr = STATE.proDb.lots.filter(l => proMatches(q, l)).sort((a, b) => {
    const ea = a.expiryDate || '9999-12-31', eb = b.expiryDate || '9999-12-31';
    return ea < eb ? -1 : ea > eb ? 1 : String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
  }).slice(0, 60);
  const th = '<th>اللوت</th><th>الخامة</th><th>المورد / الفاتورة</th><th>الصلاحية</th><th>مستلم</th><th>متبقي</th><th>سعر الوحدة</th><th>المكان</th>';
  const rows = arr.map(l => `<tr><td><strong dir="ltr">${esc(l.code)}</strong>${l.invoiceNo ? '<div style="font-size:10.5px;color:var(--text-3);">فاتورة ' + esc(l.invoiceNo) + '</div>' : ''}</td><td><strong>${esc(l.material)}</strong></td><td>${esc(l.supplier || '—')}</td><td>${proExpiryBadge(l.expiryDate, l.qtyRemaining)}</td><td>${fmt(l.qtyReceived, 3)} ${esc(l.unit)}</td><td><strong style="color:${(Number(l.qtyRemaining) || 0) > 0 ? 'var(--success)' : 'var(--text-3)'};">${fmt(l.qtyRemaining, 3)} ${esc(l.unit)}</strong></td><td>${Number(l.price) > 0 ? formatMoney(l.price) : '—'}</td><td>${esc(l.location || '—')}</td></tr>`).join('');
  return proTableWrap('📦 لوتات الخامات (FEFO — الأقرب للانتهاء بيتصرف الأول)', th, rows, 'لا توجد لوتات بعد. استلم خامة جديدة من زر الاستلام.');
}
function proMovementsTable(q) {
  ensureProDb();
  const arr = STATE.proDb.movements.filter(m => proMatches(q, m)).slice(-40).reverse();
  const th = '<th>التاريخ</th><th>النوع</th><th>الخامة</th><th>الكمية</th><th>المرجع</th><th>السبب</th><th>بواسطة</th>';
  const rows = arr.map(m => `<tr><td dir="ltr">${esc(m.date || '')}</td><td>${esc(movementTypeLabel(m.type))}</td><td><strong>${esc(m.material)}</strong></td><td style="color:${(Number(m.qty) || 0) >= 0 ? 'var(--success)' : 'var(--danger)'};font-weight:800;" dir="ltr">${(Number(m.qty) || 0) > 0 ? '+' : ''}${fmt(m.qty, 3)} ${esc(m.unit || '')}</td><td dir="ltr">${esc(m.refCode || m.lotCode || '—')}</td><td>${esc(m.reason || '—')}</td><td>${esc(m.createdBy || '—')}</td></tr>`).join('');
  return proTableWrap('🧾 سجل حركات المخزون', th, rows, 'لا توجد حركات بعد.');
}
function proBatchesTable(q) {
  ensureProDb();
  const arr = STATE.proDb.batches.filter(b => b.status !== 'ملغي' && proMatches(q, b)).slice(-25).reverse();
  const th = '<th>الأمر</th><th>LOT / Batch</th><th>المنتج</th><th>الفعلي</th><th>فرق %</th><th>هالك %</th><th>تكلفة فعلية</th><th>مشغل / ماكينة</th><th>تفاصيل</th>';
  const rows = arr.map(b => {
    const t = b.totals || {}; const unalloc = (b.ingredients || []).reduce((s, i) => s + (Number(i.unallocated) || 0), 0);
    return `<tr><td><strong>#${esc(b.orderNumber)}</strong></td><td dir="ltr">${esc(b.lotCode || '')}<div style="font-size:10.5px;color:var(--text-3);">${esc(b.code || '')}</div></td><td><strong>${esc(b.recipeName || '')}</strong><div style="font-size:10.5px;color:var(--text-3);">${esc(b.date || '')}</div></td><td>${fmt(b.producedKg, 2)} ${esc(b.unit || '')}<div style="font-size:10.5px;color:var(--text-3);">${fmt(b.jarsProduced, 0)} برطمان</div></td><td style="font-weight:800;color:${Math.abs(Number(t.variancePct) || 0) > 10 ? 'var(--danger)' : 'var(--text)'};">${fmt(t.variancePct, 1)}%</td><td style="font-weight:800;color:${(Number(t.wastePct) || 0) > 5 ? 'var(--danger)' : 'var(--text)'};">${fmt(t.wastePct, 1)}%</td><td>${formatMoney(t.actualCost || 0)}${unalloc > 0 ? '<div style="font-size:10.5px;color:var(--warning);">غير ملوّت: ' + fmt(unalloc, 2) + '</div>' : ''}</td><td>${esc(b.operator || '—')}<div style="font-size:10.5px;color:var(--text-3);">${esc(b.machine || '')} ${esc(b.shift || '')}</div></td><td><button class="btn ghost sm" onclick="openBatchDetails('${b.id}')">👁️ عرض</button></td></tr>`;
  }).join('');
  return proTableWrap('🏭 التشغيلات الفعلية المسجلة', th, rows, 'لا توجد تشغيلات فعلية بعد. نفّذ تشغيلة من تفاصيل أي أمر إنتاج.');
}
function proFinishedTable(q) {
  ensureProDb();
  const arr = STATE.proDb.finished.filter(f => f.status !== 'ملغي' && proMatches(q, f)).slice(-40).reverse();
  const th = '<th>الكود</th><th>المنتج</th><th>أمر #</th><th>الصلاحية</th><th>برطمانات متاحة</th><th>الحالة</th><th>إجراء</th>';
  const rows = arr.map(f => {
    const _fb = (STATE.proDb.batches || []).find(x => x.id === f.batchId) || null;
    const _held = f.status === 'محجوز';
    const _blockers = _held ? qcReleaseBlockers(f, _fb) : [];
    const _stCell = esc(f.status || '')
      + (f.expiryClamped ? '<div style="font-size:10.5px;color:var(--warning);">⏰ الصلاحية اتظبطت على حد العائلة</div>' : '')
      + (_held ? '<div style="font-size:10.5px;color:var(--warning);font-weight:700;">🔒 ' + esc(_blockers.length ? _blockers.join('؛ ') : (f.holdReason || 'بانتظار الإفراج')) + '</div>' : '')
      + (f.releasedBy ? '<div style="font-size:10.5px;color:var(--text-3);">أُفرج بواسطة ' + esc(f.releasedBy) + '</div>' : '');
    const _act = _held
      ? `<button class="btn success sm" onclick="releaseFinished('${f.id}')" ${canDo('finished.release') ? '' : 'disabled title="الإفراج للمدير/المهندس فقط"'}>🔓 إفراج</button> <button class="btn ghost sm" onclick="openBatchDetails('${f.batchId}')">👁️ التشغيلة</button>`
      : ((Number(f.qtyRemainingJars) || 0) > 0 && canDo('finished.dispatch') ? `<button class="btn primary sm" onclick="dispatchFinishedPrompt('${f.id}')">🚚 شحن</button>` : '—');
    return `<tr><td><strong dir="ltr">${esc(f.code)}</strong></td><td><strong>${esc(f.product)}</strong><div style="font-size:10.5px;color:var(--text-3);">إنتاج ${esc(f.productionDate || '')} • ${fmt(f.totalKg, 2)} ${esc(f.unit || '')}</div></td><td>#${esc(f.orderNumber || '')}</td><td>${proExpiryBadge(f.expiryDate, f.qtyRemainingJars)}</td><td><strong>${fmt(f.qtyRemainingJars, 0)}</strong> <span style="color:var(--text-3);">/ ${fmt(f.totalJars, 0)}</span></td><td>${_stCell}</td><td>${_act}</td></tr>`;
  }).join('');
  return '<span id="proFinishedTitle"></span>' + proTableWrap('🍫 المنتج النهائي (تشغيلات جاهزة للشحن)', th, rows, 'لا يوجد منتج نهائي بعد. بيظهر تلقائيًا بعد تنفيذ أول تشغيلة فعلية.');
}
function proShipmentsTable(q) {
  ensureProDb();
  const arr = STATE.proDb.shipments.filter(s => proMatches(q, s)).slice(-25).reverse();
  const th = '<th>التاريخ</th><th>التشغيلة</th><th>المنتج</th><th>العميل</th><th>الكمية</th><th>ملاحظات</th>';
  const rows = arr.map(s => `<tr><td dir="ltr">${esc(s.date || '')}</td><td dir="ltr">${esc(s.finishedCode || '')}</td><td>${esc(s.product || '')}</td><td><strong>${esc(s.customer || '—')}</strong></td><td>${fmt(s.qtyJars, 0)} برطمان</td><td>${esc(s.notes || s.vehicle || '—')}</td></tr>`).join('');
  return proTableWrap('🚚 سجل الشحن للعملاء', th, rows, 'لا توجد شحنات مسجلة بعد.');
}
function proAuditTable(q) {
  ensureProDb();
  const arr = STATE.proDb.audit.filter(a => proMatches(q, a)).slice(-40).reverse();
  const th = '<th>الوقت</th><th>المستخدم</th><th>الإجراء</th><th>التفاصيل</th>';
  const rows = arr.map(a => `<tr><td dir="ltr" style="white-space:nowrap;">${esc(String(a.at || a.date || '').replace('T', ' ').slice(0, 19))}</td><td>${esc(a.userName || '—')}<div style="font-size:10.5px;color:var(--text-3);">${esc(userRoleLabel(a.role))}</div></td><td dir="ltr" style="text-align:left;">${esc(a.action)}</td><td>${esc(a.details || '')}</td></tr>`).join('');
  return proTableWrap('🔍 سجل التدقيق (آخر العمليات)', th, rows, 'لا توجد عمليات مسجلة بعد.');
}
function proMaterialOptions(selected) {
  const names = [...new Set(((STATE.inventory && STATE.inventory.materials) || []).map(m => m.name))];
  return names.map(n => '<option value="' + esc(n) + '"' + (n === selected ? ' selected' : '') + '>' + esc(n) + '</option>').join('');
}
function openReceiptModal() {
  if (!requireDo('receipt.create')) return;
  const body = `
    <div class="pro-form-grid">
      <div><label>الخامة *</label><input id="rcMaterial" list="proMats" placeholder="اكتب أو اختر خامة"><datalist id="proMats">${proMaterialOptions()}</datalist></div>
      <div><label>المورد</label><input id="rcSupplier" placeholder="اسم المورد"></div>
      <div><label>رقم فاتورة المورد</label><input id="rcInvoice" placeholder="INV-..."></div>
      <div><label>رقم لوت المورد</label><input id="rcLotCode" placeholder="اختياري — بيتولّد تلقائيًا"></div>
      <div><label>الكمية المستلمة *</label><input id="rcQty" type="number" step="0.001" min="0" placeholder="0"></div>
      <div><label>الوحدة</label><select id="rcUnit"><option>كجم</option><option>جرام</option><option>لتر</option><option>مللتر</option><option>قطعة</option><option>طن</option></select></div>
      <div><label>سعر الوحدة (${esc(proCurrency())})</label><input id="rcPrice" type="number" step="0.01" min="0" placeholder="0"></div>
      <div><label>تاريخ الاستلام</label><input id="rcDate" type="date" value="${proToday()}"></div>
      <div><label>تاريخ الصلاحية</label><input id="rcExpiry" type="date"></div>
      <div><label>مكان التخزين</label><input id="rcLocation" placeholder="مخزن / رف ..."></div>
      <div><label>ملف شهادة التحليل COA (اسم الملف)</label><input id="rcCoa" placeholder="COA-...pdf"></div>
      <div><label>ملاحظات</label><input id="rcNote" placeholder="أي ملاحظة"></div>
    </div>
    <div style="font-size:11.5px;color:var(--text-3);margin-top:10px;">الاستلام بيضيف للرصيد المتاح وبيعمل لوت FEFO منفصل للصلاحية والتتبع، ولو الخامة جديدة بيتعمل لها كارت مخزون تلقائيًا.</div>`;
  openModal('📥 استلام خامة جديدة (GRN)', body, async () => {
    const lot = createReceipt({
      material: document.getElementById('rcMaterial').value, supplier: document.getElementById('rcSupplier').value.trim(),
      invoiceNo: document.getElementById('rcInvoice').value.trim(), code: document.getElementById('rcLotCode').value.trim() || undefined,
      qty: Number(document.getElementById('rcQty').value) || 0, unit: document.getElementById('rcUnit').value,
      price: Number(document.getElementById('rcPrice').value) || 0, date: document.getElementById('rcDate').value || proToday(),
      expiryDate: document.getElementById('rcExpiry').value, location: document.getElementById('rcLocation').value.trim(),
      coa: document.getElementById('rcCoa').value.trim(), note: document.getElementById('rcNote').value.trim(),
    });
    await saveInventory(); await saveProDb();
    await auditLog('inventory.receipt', 'استلام ' + lot.material + ' كمية ' + lot.qtyReceived + ' ' + lot.unit + ' لوت ' + lot.code, { lotId: lot.id });
    renderAll();
    toast('📥 تم الاستلام: ' + lot.code, 'success');
  });
}
function openAdjustmentModal() {
  if (!requireDo('adjustment.create')) return;
  const body = `
    <div class="pro-form-grid">
      <div><label>الخامة *</label><select id="adjMaterial">${proMaterialOptions()}</select></div>
      <div><label>نوع الحركة *</label><select id="adjType"><option value="adjustment">✏️ تسوية جرد (+/-)</option><option value="waste">🗑️ هالك / تالف</option><option value="return">↩️ مرتجع لمخزون صالح</option><option value="correction">🔧 تصحيح يدوي (+/-)</option></select></div>
      <div><label>الكمية *</label><input id="adjQty" type="number" step="0.001" placeholder="0"></div>
      <div><label>التاريخ</label><input id="adjDate" type="date" value="${proToday()}"></div>
      <div><label>السبب *</label><input id="adjReason" placeholder="سبب التسوية أو الهالك"></div>
      <div><label>ملاحظات</label><input id="adjNote" placeholder="اختياري"></div>
    </div>
    <div style="font-size:11.5px;color:var(--text-3);margin-top:10px;">التسوية والتصحيح يقبلوا رقم سالب للخصم. الهالك بيتخصم دايمًا. كل حركة بتتسجل في السجل وبتأثر على الرصيد من تاريخها.</div>`;
  openModal('⚖️ تسوية مخزون / هالك / مرتجع', body, async () => {
    const type = document.getElementById('adjType').value;
    const qty = Number(document.getElementById('adjQty').value) || 0;
    const reason = document.getElementById('adjReason').value.trim();
    if (!qty) { toast('ادخل الكمية', 'danger'); return false; }
    if (!reason) { toast('ادخل سبب الحركة', 'danger'); return false; }
    const mat = document.getElementById('adjMaterial').value;
    const info = getMaterialPrice(mat);
    const mv = addMovement({ type, material: mat, qty, unit: info.unit, date: document.getElementById('adjDate').value || proToday(), reason: reason + (document.getElementById('adjNote').value.trim() ? ' — ' + document.getElementById('adjNote').value.trim() : ''), refType: 'manual_adjustment' });
    await saveProDb();
    await auditLog('inventory.' + type, movementTypeLabel(type) + ': ' + mat + ' كمية ' + mv.qty + ' — ' + reason, { movementId: mv.id });
    renderAll();
    toast('✅ تم تسجيل الحركة في المخزون', 'success');
  });
}
function restorePreImportPrompt() {
  if (!requireDo('inventory.import')) return;
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem('cfp_pre_import_inventory_v1') || 'null'); } catch (e) {}
  if (!saved || !saved.inventory) { toast('لا توجد نسخة قبل آخر استيراد في هذا المتصفح', 'danger'); return; }
  const n = (saved.inventory.materials || []).length;
  if (!confirm('استرجاع الجرد السابق (' + n + ' خامة، بتاريخ جرد ' + (saved.inventory.snapshot_date || '') + ')؟\nالجرد الحالي هيتستبدل بيه.')) return;
  restorePreImportInventory();
}
function openBatchChooser() {
  if (!requireDo('batch.execute')) return;
  const os = (STATE.orders.orders || []).filter(o => o.status !== 'ملغي');
  if (!os.length) { toast('لا توجد أوامر إنتاج', 'danger'); return; }
  const body = `<div class="pro-form-grid"><div style="grid-column:1/-1;"><label>اختر أمر الإنتاج</label><select id="batchOrderSel">${os.map(o => '<option value="' + esc(o.id) + '">أمر #' + esc(o.number) + ' — ' + esc(o.recipe_name || '') + ' (' + fmt(o.quantity, 1) + ' ' + esc(o.unit || '') + ') — ' + esc(o.status || '') + '</option>').join('')}</select></div></div>`;
  openModal('🧪 تنفيذ تشغيلة فعلية — اختر الأمر', body, async () => {
    const id = document.getElementById('batchOrderSel').value;
    setTimeout(() => openBatchExecution(id), 80);
  });
}
function openBatchExecution(orderId) {
  if (!requireDo('batch.execute')) return;
  const o = (STATE.orders.orders || []).find(x => x.id === orderId);
  if (!o) { toast('الأمر غير موجود', 'danger'); return; }
  const r = orderRecipe(o);
  if (!r) { toast('الريسيبي غير موجود', 'danger'); return; }
  const planned = calcOrderConsumption(o);
  const mats = Object.keys(planned);
  window._proBatchMats = mats.slice();
  let jarsDefault = 0, jarSizeDefault = '';
  try { const j = calcJarsFromOrder(o, r); if (j) { jarsDefault = Number(j.count) || 0; jarSizeDefault = j.size ? String(j.size) : ''; } } catch (e) {}
  const existing = getLatestBatchForOrder(orderId);
  let workerNames = [];
  try { workerNames = (typeof _getAllWorkers === 'function' ? _getAllWorkers() : []).map(w => w.name).filter(Boolean); } catch (e) {}
  const lotAvail = mat => STATE.proDb.lots.filter(l => materialKey(l.material) === materialKey(mat)).reduce((s, l) => s + (Number(l.qtyRemaining) || 0), 0);
  const _fam = qcFamilyOf(r);
  const _famDefs = qcParamsForFamily(_fam);
  const _famLim = qcLimits()[_fam] || {};
  const _shelf = shelfLifeForFamily(_fam);
  const body = `
    ${existing ? '<div style="background:var(--warning-soft);border:1px solid var(--warning);color:var(--warning);border-radius:10px;padding:10px 12px;margin-bottom:12px;font-size:12.5px;font-weight:700;">⚠️ يوجد تنفيذ سابق: ' + esc(existing.lotCode || existing.code || '') + ' — فعّل «استبدال» تحت لو عاوز تعدّله (هيرجع اللوتات ويعيد الحساب).</div>' : ''}
    <div style="font-size:13px;margin-bottom:10px;"><strong>أمر #${esc(o.number)}</strong> — ${esc(r.name)} • المخطط: <strong>${fmt(o.quantity, 1)} ${esc(o.unit || '')}</strong> • LOT: <strong dir="ltr">${esc(o.lot || '—')}</strong></div>
    <div class="pro-form-grid" style="margin-bottom:12px;">
      <div><label>المشغل</label><input id="beOperator" list="beWorkers" value="${esc(o.operator || (currentUser() ? currentUser().name : ''))}"><datalist id="beWorkers">${workerNames.map(n => '<option value="' + esc(n) + '">').join('')}</datalist></div>
      <div><label>الماكينة / الخط</label><input id="beMachine" placeholder="مثال: كونش 1"></div>
      <div><label>الشيفت</label><select id="beShift"><option>صباح</option><option>مساء</option><option>ليل</option></select></div>
      <div><label>تاريخ الإنتاج</label><input id="beDate" type="date" value="${esc(o.date || proToday())}"></div>
      <div><label>البدء</label><input id="beStart" type="datetime-local"></div>
      <div><label>الانتهاء</label><input id="beEnd" type="datetime-local"></div>
      <div><label>المنتج الفعلي (كجم)</label><input id="beProduced" type="number" step="0.001" min="0" value="${Number(o.quantity) || 0}"></div>
      <div><label>برطمانات منتجة ${jarSizeDefault ? '(' + esc(jarSizeDefault) + 'g)' : ''}</label><input id="beJars" type="number" step="1" min="0" value="${jarsDefault}"></div>
      <div><label>هالك التشغيلة (كجم)</label><input id="beWaste" type="number" step="0.001" min="0" value="0"></div>
      <div><label>سبب الهالك</label><input id="beWasteReason" placeholder="Required لو الهالك أكبر من صفر"></div>
      <div><label>صلاحية المنتج النهائي (${esc(QC_FAMILY_LABELS[_fam] || _fam)} — ${_shelf} يوم من تاريخ الإنتاج)</label><input id="beExpiry" type="date" value="${proAddDays(o.date || proToday(), _shelf)}"></div>
      <div><label>ملاحظات</label><input id="beNotes" placeholder="أي ملاحظة تشغيل"></div>
      ${existing ? '<label style="display:flex;gap:8px;align-items:center;font-weight:700;"><input id="beReplace" type="checkbox" style="width:auto;"> استبدال التنفيذ السابق</label>' : ''}
    </div>
    ${_famDefs.length ? `<div style="font-weight:800;margin-bottom:6px;font-size:13px;">🧪 قياسات الجودة (${esc(QC_FAMILY_LABELS[_fam] || _fam)}) — اتسجلت باسمك وبتحكم الإفراج:</div>
    <div class="pro-form-grid" style="margin-bottom:12px;">
      ${_famDefs.map(d => `<div><label>${esc(d.label)} ${d.unit ? '(' + esc(d.unit) + ')' : ''} — الحد ${esc(_qcLimitText(d.minKey ? Number(_famLim[d.minKey]) : null, d.maxKey ? Number(_famLim[d.maxKey]) : null))}</label><input id="beM_${d.key}" type="number" step="0.01" min="0" placeholder="اختياري دلوقتي — بس من غيره المنتج هيتحجز"></div>`).join('')}
    </div>` : ''}
    <div style="font-weight:800;margin-bottom:6px;font-size:13px;">الوزن الفعلي للخامات (المخطط محسوب تلقائيًا من التركيبة):</div>
    <div style="overflow:auto;"><table class="pro-table" style="margin-bottom:0;"><thead><tr><th>الخامة</th><th>مخطط كجم</th><th>فعلي كجم</th><th>فرق</th><th>متاح في لوتات FEFO</th></tr></thead><tbody>
      ${mats.map((mat, idx) => { const p = Number(planned[mat]) || 0; const av = lotAvail(mat); return `<tr><td><strong>${esc(mat.replace('❓ ', ''))}</strong>${mat.startsWith('❓') ? ' <span style="color:var(--warning);font-size:10px;">(غير مربوطة بالجرد)</span>' : ''}</td><td>${fmt(p, 3)}</td><td><input class="ba-actual" data-idx="${idx}" type="number" step="0.001" min="0" value="${p}" style="width:130px;padding:6px 8px;border-radius:7px;background:var(--bg-2);border:1px solid var(--border);color:var(--text);"></td><td class="ba-var" data-idx="${idx}" style="font-weight:800;">0</td><td>${av > 0 ? fmt(av, 3) + ' كجم' : '<span style="color:var(--warning);">بدون لوتات</span>'}</td></tr>`; }).join('')}
    </tbody></table></div>
    <div style="font-size:11.5px;color:var(--text-3);margin-top:8px;">الحفظ بيخصم الفعلي من المخزون وبيوزّعه على اللوتات بأقدم صلاحية أولًا (FEFO)، وبيخصم البرطمانات من مخزون التغليف، وبيعمل تشغيلة منتج نهائي جاهزة للشحن.</div>`;
  openModal('🧪 تنفيذ فعلي — أمر #' + o.number, body, async () => {
    const waste = Number(document.getElementById('beWaste').value) || 0;
    const wasteReason = document.getElementById('beWasteReason').value.trim();
    if (waste > 0 && !wasteReason) { toast('ادخل سبب الهالك', 'danger'); return false; }
    const actualByMaterial = {};
    document.querySelectorAll('.ba-actual').forEach(inp => { const idx = Number(inp.dataset.idx); const mat = window._proBatchMats[idx]; if (mat) actualByMaterial[mat] = Number(inp.value) || 0; });
    const batch = await executeBatch(orderId, {
      actualByMaterial,
      producedKg: Number(document.getElementById('beProduced').value) || 0,
      jarsProduced: Math.round(Number(document.getElementById('beJars').value) || 0),
      wasteKg: waste, wasteReason,
      operator: document.getElementById('beOperator').value.trim(), machine: document.getElementById('beMachine').value.trim(),
      shift: document.getElementById('beShift').value, date: document.getElementById('beDate').value || proToday(), productionDate: document.getElementById('beDate').value || proToday(),
      startAt: document.getElementById('beStart').value, endAt: document.getElementById('beEnd').value,
      expiryDate: document.getElementById('beExpiry').value, notes: document.getElementById('beNotes').value.trim(),
      measurements: Object.fromEntries(_famDefs.map(d => [d.key, document.getElementById('beM_' + d.key)?.value]).filter(([, v]) => v !== '' && v != null)),
      replace: !!(document.getElementById('beReplace')?.checked),
    });
    toast('✅ تم تسجيل التشغيلة ' + batch.lotCode + ' — فرق ' + batch.totals.variancePct + '% وهالك ' + batch.totals.wastePct + '%', 'success');
    setTimeout(() => { try { askStockLink({ batch }); } catch (e) {} }, 400);
  });
  document.querySelectorAll('.ba-actual').forEach(inp => {
    const upd = () => {
      const idx = Number(inp.dataset.idx); const mat = window._proBatchMats[idx]; const p = Number(planned[mat]) || 0; const a = Number(inp.value) || 0;
      const cell = document.querySelector('.ba-var[data-idx="' + idx + '"]');
      if (cell) { const v = a - p; cell.textContent = (v > 0 ? '+' : '') + fmt(v, 3); cell.style.color = Math.abs(v) > 0.001 ? 'var(--warning)' : 'var(--success)'; }
    };
    inp.addEventListener('input', upd); upd();
  });
}
function saveBatchMeasurementsFromDetails(batchId) {
  const b = (STATE.proDb.batches || []).find(x => x.id === batchId); if (!b) return;
  const q = batchQc(b);
  const vals = {};
  (q.measurements || []).forEach(p => { const el = document.getElementById('bdm_' + p.key); if (el && el.value !== '') vals[p.key] = el.value; });
  recordBatchMeasurements(batchId, vals).then(qq => {
    if (qq) {
      if (qq.measurementStatus === 'pass') toast('✅ القياسات كاملة وداخل الحدود — التشغيلة جاهزة للإفراج من جدول المنتج النهائي', 'success');
      else if (qq.measurementStatus === 'fail') toast('⛔ لسه في قياس خارج الحدود: ' + (qq.measurementFails || []).join('؛ '), 'danger');
      else toast('⚠️ لسه ناقص: ' + (qq.missingMeasurements || []).join('، '), 'warning');
    }
  });
}
window.saveBatchMeasurementsFromDetails = saveBatchMeasurementsFromDetails;
async function linkLatestAllergenToBatch(batchId) {
  ensureProDb();
  const b = (STATE.proDb.batches || []).find(x => x.id === batchId); if (!b) return;
  const cand = (((STATE.quality && STATE.quality.allergens) || []).filter(a => a.orderId === b.orderId && a.allChecked)).sort((x, y) => String(y.datetime || '').localeCompare(String(x.datetime || '')));
  if (!cand.length) { toast('مفيش سجل حساسية مكتمل مربوط بالأمر #' + b.orderNumber + ' — سجّله الأول من تبويب الجودة واربطه بالأمر', 'danger'); return; }
  b.allergenLogId = cand[0].id;
  await saveProDb();
  try { await auditLog('allergen.link', 'ربط سجل الحساسية ' + cand[0].id + ' بتشغيلة ' + (b.lotCode || b.code || '') + ' أمر #' + b.orderNumber, { batchId: b.id, allergenLogId: cand[0].id }); } catch (e) {}
  renderAll();
  toast('🔗 اتربط سجل الحساسية بالتشغيلة', 'success');
}
window.linkLatestAllergenToBatch = linkLatestAllergenToBatch;
function openBatchDetails(batchId) {
  ensureProDb();
  const b = STATE.proDb.batches.find(x => x.id === batchId); if (!b) return;
  const fin = STATE.proDb.finished.find(f => f.id === b.finishedId);
  const _qcNow = batchQc(b);
  const _mRows = ((_qcNow && _qcNow.measurements) || []).map(p => {
    const limTxt = _qcLimitText(p.min, p.max);
    const st = !p.has ? '<span style="color:var(--warning);font-weight:700;">⚠️ ناقصة</span>' : (p.pass ? '<span style="color:var(--success);font-weight:700;">✅ داخل الحد</span>' : '<span style="color:var(--danger);font-weight:700;">❌ خارج الحد</span>');
    return `<tr style="border-top:1px solid var(--border);"><td style="padding:8px;">${esc(p.label)} ${p.unit ? '(' + esc(p.unit) + ')' : ''}</td><td style="padding:8px;"><input id="bdm_${esc(p.key)}" type="number" step="0.01" min="0" value="${p.has ? p.value : ''}" style="width:110px;padding:6px 8px;border-radius:7px;background:var(--bg-1);border:1px solid var(--border);color:var(--text);"></td><td style="padding:8px;">${esc(limTxt)}</td><td style="padding:8px;">${st}${p.by ? '<div style="font-size:10.5px;color:var(--text-3);">' + esc(p.by) + ' • ' + esc(String(p.at || '').slice(0, 16).replace('T', ' ')) + '</div>' : ''}</td></tr>`;
  }).join('');
  const _alLinked = b.allergenLogId ? (((STATE.quality && STATE.quality.allergens) || []).find(a => a.id === b.allergenLogId)) : null;
  const _isAllergy = isAllergyBatch(b);
  const body = `
    <div style="font-size:13px;line-height:2;">
      <div>أمر <strong>#${esc(b.orderNumber)}</strong> • <strong>${esc(b.recipeName || '')}</strong></div>
      <div>LOT: <strong dir="ltr">${esc(b.lotCode || '')}</strong> • Batch: <strong dir="ltr">${esc(b.code || '')}</strong> • التاريخ: ${esc(b.productionDate || b.date || '')}</div>
      <div>المشغل: <strong>${esc(b.operator || '—')}</strong> • ماكينة: ${esc(b.machine || '—')} • شيفت: ${esc(b.shift || '—')}</div>
      <div>المنتج الفعلي: <strong>${fmt(b.producedKg, 3)} ${esc(b.unit || '')}</strong> • برطمانات: <strong>${fmt(b.jarsProduced, 0)}</strong> • هالك: <strong>${fmt(b.wasteKg, 3)} ${esc(b.unit || '')}</strong> ${b.wasteReason ? '(' + esc(b.wasteReason) + ')' : ''}</div>
      <div>التكلفة المخططة: <strong>${formatMoney((b.totals || {}).plannedCost || 0)}</strong> • الفعلية: <strong>${formatMoney((b.totals || {}).actualCost || 0)}</strong> • فرق: <strong>${fmt((b.totals || {}).variancePct, 2)}%</strong></div>
      ${fin ? '<div>تشغيلة منتج نهائي: <strong dir="ltr">' + esc(fin.code) + '</strong> — متاح ' + fmt(fin.qtyRemainingJars, 0) + ' برطمان، صلاحية ' + esc(fin.expiryDate || '—') + '</div>' : ''}
      ${b.packaging && b.packaging.warning ? '<div style="color:var(--warning);">⚠️ ' + esc(b.packaging.warning) + '</div>' : ''}
      ${b.notes ? '<div>ملاحظات: ' + esc(b.notes) + '</div>' : ''}
      <div>حكم الجودة: <strong>${_qcNow && _qcNow.measurementStatus === 'fail' ? '<span style="color:var(--danger);">❌ قياس خارج الحدود</span>' : _qcNow && _qcNow.measurementStatus === 'incomplete' ? '<span style="color:var(--warning);">⚠️ قياسات ناقصة</span>' : _qcNow && _qcNow.measurementStatus === 'legacy' ? 'تشغيلة قديمة قبل القياسات — الحكم على الوزن بس' : '<span style="color:var(--success);">✅ القياسات داخل الحدود</span>'}</strong>${fin && fin.status === 'محجوز' ? ' — المنتج <strong>محجوز</strong> لحد الإفراج' : ''}</div>
      ${_isAllergy ? '<div>سجل الحساسية: ' + (_alLinked ? '<strong>مربوط</strong> (' + esc(_alLinked.datetime || '') + ' — ' + esc(_alLinked.operatorName || '') + ')' : '<span style="color:var(--danger);font-weight:700;">غير مربوط — الإفراج هيتوقف لحد ما يتربط</span> <button class="btn ghost sm" onclick="linkLatestAllergenToBatch(\'' + b.id + '\')">🔗 ربط آخر سجل حساسية لنفس الأمر</button>') + '</div>' : ''}
    </div>
    ${_mRows ? `<div style="font-weight:800;margin:12px 0 6px;font-size:13px;">🧪 قياسات الجودة (${esc(QC_FAMILY_LABELS[_qcNow.family] || _qcNow.family)})</div>
    <div style="overflow:auto;"><table class="pro-table" style="margin-bottom:8px;"><thead><tr><th>القياس</th><th>القيمة</th><th>الحد</th><th>الحكم / سجّل بواسطة</th></tr></thead><tbody>${_mRows}</tbody></table></div>
    <button class="btn accent sm" onclick="saveBatchMeasurementsFromDetails('${b.id}')" ${canDo('qc.record') ? '' : 'disabled title="تسجيل القياسات للمهندس/المشرف/المدير فقط"'}>💾 حفظ القياسات</button>` : ''}
    <div style="overflow:auto;margin-top:10px;"><table class="pro-table"><thead><tr><th>الخامة</th><th>مخطط</th><th>فعلي</th><th>فرق</th><th>توزيع اللوتات FEFO</th></tr></thead><tbody>
      ${(b.ingredients || []).map(i => `<tr><td><strong>${esc(i.material)}</strong></td><td>${fmt(i.planned, 3)}</td><td>${fmt(i.actual, 3)}</td><td style="font-weight:800;color:${Math.abs(Number(i.variance) || 0) > 0.001 ? 'var(--warning)' : 'var(--success)'};">${fmt(i.variance, 3)}</td><td>${(i.allocations || []).length ? i.allocations.map(al => '<span dir="ltr">' + esc(al.lotCode) + ': ' + fmt(al.qty, 3) + '</span>').join('<br>') : '—'}${(Number(i.unallocated) || 0) > 0 ? '<div style="color:var(--warning);">بدون لوت: ' + fmt(i.unallocated, 3) + '</div>' : ''}</td></tr>`).join('')}
    </tbody></table></div>`;
  openModal('👁️ تفاصيل التشغيلة ' + (b.lotCode || ''), body, null);
}
function openSwitchUser() {
  ensureProDb();
  const body = `<div class="pro-form-grid"><div><label>المستخدم</label><select id="swUser">${STATE.proDb.users.filter(u => u.active !== false).map(u => '<option value="' + esc(u.id) + '"' + (u.id === STATE.currentUserId ? ' selected' : '') + '>' + esc(u.name) + ' — ' + esc(userRoleLabel(u.role)) + '</option>').join('')}</select></div><div><label>الرقم السري</label><input id="swPin" type="password" inputmode="numeric" placeholder="PIN"></div></div><div style="font-size:11.5px;color:var(--text-3);margin-top:8px;">🔐 الأرقام السرية محفوظة مشفّرة. لو نسيت رقمك اطلب من المدير يعمل لك رقم جديد من «إدارة المستخدمين» — وغيّر أي رقم افتراضي فورًا.</div><div class="pro-actions" style="margin-top:10px;"><button class="btn ghost sm" onclick="loginBiometric()">👆 دخول بالبصمة</button><button class="btn accent sm" onclick="registerBiometric(document.getElementById('swUser').value)">🔐 تسجيل بصمة للمستخدم المختار</button></div>`;
  openModal('👤 تبديل المستخدم الحالي', body, async () => {
    const ok = await setCurrentUser(document.getElementById('swUser').value, document.getElementById('swPin').value || '');
    if (!ok) return false;
  });
}
async function openUserManager() {
  if (!requireDo('admin.users')) return;
  ensureProDb();
  // ترقية أي أرقام سرية قديمة (نص صريح) لتشفير SHA-256 قبل عرض الشاشة
  await migrateUserPins();
  const roleOpts = sel => ['admin', 'engineer', 'storekeeper', 'operator', 'viewer'].map(r => '<option value="' + r + '"' + (r === sel ? ' selected' : '') + '>' + esc(userRoleLabel(r)) + '</option>').join('');
  const rowHtml = (u, i) => `<div class="row user-row" style="gap:6px;align-items:center;margin-bottom:6px;"><input class="u-name" value="${esc(u.name || '')}" placeholder="الاسم" style="flex:2;"><select class="u-role" style="flex:1;">${roleOpts(u.role)}</select><input class="u-pin" type="password" value="" autocomplete="new-password" placeholder="${u.pinHash ? 'PIN جديد (اختياري)' : 'PIN *'}" style="flex:1;" inputmode="numeric"><input class="u-id" type="hidden" value="${esc(u.id || '')}" data-hash="${esc(u.pinHash || '')}" data-salt="${esc(u.pinSalt || '')}" data-default="${u.defaultPin ? '1' : ''}"><label style="flex:0 0 auto;font-size:11px;"><input class="u-active" type="checkbox" ${u.active === false ? '' : 'checked'} style="width:auto;"> نشط</label><button type="button" class="btn ghost sm" onclick="this.parentElement.remove()">🗑</button></div>`;
  const body = `<div id="userRows">${STATE.proDb.users.map(rowHtml).join('')}</div><button type="button" class="btn ghost sm" id="addUserBtn">+ إضافة مستخدم</button><div style="font-size:11.5px;color:var(--text-3);margin-top:8px;">🔐 الأرقام السرية محفوظة مشفّرة (SHA-256) — سيب الخانة فاضية لو مش عايز تغيّر رقم المستخدم. الحد الأدنى 4 أرقام.</div>`;
  openModal('👥 إدارة المستخدمين والصلاحيات', body, async () => {
    const rows = [...document.querySelectorAll('#userRows .user-row')];
    const users = [];
    for (const row of rows) {
      const name = row.querySelector('.u-name').value.trim();
      const pin = row.querySelector('.u-pin').value.trim();
      const idInput = row.querySelector('.u-id');
      const existingHash = idInput.dataset.hash || '';
      if (!name) continue;
      if (!pin && !existingHash) { toast('الرقم السري لـ ' + name + ' لازم 4 أرقام على الأقل', 'danger'); return false; }
      if (pin && pin.length < 4) { toast('الرقم السري لـ ' + name + ' لازم 4 أرقام على الأقل', 'danger'); return false; }
      if (pin && DEFAULT_PINS.includes(pin)) { toast('ممنوع الرقم الافتراضي المعروف لـ ' + name + ' — اختار رقم خاص', 'danger'); return false; }
      const _exU = (STATE.proDb.users || []).find(x => x.id === (idInput.value || ''));
      let _newHash = existingHash, _newSalt = idInput.dataset.salt || (_exU ? (_exU.pinSalt || '') : '');
      if (pin) { const _sm = await makeSaltedPin(pin); _newHash = _sm.pinHash; _newSalt = _sm.salt; }
      users.push({ id: idInput.value || proUid('u'), name, role: row.querySelector('.u-role').value, pinHash: _newHash, pinSalt: _newSalt, defaultPin: pin ? false : idInput.dataset.default === '1', webauthnIds: (_exU && _exU.webauthnIds) || [], webauthn: (_exU && _exU.webauthn) || [], active: row.querySelector('.u-active').checked });
    }
    if (!users.some(u => u.role === 'admin' && u.active)) { toast('لازم يكون فيه مدير نظام نشط واحد على الأقل', 'danger'); return false; }
    STATE.proDb.users = users;
    if (!users.some(u => u.id === STATE.currentUserId && u.active)) STATE.proDb.session.currentUserId = users.find(u => u.role === 'admin').id;
    ensureProDb();
    await saveProDb(); updateUserChip();
    await auditLog('users.update', 'تحديث قائمة المستخدمين (' + users.length + ' مستخدم)');
    renderAll();
    toast('✅ تم حفظ المستخدمين', 'success');
  });
  document.getElementById('addUserBtn')?.addEventListener('click', () => {
    const idx = document.querySelectorAll('#userRows .user-row').length;
    const div = document.createElement('div'); div.innerHTML = rowHtml({ name: '', role: 'operator', pin: '', active: true }, idx);
    document.getElementById('userRows').appendChild(div.firstElementChild);
  });
}
function openIntegrityReport() {
  if (!requireDo('integrity.view')) return;
  const rep = runIntegrityCheck();
  const sevBadge = s => s === 'danger' ? proBadge('خطر', '#DC2626') : s === 'warn' ? proBadge('تنبيه', '#D97706') : proBadge('سليم', '#059669');
  const body = `
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">${proBadge('🔴 خطر: ' + rep.counts.danger, '#DC2626')}${proBadge('🟠 تنبيه: ' + rep.counts.warn, '#D97706')}${proBadge('إجمالي: ' + rep.counts.total, '#374151')}</div>
    ${rep.issues.length ? rep.issues.map(i => `<div class="pro-issue">${sevBadge(i.severity)}<div><strong>${esc(i.category)}</strong> — ${esc(i.message)}</div></div>`).join('') : '<div style="color:var(--success);font-weight:800;">✅ مفيش مشاكل — كل البيانات سليمة.</div>'}
    <div style="font-size:11px;color:var(--text-3);margin-top:8px;">تم الفحص: ${esc(rep.checkedAt)}</div>`;
  openModal('🔍 تقرير فحص السلامة الشامل', body, null);
  auditLog('integrity.check', 'فحص سلامة: ' + rep.counts.danger + ' خطر، ' + rep.counts.warn + ' تنبيه');
}
function openMergeDuplicates() {
  if (!requireDo('inventory.edit')) return;
  const groups = findDuplicateMaterials();
  if (!groups.length) { toast('✅ لا توجد خامات مكررة بعد التوحيد', 'success'); return; }
  const body = `<div style="margin-bottom:10px;font-size:12.5px;">هيتم دمج <strong>${groups.length}</strong> مجموعة مكررة: جمع الكمية الأولية ومتوسط سعر مرجح مع الاحتفاظ بالكميات، وتحديث أسماء اللوتات والحركات للاسم الأساسي.</div>` + groups.map(g => '<div class="pro-issue">' + proBadge('تكرار', '#D97706') + '<div><strong>' + esc(g.key) + '</strong>: ' + g.items.map(m => esc(m.name) + ' (' + fmt(m.initial, 3) + ')').join(' | ') + '</div></div>').join('');
  openModal('🔀 دمج الخامات المكررة', body, async () => {
    const res = mergeDuplicateMaterials();
    await saveInventory(); await saveProDb();
    await auditLog('inventory.merge_duplicates', 'دمج ' + res.groups + ' مجموعة، حذف ' + res.removed + ' بطاقة مكررة');
    renderAll();
    toast('✅ تم الدمج: ' + res.removed + ' بطاقة مكررة', 'success');
  });
}
function dispatchFinishedPrompt(finishedId) {
  if (!requireDo('finished.dispatch')) return;
  ensureProDb();
  const f = STATE.proDb.finished.find(x => x.id === finishedId); if (!f) return;
  const body = `<div class="pro-form-grid">
    <div><label>التشغيلة</label><input value="${esc(f.code)} — ${esc(f.product)} (متاح ${fmt(f.qtyRemainingJars, 0)})" disabled></div>
    <div><label>العميل *</label><input id="dpCustomer" placeholder="اسم العميل"></div>
    <div><label>الكمية (برطمان) *</label><input id="dpQty" type="number" step="1" min="0" value="${Number(f.qtyRemainingJars) || 0}"></div>
    <div><label>التاريخ</label><input id="dpDate" type="date" value="${proToday()}"></div>
    <div><label>العربية / إذن التحميل</label><input id="dpVehicle" placeholder="اختياري"></div>
    <div><label>ملاحظات</label><input id="dpNotes" placeholder="اختياري"></div></div>`;
  openModal('🚚 شحن منتج نهائي', body, async () => {
    const customer = document.getElementById('dpCustomer').value.trim();
    if (!customer) { toast('ادخل اسم العميل', 'danger'); return false; }
    const ship = dispatchFinished(finishedId, { customer, qtyJars: Number(document.getElementById('dpQty').value) || 0, date: document.getElementById('dpDate').value || proToday(), vehicle: document.getElementById('dpVehicle').value.trim(), notes: document.getElementById('dpNotes').value.trim() });
    await saveProDb();
    await auditLog('finished.dispatch', 'شحن ' + ship.qtyJars + ' برطمان من ' + ship.finishedCode + ' إلى ' + customer, { shipmentId: ship.id });
    renderAll();
    toast('🚚 تم تسجيل الشحن للعميل ' + customer, 'success');
  });
}
window.setPrintDesign = function (d) {
  const ov = document.getElementById('printOverlay');
  if (!ov) return;
  ov.classList.remove('po-a', 'po-b', 'po-c', 'po-d', 'po-e');
  ov.classList.add('po-' + d);
  try { localStorage.setItem('cfp-print-design', d); } catch (e) {}
  const names = { a: '🏛️ كلاسيكي رسمي', b: '🎵 حديث', c: '🛠️ تشغيلي', d: '📊 مرجعي شامل', e: '🎫 تشغيل سريع' };
  toast('تم تطبيق تصميم الورقة: ' + (names[d] || d), 'success');
};
window.exportAllRecipesPDF = async function() {
  const recipes = (STATE.recipes.recipes || []).slice().sort((a, b) => String(a.code).localeCompare(String(b.code), 'ar'));
  if (!recipes.length) { toast('مفيش تركيبات للتصدير', 'warning'); return; }
  const pct = i => Number(i.percentage ?? i.pct) || 0;
  const addPct = a => a.unit === '%' ? (Number(a.value) || 0) : (a.unit === 'جرام/كجم' ? (Number(a.value) || 0) / 10 : 0);
  const idxRows = recipes.map(r => {
    const b = collectAllIngredients(r), a = recipeAdditivesFor(r);
    const bt = b.reduce((s, i) => s + pct(i), 0), at = a.reduce((s, x) => s + addPct(x), 0);
    return `<tr><td class="c-idx"><b>${esc(r.code)}</b></td><td class="c-nm">${esc(r.name)}</td><td style="text-align:center;">${esc(r.type || '—')}</td><td style="text-align:center;">${esc(r.category || '—')}</td><td style="text-align:center;">${b.length}</td><td style="text-align:center;">${a.length}</td><td class="c-pct">${fmt(bt, 2)}%</td><td class="c-act">${fmt(bt + at, 2)}%</td></tr>`;
  }).join('');
  // تقسيم الفهرس على صفحات A4 (35 صف للصفحة) حتى لا ينكسر أبداً
  const idxChunks = [];
  const allTr = idxRows.match(/<tr>[\s\S]*?<\/tr>/g) || [];
  for (let i = 0; i < allTr.length; i += 36) idxChunks.push(allTr.slice(i, i + 36).join(''));
  const coverPages = idxChunks.map((chunk, ci) => `<section class="doc-page"><div class="doc-fit">
    <div class="cover"><h1>🍫 كل تركيبات جاناشتي بلس (${recipes.length} تركيبة)</h1>
    <div class="sub">مصنّفة قياسيًا: دهون وزيوت ← مستحلبات ← مكسرات ← كاكاو ← سكريات ← ... | شامل الملحقات التلقائية${idxChunks.length > 1 ? ` • فهرس (${ci + 1}/${idxChunks.length})` : ''}</div>
    <div class="sub">${new Date().toLocaleDateString('ar-EG-u-nu-latn')}</div></div>
    <div class="r-sec">📑 فهرس التركيبات</div>
    <table class="r-tbl"><thead><tr><th style="width:9%;">الكود</th><th style="width:37%;">التركيبة</th><th style="width:11%;">النوع</th><th style="width:12%;">الفئة</th><th style="width:8%;">مكونات</th><th style="width:8%;">ملحقات</th><th style="width:8%;">أساسي%</th><th style="width:7%;">كلي%</th></tr></thead><tbody>${chunk}</tbody></table>
  </div><div class="doc-foot"><div class="r-foot">Ganachti Plus — Chocolate Factory Pro • دليل التركيبات القياسية</div></div></section>`).join('');
  const sections = recipes.map(r => buildRecipeDocPageHTML(r, 100)).join('');
  const base = pdfAppBaseHref();
  const html = `<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8">${base ? `<base href="${base}">` : ''}<meta name="color-scheme" content="light only"><title>كل تركيبات جاناشتي بلس</title><link href="vendor/fonts.css" rel="stylesheet"><style>${RECIPE_DOC_CSS}</style></head><body>${coverPages}${sections}<script>${UNIVERSAL_FIT_SCRIPT}<\/script></body></html>`;
  await downloadPDFFromHTML(html, pdfCleanName(`كل_التركيبات_${new Date().toISOString().slice(0, 10)}`, 'recipes.pdf'));
};

// ===== تصدير أمر إنتاج لـ PDF (تنزيل مباشر — نسخة المهندس في صفحة A4 واحدة) =====
