// ===== MODULE 12_print_sheets.js — أوراق الطباعة الغنية وقواعد التصنيع ونسختا العامل والمهندس =====
// ============== PROFESSIONAL PRINT SHEET ==============
// هل الاسم مكسرات فعلاً؟ — "سكرالوز" فيها حروف "لوز" فلازم تتشال الأول عشان متتحسبش مكسرات
function isNutName(name) {
  const s = String(name || '').replace(/سكرالوز|سكرالوس|سوكرالوز|sucralose/gi, ' ');
  return /بندق|لوز|سوداني|كاجو|فستق|عين جمل/.test(s);
}

// ============== v23: التصنيف القياسي لمكونات الريسيبي (ترتيب المصنع الموحّد) ==============
const CANON_GROUPS = [
  { key: 'fats',     order: 1,  ico: '🧈', label: 'الدهون والزيوت',          short: 'دهون وزيوت',       color: '#B88642', bg: '#FDF6E9', text: '#6D4B16' },
  { key: 'emuls',    order: 2,  ico: '🧪', label: 'المستحلبات وروابط الزيت', short: 'مستحلبات وروابط',  color: '#0F766E', bg: '#EDF7F6', text: '#0B4F4A' },
  { key: 'nuts',     order: 3,  ico: '🌰', label: 'المكسرات والبذور',        short: 'مكسرات وبذور',     color: '#9A5B25', bg: '#FBF2EA', text: '#6E3E16' },
  { key: 'cocoa',    order: 4,  ico: '🍫', label: 'الكاكاو ومشتقاته',        short: 'كاكاو ومشتقاته',   color: '#4A2E21', bg: '#F5EEEA', text: '#2B1B14' },
  { key: 'sugars',   order: 5,  ico: '🍬', label: 'السكريات والمحليات',      short: 'سكريات ومحليات',   color: '#9D174D', bg: '#FDF2F7', text: '#70123A' },
  { key: 'dairy',    order: 6,  ico: '🥛', label: 'الألبان والبروتينات',     short: 'ألبان وبروتينات',  color: '#1D4ED8', bg: '#EFF5FF', text: '#1E3A8A' },
  { key: 'fibers',   order: 7,  ico: '🌾', label: 'الألياف والنشويات',       short: 'ألياف ونشويات',    color: '#6D28D9', bg: '#F5F1FE', text: '#4C1D95' },
  { key: 'bases',    order: 8,  ico: '🧱', label: 'الأساسات الجاهزة والعبوات', short: 'أساسات جاهزة',   color: '#334155', bg: '#F1F5F9', text: '#1E293B' },
  { key: 'flavors',  order: 9,  ico: '☕', label: 'الفواكه والقهوة والنكهات', short: 'فواكه ونكهات',    color: '#047857', bg: '#EEF8F3', text: '#065F46' },
  { key: 'additive', order: 10, ico: '⚗️', label: 'الإضافات والمواد المساعدة', short: 'إضافات ومساعدات', color: '#64748B', bg: '#F4F6F8', text: '#334155' },
];
const CANON_BY_KEY = Object.fromEntries(CANON_GROUPS.map(g => [g.key, g]));

