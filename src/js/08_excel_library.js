// ===== MODULE 08_excel_library.js — طبقة Excel الاحترافية ومكتبة الإنتاج وحساب البرطمانات =====
/* ===== طبقة Excel احترافية (ExcelJS) — نفس تنسيق شيت إنتاج ديسمبر =====
   عنوان بني #2C1200 + هيدر أزرق #1F4E78 + صفوف متبادلة + إجمالي بينك + خانة الكونش الصفرا */
const DEC_XL = { title:'2B1B14', head:'4A2E21', gold:'B88642', band:'FAF6F1', total:'F1E5D5', actual:'FEF3C7', soft:'F7EFE2', okBg:'E6F4EA', okTxt:'137333', border:'DFD5C9' };
function decThinBorder(){ const c={style:'thin',color:{argb:'FF'+DEC_XL.border}}; return {top:c,left:c,bottom:c,right:c}; }
function decAutoWidths(aoa, cap){
  cap = cap || 52; const cols=[];
  (aoa||[]).forEach(row=>{ (row||[]).forEach((v,i)=>{ const len=String(v==null?'':v).length; cols[i]=Math.max(cols[i]||9, Math.min(cap, Math.ceil(len*1.08)+3)); }); });
  return cols.length ? cols : [12];
}
function decTruncSheetName(raw, fallback){
  return String(raw||fallback||'شيت').replace(/[\\/?*\[\]:]/g,' ').replace(/\s+/g,' ').trim().slice(0,31) || (fallback||'شيت');
}
function decSheet(wb, sheetName, opt){
  opt = opt || {};
  const headers = opt.headers || [];
  const rows = opt.rows || [];
  const ncols = Math.max(headers.length, opt.widths ? opt.widths.length : 0, 1);
  const widths = opt.widths || decAutoWidths([headers].concat(rows));
  const ws = wb.addWorksheet(decTruncSheetName(sheetName, 'شيت'));
  ws.columns = Array.from({length:ncols}, (_,i)=>({ width: widths[i] || 12 }));
  const border = decThinBorder();
  let r = 1;
  const totalW = widths.reduce((a,b)=>a+(Number(b)||10),0);
  const estH = (txt, base) => { const lines = Math.max(1, Math.ceil(String(txt||'').length / Math.max(20, totalW*0.92))); return Math.max(base||15, lines*14+4); };
  if (opt.title) {
    ws.mergeCells(r,1,r,ncols);
    const c = ws.getCell(r,1); c.value = opt.title;
    c.font = { name:'Segoe UI', size:12, bold:true, color:{argb:'FFFFFFFF'} };
    c.fill = { type:'pattern', pattern:'solid', fgColor:{argb:'FF'+DEC_XL.title} };
    c.alignment = { horizontal:'right', vertical:'middle', wrapText:true };
    c.border = border;
    ws.getRow(r).height = 24; r++;
  }
  if (opt.subtitle) {
    ws.mergeCells(r,1,r,ncols);
    const c = ws.getCell(r,1); c.value = opt.subtitle;
    c.font = { name:'Calibri', size:11, color:{argb:'FF17110D'} };
    c.alignment = { horizontal:'right', vertical:'center', wrapText:true };
    ws.getRow(r).height = estH(opt.subtitle, 17); r++;
  }
  if (opt.title || opt.subtitle) { ws.getRow(r).height = 6; r++; }
  const headerRow = r;
  headers.forEach((h,i)=>{
    const c = ws.getCell(headerRow, i+1); c.value = h;
    c.font = { name:'Segoe UI', size:10, bold:true, color:{argb:'FFFFFFFF'} };
    c.fill = { type:'pattern', pattern:'solid', fgColor:{argb:'FF'+DEC_XL.head} };
    c.alignment = { horizontal:'center', vertical:'center', wrapText:true };
    c.border = border;
  });
  ws.getRow(headerRow).height = 30;
  const actualCols = new Set(opt.actualCols || []);
  rows.forEach((row, idx)=>{
    const rr = headerRow + 1 + idx;
    const isTotal = opt.totalLastRow && idx === rows.length - 1;
    for (let ci=0; ci<ncols; ci++){
      const c = ws.getCell(rr, ci+1);
      const v = row[ci];
      c.value = (v === undefined ? null : v);
      c.font = { name:'Segoe UI', size:10, bold: !!isTotal, color:{argb:'FF1F1612'} };
      let fill = null;
      if (isTotal) fill = DEC_XL.total;
      else if (actualCols.has(ci)) fill = DEC_XL.actual;
      else if (idx % 2 === 1) fill = DEC_XL.band;
      if (fill) c.fill = { type:'pattern', pattern:'solid', fgColor:{argb:'FF'+fill} };
      c.alignment = { vertical:'center', wrapText:true, horizontal: (ci===0 || typeof v==='number') ? 'center' : 'right' };
      c.border = border;
    }
    const maxLen = Math.max(...row.map(v=>String(v==null?'':v).length), 0);
    ws.getRow(rr).height = maxLen > (widths[1]||30)*1.6 ? 30 : 16.5;
  });
  let endRow = headerRow + rows.length;
  if (opt.notes && opt.notes.length) {
    r = endRow + 2;
    opt.notes.forEach(nt=>{
      const lc = ws.getCell(r,1); lc.value = nt.label;
      lc.font = { name:'Calibri', size:11, bold:true, color:{argb:'FF17110D'} };
      lc.alignment = { horizontal:'right', vertical:'center', wrapText:true };
      lc.border = border;
      if (nt.actual) lc.fill = { type:'pattern', pattern:'solid', fgColor:{argb:'FF'+DEC_XL.actual} };
      else lc.fill = { type:'pattern', pattern:'solid', fgColor:{argb:'FF'+DEC_XL.soft} };
      if (ncols > 1) ws.mergeCells(r,2,r,ncols);
      const vc = ws.getCell(r,2); vc.value = nt.value || '';
      vc.font = { name:'Calibri', size:11, color:{argb:'FF17110D'} };
      vc.alignment = { horizontal:'right', vertical:'center', wrapText:true };
      vc.border = border;
      if (nt.actual) vc.fill = { type:'pattern', pattern:'solid', fgColor:{argb:'FF'+DEC_XL.actual} };
      ws.getRow(r).height = estH(nt.value, 17);
      r++;
    });
    endRow = r - 1;
  }
  ws.views = [{ rightToLeft:true, state:'frozen', ySplit:headerRow, topLeftCell:'A'+(headerRow+1), activePane:'bottomLeft' }];
  const _fh = (opt.fitHeight !== undefined) ? opt.fitHeight : (rows.length <= 38 ? 1 : 0);
  if (headers.length && rows.length && opt.autoFilter !== false && (_fh === 0 || rows.length > 25)) ws.autoFilter = { from:{row:headerRow,column:1}, to:{row:headerRow+rows.length,column:ncols} };
  ws.pageSetup = { paperSize:9, orientation: opt.landscape ? 'landscape' : 'portrait', fitToPage:true, fitToWidth:1, fitToHeight:_fh, horizontalCentered:true };
  ws.pageSetUpPr = { fitToPage:true };
  ws.pageMargins = { left:0.25, right:0.25, top:0.3, bottom:0.3, header:0.12, footer:0.12 };
  if (opt.title && _fh === 0) { try { ws.pageSetup.printTitlesRow = '1:'+headerRow; } catch(e){} }
  try { ws.oddFooter.center.text = 'صفحة &P من &N'; ws.oddFooter.center.size = 9; ws.oddFooter.center.font = 'Calibri'; } catch(e){}
  try { ws.oddHeader.center.text = opt.title || sheetName; ws.oddHeader.center.size = 9; ws.oddHeader.center.font = 'Calibri'; ws.oddHeader.center.color = '808080'; } catch(e){}
  return ws;
}
async function decDownloadWorkbook(wb, filename){
  if (typeof ExcelJS === 'undefined') { toast('مكتبة Excel (ExcelJS) غير محمّلة — تأكد من vendor/exceljs.min.js', 'danger'); return false; }
  wb.creator = 'Ganachti Plus'; wb.lastModifiedBy = 'Ganachti Plus'; wb.created = new Date(); wb.modified = new Date();
  try { if (!wb.title) wb.title = String(filename || 'تصدير').replace(/\.[^.]+$/, ''); } catch(e){}
  const buf = await wb.xlsx.writeBuffer();
  triggerBlobDownload(new Blob([buf], { type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), filename);
  return true;
}
window.addEventListener('unhandledrejection', e => { try { toast('حدث خطأ أثناء العملية: ' + (e.reason && e.reason.message ? e.reason.message : e.reason), 'danger'); } catch (_) {} });

async function exportFinishedExcel() {
  if (typeof ExcelJS === 'undefined') { toast('مكتبة Excel غير محملة بعد', 'danger'); return; }
  const items = (STATE.finished && STATE.finished.items) || [];
  if (!items.length) { toast('مفيش مخزون تام للتصدير', 'warning'); return; }
  const headers = ['الموقع', 'التصنيف', 'الصنف', 'العبوه', 'الباركود', 'التفاصيل', 'الصافى'];
  const rows = items.map(it => [
    it.location || '', it.category || '', it.name || '', it.pack || '', it.barcode || '',
    Array.isArray(it.sizes) ? it.sizes.map(x => (x.label || '') + ': ' + (x.net !== null && x.net !== undefined ? ('صافى ' + x.net + ' / عدد ' + x.qty) : x.qty)).join(' · ') : '',
    (it.net === null || it.net === undefined || it.net === '') ? '' : Number(it.net)
  ]);
  const wb = new ExcelJS.Workbook();
  decSheet(wb, 'المخزون التام', { headers, rows, widths:[18,16,34,14,16,42,11], landscape:true });
  if (await decDownloadWorkbook(wb, 'finished_inventory.xlsx')) toast('تم تصدير المخزون التام (' + rows.length + ' صنف)', 'success');
}
async function exportWipExcel() {
  if (typeof ExcelJS === 'undefined') { toast('مكتبة Excel غير محملة بعد', 'danger'); return; }
  const items = (STATE.wip && STATE.wip.items) || [];
  if (!items.length) { toast('مفيش مخزون وسيط للتصدير', 'warning'); return; }
  const headers = ['التصنيف', 'الصنف', 'العبوه', 'العدد', 'الكميه كجم', 'الصافى كجم'];
  const rows = items.map(it => [it.category || '', it.name || '', it.pack || '', Number(it.count) || 0, Number(it.qty) || 0, Number(it.net) || 0]);
  const wb = new ExcelJS.Workbook();
  decSheet(wb, 'الوسيط', { headers, rows, widths:[22,36,16,10,13,13], landscape:true });
  if (await decDownloadWorkbook(wb, 'wip_inventory.xlsx')) toast('تم تصدير الوسيط (' + rows.length + ' صنف)', 'success');
}
async function exportSalesExcel() {
  if (typeof ExcelJS === 'undefined') { toast('مكتبة Excel غير محملة بعد', 'danger'); return; }
  const orders = (STATE.sales && STATE.sales.orders) || [];
  const headers = ['العميل', 'الشهر', 'تاريخ الطلبيه', 'تاريخ التسليم', 'رقم الاذن', 'الصنف', 'العبوه', 'الباركود', 'العدد', 'ملاحظات'];
  const rows = [];
  orders.forEach(o => (o.items || []).forEach(i => rows.push([
    o.client || '', o.month || '', o.orderDate || '', o.shipDate || '', o.note || '',
    i.name || '', i.pack || '', i.barcode || '', Number(i.qty) || 0, i.note || ''
  ])));
  if (!rows.length) { toast('مفيش طلبيات للتصدير', 'warning'); return; }
  const wb = new ExcelJS.Workbook();
  decSheet(wb, 'طلبات العملاء', { headers, rows, widths:decAutoWidths([headers].concat(rows), 40), landscape:true });
  if (await decDownloadWorkbook(wb, 'customer_orders.xlsx')) toast('تم تصدير طلبات العملاء (' + orders.length + ' طلبية · ' + rows.length + ' سطر)', 'success');
}

// نموذج تعديل الجرد - يفتح modal لتعديل الكميات الأولية
function openInventoryEditor() {
  if (!requireDo('inventory.edit')) return;
  const inv = STATE.inventory || DEFAULT_INVENTORY;
  const html = `
    <div class="form-grid">
      <div><label>📅 تاريخ الجرد</label><input type="date" id="invDate" value="${esc(inv.snapshot_date)}"></div>
      <div style="font-size:12px;color:var(--text-3);padding:8px;background:var(--info-soft);border-radius:6px;">
        ℹ️ يتم خصم استهلاك أوامر الإنتاج المنشأة بعد هذا التاريخ تلقائياً
      </div>
      <div><label>الخامات (اسم | الكمية بالكجم | سعر الوحدة)</label>
        <div id="invItems" style="max-height:50vh;overflow:auto;border:1px solid var(--border);border-radius:8px;padding:8px;">
          ${(inv.materials || []).map((m, i) => `
            <div class="row" style="margin-bottom:6px;gap:6px;align-items:center;">
              <input id="invN_${i}" value="${esc(m.name)}" placeholder="اسم الخامة" style="flex:2;">
              <input id="invQ_${i}" type="number" step="0.01" value="${m.initial}" placeholder="كمية" style="flex:1;">
              <input id="invP_${i}" type="number" step="0.01" min="0" value="${Number(m.price) || ''}" placeholder="سعر الوحدة" style="flex:1;">
              <button type="button" class="btn ghost sm" onclick="this.parentElement.remove()">🗑</button>
            </div>
          `).join('')}
        </div>
        <button type="button" class="btn ghost sm" id="invAddItem" style="margin-top:6px;">+ إضافة خامة</button>
      </div>
    </div>
  `;
  openModal('✏️ تعديل جرد المخزون', html, async () => {
    const date = document.getElementById('invDate').value;
    const rows = document.querySelectorAll('#invItems > .row');
    const materials = [];
    rows.forEach((row, idx) => {
      const nameEl = row.querySelector('input[id^="invN_"]');
      const qtyEl = row.querySelector('input[id^="invQ_"]');
      const priceEl = row.querySelector('input[id^="invP_"]');
      if (!nameEl || !qtyEl) return;
      const name = nameEl.value.trim();
      const initial = Number(qtyEl.value) || 0;
      if (!name) return;
      const old = (inv.materials || []).find(m => m.name === name);
      const item = { name, initial, unit: (old && old.unit) || 'كجم', price: priceEl ? (Number(priceEl.value) || 0) : ((old && Number(old.price)) || 0) };
      if (old && old.note && Number(old.initial) === initial) item.note = old.note;
      materials.push(item);
    });
    STATE.inventory = Object.assign({}, inv, { snapshot_date: date, materials });
    await saveInventory();
    await auditLog('inventory.edit', 'تعديل الجرد يدويًا: ' + materials.length + ' خامة بتاريخ ' + date);
    renderAll();
    toast('تم حفظ الجرد', 'success');
  });
  // زر إضافة خامة جديدة
  document.getElementById('invAddItem')?.addEventListener('click', () => {
    const cnt = document.getElementById('invItems');
    const idx = cnt.children.length;
    const div = document.createElement('div');
    div.className = 'row';
    div.style.cssText = 'margin-bottom:6px;gap:6px;align-items:center;';
    div.innerHTML = `
      <input id="invN_${idx}" placeholder="اسم الخامة" style="flex:2;">
      <input id="invQ_${idx}" type="number" step="0.01" value="0" placeholder="كمية" style="flex:1;">
      <input id="invP_${idx}" type="number" step="0.01" min="0" placeholder="سعر الوحدة" style="flex:1;">
      <button type="button" class="btn ghost sm" onclick="this.parentElement.remove()">🗑</button>
    `;
    cnt.appendChild(div);
  });
}

// ============== PRODUCTION LIBRARY ==============
function renderLibrary() {
  const list = $('#libList');
  if (!list) return;
  const orders = (STATE.orders.orders || []).slice();
  if (!orders.length) {
    list.innerHTML = '<div class="empty"><div class="emo">📚</div><h4>لا توجد بيانات إنتاج بعد</h4><p>ابدأ بإضافة أمر إنتاج لتظهر الحصيلة اليومية هنا</p></div>';
    $('#bLib').textContent = 0;
    return;
  }
  // فلترة بالبحث والنطاق
  const search = ($('#libSearch')?.value || '').toLowerCase();
  const rangeVal = $('#libRangeFlt')?.value || 'all';
  let filtered = orders;
  if (rangeVal !== 'all') {
    const now = new Date();
    if (rangeVal === '7' || rangeVal === '30') {
      const days = Number(rangeVal);
      const cutoff = new Date(now.getTime() - days * 86400000);
      filtered = filtered.filter(o => new Date(o.date) >= cutoff);
    } else if (rangeVal === 'month') {
      const cutoff = new Date(now.getFullYear(), now.getMonth(), 1);
      filtered = filtered.filter(o => new Date(o.date) >= cutoff);
    }
  }
  // تجميع حسب اليوم
  const byDay = {};
  filtered.forEach(o => {
    const d = o.date || (o.created_at || '').slice(0, 10);
    if (!d) return;
    if (search && !d.includes(search) && !(o.recipe_name || '').toLowerCase().includes(search)) return;
    byDay[d] = byDay[d] || [];
    byDay[d].push(o);
  });
  const days = Object.keys(byDay).sort().reverse();
  $('#bLib').textContent = days.length;

  if (!days.length) {
    list.innerHTML = '<div class="empty"><div class="emo">🔍</div><h4>لا توجد نتائج</h4></div>';
    return;
  }

  list.innerHTML = days.map((d, di) => {
    const dayOrders = byDay[d];
    const totalQty = dayOrders.reduce((s, o) => s + (Number(o.quantity) || 0), 0);
    const recipesUsed = new Set(dayOrders.map(o => o.recipe_name));
    const teamMembers = new Set();
    dayOrders.forEach(o => {
      [o.prod_maker, o.prod_pourer, o.prod_weigher, o.prod_wiper, o.prod_top_labeler, o.prod_side_labeler, o.prod_reviewer, o.operator]
        .filter(Boolean).forEach(m => teamMembers.add(m));
    });
    const doneCount = dayOrders.filter(o => o.status === 'منجز').length;
    const dayName = new Date(d).toLocaleDateString('ar-EG', { weekday: 'long' });

    return `
      <div class="order-card" style="margin-bottom:14px;animation-delay:${Math.min(di, 10) * 0.04}s;">
        <div class="order-head" style="grid-template-columns:120px 1fr auto;">
          <div class="order-num" style="background:linear-gradient(135deg,var(--accent),#6D28D9);min-width:120px;">
            <div style="font-size:11px;opacity:0.9;">${dayName}</div>
            <div style="font-size:15px;font-weight:900;font-family:'JetBrains Mono', monospace;">${d}</div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;padding:6px 14px;">
            <div><span style="color:var(--text-3);font-size:11px;">عدد الأوامر</span><div style="font-weight:800;color:var(--primary);font-size:18px;">${dayOrders.length}</div></div>
            <div><span style="color:var(--text-3);font-size:11px;">إجمالي الإنتاج</span><div style="font-weight:800;color:var(--success);font-size:18px;">${fmt(totalQty, 1)} كجم</div></div>
            <div><span style="color:var(--text-3);font-size:11px;">منجزة</span><div style="font-weight:800;color:var(--info);font-size:18px;">${doneCount}/${dayOrders.length}</div></div>
            <div><span style="color:var(--text-3);font-size:11px;">تركيبات مختلفة</span><div style="font-weight:800;font-size:18px;">${recipesUsed.size}</div></div>
            <div><span style="color:var(--text-3);font-size:11px;">عمال</span><div style="font-weight:800;font-size:18px;">${teamMembers.size}</div></div>
          </div>
          <div style="display:flex;gap:6px;padding:8px;">
            <button class="btn accent sm" onclick="printDailyReport('${d}')">🖨️ PDF يومي</button>
            <button class="icon-btn">▼</button>
          </div>
        </div>
        <div class="order-detail" style="max-height:none;padding:14px 18px;border-top:1px solid var(--border);background:var(--bg-1);">
          <div class="ing-table" style="margin-bottom:8px;">
            <div class="ing-row head" style="grid-template-columns:50px 80px 1fr 100px 110px;">
              <div>#</div><div>الأمر</div><div>التركيبة</div><div>الكمية</div><div>الحالة</div>
            </div>
            ${dayOrders.map(o => `
              <div class="ing-row" style="grid-template-columns:50px 80px 1fr 100px 110px;">
                <div class="idx">${o.number}</div>
                <div class="mono" style="font-size:11px;">${esc(o.batch || '—')}</div>
                <div class="nm">${esc(o.recipe_name)}</div>
                <div class="amt">${fmt(o.quantity, 1)} ${esc(o.unit)}</div>
                <div><span class="status-chip ${o.status==='منجز'?'done':o.status==='ملغي'?'cancelled':'processing'}">${esc(o.status)}</span></div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }).join('');
}


window.exportDailyReportPDF = async function(dateStr) {
  const ov = document.getElementById('printOverlay');
  if (!ov || !ov.querySelector('.sheet')) { toast('افتح التقرير اليومي أولاً', 'warning'); return; }
  const sheetHtml = ov.querySelector('.sheet').outerHTML;
  const base = pdfAppBaseHref();
  const doc = `<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8">${base ? `<base href="${base}">` : ''}
    <link href="vendor/fonts.css" rel="stylesheet">
    <style>${RECIPE_DOC_CSS}
    .ps-head{display:grid;grid-template-columns:64px 1fr auto;gap:12px;align-items:center;background:#2B1B14;color:#fff;border-bottom:4px solid #B88642;border-radius:8px;padding:10px 14px;margin-bottom:10px}
    .ps-head .logo-box{width:60px;height:60px;background:#FAF6F1;border:2px solid #B88642;border-radius:8px;padding:3px}
    .ps-head h1{font-size:19px;color:#fff;font-weight:900}.ps-head .sub{font-size:10px;color:#F1E5D5!important}
    .kpi-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:10px}
    .kpi-box{background:#FAF6F1;border:1px solid #DFD5C9;border-top:3px solid #B88642;border-radius:7px;padding:7px;text-align:center}
    .kpi-box .lbl{font-size:9px;color:#6B5E56;font-weight:700}.kpi-box .val{font-size:19px;font-weight:900;color:#2B1B14}
    .section-h{background:#4A2E21;color:#fff;border-right:4px solid #B88642;padding:4px 9px;border-radius:5px;font-size:11px;font-weight:800;margin:8px 0 4px}
    table{width:100%;border-collapse:collapse;font-size:9.5px;border:1px solid #4A2E21;margin-bottom:8px}
    th{background:#4A2E21;color:#fff;padding:4px;border-bottom:2px solid #B88642}
    td{padding:4px;text-align:center;border-bottom:1px solid #DFD5C9}
    tr:nth-child(even) td{background:#FAF6F1}
    </style></head><body><section class="doc-page"><div class="doc-fit">${sheetHtml}</div></section><script>${UNIVERSAL_FIT_SCRIPT}<\/script></body></html>`;
  await downloadPDFFromHTML(doc, pdfCleanName(`تقرير_إنتاج_يومي_${dateStr}`, 'daily_report.pdf'));
};

window.printDailyReport = (dateStr) => {
  const orders = (STATE.orders.orders || []).filter(o => o.date === dateStr);
  if (!orders.length) return toast('لا توجد أوامر لهذا اليوم', 'warning');
  const totalQty = orders.reduce((s, o) => s + (Number(o.quantity) || 0), 0);
  const teamStats = {};
  const allRoles = [
    ['prod_maker', 'صنع الباتش'],
    ['prod_pourer', 'الصبّ'],
    ['prod_weigher', 'الوزن'],
    ['prod_wiper', 'مسح البرطمان'],
    ['prod_top_labeler', 'استيكر الغطا'],
    ['prod_side_labeler', 'استيكر جانبي'],
    ['prod_reviewer', 'المراجعة النهائية'],
  ];
  orders.forEach(o => {
    allRoles.forEach(([key, label]) => {
      const name = o[key];
      if (!name) return;
      if (!teamStats[name]) teamStats[name] = {};
      teamStats[name][label] = (teamStats[name][label] || 0) + 1;
    });
  });

  let overlay = document.getElementById('printOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'printOverlay';
    overlay.style.cssText = 'position:fixed;inset:0;background:white;z-index:9999;overflow-y:auto;padding:20px;';
    document.body.appendChild(overlay);
  }
  const dayName = new Date(dateStr).toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const logoSVG = `<img src="logo.svg" alt="Ganachti Plus" style="width:100%;height:100%;object-fit:contain;display:block;">`;

  overlay.innerHTML = `
    <style>
      #printOverlay { font-family: 'Cairo', sans-serif; direction: rtl; color: #1a0800; }
      #printOverlay .ps-toolbar { position: sticky; top: 0; background: #000000; color: white;
        padding: 12px 20px; display: flex; gap: 10px; align-items: center;
        margin: -20px -20px 20px; z-index: 10; }
      #printOverlay .ps-toolbar h3 { color: #FBF7F0; flex: 1; }
      #printOverlay .ps-toolbar button { padding: 8px 16px; border: 0; border-radius: 8px;
        background: #C2410C; color: white; font-family: inherit; font-weight: 700; cursor: pointer; }
      #printOverlay .ps-toolbar button.close { background: #6B7280; }
      #printOverlay .sheet { max-width: 800px; margin: 0 auto; background: white; padding: 30px;
        border: 1px solid #e8d8c8; box-shadow: 0 10px 40px rgba(0,0,0,0.08); }
      #printOverlay .ps-head { display: grid; grid-template-columns: auto 1fr auto;
        align-items: center; gap: 16px; padding-bottom: 16px;
        border-bottom: 3px solid #C2410C; margin-bottom: 20px; }
      #printOverlay .ps-head .logo-box { width: 90px; height: 90px;
        background: linear-gradient(135deg, #FBF7F0, #F5E8D0);
        border-radius: 12px; display: grid; place-items: center; overflow: hidden; }
      #printOverlay .ps-head h1 { font-size: 26px; font-weight: 900; color: #000000; }
      #printOverlay .ps-head .sub { font-size: 13px; color: #333333; }
      #printOverlay .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 22px; }
      #printOverlay .kpi-box { background: #FBF7F0; border: 1px solid #E8DFCE; border-radius: 10px; padding: 14px; text-align: center; }
      #printOverlay .kpi-box .lbl { font-size: 11px; color: #333333; font-weight: 700; }
      #printOverlay .kpi-box .val { font-size: 26px; font-weight: 900; color: #C2410C; font-family: 'JetBrains Mono', monospace; }
      #printOverlay .section-h { font-size: 14px; font-weight: 800; color: #000000;
        background: #F5E8D0; padding: 8px 12px; border-right: 4px solid #C2410C;
        margin: 18px 0 10px; border-radius: 6px; }
      #printOverlay table { width: 100%; border-collapse: collapse;
        border: 1px solid #E8DFCE; border-radius: 8px; overflow: hidden; margin-bottom: 12px; }
      #printOverlay th { background: #000000; color: white; padding: 9px 8px; font-size: 12px; }
      #printOverlay td { padding: 8px; text-align: center; font-size: 12px; border-bottom: 1px solid #F0E6D5; }
      #printOverlay tr:nth-child(even) td { background: #FBF7F0; }
      #printOverlay .sheet { border-top: 5px solid #2B1B14 !important; }
      #printOverlay .ps-head { border-bottom-color: #B88642 !important; }
      #printOverlay th { background: #4A2E21 !important; border-bottom: 2px solid #B88642 !important; }
      #printOverlay .section-h { background: #F1E5D5 !important; border-right-color: #B88642 !important; color: #2B1B14 !important; }
      @media print {
        body * { visibility: hidden !important; }
        #printOverlay, #printOverlay * { visibility: visible !important; }
        #printOverlay { position: absolute; inset: 0; padding: 0; }
        #printOverlay .ps-toolbar { display: none !important; }
        #printOverlay .sheet { box-shadow: none; border: 0; max-width: 100%; padding: 6mm; }
        @page { size: A4 portrait; margin: 6mm; }
      }
    </style>
    <div class="ps-toolbar">
      <h3>📚 تقرير الإنتاج اليومي — ${dateStr}</h3>
      <button onclick="exportDailyReportPDF('${dateStr}')" style="background:#0F766E;">📄 تنزيل PDF (A4)</button>
      <button onclick="window.print()">🖨️ طباعة</button>
      <button class="close" onclick="closePrintOverlay()">✕ إغلاق</button>
    </div>
    <div class="sheet">
      <div class="ps-head">
        <div class="logo-box">${logoSVG}</div>
        <div style="text-align:center;">
          <h1>تقرير الإنتاج اليومي</h1>
          <div class="sub">جاناشتي بلس لتصنيع الشوكولاتة</div>
          <div class="sub" style="margin-top:6px;font-weight:700;color:#C2410C;">${dayName}</div>
        </div>
        <div style="text-align:left;font-family:'JetBrains Mono',monospace;font-size:13px;background:#FFF3D6;padding:8px 14px;border-radius:8px;">${dateStr}</div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-box"><div class="lbl">عدد الأوامر</div><div class="val">${orders.length}</div></div>
        <div class="kpi-box"><div class="lbl">إجمالي الإنتاج</div><div class="val">${fmt(totalQty, 1)}</div><div class="lbl">كجم</div></div>
        <div class="kpi-box"><div class="lbl">منجزة</div><div class="val">${orders.filter(o=>o.status==='منجز').length}</div></div>
        <div class="kpi-box"><div class="lbl">قيد التنفيذ</div><div class="val">${orders.filter(o=>o.status==='قيد التنفيذ').length}</div></div>
      </div>

      <div class="section-h">📋 تفاصيل الأوامر</div>
      <table>
        <thead><tr><th>#</th><th>LOT</th><th>BATCH</th><th>الكود</th><th>التركيبة</th><th>الكمية</th><th>المسؤول</th><th>الحالة</th></tr></thead>
        <tbody>
          ${orders.map(o => `<tr>
            <td><strong>${o.number}</strong></td>
            <td style="font-family:monospace;font-size:11px;">${esc(o.lot || '—')}</td>
            <td style="font-family:monospace;font-size:11px;">${esc(o.batch || '—')}</td>
            <td>${esc(o.code)}</td>
            <td style="text-align:right;font-weight:600;">${esc(o.recipe_name)}</td>
            <td style="font-weight:700;color:#C2410C;">${fmt(o.quantity, 1)} ${esc(o.unit)}</td>
            <td>${esc(o.operator || '—')}</td>
            <td>${esc(o.status)}</td>
          </tr>`).join('')}
        </tbody>
      </table>

      ${Object.keys(teamStats).length ? `
        <div class="section-h">👷 إنتاجية فريق العمل</div>
        <table>
          <thead><tr><th>الموظف</th>${allRoles.map(([,l]) => `<th>${l}</th>`).join('')}<th>الإجمالي</th></tr></thead>
          <tbody>
            ${Object.entries(teamStats).map(([name, roles]) => {
              const total = Object.values(roles).reduce((a, b) => a + b, 0);
              return `<tr>
                <td style="text-align:right;font-weight:700;">${esc(name)}</td>
                ${allRoles.map(([key, label]) => `<td>${roles[label] || '—'}</td>`).join('')}
                <td style="font-weight:800;color:#047857;">${total}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      ` : ''}

      <div style="margin-top:30px;display:grid;grid-template-columns:1fr 1fr;gap:30px;">
        <div style="border-top:2px solid #000000;padding-top:8px;text-align:center;font-size:12px;color:#333333;font-weight:700;">مسؤول الإنتاج</div>
        <div style="border-top:2px solid #000000;padding-top:8px;text-align:center;font-size:12px;color:#333333;font-weight:700;">المدير المسؤول</div>
      </div>

      <div style="margin-top:24px;padding-top:14px;border-top:1px dashed #E8DFCE;text-align:center;font-size:10px;color:#333333;">
        Ganachti Plus ERP — تم الإنشاء: ${new Date().toLocaleString('en-GB')}
      </div>
    </div>
  `;
  overlay.style.display = 'block';
};

function renderStats() {
  const rs = STATE.recipes.recipes || [];
  const os = STATE.orders.orders || [];
  const active = os.filter(o => o.status === 'قيد التنفيذ').length;
  const done = os.filter(o => o.status === 'منجز').length;
  const totalQty = os.reduce((s, o) => s + (Number(o.quantity) || 0), 0);
  $('#stRec').textContent = rs.length;
  $('#stOrd').textContent = os.length;
  $('#stActive').textContent = active;
  $('#bRec').textContent = rs.length;
  $('#bOrd').textContent = os.length;
  $('#kpiTotal').textContent = os.length;
  $('#kpiQty').textContent = fmt(totalQty, 1);
  $('#kpiDone').textContent = done;
  $('#kpiActive').textContent = active;
  // === ENHANCEMENT v2: حساب إجمالي البرطمانات المتوقعة من كل الأوامر ===
  const kpiJarsEl = $('#kpiJars');
  if (kpiJarsEl && typeof calcJarsFromOrder === 'function') {
    let totalJars = 0;
    os.forEach(o => {
      const r = rs.find(x => x.id === o.recipe_id);
      if (r) { const j = calcJarsFromOrder(o, r); if (j && j.size > 0) totalJars += (j.count || 0); }
    });
    kpiJarsEl.textContent = fmt(totalJars, 0);
  }
}

const RECIPE_GROUPS = { spread: ['سبريد', 0], choco: ['شوكولاته وزبدة', 1], dates: ['تمر', 2], drink: ['مشروبات وبودر', 3] };
function recipeGroupOf(r) {
  const n = r.name || '';
  const ings = (r.ingredients || []).map(i => i.name || '').join(' ');
  if (/تمر/.test(n) || /تمر/.test(ings) || r.sweet === 'date_sugar') return 'dates';
  const k = typeof inferRecipeKind === 'function' ? inferRecipeKind(r) : '';
  if (k === 'سبريد') return 'spread';
  if (k === 'مشروب' || k === 'بودر') return 'drink';
  return 'choco';
}
function renderRecipes() {
  let rs = [...(STATE.recipes.recipes || [])];
  if (STATE.fltType !== 'الكل') rs = rs.filter(r => r.type === STATE.fltType);
  if (STATE.fltCat !== 'الكل') rs = rs.filter(r => r.category === STATE.fltCat);
  if (STATE.search) {
    const q = STATE.search.toLowerCase();
    rs = rs.filter(r => (r.name || '').toLowerCase().includes(q) || (r.code || '').toLowerCase().includes(q));
  }
  rs.sort((a, b) => {
    const ga = RECIPE_GROUPS[recipeGroupOf(a)][1], gb = RECIPE_GROUPS[recipeGroupOf(b)][1];
    return ga !== gb ? ga - gb : (a.code || '').localeCompare(b.code || '');
  });
  const groupCounts = {};
  rs.forEach(r => { const g = recipeGroupOf(r); groupCounts[g] = (groupCounts[g] || 0) + 1; });
  let prevGroup = null;

  $('#recCount').textContent = `المعروض: ${rs.length} من ${STATE.recipes.recipes.length}`;
  const list = $('#recList');
  list.innerHTML = '';

  if (!rs.length) {
    list.innerHTML = '<div class="empty"><div class="emo">🔍</div><h4>مفيش نتائج</h4><p>جرب تعدل البحث أو الفلاتر</p></div>';
    return;
  }

  rs.forEach((r, i) => {
    const grp = recipeGroupOf(r);
    if (grp !== prevGroup) {
      prevGroup = grp;
      const gh = document.createElement('div');
      gh.className = 'rec-group-head';
      gh.innerHTML = `${RECIPE_GROUPS[grp][0]} <span class="cnt">${groupCounts[grp]}</span>`;
      list.appendChild(gh);
    }
    const isActive = r.id === STATE.currentRecipeId;
    const card = document.createElement('div');
    card.className = 'recipe-card' + (isActive ? ' active' : '');
    card.style.animationDelay = `${Math.min(i, 15) * 0.025}s`;
    card.innerHTML = `
      <div class="top">
        <div class="code-badge">${esc(r.code)}</div>
        <div class="name">${esc(r.name)}</div>
      </div>
      <div class="meta">
        <span class="tag ${r.type === 'أساسي' ? 't-base' : 't-extra'}">${esc(r.type)}</span>${r.productKind === 'both' ? '<span class="tag t-base" title="منتج نهائي + وسيط">🫙+🧪 نهائي + وسيط</span>' : ''}
        <span class="tag ${r.category === 'عادي' ? 'c-normal' : (r.category === 'مشروبات' ? 'c-drink' : 'c-allergy')}">${esc(r.category)}</span>
        <span class="tag t-count">${collectAllIngredients(r).length} مكون</span>
      </div>
    `;
    card.addEventListener('click', () => {
      STATE.currentRecipeId = r.id;
      STATE.session.last_recipe = r.id;
      saveSession();
      renderRecipes();
      showRecipe(r);
    });
    list.appendChild(card);
  });
}

function showRecipe(r) {
  const qty = STATE.qty || 100;
  // استخدم collectAllIngredients دائماً لضمان ظهور كل المكونات (بما فيها حقول الدهون والمحلي المنفصلة)
  const ings = collectAllIngredients(r);
  const groups = groupIngredientsCanonically(ings);
  const totalPct = ings.reduce((s, i) => s + (Number(i.percentage) || 0), 0);
  const totalQty = ings.reduce((s, i) => s + ((Number(i.percentage) || 0) / 100) * qty, 0);
  const baseMode = isBaseQtyMode(r);
  const adds = STATE.recipes.additives || [];
  const applicableAdds = adds.filter(a => additiveApplies(a, r));
  const addPctSum = applicableAdds.reduce((s, a) => s + (a.unit === '%' ? (Number(a.value) || 0) : a.unit === 'جرام/كجم' ? (Number(a.value) || 0) / 10 : 0), 0);
  let rowNo = 0;

  const groupedHTML = groups.map(grp => {
    const g = grp.group;
    const gPct = grp.sumPct;
    const gQty = (gPct / 100) * qty;
    const header = `<div class="ing-cat-band" data-cat-band="${g.key}" style="--cat-c:${g.color};--cat-bg:${g.bg};--cat-t:${g.text};">
      <div class="cb-left"><span class="cb-ico">${g.ico}</span><span>${g.order}. ${esc(g.label)}</span><span class="cb-cnt">${grp.items.length}</span></div>
      <div class="cb-sub">${fmt(gPct, 2)}% • <span class="cb-qty">${fmt(gQty)}</span> ${esc(r.unit || 'كجم')}</div>
    </div>`;
    const rows = grp.items.map(ing => {
      rowNo++;
      const p = Number(ing.percentage) || 0;
      const actShare = totalPct > 0 ? (p / totalPct * 100) : 0;
      return `<div class="ing-row" data-pct="${p}">
        <div class="idx">${rowNo}</div>
        <div class="nm">${esc(ing.name)}</div>
        <div class="pct">${fmt(p, p > 0 && p < 0.01 ? 4 : 2)}%${Math.abs(totalPct - 100) > 0.05 && !baseMode ? `<div style="font-size:9.5px;color:var(--text-3);">فعلي ${fmt(actShare, 2)}%</div>` : ''}</div>
        <div class="amt">${fmt((p / 100) * qty)} ${esc(r.unit || 'كجم')}</div>
      </div>`;
    }).join('');
    return header + rows;
  }).join('');

  $('#recDetail').innerHTML = `
    <div class="detail-head">
      <div class="info">
        <span class="code-big">${esc(r.code)}</span>
        <h2>${esc(r.name)}</h2>
        <div class="meta-row">
          <span>🏷️ ${esc(r.type)}</span>
          <span>📂 ${esc(r.category)}</span>
          <span>⚖️ الوحدة: ${esc(r.unit || 'كجم')}</span>
          <span>🧪 ${ings.length} مكون في ${groups.length} مجموعات</span>
          <span>🔖 إصدار v${Number(r.revision) || 1}</span>
          <span>${r.approvalStatus === 'draft' ? '📝 مسودة' : '✅ معتمدة' + (r.approvedBy ? ' — ' + esc(r.approvedBy) : '')}</span>
        </div>
      </div>
      <div class="actions">
        <button class="btn warning sm" onclick="newOrderFor('${r.id}')" ${canDo('order.create') ? '' : 'disabled title="صلاحيتك لا تسمح"'}>🏭 أمر إنتاج</button>
        <button class="btn ghost sm" onclick="editRecipe('${r.id}')" ${canDo('recipe.edit') ? '' : 'disabled title="صلاحيتك لا تسمح"'}>✎ تعديل</button>
        ${r.approvalStatus === 'draft' ? `<button class="btn success sm" onclick="approveRecipe('${r.id}')" ${canDo('recipe.approve') ? '' : 'disabled title="الاعتماد للمدير/المهندس فقط"'}>✅ اعتماد الإصدار v${Number(r.revision) || 1}</button>` : ''}
        <button class="btn ghost sm" onclick="openRecipeSwap('${r.id}')" title="بدّل خامة بخامة من نفس المجموعة">🔁 بدائل</button>
        <button class="btn ghost sm" onclick="duplicateRecipe('${r.id}')" ${canDo('recipe.create') ? '' : 'disabled title="صلاحيتك لا تسمح"'}>📋 نسخ</button>
        <button class="btn primary sm" onclick="printRecipeSingle('${r.id}')" title="طباعة صفحة A4 واحدة">🖨️ طباعة</button>
        <button class="btn accent sm" onclick="exportRecipePDF('${r.id}')" title="تصدير PDF صفحة A4 واحدة">📄 PDF</button>
        <button class="btn success sm" onclick="exportRecipeExcel('${r.id}')" title="تصدير Excel منسّق صفحة A4 واحدة">📊 Excel</button>
        <button class="btn ghost sm" onclick="exportRecipeWord('${r.id}')" title="تصدير Word منسّق">📝 Word</button>
        <button class="btn danger sm" onclick="deleteRecipe('${r.id}')" ${canDo('recipe.delete') ? '' : 'disabled title="صلاحيتك لا تسمح"'}>🗑</button>
      </div>
    </div>

    <div class="rec-summary-strip">
      <div class="rec-sum-pill"><div class="lbl">عدد المكونات</div><div class="val">${ings.length}</div></div>
      <div class="rec-sum-pill gold"><div class="lbl">نسبة التركيبة</div><div class="val">${fmt(totalPct, 2)}%</div></div>
      <div class="rec-sum-pill ok"><div class="lbl">النسبة الفعلية</div><div class="val">${baseMode ? ('100%+' + fmt(totalPct - 100, 2) + '%') : '100.00%'}</div></div>
      <div class="rec-sum-pill"><div class="lbl">الملحقات التلقائية</div><div class="val">+${fmt(addPctSum, 3)}%</div></div>
    </div>

    <h3 class="section-title">🧮 حاسبة الكميات</h3>
    <div class="calc-box">
      <label>${baseMode ? 'كمية الأساس المطلوبة:' : 'الكمية المطلوبة:'}</label>
      <div class="calc-input-wrap">
        <input type="number" class="calc-input" id="qtyInput" value="${qty}" min="0" step="0.1">
        <span class="unit">${esc(r.unit || 'كجم')}</span>
      </div>
    </div>

    <div id="proCostBox">${typeof proRecipeCostHTML === 'function' ? proRecipeCostHTML(r, qty) : ''}</div>

    <h3 class="section-title">📋 المكونات مصنّفة قياسيًا <span style="font-size:10.5px;font-weight:700;color:var(--text-3);margin-inline-start:6px;">(دهون وزيوت ← مستحلبات ← مكسرات ← كاكاو ← سكريات ← ...)</span></h3>
    <div class="ing-table">
      <div class="ing-row head">
        <div>#</div>
        <div>المكون</div>
        <div>النسبة</div>
        <div>الكمية</div>
      </div>
      ${groupedHTML}
      <div class="ing-row total">
        <div></div>
        <div class="nm">${baseMode ? 'الإجمالي (أساس 100% + إضافات)' : 'الإجمالي الفعلي للمكونات'}</div>
        <div class="pct">${fmt(totalPct, 2)}%</div>
        <div class="amt">${fmt(totalQty)} ${esc(r.unit || 'كجم')}</div>
      </div>
    </div>

    ${breakdownHTML(r, qty, r.unit)}

    ${applicableAdds.length ? `
      <h3 class="section-title">⚗️ الملحقات التلقائية <span style="font-size:11px;font-weight:600;color:var(--warning);background:var(--warning-soft);padding:3px 10px;border-radius:6px;margin-right:8px;">⚠️ إضافية على 100%</span></h3>
      <div class="additives-list">
        ${applicableAdds.map(a => {
          const amt = additiveAmount(a, qty);
          return `
            <div class="add-card">
              <div class="nm">${esc(a.name)}</div>
              <div class="val">${fmt(amt)} ${additiveUnit(a, r.unit || 'كجم')}</div>
              <div class="nt">${a.value} ${esc(a.unit)} • ${esc(a.note || '')}</div>
            </div>
          `;
        }).join('')}
      </div>
    ` : ''}

    ${r.notes ? `
      <h3 class="section-title" style="margin-top:22px;">📝 ملاحظات</h3>
      <div style="background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:16px;white-space:pre-line;line-height:1.7;">${esc(r.notes)}</div>
    ` : ''}
  `;

  $('#qtyInput').addEventListener('input', (e) => {
    const newQty = Number(e.target.value) || 0;
    STATE.qty = newQty;
    $$('#recDetail .ing-table .ing-row:not(.head):not(.total)').forEach(row => {
      const p = Number(row.dataset.pct) || 0;
      const amtEl = $('.amt', row);
      if (amtEl) amtEl.textContent = fmt((p / 100) * newQty) + ' ' + (r.unit || 'كجم');
    });
    groups.forEach(grp => {
      const bEl = document.querySelector(`#recDetail .ing-cat-band[data-cat-band="${grp.group.key}"] .cb-qty`);
      if (bEl) bEl.textContent = fmt((grp.sumPct / 100) * newQty);
    });
    const totalRow = $('#recDetail .ing-table .ing-row.total .amt');
    if (totalRow) totalRow.textContent = fmt((totalPct / 100) * newQty) + ' ' + (r.unit || 'كجم');
    const proCostEl = document.getElementById('proCostBox');
    if (proCostEl && typeof proRecipeCostHTML === 'function') proCostEl.innerHTML = proRecipeCostHTML(r, newQty);
    $$('#recDetail .add-card').forEach((card, idx) => {
      const a = applicableAdds[idx];
      if (!a) return;
      const v = $('.val', card);
      if (v) v.textContent = fmt(additiveAmount(a, newQty)) + ' ' + additiveUnit(a, r.unit || 'كجم');
    });
    $$('#recDetail .bk-row, #recDetail .bk-total').forEach(row => {
      const p = Number(row.dataset.pct) || 0;
      const a = $('.amt', row);
      if (a) a.textContent = fmt(p / 100 * newQty) + ' ' + (r.unit || 'كجم');
    });
  });
}
