// ===== MODULE 15_sales_monthly.js — ربط الإنتاج بالمخزون والتسليم والاستيراد الشهري وPDFs المخزون التام =====
// ============== ربط الإنتاج بالمخزون (تام/وسيط) + تسليم المبيعات ==============
function packKgFromName(name) {
  const s = String(name || '');
  let m = s.match(/(\d+(?:\.\d+)?)\s*جم/);
  if (m) return Number(m[1]) / 1000;
  m = s.match(/(\d+(?:\.\d+)?)\s*كجم/);
  if (m) return Number(m[1]);
  return 0;
}
function nameKeyFin(s) {
  return String(s || '').replace(/\s*\d+(?:\.\d+)?\s*(جم|كجم|جرام|مل|لتر)(?![^\s])/g, '').replace(/\s+/g, ' ').trim();
}
function findFinishedIdx(product, preferLoc) {
  const items = (STATE.finished && STATE.finished.items) || [];
  const links = (STATE.proDb && STATE.proDb.settings && STATE.proDb.settings.finLinks) || {};
  const stored = links[String(product || '')];
  if (stored) { const i = items.findIndex(it => ((it.location || '') + '||' + (it.category || '') + '||' + (it.name || '')) === stored); if (i >= 0) return i; }
  const key = nameKeyFin(product);
  let best = -1;
  items.forEach((it, i) => {
    if (nameKeyFin(it.name) !== key) return;
    if (best < 0) best = i;
    else if (preferLoc && it.location === preferLoc && items[best].location !== preferLoc) best = i;
  });
  if (best >= 0) return best;
  items.forEach((it, i) => { const k = nameKeyFin(it.name); if (key && (k.includes(key) || key.includes(k)) && best < 0) best = i; });
  return best;
}
function findWipIdx(product) {
  const items = (STATE.wip && STATE.wip.items) || [];
  const links = (STATE.proDb && STATE.proDb.settings && STATE.proDb.settings.wipLinks) || {};
  const stored = links[String(product || '')];
  if (stored) { const i = items.findIndex(it => ((it.category || '') + '||' + (it.name || '')) === stored); if (i >= 0) return i; }
  const key = nameKeyFin(product);
  let best = -1;
  items.forEach((it, i) => { if (nameKeyFin(it.name) === key && best < 0) best = i; });
  if (best >= 0) return best;
  items.forEach((it, i) => { const k = nameKeyFin(it.name); if (key && (k.includes(key) || key.includes(k)) && best < 0) best = i; });
  return best;
}
function saveFinLink(product, it) {
  try {
    ensureProDb();
    STATE.proDb.settings = STATE.proDb.settings || {};
    STATE.proDb.settings.finLinks = STATE.proDb.settings.finLinks || {};
    STATE.proDb.settings.finLinks[String(product || '')] = (it.location || '') + '||' + (it.category || '') + '||' + (it.name || '');
  } catch (e) {}
}
function saveWipLink(product, it) {
  try {
    ensureProDb();
    STATE.proDb.settings = STATE.proDb.settings || {};
    STATE.proDb.settings.wipLinks = STATE.proDb.settings.wipLinks || {};
    STATE.proDb.settings.wipLinks[String(product || '')] = (it.category || '') + '||' + (it.name || '');
  } catch (e) {}
}
function askStockLink(ctx) {
  ctx = ctx || {};
  const batch = ctx.batch || null;
  const order = ctx.order || (batch ? (STATE.orders.orders || []).find(x => x.id === batch.orderId) : null);
  const product = batch ? (batch.recipeName || '') : (order ? (order.recipeName || order.recipe_name || order.product || '') : '');
  const kg = batch ? (Number(batch.producedKg) || 0) : (order ? (Number(order.quantity) || 0) : 0);
  const jars = batch ? (Number(batch.jarsProduced) || 0) : 0;
  const finItems = (STATE.finished && STATE.finished.items) || [];
  const wipItems = (STATE.wip && STATE.wip.items) || [];
  if (!finItems.length && !wipItems.length) return;
  const fIdx = findFinishedIdx(product);
  const wIdx = findWipIdx(product);
  const packKg = fIdx >= 0 ? packKgFromName(finItems[fIdx].name) : 0;
  const defPieces = jars > 0 ? jars : (packKg > 0 ? Math.round(kg / packKg) : 0);
  const stl = 'width:100%;padding:7px 8px;border-radius:7px;background:var(--bg-2);border:1px solid var(--border);color:var(--text);';
  const finOpts = '<option value="-1">— بدون إضافة للتام —</option>' + finItems.map((it, i) => '<option value="' + i + '"' + (i === fIdx ? ' selected' : '') + '>' + esc(it.location || '') + ' · ' + esc(it.category || '') + ' · ' + esc(it.name) + ' (صافى ' + fmt(it.net || 0, 0) + ')</option>').join('');
  const wipOpts = '<option value="-1">— لا خصم من الوسيط —</option>' + wipItems.map((it, i) => '<option value="' + i + '"' + (i === wIdx ? ' selected' : '') + '>' + esc(it.category || '') + ' · ' + esc(it.name) + ' (صافى ' + fmt(it.net || 0, 1) + ' كجم)</option>').join('');
  const body = '<div style="display:grid;gap:10px;font-size:13px;line-height:1.8;">'
    + '<div>المنتج: <strong>' + esc(product || '—') + '</strong> — إنتاج: <strong>' + fmt(kg, 3) + ' كجم</strong>' + (jars > 0 ? ' (<strong>' + fmt(jars, 0) + '</strong> برطمان)' : '') + (packKg > 0 ? ' · العبوة: ' + fmt(packKg * 1000, 0) + ' جم' : '') + '</div>'
    + '<div><label style="font-weight:800;display:block;margin-bottom:4px;">صنف المخزون التام (جاهز للبيع)</label><select id="slFin" style="' + stl + '">' + finOpts + '</select></div>'
    + '<div><label style="font-weight:800;display:block;margin-bottom:4px;">عدد القطع المضافة للتام</label><input id="slPieces" type="number" step="1" min="0" value="' + defPieces + '" style="' + stl + '"></div>'
    + '<div><label style="font-weight:800;display:block;margin-bottom:4px;">خصم من الوسيط (عند التجهيز)</label><select id="slWip" style="' + stl + '">' + wipOpts + '</select></div>'
    + '<div><label style="font-weight:800;display:block;margin-bottom:4px;">كمية الخصم من الوسيط (كجم) — صفّرها لو مفيش خصم</label><input id="slWipKg" type="number" step="0.001" min="0" value="' + (wIdx >= 0 ? kg : 0) + '" style="' + stl + '"></div>'
    + '<div style="font-size:11.5px;color:var(--text-3);">الاختيار بيتحفظ كربط تلقائي لنفس المنتج في المرات الجاية. تقدر تسيب الكميات صفر لتخطي الربط.</div>'
    + '</div>';
  openModal('🔗 ربط الإنتاج بالمخزون', body, async () => {
    const fi = Number(document.getElementById('slFin').value);
    const pieces = Number(document.getElementById('slPieces').value) || 0;
    const wi = Number(document.getElementById('slWip').value);
    const wkg = Number(document.getElementById('slWipKg').value) || 0;
    const srcDesc = batch ? ('تشغيلة ' + (batch.lotCode || '')) : (order ? ('أمر #' + (order.number != null ? order.number : '')) : '');
    let touched = false;
    if (fi >= 0 && pieces > 0 && finItems[fi]) {
      finItems[fi].net = (Number(finItems[fi].net) || 0) + pieces;
      saveFinLink(product, finItems[fi]);
      await saveFinished();
      touched = true;
      toast('✅ أُضيف ' + fmt(pieces, 0) + ' قطعة إلى «' + finItems[fi].name + '» في المخزون التام', 'success');
      if (typeof auditLog === 'function') await auditLog('finished.add', 'إضافة إنتاج «' + finItems[fi].name + '» +' + pieces + ' قطعة (' + srcDesc + ')');
    }
    if (wi >= 0 && wkg > 0 && wipItems[wi]) {
      wipItems[wi].net = Math.max(0, (Number(wipItems[wi].net) || 0) - wkg);
      saveWipLink(product, wipItems[wi]);
      await saveWip();
      touched = true;
      toast('✅ خُصم ' + fmt(wkg, 3) + ' كجم من وسيط «' + wipItems[wi].name + '»', 'success');
      if (typeof auditLog === 'function') await auditLog('wip.use', 'خصم وسيط «' + wipItems[wi].name + '» -' + wkg + ' كجم (' + srcDesc + ')');
    }
    if (touched) { try { await saveProDb(); } catch (e) {} }
    else toast('لم يتم ربط أي كميات بالمخزون', 'warning');
    renderAll();
  });
}
window.askStockLink = askStockLink;
async function saveSales() { return await writeJSON('sales.json', STATE.sales); }
async function saveDaily() { return await writeJSON('daily.json', STATE.daily); }
async function deliverSalesOrder(idx) {
  if (typeof requireDo === 'function' && !requireDo('sales.deliver')) return;
  const orders = (STATE.sales && STATE.sales.orders) || [];
  const o = orders[idx];
  if (!o || o.delivered) return;
  const finItems = (STATE.finished && STATE.finished.items) || [];
  const plan = [];
  const missing = [];
  (o.items || []).forEach(i => {
    const fi = findFinishedIdx(i.name, o.client === 'هيلثى اند تيستى' ? 'هيلثى اند تيستى' : '');
    if (fi >= 0) plan.push({ fi, qty: Number(i.qty) || 0, name: i.name });
    else missing.push(i.name);
  });
  const lines = plan.map(p => '• ' + finItems[p.fi].name + ': خصم ' + fmt(p.qty, 0) + ' (متاح ' + fmt(finItems[p.fi].net || 0, 0) + ')').join('\n');
  let msg = 'تسليم طلبيه ' + (o.client || '') + ' (' + ((o.items || []).length) + ' صنف) وخصم الكميات من المخزون التام؟\n' + lines;
  if (missing.length) msg += '\n⚠️ أصناف بلا مقابل في التام (هتتسجل كمُسلّمة بدون خصم): ' + missing.join('، ');
  if (!confirm(msg)) return;
  const notes = [];
  plan.forEach(p => {
    const before = Number(finItems[p.fi].net) || 0;
    finItems[p.fi].net = Math.max(0, before - p.qty);
    if (p.qty > before) notes.push(finItems[p.fi].name + ' (نقص ' + fmt(p.qty - before, 0) + ')');
  });
  o.delivered = true;
  o.deliveredAt = proToday();
  await saveFinished();
  await saveSales();
  if (typeof auditLog === 'function') await auditLog('sales.deliver', 'تسليم ' + (o.client || '') + ' — خصم ' + plan.length + ' صنف من التام' + (notes.length ? ' — ملاحظات: ' + notes.join('؛ ') : ''), { client: o.client || '', plan: plan.map(p => ({ name: p.name, qty: p.qty })), missing: missing, notes: notes });
  toast('✅ تم التسليم والخصم من المخزون التام', 'success');
  renderAll();
}
window.deliverSalesOrder = deliverSalesOrder;
// ============== استيراد شهري من Excel داخل المتصفح ==============
function _cellStr(v) { return v == null ? '' : String(v).trim(); }
function _isNumCell(v) { if (v === '' || v == null) return false; if (typeof v === 'number') return isFinite(v); const s = String(v).trim().replace(/,/g, ''); return s !== '' && !isNaN(Number(s)); }
function _numCell(v) { const n = Number(String(v == null ? '' : v).trim().replace(/,/g, '')); return isFinite(n) ? n : 0; }
function _padRows(rows) { let w = 0; rows.forEach(r => { w = Math.max(w, r.length); }); return rows.map(r => { const a = r.slice(); while (a.length < w) a.push(''); return a; }); }
function _findHeaderCols(hr) { const H = {}; hr.forEach((c, i) => { const s = _cellStr(c); if (s) (H[s] = H[s] || []).push(i); }); return H; }
function _groupByArr(arr, keyFn) { const g = {}; (arr || []).forEach(x => { const k = keyFn(x); (g[k] = g[k] || []).push(x); }); return g; }
function guessMatFamily(name) {
  const n = String(name || '');
  if (/سكر|ايريثر|بوليول/.test(n)) return 'سكريات';
  if (/كاكاو|شوكولاته|زبدة كاكاو|بديل/.test(n)) return 'شوكولاتة وكاكاو';
  if (/زيت|دهن/.test(n)) return 'زيوت ودهون';
  if (/مكسرات|لوز|بندق|جوز|فول|سمسم|تمر|زبيب|فاكهة|فراول|مانجو|ليمون|قرفة|قهوة|شاي|كركم|زنجبيل|هيل|قرنفل|يانسون|كراوية|شمر|نعناع|بابونج|خروب|بردقوش|مستكة|جنسنج|جراسينيا|سبيرولينا|كلوريلا|مورينجا|اشواجاندا|كالات|بكتين|اسباجول|بانثينول|بيوتين|ألياف|نشا/.test(n)) return 'إضافات ومكونات طبيعية';
  if (/ليثيسين|ليثيثين|غليسرين|جلسرين|فانيليا|أرومات|محسن|مستحلب|سكرالوز/.test(n)) return 'مضافات غذائية';
  if (/لبن|حليب|قشدة|زبدة|كريمة/.test(n)) return 'ألبان';
  if (/برطمان|غطاء|ملصق|عبوة|كيس|علبة|زجاجة|تغليف|ورق/.test(n)) return 'تغليف';
  return 'خامات أخرى';
}
function parseGenericBlocks(rowsIn) {
  const rows = _padRows(rowsIn);
  const skipLabels = ['مصنع جاناتشى', 'المخزن', 'تصنيع', 'مصنع', 'الخامات', 'الصنف'];
  const blocks = [];
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      if (_cellStr(row[c]) !== 'الصنف') continue;
      const H = _findHeaderCols(row);
      const nets = (H['الصافى'] || []).filter(x => x > c);
      if (!nets.length) continue;
      const netCol = nets[0];
      const perSize = nets.length > 1;
      const kindCols = (H['نوع العبوه'] || []).filter(x => x < c);
      const kindCol = kindCols.length ? kindCols[kindCols.length - 1] : -1;
      const mCol = kindCol >= 0 ? kindCol - 1 : c - 1;
      const bcCols = Object.keys(H).filter(k => k.indexOf('الباركود') === 0).reduce((a, k) => a.concat(H[k].filter(x => x < c)), []).sort((a, b) => a - b);
      const exSet = new Set([].concat(H['اضافه'] || [], H['صرف'] || [], H['الكميه'] || [], H['العدد'] || []));
      const sizeCols = [];
      for (let x = c + 1; x < netCol; x++) { if (!exSet.has(x) && _cellStr(row[x])) sizeCols.push(x); }
      let size2Col = -1, net2Col = -1;
      if (perSize) {
        net2Col = nets[1];
        for (let x = netCol + 1; x < net2Col; x++) { if (!exSet.has(x) && _cellStr(row[x])) { size2Col = x; break; } }
      }
      const countCol = (H['العدد'] || []).filter(x => x > c && x < netCol)[0];
      const qtyCol = (H['الكميه'] || []).filter(x => x > c && x < netCol)[0];
      blocks.push({ row0: r, nameCol: c, netCol, net2Col, perSize, kindCol, mCol, bcCols, sizeCols, size2Col, sizeLabels: sizeCols.map(sc => _cellStr(row[sc])), size2Label: size2Col >= 0 ? _cellStr(row[size2Col]) : '', countCol, qtyCol });
    }
  }
  const byCol = {};
  blocks.forEach(b => { (byCol[b.nameCol] = byCol[b.nameCol] || []).push(b); });
  const items = [];
  Object.keys(byCol).forEach(col => {
    const insts = byCol[col].slice().sort((a, b) => a.row0 - b.row0);
    insts.forEach((b, ii) => {
      const endRow = ii + 1 < insts.length ? insts[ii + 1].row0 : rows.length;
      let category = '';
      const startRow = ii === 0 ? 0 : insts[ii - 1].row0 + 1;
      for (let r = startRow; r < b.row0; r++) {
        const mc = _cellStr(rows[r][b.mCol]);
        if (mc && !_isNumCell(rows[r][b.mCol]) && !_cellStr(rows[r][b.nameCol]) && skipLabels.indexOf(mc) < 0) category = mc;
      }
      for (let r = b.row0 + 1; r < endRow; r++) {
        const row = rows[r];
        const mc = _cellStr(row[b.mCol]);
        const name = _cellStr(row[b.nameCol]);
        const kind = b.kindCol >= 0 ? _cellStr(row[b.kindCol]) : '';
        const bc = b.bcCols.length ? _cellStr(row[b.bcCols[0]]) : '';
        if (mc && !_isNumCell(row[b.mCol]) && !name && !kind && !bc && skipLabels.indexOf(mc) < 0) { category = mc; continue; }
        if (!name || name === 'الصنف') continue;
        const hasMarker = _isNumCell(row[b.mCol]) || !!kind || !!bc;
        if (!hasMarker) continue;
        const sizes = [];
        if (b.perSize) {
          (b.sizeCols || []).forEach((sc, si) => { sizes.push({ label: (b.sizeLabels || [])[si] || _cellStr(row[sc]), qty: 0, net: _isNumCell(row[b.netCol]) ? _numCell(row[b.netCol]) : null }); });
          if (b.size2Col >= 0) sizes.push({ label: b.size2Label || _cellStr(row[b.size2Col]), qty: 0, net: _isNumCell(row[b.net2Col]) ? _numCell(row[b.net2Col]) : null });
        } else {
          (b.sizeCols || []).forEach((sc, si) => { sizes.push({ label: (b.sizeLabels || [])[si] || _cellStr(row[sc]), qty: 0, net: null }); });
        }
        let net;
        if (b.perSize) net = sizes.reduce((s, x) => s + (Number(x.net) || 0), 0);
        else net = _isNumCell(row[b.netCol]) ? _numCell(row[b.netCol]) : 0;
        items.push({ name, pack: kind, barcode: bc, category, sizes, net, count: b.countCol != null ? _numCell(row[b.countCol]) : 0, qty: b.qtyCol != null ? _numCell(row[b.qtyCol]) : 0 });
      }
    });
  });
  return items;
}
function _sheetRows(wb, sn) { return _padRows(XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, defval: '', raw: true })); }
function _previewTable(headers, rowsHtml) {
  return '<div style="overflow:auto;max-height:300px;margin-top:8px;"><table class="pro-table" style="margin-bottom:0;"><thead><tr>' + headers.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div>';
}
async function importInventoryWorkbook(wb, fname, auto) {
  const all = [];
  wb.SheetNames.forEach(sn => {
    if (sn.indexOf('نسخه') >= 0) return;
    parseGenericBlocks(_sheetRows(wb, sn)).forEach(it => all.push({ sheet: sn, name: it.name, net: it.net }));
  });
  if (!all.length) { toast('لم يتم العثور على خامات في الملف', 'warning'); return; }
  const grouped = {};
  all.forEach(x => { const key = normalizeMaterialName(x.name) || x.name; grouped[key] = grouped[key] || { key, names: {}, net: 0 }; grouped[key].net += Number(x.net) || 0; grouped[key].names[x.name] = true; });
  const agg = {};
  Object.keys(grouped).forEach(k => { agg[k] = grouped[k].net; });
  const mats = (STATE.inventory && STATE.inventory.materials) || [];
  const rowsHtml = Object.keys(agg).map(k => {
    const exists = mats.some(m => m.name === k);
    const src = Object.keys(grouped[k].names).join('، ');
    return '<tr><td>' + esc(k) + '</td><td>' + fmt(agg[k], 3) + '</td><td>' + (exists ? 'موجودة — تحديث' : '<span style="color:var(--warning);font-weight:800;">جديدة — إضافة</span>') + '</td><td style="font-size:11px;color:var(--text-3);">' + esc(src) + '</td></tr>';
  }).join('');
  const summary = '<div><strong>ملف الخامات:</strong> ' + esc(fname) + ' — ' + Object.keys(agg).length + ' خامة بعد التجميع.</div><div style="color:var(--text-3);font-size:12px;">الخامات غير الموجودة في الشيت هتتحفظ بكمياتها الحالية. ده هيبقى جرد الشهر الجديد.</div>';
  await maybePreview('📥 معاينة استيراد الخامات', summary + _previewTable(['الخامة في البرنامج', 'الصافى (كجم)', 'الحالة', 'أسماء الشيت'], rowsHtml), async () => {
    const todays = proToday();
    const beforeRemaining = {};
    computeInventoryStatus().materials.forEach(m => { beforeRemaining[m.name] = Math.max(0, Number(m.remaining) || 0); });
    STATE.inventory.materials = STATE.inventory.materials || [];
    const updated = [], added = [];
    Object.keys(agg).forEach(key => {
      const q = agg[key];
      const ex = STATE.inventory.materials.find(m => m.name === key);
      if (ex) { ex.initial = q; ex.consumed = 0; ex.remaining = q; ex.snapshot_date = todays; updated.push(key); }
      else { STATE.inventory.materials.push({ name: key, unit: 'كجم', initial: q, consumed: 0, remaining: q, price: 0, minStock: 0, category: guessMatFamily(key), snapshot_date: todays }); added.push(key); }
    });
    STATE.inventory.materials.forEach(m => {
      if (!Object.prototype.hasOwnProperty.call(agg, m.name)) { m.initial = beforeRemaining[m.name] || 0; m.consumed = 0; m.remaining = m.initial; m.snapshot_date = todays; }
    });
    STATE.inventory.snapshot_date = todays;
    STATE.inventory.source = fname;
    await saveInventory();
    if (typeof auditLog === 'function') await auditLog('inventory.import', 'استيراد شهري: تحديث ' + updated.length + ' + إضافة ' + added.length + ' (' + fname + ')');
    toast('✅ تم استيراد الخامات: ' + updated.length + ' تحديث و' + added.length + ' جديدة', 'success');
    renderAll();
  }, auto);
}
async function importFinishedWorkbook(wb, fname, auto) {
  const items = [];
  const seen = new Set();
  wb.SheetNames.forEach(sn => {
    if (sn.indexOf('نسخه') >= 0) return;
    const location = /هلثى|هيلثى|Healthy/i.test(sn) ? 'هيلثى اند تيستى' : (/فلافيدا/.test(sn) ? 'فلافيدا' : 'مصنع جاناتشى');
    parseGenericBlocks(_sheetRows(wb, sn)).forEach(it => {
      const key = location + '|' + it.category + '|' + it.name + '|' + (it.barcode || '');
      if (seen.has(key)) return;
      seen.add(key);
      items.push({ location, category: it.category, name: it.name, pack: it.pack, barcode: it.barcode, sizes: it.sizes, net: it.net });
    });
  });
  if (!items.length) { toast('لم يتم العثور على مخزون تام في الملف', 'warning'); return; }
  const rowsHtml = items.slice(0, 40).map(it => '<tr><td>' + esc(it.location) + '</td><td>' + esc(it.category || '—') + '</td><td>' + esc(it.name) + '</td><td>' + fmt(it.net || 0, 0) + '</td></tr>').join('');
  const summary = '<div><strong>المخزون التام:</strong> ' + esc(fname) + ' — ' + items.length + ' صنف.</div><div style="color:var(--warning);font-size:12px;">⚠️ الاستيراد هيستبدل المخزون التام الحالي بالكامل ببيانات الشيت.</div>';
  await maybePreview('📥 معاينة استيراد المخزون التام', summary + _previewTable(['الموقع', 'النوع', 'الصنف', 'الصافى (قطعة)'], rowsHtml), async () => {
    STATE.finished = { updatedAt: proToday(), source: fname, items };
    await saveFinished();
    if (typeof auditLog === 'function') await auditLog('finished.import', 'استيراد تام شهري: ' + items.length + ' صنف (' + fname + ')');
    toast('✅ تم استيراد المخزون التام (' + items.length + ' صنف)', 'success');
    renderAll();
  }, auto);
}
async function importWipWorkbook(wb, fname, auto) {
  const items = [];
  const seen = new Set();
  wb.SheetNames.forEach(sn => {
    if (sn.indexOf('نسخه') >= 0) return;
    parseGenericBlocks(_sheetRows(wb, sn)).forEach(it => {
      const key = it.category + '|' + it.name + '|' + (it.pack || '');
      if (seen.has(key)) return;
      seen.add(key);
      items.push({ name: it.name, pack: it.pack, category: it.category, count: it.count, qty: it.qty, net: it.net });
    });
  });
  if (!items.length) { toast('لم يتم العثور على وسيط في الملف', 'warning'); return; }
  const rowsHtml = items.slice(0, 40).map(it => '<tr><td>' + esc(it.category || '—') + '</td><td>' + esc(it.name) + '</td><td>' + fmt(it.net || 0, 1) + '</td></tr>').join('');
  const summary = '<div><strong>المخزون الوسيط:</strong> ' + esc(fname) + ' — ' + items.length + ' صنف.</div><div style="color:var(--warning);font-size:12px;">⚠️ الاستيراد هيستبدل الوسيط الحالي بالكامل ببيانات الشيت.</div>';
  await maybePreview('📥 معاينة استيراد المخزون الوسيط', summary + _previewTable(['النوع', 'الصنف', 'الصافى (كجم)'], rowsHtml), async () => {
    STATE.wip = { updatedAt: proToday(), source: fname, items };
    await saveWip();
    if (typeof auditLog === 'function') await auditLog('wip.import', 'استيراد وسيط شهري: ' + items.length + ' صنف (' + fname + ')');
    toast('✅ تم استيراد المخزون الوسيط (' + items.length + ' صنف)', 'success');
    renderAll();
  }, auto);
}
function _parseSalesSheet(rowsIn, sheetName, fname) {
  const rows = _padRows(rowsIn);
  const titleText = rows.slice(0, 5).map(r => r.map(_cellStr).join(' ')).join(' ');
  let orderDate = '';
  const dm = titleText.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
  if (dm) { const y = dm[3].length === 2 ? '20' + dm[3] : dm[3]; orderDate = y + '-' + dm[2].padStart(2, '0') + '-' + dm[1].padStart(2, '0'); }
  let month = '';
  const mm = String(fname || '').match(/(\d{4})-(\d{1,2})/);
  if (mm) month = mm[1] + '-' + mm[2].padStart(2, '0');
  let hr = -1, nameCol = -1;
  for (let r = 0; r < Math.min(rows.length, 15); r++) {
    let c1 = rows[r].findIndex(x => _cellStr(x) === 'الصنف');
    if (c1 < 0) c1 = rows[r].findIndex(x => _cellStr(x) === 'اسم المصنع');
    if (c1 >= 0) { hr = r; nameCol = c1; break; }
  }
  if (hr < 0) return null;
  const H = _findHeaderCols(rows[hr]);
  const qtyCol = ['العدد', 'الكميه', 'طلبيه'].map(h => (H[h] || []).filter(x => x > nameCol)[0]).find(x => x != null);
  const totalCol = (H['اجمالى القطع'] || []).filter(x => x > nameCol)[0];
  const factoryCol = (H['اسم المصنع'] || []).filter(x => x > nameCol)[0];
  const priceCol = (H['السعر'] || []).filter(x => x > nameCol)[0];
  const packCol = [].concat(H['نوع العبوه'] || [], H['شكولاته'] || []).filter(x => x > nameCol)[0];
  const items = [];
  for (let r = hr + 1; r < rows.length; r++) {
    const row = rows[r];
    const nm = _cellStr(row[nameCol]);
    if (!nm || nm === 'الإجمالي' || nm === 'الاجمالى') {
      if (items.length && (!nm || nm.indexOf('اجمال') >= 0)) break;
      continue;
    }
    let qty = 0;
    if (qtyCol != null) qty = _numCell(row[qtyCol]);
    else if (totalCol != null) qty = _numCell(row[totalCol]);
    else if (factoryCol != null) qty = 1;
    else continue;
    items.push({ name: nm, pack: packCol != null ? _cellStr(row[packCol]) : '', qty, price: priceCol != null ? _numCell(row[priceCol]) : 0 });
  }
  if (!items.length) return null;
  let client = String(sheetName || '').replace(/\d+$/, '').trim();
  if (/^هلثى$/.test(client)) client = 'هيلثى اند تيستى';
  if (!client) client = String(fname || '').replace(/\.xlsx$/i, '');
  if (!month) month = orderDate ? orderDate.slice(0, 7) : proToday().slice(0, 7);
  return { client, month, orderDate, note: '', items };
}
async function importSalesWorkbook(wb, fname) {
  const parsedOrders = [];
  wb.SheetNames.forEach(sn => {
    if (sn.indexOf('نسخه') >= 0) return;
    const o = _parseSalesSheet(_sheetRows(wb, sn), sn, fname);
    if (o) parsedOrders.push(o);
  });
  if (!parsedOrders.length) { toast('لم يتم العثور على طلبيات مبيعات في الملف', 'warning'); return; }
  const rowsHtml = parsedOrders.slice(0, 60).map(o => '<tr><td>' + esc(o.client) + '</td><td>' + esc(o.orderDate || '—') + '</td><td>' + (o.items || []).length + '</td><td>' + fmt((o.items || []).reduce((s, i) => s + (Number(i.qty) || 0), 0), 0) + '</td></tr>').join('');
  const summary = '<div><strong>طلبيات المبيعات:</strong> ' + esc(fname) + ' — ' + parsedOrders.length + ' طلبية.</div><div style="color:var(--text-3);font-size:12px;">الطلبيات هتتضاف للمبيعات الحالية (بدون تكرار). التسليم والخصم من التام بيتم من زر «تسليم» داخل كل طلبية.</div>';
  openModal('📥 معاينة استيراد المبيعات', summary + _previewTable(['العميل', 'التاريخ', 'أصناف', 'قطع'], rowsHtml), async () => {
    STATE.sales = STATE.sales || { orders: [] };
    STATE.sales.orders = STATE.sales.orders || [];
    const keyOf = oo => (oo.client || '') + '|' + (oo.month || '') + '|' + (oo.orderDate || '') + '|' + (oo.note || '') + '|' + ((oo.items || []).length) + '|' + ((((oo.items || [])[0] || {}).name) || '');
    const existing = new Set(STATE.sales.orders.map(keyOf));
    let added = 0;
    parsedOrders.forEach(o => { const k = keyOf(o); if (!existing.has(k)) { STATE.sales.orders.push(o); existing.add(k); added++; } });
    await saveSales();
    if (typeof auditLog === 'function') await auditLog('sales.import', 'استيراد مبيعات شهري: +' + added + ' طلبية (' + fname + ')');
    toast('✅ تمت إضافة ' + added + ' طلبية مبيعات جديدة', 'success');
    renderAll();
  });
}
function _serialToDate(v) {
  const s = _cellStr(v);
  if (typeof v === 'number' && v > 20000 && v < 80000) { const d = new Date(Date.UTC(1899, 11, 30) + v * 86400000); return d.toISOString().slice(0, 10); }
  const m = s.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
  if (m) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; return y + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0'); }
  return '';
}
function parseDailySheet(rowsIn) {
  const rows = _padRows(rowsIn);
  const entries = [], samples = [];
  let hr = -1;
  for (let r = 0; r < rows.length; r++) { if (rows[r].filter(x => _cellStr(x) === 'المخزن').length >= 2) { hr = r; break; } }
  if (hr < 0) return { entries, samples };
  const dateRow = hr > 0 ? rows[hr - 1] : [];
  const starts = [];
  rows[hr].forEach((c, i) => { if (_cellStr(c) === 'المخزن') starts.push(i); });
  starts.forEach((st, bi) => {
    const end = bi + 1 < starts.length ? starts[bi + 1] : rows[hr].length;
    const date = _serialToDate(dateRow[st]);
    const H = {};
    rows[hr].forEach((c, i) => { if (i >= st && i < end) H[_cellStr(c)] = i; });
    const itemCol = H['الصنف'];
    const qtyCol = H['الكميه'] != null ? H['الكميه'] : H['العدد'];
    const noteCol = H['ملاحظات'];
    if (itemCol == null) return;
    for (let r = hr + 1; r < rows.length; r++) {
      const row = rows[r];
      const name = _cellStr(row[itemCol]);
      if (name && (name.indexOf('عينه') >= 0 || name.indexOf('عينة') >= 0)) { samples.push({ date, name, qty: qtyCol != null ? _numCell(row[qtyCol]) : 0, note: noteCol != null ? _cellStr(row[noteCol]) : '', store: _cellStr(rows[hr][st]) }); continue; }
      if (!name || !date) continue;
      entries.push({ date, store: _cellStr(rows[hr][st]), item: name, qty: qtyCol != null ? _numCell(row[qtyCol]) : 0, note: noteCol != null ? _cellStr(row[noteCol]) : '' });
    }
  });
  return { entries, samples };
}
async function importDailyWorkbook(wb, fname) {
  const allEntries = [], allSamples = [];
  wb.SheetNames.forEach(sn => {
    if (sn.indexOf('نسخه') >= 0) return;
    const res = parseDailySheet(_sheetRows(wb, sn));
    res.entries.forEach(e => allEntries.push(e));
    res.samples.forEach(s => allSamples.push(s));
  });
  if (!allEntries.length && !allSamples.length) { toast('لم يتم العثور على عمل يومي في الملف', 'warning'); return; }
  const summary = '<div><strong>العمل اليومي:</strong> ' + esc(fname) + ' — ' + allEntries.length + ' حركة و' + allSamples.length + ' عينة.</div><div style="color:var(--text-3);font-size:12px;">الحركات هتتضاف للأرشيف الحالي بدون تكرار.</div>';
  openModal('📥 معاينة استيراد العمل اليومي', summary, async () => {
    STATE.daily = STATE.daily || { entries: [], samples: [] };
    STATE.daily.entries = STATE.daily.entries || [];
    STATE.daily.samples = STATE.daily.samples || [];
    const ek = new Set(STATE.daily.entries.map(e => (e.date || '') + '|' + (e.store || '') + '|' + (e.item || '') + '|' + (e.qty || 0) + '|' + (e.note || '')));
    let addedE = 0;
    allEntries.forEach(e => { const k = (e.date || '') + '|' + (e.store || '') + '|' + (e.item || '') + '|' + (e.qty || 0) + '|' + (e.note || ''); if (!ek.has(k)) { STATE.daily.entries.push(e); ek.add(k); addedE++; } });
    const sk = new Set(STATE.daily.samples.map(s => (s.date || '') + '|' + (s.name || '') + '|' + (s.qty || 0)));
    let addedS = 0;
    allSamples.forEach(s => { const k = (s.date || '') + '|' + (s.name || '') + '|' + (s.qty || 0); if (!sk.has(k)) { STATE.daily.samples.push(s); sk.add(k); addedS++; } });
    await saveDaily();
    if (typeof auditLog === 'function') await auditLog('daily.import', 'استيراد عمل يومي: +' + addedE + ' حركة، +' + addedS + ' عينة (' + fname + ')');
    toast('✅ تمت إضافة ' + addedE + ' حركة يومية و' + addedS + ' عينة', 'success');
    renderAll();
  });
}
function classifyMonthlyFile(fname, wb) {
  const f = String(fname || '');
  if (/خامات/i.test(f)) return 'inventory';
  if (/وسيط/i.test(f)) return 'wip';
  if (/تام|فلافيدا|جاهز/i.test(f)) return 'finished';
  if (/عمل|يومى|يومي/i.test(f)) return 'daily';
  if (/طلبيات|عملاء|مبيعات|محل|جمله|رويل|فتح|هلثى|هيلثى|ماركت/i.test(f)) return 'sales';
  const names = wb.SheetNames.join(' ');
  if (/وسيط/.test(names)) return 'wip';
  if (/خامات/.test(names)) return 'inventory';
  try {
    const txt = JSON.stringify(_sheetRows(wb, wb.SheetNames[0]).slice(0, 5));
    if (txt.indexOf('المخزن') >= 0) return 'daily';
    if (/الباركود/.test(txt)) return 'finished';
  } catch (e) {}
  return '';
}
async function maybePreview(title, body, apply, auto) {
  if (auto) { await apply(); return; }
  openModal(title, body, apply);
}
async function importMonthlyFile(file, auto) {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const fname = file.name;
  const kind = classifyMonthlyFile(fname, wb);
  if (kind === 'inventory') return importInventoryWorkbook(wb, fname, auto);
  if (kind === 'finished') return importFinishedWorkbook(wb, fname, auto);
  if (kind === 'wip') return importWipWorkbook(wb, fname, auto);
  if (kind === 'sales') return importSalesWorkbook(wb, fname);
  if (kind === 'daily') return importDailyWorkbook(wb, fname);
  toast('تعذّر تصنيف الملف «' + fname + '» — سمّي الملف بكلمة (خامات/وسيط/تام/طلبيات/عمل يومى) وحاول تاني', 'warning');
}
async function handleMonthlyImport(input, auto) {
  const files = [...(input.files || [])];
  input.value = '';
  if (!files.length) return;
  if (typeof XLSX === 'undefined') { toast('مكتبة Excel (SheetJS) غير محملة — تأكد من vendor/xlsx.full.min.js', 'danger'); return; }
  for (const f of files) {
    try { await importMonthlyFile(f, auto); }
    catch (e) { toast('خطأ في ملف ' + f.name + ': ' + e.message, 'danger'); }
  }
}
window.handleMonthlyImport = handleMonthlyImport;
function openMonthlyImport() { const el = document.getElementById('monthlyImportFile'); if (el) el.click(); }
window.openMonthlyImport = openMonthlyImport;
async function handleAutoImport(input) { await handleMonthlyImport(input, true); }
window.handleAutoImport = handleAutoImport;
// ============== PDFs للمخزون التام والوسيط والمبيعات ==============
window.exportFinishedPDF = function() {
  const items = (STATE.finished && STATE.finished.items) || [];
  if (!items.length) { toast('مفيش مخزون تام للتصدير', 'warning'); return; }
  const byLoc = _groupByArr(items, it => it.location || 'بدون موقع');
  const body = Object.keys(byLoc).map(loc => {
    const byCat = _groupByArr(byLoc[loc], it => it.category || 'بدون نوع');
    let h = '<h3>' + esc(loc) + ' — ' + byLoc[loc].length + ' صنف</h3>';
    Object.keys(byCat).forEach(cat => {
      h += '<div class="sub" style="margin:8px 0 4px"><strong>' + esc(cat) + '</strong></div><table><thead><tr><th>الصنف</th><th>نوع العبوة</th><th>الصافى (قطعة)</th><th>الباركود</th></tr></thead><tbody>';
      byCat[cat].forEach(it => { h += '<tr><td>' + esc(it.name) + '</td><td>' + esc(it.pack || '—') + '</td><td>' + fmt(it.net || 0, 0) + '</td><td>' + ((it.barcode && it.barcode !== '0') ? esc(it.barcode) : '—') + '</td></tr>'; });
      h += '</tbody></table>';
    });
    return h;
  }).join('');
  exportReportPDF('المخزون التام — جاهز للبيع', items.length + ' صنف — جرد ' + (((STATE.finished || {}).updatedAt) || ''), body, pdfCleanName(`المخزون_التام_${new Date().toISOString().slice(0,10)}`, 'finished.pdf'));
};
window.exportWipPDF = function() {
  const items = (STATE.wip && STATE.wip.items) || [];
  if (!items.length) { toast('مفيش مخزون وسيط للتصدير', 'warning'); return; }
  const byCat = _groupByArr(items, it => it.category || 'بدون نوع');
  const body = Object.keys(byCat).map(cat => {
    let h = '<h3>' + esc(cat) + ' — ' + byCat[cat].length + ' صنف</h3><table><thead><tr><th>الصنف</th><th>نوع العبوة</th><th>العدد</th><th>الكمية</th><th>الصافى (كجم)</th></tr></thead><tbody>';
    byCat[cat].forEach(it => { h += '<tr><td>' + esc(it.name) + '</td><td>' + esc(it.pack || '—') + '</td><td>' + fmt(it.count || 0, 0) + '</td><td>' + fmt(it.qty || 0, 2) + '</td><td>' + fmt(it.net || 0, 1) + '</td></tr>'; });
    h += '</tbody></table>';
    return h;
  }).join('');
  exportReportPDF('المخزون الوسيط — نصف مصنّع', items.length + ' صنف — جرد ' + (((STATE.wip || {}).updatedAt) || ''), body, pdfCleanName(`المخزون_الوسيط_${new Date().toISOString().slice(0,10)}`, 'wip.pdf'));
};
window.exportSalesPDF = function() {
  const orders = ((STATE.sales || {}).orders) || [];
  if (!orders.length) { toast('مفيش مبيعات للتصدير', 'warning'); return; }
  const body = orders.map(o => {
    const rows = (o.items || []).map((i, ix) => '<tr><td>' + (ix + 1) + '</td><td>' + esc(i.name) + '</td><td>' + esc(i.pack || '—') + '</td><td>' + fmt(i.qty || 0, 0) + '</td><td>' + fmt(i.price || 0, 2) + '</td></tr>').join('');
    const tot = (o.items || []).reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.price) || 0), 0);
    return '<div class="item-wrap"><h3>' + esc(o.client || 'عميل') + ' — ' + esc(o.orderDate || o.month || '') + '</h3><div class="sub" style="margin:4px 0 6px">الحالة: ' + (o.delivered ? ('🚚 سُلّمت ' + esc(o.deliveredAt || '')) : 'قيد التجهيز') + (o.note ? ' · ' + esc(o.note) : '') + '</div><table><thead><tr><th>#</th><th>الصنف</th><th>العبوة</th><th>الكمية</th><th>السعر</th></tr></thead><tbody>' + rows + '<tr class="tot"><td></td><td>الإجمالي</td><td></td><td></td><td>' + fmt(tot, 2) + '</td></tr></tbody></table></div>';
  }).join('');
  exportReportPDF('طلبيات المبيعات والتوزيع', orders.length + ' طلبية', body, pdfCleanName(`المبيعات_والطلبيات_${new Date().toISOString().slice(0,10)}`, 'sales.pdf'));
};
window.exportAllOrdersPDF = function() {
  // Ensure all orders have number field
  (STATE.orders.orders || []).forEach((o, i) => { if (o.number === undefined || o.number === null) o.number = i + 1; });
  const orders = (STATE.orders.orders || []).slice().sort((a, b) => Number(a.number || 0) - Number(b.number || 0));
  if (!orders.length) { toast('مفيش أوامر للتصدير', 'warning'); return; }
  const body = orders.map(o => {
    const r = orderRecipe(o);
    const cons = calcOrderConsumption(o);
    const keys = Object.keys(cons).sort((a, b) => cons[b] - cons[a]);
    const rows = keys.map((m, i) => `<tr><td>${i + 1}</td><td>${esc(m)}</td><td>${fmt(cons[m], 3)}</td></tr>`).join('');
    const tot = keys.reduce((s, k) => s + (Number(cons[k]) || 0), 0);
    return `<div class="item-wrap"><h3>أمر إنتاج #${esc(o.number || '—')} — ${esc(r ? r.name : (o.recipe_name || ''))}${r ? ' (' + esc(r.code) + ')' : ''}</h3><div class="sub" style="margin:4px 0 6px">التاريخ: ${esc(o.date || '—')} · الكمية: ${fmt(o.quantity, 2)} ${esc(o.unit || 'كجم')} · المسؤول: ${esc(o.operator || '—')} · الحالة: ${esc(o.status || '')} · LOT: ${esc(o.lot || '—')}</div><table><thead><tr><th>#</th><th>الخامة المستهلكة (شامل الملحقات والبدائل)</th><th>الكمية (كجم)</th></tr></thead><tbody>${rows}<tr class="tot"><td></td><td>الإجمالي</td><td>${fmt(tot, 3)}</td></tr></tbody></table></div>`;
  }).join('');
  exportReportPDF('كل أوامر الإنتاج', orders.length + ' أمر — بالخامات والملحقات', body, pdfCleanName(`أوامر_الإنتاج_${new Date().toISOString().slice(0,10)}`, 'orders.pdf'));
};
window.exportInventoryExcel = async function() {
  if (typeof ExcelJS === 'undefined') { toast('مكتبة Excel غير محملة بعد', 'danger'); return; }
  const st = computeInventoryStatus();
  const headers = ['الخامة', 'الوحدة', 'الجرد الأولي', 'المستهلك', 'المتبقي', 'سعر الوحدة', 'قيمة المتبقي'];
  const rows = [];
  let totVal = 0;
  (st.materials || []).forEach(m => { const v = (Number(m.remaining) || 0) * (Number(m.price) || 0); totVal += v; rows.push([m.name, m.unit || 'كجم', Number(m.initial) || 0, Number(m.consumed) || 0, Number(m.remaining) || 0, Number(m.price) || 0, Number(v.toFixed(2))]); });
  rows.push(['الإجمالي', '', '', '', '', '', Number(totVal.toFixed(2))]);
  const wb = new ExcelJS.Workbook();
  decSheet(wb, 'المخزون الحالي', { headers, rows, widths:[32,10,14,14,14,12,16], landscape:true, totalLastRow:true,
    title:'المخزون الحالي', subtitle:(st.materials || []).length + ' خامة' });
  if (await decDownloadWorkbook(wb, `المخزون_الحالي_${new Date().toISOString().slice(0, 10)}.xlsx`)) toast('✅ تم تصدير المخزون Excel', 'success');
};
window.exportInventoryPDF = function() {
  const st = computeInventoryStatus();
  let totVal = 0;
  const rows = (st.materials || []).map(m => { const v = (Number(m.remaining) || 0) * (Number(m.price) || 0); totVal += v; return `<tr><td>${esc(m.name)}</td><td>${esc(m.unit || 'كجم')}</td><td>${fmt(m.initial, 3)}</td><td>${fmt(m.consumed, 3)}</td><td>${fmt(m.remaining, 3)}</td><td>${fmt(m.price, 2)}</td><td>${fmt(v, 2)}</td></tr>`; }).join('');
  const body = `<table><thead><tr><th>الخامة</th><th>الوحدة</th><th>الجرد الأولي</th><th>المستهلك</th><th>المتبقي</th><th>سعر الوحدة</th><th>قيمة المتبقي</th></tr></thead><tbody>${rows}<tr class="tot"><td colspan="6">إجمالي قيمة المخزون</td><td>${fmt(totVal, 2)}</td></tr></tbody></table>`;
  exportReportPDF('المخزون الحالي', (st.materials || []).length + ' خامة', body, pdfCleanName(`المخزون_الحالي_${new Date().toISOString().slice(0,10)}`, 'inventory.pdf'));
};
window.exportBatchesExcel = async function() {
  if (typeof ExcelJS === 'undefined') { toast('مكتبة Excel غير محملة بعد', 'danger'); return; }
  ensureProDb();
  const batches = (STATE.proDb.batches || []).filter(b => b.status !== 'ملغي').sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  if (!batches.length) { toast('مفيش تشغيلات منفذة للتصدير', 'warning'); return; }
  const headers = ['التاريخ', 'رقم الأمر', 'الريسيبي', 'اللوت', 'منتج (كجم)', 'هالك %', 'انحراف %', 'حالة ضبط الجودة', 'تكلفة مخطط', 'تكلفة فعلي'];
  const rows = batches.map(b => { const q = (typeof batchQc === 'function') ? batchQc(b) : null; return [b.date || '', '#' + (b.orderNumber != null ? b.orderNumber : ''), b.recipeName || '', b.lotCode || '', Number(b.producedKg) || 0, Number(b.totals && b.totals.wastePct) || 0, Number(b.totals && b.totals.variancePct) || 0, q ? q.status : '', Number(b.totals && b.totals.plannedCost) || 0, Number(b.totals && b.totals.actualCost) || 0]; });
  const detH = ['التاريخ', 'رقم الأمر', 'الخامة', 'مخطط', 'فعلي', 'الفرق %'];
  const det = [];
  batches.forEach(b => (b.ingredients || []).forEach(i => det.push([b.date || '', '#' + (b.orderNumber != null ? b.orderNumber : ''), i.material || '', Number(i.planned) || 0, Number(i.actual) || 0, Number(i.variancePct) || 0])));
  const wb = new ExcelJS.Workbook();
  decSheet(wb, 'التشغيلات المنفذة', { headers, rows, widths:[12,10,30,15,12,9,10,15,13,13], landscape:true });
  decSheet(wb, 'تفاصيل خامات التشغيلات', { headers:detH, rows:det, widths:[12,10,30,12,12,10], landscape:true });
  if (await decDownloadWorkbook(wb, `التشغيلات_المنفذة_${new Date().toISOString().slice(0, 10)}.xlsx`)) toast('✅ تم تصدير التشغيلات Excel', 'success');
};
window.exportBatchesPDF = function() {
  ensureProDb();
  const batches = (STATE.proDb.batches || []).filter(b => b.status !== 'ملغي').sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  if (!batches.length) { toast('مفيش تشغيلات منفذة للتصدير', 'warning'); return; }
  const body = batches.map(b => {
    const q = (typeof batchQc === 'function') ? batchQc(b) : null;
    const rows = (b.ingredients || []).map((i, x) => `<tr><td>${x + 1}</td><td>${esc(i.material || '')}</td><td>${fmt(i.planned, 3)}</td><td>${fmt(i.actual, 3)}</td><td>${fmt(i.variancePct, 2)}%</td></tr>`).join('');
    return `<div class="item-wrap"><h3>تشغيلة أمر #${esc(b.orderNumber != null ? b.orderNumber : '')} — ${esc(b.recipeName || '')}</h3><div class="sub" style="margin:4px 0 6px">التاريخ: ${esc(b.date || '—')} · لوت: ${esc(b.lotCode || '—')} · منتج: ${fmt(b.producedKg, 2)} كجم · هالك: ${fmt(b.totals && b.totals.wastePct, 2)}% · انحراف: ${fmt(b.totals && b.totals.variancePct, 2)}% · ضبط الجودة: ${esc(q ? q.status : '—')}</div><table><thead><tr><th>#</th><th>الخامة</th><th>مخطط (كجم)</th><th>فعلي (كجم)</th><th>الفرق %</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }).join('');
  exportReportPDF('التشغيلات المنفذة', batches.length + ' تشغيلة — بالانحرافات', body, pdfCleanName(`التشغيلات_المنفذة_${new Date().toISOString().slice(0,10)}`, 'batches.pdf'));
};

// === 11) ⚡ Command Palette (Ctrl+K) — ميزة ERP عالمية ===
const CMD_LIST = [
  { icon: '🍫', title: 'إضافة ريسيبي جديد', desc: 'افتح محرر ريسيبي فاضي', kbd: 'N', action: () => $('#newRecipeBtn')?.click() },
  { icon: '🏭', title: 'أمر إنتاج جديد', desc: 'سجّل أمر إنتاج جديد', kbd: 'O', action: () => $('#newOrderBtn')?.click() },
  { icon: '📋', title: 'انتقل لتبويب الريسيبيهات', desc: 'عرض كل التركيبات', kbd: '1', action: () => document.querySelector('[data-tab="recipes"]')?.click() },
  { icon: '🏭', title: 'انتقل لتبويب الأوامر', desc: 'عرض كل أوامر الإنتاج', kbd: '2', action: () => document.querySelector('[data-tab="orders"]')?.click() },
  { icon: '📦', title: 'انتقل لتبويب المخزون', desc: 'عرض حالة المخزون والخامات', kbd: '3', action: () => document.querySelector('[data-tab="inventory"]')?.click() },
  { icon: '🔎', title: 'تتبع لوت / استدعاء', desc: 'من المورد لحد العميل — Traceability', action: () => openTraceability() },
  { icon: '🧮', title: 'جرد فعلي للمخزون', desc: 'عدّ المخزون وسجّل الفروق', action: () => openStocktakeModal() },
  { icon: '💰', title: 'فتح نظام المرتبات والحضور', desc: 'إدارة الموظفين والمرتبات', action: () => $('#btnPayroll')?.click() },
  { icon: '📊', title: 'تصدير كل الريسيبيهات إلى Excel', desc: 'ملف إكسل منظّم بكل التركيبات — Ctrl+Shift+E', kbd: 'Ctrl+Shift+E', action: () => window.exportAllRecipesExcel() },
  { icon: '💾', title: 'نسخة احتياطية الآن', desc: 'احفظ كل البيانات في فولدر backups', action: () => $('#btnBackup')?.click() },
  { icon: '🎨', title: 'تبديل الثيم (داكن/فاتح)', desc: 'غيّر مظهر البرنامج', action: () => $('.theme-toggle')?.click() },
  { icon: '🔍', title: 'البحث في الريسيبيهات', desc: 'افتح خانة البحث', action: () => { document.querySelector('[data-tab="recipes"]')?.click(); setTimeout(() => $('#recSearch')?.focus(), 100); } },
  { icon: '⚡', title: 'فلتر: حساسية فقط', desc: 'عرض ريسيبيهات الحساسية', action: () => { document.querySelector('[data-tab="recipes"]')?.click(); setTimeout(() => { const f = $('#fltCat'); if (f) { f.value = 'حساسية'; f.dispatchEvent(new Event('change')); } }, 100); } },
  { icon: '🥤', title: 'فلتر: المشروبات فقط', desc: 'عرض المشروبات', action: () => { document.querySelector('[data-tab="recipes"]')?.click(); setTimeout(() => { const f = $('#fltCat'); if (f) { f.value = 'مشروبات'; f.dispatchEvent(new Event('change')); } }, 100); } },
  { icon: '🎉', title: 'احتفال 🎊', desc: 'رشة كونفيتي بصرية', action: () => window.celebrate(100) },
  { icon: '🎹', title: 'عرض كل الشورتكتس', desc: 'N، O، 1-5، /، Ctrl+K', action: () => showShortcuts() },
];

let cmdSelectedIdx = 0;
let cmdFiltered = [...CMD_LIST];

function openCmd() {
  document.getElementById('cmdPalette').classList.add('show');
  setTimeout(() => {
    document.getElementById('cmdInput').focus();
    document.getElementById('cmdInput').value = '';
    cmdFiltered = [...CMD_LIST];
    cmdSelectedIdx = 0;
    renderCmd();
  }, 50);
}
function closeCmd() {
  document.getElementById('cmdPalette').classList.remove('show');
}
function renderCmd() {
  const box = document.getElementById('cmdResults');
  if (!box) return;
  if (cmdFiltered.length === 0) {
    box.innerHTML = '<div style="padding:30px;text-align:center;color:var(--muted);">مفيش نتائج 🔍</div>';
    return;
  }
  box.innerHTML = cmdFiltered.map((c, i) => `
    <div class="cmd-item ${i === cmdSelectedIdx ? 'active' : ''}" data-idx="${i}">
      <span class="icon">${c.icon}</span>
      <div class="text">
        <div class="title">${c.title}</div>
        <div class="desc">${c.desc}</div>
      </div>
      ${c.kbd ? `<span class="kbd">${c.kbd}</span>` : ''}
    </div>
  `).join('');
  box.querySelectorAll('.cmd-item').forEach(el => {
    el.addEventListener('click', () => {
      const idx = parseInt(el.dataset.idx);
      const c = cmdFiltered[idx];
      if (c) { closeCmd(); setTimeout(() => c.action(), 100); }
    });
  });
}
document.addEventListener('keydown', (e) => {
  // Ctrl+Shift+E يصدّر كل الريسيبيهات لإكسل فوراً
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'E' || e.key === 'e')) {
    e.preventDefault();
    try { window.exportAllRecipesExcel(); } catch (err) { toast('تعذّر التصدير: ' + err.message, 'danger'); }
    return;
  }
  // Ctrl+K يفتح الـ command palette
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    if (document.getElementById('cmdPalette').classList.contains('show')) closeCmd();
    else openCmd();
    return;
  }
  // ESC يقفل
  if (e.key === 'Escape' && document.getElementById('cmdPalette').classList.contains('show')) {
    closeCmd();
  }
  // داخل الـ palette
  if (document.getElementById('cmdPalette').classList.contains('show')) {
    if (e.key === 'ArrowDown') { e.preventDefault(); cmdSelectedIdx = Math.min(cmdSelectedIdx + 1, cmdFiltered.length - 1); renderCmd(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); cmdSelectedIdx = Math.max(cmdSelectedIdx - 1, 0); renderCmd(); }
    if (e.key === 'Enter') {
      e.preventDefault();
      const c = cmdFiltered[cmdSelectedIdx];
      if (c) { closeCmd(); setTimeout(() => c.action(), 100); }
    }
  }
});
// فلترة الـ commands عند الكتابة
document.addEventListener('input', (e) => {
  if (e.target && e.target.id === 'cmdInput') {
    const q = e.target.value.trim().toLowerCase();
    cmdFiltered = q
      ? CMD_LIST.filter(c => c.title.toLowerCase().includes(q) || c.desc.toLowerCase().includes(q))
      : [...CMD_LIST];
    cmdSelectedIdx = 0;
    renderCmd();
  }
});
// إغلاق لما تضغط على الخلفية
document.getElementById('cmdPalette')?.addEventListener('click', (e) => {
  if (e.target.id === 'cmdPalette') closeCmd();
});

// تحديث الـ shortcuts hint
function showShortcuts() {
  toast('🎹 Ctrl+K=أوامر | Ctrl+Shift+E=تصدير كل الريسيبيهات Excel | N=ريسيبي | O=أمر | 1-5=تبويبات | /=بحث', 'info');
}