function canonicalGroupKey(name, existingCat) {
  const n = String(name || '').replace(/🔁/g, '').trim();
  const ec = String(existingCat || '').trim();
  if (/عبوة|مخزن|سبريد دارك ساده|سبريد شوكولا بيضاء|حلاوة طحينية اسبريد سادة|مشروب الكلاسيك|بارات عجينة عجوة|^شوكولاته (دارك|ميلك|ابيض)/.test(n)) return 'bases';
  if (ec === 'أساس جاهز' || ec === 'عبوات جاهزة') return 'bases';
  if (/ليثيسين|PGPR|رابط الزيت|Oil Binder|أويل بيندر|اويل بيندر|أويل بندر|اويل بندر|هيمون/i.test(n)) return 'emuls';
  const cleanNut = n.replace(/سكرالوز|سكرالوس|سوكرالوز|sucralose/gi, ' ');
  if (/بندق|لوز|سوداني|سودانى|كاجو|فستق|عين جمل|سمسم|لب عباد|لب يقطين|لب قرع|شيا|كتان/.test(cleanNut)) {
    if (/زيت بندق/.test(n)) return 'fats';
    return 'nuts';
  }
  if (/ملح|حمض ستريك|سوربات|انتي فومنج|أنتي فومنج|سيليكا|سيليكه|جليسرين|بكتين|مستخلص شاي|مستخلص قهوه خضراء|مستخلص جارسينيا/.test(n)) return 'additive';
  if (/بولي ديكستروز|بولي \(بولي|إنولين|انولين|ألياف|\bرز\b|أرز|رز مطحون|نشا/.test(n)) return 'fibers';
  if (/سكر|ستيفيا|سيبقا|اريثريتول|إريثريتول|ايرثريتول|أريثيرتول|ايرثيرتول|اريثيرتول|إريثيريتول|ايزومالت|إيزومالت|سكرالوز|سربيتول|سوربيتول|محلي|عسل|دبس/.test(n)) return 'sugars';
  if (/زيت|شورتنج|بديل زبد|زبدة بديل|زبدة كاكاو|زبده كاكاو|أوليين|اوليين|أولين|اولين/.test(n)) return 'fats';
  if (/جوز هند/.test(n) && (/زيت|دهون/.test(n) || /زيت|دهون/.test(ec))) return 'fats';
  if (/جوز هند/.test(n)) return 'flavors';
  if (/كاكاو|كوكوماس|كوكو ماس|كاكوماس/.test(n)) return 'cocoa';
  if (/لبن|حليب|شرش|شانتيه|بروتين|كريم/.test(n)) return 'dairy';
  if (/فراولة|تين|عجوة|تمر|قهوه|قهوة|ناسكافيه|نسكافيه|بن دي كاف|قرفة|قرفه|جنزبيل|زنجبيل|فانيليا|نوي|نوى|خروب|دوم|كرك/.test(n)) return 'flavors';
  return 'additive';
}
function canonicalGroupInfo(name, existingCat) {
  return CANON_BY_KEY[canonicalGroupKey(name, existingCat)] || CANON_GROUPS[CANON_GROUPS.length - 1];
}
function classifyIngName(name, existingCat) {
  return canonicalGroupInfo(name, existingCat).short;
}
function groupIngredientsCanonically(ings) {
  const buckets = {};
  (ings || []).forEach(raw => {
    const nm = (raw.name || raw.n || '').trim();
    if (!nm) return;
    const g = canonicalGroupInfo(nm, raw.cat || '');
    if (!buckets[g.key]) buckets[g.key] = { group: g, items: [], sumPct: 0, sumAmt: 0 };
    const pct = Number(raw.percentage ?? raw.pct) || 0;
    const item = Object.assign({}, raw, { name: nm, percentage: pct, _canon: g });
    buckets[g.key].items.push(item);
    buckets[g.key].sumPct += pct;
    buckets[g.key].sumAmt += Number(raw.amt || 0);
  });
  return CANON_GROUPS.filter(g => buckets[g.key] && buckets[g.key].items.length).map(g => {
    const b = buckets[g.key];
    b.items.sort((a, b2) => (b2.percentage || 0) - (a.percentage || 0));
    return b;
  });
}
function sortIngredientsCanonically(ings) {
  const out = [];
  groupIngredientsCanonically(ings).forEach(b => b.items.forEach(i => out.push(i)));
  return out;
}
function recipeAdditivesFor(r) {
  return (STATE.recipes.additives || []).filter(a => additiveApplies(a, r));
}
function recipeEffectiveAdditives(r, order) {
  const adds = recipeAdditivesFor(r);
  const ov = (order && order.actualOverrides && typeof order.actualOverrides === 'object') ? order.actualOverrides : {};
  const qty = order ? (Number(order.quantity) || 0) : 0;
  return adds.map(a => {
    const stdPct = a.unit === '%' ? (Number(a.value) || 0) : (a.unit === 'جرام/كجم' ? (Number(a.value) || 0) / 10 : 0);
    const stdKg = qty > 0 ? (stdPct / 100) * qty : 0;
    const norm = normalizeMaterialName(a.name);
    const ovKey = Object.prototype.hasOwnProperty.call(ov, a.name) ? a.name : (norm && Object.prototype.hasOwnProperty.call(ov, norm) ? norm : null);
    if (ovKey !== null && qty > 0) {
      const actualKg = Math.max(0, Number(ov[ovKey]) || 0);
      return Object.assign({}, a, { _stdPct: stdPct, _overrideStdKg: stdKg, _overrideActualKg: actualKg, _pct: +(actualKg / qty * 100).toFixed(6) });
    }
    return Object.assign({}, a, { _pct: stdPct });
  });
}
function buildKonshSummaryText(o, r) {
  if (!o || !r) return '';
  const qty = Number(o.quantity) || 0;
  const unit = o.unit || 'كجم';
  const ov = (o.actualOverrides && typeof o.actualOverrides === 'object') ? o.actualOverrides : {};
  const extras = Array.isArray(o.actualExtras) ? o.actualExtras.filter(x => x && String(x.name || '').trim() && Number(x.kg) > 0) : [];
  const baseFlat = collectAllIngredients(r);
  const lines = [];
  Object.keys(ov).forEach(nm => {
    const actualKg = Math.max(0, Number(ov[nm]) || 0);
    const baseItem = baseFlat.find(x => (x.name || x.n || '').trim() === nm);
    const addItem = !baseItem ? recipeAdditivesFor(r).find(a => a.name === nm || normalizeMaterialName(a.name) === nm) : null;
    const stdKg = baseItem ? (Number(baseItem.percentage) || 0) / 100 * qty
      : addItem ? (addItem.unit === '%' ? (Number(addItem.value) || 0) / 100 * qty : (Number(addItem.value) || 0) * qty / 1000) : null;
    if (stdKg !== null) {
      const diff = actualKg - stdKg;
      const dTxt = (diff >= 0 ? '+' : '') + fmt(diff, 3);
      lines.push(`${nm}: ${fmt(actualKg, 3)} ${unit} (بدل ${fmt(stdKg, 3)}، ${dTxt})`);
    } else {
      lines.push(`${nm}: ${fmt(actualKg, 3)} ${unit}`);
    }
  });
  extras.forEach(ex => {
    lines.push(`+ ${String(ex.name).trim()}: ${fmt(Number(ex.kg) || 0, 3)} ${unit} (تعويضي)`);
  });
  if (!lines.length) return '';
  const prefix = (o.actualReason || '').trim() ? `السبب: ${o.actualReason.trim()} — ` : 'تعديل فعلي بالكونش (لا يغيّر الريسيبي): ';
  return prefix + lines.join(' | ');
}

// ============== محرر الكونش الفعلي التفاعلي (الريسيبي الأساسية ثابتة!) ==============
window.openConcheEditor = function(orderId, draftOpts) {
  const o = orderId ? STATE.orders.orders.find(x => x.id === orderId) : null;
  if (!o && !draftOpts) { toast('الأمر مش موجود', 'danger'); return; }
  const r = draftOpts ? draftOpts.recipe : orderBaseRecipe(o);
  if (!r) { toast('الريسيبي مش موجود', 'danger'); return; }
  const qty = draftOpts ? (Number(draftOpts.qty) || 0) : (Number(o.quantity) || 0);
  const unit = (o && o.unit) || r.unit || 'كجم';
  if (qty <= 0) { toast('أدخل كمية أمر صحيحة أولاً', 'warning'); return; }

  const initOv = Object.assign({}, (draftOpts ? draftOpts.actualOverrides : (o && o.actualOverrides)) || {});
  const initExtras = JSON.parse(JSON.stringify((draftOpts ? draftOpts.actualExtras : (o && o.actualExtras)) || []));
  let reasonVal = (draftOpts ? draftOpts.actualReason : (o && o.actualReason)) || '';

  const st = computeInventoryStatus(o ? o.id : null);
  const availMap = {};
  (st.materials || []).forEach(m => { availMap[m.name] = Number(m.remaining) || 0; });
  const invNames = (st.materials || []).filter(m => !m.isUnmapped).map(m => m.name).sort((a,b) => a.localeCompare(b, 'ar'));

  // Base recipe items (completely untouched!) + auto-applied additives
  const baseFlat = collectAllIngredients(r).map(i => ({ name: (i.name || i.n || '').trim(), pct: Number(i.percentage) || 0, cat: i.cat || '', _add: false }));
  const addFlat = recipeAdditivesFor(r).map(a => {
    const pct = a.unit === '%' ? (Number(a.value) || 0) : (a.unit === 'جرام/كجم' ? (Number(a.value) || 0) / 10 : 0);
    return { name: a.name, pct, cat: 'ملحق', _add: true, _addRef: `${a.value} ${a.unit}` };
  });
  const allRows = [...baseFlat, ...addFlat];
  const groups = groupIngredientsCanonically(allRows.map(x => ({ ...x, percentage: x.pct })));

  const buildRowsHTML = () => groups.map(grp => {
    const gRows = grp.items.map(it => {
      const nm = it.name;
      const stdKg = +(it.pct / 100 * qty).toFixed(3);
      const hasOv = Object.prototype.hasOwnProperty.call(initOv, nm);
      const actKg = hasOv ? +(Number(initOv[nm]) || 0).toFixed(3) : stdKg;
      const mat = ingredientMaterial(r, { name: nm });
      const av = mat && availMap[mat] !== undefined ? availMap[mat] : null;
      const short = av !== null && av < actKg - 0.0005;
      const cls = hasOv ? (actKg <= 0.0001 ? 'zero' : 'mod') : '';
      const diff = +(actKg - stdKg).toFixed(3);
      const diffCls = Math.abs(diff) < 0.0005 ? 'eq' : (diff > 0 ? 'pos' : 'neg');
      const diffTxt = Math.abs(diff) < 0.0005 ? 'مطابق' : ((diff > 0 ? '+' : '') + fmt(diff, 3));
      const avBadge = av === null ? '' : `<span style="color:${short ? '#DC2626' : '#059669'};font-weight:700;"> • متاح ${fmt(av, 2)}</span>`;
      return `<div class="conche-row ${cls}" data-nm="${esc(nm)}" data-std="${stdKg}" data-add="${it._add ? '1' : '0'}">
        <div>
          <div class="cr-name">${esc(nm)}${it._add ? ' <span class="ing-mini-badge add">ملحق</span>' : ''}</div>
          <div class="cr-meta">${fmt(it.pct, it.pct > 0 && it.pct < 0.01 ? 4 : 2)}%${avBadge}</div>
        </div>
        <div class="cr-std" style="text-align:center;font-family:'JetBrains Mono',monospace;font-weight:700;">${fmt(stdKg, 3)} ${esc(unit)}</div>
        <div class="cr-inp"><input type="number" step="0.001" min="0" class="ce-act-inp" value="${actKg}" data-nm="${esc(nm)}" data-std="${stdKg}"></div>
        <div class="cr-diff-wrap"><div class="conche-diff ${diffCls}">${diffTxt}</div>
          ${av !== null && av < stdKg ? `<button type="button" class="btn ghost sm" style="padding:3px 7px;font-size:10px;min-height:24px;" onclick="window.__ceUseAvail(this,${Math.max(0, +av.toFixed(3))})" title="استخدم المتاح بالمخزن فقط">⇄ المتاح</button>` : `<button type="button" class="btn ghost sm" style="padding:3px 7px;font-size:10px;min-height:24px;" onclick="window.__ceResetRow(this,${stdKg})" title="إرجاع للقياسي">↩</button>`}
        </div>
      </div>`;
    }).join('');
    return `<div class="conche-cat-hdr">${grp.group.ico} ${grp.group.order}. ${esc(grp.group.label)}</div>${gRows}`;
  }).join('');

  const buildExtrasHTML = (list) => list.map((ex, i) => `
    <div class="conche-row extra ce-extra-row" data-idx="${i}">
      <div><div class="cr-name">➕ ${esc(ex.name)} <span class="ing-mini-badge ex">تعويضي</span></div>
        <div class="cr-meta">${esc(classifyIngName(ex.name))}${ex.note ? ' • ' + esc(ex.note) : ''}</div></div>
      <div class="cr-std" style="text-align:center;color:var(--text-3);">0.000</div>
      <div class="cr-inp"><input type="number" step="0.001" min="0" class="ce-extra-kg" value="${+(Number(ex.kg) || 0).toFixed(3)}"></div>
      <div class="conche-diff pos">+${fmt(Number(ex.kg) || 0, 3)}</div>
      <div style="text-align:center;"><button type="button" class="btn danger sm" style="padding:3px 8px;min-height:26px;" onclick="this.closest('.ce-extra-row').remove();window.__ceRecalc();">🗑</button></div>
    </div>`).join('');

  const stdTotal = allRows.reduce((s, x) => s + (x.pct / 100 * qty), 0);
  const body = `
    <div class="conche-lock-banner">
      🔒 <strong>الريسيبي الأساسية (${esc(r.code)} — ${esc(r.name)}) ثابتة ولا تتغيّر إطلاقًا.</strong><br>
      أي تعديل أو تعويض هنا يُحفظ داخل <strong>أمر الإنتاج فقط</strong>، ويتخصم تلقائيًا من المخزون، ويطبع في إذن الصرف وورقة العامل والمهندس والإكسيل.
    </div>
    <div class="conche-balance-bar" id="ceBalance">
      <div class="conche-bal-item"><div class="lbl">الإجمالي القياسي</div><div class="val" id="ceStdTot">${fmt(stdTotal, 3)}</div></div>
      <div class="conche-bal-item"><div class="lbl">الإجمالي الفعلي بالكونش</div><div class="val" id="ceActTot" style="color:#D97706;">—</div></div>
      <div class="conche-bal-item"><div class="lbl">الفرق الصافي (${esc(unit)})</div><div class="val" id="ceDiffTot">—</div></div>
      <div class="conche-bal-item"><div class="lbl">عدد التعديلات</div><div class="val" id="ceModCnt">0</div></div>
    </div>
    <div style="max-height:42vh;overflow:auto;padding-inline-end:2px;" id="ceRowsWrap">
      ${buildRowsHTML()}
      <div class="conche-cat-hdr" style="background:#065F46;border-inline-start-color:#10B981;">➕ خامات تعويضية / بدائل مضافة للكونش فقط</div>
      <div id="ceExtrasList">${buildExtrasHTML(initExtras)}</div>
      <div class="conche-extra-add">
        <input id="ceNewName" list="ceInvList" placeholder="اسم الخامة التعويضية (مثلاً: كاكاو اسباني / بولي ديكستروز)">
        <input id="ceNewKg" type="number" step="0.001" min="0" placeholder="الكمية (${esc(unit)})">
        <input id="ceNewNote" placeholder="ملاحظة (اختياري)">
        <button type="button" class="btn success sm" onclick="window.__ceAddExtra()">+ إضافة</button>
      </div>
      <datalist id="ceInvList">${invNames.map(n => `<option value="${esc(n)}"></option>`).join('')}</datalist>
    </div>
    <div style="margin-top:10px;">
      <label style="font-size:12px;font-weight:800;">📝 سبب التعديل الفعلي</label>
      <div class="conche-reason-chips">
        <button type="button" onclick="document.getElementById('ceReason').value='نقص خامة بالمخزن — تعويض ببديل مناسب'">نقص خامة بالمخزن</button>
        <button type="button" onclick="document.getElementById('ceReason').value='استخدام متبقي لوت مفتوح بالمخزن'">استخدام متبقي لوت</button>
        <button type="button" onclick="document.getElementById('ceReason').value='تعديل قوام / لزوجة بالكونش'">تعديل قوام / لزوجة</button>
        <button type="button" onclick="document.getElementById('ceReason').value='مواصفة عميل خاصة لهذه التشغيلة'">مواصفة عميل خاصة</button>
      </div>
      <input id="ceReason" value="${esc(reasonVal)}" placeholder="اكتب سبب التعديل الفعلي..." style="width:100%;padding:8px 10px;border-radius:8px;border:1px solid var(--border-l);background:var(--bg-1);color:var(--text);">
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
      <button type="button" class="btn ghost sm" onclick="window.__ceResetAll()">↩️ إعادة كل القيم للقياسي</button>
      <button type="button" class="btn ghost sm" onclick="window.__ceAutoFillDiff()" title="عرض الفرق المطلوب تعويضه">⚖️ فحص توازن الدفعة</button>
    </div>
  `;

  window.__ceRecalc = function() {
    let actTot = 0, stdT = 0, mods = 0;
    document.querySelectorAll('#ceRowsWrap .conche-row:not(.extra)').forEach(row => {
      const inp = row.querySelector('.ce-act-inp');
      const std = Number(inp.dataset.std) || 0;
      const act = Math.max(0, Number(inp.value) || 0);
      stdT += std; actTot += act;
      const diff = +(act - std).toFixed(3);
      const dEl = row.querySelector('.conche-diff');
      row.classList.remove('mod', 'zero');
      if (Math.abs(diff) > 0.0005) {
        mods++;
        row.classList.add(act <= 0.0001 ? 'zero' : 'mod');
        dEl.className = 'conche-diff ' + (diff > 0 ? 'pos' : 'neg');
        dEl.textContent = (diff > 0 ? '+' : '') + fmt(diff, 3);
      } else {
        dEl.className = 'conche-diff eq';
        dEl.textContent = 'مطابق';
      }
    });
    document.querySelectorAll('#ceExtrasList .ce-extra-row').forEach(row => {
      const kg = Math.max(0, Number(row.querySelector('.ce-extra-kg').value) || 0);
      actTot += kg;
      if (kg > 0) mods++;
      row.querySelector('.conche-diff').textContent = '+' + fmt(kg, 3);
    });
    const net = +(actTot - stdT).toFixed(3);
    const aEl = document.getElementById('ceActTot');
    const nEl = document.getElementById('ceDiffTot');
    const mEl = document.getElementById('ceModCnt');
    if (aEl) aEl.textContent = fmt(actTot, 3);
    if (nEl) {
      nEl.textContent = (Math.abs(net) < 0.001 ? '0.000 ✅' : ((net > 0 ? '+' : '') + fmt(net, 3) + ' ⚠️'));
      nEl.style.color = Math.abs(net) < 0.001 ? '#059669' : '#DC2626';
    }
    if (mEl) mEl.textContent = String(mods);
  };
  window.__ceUseAvail = (btn, av) => {
    const inp = btn.closest('.conche-row').querySelector('.ce-act-inp');
    inp.value = av; window.__ceRecalc();
  };
  window.__ceResetRow = (btn, std) => {
    const inp = btn.closest('.conche-row').querySelector('.ce-act-inp');
    inp.value = std; window.__ceRecalc();
  };
  window.__ceResetAll = () => {
    document.querySelectorAll('#ceRowsWrap .conche-row:not(.extra) .ce-act-inp').forEach(inp => { inp.value = inp.dataset.std; });
    const el = document.getElementById('ceExtrasList'); if (el) el.innerHTML = '';
    const rEl = document.getElementById('ceReason'); if (rEl) rEl.value = '';
    window.__ceRecalc();
  };
  window.__ceAutoFillDiff = () => {
    window.__ceRecalc();
    const diffTxt = (document.getElementById('ceDiffTot') || {}).textContent || '';
    toast('صافي فرق الوزن مقارنة بالقياسي: ' + diffTxt + ' ' + unit, 'info');
  };
  window.__ceAddExtra = () => {
    const nm = (document.getElementById('ceNewName').value || '').trim();
    const kg = Number(document.getElementById('ceNewKg').value) || 0;
    const note = (document.getElementById('ceNewNote').value || '').trim();
    if (!nm || kg <= 0) { toast('اكتب اسم الخامة وكمية أكبر من صفر', 'warning'); return; }
    const wrap = document.getElementById('ceExtrasList');
    const div = document.createElement('div');
    div.className = 'conche-row extra ce-extra-row';
    div.innerHTML = `<div><div class="cr-name" data-ename="${esc(nm)}" data-enote="${esc(note)}">➕ ${esc(nm)} <span class="ing-mini-badge ex">تعويضي</span></div>
      <div class="cr-meta">${esc(classifyIngName(nm))}${note ? ' • ' + esc(note) : ''}</div></div>
      <div class="cr-std" style="text-align:center;color:var(--text-3);">0.000</div>
      <div class="cr-inp"><input type="number" step="0.001" min="0" class="ce-extra-kg" value="${+kg.toFixed(3)}"></div>
      <div class="conche-diff pos">+${fmt(kg, 3)}</div>
      <div style="text-align:center;"><button type="button" class="btn danger sm" style="padding:3px 8px;min-height:26px;" onclick="this.closest('.ce-extra-row').remove();window.__ceRecalc();">🗑</button></div>`;
    wrap.appendChild(div);
    div.querySelector('.ce-extra-kg').addEventListener('input', window.__ceRecalc);
    document.getElementById('ceNewName').value = '';
    document.getElementById('ceNewKg').value = '';
    document.getElementById('ceNewNote').value = '';
    window.__ceRecalc();
  };

  openModal(`⚗️ الكونش الفعلي — ${o ? ('أمر #' + o.number) : 'أمر جديد'} (${r.code})`, body, async () => {
    const newOv = {};
    document.querySelectorAll('#ceRowsWrap .conche-row:not(.extra) .ce-act-inp').forEach(inp => {
      const std = Number(inp.dataset.std) || 0;
      const act = Math.max(0, Number(inp.value) || 0);
      if (Math.abs(act - std) > 0.0005) newOv[inp.dataset.nm] = +act.toFixed(4);
    });
    const newExtras = [];
    document.querySelectorAll('#ceExtrasList .ce-extra-row').forEach(row => {
      const nmEl = row.querySelector('[data-ename]');
      const nm = nmEl ? nmEl.dataset.ename : (row.querySelector('.cr-name')?.textContent || '').replace(/➕|تعويضي/g, '').trim();
      const note = nmEl ? (nmEl.dataset.enote || '') : '';
      const kg = Math.max(0, Number(row.querySelector('.ce-extra-kg')?.value) || 0);
      if (nm && kg > 0) newExtras.push({ name: nm, kg: +kg.toFixed(4), cat: classifyIngName(nm), note });
    });
    const reason = (document.getElementById('ceReason')?.value || '').trim();
    if (draftOpts && typeof draftOpts.onSave === 'function') {
      draftOpts.onSave({ actualOverrides: newOv, actualExtras: newExtras, actualReason: reason });
      return true;
    }
    o.actualOverrides = newOv;
    o.actualExtras = newExtras;
    o.actualReason = reason;
    o.konshActual = buildKonshSummaryText(o, r);
    o.updated_at = nowISO();
    await saveOrders();
    if (typeof auditLog === 'function') await auditLog('order.conche_actual', `تعديل الكونش الفعلي لأمر #${o.number}`, { overrides: newOv, extras: newExtras, reason });
    renderAll();
    toast(Object.keys(newOv).length || newExtras.length ? '✅ تم حفظ التعديل الفعلي بالكونش (الريسيبي الأساسية ثابتة)' : '↩️ تمت إعادة الأمر للريسيبي القياسية', 'success');
    return true;
  });
  setTimeout(() => {
    document.querySelectorAll('#ceRowsWrap .ce-act-inp, #ceExtrasList .ce-extra-kg').forEach(inp => inp.addEventListener('input', window.__ceRecalc));
    window.__ceRecalc();
  }, 40);
};


function sortIngredientsForProduction(ings, unit) {
  // الترتيب: الدهون (زيوت/زبدة) -> ثم الليثيسين والإيمولسيفايرز -> ثم باقي المكونات
  // -> ثم الملح -> ثم الأريثيرتول (مطحون، يُضاف آخر المكونات) -> ثم رابط الزيت/الهيمونة (آخر حاجة في الكونش)
  const fatKeywords = ['زيت', 'بديل زبدة', 'زبدة كاكاو', 'زبدة', 'كوكوماس'];
  const emulKeywords = ['ليثيسين', 'PGPR', 'سيليكا'];
  const saltKeyword = 'ملح';
  const sugarKeywords = ['سكر', 'ستيفيا', 'محلي', 'سكرالوز'];
  const erythritolKeywords = ['اريثريتول', 'إريثريتول', 'ايرثريتول', 'أريثيرتول', 'ايرثيرتول', 'اريثيرتول', 'إريثيريتول'];
  const oilBinderKeywords = ['رابط الزيت', 'Oil Binder', 'oil binder', 'أويل بندر', 'اويل بندر', 'هيمونة', 'هيمونه'];
  function priorityOf(name) {
    name = String(name || '');
    // الترتيب المطلوب: الدهون أولاً → المستحلب → باقي المكونات → السكر/المحلي (على نسب) → الهيمونة/الأويل بيندر (آخر الكونش)
    // ملاحظة: رابط الزيت اسمه يحتوي على كلمة "زيت" لذلك نفحصه أولاً قبل الدهون
    if (oilBinderKeywords.some(k => name.includes(k))) return 9; // آخر حاجة في الكونش
    if (erythritolKeywords.some(k => name.includes(k))) return 8; // محلي يُطحن ويُضاف أخيراً على نسب
    if (sugarKeywords.some(k => name.includes(k))) return 7;      // السكر/المحلي يُضاف بعد باقي المكونات على نسب
    if (fatKeywords.some(k => name.includes(k))) return 1;
    if (emulKeywords.some(k => name.includes(k))) return 2;
    if (name.includes(saltKeyword)) return 5;
    return 3;
  }
  return [...ings].sort((a, b) => {
    const na = a.name || a.n || '';
    const nb = b.name || b.n || '';
    return priorityOf(na) - priorityOf(nb);
  });
}

// ============== MANUFACTURING RULES HELPERS ==============
// تحديد ما إذا كانت التركيبة سبريد (القواعد تنطبق فقط على الاسبريدات)
function isSpreadRecipe(r) {
  const n = (r.name || '');
  return n.includes('سبريد');
}
// تحديد ما إذا كانت التركيبة ميلك أو أبيض (تحتاج تحذير حرارة)
function isMilkRecipe(r) {
  const ings = (r.ings || r.ingredients || []);
  const hasMilk = ings.some(i => /لبن|شرش/.test(i.n || i.name || ''));
  const milkInName = /ميلك|شوكولا بيضاء|أبيض|ابيض/.test(r.name || '');
  return hasMilk || milkInName;
}
// تحديد ما إذا كانت داركة أو حساسية (لقاعدة الأريثيرتول)
function isDarkOrAllergy(r) {
  const isDark = /دارك/.test(r.name || '');
  const isAllergy = (r.category || '').includes('حساسية');
  return isDark || isAllergy;
}
// تحديد المكسرات (بندق/لوز) في التركيبة
function getNutsInRecipe(r) {
  const ings = (r.ings || r.ingredients || []);
  return ings.filter(i => { const s = String(i.n || i.name || '').replace(/سكرالوز|سكرالوس|سوكرالوز|sucralose/gi, ' '); return /بندق|لوز/.test(s); });
}
function hasNuts(r) {
  return getNutsInRecipe(r).length > 0;
}
// الحصول على الزيوت الأساسية (جوز هند + سبريد) — لا تشمل بديل زبدة كاكاو ولا أوليين
function getMainOils(r) {
  const oils = [];
  // من الحقول المنفصلة (v4)
  if (r.coconut > 0) oils.push({ name: 'زيت جوز هند', percentage: r.coconut });
  if (r.spreadOil > 0) oils.push({ name: 'زيت سبريد', percentage: r.spreadOil });
  // من ingredients
  const ings = (r.ings || r.ingredients || []);
  ings.forEach(i => {
    const n = i.n || i.name || '';
    if (/زيت جوز هند|زيت سبريد/.test(n)) {
      oils.push({ name: n, percentage: Number(i.pct ?? i.percentage) || 0 });
    }
  });
  return oils;
}
// الحصول على الستيفيا في التركيبة
function getSteviaIngredient(r) {
  const ings = (r.ings || r.ingredients || []);
  return ings.find(i => /ستيفيا/.test(i.n || i.name || ''));
}
function hasStevia(r) {
  return !!getSteviaIngredient(r);
}
// اسم المستحلب المناسب
function getEmulsifierName(r) {
  return isAllergyCategory(r) ? 'ليثيسين دوار الشمس' : 'ليثيسين الصويا';
}
// فحص وجود الأريثيرتول في التركيبة (من المكونات أو من نوع المحلي)
function recipeHasErythritol(r) {
  if (/erythritol/i.test(r.sweet || '')) return true;
  const ings = (r.ings || r.ingredients || []);
  return ings.some(i => /اريثريتول|إريثريتول|ايرثريتول|أريثيرتول|ايرثيرتول|اريثيرتول|إريثيريتول/.test(i.n || i.name || ''));
}
// حساب كميات الهيمونة + الأويل بيندر المطبّقة على التركيبة (تُذوّبان في الشورتنج بنفس وزنهما المجمّع)
function getHymonOilBinder(r, qty) {
  const adds = (STATE.recipes.additives || []);
  let hymonPct = 0, obPct = 0;
  adds.forEach(a => {
    if (a.unit !== '%') return;
    if (!additiveApplies(a, r)) return;
    const nm = a.name || '';
    if (/هيمون/.test(nm)) hymonPct += Number(a.value) || 0;
    else if (/رابط الزيت|Oil Binder/i.test(nm)) obPct += Number(a.value) || 0;
  });
  const totalPct = hymonPct + obPct;
  return {
    hymonPct, obPct, totalPct,
    hymonKg: (hymonPct / 100) * qty,
    obKg: (obPct / 100) * qty,
    totalKg: (totalPct / 100) * qty
  };
}
// فحص وجود رابط الزيت (Oil Binder / الهيمونة) في التركيبة
function recipeHasOilBinder(r) {
  const ings = (r.ings || r.ingredients || []);
  return ings.some(i => /رابط الزيت|Oil Binder|oil binder|أويل بندر|اويل بندر|هيمون/i.test(i.n || i.name || ''));
}
// المكونات التي تحتاج طحن
function getGroundIngredients(r) {
  const ings = (r.ings || r.ingredients || []);
  const result = [];
  if (ings.some(i => /سكر عادي/.test(i.n || i.name || ''))) result.push('السكر العادي');
  if (recipeHasErythritol(r)) result.push('الأريثيرتول');
  if (isDarkOrAllergy(r)) {
    // الداركات والحساسية يتم فيها استبدال الستيفيا بالأريثيرتول → يحتاج طحن
    if (hasStevia(r) && !result.includes('الأريثيرتول')) result.push('الأريثيرتول (بديل الستيفيا)');
  }
  if (ings.some(i => /\bرز\b|أرز|رز مطحون/.test(i.n || i.name || ''))) result.push('الأرز');
  return result;
}

// تحذير نظام ألوان الأدوات لتركيبات الحساسية (أحمر = لبن ممنوع، أزرق = مكسرات)
function buildAllergyColorWarning(r) {
  if (!(r.category || '').includes('حساسية')) return '';
  const noNuts = !hasNuts(r);
  let html = '<div class="allergy-warn">';
  html += '<div class="aw-title">⚠️ تركيبة حساسية — نظام ألوان الأدوات إلزامي</div>';
  html += '<div class="aw-row aw-red"><span class="aw-dot" style="background:#DC2626"></span><span>كل الأدوات <b>الحمراء</b> ممنوعة نهائيًا — دي مخصّصة <b>للّبن</b>، والتركيبة دي خالية من اللبن تمامًا</span></div>';
  if (noNuts) {
    html += '<div class="aw-row aw-blue"><span class="aw-dot" style="background:#2563EB"></span><span>كمان الأدوات <b>الزرقاء</b> ممنوعة — دي مخصّصة <b>للمكسرات</b>، ودي حساسية <b>ساده</b> من غير مكسرات</span></div>';
  } else {
    html += '<div class="aw-row aw-blue"><span class="aw-dot" style="background:#2563EB"></span><span>الأدوات <b>الزرقاء</b> (المكسرات) مسموحة هنا لأن التركيبة فيها مكسرات</span></div>';
  }
  html += '</div>';
  return html;
}

// بناء صندوق قواعد التصنيع التطبيقية الديناميكية
function buildManufacturingRules(r, qty) {
  // القواعد تنطبق على كل التركيبات ما عدا المشروبات/البودر (سبريد + شوكولاتة + زبدة)
  const _kind = inferRecipeKind(r);
  const _isDrink = (_kind === 'مشروب' || _kind === 'بودر' || (r.category || '') === 'مشروبات');
  if (_isDrink) return '';
  if (!qty || qty <= 0) return '';

  const oils = getMainOils(r);
  const totalOilPct = oils.reduce((s, o) => s + (Number(o.percentage) || 0), 0);
  const totalOilKg = (totalOilPct / 100) * qty;
  const oneThirdKg = totalOilKg / 3;
  const afterThirdKg = totalOilKg - oneThirdKg;
  const nutsList = getNutsInRecipe(r).map(i => i.n || i.name).join(' + ');
  // الهيمونة + الأويل بيندر: يُذوّبان معاً في زبدة كاكاو بديلة بنفس وزنهما المجمّع (يُخصم من الدهون)
  const ob = getHymonOilBinder(r, qty);

  let html = '<div class="mfg-rules">';
  html += '<div class="section-h" style="background:#FFF3D6;border-right-color:#D97706;color:#7a4800;">⚙️ قواعد التصنيع التطبيقية (اقرأها قبل البدء)</div>';

  // 1) ملخص الزيوت
  if (totalOilKg > 0) {
    html += '<div class="mfg-box">';
    html += '<div class="mfg-title">🥥 إجمالي الزيوت الأساسية (جوز هند + سبريد):</div>';
    oils.forEach(o => {
      const kg = (Number(o.percentage) / 100) * qty;
      html += `<div class="mfg-row">• ${esc(o.name)}: <strong>${fmt(o.percentage, 2)}%</strong> = <strong>${fmt(kg, 3)} كجم</strong></div>`;
    });
    html += `<div class="mfg-row mfg-total">المجموع الكلي للزيوت: <strong>${fmt(totalOilPct, 2)}%</strong> = <strong>${fmt(totalOilKg, 3)} كجم</strong></div>`;
    html += '</div>';
  }

  // 2) قاعدة الثلث (إذا فيه مكسرات)
  if (hasNuts(r) && totalOilKg > 0) {
    html += '<div class="mfg-box mfg-rule-nuts">';
    html += '<div class="mfg-title">🌰 قاعدة الثلث — تحمير المكسرات (تنطبق: التركيبة تحتوي على ' + esc(nutsList) + ')</div>';
    html += `<div class="mfg-row">يُخصم <strong>ثلث إجمالي الزيوت</strong> ويُستخدم لتحمير المكسرات</div>`;
    html += `<div class="mfg-row">• الثلث المخصوم للتحمير: <strong style="color:#9A3412;">${fmt(oneThirdKg, 3)} كجم</strong></div>`;
    html += `<div class="mfg-row">• المكسرات التي تُحمَّر: <strong>${esc(nutsList)}</strong></div>`;
    html += `<div class="mfg-row">• الزيوت المتبقية بعد التحمير: <strong>${fmt(afterThirdKg, 3)} كجم</strong></div>`;
    html += '</div>';
  }

  // 3) تذويب الهيمونة + الأويل بيندر في زبدة كاكاو بديلة (لكل التركيبات ما عدا المشروبات)
  if (ob.totalKg > 0) {
    html += '<div class="mfg-box mfg-rule-hymon">';
    html += '<div class="mfg-title">🧊 تذويب الهيمونة + الأويل بيندر في الشورتنج (للسبريد فقط — ممنوعة في الشوكولاتة وأي تركيبة فيها زبدة كاكاو أو كوكوماس)</div>';
    html += `<div class="mfg-row">• الهيمونة: <strong>${fmt(ob.hymonPct, 2)}%</strong> = <strong>${fmt(ob.hymonKg, 3)} كجم</strong></div>`;
    html += `<div class="mfg-row">• الأويل بيندر (رابط الزيت): <strong>${fmt(ob.obPct, 2)}%</strong> = <strong>${fmt(ob.obKg, 3)} كجم</strong></div>`;
    html += `<div class="mfg-row mfg-total">مجموع الاتنين: <strong>${fmt(ob.totalKg, 3)} كجم</strong></div>`;
    html += `<div class="mfg-row mfg-highlight">✅ خُذ <strong>شورتنج بنفس الوزن = ${fmt(ob.totalKg, 3)} كجم</strong> (من الشورتنج المقرر في التركيبة) وذوّب فيه الهيمونة والأويل بيندر معاً</div>`;
    html += `<div class="mfg-row" style="color:#1D4ED8;">⏰ يُضاف الخليط <strong>قبل غلق الكونش بساعة</strong> — يفضّل في الكونش ساعة كاملة</div>`;
    html += '</div>';
  }

  // 4) نموذج المحلي بالمصنع: حشو أساسي جوه الـ100% + معزز ملحق بره الـ100%
  {
    const boost = recipeSweetenerBoost(r);
    const hasBlend = recipeIngHas(r, ['بليند']);
    const hasEryB = recipeHasErythritol(r);
    if (hasBlend || hasEryB || boost !== 'none') {
      html += '<div class="mfg-box mfg-rule-sweetener">';
      html += '<div class="mfg-title">🍬 المحلي في التركيبة دي</div>';
      if (hasBlend) {
        const bi = getSteviaIngredient(r);
        const bp = bi ? (Number(bi.pct ?? bi.percentage) || 0) : 0;
        html += `<div class="mfg-row">• سكر ستيفيا بليند: <strong>${fmt(bp, 2)}%</strong> = <strong>${fmt(bp / 100 * qty, 3)} كجم</strong> — يتحط بنفس نسبة السكر المسجلة بالظبط (من غير تقسيم ولا استبدال).</div>`;
      }
      if (hasEryB) {
        html += `<div class="mfg-row">• إريثريتول (حشو التحلية الأساسي): يُطحن ويُضاف في آخر التركيبة على نِسَب تدريجيًا.</div>`;
      }
      if (boost === 'sucralose') html += `<div class="mfg-row">• سكرالوز ملحق (خارج الـ100%): <strong>0.1 جم/كجم</strong> = <strong>${fmt(qty * 0.1, 1)} جم</strong> لهذه الكمية.</div>`;
      else if (boost === 'stevia_pure') html += `<div class="mfg-row mfg-highlight">• ستيفيا بيور ملحق (خارج الـ100%، بدل السكرالوز): <strong>2.5 جم/كجم</strong> = <strong>${fmt(qty * 2.5, 1)} جم</strong> لهذه الكمية.</div>`;
      html += '</div>';
    }
  }

  // 5) المكونات التي تطحن قبل الإضافة
  const groundList = getGroundIngredients(r);
  if (groundList.length) {
    html += '<div class="mfg-box mfg-rule-grind">';
    html += '<div class="mfg-title">🌀 المكونات التي تُطحن قبل الإضافة</div>';
    groundList.forEach(g => {
      html += `<div class="mfg-row">• <strong>${esc(g)}</strong></div>`;
    });
    html += '</div>';
  }

  // 5.5) قاعدة النوع: السبريد (شورتنج + هيمونة + أويل بيندر) ↔ الشوكولاتة (PGPR)
  if (isSpreadKind(r)) {
    const _hasShort = recipeIngHas(r, ['شورتنج']);
    html += '<div class="mfg-box">';
    html += '<div class="mfg-title">🥄 السبريد: شورتنج 5% + هيمونة + أويل بيندر — ومن غير PGPR</div>';
    if (!_hasShort && r.shorteningExempt) html += '<div class="mfg-row">ℹ️ التركيبة دي مستثناة من الشورتنج (الدهون من زبدة المكسرات) — الهيمونة والأويل بيندر يدوبوا في جزء من الدهون الموجودة</div>';
    else if (!_hasShort) html += '<div class="mfg-row mfg-warn">⚠️ التركيبة دي مفيهاش شورتنج — لازم يتضاف 5%</div>';
    html += '</div>';
  } else if (isChocolateRecipe(r) && recipeHasBase(r)) {
    html += '<div class="mfg-box">';
    html += '<div class="mfg-title">🥣 شوكولاتة مشتقة: خُد شوكولاتة الأساس الجاهزة وضيف عليها الإضافات مباشرة في بولة وصُب علطول</div>';
    html += '<div class="mfg-row">من غير كونش ومن غير أي إضافات (PGPR / ليثيسين / ملح) — كلها موجودة في شوكولاتة الأساس</div>';
    html += '</div>';
  } else if (isChocolateRecipe(r)) {
    html += '<div class="mfg-box">';
    html += '<div class="mfg-title">🍫 الشوكولاتة: PGPR 0.3% طول السنة — ومن غير هيمونة ولا أويل بيندر ولا شورتنج</div>';
    if (recipeIngHas(r, ['شورتنج', 'هيمون', 'رابط الزيت'])) html += '<div class="mfg-row mfg-warn">⚠️ التركيبة فيها شورتنج/هيمونة/رابط زيت — دول للسبريد بس</div>';
    html += '</div>';
  }

  // 6) ترتيب الإضافة في الكونش — مشروح خطوة بخطوة (لأي قارئ مبتدئ)
  const emulName = getEmulsifierName(r);
  const isAllergy = (r.category || '').includes('حساسية');
  html += '<div class="mfg-box mfg-rule-order">';
  html += '<div class="mfg-title">📋 ترتيب الإضافة في الكونش — اقرأ بالترتيب من فوق لتحت</div>';
  html += `<div class="mfg-row"><strong>1️⃣ الدهون أولاً</strong> — والدهون هي <strong style="color:#D97706;">الزبدة أو السبريد (الزيوت)</strong>${hasNuts(r) ? ' (بعد خصم ثلث الزيوت لتحمير المكسرات)' : ''}${ob.totalKg > 0 ? ' وبعد فصل الشورتنج المخصّص لتذويب الهيمونة' : ''}</div>`;
  html += `<div class="mfg-row"><strong>2️⃣ المستحلب</strong> — والمستحلب هو <strong style="color:#7C3AED;">${emulName}</strong>: يا إما <strong>ليثيسين دوار الشمس</strong> (في تركيبات الحساسية) أو <strong>ليثيسين صويا</strong> (في التركيبات العادية)${isAllergy ? ' — وهنا تركيبة حساسية فالمستحلب دوار الشمس' : ' — وهنا تركيبة عادية فالمستحلب صويا'}</div>`;
  const otherEx = isAllergy ? 'الكاكاو أو الرز أو البولي ديكستروز' : 'اللبن أو الكاكاو أو الرز أو البولي ديكستروز';
  html += `<div class="mfg-row"><strong>3️⃣ باقي المكونات</strong> — زي <strong style="color:#374151;">${otherEx}</strong>: تُضاف <strong>تدريجياً بكميات قليلة</strong> عشان متتكتلش داخل الكونش</div>`;
  let __step = 4;
  html += `<div class="mfg-row"><strong>${__step}️⃣ السكر في الآخر</strong> — يُضاف <strong>بعد كل المكونات</strong> و<strong style="color:#BE185D;">على نسب (شوية شوية كل فترة)</strong> لحد ما يخلص، مش مرة واحدة${recipeHasErythritol(r) ? ' — وفي تركيبات الأريثيرتول: يُطحن أولاً ويُضاف آخر المكونات تدريجياً' + (recipeSweetenerBoost(r) === 'sucralose' ? ' + السكرالوز الملحق' : (recipeSweetenerBoost(r) === 'stevia_pure' ? ' + الستيفيا البيور الملحق' : '')) : ''}</div>`;
  __step++;
  if (ob.totalKg > 0) {
    html += `<div class="mfg-row mfg-highlight"><strong>${__step}️⃣ آخر خطوة قبل غلق الكونش بساعة</strong> — 🧊 <strong style="color:#1D4ED8;">الهيمونة + الأويل بيندر</strong> المُذوّبين في الشورتنج (بنفس وزنهما) يُضافوا <strong style="color:#1D4ED8;">قبل غلق الكونش بساعة</strong> ويفضلوا في الكونش ساعة كاملة</div>`;
  }
  html += '</div>';

  // 7) تحذير الحرارة للميلكات
  if (isMilkRecipe(r)) {
    html += '<div class="mfg-box mfg-rule-temp">';
    html += '<div class="mfg-title">🌡️ ⚠️ تحذير الحرارة (للميلكات والشوكولا البيضاء)</div>';
    html += `<div class="mfg-row mfg-warn"><strong>لا تتجاوز 40°م في الكونش</strong></div>`;
    html += `<div class="mfg-row">اللبن يتفاعل ويتحول تركيبه فوق درجة <strong>40 مئوية</strong> — راقب حرارة الكونش باستمرار</div>`;
    html += '</div>';
  }

  html += '</div>';
  return html;
}

// قواعد إضافية عامة (تظهر للتركيبات غير الاسبريد لأن قواعد التصنيع أعلاه خاصة بالاسبريدات)
function buildExtraAddingRules(r) {
  // كل التركيبات ما عدا المشروبات أصبحت مغطّاة بالكامل داخل buildManufacturingRules
  const _k = inferRecipeKind(r);
  const _drink = (_k === 'مشروب' || _k === 'بودر' || (r.category || '') === 'مشروبات');
  if (!_drink) return '';
  const hasEry = recipeHasErythritol(r);
  const hasOB = recipeHasOilBinder(r);
  if (!hasEry && !hasOB) return '';
  let html = '<div class="mfg-rules">';
  html += '<div class="section-h" style="background:#FFF3D6;border-right-color:#D97706;color:#7a4800;">⚙️ قواعد إضافة خاصة</div>';
  if (hasEry) {
    html += '<div class="mfg-box mfg-rule-erythritol">';
    html += '<div class="mfg-title">🍬 الأريثيرتول — طحن وإضافة أخيراً</div>';
    html += '<div class="mfg-row">📌 يجب <strong>طحن الأريثيرتول</strong> قبل الإضافة</div>';
    html += '<div class="mfg-row">📌 يُضاف <strong>آخر المكونات تدريجياً</strong> بعد جميع المكونات</div>';
    html += '</div>';
  }
  if (hasOB) {
    html += '<div class="mfg-box mfg-rule-hymon">';
    html += '<div class="mfg-title">🧊 رابط الزيت (Oil Binder / الهيمونة)</div>';
    html += '<div class="mfg-row">📌 يُذوّب في <strong>الزيت</strong> (مثل الهيمونة تماماً)</div>';
    html += '<div class="mfg-row">📌 يُضاف <strong style="color:#1D4ED8;">آخر حاجة في الكونش</strong></div>';
    html += '</div>';
  }
  html += '</div>';
  return html;
}

// تجميع كل المكونات (الزيوت من حقول منفصلة + ings + emuls)
function collectAllIngredients(r) {
  const list = [];
  // كوكوماس (يحل محل الزبدة + جوز الهند للشوكولاتة)
  if (r.usesCocoamas && r.cocoamasPct > 0) {
    list.push({ name: 'كوكوماس (بزبدته)', percentage: r.cocoamasPct, cat: 'كاكاو' });
  } else {
    // الزيوت من الحقول المنفصلة
    if (r.coconut > 0) list.push({ name: 'زيت جوز هند', percentage: r.coconut, cat: 'زيوت' });
    if (r.spreadOil > 0) list.push({ name: 'زيت سبريد', percentage: r.spreadOil, cat: 'زيوت' });
    if (r.olein > 0) list.push({ name: 'زيت أوليين', percentage: r.olein, cat: 'زيوت' });
    if (r.cbutter > 0) list.push({ name: r.cbutterType || 'بديل زبدة كاكاو', percentage: r.cbutter, cat: 'زيوت' });
    if (r.coconutChoc > 0) list.push({ name: 'زيت جوز هند', percentage: r.coconutChoc, cat: 'زيوت' });
  }
  // المحلي
  if (r.sweetPct > 0) {
    const sweetMap = {
      'stevia_blend': 'سكر ستيفيا بليند',
      'normal': 'سكر عادي مطحون',
      'date_sugar': 'سكر تمر',
      'erythritol': 'سكر اريثريتول',
      'erythritol_stevia': 'سكر اريثريتول',
      'erythritol_sucralose': 'سكر اريثريتول',
      'erythritol_stevia_pure': 'سكر اريثريتول',
    };
    list.push({ name: sweetMap[r.sweet] || 'محلي', percentage: r.sweetPct, cat: 'محليات' });
  }
  // المكونات الأساسية
  (r.ings || r.ingredients || []).forEach(ing => {
    list.push({ name: ing.n || ing.name, percentage: ing.pct ?? ing.percentage, cat: ing.cat || '' });
  });
  // الإضافات (Booster)
  if (r.boosterPct > 0) list.push({ name: 'سكرالوز / منشّط', percentage: r.boosterPct, cat: 'محليات' });
  // الإيمولسيفايرز (من بنية v4)
  (r.emuls || []).forEach(em => {
    list.push({ name: em.n || em.name, percentage: em.pct ?? em.percentage, cat: 'مستحلب' });
  });
  return list;
}

// ===== انتظر تحميل الخطوط قبل الطباعة (مهم للوجو) =====
async function waitForFonts() {
  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
      // لو في Great Vibes خصوصاً
      try { await document.fonts.load('100 36px "Great Vibes"'); } catch(e){}
      try { await document.fonts.load('800 36px "Cinzel"'); } catch(e){}
    }
  } catch(e){}
}

