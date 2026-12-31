// ===== MODULE 09_base_expand.js — تفكيك الأساسات بالـID ورسم الأوامر =====
/* ============================================================
   🧪 فك الأساسات: مكوّن اسمه ريسيبي (زي "مشروب الكلاسيك")
   يتفك لخاماته الفعلية بضرب النسب — يظهر في الريسيبي وأمر الإنتاج والطباعة
============================================================ */
function resolveBaseRecipe(ing, currentRecipe){
  if(!ing||!currentRecipe) return null;
  if(ing.baseRecipeId){
    const byId=(STATE.recipes.recipes||[]).find(x=>x.id===ing.baseRecipeId);
    if(byId&&byId.id!==currentRecipe.id&&(byId.ingredients||[]).length) return byId;
  }
  return findRecipeByExactName(ing.name||ing.n);
}
function stampBaseRecipeIds(ings, ownerId){
  (ings||[]).forEach(ing=>{
    const nm=String(ing.name||ing.n||'').trim(); if(!nm) return;
    const sub=(STATE.recipes.recipes||[]).find(x=>x.id!==ownerId&&(((x.name||'').trim()===nm)||((x.code||'').trim()===nm))&&(x.ingredients||[]).length);
    if(sub){ ing.baseRecipeId=sub.id; ing.baseRecipeCode=sub.code; }
  });
}
function findRecipeByExactName(name){
  if(!name) return null;
  const n = String(name).trim().replace(/\s+/g,' ');
  return (STATE.recipes.recipes||[]).find(x=>((x.name||'').trim().replace(/\s+/g,' ')===n)||((x.code||'').trim()===n)) || null;
}
function recipeHasBase(r){
  return ((r&&r.ingredients)||[]).some(ing=>{const s=resolveBaseRecipe(ing,r);return s&&s.id!==r.id&&(s.ingredients||[]).length;});
}

// وضع "الأساس": كمية الأمر = وزن المكوّن الأساسي (100%) والنسب الباقية تُحسب منه، فالإجمالي = الأساس + الإضافات
function isBaseQtyMode(r){ return !!(r && r.qtyMode === 'base'); }
function orderBaseQty(o,r){ return Number(o && o.quantity) || 0; }
function orderProducedQty(o,r){ const base=orderBaseQty(o,r); if(!isBaseQtyMode(r)) return base; const ings=(r&&(r.ingredients||r.ings))||[]; const sumPct=ings.reduce((s,i)=>s+(Number(i.pct??i.percentage)||0),0); return base * sumPct / 100; }
function expandRecipeIngredients(r, depth){
  depth = depth||0;
  const out=[];
  ((r&&r.ingredients)||[]).forEach(ing=>{
    const sub = depth<4 ? resolveBaseRecipe(ing, r) : null;
    if (sub && sub.id!==r.id && (sub.ingredients||[]).length){
      expandRecipeIngredients(sub, depth+1).forEach(e=>out.push({name:e.name, percentage:+(e.percentage*(Number(ing.percentage)||0)/100).toFixed(4), via:e.via||sub.name}));
    } else out.push({name:ing.name, percentage:Number(ing.percentage)||0, via:null});
  });
  const m={};
  out.forEach(e=>{ if(!m[e.name])m[e.name]={name:e.name,percentage:0,via:e.via}; m[e.name].percentage+=e.percentage; if(e.via)m[e.name].via=e.via; });
  return Object.values(m).map(e=>({name:e.name,percentage:+e.percentage.toFixed(3),via:e.via}));
}
// نسخة الشاشة (ريسيبي + أمر إنتاج)
function breakdownHTML(r, qty, unit){
  if (!recipeHasBase(r)) return '';
  const exp = expandRecipeIngredients(r);
  const tPct = exp.reduce((s,e)=>s+e.percentage,0);
  return `
    <h3 class="section-title" style="margin-top:18px;">🧪 تفكيك الأساس لخاماته الفعلية <span style="font-size:11px;font-weight:600;color:#1E40AF;background:#DBEAFE;padding:3px 10px;border-radius:6px;margin-right:8px;">دي الكميات اللي بتتوزن فعليًا</span></h3>
    <div class="ing-table">
      <div class="ing-row head"><div>#</div><div>الخامة</div><div>النسبة الكلية</div><div>الكمية</div></div>
      ${exp.map((e,i)=>`
        <div class="ing-row bk-row" data-pct="${e.percentage}">
          <div class="idx">${i+1}</div>
          <div class="nm">${esc(e.name)}${e.via?` <span style="font-size:10px;color:#1E40AF;background:#DBEAFE;border-radius:6px;padding:1px 6px;">ضمن ${esc(e.via)}</span>`:''}</div>
          <div class="pct">${e.percentage}%</div>
          <div class="amt">${fmt(e.percentage/100*qty)} ${esc(unit||'كجم')}</div>
        </div>`).join('')}
      <div class="ing-row total bk-total" data-pct="${tPct}"><div></div><div class="nm">الإجمالي</div><div class="pct">${fmt(tPct,2)}%</div><div class="amt">${fmt(tPct/100*qty)} ${esc(unit||'كجم')}</div></div>
    </div>`;
}
// نسخة الطباعة (أمر الإنتاج المطبوع — نسخة العامل والمهندس)
function printBreakdownHTML(r, qty, unit){
  if (!recipeHasBase(r)) return '';
  const exp = expandRecipeIngredients(r);
  const tPct = exp.reduce((s,e)=>s+e.percentage,0);
  return `
      <div class="section-h">🧪 تفكيك الأساس لخاماته الفعلية — دي الكميات اللي بتتوزن (على ${fmt(qty,2)} ${esc(unit||'كجم')})</div>
      <table class="ps-tbl">
        <thead><tr><th>#</th><th>الخامة</th><th>ضمن</th><th>النسبة الكلية</th><th>الكمية المطلوبة</th><th>✓</th></tr></thead>
        <tbody>
          ${exp.map((e,i)=>`<tr><td class="ps-idx">${i+1}</td><td class="ps-nm">${esc(e.name)}</td><td style="font-size:10px;">${e.via?esc(e.via):'—'}</td><td>${e.percentage}%</td><td class="ps-amt">${fmt(e.percentage/100*qty,3)} ${esc(unit||'كجم')}</td><td class="ps-chk">⬜</td></tr>`).join('')}
          <tr class="total"><td></td><td></td><td style="text-align:right;">الإجمالي</td><td>${fmt(tPct,2)}%</td><td>${fmt(tPct/100*qty,3)} ${esc(unit||'كجم')}</td><td>—</td></tr>
        </tbody>
      </table>`;
}

