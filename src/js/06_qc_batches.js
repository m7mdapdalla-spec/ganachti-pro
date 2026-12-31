// ===== MODULE 06_qc_batches.js — الجودة والقياسات والتشغيلات الفعلية والإفراج (WP-5) =====
// ============== WP-5 الجودة الحقيقية: عائلات وحدود قياس وصلاحية ==============
const QC_FAMILY_LABELS = { jam: 'مربى', halawa: 'حلاوة', spread: 'سبريد', choc: 'شوكولاتة', powder: 'بودر', drink: 'مشروبات', other: 'أخرى' };
const QC_LIMIT_DEFAULTS = {
  jam:    { phMin: 2.8, phMax: 3.8, brixMin: 28, awMax: 0.94, shelfLifeDays: 180 },
  halawa: { moistureMax: 1.5, finenessMax: 100, shelfLifeDays: 365 },
  spread: { moistureMax: 2, finenessMax: 80, shelfLifeDays: 365 },
  choc:   { moistureMax: 1.5, finenessMax: 50, shelfLifeDays: 365 },
  powder: { moistureMax: 5, shelfLifeDays: 365 },
  drink:  { shelfLifeDays: 365 },
  other:  { moistureMax: 2, finenessMax: 80, shelfLifeDays: 365 },
};
function qcLimits() {
  let saved = {};
  try { ensureProDb(); saved = (STATE.proDb.settings && STATE.proDb.settings.qcLimits) || {}; } catch (e) {}
  const out = {};
  Object.keys(QC_LIMIT_DEFAULTS).forEach(fam => {
    out[fam] = {};
    Object.keys(QC_LIMIT_DEFAULTS[fam]).forEach(k => {
      const v = saved && saved[fam] ? Number(saved[fam][k]) : NaN;
      out[fam][k] = isFinite(v) && v >= 0 ? v : QC_LIMIT_DEFAULTS[fam][k];
    });
  });
  return out;
}
function qcFamilyOf(x) {
  let name = '', cat = '', type = '', rid = '';
  if (typeof x === 'string') name = x;
  else if (x && typeof x === 'object') {
    name = String(x.recipeName || x.name || x.product || '');
    cat = String(x.category || ''); type = String(x.type || '');
    rid = String(x.recipeId || x.recipe_id || x.id || '');
    if ((!cat || !type) && rid) {
      const r = ((STATE.recipes && STATE.recipes.recipes) || []).find(rr => rr.id === rid);
      if (r) { name = (name + ' ' + (r.name || '')).trim(); cat = cat || String(r.category || ''); type = type || String(r.type || ''); }
    }
  }
  const txt = (name + ' ' + cat).trim();
  if (cat === 'مربى' || /مرب[ىي]/.test(txt)) return 'jam';
  if (cat === 'حلاوة' || /حلاو/.test(txt)) return 'halawa';
  let kind = '';
  try { kind = inferRecipeKind({ name: name, category: cat, type: type }); } catch (e) {}
  if (kind === 'بودر' || /^بودر/.test(name)) return 'powder';
  if (kind === 'مشروب' || cat === 'مشروبات') return 'drink';
  if (kind === 'سبريد' || /سبريد|اسبريد/.test(name)) return 'spread';
  return 'choc';
}
function qcParamsForFamily(fam) {
  const moisture = { key: 'moisture', label: 'الرطوبة', unit: '%', maxKey: 'moistureMax' };
  const fineness = { key: 'fineness', label: 'النعومة (مقاس الحبيبة)', unit: 'µm', maxKey: 'finenessMax' };
  switch (fam) {
    case 'jam': return [
      { key: 'ph', label: 'pH', unit: '', minKey: 'phMin', maxKey: 'phMax' },
      { key: 'brix', label: 'Brix — مواد صلبة ذائبة', unit: '°Bx', minKey: 'brixMin' },
      { key: 'aw', label: 'النشاط المائي aw', unit: '', maxKey: 'awMax' },
    ];
    case 'halawa': return [moisture, fineness];
    case 'spread': return [moisture, fineness];
    case 'choc': return [moisture, fineness];
    case 'powder': return [moisture];
    case 'drink': return [];
    default: return [moisture, fineness];
  }
}
function shelfLifeForFamily(fam) {
  const d = Number((qcLimits()[fam] || {}).shelfLifeDays);
  return isFinite(d) && d > 0 ? Math.round(d) : 365;
}
function _qcLimitText(min, max) {
  if (min != null && max != null) return min + ' – ' + max;
  if (min != null) return '≥ ' + min;
  if (max != null) return '≤ ' + max;
  return '—';
}
function evaluateMeasurements(b) {
  const fam = qcFamilyOf(b || {});
  const defs = qcParamsForFamily(fam);
  const lim = qcLimits()[fam] || {};
  const meas = (b && b.measurements && typeof b.measurements === 'object') ? b.measurements : null;
  const legacy = !meas;
  const params = defs.map(d => {
    const m = meas ? meas[d.key] : null;
    const v = (m && isFinite(Number(m.value))) ? Number(m.value) : null;
    const min = d.minKey ? Number(lim[d.minKey]) : null;
    const max = d.maxKey ? Number(lim[d.maxKey]) : null;
    const pass = v == null ? null : (((min == null || isNaN(min)) || v >= min) && ((max == null || isNaN(max)) || v <= max));
    return { key: d.key, label: d.label, unit: d.unit || '', value: v, min: (min == null || isNaN(min)) ? null : min, max: (max == null || isNaN(max)) ? null : max, pass: pass, has: v != null, by: m ? (m.by || '') : '', at: m ? (m.at || '') : '' };
  });
  const fails = params.filter(p => p.pass === false).map(p => p.label + ' = ' + p.value + ' ' + p.unit + ' (الحد ' + _qcLimitText(p.min, p.max) + ')');
  const missing = legacy ? [] : params.filter(p => !p.has).map(p => p.label);
  const status = legacy ? 'legacy' : (fails.length ? 'fail' : (missing.length ? 'incomplete' : 'pass'));
  return { family: fam, params: params, fails: fails, missing: missing, status: status, legacy: legacy };
}
function isAllergyBatch(b) {
  if (!b) return false;
  const r = ((STATE.recipes && STATE.recipes.recipes) || []).find(x => x.id === (b.recipeId || b.recipe_id));
  if (r) return r.category === 'حساسية';
  return /حساسي/.test(String(b.recipeName || '')) && !/حلاو/.test(String(b.recipeName || ''));
}
function qcHoldReason(qc, batch) {
  if (!qc) return 'بانتظار حكم الجودة';
  if (batch && isAllergyBatch(batch) && !batch.allergenLogId) return 'سجل تشغيل الحساسية غير مربوط بهذه التشغيلة';
  if (qc.measurementStatus === 'fail') return 'قياسات خارج الحدود: ' + (qc.measurementFails || []).join('؛ ');
  if (qc.measurementStatus === 'incomplete') return 'قياسات ناقصة: ' + (qc.missingMeasurements || []).join('، ');
  if (qc.status === 'critical') return 'انحراف وزن حرج' + (qc.worst ? ' في ' + qc.worst.material + ' (' + qc.worst.pct + '%)' : '');
  return 'بانتظار الإفراج بعد مراجعة الجودة';
}
function qcReleaseBlockers(finished, batch) {
  const out = [];
  if (!batch) return ['لا توجد تشغيلة مرتبطة بالمنتج'];
  const q = batchQc(batch);
  if (q.measurementStatus === 'fail') (q.measurementFails || []).forEach(x => out.push('قياس خارج الحد: ' + x));
  else if (q.measurementStatus === 'incomplete') out.push('قياسات ناقصة: ' + (q.missingMeasurements || []).join('، '));
  if (q.status === 'critical' && q.measurementStatus !== 'fail') out.push('انحراف وزن حرج' + (q.worst ? ': ' + q.worst.material + ' (' + q.worst.pct + '%)' : ''));
  if (isAllergyBatch(batch) && !batch.allergenLogId) out.push('سجل تشغيل الحساسية غير مربوط بهذه التشغيلة — اربطه من تفاصيل التشغيلة');
  if (finished && finished.expiryDate && String(finished.expiryDate) < proToday()) out.push('المنتج منتهي الصلاحية (' + finished.expiryDate + ')');
  return out;
}
function normalizeMeasurementsInput(input) {
  const out = {};
  let u = null;
  try { u = currentUser(); } catch (e) {}
  Object.keys(input || {}).forEach(k => {
    const raw = input[k];
    const v = Number(raw && typeof raw === 'object' ? raw.value : raw);
    if (isFinite(v)) out[k] = { value: v, by: u ? u.name : '', byId: STATE.currentUserId || '', at: nowISO() };
  });
  return out;
}
function batchQc(b) {
  if (!b) return null;
  const q = qcSettings();
  const breaches = [];
  (b.ingredients || []).forEach(ing => { const p = Number(ing.variancePct) || 0; if ((Number(ing.planned) || 0) > 0 && Math.abs(p) > q.tol) breaches.push({ material: ing.material || ing.sourceMaterial || '', pct: proRound(p, 2) }); });
  breaches.sort((x, y) => Math.abs(y.pct) - Math.abs(x.pct));
  const worst = breaches[0] || null;
  const m = evaluateMeasurements(b);
  let status, verdict, reason = '';
  if (m.status === 'fail') { status = 'critical'; verdict = 'fail'; reason = m.fails[0] || ''; }
  else if (worst && Math.abs(worst.pct) > q.crit) { status = 'critical'; verdict = 'fail'; reason = 'انحراف وزن حرج في ' + worst.material + ' (' + worst.pct + '%)'; }
  else if (m.status === 'incomplete') { status = 'warning'; verdict = 'incomplete'; reason = 'قياسات ناقصة: ' + m.missing.join('، '); }
  else if (worst) { status = 'warning'; verdict = 'pass'; reason = 'انحراف وزن في ' + worst.material + ' (' + worst.pct + '%)'; }
  else { status = 'ok'; verdict = 'pass'; }
  return {
    tolerancePct: q.tol, criticalPct: q.crit, status: status, verdict: verdict, reason: reason,
    worst: worst, breaches: breaches,
    family: m.family, measurementStatus: m.status, measurementFails: m.fails, missingMeasurements: m.missing,
    measurements: m.params, legacyMeasurement: m.legacy, evaluatedAt: nowISO(),
  };
}
async function recordBatchMeasurements(batchId, values) {
  if (typeof requireDo === 'function' && !requireDo('qc.record')) return false;
  ensureProDb();
  const b = (STATE.proDb.batches || []).find(x => x.id === batchId);
  if (!b) { toast('التشغيلة غير موجودة', 'danger'); return false; }
  const before = _deepCloneCfp(b.measurements && typeof b.measurements === 'object' ? b.measurements : {});
  if (!b.measurements || typeof b.measurements !== 'object') b.measurements = {};
  const norm = normalizeMeasurementsInput(values || {});
  Object.keys(norm).forEach(k => { b.measurements[k] = norm[k]; });
  const q = batchQc(b);
  b.qc = q;
  await saveProDb();
  try { await auditDiff('qc.measurements', 'تسجيل قياسات تشغيلة ' + (b.lotCode || b.code || '') + ' أمر #' + b.orderNumber + ' — حكم القياسات: ' + q.measurementStatus + (q.measurementFails.length ? ' (' + q.measurementFails.join('؛ ') + ')' : ''), { measurements: before }, { measurements: b.measurements }, { batchId: b.id, orderNumber: b.orderNumber }); } catch (e) {}
  renderAll();
  return q;
}
window.recordBatchMeasurements = recordBatchMeasurements;
async function releaseFinished(finishedId) {
  if (typeof requireDo === 'function' && !requireDo('finished.release')) return false;
  ensureProDb();
  const f = (STATE.proDb.finished || []).find(x => x.id === finishedId);
  if (!f || f.status === 'ملغي') { toast('المنتج غير موجود أو ملغي', 'danger'); return false; }
  if (f.status !== 'محجوز') { toast('المنتج مش محجوز — حالته: ' + (f.status || 'متاح'), 'warning'); return false; }
  const batch = (STATE.proDb.batches || []).find(x => x.id === f.batchId) || null;
  const blockers = qcReleaseBlockers(f, batch);
  if (blockers.length) {
    toast('⛔ ماينفعش الإفراج: ' + blockers.join('؛ '), 'danger');
    try { await auditLog('finished.release.denied', 'محاولة إفراج مرفوضة للمنتج ' + f.code + ' (' + f.product + ') — ' + blockers.join('؛ '), { finishedId: f.id, code: f.code }); } catch (e) {}
    return false;
  }
  if (!confirm('إفراج عن المنتج ' + f.code + ' (' + f.product + ') للشحن؟ صلاحية ' + (f.expiryDate || '—'))) return false;
  const before = _deepCloneCfp(f);
  const u = currentUser();
  f.status = 'متاح';
  f.releasedBy = u ? u.name : ''; f.releasedById = STATE.currentUserId || ''; f.releasedAt = nowISO(); f.holdReason = '';
  await saveProDb();
  try { await auditDiff('finished.release', 'إفراج عن المنتج ' + f.code + ' (' + f.product + ') للشحن — صلاحية ' + (f.expiryDate || '—'), before, f, { finishedId: f.id, code: f.code }); } catch (e) {}
  renderAll();
  toast('🔓 تم الإفراج عن ' + f.code + ' — جاهز للشحن', 'success');
  return true;
}
window.releaseFinished = releaseFinished;
function executedBatches(month) {
  const db = ensureProDb();
  return (db.batches || []).filter(b => b.status !== 'ملغي').filter(b => !month || String(b.date || b.productionDate || '').startsWith(month)).sort((x, y) => String(x.date || x.createdAt || '').localeCompare(String(y.date || y.createdAt || '')));
}
function spcAllMaterials() { const s = new Set(); executedBatches('').forEach(b => (b.ingredients || []).forEach(i => { if (i.material) s.add(i.material); })); return [...s].sort(); }
function spcSeries(metric) {
  const pts = [];
  executedBatches('').forEach(b => {
    let v = null;
    if (metric === 'total') v = b.totals ? Number(b.totals.variancePct) : null;
    else if (metric === 'waste') v = b.totals ? Number(b.totals.wastePct) : null;
    else if (metric && metric.indexOf('mat:') === 0) { const ing = (b.ingredients || []).find(i => i.material === metric.slice(4)); if (ing) v = Number(ing.variancePct); }
    if (v != null && isFinite(v)) pts.push({ v, label: 'أمر #' + (b.orderNumber != null ? b.orderNumber : ''), date: b.date || '' });
  });
  return pts;
}
function spcStats(vals) { const n = vals.length; if (!n) return null; const mean = vals.reduce((s, x) => s + x, 0) / n; const sd = n > 1 ? Math.sqrt(vals.reduce((s, x) => s + (x - mean) * (x - mean), 0) / (n - 1)) : 0; return { n, mean, sd, ucl: mean + 3 * sd, lcl: mean - 3 * sd }; }
function ensureQcBlocks() {
  const c = document.getElementById('quaContent'); if (!c) return;
  if (!document.getElementById('spcBlock')) { const d = document.createElement('div'); d.id = 'spcBlock'; d.style.marginTop = '14px'; c.appendChild(d); }
  if (!document.getElementById('devReportBlock')) { const d = document.createElement('div'); d.id = 'devReportBlock'; d.style.marginTop = '14px'; c.appendChild(d); }
}
async function executeBatch(orderId, data) {
  ensureProDb();
  data = data || {};
  const o = (STATE.orders.orders || []).find(x => x.id === orderId);
  if (!o) throw new Error('أمر الإنتاج غير موجود');
  const baseRecipe = (STATE.recipes.recipes || []).find(x => x.id === o.recipe_id);
  const r = orderRecipe(o) || baseRecipe;
  if (!r) throw new Error('التركيبة غير موجودة');
  const existing = getLatestBatchForOrder(orderId);
  if (existing && !data.replace) throw new Error('يوجد تنفيذ فعلي سابق لهذا الأمر (' + (existing.code || existing.lotCode || '') + '). فعّل الاستبدال من شاشة التنفيذ لو عاوز تعدّله.');
  if (existing && data.replace) {
    (existing.ingredients || []).forEach(ing => (ing.allocations || []).forEach(al => {
      const lot = STATE.proDb.lots.find(l => l.id === al.lotId);
      if (lot) { lot.qtyRemaining = proRound((Number(lot.qtyRemaining) || 0) + (Number(al.qty) || 0)); if (lot.qtyRemaining > 0 && lot.status === 'مستهلك') lot.status = 'متاح'; }
    }));
    const oldFin = STATE.proDb.finished.find(f => f.batchId === existing.id && f.status !== 'ملغي');
    if (oldFin && !(STATE.proDb.shipments || []).some(s => s.finishedId === oldFin.id)) { oldFin.status = 'ملغي'; oldFin.qtyRemainingJars = 0; }
    existing.status = 'ملغي'; existing.cancelledAt = nowISO();
  }
  const planned = calcOrderConsumption(o);
  const actualByMaterial = Object.assign({}, data.actualByMaterial || {});
  if (data.ingredients && Array.isArray(data.ingredients)) data.ingredients.forEach(i => { if (i.material) actualByMaterial[i.material] = Number(i.actual) || 0; });
  const date = data.date || o.date || proToday();
  const batch = {
    id: proUid('batch'), code: data.batchCode || o.batch || generateBatch(), lotCode: data.lotCode || o.lot || generateLOT(date),
    orderId: o.id, orderNumber: o.number, recipeId: r.id, recipeName: r.name || o.recipe_name || '', recipeCode: r.code || o.code || '',
    recipeSnapshot: { capturedAt: nowISO(), recipeId: r.id, code: r.code || '', name: r.name || '', planned: JSON.parse(JSON.stringify(planned || {})), ingredients: JSON.parse(JSON.stringify(r.ingredients || [])) },
    date, productionDate: data.productionDate || date, startAt: data.startAt || '', endAt: data.endAt || '',
    operator: data.operator || (currentUser() ? currentUser().name : ''), machine: data.machine || '', shift: data.shift || '',
    plannedQty: Number(o.quantity) || 0, producedKg: proRound(data.producedKg != null ? data.producedKg : (Number(o.quantity) || 0)),
    jarsProduced: Math.max(0, Math.round(Number(data.jarsProduced) || 0)), unit: o.unit || 'كجم',
    wasteKg: proRound(Math.max(0, Number(data.wasteKg) || 0)), wasteReason: data.wasteReason || '', notes: data.notes || '',
    status: 'منجز فعليًا', createdBy: currentUser() ? currentUser().name : '', createdById: STATE.currentUserId || '', createdAt: nowISO(),
    ingredients: [], totals: {}, packaging: {}, finishedId: '',
    measurements: normalizeMeasurementsInput(data.measurements), family: qcFamilyOf(r),
  };
  try {
    const _alList = ((STATE.quality && STATE.quality.allergens) || []).filter(a => a.orderId === o.id && a.allChecked);
    if (_alList.length) batch.allergenLogId = _alList[_alList.length - 1].id;
  } catch (e) {}
  const plannedCostMap = {};
  consumptionCostLines(planned).forEach(l => { plannedCostMap[l.material] = l.cost; plannedCostMap[l.sourceMaterial] = l.cost; });
  let totalPlanned = 0, totalActual = 0, plannedCost = 0, actualCost = 0;
  [...new Set([...Object.keys(planned), ...Object.keys(actualByMaterial)])].forEach(mat => {
    const p = proRound(Number(planned[mat]) || 0);
    const a = proRound(actualByMaterial[mat] != null ? (Number(actualByMaterial[mat]) || 0) : p);
    const priceInfo = getMaterialPrice(mat);
    const unitPrice = Number(priceInfo.price) || 0;
    const costPlanned = proRound(plannedCostMap[mat] || plannedCostMap[priceInfo.materialName] || 0, 2);
    const costActual = proRound(convertQtyForPrice(a, priceInfo.unit) * unitPrice, 2);
    const alloc = allocateLotsFEFO(mat, a);
    batch.ingredients.push({
      material: priceInfo.materialName || mat, sourceMaterial: mat, planned: p, actual: a,
      variance: proRound(a - p), variancePct: p > 0 ? proRound((a - p) / p * 100, 2) : 0,
      unitPrice, priceUnit: priceInfo.unit, costPlanned, costActual,
      allocations: alloc.allocations, unallocated: alloc.unallocated,
    });
    totalPlanned += p; totalActual += a; plannedCost += costPlanned; actualCost += costActual;
    if (a > 0) addMovement({ type: 'consumption_actual', material: priceInfo.materialName || mat, qty: a, unit: priceInfo.unit || 'كجم', date, refType: 'batch', refId: batch.id, refCode: batch.lotCode, reason: 'تنفيذ فعلي أمر #' + o.number });
  });
  batch.totals = {
    planned: proRound(totalPlanned), actual: proRound(totalActual), variance: proRound(totalActual - totalPlanned),
    variancePct: totalPlanned > 0 ? proRound((totalActual - totalPlanned) / totalPlanned * 100, 2) : 0,
    plannedCost: proRound(plannedCost, 2), actualCost: proRound(actualCost, 2),
    wastePct: batch.producedKg > 0 ? proRound(batch.wasteKg / batch.producedKg * 100, 2) : 0,
  };
  let jarSize = data.jarSize || '';
  try { const j = (typeof calcJarsFromOrder === 'function') ? calcJarsFromOrder(o, r) : null; if (j && j.size) jarSize = String(j.size); if (!batch.jarsProduced && j && j.count) batch.jarsProduced = Number(j.count) || 0; } catch (e) {}
  batch.jarSize = jarSize;
  if (batch.jarsProduced > 0 && STATE.packaging && Array.isArray(STATE.packaging.items)) {
    const item = STATE.packaging.items.find(it => it.cat === 'برطمان' && jarSize && String(it.name).includes(String(jarSize)));
    if (item) {
      const before = Number(item.qty) || 0;
      item.qty = Math.max(0, proRound(before - batch.jarsProduced));
      if (!Array.isArray(STATE.packaging.transactions)) STATE.packaging.transactions = [];
      STATE.packaging.transactions.push({ id: proUid('tx'), item: item.name, type: 'sub', amount: batch.jarsProduced, ref: 'تشغيلة ' + batch.lotCode + ' أمر #' + o.number, date, createdAt: nowISO() });
      batch.packaging = { jarItem: item.name, deducted: Math.min(before, batch.jarsProduced), shortfall: Math.max(0, batch.jarsProduced - before) };
    } else batch.packaging = { jarItem: '', deducted: 0, shortfall: batch.jarsProduced, warning: 'لم يتم العثور على صنف برطمان مطابق لحجم ' + jarSize };
  }
  batch.qc = batchQc(batch);
  STATE.proDb.batches.push(batch);
  const fin = createFinishedFromBatch(batch, { jarsProduced: batch.jarsProduced, producedKg: batch.producedKg, expiryDate: data.expiryDate, jarSize, unit: batch.unit, product: batch.recipeName, recipeCode: batch.recipeCode });
  if (fin) { batch.finishedId = fin.id; batch.expiryDate = fin.expiryDate; batch.shelfLifeDays = fin.shelfLifeDays; }
  o.status = 'منجز'; o.updated_at = nowISO(); o.execution_batch_id = batch.id;
  if (!o.lot) o.lot = batch.lotCode;
  if (!o.batch) o.batch = batch.code;
  await saveOrders();
  if (STATE.packaging) await savePackaging().catch(() => {});
  await saveProDb();
  await auditLog('batch.execute', 'تنفيذ فعلي أمر #' + o.number + ' — لوت ' + batch.lotCode + '، فرق ' + batch.totals.variancePct + '%، هالك ' + batch.totals.wastePct + '%' + (batch.qc && batch.qc.status !== 'ok' ? '، ضبط جودة: ' + batch.qc.status : ''), { orderId: o.id, batchId: batch.id, lotCode: batch.lotCode });
  if (batch.qc && batch.qc.status === 'critical' && batch.qc.worst) toast('🚨 ضبط الجودة: انحراف حرج في «' + batch.qc.worst.material + '» (' + batch.qc.worst.pct + '%) — تجاوز الحد الحرج ' + batch.qc.criticalPct + '%', 'danger');
  else if (batch.qc && batch.qc.status === 'warning' && batch.qc.worst) toast('⚠️ ضبط الجودة: انحراف «' + batch.qc.worst.material + '» (' + batch.qc.worst.pct + '%) تجاوز حد القبول ' + batch.qc.tolerancePct + '%', 'warning');
  if (batch.qc && batch.qc.measurementStatus === 'fail') toast('⛔ قياسات خارج الحدود: ' + (batch.qc.measurementFails || []).join('؛ ') + ' — المنتج محجوز وماينفعش إفراجه', 'danger');
  else if (batch.qc && batch.qc.measurementStatus === 'incomplete') toast('⚠️ قياسات ناقصة (' + (batch.qc.missingMeasurements || []).join('، ') + ') — المنتج محجوز لحد استكمالها والإفراج', 'warning');
  else if (fin) toast('🔒 المنتج النهائي محجوز — أفرج عنه من جدول المنتج النهائي بعد مراجعة الجودة', 'info');
  renderAll();
  return batch;
}