// ===== نسخة العامل الجديدة — كارت التشغيل بالمراحل (تصميم سبتمبر 2026) =====
// كل مرحلة في مربع لوحدها بالترتيب، والوزن بخط كبير، ومربعين (اتوزن/اتضاف) جنب كل خامة.
// الشورتنج بيتقسم: جزء مع الدهون + جزء بنفس وزن الهيمونة والأويل بيندر يتذوّبوا فيه في المرحلة الأخيرة.
function buildWorkerSheetHTML(o, r, qty, sortedIngs, logoSVG) {
  const unit = o.unit || 'كجم';
  const k3 = (n) => (Number(n) || 0).toFixed(3);
  const has = (nm, arr) => arr.some(k => nm.includes(k));
  const OB = ['رابط الزيت', 'Oil Binder', 'oil binder', 'أويل بندر', 'اويل بندر', 'أويل بيندر', 'اويل بيندر', 'هيمونة', 'هيمونه'];
  const ERY = ['اريثريتول', 'إريثريتول', 'ايرثريتول', 'أريثيرتول', 'ايرثيرتول', 'اريثيرتول', 'إريثيريتول'];
  const SUG = ['سكر', 'ستيفيا', 'محلي', 'سكرالوز'];
  const FAT = ['زيت', 'بديل زبدة', 'زبدة', 'كوكوماس', 'شورتنج'];
  const EMU = ['ليثيسين', 'PGPR', 'سيليكا'];
  const stageOf = (nm) => {
    if (has(nm, OB)) return 5;
    if (has(nm, ERY) || has(nm, SUG)) return 4;
    if (has(nm, FAT)) return 1;
    if (has(nm, EMU)) return 2;
    return 3;
  };

  const isAllergy = (r.category || '').includes('حساسية');
  const isChoc = isChocolateRecipe(r);
  const derived = isChoc && recipeHasBase(r);
  const _kind = inferRecipeKind(r);
  const isDrink = (_kind === 'مشروب' || _kind === 'بودر' || (r.category || '') === 'مشروبات');
  const ob = isDrink ? { totalKg: 0 } : getHymonOilBinder(r, qty);
  const boostKind = recipeSweetenerBoost(r);

  // توزيع الخامات على المراحل
  const stages = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [] };
  let shortReserve = 0;
  // قاعدة التلت: لو فيه مكسرات، تلت كل زيت أساسي (جوز هند + سبريد) بيتخصم تلقائي ويروح للتحمير
  const roastOn = !isDrink && hasNuts(r);
  const nutNames = roastOn ? getNutsInRecipe(r).map(i => String(i.n || i.name || '')) : [];
  const isMainOil = (nm) => /زيت جوز هند|زيت سبريد/.test(nm);
  let roastOilKg = 0, roastNutKg = 0;
  sortedIngs.forEach(ing => {
    const nm = String(ing.name || '');
    let kg = ((Number(ing.percentage) || 0) / 100) * qty;
    let note = '';
    let name = nm;
    if (ing._add && !/%/.test(ing._addRef || '')) note = ing._addRef.replace('جرام/كجم', 'جم لكل كجم');
    const st = stageOf(nm);
    if (roastOn && st === 1 && isMainOil(nm)) {
      const third = kg / 3;
      stages[0].push({ name: nm + ' — التلت', kg: third, note: '', add: false, big: true });
      roastOilKg += third;
      note = `${k3(kg)} − ${k3(third)} راحوا للتحمير`;
      stages[1].push({ name, kg: kg - third, note, add: !!ing._add, cut: true });
      return;
    }
    if (roastOn && nutNames.includes(nm)) {
      stages[0].push({ name: nm, kg, note: '', add: false, big: true });
      roastNutKg += kg;
      return;
    }
    if (st === 1 && /شورتنج/.test(nm) && ob.totalKg > 0 && !shortReserve) {
      shortReserve = Math.min(kg, ob.totalKg);
      note = `${k3(kg)} − ${k3(shortReserve)} للتذويب في المرحلة الأخيرة`;
      kg = kg - shortReserve;
    }
    stages[st].push({ name, kg, note, add: !!ing._add });
  });
  if (roastOn && stages[0].length) stages[3].unshift({ name: 'المكسرات المحمّرة بزيتها', kg: roastOilKg + roastNutKg, note: 'من مرحلة التحمير — متتوزنش تاني', add: false, roasted: true });
  if (shortReserve > 0) stages[5].unshift({ name: 'شورتنج (للتذويب)', kg: shortReserve, note: 'اتفصل من شورتنج المرحلة الأولى', add: false });

  const totalKg = [1, 2, 3, 4, 5].reduce((s, st) => s + stages[st].reduce((a, x) => a + x.kg, 0), 0);
  const sugarKg = stages[4].reduce((s, i) => s + i.kg, 0);
  const hasEryNow = recipeHasErythritol(r);

  const _isHJ = (r.category === 'حلاوة' || r.category === 'مربى' || /حلاو|مرب[ىي]/.test(r.name || ''));
  const stageMeta = {
    0: { t: 'تحمير المكسرات في تلت الزيوت', h: 'التلت اتخصم تلقائي من الزيوت — متضيفوش تاني' },
    1: { t: 'الدهون الأول', h: roastOn ? 'الزيوت هنا بعد خصم التلت — دي الكمية الصح' : 'تتحط في الكونش أول حاجة' },
    2: { t: isDrink ? 'مانع التكتل' : 'المستحلب', h: _isHJ ? 'الحلاوة والمربى: من غير ليثيسين نهائياً' : (isDrink ? 'سيليكا — الإضافة الوحيدة للمشروبات' : (isChoc && !derived ? 'PGPR + ' : '') + (isAllergy ? 'ليثيسين دوار الشمس (حساسية — مش صويا)' : 'ليثيسين صويا')) },
    3: { t: 'باقي المكونات', h: 'تدريجيًا بكميات صغيرة عشان متتكتلش' },
    4: { t: 'السكر في الآخر', h: hasEryNow ? 'مطحون — على دفعات، شوية شوية' : 'على دفعات — شوية شوية، مش مرة واحدة' },
    5: { t: 'قبل غلق الكونش بساعة', h: 'ويفضلوا في الكونش ساعة كاملة' },
  };

  // قبل ما تبدأ
  const before = [];
  if (isAllergy) before.push('تنظيف عميق للمعدات (أو 3 دورات تنظيف) قبل البدء — عشان متحصلش عدوى من تركيبة تانية');
  if (derived) before.push('شوكولاتة مشتقة: خد شوكولاتة الأساس الجاهزة وضيف عليها الإضافات في بولة وصُب علطول — من غير كونش ومن غير PGPR أو إضافات تانية');
  if (ob.totalKg > 0) {
    before.push(shortReserve > 0
      ? `افصل <b>${k3(shortReserve)}</b> ${esc(unit)} شورتنج على جنب، وذوّب فيه الهيمونة والأويل بيندر — ده هيتضاف في المرحلة الأخيرة`
      : `ذوّب الهيمونة والأويل بيندر في <b>${k3(ob.totalKg)}</b> ${esc(unit)} من الدهون الموجودة — ده هيتضاف في المرحلة الأخيرة`);
  }
  const ground = isDrink ? [] : getGroundIngredients(r);
  if (ground.length) before.push('اطحن قبل الإضافة: ' + ground.map(esc).join(' · '));

  // التحذيرات
  let warn = '';
  if (isAllergy) {
    const noNuts = !hasNuts(r);
    warn += `<div class="wk-allergy"><div class="tag">تركيبة<br>حساسية</div>
      <div class="row"><span class="sw red">✕</span><span>الأدوات <b>الحمراء</b> ممنوعة — مخصّصة للّبن، والتركيبة دي خالية من اللبن</span></div>
      ${noNuts
        ? '<div class="row"><span class="sw blue">✕</span><span>الأدوات <b>الزرقاء</b> ممنوعة — مخصّصة للمكسرات، ودي ساده من غير مكسرات</span></div>'
        : '<div class="row"><span class="sw blue">✓</span><span>الأدوات <b>الزرقاء</b> (المكسرات) مسموحة هنا — التركيبة فيها مكسرات</span></div>'}
    </div>`;
  }
  if (!isDrink && isMilkRecipe(r)) {
    warn += '<div class="wk-allergy"><div class="tag">تحذير<br>حرارة</div><div class="row" style="grid-row:span 2"><span>ممنوع حرارة الكونش تعدّي <b>40°م</b> — اللبن بيتغيّر فوقها، راقب الحرارة باستمرار</span></div></div>';
  }

  const itemRow = (it, withAdd) => `<tr${it.cut ? ' class="cut"' : ''}${it.roasted ? ' class="roasted"' : ''}>
      <td class="nm">${esc(it.name)}${it.add ? ' <i>ملحق</i>' : ''}${it.note ? ` <em>(${esc(it.note)})</em>` : ''}</td>
      <td class="kg"><span class="n">${k3(it.kg)}</span> <small>${esc(unit)}</small></td>
      <td class="ck">${it.roasted ? 'اتضاف <span class="box"></span>' : `اتوزن <span class="box"></span>${withAdd ? ' اتضاف <span class="box"></span>' : ''}`}</td>
    </tr>`;

  let no = 0;
  const stepsHTML = [0, 1, 2, 3, 4, 5].filter(s => stages[s].length).map(s => {
    no++;
    const m = stageMeta[s];
    let extra = '';
    if (s === 4 && sugarKg > 0) {
      const doses = 5;
      extra = `<div class="doses">علّم كل دفعة: ${'<span class="box"></span>'.repeat(doses)} <span>(حوالي ${fmt(sugarKg / doses, 1)} ${esc(unit)} للدفعة)</span></div>`;
    }
    if (s === 0) {
      extra = `<div class="roast-sum">إجمالي زيت التحمير: <b>${k3(roastOilKg)}</b> ${esc(unit)} · المكسرات: <b>${k3(roastNutKg)}</b> ${esc(unit)} ← بعد التحمير تتحط بزيتها في مرحلة «باقي المكونات»</div>`;
    }
    if (s === 5) {
      extra = `<div class="melt">${shortReserve > 0 ? 'كلهم متذوّبين مع بعض' : 'متذوّبين في جزء من الدهون'} ← الخليط كله <b>${k3(stages[5].reduce((a, x) => a + x.kg, 0) + (shortReserve > 0 ? 0 : ob.totalKg))}</b> ${esc(unit)} · وقت الإضافة: <span class="blank"></span> &nbsp;اتضاف <span class="box"></span></div>`;
    }
    return `<div class="step${s === 5 ? ' last' : ''}${s === 0 ? ' roast' : ''}">
      <div class="no">${no}</div>
      <div class="body">
        <div class="h"><b>${m.t}</b><span>${m.h}</span></div>
        <table class="items">${stages[s].map(it => itemRow(it, s !== 0 && s !== 4 && s !== 5)).join('')}</table>
        ${extra}
      </div>
    </div>`;
  }).join('');

  return `
  <style>
    #printOverlay .wk { font-family:'Cairo','Segoe UI',Tahoma,sans-serif; color:#17110D; line-height:1.45; }
    #printOverlay .wk * { box-sizing:border-box; }
    #printOverlay .wk .wk-head { display:grid; grid-template-columns:84px 1fr auto; gap:18px; align-items:center; border-bottom:2.5px solid #17110D; padding-bottom:9px; margin-bottom:11px; }
    #printOverlay .wk .wk-logo { width:84px; height:84px; }
    #printOverlay .wk .wk-head h1 { font-size:28px; font-weight:900; margin:0; line-height:1.15; }
    #printOverlay .wk .wk-head .t2 { font-size:13px; color:#4B413A; }
    #printOverlay .wk .copy { display:inline-block; margin-top:5px; font-size:12px; font-weight:800; padding:2px 12px; border-radius:40px; background:#17110D; color:#fff !important; }
    #printOverlay .wk .ordno { border:2.5px solid #17110D; border-radius:12px; padding:7px 16px; text-align:center; min-width:115px; }
    #printOverlay .wk .ordno .l { font-size:11px; font-weight:600; color:#4B413A; }
    #printOverlay .wk .ordno .v { font-size:30px; font-weight:900; line-height:1.1; }
    #printOverlay .wk .product { display:grid; grid-template-columns:1fr auto; gap:14px; margin-bottom:9px; }
    #printOverlay .wk .product .name { background:#EFEAE4; border-radius:8px; padding:7px 15px; }
    #printOverlay .wk .l { font-size:11px; color:#4B413A; font-weight:600; }
    #printOverlay .wk .product .v { font-size:20px; font-weight:800; line-height:1.3; }
    #printOverlay .wk .qty { border:2.5px solid #17110D; border-radius:8px; padding:6px 18px; text-align:center; display:flex; flex-direction:column; justify-content:center; }
    #printOverlay .wk .qty .v { font-size:27px; font-weight:900; line-height:1.1; }
    #printOverlay .wk .facts { display:grid; grid-template-columns:repeat(5,1fr); border:1.2px solid #17110D; border-radius:8px; overflow:hidden; margin-bottom:9px; }
    #printOverlay .wk .facts > div { padding:4px 9px; border-left:1px solid #B9AFA6; }
    #printOverlay .wk .facts > div:last-child { border-left:0; }
    #printOverlay .wk .facts .v { font-weight:700; font-size:14px; direction:ltr; text-align:right; }
    #printOverlay .wk .wk-allergy { border:2.5px solid #17110D; border-radius:8px; padding:6px 13px; margin-bottom:9px; display:grid; grid-template-columns:auto 1fr; gap:4px 13px; align-items:center; }
    #printOverlay .wk .wk-allergy .tag { grid-row:span 2; font-weight:900; font-size:14px; background:#17110D; color:#fff !important; padding:5px 11px; border-radius:6px; text-align:center; line-height:1.25; }
    #printOverlay .wk .wk-allergy .row { display:flex; align-items:center; gap:9px; font-size:14px; font-weight:600; }
    #printOverlay .wk .sw { width:19px; height:19px; border-radius:4px; border:1.2px solid #17110D; flex:0 0 auto; display:inline-grid; place-items:center; color:#fff !important; font-size:11px; font-weight:900; }
    #printOverlay .wk .sw.red { background:#C81E1E; } #printOverlay .wk .sw.blue { background:#1D4ED8; }
    #printOverlay .wk .before { border:1.2px dashed #17110D; border-radius:8px; padding:6px 13px; margin-bottom:9px; display:grid; gap:3px; }
    #printOverlay .wk .before .t { font-weight:800; font-size:14px; }
    #printOverlay .wk .before .it { display:flex; gap:9px; align-items:flex-start; font-size:13.5px; line-height:1.4; }
    #printOverlay .wk .box { display:inline-block; width:16px; height:16px; border:1.4px solid #17110D; border-radius:3px; vertical-align:middle; flex:0 0 auto; margin-top:2px; }
    #printOverlay .wk .blank { display:inline-block; min-width:80px; border-bottom:1px solid #17110D; height:16px; vertical-align:bottom; }
    #printOverlay .wk .steps { display:grid; gap:7px; }
    #printOverlay .wk .step { display:grid; grid-template-columns:42px 1fr; border:1.4px solid #17110D; border-radius:8px; overflow:hidden; break-inside:avoid; page-break-inside:avoid; }
    #printOverlay .wk .step .no { background:#17110D; color:#fff !important; font-weight:900; font-size:24px; display:grid; place-items:center; }
    #printOverlay .wk .step.last .no { background:#fff; color:#17110D !important; border-left:1.4px solid #17110D; }
    #printOverlay .wk .step .body { padding:4px 11px 5px; }
    #printOverlay .wk .step .h { display:flex; justify-content:space-between; align-items:baseline; gap:11px; flex-wrap:wrap; }
    #printOverlay .wk .step .h b { font-weight:800; font-size:16px; }
    #printOverlay .wk .step .h span { font-size:12.5px; color:#4B413A; }
    #printOverlay .wk table.items { width:100%; border-collapse:collapse; margin-top:2px; }
    #printOverlay .wk table.items td { padding:2px 0; border:0; border-top:1px solid #B9AFA6; font-size:14.5px; vertical-align:middle; background:none; }
    #printOverlay .wk table.items tr:first-child td { border-top:0; }
    #printOverlay .wk table.items .nm { font-weight:700; text-align:right; }
    #printOverlay .wk table.items .nm em { font-style:normal; font-size:11.5px; color:#4B413A; font-weight:500; }
    #printOverlay .wk table.items .nm i { font-style:normal; font-size:10px; font-weight:700; border:1px solid #17110D; border-radius:4px; padding:0 4px; }
    #printOverlay .wk table.items .kg { text-align:left; font-weight:900; font-size:18px; width:120px; white-space:nowrap; line-height:1.25; }
    #printOverlay .wk table.items .kg .n { direction:ltr; unicode-bidi:isolate; display:inline-block; }
    #printOverlay .wk table.items .kg small { font-size:11px; font-weight:700; }
    #printOverlay .wk table.items .ck { width:125px; text-align:center; font-size:11.5px; color:#4B413A; white-space:nowrap; }
    #printOverlay .wk .doses { display:flex; gap:7px; align-items:center; font-size:12px; color:#4B413A; margin-top:2px; }
    #printOverlay .wk .step.roast { border:3.5px solid #17110D; }
    #printOverlay .wk .step.roast .no { background:repeating-linear-gradient(135deg,#17110D 0 7px,#4B413A 7px 14px); }
    #printOverlay .wk .step.roast .h b { font-size:19px; }
    #printOverlay .wk .step.roast .h span { font-size:14px; font-weight:800; color:#17110D; background:#EFEAE4; border:1.5px solid #17110D; border-radius:5px; padding:0 8px; }
    #printOverlay .wk .step.roast table.items .kg { font-size:22px; }
    #printOverlay .wk .step.roast table.items .nm { font-size:16px; }
    #printOverlay .wk .roast-sum { margin-top:3px; border:1.5px dashed #17110D; border-radius:6px; padding:4px 10px; font-size:13.5px; font-weight:700; }
    #printOverlay .wk tr.cut .nm em { color:#17110D; font-weight:800; font-size:12px; }
    #printOverlay .wk tr.roasted td { background:#EFEAE4; }
    #printOverlay .wk .melt { margin-top:3px; background:#EFEAE4; border-radius:6px; padding:5px 10px; font-size:13px; font-weight:600; }
    #printOverlay .wk .total1 { display:flex; justify-content:space-between; align-items:center; border:2.5px solid #17110D; border-radius:8px; padding:5px 15px; margin-top:8px; }
    #printOverlay .wk .total1 b { font-weight:800; font-size:15px; }
    #printOverlay .wk .total1 .v { font-weight:900; font-size:20px; }
    #printOverlay .wk .wk-notes { border:1.2px solid #17110D; border-radius:8px; padding:5px 13px; margin-top:8px; font-size:13px; }
    #printOverlay .wk .wk-sigs { display:grid; grid-template-columns:1fr 1fr 1fr; gap:22px; margin-top:22px; }
    #printOverlay .wk .wk-sigs > div { border-top:1.4px solid #17110D; padding-top:4px; font-size:13px; font-weight:700; text-align:center; }
    #printOverlay .wk .wk-sigs .who { display:block; font-size:11px; color:#4B413A; font-weight:500; }
    #printOverlay .wk .wk-foot { display:flex; justify-content:space-between; font-size:10px; color:#4B413A; border-top:1px solid #B9AFA6; padding-top:4px; margin-top:12px; }
  </style>
  <div class="sheet worker-sheet wk">
    <div class="wk-head">
      <div class="wk-logo">${logoSVG}</div>
      <div>
        <h1>أمر إنتاج #${o.number} — ${esc(r.name)}</h1>
        <div class="t2">جاناشتي بلس لتصنيع الشوكولاتة والسبريد · كود ${esc(r.code)}</div>
        <span class="copy">نسخة العامل — اشتغل بالترتيب من 1 لـ ${no}</span>
      </div>
      <div class="ordno"><div class="l">رقم الأمر</div><div class="v">#${o.number}</div></div>
    </div>
    <div class="product">
      <div class="name"><div class="l">المنتج · الكود ${esc(r.code)}</div><div class="v">${esc(r.name)}</div></div>
      <div class="qty"><div class="l">كمية الباتش</div><div class="v">${fmt(qty, 2)} <small style="font-size:14px">${esc(unit)}</small></div></div>
    </div>
    <div class="facts">
      <div><div class="l">التاريخ</div><div class="v">${esc(o.date || '—')}</div></div>
      <div><div class="l">LOT</div><div class="v">${esc(o.lot || '—')}</div></div>
      <div><div class="l">BATCH</div><div class="v">${esc(o.batch || '—')}</div></div>
      <div><div class="l">EXP</div><div class="v">${esc(o.exp || '—')}</div></div>
      <div><div class="l">النوع</div><div class="v" style="direction:rtl">${esc([_kind, r.category].filter(Boolean).join(' · ') || '—')}</div></div>
    </div>
    ${warn}
    ${before.length ? `<div class="before"><div class="t">قبل ما تبدأ</div>${before.map(b => `<div class="it"><span class="box"></span><span>${b}</span></div>`).join('')}</div>` : ''}
    <div class="steps">${stepsHTML}</div>
    <div class="total1"><b>إجمالي الباتش (شامل الملحقات)</b><span class="v">${k3(totalKg)} ${esc(unit)}</span></div>
    ${printBreakdownHTML(r, qty, o.unit)}
    ${o.konshActual ? `<div class="wk-notes" style="background:#FFF8EB;border:2px solid #D97706;"><b>⚗️ تعديل فعلي في الكونش:</b> ${esc(o.konshActual)}</div>` : ''}
    ${o.notes ? `<div class="wk-notes"><b>ملاحظات الأمر:</b> ${esc(o.notes)}</div>` : ''}
    <div class="wk-sigs">
      <div>صنع الباتش<span class="who">${esc(o.prod_maker || 'الاسم والتوقيع')}</span></div>
      <div>وقت البدء / الانتهاء<span class="who">${esc(o.start_time || '____ : ____')} / ${esc(o.end_time || '____ : ____')}</span></div>
      <div>المراجعة النهائية<span class="who">${esc(o.prod_reviewer || 'الاسم والتوقيع')}</span></div>
    </div>
    <div class="wk-foot"><span>نسخة العامل · أمر #${o.number} · ${esc(r.code)} · ${fmt(qty, 2)} ${esc(unit)}</span><span>Ganachti Plus</span></div>
  </div>`;
}