function renderOrders() {
  const __view = STATE.ordView || 'prod';
  document.querySelectorAll('#ordViewChips [data-ov]').forEach(b => {
    const __on = b.dataset.ov === __view;
    b.style.background = __on ? 'var(--accent)' : '';
    b.style.color = __on ? '#fff' : '';
  });
  if (__view !== 'prod') {
    const __list = document.getElementById('ordList');
    if (__list) __list.innerHTML = '';
    if (__view === 'sales') renderSalesOrders(); else renderSamplesBlock();
    return;
  }
  const __sb = document.getElementById('salesBlock');
  if (__sb) __sb.innerHTML = '';
  let os = [...(STATE.orders.orders || [])];
  if (STATE.ordStatusFlt !== 'all') os = os.filter(o => o.status === STATE.ordStatusFlt);
  if (STATE.ordSearch) {
    const q = STATE.ordSearch.toLowerCase();
    os = os.filter(o =>
      String(o.number).includes(q) ||
      (o.code || '').toLowerCase().includes(q) ||
      (o.recipe_name || '').toLowerCase().includes(q) ||
      (o.operator || '').toLowerCase().includes(q)
    );
  }
  os.sort((a, b) => (b.number || 0) - (a.number || 0));

  const list = $('#ordList');
  list.innerHTML = '';

  if (!os.length) {
    list.innerHTML = '<div class="empty"><div class="emo">🏭</div><h4>مفيش أوامر إنتاج</h4><p>اضغط "أمر إنتاج جديد" عشان تبدأ</p></div>';
    return;
  }

  os.forEach((o, i) => {
    const r = orderRecipe(o);
    const expanded = STATE.expandedOrders.has(o.id);
    const card = document.createElement('div');
    card.className = 'order-card' + (expanded ? ' expanded' : '');
    card.style.animationDelay = `${Math.min(i, 12) * 0.03}s`;
    const statusClass =
      o.status === 'منجز' ? 'done' :
      o.status === 'ملغي' ? 'cancelled' : 'processing';

    let detailHtml = '';
    if (r) {
      const qty = Number(o.quantity) || 0;
      const baseMode = isBaseQtyMode(r);
      const totalPct = orderedIngredientsWithAdds(r).reduce((s, i) => s + (Number(i.percentage) || 0), 0);
      const producedQty = baseMode ? (totalPct / 100 * qty) : qty;
      const hasProdTeam = o.prod_maker || o.prod_pourer || o.prod_weigher || o.prod_wiper || o.prod_top_labeler || o.prod_side_labeler || o.prod_reviewer || o.prod_labeler;
      detailHtml = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-bottom:14px;">
          <div><span style="color:var(--text-3);font-size:11px;">المسؤول</span><div style="font-weight:700;">${esc(o.operator || '—')}</div></div>
          <div><span style="color:var(--text-3);font-size:11px;">النوع</span><div style="font-weight:700;">${esc(r.type)}</div></div>
          <div><span style="color:var(--text-3);font-size:11px;">الفئة</span><div style="font-weight:700;">${esc(r.category)}</div></div>
          <div><span style="color:var(--text-3);font-size:11px;">EXP</span><div style="font-weight:700;color:var(--warning);">${esc(o.exp || '—')}</div></div>
          <div><span style="color:var(--text-3);font-size:11px;">💰 تكلفة الخامات</span><div style="font-weight:900;color:var(--primary);">${typeof orderCost === 'function' ? esc(formatMoney(orderCost(o).total)) : '—'}</div>${typeof orderCost === 'function' && orderCost(o).jars > 0 ? `<div style="font-size:10.5px;color:var(--text-3);">${esc(formatMoney(orderCost(o).perJar))} / برطمان</div>` : ''}</div>
        </div>
        ${hasProdTeam ? `
        <div style="background:var(--bg-2);border:1px solid var(--border);border-radius:10px;padding:12px;margin-bottom:14px;">
          <div style="font-weight:700;color:var(--primary);margin-bottom:8px;font-size:12px;">👷 فريق الإنتاج (7 مراحل)</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;font-size:12px;">
            <div><span style="color:var(--text-3);">🧪 الباتش:</span> <strong>${esc(o.prod_maker || '—')}</strong></div>
            <div><span style="color:var(--text-3);">🥫 الصبّ:</span> <strong>${esc(o.prod_pourer || '—')}</strong></div>
            <div><span style="color:var(--text-3);">⚖️ الوزن:</span> <strong>${esc(o.prod_weigher || '—')}</strong></div>
            <div><span style="color:var(--text-3);">🧽 المسح:</span> <strong>${esc(o.prod_wiper || '—')}</strong></div>
            <div><span style="color:var(--text-3);">🏷️ استيكر غطا:</span> <strong>${esc(o.prod_top_labeler || o.prod_labeler || '—')}</strong></div>
            <div><span style="color:var(--text-3);">🏷️ استيكر جانبي:</span> <strong>${esc(o.prod_side_labeler || '—')}</strong></div>
            <div><span style="color:var(--text-3);">✅ المراجعة:</span> <strong>${esc(o.prod_reviewer || '—')}</strong></div>
          </div>
        </div>` : ''}
        <h4 style="margin-bottom:8px;font-size:14px;">المكونات المطلوبة (مصنّفة قياسيًا)${orderHasActualChanges(o) ? ' <span class="konsh-chip-on">⚗️ توجد تعديلات فعلية في الكونش</span>' : ''}:</h4>
        <div class="ing-table" style="margin-bottom:12px;">
          <div class="ing-row head">
            <div>#</div><div>المكون</div><div>النسبة</div><div>الكمية</div>
          </div>
          ${(() => {
            const ordIngs = orderedIngredientsWithAdds(r);
            const grps = groupIngredientsCanonically(ordIngs);
            let rNo = 0;
            return grps.map(grp => {
              const g = grp.group;
              const gQty = (grp.sumPct / 100) * qty;
              const hdr = `<div class="ing-cat-band" style="--cat-c:${g.color};--cat-bg:${g.bg};--cat-t:${g.text};"><div class="cb-left"><span class="cb-ico">${g.ico}</span><span>${g.order}. ${esc(g.label)}</span><span class="cb-cnt">${grp.items.length}</span></div><div class="cb-sub">${fmt(grp.sumPct, 2)}% • ${fmt(gQty, 3)} ${esc(o.unit || 'كجم')}</div></div>`;
              const rows = grp.items.map(ing => {
                rNo++;
                const isOv = ing._overrideStdKg !== undefined && !ing._extra;
                const isEx = !!ing._extra;
                const actAmt = (ing._overrideActualKg !== undefined) ? Number(ing._overrideActualKg) : (ing.percentage / 100) * qty;
                const rowCls = isEx ? 'is-extra' : (isOv ? 'is-override' : '');
                const badge = isEx ? '<span class="ing-mini-badge ex">تعويضي</span>' : (isOv ? (actAmt <= 0.0001 ? '<span class="ing-mini-badge zero">مستبعد 0</span>' : `<span class="ing-mini-badge ov">بدل ${fmt(ing._overrideStdKg, 2)}</span>`) : (ing._add ? '<span class="ing-mini-badge add">ملحق</span>' : ''));
                return `<div class="ing-row ${rowCls}">
                  <div class="idx">${rNo}</div>
                  <div class="nm">${esc(ing.name)} ${badge}</div>
                  <div class="pct">${ing._add && !/%/.test(ing._addRef) ? esc(ing._addRef) : fmt(ing.percentage, 3) + '%'}</div>
                  <div class="amt">${fmt(actAmt, 3)} ${esc(o.unit || 'كجم')}</div>
                </div>`;
              }).join('');
              return hdr + rows;
            }).join('');
          })()}
          <div class="ing-row total">
            <div></div><div class="nm">الإجمالي</div>
            <div class="pct">${baseMode ? ('أساس 100% + إضافات ' + fmt(totalPct-100,3) + '%') : (fmt(totalPct,3)+'%')}</div>
            <div class="amt">${fmt(producedQty)} ${esc(o.unit || 'كجم')}${baseMode ? ' <span style="font-size:10px;color:var(--text-3);">(من أساس '+fmt(qty)+' '+esc(o.unit||'كجم')+')</span>' : ''}</div>
          </div>
        </div>
        ${breakdownHTML(r, qty, o.unit)}
        ${o.notes ? `<div style="background:var(--bg-2);border-radius:10px;padding:12px;font-size:13px;"><strong>📝 ملاحظات:</strong> ${esc(o.notes)}</div>` : ''}
        ${o.konshActual || (o.actualOverrides && Object.keys(o.actualOverrides).length) || (o.actualExtras && o.actualExtras.length) ? `<div style="background:#FEF3C7;color:#78350F;border:1.5px solid #D97706;border-radius:10px;padding:12px;font-size:12.5px;margin-top:8px;"><strong>⚗️ الموضوع فعليًا في الكونش (لا يغيّر الريسيبي الأساسية):</strong><div style="margin-top:4px;white-space:pre-line;">${esc(o.konshActual || buildKonshSummaryText(o, orderBaseRecipe(o) || r))}</div></div>` : ''}

        <div class="doc-panel">
          <div class="doc-panel-title">🖨️ مستندات وطباعة الأمر — كل مستند في صفحة A4 واحدة مستقلة</div>
          <div class="doc-actions-grid">
            <div class="doc-slot" style="--slot-c:#5B3A29;">
              <div class="ds-lbl"><span>🧾 إذن صرف الخامات</span><span class="ds-sub">SR-${esc(o.number)}</span></div>
              <div class="ds-btns">
                <button class="btn ghost sm" onclick="openOfficialPrint('${o.id}',['voucher'])">🖨️ طباعة</button>
                <button class="btn accent sm" onclick="exportOrderPDF('${o.id}','voucher')">📄 PDF</button>
              </div>
            </div>
            <div class="doc-slot" style="--slot-c:#047857;">
              <div class="ds-lbl"><span>👷 نسخة العامل</span><span class="ds-sub">مراحل الكونش</span></div>
              <div class="ds-btns">
                <button class="btn ghost sm" onclick="openOfficialPrint('${o.id}',['worker'])">🖨️ طباعة</button>
                <button class="btn success sm" onclick="exportOrderPDF('${o.id}','worker')">📄 PDF</button>
              </div>
            </div>
            <div class="doc-slot" style="--slot-c:#4A2E21;">
              <div class="ds-lbl"><span>🛠 نسخة المهندس</span><span class="ds-sub">شاملة + الكونش</span></div>
              <div class="ds-btns">
                <button class="btn ghost sm" onclick="openOfficialPrint('${o.id}',['eng'])">🖨️ طباعة</button>
                <button class="btn primary sm" onclick="exportOrderPDF('${o.id}','eng')">📄 PDF</button>
              </div>
            </div>
            <div class="doc-slot" style="--slot-c:#B88642;">
              <div class="ds-lbl"><span>📦 حزمة الأمر وإكسيل</span><span class="ds-sub">3 ورقات / XLSX</span></div>
              <div class="ds-btns">
                <button class="btn ghost sm" onclick="cleanPrintOrder('${o.id}')">🖨️ الكل (3)</button>
                <button class="btn success sm" onclick="exportOrderExcel('${o.id}')">📊 Excel</button>
                <button class="btn ghost sm" onclick="exportOrderWord('${o.id}','all')" title="حزمة Word كاملة (مهندس + إذن صرف + عامل)">📝 Word</button>
              </div>
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
            <button class="btn accent sm" onclick="exportOrderPDF('${o.id}','all')">📕 PDF الكل (3 صفحات A4)</button>
            <button class="btn ghost sm" onclick="exportVoucherEngineerPDF('${o.id}')">📄 PDF إذن + مهندس</button>
          </div>
        </div>

        <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;">
          <button class="btn warning sm" onclick="openConcheEditor('${o.id}')" title="تعديل الخامات الفعلية في الكونش دون تغيير الريسيبي الأساسية">⚗️ تعديل الكونش الفعلي</button>
          <button class="btn primary sm" onclick="editOrder('${o.id}')" ${canDo('order.edit') ? '' : 'disabled title="صلاحيتك لا تسمح"'}>✎ تعديل بيانات الأمر</button>
          <button class="btn sm" style="background:linear-gradient(135deg,#10B981,#059669);color:white;" onclick="openJarBreakdown('${o.id}')" title="عرض توزيع المكونات على البرطمانات">🫙 توزيع البرطمان</button>
          <button class="btn primary sm" onclick="openBatchExecution('${o.id}')" title="تسجيل الوزن الفعلي والفرق والهالك وتوزيع اللوتات">🧪 تنفيذ فعلي</button>
          <button class="btn success sm" onclick="setOrderStatus('${o.id}','منجز')">✓ منجز</button>
          <button class="btn ghost sm" onclick="setOrderStatus('${o.id}','قيد التنفيذ')">⏳ قيد التنفيذ</button>
          <button class="btn ghost sm" onclick="setOrderStatus('${o.id}','ملغي')">✕ إلغاء</button>
          <button class="btn danger sm" onclick="deleteOrder('${o.id}')" ${canDo('order.edit') ? '' : 'disabled title="صلاحيتك لا تسمح"'}>🗑 حذف</button>
        </div>
      `;
    } else {
      detailHtml = '<div class="empty"><div class="emo">⚠️</div><p>الريسيبي محذوف</p></div>';
    }

    card.innerHTML = `
      <div class="order-head">
        <div class="order-num">#${o.number}</div>
        <div class="order-info">
          <div class="nm">${esc(o.recipe_name)}${orderHasActualChanges(o) ? ' <span class="konsh-chip-on">⚗️ كونش معدّل</span>' : ''}</div>
          <div class="dt">📅 ${esc(o.date)} • ${esc(o.code)}${o.lot ? ` • <span style="color:var(--primary);font-weight:700;">LOT:${esc(o.lot)}</span>` : ''}${o.batch ? ` • <span style="color:var(--accent);font-weight:700;">${esc(o.batch)}</span>` : ''}</div>
        </div>
        <div class="order-info">
          <div class="dt">المسؤول</div>
          <div class="nm" style="font-size:13px;">${esc(o.operator || '—')}</div>
        </div>
        <div class="order-qty">${fmt(o.quantity, 1)} ${esc(o.unit)}${typeof jarsBadgeHtml === 'function' ? '<br>' + jarsBadgeHtml(o) : ''}</div>
        <div class="status-chip ${statusClass}">${esc(o.status)}</div>
        <div>
          <button class="icon-btn" title="${expanded ? 'إخفاء' : 'تفاصيل'}">${expanded ? '▲' : '▼'}</button>
        </div>
        ${orderShortBadge(o)}
      </div>
      <div class="order-detail">${detailHtml}</div>
    `;

    card.querySelector('.order-head').addEventListener('click', (e) => {
      if (e.target.closest('button') && !e.target.closest('.icon-btn')) return;
      if (expanded) STATE.expandedOrders.delete(o.id);
      else STATE.expandedOrders.add(o.id);
      renderOrders();
    });

    list.appendChild(card);
  });
}

function renderAdditives() {
  const list = $('#addList');
  list.innerHTML = '';
  const adds = STATE.recipes.additives || [];
  if (!adds.length) {
    list.innerHTML = '<div class="empty"><div class="emo">⚗️</div><h4>مفيش ملحقات</h4></div>';
    return;
  }
  adds.forEach((a, i) => {
    const card = document.createElement('div');
    card.className = 'add-card';
    card.style.animationDelay = `${i * 0.04}s`;
    card.innerHTML = `
      <div class="nm">${esc(a.name)} <span class="tag t-count" style="margin-right:6px;">${esc(a.category)}</span></div>
      <div class="val">${a.value} ${esc(a.unit)}</div>
      <div class="nt">${esc(a.note || '')}</div>
      <div style="display:flex;gap:4px;margin-top:8px;">
        <button class="btn ghost sm" onclick="editAdditive(${i})">✎</button>
        <button class="btn danger sm" onclick="deleteAdditive(${i})">🗑</button>
      </div>
    `;
    list.appendChild(card);
  });
}