window.printOrder = (id) => {
  try { const _ov = document.getElementById('printOverlay'); const _d = localStorage.getItem('cfp-print-design') || 'b'; if (_ov) { _ov.classList.remove('po-a', 'po-b', 'po-c', 'po-d', 'po-e'); _ov.classList.add('po-' + _d); } } catch (e) {}
  const o = STATE.orders.orders.find(x => x.id === id);
  if (!o) return;
  const _baseR = STATE.recipes.recipes.find(x => x.id === o.recipe_id);
  if (!_baseR) return;
  _baseR.qualityChecks = _baseR.qualityChecks || [];
  _baseR.productionSteps = _baseR.productionSteps || [];
  _baseR.packagingSteps = _baseR.packagingSteps || [];
  const r = orderRecipe(o);
  if (!r) return;
  const qty = Number(o.quantity) || 0;
  // الملحقات (الإضافات الإجبارية حسب الفئة) — بتتحط جوه جدول المكونات في مكانها من ترتيب الإضافة
  const adds = (STATE.recipes.additives || []).filter(a => additiveApplies(a, r));
  const ings = [...collectAllIngredients(r), ...additivesAsIngredients(adds)];
  const sortedIngs = sortIngredientsForProduction(ings, o.unit);
  const totalPct = sortedIngs.reduce((s, i) => s + (Number(i.percentage) || 0), 0);
  const totalQty = sortedIngs.reduce((s, i) => s + ((Number(i.percentage) || 0) / 100) * qty, 0);

  // قواعد التصنيع حسب نوع التركيبة
  const rulesByType = {
    'سبريد': '🔸 السبريد: زيت جوز هند + زيت سبريد + شورتنج 5% + هيمونة وأويل بيندر (من غير PGPR) + ليثيسين',
    'شوكولاتة': '🔸 الشوكولاتة: بديل زبدة كاكاو + زيت جوز هند + كاكاو هولندي/اسباني/كوكوماس + PGPR 0.3% + ليثيسين (من غير هيمونة ولا شورتنج)',
    'زبدة': '🔸 الزبدة: جوز هند + مكسرات + ملح (بدون كاكاو عادةً)',
    'مشروب': '🔸 المشروب/البودر: سيليكا بدلاً من PGPR أو الليثيسين',
    'بودر': '🔸 البودر: سيليكا فقط — لا PGPR ولا ليثيسين',
  };
  const typeRule = rulesByType[r.type] || rulesByType[isSpreadKind(r) ? 'سبريد' : isChocolateRecipe(r) ? 'شوكولاتة' : inferRecipeKind(r)] || '';

  // التحضير: تخزين quality checks و production notes و packaging على التركيبة
  r.qualityChecks = r.qualityChecks || [];
  r.productionSteps = r.productionSteps || [];
  r.packagingSteps = r.packagingSteps || [];

  // تعليمات قياسية حسب الفئة (لو الريسيبي مفيش تعليمات خاصة)
  const defaultQualityByCat = {
    'حساسية': [
      '⚠ تنظيف عميق للمعدات قبل البدء (تفادي تلوث بالألرجين)',
      'تأكد من خط إنتاج منفصل أو 3 دورات تنظيف',
      'حرارة التيمبر: 28-32°م (دارك) / 27-29°م (ميلك)',
      'اختبار snap بعد التبريد للتأكد من القوام',
    ],
    'عادي': [
      'حرارة التيمبر: 28-32°م (دارك) / 27-29°م (ميلك)',
      'اختبار snap بعد التبريد',
      'فحص اللون والطعم على عينة',
      'وزن عشوائي للتحقق من المطابقة',
    ],
  };
  const defaultPackagingByCat = {
    'حساسية': [
      '⚠ تغليف منفصل مع ملصق "خالي من اللاكتوز/الجلوتين"',
      'استخدم ورق مغلف بالألومنيوم',
      'حرارة التغليف: 18-22°م، رطوبة < 60%',
      'اطبع المكونات بوضوح + رقم الباتش + EXP',
      'افصل خط الإنتاج تماماً عن المنتجات العادية',
    ],
    'عادي': [
      'حرارة التغليف: 18-22°م (المثالي 18-20°م)',
      'الرطوبة < 60% (مثالي 40-50%)',
      'تجنب التعرض المباشر للضوء',
      'أحكم إغلاق العبوة فوراً بعد التعبئة',
      'اطبع التاريخ + LOT + BATCH + EXP بوضوح',
    ],
    'مشروب': [
      'استخدم أكياس مانعة للرطوبة (Aluminum foil)',
      'كيس داخلي + علبة خارجية + سيليكا',
      'اطبع تعليمات التحضير على العبوة',
    ],
  };
  // دمج الافتراضي مع المخصص (المخصص أولاً)
  const effectiveQuality = r.qualityChecks.length ? r.qualityChecks : (defaultQualityByCat[r.category] || defaultQualityByCat['عادي']);
  const effectivePackaging = r.packagingSteps.length ? r.packagingSteps : (defaultPackagingByCat[r.type] || defaultPackagingByCat[r.category] || defaultPackagingByCat['عادي']);

  // فتح overlay الطباعة
  let overlay = document.getElementById('printOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'printOverlay';
    overlay.style.cssText = `
      position: fixed; inset: 0; background: white; z-index: 9999; overflow-y: auto;
      padding: 20px;
    `;
    document.body.appendChild(overlay);
  }

  // ===== LOGO الأصلي - استخدم ملف logo.svg المرفق في الفولدر =====
  // ده بيضمن إن اللوجو يكون نفسه بالظبط اللي في الملف ومش يعتمد على فونتات
  const logoSVG = `<img src="logo.svg" alt="Ganachti Plus" style="width:100%;height:100%;object-fit:contain;display:block;">`;

  function rowHTML(ing, idx) {
    const pct = Number(ing.percentage) || 0;
    const amt = (pct / 100) * qty;
    const nm = ing.name || '';
    const isOilBinder = ['رابط الزيت', 'Oil Binder', 'oil binder', 'أويل بندر', 'اويل بندر', 'هيمونة', 'هيمونه'].some(k => nm.includes(k));
    const isEry = ['اريثريتول', 'إريثريتول', 'ايرثريتول', 'أريثيرتول', 'ايرثيرتول', 'اريثيرتول', 'إريثيريتول'].some(k => nm.includes(k));
    const isSugar = !isEry && ['سكر', 'ستيفيا', 'محلي', 'سكرالوز'].some(k => nm.includes(k));
    const isFat = !isOilBinder && !isSugar && ['زيت', 'بديل زبدة', 'زبدة', 'كوكوماس'].some(k => nm.includes(k));
    const isEmul = ['ليثيسين', 'PGPR', 'سيليكا'].some(k => nm.includes(k));
    let stage, stageColor;
    if (isOilBinder) { stage = '⑤ هيمونة/أويل بيندر — مذوّبة في الشورتنج، قبل غلق الكونش بساعة'; stageColor = '#1D4ED8'; }
    else if (isEry) { stage = '④ محلي مطحون — على نسب أخيراً'; stageColor = '#BE185D'; }
    else if (isSugar) { stage = '④ سكر/محلي — على نسب (شوية شوية)'; stageColor = '#BE185D'; }
    else if (isFat) { stage = '① دهون (زبدة/سبريد)'; stageColor = '#D97706'; }
    else if (isEmul) { stage = /PGPR/i.test(nm) ? '② مستحلب (PGPR)' : '② مستحلب (ليثيسين)'; stageColor = '#7C3AED'; }
    else if (/ملح/.test(nm)) { stage = '③ ملح'; stageColor = '#374151'; }
    else { stage = '③ ' + classifyIngName(nm); stageColor = '#374151'; }
    const pctTxt = ing._add && !/%/.test(ing._addRef) ? esc(ing._addRef) : fmt(pct, pct > 0 && pct < 0.01 ? 6 : 3) + '%';
    const amtTxt = (amt > 0 && amt < 0.01) ? (fmt(amt * 1000, 3) + ' جم') : (fmt(amt, 3) + ' ' + esc(o.unit || 'كجم'));
    return `
      <tr>
        <td class="ps-idx">${idx + 1}</td>
        <td><span class="ps-stage" style="color:${stageColor};font-weight:700;font-size:10px;">${stage}</span></td>
        <td class="ps-nm">${esc(ing.name)}${ing._add ? ' <span style="font-size:9px;font-weight:700;background:#FFF3D6;color:#7a4800;border:1px solid #F59E0B;border-radius:5px;padding:0 5px;">ملحق</span>' : ''}${ing._overrideActualKg !== undefined ? ` <span style="font-size:9px;font-weight:800;background:#FEF3C7;color:#92400E;border:1px solid #D97706;border-radius:5px;padding:0 5px;">فعلي بدل ${fmt(ing._overrideStdKg, 2)} كجم</span>` : ''}</td>
        <td class="ps-pct">${pctTxt}</td>
        <td class="ps-amt"><strong>${amtTxt}</strong></td>
        <td class="ps-chk">⬜</td>
      </tr>
    `;
  }

  try { const _pd = localStorage.getItem('cfp-print-design') || 'b'; overlay.classList.remove('po-a', 'po-b', 'po-c', 'po-d', 'po-e'); overlay.classList.add('po-' + _pd); } catch (e) {}
  overlay.innerHTML = `
    <style>
      #printOverlay { font-family: 'Cairo', 'Segoe UI', sans-serif; color: #000000; direction: rtl; }
      /* === تحسينات للطابعات ضعيفة الحبر === */
      #printOverlay * { color: #000000; }
      #printOverlay .num, #printOverlay .ps-amt, #printOverlay .ps-pct, #printOverlay .ps-nm,
      #printOverlay .val, #printOverlay h1, #printOverlay .section-h,
      #printOverlay table.ps-tbl td, #printOverlay table.ps-tbl th { color: #000000 !important; }
      #printOverlay .ps-tbl .ps-amt { font-weight: 900 !important; }
      #printOverlay .ps-toolbar {
        position: sticky; top: 0; background: #000000; color: white;
        padding: 12px 20px; display: flex; gap: 10px; align-items: center;
        margin: -20px -20px 20px; z-index: 10; box-shadow: 0 2px 10px rgba(0,0,0,0.3);
      }
      #printOverlay .ps-toolbar h3 { color: #FBF7F0; font-weight: 700; flex: 1; }
      #printOverlay .ps-toolbar button {
        padding: 8px 16px; border: 0; border-radius: 8px;
        background: #C2410C; color: white; font-family: inherit; font-weight: 700;
        cursor: pointer;
      }
      #printOverlay .ps-toolbar button.close { background: #6B7280; }
      #printOverlay .ps-toolbar button.save { background: #047857; }
      #printOverlay .ps-toolbar button:hover { opacity: 0.9; }
      #printOverlay .sheet {
        max-width: 800px; margin: 0 auto; background: white; padding: 30px;
        border: 1px solid #e8d8c8; box-shadow: 0 10px 40px rgba(0,0,0,0.08);
      }
      #printOverlay .ps-head {
        display: grid; grid-template-columns: auto 1fr auto;
        align-items: center; gap: 16px; padding-bottom: 16px;
        border-bottom: 3px solid #C2410C; margin-bottom: 20px;
      }
      #printOverlay .ps-head .logo-box {
        width: 110px; height: 110px;
        background: #FBF7F0;
        border-radius: 12px; display: grid; place-items: center; overflow: hidden;
        padding: 6px;
        border: 1px solid #E8DFCE;
      }
      #printOverlay .ps-head .logo-box svg { display:block; width:100%; height:100%; }
      #printOverlay .ps-head .title-box { text-align: center; }
      #printOverlay .ps-head h1 {
        font-size: 24px; font-weight: 900; color: #000000; margin-bottom: 2px;
        letter-spacing: 0;
        text-transform: none;
      }
      #printOverlay .ps-head .title-box .sub:first-of-type {
        font-size: 11px; color: #6B4423; font-weight: 600; letter-spacing: 0;
      }
      #printOverlay .ps-head .sub { font-size: 13px; color: #000; }
      #printOverlay .ps-head .title-box .sub:last-child {
        margin-top: 6px !important; font-size: 15px !important;
        font-weight: 800 !important; color: #2c1200 !important;
        background: #FBF7F0; padding: 4px 12px; border-radius: 6px;
        display: inline-block; border: 1px solid #E8DFCE;
      }
      #printOverlay .ps-num {
        background: linear-gradient(135deg, #C2410C, #9A3412); color: white;
        padding: 12px 18px; border-radius: 12px; text-align: center;
      }
      #printOverlay .ps-num .lbl { font-size: 11px; opacity: 0.9; }
      #printOverlay .ps-num .num { font-size: 26px; font-weight: 900; font-family: 'JetBrains Mono', monospace; }
      #printOverlay .ps-meta {
        display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-bottom: 18px;
      }
      #printOverlay .ps-meta .cell {
        padding: 10px; background: #FBF7F0; border: 1px solid #E8DFCE;
        border-radius: 10px;
      }
      #printOverlay .ps-meta .cell.hot { background: #FFF3D6; border-color: #FBB604; }
      #printOverlay .ps-meta .lbl { font-size: 10px; color: #333333; font-weight: 700; }
      #printOverlay .ps-meta .val {
        font-size: 14px; font-weight: 800; color: #000000;
        font-family: 'JetBrains Mono', monospace; margin-top: 2px;
      }
      #printOverlay .section-h {
        font-size: 14px; font-weight: 800; color: #000000;
        background: #F5E8D0; padding: 8px 12px; border-right: 4px solid #C2410C;
        margin: 18px 0 10px; border-radius: 6px;
      }
      #printOverlay .rule-box {
        padding: 10px 14px; background: #FFF3D6; border: 1px dashed #FBB604;
        border-radius: 8px; margin-bottom: 14px; font-size: 12px; color: #7a4800;
      }
      /* ==== Dynamic Manufacturing Rules ==== */
      #printOverlay .mfg-rules { margin: 14px 0; }
      #printOverlay .mfg-box {
        padding: 10px 14px; background: #FBF7F0; border: 1px solid #E8DFCE;
        border-radius: 8px; margin-bottom: 10px; font-size: 12.5px; line-height: 1.7;
      }
      #printOverlay .mfg-rule-nuts { background: #FFF3D6; border-color: #D97706; border-width: 2px; }
      #printOverlay .mfg-rule-hymon { background: #DBEAFE; border-color: #1D4ED8; border-width: 2px; }
      #printOverlay .mfg-rule-erythritol { background: #FCE7F3; border-color: #BE185D; border-width: 2px; }
      #printOverlay .mfg-rule-stevia-half { background: #DCFCE7; border-color: #047857; border-width: 2px; }
      #printOverlay .mfg-rule-grind { background: #F3E8FF; border-color: #7C3AED; }
      #printOverlay .mfg-rule-order { background: #FEF3C7; border-color: #B45309; }
      #printOverlay .mfg-rule-temp { background: #FEE2E2; border-color: #B91C1C; border-width: 2px; }
      #printOverlay .mfg-title {
        font-weight: 800; font-size: 13px; margin-bottom: 6px; color: #000000;
        padding-bottom: 4px; border-bottom: 1px dashed rgba(0,0,0,0.15);
      }
      #printOverlay .mfg-row { padding: 3px 0; }
      #printOverlay .mfg-total {
        font-weight: 800; border-top: 1px dashed #999; padding-top: 6px; margin-top: 4px;
        color: #C2410C;
      }
      #printOverlay .mfg-highlight {
        background: rgba(255,255,255,0.85); padding: 6px 10px; border-radius: 6px;
        margin-top: 6px; font-weight: 800; color: #047857; font-size: 13px;
      }
      #printOverlay .mfg-warn { color: #B91C1C; font-weight: 800; }
      #printOverlay table.ps-tbl {
        width: 100%; border-collapse: collapse; margin-bottom: 14px;
        border: 1px solid #E8DFCE; border-radius: 8px; overflow: hidden;
      }
      #printOverlay table.ps-tbl th {
        background: #E8DFCE; color: #000; padding: 9px 8px; border-bottom: 2px solid #2c1200;
        font-size: 12px; text-align: center; font-weight: 700;
      }
      #printOverlay table.ps-tbl td {
        padding: 8px; text-align: center; font-size: 13px;
        border-bottom: 1px solid #F0E6D5;
      }
      #printOverlay table.ps-tbl tr:nth-child(even) td { background: #FBF7F0; }
      #printOverlay table.ps-tbl tr.total td {
        background: #F3E3C6; color: #000; font-weight: 800; font-size: 14px; border-top: 2px solid #2c1200;
      }
      #printOverlay .ps-tbl .ps-idx { font-weight: 700; color: #333333; width: 30px; }
      #printOverlay .ps-tbl .ps-nm { text-align: right !important; font-weight: 600; }
      #printOverlay .ps-tbl .ps-amt { color: #C2410C; font-weight: 800; }
      #printOverlay .ps-tbl .ps-chk { font-size: 16px; width: 30px; }
      #printOverlay .editable {
        outline: none; padding: 4px 6px; border-radius: 4px;
        min-width: 80px; display: inline-block;
      }
      #printOverlay .editable:focus, #printOverlay .editable:hover {
        background: #FFF3D6; box-shadow: 0 0 0 2px #FBB604;
      }
      #printOverlay .add-row {
        margin-top: 6px; display: flex; gap: 6px; align-items: center;
      }
      #printOverlay .add-row input {
        flex: 1; padding: 6px 10px; border: 1px solid #E8DFCE; border-radius: 6px;
        font-family: inherit; font-size: 13px;
      }
      #printOverlay .add-row button {
        background: #047857; color: white; border: 0; padding: 6px 12px;
        border-radius: 6px; cursor: pointer; font-weight: 700;
      }
      #printOverlay .qc-list, #printOverlay .ps-list {
        list-style: none; padding: 0;
      }
      #printOverlay .qc-list li, #printOverlay .ps-list li {
        padding: 8px 12px; background: #FBF7F0; border: 1px solid #E8DFCE;
        border-radius: 6px; margin-bottom: 6px; display: flex; align-items: center;
        gap: 8px; font-size: 13px;
      }
      #printOverlay .qc-list li.added, #printOverlay .ps-list li.added {
        background: #DCFCE7; border-color: #047857;
      }
      #printOverlay .qc-list li .del, #printOverlay .ps-list li .del {
        margin-right: auto; background: #B91C1C; color: white;
        border: 0; border-radius: 4px; padding: 2px 8px; cursor: pointer; font-size: 11px;
      }
      #printOverlay .notes-box {
        padding: 12px; background: #FBF7F0; border: 1px solid #E8DFCE;
        border-radius: 8px; min-height: 60px; font-size: 13px; line-height: 1.7;
      }
      #printOverlay .sig-row {
        display: grid; grid-template-columns: 1fr 1fr; gap: 30px; margin-top: 30px;
      }
      #printOverlay .sig-box {
        border-top: 2px solid #000000; padding-top: 8px; text-align: center;
        font-size: 12px; color: #333333; font-weight: 700;
      }
      #printOverlay .footer-stamp {
        margin-top: 24px; padding-top: 14px; border-top: 1px dashed #E8DFCE;
        text-align: center; font-size: 10px; color: #333333;
      }
      @media print {
        /* ⚠️ مهم: يخلي المتصفح يطبع الألوان والخلفيات (ضروري للوجو والكروت) */
        * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; color-adjust: exact !important; }
        /* نخفي كل محتوى الصفحة تماماً (display:none مش visibility) عشان مفيش صفحات فاضية */
        html, body { margin: 0 !important; padding: 0 !important; background: white !important; height: auto !important; }
        body > *:not(#printOverlay) { display: none !important; }
        /* تأكيد ظهور SVG (اللوجو) في الطباعة */
        #printOverlay svg { display: block !important; }
        #printOverlay .ps-head .logo-box { background: #FBF7F0 !important; border: 2px solid #D97706 !important; }
        #printOverlay .ps-head .logo-box svg { width: 100% !important; height: 100% !important; }
        /* الـ logo-box في الطباعة - حجم مهيب */
        #printOverlay .ps-head .logo-box { width: 95px !important; height: 95px !important; padding: 5px !important; box-shadow: 0 2px 6px rgba(0,0,0,0.1) !important; }
        #printOverlay {
          display: block !important; position: static !important; inset: auto !important;
          margin: 0 !important; padding: 0 !important; background: white !important;
          width: 210mm !important; font-size: 9px !important;
        }
        /* في وضع "صفحة واحدة": الأوفرلاي = صفحة A4 واحدة بالظبط، أي زيادة تتقص فمستحيل تطلع صفحة تانية */
        #printOverlay.onepage { height: 296mm !important; overflow: hidden !important; }
        #printOverlay .ps-toolbar, #printOverlay .add-row { display: none !important; }
        #printOverlay .sheet {
          box-shadow: none !important; border: 0 !important;
          padding: 5mm 4mm !important; width: 200mm !important; max-width: 200mm !important;
          margin: 0 auto !important; font-size: 9px !important; line-height: 1.35 !important;
        }
        /* الورقة تتقلّص بنسبة محسوبة (--fit) عبر zoom — وهو اللي بيشتغل فعلياً في طباعة Edge/Chrome
           (transform: scale مش بيصغّر التخطيط في الطباعة). نضبط الـ zoom من JS inline كمان. */
        #printOverlay.onepage .sheet { zoom: var(--fit, 1); }
        /* الترويسة - مهيبة ومحترمة */
        #printOverlay .ps-head { padding-bottom: 8px !important; margin-bottom: 10px !important; border-bottom-width: 2.5px !important; gap: 14px !important; }
        #printOverlay .ps-head h1 { font-size: 17px !important; margin-bottom: 2px !important; letter-spacing: 0 !important; }
        #printOverlay .ps-head .sub { font-size: 9px !important; }
        #printOverlay .ps-num { padding: 8px 14px !important; border-radius: 10px !important; }
        #printOverlay .ps-num .num { font-size: 20px !important; }
        #printOverlay .ps-num .lbl { font-size: 9px !important; }
        /* meta - 5 أعمدة بمساحات أكبر */
        #printOverlay .ps-meta { gap: 4px !important; margin-bottom: 8px !important; grid-template-columns: repeat(5, 1fr) !important; }
        #printOverlay .ps-meta .cell { padding: 5px 7px !important; border-radius: 6px !important; }
        #printOverlay .ps-meta .lbl { font-size: 8px !important; font-weight: 700 !important; }
        #printOverlay .ps-meta .val { font-size: 10.5px !important; margin-top: 2px !important; font-weight: 800 !important; }
        /* عناوين الأقسام */
        #printOverlay .section-h { font-size: 10.5px !important; padding: 4px 8px !important; margin: 7px 0 4px !important; border-right-width: 3px !important; font-weight: 800 !important; }
        /* قواعد التصنيع */
        #printOverlay .rule-box { padding: 4px 7px !important; font-size: 8.5px !important; margin-bottom: 5px !important; border-radius: 5px !important; }
        #printOverlay .mfg-rules { margin: 5px 0 !important; }
        #printOverlay .mfg-box { padding: 4px 7px !important; font-size: 8.5px !important; margin-bottom: 4px !important; line-height: 1.4 !important; border-width: 1.5px !important; border-radius: 5px !important; }
        #printOverlay .mfg-title { font-size: 9px !important; margin-bottom: 2px !important; padding-bottom: 2px !important; font-weight: 800 !important; }
        #printOverlay .mfg-row { padding: 1px 0 !important; }
        #printOverlay .mfg-highlight { padding: 3px 6px !important; font-size: 9px !important; margin-top: 2px !important; }
        #printOverlay .mfg-total { padding-top: 2px !important; margin-top: 2px !important; font-weight: 800 !important; }
        /* الجداول - مهيبة */
        #printOverlay table.ps-tbl { margin-bottom: 5px !important; border-radius: 6px !important; }
        #printOverlay table.ps-tbl th { padding: 4px 5px !important; font-size: 9px !important; font-weight: 900 !important; }
        #printOverlay table.ps-tbl td { padding: 3.5px 5px !important; font-size: 9px !important; }
        #printOverlay table.ps-tbl tr.total td { padding: 4px 5px !important; font-size: 10px !important; font-weight: 900 !important; }
        /* القوائم (إنتاج/جودة/تعبئة) - 3 أعمدة بمساحات أحسن */
        #printOverlay .ps-list li, #printOverlay .qc-list li {
          padding: 3px 6px !important; font-size: 8.5px !important; margin-bottom: 2px !important;
          line-height: 1.35 !important; border-radius: 4px !important; gap: 4px !important;
        }
        /* ملاحظات */
        #printOverlay .notes-box { padding: 5px 9px !important; font-size: 9px !important; min-height: auto !important; border-radius: 6px !important; }
        /* التوقيعات - واضحة */
        #printOverlay .sig-row { margin-top: 8px !important; gap: 20px !important; }
        #printOverlay .sig-box { padding-top: 4px !important; font-size: 9px !important; border-top-width: 1.5px !important; font-weight: 700 !important; }
        /* الفوتر */
        #printOverlay .footer-stamp { margin-top: 6px !important; padding-top: 4px !important; font-size: 8px !important; }
        /* الأعمدة الـ3 (إنتاج/جودة/تعبئة) */
        #printOverlay [style*="grid-template-columns:1fr 1fr 1fr"] { gap: 6px !important; }
        /* منع كسر الصفحة */
        #printOverlay table, #printOverlay .mfg-box, #printOverlay .notes-box { page-break-inside: avoid !important; }
        #printOverlay .ps-head, #printOverlay .ps-meta, #printOverlay .sig-row { page-break-inside: avoid !important; }
        #printOverlay .ps-list, #printOverlay .qc-list { page-break-inside: avoid !important; }
        /* تجنب فراغ زيادة */
        #printOverlay [style*="font-size:11px"], #printOverlay [style*="font-size:13px"] { font-size: 9.5px !important; }
        /* team strip - أفقي مدمج */
        #printOverlay .team-strip th { font-size: 8px !important; padding: 3px 2px !important; font-weight: 800 !important; }
        #printOverlay .team-strip td { font-size: 8.5px !important; padding: 5px 3px !important; line-height: 1.4 !important; text-align: center !important; }
        @page { size: A4; margin: 5mm; }
      }
      /* team-strip default (شاشة) */
      #printOverlay .team-strip th { font-size: 11px; padding: 6px 4px; text-align: center; }
      #printOverlay .team-strip td { font-size: 11px; padding: 8px 4px; text-align: center; vertical-align: middle; }

      /* ============================================================
         وضع المقاس المضغوط (.pfit) — نفس مقاسات الطباعة بالظبط
         يُفعّل على الشاشة للحظة لقياس الارتفاع الحقيقي ثم نحسب الـ zoom
         اللازم لكي تتجمّع كل المعلومات في صفحة A4 واحدة.
         ============================================================ */
      #printOverlay.pfit { font-size: 9px; background: white; }
      #printOverlay.pfit .sheet { padding: 6mm; font-size: 9px; line-height: 1.35; box-shadow: none; border: 0; }
      #printOverlay.pfit .ps-head { padding-bottom: 8px; margin-bottom: 10px; gap: 14px; }
      #printOverlay.pfit .ps-head h1 { font-size: 18px; margin-bottom: 2px; }
      #printOverlay.pfit .ps-head .sub { font-size: 9px; }
      #printOverlay.pfit .ps-head .logo-box { width: 95px; height: 95px; padding: 5px; }
      #printOverlay.pfit .ps-num { padding: 8px 14px; }
      #printOverlay.pfit .ps-num .num { font-size: 20px; }
      #printOverlay.pfit .ps-num .lbl { font-size: 9px; }
      #printOverlay.pfit .ps-meta { gap: 4px; margin-bottom: 8px; grid-template-columns: repeat(5, 1fr); }
      #printOverlay.pfit .ps-meta .cell { padding: 5px 7px; }
      #printOverlay.pfit .ps-meta .lbl { font-size: 8px; }
      #printOverlay.pfit .ps-meta .val { font-size: 10.5px; margin-top: 2px; }
      #printOverlay.pfit .section-h { font-size: 10.5px; padding: 4px 8px; margin: 7px 0 4px; }
      #printOverlay.pfit .rule-box { padding: 4px 7px; font-size: 8.5px; margin-bottom: 5px; }
      #printOverlay.pfit .mfg-rules { margin: 5px 0; }
      #printOverlay.pfit .mfg-box { padding: 4px 7px; font-size: 8.5px; margin-bottom: 4px; line-height: 1.4; }
      #printOverlay.pfit .mfg-title { font-size: 9px; margin-bottom: 2px; padding-bottom: 2px; }
      #printOverlay.pfit .mfg-row { padding: 1px 0; }
      #printOverlay.pfit .mfg-highlight { padding: 3px 6px; font-size: 9px; margin-top: 2px; }
      #printOverlay.pfit .mfg-total { padding-top: 2px; margin-top: 2px; }
      #printOverlay.pfit table.ps-tbl { margin-bottom: 5px; }
      #printOverlay.pfit table.ps-tbl th { padding: 4px 5px; font-size: 9px; }
      #printOverlay.pfit table.ps-tbl td { padding: 3.5px 5px; font-size: 9px; }
      #printOverlay.pfit table.ps-tbl tr.total td { padding: 4px 5px; font-size: 10px; }
      #printOverlay.pfit .ps-list li, #printOverlay.pfit .qc-list li { padding: 3px 6px; font-size: 8.5px; margin-bottom: 2px; line-height: 1.35; gap: 4px; }
      #printOverlay.pfit .notes-box { padding: 5px 9px; font-size: 9px; min-height: auto; }
      #printOverlay.pfit .sig-row { margin-top: 8px; gap: 20px; }
      #printOverlay.pfit .sig-box { padding-top: 4px; font-size: 9px; }
      #printOverlay.pfit .footer-stamp { margin-top: 6px; padding-top: 4px; font-size: 8px; }
      #printOverlay.pfit .team-strip th { font-size: 8px; padding: 3px 2px; }
      #printOverlay.pfit .team-strip td { font-size: 8.5px; padding: 5px 3px; line-height: 1.4; }
      /* ===== تحذير ألوان الحساسية ===== */
      #printOverlay .allergy-warn { border: 2.5px solid #DC2626; background: #FEF2F2; border-radius: 10px; padding: 10px 14px; margin: 12px 0; }
      #printOverlay .allergy-warn .aw-title { font-weight: 900; color: #B91C1C; font-size: 14px; margin-bottom: 7px; }
      #printOverlay .allergy-warn .aw-row { display: flex; align-items: center; gap: 8px; font-size: 12.5px; font-weight: 700; padding: 3px 0; color: #1a1a1a; line-height: 1.5; }
      #printOverlay .allergy-warn .aw-dot { width: 16px; height: 16px; border-radius: 4px; display: inline-block; flex: 0 0 auto; border: 1px solid rgba(0,0,0,0.2); }
      #printOverlay .allergy-warn .aw-red b { color: #B91C1C; }
      #printOverlay .allergy-warn .aw-blue b { color: #1D4ED8; }
      /* فاصل الصفحات بين نسخة العامل ونسخة المهندس */
      #printOverlay .page-break { height: 0; }
      #printOverlay .copy-tag { display:inline-block; font-size:11px; font-weight:800; color:#fff; background:#C2410C; padding:3px 12px; border-radius:999px; margin-top:4px; }
      #printOverlay .copy-tag.eng { background:#1D4ED8; }
      @media print {
        #printOverlay .page-break { display: none !important; height: 0 !important; }
        #printOverlay .sheet { break-inside: avoid !important; page-break-inside: avoid !important; break-after: page !important; page-break-after: always !important; }
        #printOverlay .sheet.last-visible-sheet { break-after: auto !important; page-break-after: auto !important; }
        #printOverlay.eng-only .worker-sheet, #printOverlay.eng-only .voucher-sheet { display: none !important; }
        #printOverlay.worker-only .eng-sheet, #printOverlay.worker-only .voucher-sheet { display: none !important; }
        #printOverlay.voucher-only .worker-sheet, #printOverlay.voucher-only .eng-sheet { display: none !important; }
        #printOverlay .allergy-warn { padding: 6px 9px !important; margin: 6px 0 !important; border-width: 2px !important; }
        #printOverlay .allergy-warn .aw-title { font-size: 10.5px !important; margin-bottom: 3px !important; }
        #printOverlay .allergy-warn .aw-row { font-size: 9px !important; padding: 1.5px 0 !important; }
        #printOverlay .allergy-warn .aw-dot { width: 11px !important; height: 11px !important; }
      }
      #printOverlay.pfit .allergy-warn { padding: 6px 9px; margin: 6px 0; }
      #printOverlay.pfit .allergy-warn .aw-title { font-size: 10.5px; margin-bottom: 3px; }
      #printOverlay.pfit .allergy-warn .aw-row { font-size: 9px; padding: 1.5px 0; }
      /* ===== نسخة المهندس — بنفس شكل نسخة العامل (خط كبير، أبيض وأسود، مربعات واضحة) — أكتوبر 2026 ===== */
      #printOverlay .sheet.eng-sheet { font-family:'Cairo','Segoe UI',Tahoma,sans-serif !important; color:#17110D !important; font-size:14px !important; line-height:1.45 !important; }
      #printOverlay .eng-sheet * { color:#17110D; }
      #printOverlay .eng-sheet .ps-head { grid-template-columns:84px 1fr auto !important; gap:18px !important; border-bottom:2.5px solid #17110D !important; padding-bottom:9px !important; margin-bottom:11px !important; }
      #printOverlay .eng-sheet .ps-head .logo-box { width:84px !important; height:84px !important; background:none !important; border:0 !important; box-shadow:none !important; padding:0 !important; }
      #printOverlay .eng-sheet .ps-head h1 { font-size:28px !important; font-weight:900 !important; margin:0 !important; line-height:1.15 !important; }
      #printOverlay .eng-sheet .ps-head .sub { font-size:13px !important; color:#4B413A !important; }
      #printOverlay .eng-sheet .ps-head .sub + .sub { font-size:20px !important; font-weight:800 !important; color:#17110D !important; background:#EFEAE4; border-radius:8px; padding:3px 12px; display:inline-block; }
      #printOverlay .eng-sheet .copy-tag.eng { background:#17110D !important; color:#fff !important; font-size:12px !important; padding:2px 12px !important; }
      #printOverlay .eng-sheet .ps-num { background:#fff !important; border:2.5px solid #17110D !important; border-radius:12px !important; padding:7px 16px !important; box-shadow:none !important; text-align:center; min-width:115px; }
      #printOverlay .eng-sheet .ps-num .lbl { font-size:11px !important; color:#4B413A !important; font-weight:600 !important; opacity:1 !important; }
      #printOverlay .eng-sheet .ps-num .num { font-size:30px !important; font-weight:900 !important; color:#17110D !important; font-family:'Cairo','Segoe UI',sans-serif !important; }
      #printOverlay .eng-sheet .ps-meta { grid-template-columns:repeat(5,1fr) !important; gap:0 !important; border:1.2px solid #17110D !important; border-radius:8px !important; overflow:hidden; margin-bottom:9px !important; }
      #printOverlay .eng-sheet .ps-meta .cell, #printOverlay .eng-sheet .ps-meta .cell.hot { background:#fff !important; border:0 !important; border-left:1px solid #B9AFA6 !important; border-bottom:1px solid #B9AFA6 !important; border-radius:0 !important; padding:4px 9px !important; }
      #printOverlay .eng-sheet .ps-meta .cell.hot { background:#EFEAE4 !important; }
      #printOverlay .eng-sheet .ps-meta .lbl { font-size:11px !important; color:#4B413A !important; font-weight:600 !important; }
      #printOverlay .eng-sheet .ps-meta .val { font-size:15px !important; font-weight:800 !important; margin-top:1px !important; }
      #printOverlay .eng-sheet .rule-box { background:#EFEAE4 !important; border:1.2px solid #17110D !important; border-radius:8px !important; padding:6px 13px !important; font-size:14px !important; font-weight:600 !important; margin-bottom:9px !important; color:#17110D !important; }
      #printOverlay .eng-sheet .mfg-rules { margin:6px 0 !important; display:grid; gap:7px; }
      #printOverlay .eng-sheet .mfg-box { background:#fff !important; border:1.4px solid #17110D !important; border-radius:8px !important; padding:6px 13px !important; font-size:14px !important; line-height:1.5 !important; margin-bottom:0 !important; break-inside:avoid; page-break-inside:avoid; }
      #printOverlay .eng-sheet .mfg-title { font-size:16px !important; font-weight:800 !important; color:#17110D !important; border-bottom:1px solid #B9AFA6 !important; padding-bottom:3px !important; margin-bottom:4px !important; }
      #printOverlay .eng-sheet .mfg-row { padding:2px 0 !important; font-size:14px !important; }
      #printOverlay .eng-sheet .mfg-highlight, #printOverlay .eng-sheet .mfg-warn { background:#EFEAE4 !important; border:1.2px solid #17110D !important; border-radius:6px !important; padding:4px 10px !important; font-size:14.5px !important; font-weight:700 !important; margin-top:3px !important; }
      #printOverlay .eng-sheet .mfg-box *, #printOverlay .eng-sheet .rule-box * { color:#17110D !important; }
      #printOverlay .eng-sheet .mfg-total { border-top:1.4px solid #17110D !important; font-weight:800 !important; }
      #printOverlay .eng-sheet .section-h, #printOverlay .eng-sheet .section-h[style] { background:#17110D !important; color:#fff !important; border:0 !important; border-radius:8px !important; font-size:16px !important; font-weight:800 !important; padding:5px 13px !important; margin:12px 0 6px !important; }
      #printOverlay .eng-sheet .section-h * { color:#fff !important; }
      #printOverlay .eng-sheet table.ps-tbl { border:1.4px solid #17110D !important; border-radius:8px !important; overflow:hidden; margin-bottom:9px !important; box-shadow:none !important; }
      #printOverlay .eng-sheet table.ps-tbl th { background:#EFEAE4 !important; color:#17110D !important; font-size:13px !important; font-weight:800 !important; padding:5px 6px !important; border-bottom:1.4px solid #17110D !important; }
      #printOverlay .eng-sheet table.ps-tbl td { font-size:14.5px !important; padding:4px 6px !important; background:#fff !important; border-top:1px solid #B9AFA6 !important; color:#17110D !important; }
      #printOverlay .eng-sheet table.ps-tbl .ps-nm { font-weight:700 !important; }
      #printOverlay .eng-sheet table.ps-tbl .ps-amt, #printOverlay .eng-sheet table.ps-tbl .ps-amt strong { font-size:18px !important; font-weight:900 !important; white-space:nowrap; color:#17110D !important; }
      #printOverlay .eng-sheet table.ps-tbl .ps-chk { font-size:18px !important; }
      #printOverlay .eng-sheet table.ps-tbl .ps-stage { font-size:12px !important; color:#17110D !important; }
      #printOverlay .eng-sheet table.ps-tbl tr.total td { background:#EFEAE4 !important; font-size:17px !important; font-weight:900 !important; border-top:2.5px solid #17110D !important; }
      #printOverlay .eng-sheet table.ps-tbl tr[style] { background:#fff !important; }
      #printOverlay .eng-sheet table.ps-tbl thead tr[style] { background:#EFEAE4 !important; }
      #printOverlay .eng-sheet table.ps-tbl thead tr[style] th { color:#17110D !important; }
      #printOverlay .eng-sheet .eng-cols { display:grid !important; grid-template-columns:1fr !important; gap:4px !important; }
      #printOverlay .eng-sheet .ps-list li, #printOverlay .eng-sheet .qc-list li { font-size:14px !important; padding:3px 10px !important; margin-bottom:3px !important; line-height:1.45 !important; background:#fff !important; border:1px solid #B9AFA6 !important; border-radius:6px !important; color:#17110D !important; }
      #printOverlay .eng-sheet .notes-box { font-size:14px !important; border:1.2px solid #17110D !important; background:#fff !important; border-radius:8px !important; padding:6px 13px !important; }
      #printOverlay .eng-sheet .eng-sum > div { background:#fff !important; border:1.4px solid #17110D !important; border-radius:8px !important; padding:5px !important; }
      #printOverlay .eng-sheet .eng-sum > div > div:first-child { font-size:11px !important; color:#4B413A !important; }
      #printOverlay .eng-sheet .eng-sum > div > div:last-child { font-size:20px !important; color:#17110D !important; }
      #printOverlay .eng-sheet .eng-sigs { background:#fff !important; border:0 !important; padding:0 !important; margin-top:22px !important; gap:22px !important; }
      #printOverlay .eng-sheet .eng-sigs div[style*="border-top"] { border-top:1.4px solid #17110D !important; }
      #printOverlay .eng-sheet .eng-sigs div[style*="font-size:10px"] { font-size:13px !important; }
      #printOverlay .eng-sheet .eng-sigs div[style*="font-size:8px"] { font-size:11px !important; color:#4B413A !important; }
      #printOverlay .eng-sheet .allergy-warn { border:2.5px solid #17110D !important; background:#fff !important; border-radius:8px !important; padding:6px 13px !important; margin:0 0 9px !important; }
      #printOverlay .eng-sheet .allergy-warn .aw-title { font-size:15px !important; color:#17110D !important; margin-bottom:3px !important; }
      #printOverlay .eng-sheet .allergy-warn .aw-row { font-size:14px !important; padding:2px 0 !important; }
      #printOverlay .eng-sheet .allergy-warn .aw-dot { width:18px !important; height:18px !important; border:1.2px solid #17110D !important; }
      #printOverlay .eng-sheet .footer-stamp { font-size:10px !important; color:#4B413A !important; border-top:1px solid #B9AFA6 !important; margin-top:12px !important; padding-top:4px !important; }
      @media print {
        #printOverlay .sheet.eng-sheet { padding:5mm 4mm !important; }
        #printOverlay.onepage.eng-only { height:auto !important; overflow:visible !important; }
        #printOverlay .eng-sheet table.ps-tbl tr { break-inside:avoid; page-break-inside:avoid; }
      }
      /* ===== موبايل: شاشة الطباعة عمود واحد — منع التداخل نهائيًا ===== */
      @media screen and (max-width: 700px) {
        #printOverlay.po-b .eng-sheet {
          display: flex !important;
          flex-direction: column !important;
          grid-template-columns: none !important;
          grid-template-areas: none !important;
          gap: 8px !important;
          width: 100% !important;
          max-width: 100% !important;
        }
        #printOverlay .eng-sheet .eng-cols,
        #printOverlay.po-b .eng-sheet .eng-cols {
          display: grid !important;
          grid-template-columns: minmax(0,1fr) !important;
          grid-area: auto !important;
          order: 0 !important;
          gap: 8px !important;
          min-width: 0 !important;
          width: 100% !important;
        }
        #printOverlay .eng-sheet .ps-head,
        #printOverlay.po-b .eng-sheet .ps-head {
          display: grid !important;
          grid-template-columns: 42px minmax(0,1fr) auto !important;
          gap: 6px !important;
          padding: 8px !important;
          margin: 0 0 8px !important;
        }
        #printOverlay .eng-sheet .ps-head h1,
        #printOverlay.po-b .eng-sheet .ps-head h1 { font-size: 16px !important; }
        #printOverlay .eng-sheet .ps-head .logo-box,
        #printOverlay.po-b .eng-sheet .ps-head .logo-box { width:42px !important; height:42px !important; padding:3px !important; }
        #printOverlay .eng-sheet .ps-num { min-width:0 !important; padding:5px 7px !important; }
        #printOverlay .eng-sheet .ps-num .num { font-size:15px !important; }
        #printOverlay .eng-sheet .ps-meta { grid-template-columns: repeat(2,minmax(0,1fr)) !important; gap:5px !important; }
        #printOverlay .eng-sheet .eng-sum,
        #printOverlay .eng-sheet .po-ing,
        #printOverlay .eng-sheet .po-rules,
        #printOverlay .eng-sheet .po-notes,
        #printOverlay .eng-sheet .po-team,
        #printOverlay .eng-sheet .eng-sigs { min-width:0 !important; width:100% !important; }
        #printOverlay .eng-sheet .section-h,
        #printOverlay.po-b .eng-sheet .section-h { font-size:12px !important; padding:5px 8px !important; margin:8px 0 5px !important; }
        #printOverlay .wk .step { grid-template-columns:32px minmax(0,1fr) !important; }
        #printOverlay .wk .step .no { font-size:17px !important; }
        #printOverlay .wk .step .h b { font-size:13px !important; }
        #printOverlay .wk .step .h span { font-size:11px !important; }
        #printOverlay .mfg-row,
        #printOverlay .mfg-box,
        #printOverlay .mfg-rule-order { font-size:11px !important; line-height:1.45 !important; }
        #printOverlay .wk .facts { grid-template-columns:repeat(2,minmax(0,1fr)) !important; }
        /* مسافة كافية بين الأسطر عشان الحروف العربية والـ emoji ما يتداخلوش على الشاشة الصغيرة */
        #printOverlay, #printOverlay * { line-height: 1.8 !important; }
        #printOverlay .wk .wk-head h1,
        #printOverlay .eng-sheet .ps-head h1 { font-size:16px !important; line-height:1.5 !important; }
        #printOverlay .wk .ordno .v,
        #printOverlay .wk .qty .v,
        #printOverlay .eng-sheet .ps-num .num { font-size:16px !important; line-height:1.5 !important; }
        #printOverlay .mfg-row { line-height:2 !important; }
        /* الجداول على الموبايل: أعمدة حسب المحتوى بدل 6 أعمدة متساوية تزحزح الكلام */
        #printOverlay .eng-sheet table.ps-tbl { table-layout:auto !important; width:100% !important; font-size:9px !important; }
        #printOverlay .eng-sheet table.ps-tbl td,
        #printOverlay .eng-sheet table.ps-tbl th { font-size:9px !important; padding:2px 3px !important; white-space:normal !important; word-break:break-word !important; }
        #printOverlay .eng-sheet table.ps-tbl .ps-amt,
        #printOverlay .eng-sheet table.ps-tbl .ps-amt strong { font-size:10px !important; white-space:normal !important; }
        #printOverlay .eng-sheet table.ps-tbl .ps-chk { font-size:10px !important; width:18px !important; }
        #printOverlay .eng-sheet table.ps-tbl .ps-idx { width:18px !important; }
        #printOverlay .eng-sheet table.ps-tbl .ps-pct { width:32px !important; }
        #printOverlay .eng-sheet table.ps-tbl .ps-stage { font-size:8px !important; }
      }

      /* ===== ملاءمة كل نسخة على ورقة A4 واحدة (تصغير zoom فقط — بدون تغيير التصميم) ===== */
      #printOverlay.pfit .sheet {
        width: 200mm !important;
        max-width: 200mm !important;
        margin: 0 auto !important;
        box-shadow: none !important;
      }
      @media print {
        #printOverlay.pfit .sheet { width: 200mm !important; max-width: 200mm !important; }
      }
    </style>

    <div class="ps-toolbar">
      <h3>🖨️ أمر إنتاج #${o.number} — ${esc(r.name)} (${esc(r.code)})</h3>
      <button class="save" onclick="savePrintEdits('${id}')">💾 حفظ التعديلات في التركيبة</button>
      <button onclick="setPrintDesign('a')" title="تصميم كلاسيكي رسمي">🏛️ كلاسيكي</button>
      <button onclick="setPrintDesign('b')" style="background:#161823;" title="تصميم حديث (تيك توك)">🎵 حديث</button>
      <button onclick="setPrintDesign('c')" style="background:#0E7C86;" title="تصميم تشغيلي للعامل">🛠️ تشغيلي</button>
      <button onclick="setPrintDesign('d')" style="background:#0F4C5C;" title="تصميم مرجعي شامل (جداول منظمة)">📊 مرجعي</button>
      <button onclick="setPrintDesign('e')" style="background:#7F1D2D;" title="تصميم تشغيل سريع (تذكرة مضغوطة)">🎫 تشغيل سريع</button>
      <button onclick="printOrderBoth()">🖨️ طباعة الكل (3 ورقات مستقلة)</button>
      <button onclick="printWorkerOnly()" style="background:#047857;">🖨️ العامل فقط</button>
      <button onclick="printOrderOnePage()" style="background:#6B4423;">🖨️ المهندس فقط</button>
      <button onclick="printVoucherOnly()" style="background:#5B3A29;">🧾 إذن الصرف فقط</button>
      <button onclick="exportOrderPDF('${id}','worker')" style="background:#065F46;">📄 PDF العامل</button>
      <button onclick="exportOrderPDF('${id}','eng')" style="background:#5B21B6;">📄 PDF المهندس</button>
      <button onclick="exportOrderPDF('${id}','voucher')" style="background:#9A3412;">📄 PDF إذن الصرف</button>
      <button onclick="exportOrderPDF('${id}','all')" style="background:#7C3AED;">📄 PDF الكل (3 صفحات)</button>
      <button onclick="exportOrderExcel('${id}')" style="background:#047857;">📊 تصدير Excel</button>
      <button class="close" onclick="closePrintOverlay()">✕ إغلاق</button>
    </div>

    <!-- ============ نسخة العامل — كارت التشغيل بالمراحل ============ -->
    ${buildWorkerSheetHTML(o, r, qty, sortedIngs, logoSVG)}
    <div class="page-break"></div>

    <!-- ============ نسخة المهندس (كاملة) ============ -->
    <div class="sheet eng-sheet">
      <!-- HEADER WITH LOGO -->
      <div class="ps-head">
        <div class="logo-box">${logoSVG}</div>
        <div class="title-box">
          <h1>أمر إنتاج #${o.number} — ${esc(r.name)}</h1>
          <div class="sub">جاناشتي بلس لتصنيع الشوكولاتة · كود ${esc(r.code)}</div>
          <div class="sub" style="margin-top:4px;">${esc(r.name)} — ${fmt(qty, 2)} ${esc(o.unit || 'كجم')}</div>
          <span class="copy-tag eng">🛠 نسخة المهندس</span>
        </div>
        <div class="ps-num">
          <div class="lbl">رقم الأمر</div>
          <div class="num">#${o.number}</div>
        </div>
      </div>

      ${buildAllergyColorWarning(r)}

      <!-- META -->
      <div class="ps-meta">
        <div class="cell"><div class="lbl">📅 تاريخ الصب</div><div class="val">${esc(o.date)}</div></div>
        <div class="cell hot"><div class="lbl">🏷️ LOT</div><div class="val">${esc(o.lot || '—')}</div></div>
        <div class="cell hot"><div class="lbl">📦 BATCH</div><div class="val">${esc(o.batch || '—')}</div></div>
        <div class="cell hot"><div class="lbl">⏰ EXP (سنة)</div><div class="val">${esc(o.exp || '—')}</div></div>
        <div class="cell"><div class="lbl">🌀 الكونش</div><div class="val">${esc(o.conching_date || '—')}</div></div>
        <div class="cell"><div class="lbl">🔢 الكود</div><div class="val">${esc(r.code)}</div></div>
        <div class="cell"><div class="lbl">⚖️ الكمية</div><div class="val">${fmt(qty, 2)} ${esc(o.unit || 'كجم')}</div></div>
        <div class="cell"><div class="lbl">🏷️ النوع</div><div class="val">${esc(r.type || '—')}</div></div>
        <div class="cell"><div class="lbl">📂 الفئة</div><div class="val">${esc(r.category || '—')}</div></div>
        <div class="cell"><div class="lbl">▶ البدء</div><div class="val">${esc(o.start_time || '—')}</div></div>
        <div class="cell"><div class="lbl">⏹ الانتهاء</div><div class="val">${esc(o.end_time || '—')}</div></div>
        <div class="cell"><div class="lbl">⌛ المدة</div><div class="val">${esc(o.duration || '—')}</div></div>
        <div class="cell"><div class="lbl">👤 المسؤول</div><div class="val">${esc(o.operator || '—')}</div></div>
        <div class="cell"><div class="lbl">🛡 الجودة</div><div class="val">${esc(o.qa_operator || '—')}</div></div>
        <div class="cell"><div class="lbl">📊 الحالة</div><div class="val">${esc(o.status)}</div></div>
      </div>

      <!-- MANUFACTURING RULE -->
      <div class="po-rules">
      ${typeRule ? `<div class="rule-box">${typeRule}</div>` : ''}

      <!-- DYNAMIC MANUFACTURING RULES (الثلث + تذويب الهيمونة/الأويل بيندر بزبدة كاكاو بديلة + المحلي + الترتيب + الحرارة) -->
      ${buildManufacturingRules(r, qty)}
      ${buildExtraAddingRules(r)}
      </div>

      <!-- INGREDIENTS (ordered for production) -->
      <div class="po-ing">
      <div class="section-h">🧪 المكونات والملحقات بترتيب الإضافة الصحيح (دهون → مستحلب → باقي → سكر → هيمونة)</div>
      <table class="ps-tbl">
        <thead>
          <tr>
            <th>#</th><th>المرحلة</th><th>المكوّن</th><th>النسبة</th><th>الكمية المطلوبة</th><th>✓</th>
          </tr>
        </thead>
        <tbody>
          ${sortedIngs.map((ing, i) => rowHTML(ing, i)).join('')}
          <tr class="total">
            <td></td><td></td>
            <td style="text-align:right;">الإجمالي (شامل الملحقات)</td>
            <td>${fmt(totalPct, 2)}%</td>
            <td>${fmt(totalQty, 3)} ${esc(o.unit || 'كجم')}</td>
            <td>—</td>
          </tr>
        </tbody>
      </table>
      ${printBreakdownHTML(r, qty, o.unit)}
      </div>


      <!-- PRODUCTION STEPS + QUALITY CHECKS + PACKAGING -->
      <div class="eng-cols" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
        <div>
          <div class="section-h" style="font-size:13px;">🏭 خطوات الإنتاج</div>
          <ul class="ps-list" id="psSteps">
            ${r.productionSteps.length
              ? r.productionSteps.map((s, i) => `<li class="added"><span>${i+1}.</span><span>${esc(s)}</span><button class="del" onclick="removeStep(${i})">✕</button></li>`).join('')
              : '<li style="border-style:dashed;color:#333333;font-style:italic;">لم تُضف خطوات بعد — استخدم الزر بالأسفل</li>'}
          </ul>
          <div class="add-row">
            <input id="newStepInput" placeholder="مثال: نحمر البندق في تلت الزيت">
            <button onclick="addStep()">+</button>
          </div>
        </div>
        <div>
          <div class="section-h" style="font-size:13px;">🛡 تعليمات الجودة <span style="font-size:10px;color:#666;font-weight:500;">(${r.qualityChecks.length ? 'مخصصة' : 'افتراضية حسب الفئة'})</span></div>
          <ul class="qc-list" id="qcList">
            ${effectiveQuality.map((q, i) => {
              const isCustom = r.qualityChecks.includes(q);
              return `<li class="added"><span>⬜</span><span>${esc(q)}</span>${isCustom ? `<button class="del" onclick="removeCheck(${r.qualityChecks.indexOf(q)})">✕</button>` : ''}</li>`;
            }).join('')}
          </ul>
          <div class="add-row">
            <input id="newCheckInput" placeholder="مثال: درجة حرارة الخلط 45°م">
            <button onclick="addCheck()">+</button>
          </div>
        </div>
        <div>
          <div class="section-h" style="font-size:13px;">📦 تعليمات التعبئة <span style="font-size:10px;color:#666;font-weight:500;">(${r.packagingSteps.length ? 'مخصصة' : 'افتراضية'})</span></div>
          <ul class="qc-list" id="pkgList">
            ${effectivePackaging.map((q, i) => {
              const isCustom = r.packagingSteps.includes(q);
              return `<li class="added"><span>📦</span><span>${esc(q)}</span>${isCustom ? `<button class="del" onclick="removePkg(${r.packagingSteps.indexOf(q)})">✕</button>` : ''}</li>`;
            }).join('')}
          </ul>
          <div class="add-row">
            <input id="newPkgInput" placeholder="مثال: 24 قطعة في كرتونة + ملصق LOT">
            <button onclick="addPkg()">+</button>
          </div>
        </div>
      </div>

      <!-- ORDER NOTES -->
      <div class="po-notes">
      ${o.konshActual ? `
        <div class="section-h" style="background:#92400E !important;color:#fff !important;">⚗️ الموضوع فعليًا في الكونش / تعديل طارئ (لا يغيّر الريسيبي)</div>
        <div class="notes-box" style="background:#FFF8EB !important;border:2px solid #D97706 !important;font-weight:700 !important;">${esc(o.konshActual)}</div>
      ` : ''}
      ${o.notes ? `
        <div class="section-h">📝 ملاحظات الأمر</div>
        <div class="notes-box">${esc(o.notes)}</div>
      ` : ''}

      <!-- RECIPE NOTES -->
      ${r.notes ? `
        <div class="section-h">📋 ملاحظات التركيبة</div>
        <div class="notes-box">${esc(r.notes)}</div>
      ` : ''}
      </div>

      <!-- 👷 فريق الإنتاج — التصميم المهيب الكامل -->
      <div class="po-team">
      <div class="section-h eng-team-h">
        👷 فريق الإنتاج المسؤول — 7 مراحل (سجل الإنتاجية والمحاسبة)
      </div>
      <table class="ps-tbl team-grid" style="width:100%;border-collapse:collapse;border:2px solid #2c1200;border-radius:8px;overflow:hidden;margin-bottom:8px;">
        <thead>
          <tr style="background:#2c1200;color:#FBBF24;">
            <th style="padding:7px;width:50px;">#</th>
            <th style="padding:7px;width:25%;">المرحلة</th>
            <th style="padding:7px;width:30%;">الاسم / الكود</th>
            <th style="padding:7px;width:20%;">التوقيع</th>
            <th style="padding:7px;width:20%;">الوقت/التاريخ</th>
          </tr>
        </thead>
        <tbody>
          ${[
            {n:1, icon:'🧪', label:'صنع الباتش', val:o.prod_maker},
            {n:2, icon:'🥫', label:'الصبّ في العبوات', val:o.prod_pourer},
            {n:3, icon:'⚖️', label:'الوزن', val:o.prod_weigher},
            {n:4, icon:'🧽', label:'مسح البرطمان', val:o.prod_wiper},
            {n:5, icon:'🏷️', label:'استيكر الغطا', val:o.prod_top_labeler || o.prod_labeler},
            {n:6, icon:'🏷️', label:'استيكر جانبي', val:o.prod_side_labeler},
            {n:7, icon:'✅', label:'المراجعة النهائية', val:o.prod_reviewer},
          ].map((s, i) => `
            <tr style="${i%2 ? 'background:#FBF7F0;' : 'background:white;'}">
              <td style="padding:6px;text-align:center;font-weight:900;color:#000;border-bottom:1px solid #E8DFCE;">${s.n}</td>
              <td style="padding:6px 10px;text-align:right;font-weight:700;color:#000;border-bottom:1px solid #E8DFCE;">${s.icon} ${s.label}</td>
              <td style="padding:6px 10px;text-align:right;color:#000;border-bottom:1px solid #E8DFCE;font-weight:${s.val?'700':'400'};">${s.val ? esc(s.val) : '<span style="color:#999;font-style:italic;">_______________</span>'}</td>
              <td style="padding:6px;text-align:center;color:#000;border-bottom:1px solid #E8DFCE;">__________</td>
              <td style="padding:6px;text-align:center;color:#000;border-bottom:1px solid #E8DFCE;">__________</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      </div>

      <!-- 📊 ملخص الإنتاجية -->
      <div class="eng-sum" style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:6px;margin-bottom:8px;">
        <div style="background:#FBF7F0;border:1px solid #E8DFCE;border-radius:6px;padding:6px;text-align:center;">
          <div style="font-size:9px;color:#7a5028;font-weight:600;">📦 إجمالي الإنتاج</div>
          <div style="font-size:13px;font-weight:900;color:#2c1200;margin-top:2px;">${fmt(qty,2)} ${esc(o.unit||'كجم')}</div>
        </div>
        <div style="background:#FBF7F0;border:1px solid #E8DFCE;border-radius:6px;padding:6px;text-align:center;">
          <div style="font-size:9px;color:#7a5028;font-weight:600;">🧪 عدد المكونات</div>
          <div style="font-size:13px;font-weight:900;color:#2c1200;margin-top:2px;">${sortedIngs.length}</div>
        </div>
        <div style="background:#FBF7F0;border:1px solid #E8DFCE;border-radius:6px;padding:6px;text-align:center;">
          <div style="font-size:9px;color:#7a5028;font-weight:600;">⚗️ الملحقات</div>
          <div style="font-size:13px;font-weight:900;color:#2c1200;margin-top:2px;">${adds.length}</div>
        </div>
        <div style="background:#FBF7F0;border:1px solid #E8DFCE;border-radius:6px;padding:6px;text-align:center;">
          <div style="font-size:9px;color:#7a5028;font-weight:600;">⏱ المدة</div>
          <div style="font-size:13px;font-weight:900;color:#2c1200;margin-top:2px;">${esc(o.duration || '—')}</div>
        </div>
      </div>

      <!-- ✍️ التوقيعات الرسمية -->
      <div class="eng-sigs" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px;margin-top:10px;padding:10px;background:#FBF7F0;border:1px solid #E8DFCE;border-radius:8px;">
        <div style="text-align:center;">
          <div style="border-top:2px solid #2c1200;padding-top:4px;margin-top:18px;">
            <div style="font-size:10px;font-weight:700;color:#000;">👤 توقيع المسؤول</div>
            <div style="font-size:8px;color:#666;margin-top:2px;">${esc(o.operator || '_______________')}</div>
          </div>
        </div>
        <div style="text-align:center;">
          <div style="border-top:2px solid #2c1200;padding-top:4px;margin-top:18px;">
            <div style="font-size:10px;font-weight:700;color:#000;">🛡 توقيع مسؤول الجودة</div>
            <div style="font-size:8px;color:#666;margin-top:2px;">${esc(o.qa_operator || '_______________')}</div>
          </div>
        </div>
        <div style="text-align:center;">
          <div style="border-top:2px solid #2c1200;padding-top:4px;margin-top:18px;">
            <div style="font-size:10px;font-weight:700;color:#000;">📅 ختم الإدارة</div>
            <div style="font-size:8px;color:#666;margin-top:2px;">_______________</div>
          </div>
        </div>
      </div>

      <div class="footer-stamp">
        Ganachti Plus ERP — تم الإنشاء: ${esc((o.created_at || '').slice(0,16).replace('T',' '))}
        • طُبع في: ${new Date().toLocaleString('en-GB')}
      </div>
    </div>
    <div class="page-break"></div>
    ${buildIssueVoucherHTML(o, r, logoSVG)}
  `;

  overlay.style.display = 'block';
  // اربط الدوال المؤقتة
  window.__currentPrintRecipe = STATE.recipes.recipes.find(x => x.id === o.recipe_id) || r;
  window.__currentPrintOrder = o;
};
