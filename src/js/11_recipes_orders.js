// ===== MODULE 11_recipes_orders.js — نافذة المودال ومحرر الريسيبي والأوامر (بوابات الحفظ) =====
// ============== MODAL ==============
const modal = $('#modalBackdrop');
function openModal(title, bodyHtml, onSave) {
  $('#modalTitle').textContent = title;
  $('#modalBody').innerHTML = bodyHtml;
  modal.classList.add('open');
  const save = async () => {
    if (onSave) {
      try {
        const result = await onSave();
        if (result === false) return;
      } catch (err) {
        toast('خطأ: ' + err.message, 'danger');
        return;
      }
    }
    closeModal();
  };
  $('#modalSave').onclick = save;
}
function closeModal() { modal.classList.remove('open'); }
$('#modalClose').onclick = closeModal;
$('#modalCancel').onclick = closeModal;
modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

// ============== RECIPE EDITOR ==============
function recipeFormHTML(r) {
  r = r || { code:'', name:'', type:'سبريد', category:'عادي', unit:'كجم', ingredients:[], notes:'',
             coconut:0, spreadOil:0, olein:0, cbutter:0, cbutterType:'بديل زبدة كاكاو', coconutChoc:0,
             usesCocoamas:false, cocoamasPct:60, sweet:'stevia_blend', sweetPct:0 };
  // قراءة القيم القديمة من ingredients إن كانت موجودة
  const ings = (r.ingredients || []).filter(i => {
    // استبعد الزيوت والمحلي إذا كانت موجودة كحقول منفصلة
    const n = (i.name || '').toLowerCase();
    if (r.coconut && n.includes('زيت جوز هند')) return false;
    if (r.spreadOil && n.includes('زيت سبريد')) return false;
    if (r.olein && n.includes('زيت اوليين') || n.includes('زيت أوليين')) return false;
    if (r.cbutter && (n.includes('بديل زبدة') || n.includes('زبدة كاكاو'))) return false;
    if (r.cocoamasPct && n.includes('كوكوماس')) return false;
    return true;
  });
  const t = r.type || 'سبريد';
  return `
    <div class="form-grid">
      <div class="row">
        <div><label>الكود</label><input id="fCode" value="${esc(r.code)}" placeholder="R001"></div>
        <div><label>الوحدة</label><input id="fUnit" value="${esc(r.unit || 'كجم')}"></div>
      </div>
      <div><label>اسم الريسيبي</label><input id="fName" value="${esc(r.name)}"></div>
      <div class="row">
        <div>
          <label>نوع التركيبة</label>
          <select id="fType" onchange="onTypeChange()">
            <option value="سبريد" ${t==='سبريد'?'selected':''}>🥜 سبريد</option>
            <option value="شوكولاتة" ${t==='شوكولاتة'?'selected':''}>🍫 شوكولاتة</option>
            <option value="زبدة" ${t==='زبدة'?'selected':''}>🧈 زبدة</option>
            <option value="مشروب" ${t==='مشروب'?'selected':''}>🥤 مشروب / بودر</option>
            <option value="إضافية" ${t==='إضافية'?'selected':''}>➕ إضافية</option>
            <option value="أساسي" ${t==='أساسي'?'selected':''}>📦 أساسي (قديم)</option>
          </select>
        </div>
        <div>
          <label>الفئة</label>
          <select id="fCat">
            <option ${r.category==='عادي'?'selected':''}>عادي</option>
            <option ${r.category==='حساسية'?'selected':''}>حساسية</option>
            <option ${r.category==='مشروبات'?'selected':''}>مشروبات</option>
          </select>
        </div>
      </div>

      <!-- قسم الدهون - يظهر حسب نوع التركيبة -->
      <div id="fatsSection" style="padding:14px;background:linear-gradient(135deg,rgba(245,158,11,0.06),rgba(217,119,6,0.04));border:1px solid var(--primary-soft);border-radius:12px;">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
          <span style="font-weight:700;color:var(--primary);">🧈 الدهون / الزيوت</span>
          <span style="font-size:11px;color:var(--text-3);" id="fatsTotalInfo">المثالي: 35%</span>
          <span style="margin-right:auto;background:var(--primary-soft);color:var(--primary);padding:3px 10px;border-radius:6px;font-weight:700;" id="fatsTotal">0%</span>
        </div>
        <div id="fatsFields"></div>
      </div>

      <!-- قسم المحلي -->
      <div style="padding:12px;background:rgba(139,92,246,0.05);border:1px solid rgba(139,92,246,0.15);border-radius:12px;">
        <div style="font-weight:700;color:var(--accent);margin-bottom:8px;">🍯 المحلي</div>
        <div class="row">
          <div>
            <label>نوع المحلي</label>
            <select id="fSweet">
              <option value="stevia_blend" ${r.sweet==='stevia_blend'?'selected':''}>سكر ستيفيا بليند</option>
              <option value="erythritol" ${r.sweet==='erythritol'?'selected':''}>إريثريتول (الحشو الأساسي)</option>
              <option value="normal" ${r.sweet==='normal'?'selected':''}>سكر عادي مطحون</option>
              <option value="date_sugar" ${r.sweet==='date_sugar'?'selected':''}>سكر تمر</option>
              <option value="none" ${r.sweet==='none'?'selected':''}>بدون محلي</option>
            </select>
          </div>
          <div>
            <label>النسبة %</label>
            <input id="fSweetPct" type="number" min="0" max="100" step="0.1" value="${r.sweetPct || 0}">
          </div>
        </div>
        <div style="margin-top:8px;">
          <label>معزز التحلية الملحق (خارج الـ100% — جرامات)</label>
          <select id="fSweetBoost">
            <option value="none" ${recipeSweetenerBoost(r)==='none'?'selected':''}>بدون معزز</option>
            <option value="sucralose" ${recipeSweetenerBoost(r)==='sucralose'?'selected':''}>سكرالوز — 0.1 جم/كجم (10 جم لكل 100 كجم)</option>
            <option value="stevia_pure" ${recipeSweetenerBoost(r)==='stevia_pure'?'selected':''}>ستيفيا بيور — 2.5 جم/كجم (25 جم لكل 10 كجم) بدل السكرالوز</option>
          </select>
        </div>
      </div>

      <!-- باقي المكونات -->
      <div>
        <label>📋 باقي المكونات (كاكاو، مكسرات، ألياف، ألبان، إلخ)</label>
        <div id="ingEditor" class="ing-editor">
          ${ings.map((ing, i) => ingEditRow(ing.name, ing.percentage, ing.cat || '', i)).join('')}
        </div>
        <button type="button" class="btn ghost sm" id="addIngBtn" style="margin-top:8px;">+ مكوّن</button>
      </div>

      <!-- إجمالي عام -->
      <div class="ing-total" id="ingTotal">
        <span>الإجمالي العام (دهون + محلي + باقي المكونات)</span>
        <span class="v" id="ingTotalV">0%</span>
      </div>

      <div><label>ملاحظات</label><textarea id="fNotes">${esc(r.notes || '')}</textarea></div>
    </div>
  `;
}

// رسم حقول الدهون حسب نوع التركيبة
function renderFatFields(r, type) {
  const c = window.__currentRecipeData || r || {};
  let html = '';
  if (type === 'سبريد') {
    html = `
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
        <div><label>زيت سبريد %</label><input class="fat-fld" data-key="spreadOil" type="number" min="0" step="0.1" value="${c.spreadOil || 0}"></div>
        <div><label>زيت جوز هند %</label><input class="fat-fld" data-key="coconut" type="number" min="0" step="0.1" value="${c.coconut || 0}"></div>
        <div><label>زيت أوليين %</label><input class="fat-fld" data-key="olein" type="number" min="0" step="0.1" value="${c.olein || 0}"></div>
      </div>
      <div style="font-size:11px;color:var(--text-3);margin-top:6px;">💡 السبريد: مجموع الزيوت يجب أن يساوي 35% تقريباً</div>
    `;
  } else if (type === 'شوكولاتة') {
    html = `
      <div style="display:grid;grid-template-columns:1fr;gap:8px;">
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer;background:var(--bg-2);padding:8px;border-radius:8px;">
          <input type="checkbox" id="fUsesCocoamas" ${c.usesCocoamas?'checked':''} onchange="onCocoamasToggle()">
          <span>استخدام كوكوماس (يأتي بزبدته الخاصة — لا يحتاج جوز هند)</span>
        </label>
      </div>
      <div id="cocoamasField" style="display:${c.usesCocoamas?'block':'none'};margin-top:8px;">
        <label>نسبة الكوكوماس %</label>
        <input class="fat-fld" data-key="cocoamasPct" type="number" min="0" step="0.1" value="${c.cocoamasPct || 60}">
        <div style="font-size:11px;color:var(--text-3);margin-top:4px;">🍫 الكوكوماس = كاكاو جاهز بزبدته — مثالي 60%</div>
      </div>
      <div id="normalChocFields" style="display:${c.usesCocoamas?'none':'block'};margin-top:8px;">
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
          <div>
            <label>نوع الزبدة</label>
            <select class="fat-fld" data-key="cbutterType">
              <option ${c.cbutterType==='بديل زبدة كاكاو'?'selected':''}>بديل زبدة كاكاو</option>
              <option ${c.cbutterType==='زبدة كاكاو'?'selected':''}>زبدة كاكاو</option>
            </select>
          </div>
          <div><label>نسبة الزبدة %</label><input class="fat-fld" data-key="cbutter" type="number" min="0" step="0.1" value="${c.cbutter || 27}"></div>
          <div><label>زيت جوز هند %</label><input class="fat-fld" data-key="coconutChoc" type="number" min="0" step="0.1" value="${c.coconutChoc || 8}"></div>
        </div>
        <div style="font-size:11px;color:var(--text-3);margin-top:4px;">🍫 الشوكولاتة: زبدة كاكاو + جوز هند = 35% (مثلاً 27% + 8%)</div>
      </div>
    `;
  } else if (type === 'زبدة') {
    html = `
      <div style="display:grid;grid-template-columns:1fr;gap:8px;">
        <div><label>زيت جوز هند %</label><input class="fat-fld" data-key="coconut" type="number" min="0" step="0.1" value="${c.coconut || 0}"></div>
      </div>
      <div style="font-size:11px;color:var(--text-3);margin-top:6px;">🧈 الزبدة: جوز هند + مكسرات (غالباً بدون كاكاو)</div>
    `;
  } else if (type === 'مشروب' || type === 'بودر') {
    html = `<div style="font-size:12px;color:var(--text-3);padding:10px;background:var(--bg-2);border-radius:8px;">🥤 المشروب / البودر لا يحتاج دهون. الملحقات الافتراضية: سيليكا 0.5% (تُضاف تلقائياً).</div>`;
  } else {
    html = `<div style="font-size:12px;color:var(--text-3);">— هذا النوع لا يستلزم حقول دهون محددة. أضف الزيوت يدوياً في "باقي المكونات" إن لزم.</div>`;
  }
  $('#fatsFields').innerHTML = html;
  updateFatsTotal();
}

function onTypeChange() {
  const type = $('#fType').value;
  renderFatFields(window.__currentRecipeData || {}, type);
}

function onCocoamasToggle() {
  const on = $('#fUsesCocoamas').checked;
  $('#cocoamasField').style.display = on ? 'block' : 'none';
  $('#normalChocFields').style.display = on ? 'none' : 'block';
  if (!window.__currentRecipeData) window.__currentRecipeData = {};
  window.__currentRecipeData.usesCocoamas = on;
  updateFatsTotal();
}

function updateFatsTotal() {
  let t = 0;
  $$('#fatsFields .fat-fld').forEach(el => {
    if (el.type === 'number') t += Number(el.value) || 0;
  });
  const el = $('#fatsTotal');
  if (el) {
    el.textContent = fmt(t, 1) + '%';
    el.style.background = Math.abs(t - 35) < 1 ? 'var(--success-soft)' : (t > 35 ? 'var(--danger-soft)' : 'var(--warning-soft)');
    el.style.color = Math.abs(t - 35) < 1 ? 'var(--success)' : (t > 35 ? 'var(--danger)' : 'var(--warning)');
  }
  updateOverallTotal();
}

function updateOverallTotal() {
  let total = 0;
  // الدهون
  $$('#fatsFields .fat-fld').forEach(el => {
    if (el.type === 'number') total += Number(el.value) || 0;
  });
  // المحلي
  total += Number($('#fSweetPct')?.value) || 0;
  // باقي المكونات
  $$('#ingEditor .ing-pct').forEach(i => total += Number(i.value) || 0);
  const el = $('#ingTotalV');
  if (el) {
    el.textContent = fmt(total, 1) + '%';
    $('#ingTotal').className = 'ing-total ' + (Math.abs(total - 100) < 0.5 ? 'ok' : 'warn');
  }
}

function ingEditRow(name, pct, cat, i) {
  const cats = ['كاكاو','زيوت ودهون','مكسرات','ألياف','ألبان','محليات','مستحلب','جوز هند','نشويات','أخرى'];
  // لو مفيش تصنيف محفوظ صنّف تلقائياً من الاسم بدل ما يقع على أول اختيار غلط
  if (!cats.includes(cat)) cat = classifyIngName(name);
  if (!cats.includes(cat)) cat = 'أخرى';
  return `<div class="ing-edit-row" data-i="${i}" style="grid-template-columns:1fr 120px 90px 36px;">
    <input class="ing-name" list="matList" value="${esc(name)}" placeholder="اسم المكوّن (اختار من القائمة أو اكتب)">
    <select class="ing-cat">${cats.map(c => `<option ${cat===c?'selected':''}>${c}</option>`).join('')}</select>
    <input class="ing-pct" type="number" value="${pct}" min="0" max="100" step="0.1" placeholder="%">
    <button class="btn danger sm ing-del">✕</button>
  </div>`;
}
function bindIngEditor() {
  const editor = $('#ingEditor');
  editor.addEventListener('input', updateOverallTotal);
  editor.addEventListener('click', (e) => {
    if (e.target.closest('.ing-del')) {
      e.target.closest('.ing-edit-row').remove();
      updateOverallTotal();
    }
  });
  $('#addIngBtn').addEventListener('click', () => {
    editor.insertAdjacentHTML('beforeend', ingEditRow('', 0, 'أخرى', editor.children.length));
    updateOverallTotal();
  });
  // ربط حقول الدهون والمحلي
  document.addEventListener('input', (e) => {
    if (e.target.closest('#fatsFields') || e.target.id === 'fSweetPct') updateFatsTotal();
  });
  // رسم حقول الدهون أول مرة
  renderFatFields(window.__currentRecipeData || {}, $('#fType').value);
}

function readRecipeForm() {
  const code = $('#fCode').value.trim();
  const name = $('#fName').value.trim();
  if (!code || !name) { toast('الكود والاسم مطلوبين', 'warning'); return null; }
  const type = $('#fType').value;
  const ings = $$('.ing-edit-row').map(row => ({
    name: $('.ing-name', row).value.trim(),
    cat: $('.ing-cat', row) ? $('.ing-cat', row).value : 'أخرى',
    percentage: Number($('.ing-pct', row).value) || 0,
  })).filter(i => i.name);
  // قراءة حقول الدهون
  const fats = {};
  $$('#fatsFields .fat-fld').forEach(el => {
    const k = el.dataset.key;
    fats[k] = el.type === 'number' ? (Number(el.value) || 0) : el.value;
  });
  const usesCocoamasEl = $('#fUsesCocoamas');
  if (usesCocoamasEl) fats.usesCocoamas = usesCocoamasEl.checked;
  return {
    code, name, type,
    category: $('#fCat').value,
    unit: $('#fUnit').value.trim() || 'كجم',
    sweet: $('#fSweet').value,
    sweetPct: Number($('#fSweetPct').value) || 0,
    ...($('#fSweetBoost') ? { sweetenerBoost: $('#fSweetBoost').value } : {}),
    coconut: fats.coconut || 0,
    spreadOil: fats.spreadOil || 0,
    olein: fats.olein || 0,
    cbutter: fats.cbutter || 0,
    cbutterType: fats.cbutterType || 'بديل زبدة كاكاو',
    coconutChoc: fats.coconutChoc || 0,
    usesCocoamas: fats.usesCocoamas || false,
    cocoamasPct: fats.cocoamasPct || 0,
    ingredients: ings,
    notes: $('#fNotes').value.trim(),
  };
}

window.editRecipe = (id) => {
  if (typeof requireDo === 'function' && !requireDo('recipe.edit')) return;
  const r = STATE.recipes.recipes.find(x => x.id === id);
  if (!r) return;
  window.__currentRecipeData = JSON.parse(JSON.stringify(r));
  openModal('تعديل الريسيبي', recipeFormHTML(r), async () => {
    if (typeof requireDo === 'function' && !requireDo('recipe.edit')) return false;
    const data = readRecipeForm();
    if (!data) return false;
    const before = _deepCloneCfp(r);
    try { stampBaseRecipeIds(data.ingredients || [], r.id); } catch (e) {}
    Object.assign(r, data, { updated_at: nowISO() });
    bumpRecipeRevision(r);
    const _ok = await saveRecipes();
    if (_ok === false) {
      Object.keys(r).forEach(k => { delete r[k]; });
      Object.assign(r, before);
      toast('❌ فشل حفظ تعديل الريسيبي — لم يتغير شيء في البيانات. جرّب تاني.', 'danger');
      return false;
    }
    await auditDiff('recipe.edit', 'تعديل التركيبة ' + (r.code || '') + ' (' + (r.name || '') + ') — إصدار جديد v' + r.revision + ' (بانتظار الاعتماد)', before, r, { code: r.code, revision: r.revision });
    renderAll();
    toast('تم حفظ التعديلات — إصدار v' + r.revision + ' مسودة لحد الاعتماد', 'success');
  });
  bindIngEditor();
};

$('#newRecipeBtn').addEventListener('click', () => {
  if (typeof requireDo === 'function' && !requireDo('recipe.create')) return;
  window.__currentRecipeData = null;
  openModal('ريسيبي جديد', recipeFormHTML(), async () => {
    if (typeof requireDo === 'function' && !requireDo('recipe.create')) return false;
    const data = readRecipeForm();
    if (!data) return false;
    const nextId = `rec_${String(STATE.recipes.recipes.length + 1).padStart(4, '0')}`;
    try { stampBaseRecipeIds(data.ingredients || [], nextId); } catch (e) {}
    const _u = currentUser();
    const _newRec = {
      id: nextId, ...data,
      created_at: nowISO(), updated_at: nowISO(),
      revision: 1, approvalStatus: 'draft', approvedBy: '', approvedAt: '',
      createdById: STATE.currentUserId || '', createdBy: _u ? _u.name : '',
    };
    STATE.recipes.recipes.push(_newRec);
    const _ok = await saveRecipes();
    if (_ok === false) {
      STATE.recipes.recipes = STATE.recipes.recipes.filter(x => x.id !== nextId);
      toast('❌ فشل إضافة الريسيبي — لم يُحفظ شيء. جرّب تاني.', 'danger');
      return false;
    }
    await auditDiff('recipe.create', 'إنشاء التركيبة ' + (_newRec.code || '') + ' (' + (_newRec.name || '') + ') إصدار v1 — مسودة', {}, _newRec, { code: _newRec.code, revision: 1 });
    renderAll();
    toast('تم إضافة الريسيبي (مسودة v1 — اعتمده من الكارت)', 'success');
  });
  bindIngEditor();
});

window.duplicateRecipe = async (id) => {
  if (typeof requireDo === 'function' && !requireDo('recipe.create')) return;
  const r = STATE.recipes.recipes.find(x => x.id === id);
  if (!r) return;
  const copy = JSON.parse(JSON.stringify(r));
  copy.id = `rec_${String(STATE.recipes.recipes.length + 1).padStart(4, '0')}`;
  copy.code = r.code + '_2';
  copy.name = r.name + ' (نسخة)';
  copy.created_at = copy.updated_at = nowISO();
  copy.revision = 1; copy.approvalStatus = 'draft'; copy.approvedBy = ''; copy.approvedAt = '';
  STATE.recipes.recipes.push(copy);
  const _ok = await saveRecipes();
  if (_ok === false) { STATE.recipes.recipes = STATE.recipes.recipes.filter(x => x.id !== copy.id); toast('❌ فشل نسخ الريسيبي. جرّب تاني.', 'danger'); return; }
  await auditDiff('recipe.create', 'نسخ التركيبة ' + (r.code || '') + ' إلى ' + copy.code + ' (' + copy.name + ') إصدار v1 — مسودة', {}, copy, { code: copy.code, revision: 1, fromCode: r.code });
  renderAll();
  toast('تم نسخ الريسيبي', 'success');
};

window.deleteRecipe = async (id) => {
  if (typeof requireDo === 'function' && !requireDo('recipe.delete')) return;
  const r = STATE.recipes.recipes.find(x => x.id === id);
  if (!r) return;
  if (!confirm(`تأكيد حذف الريسيبي "${r.name}" (${r.code || ''} إصدار v${Number(r.revision) || 1})؟`)) return;
  const _beforeDel = _deepCloneCfp(r);
  STATE.recipes.recipes = STATE.recipes.recipes.filter(x => x.id !== id);
  if (STATE.currentRecipeId === id) {
    STATE.currentRecipeId = null;
    STATE.session.last_recipe = null;
    $('#recDetail').innerHTML = `<div class="welcome"><div class="big-logo">🍫</div><h2>اختار ريسيبي</h2></div>`;
  }
  await saveRecipes();
  await auditDiff('recipe.delete', 'حذف التركيبة ' + (_beforeDel.code || '') + ' (' + (_beforeDel.name || '') + ') إصدار v' + (Number(_beforeDel.revision) || 1), _beforeDel, {}, { code: _beforeDel.code });
  renderAll();
  toast('تم الحذف', 'success');
};

// ============== ORDERS ==============
function generateLOT(date) {
  // L + YYMMDD + -001 (per day counter)
  const d = new Date(date || new Date());
  const stamp = `L${String(d.getFullYear()).slice(2)}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
  const sameDay = (STATE.orders.orders || []).filter(o => (o.lot || '').startsWith(stamp));
  return `${stamp}-${String(sameDay.length + 1).padStart(3, '0')}`;
}
function generateBatch() {
  const max = (STATE.orders.orders || []).reduce((m, o) => {
    const n = parseInt((o.batch || '').replace(/\D/g, ''), 10);
    return isNaN(n) ? m : Math.max(m, n);
  }, 0);
  return 'B' + String(max + 1).padStart(3, '0');
}
function addMonths(dateStr, n) {
  const d = new Date(dateStr || new Date());
  d.setMonth(d.getMonth() + n);
  return d.toISOString().slice(0,10);
}

function orderFormHTML(o, defaultRecipeId) {
  const today = new Date().toISOString().slice(0,10);
  o = o || {
    date: today,
    recipe_id: defaultRecipeId || '',
    quantity: 50,
    operator: '',
    qa_operator: '',
    status: 'قيد التنفيذ',
    notes: '',
    lot: generateLOT(today),
    batch: generateBatch(),
    exp: addMonths(today, 12),  // الشوكولاتة: سنة كاملة من تاريخ الصب
    conching_date: '',
    start_time: '',
    end_time: '',
  };
  if (!o.lot) o.lot = generateLOT(o.date);
  if (!o.batch) o.batch = generateBatch();
  if (!o.exp) o.exp = addMonths(o.date, 12);
  return `
    <div class="form-grid">
      <div class="row">
        <div><label>📅 تاريخ الصب (الإنتاج)</label><input type="date" id="fDate" value="${esc(o.date)}"></div>
        <div><label>📊 الحالة</label><select id="fStatus">
          <option ${o.status==='قيد التنفيذ'?'selected':''}>قيد التنفيذ</option>
          <option ${o.status==='منجز'?'selected':''}>منجز</option>
          <option ${o.status==='ملغي'?'selected':''}>ملغي</option>
        </select></div>
      </div>
      <div><label>🍫 الريسيبي</label>
        <select id="fRecipe">
          ${STATE.recipes.recipes.map(r => `<option value="${r.id}" ${r.id===o.recipe_id?'selected':''}>${esc(r.code)} - ${esc(r.name)}</option>`).join('')}
        </select>
      </div>
      <div class="row">
        <div><label>⚖️ الكمية</label><input type="number" id="fQty" value="${o.quantity}" min="0" step="0.1"></div>
        <div><label>👤 المسؤول</label><input id="fOp" value="${esc(o.operator || '')}" placeholder="اسم المسؤول"></div>
      </div>
      <div class="row">
        <div><label>🛡 مسؤول الجودة (QA)</label><input id="fQa" value="${esc(o.qa_operator || '')}" placeholder="اسم مسؤول الجودة"></div>
        <div><label>🌀 تاريخ الكونش (اختياري)</label><input type="date" id="fConching" value="${esc(o.conching_date || '')}"></div>
      </div>
      <div class="row">
        <div><label>▶ وقت بدء الإنتاج</label><input type="time" id="fStartT" value="${esc(o.start_time || '')}"></div>
        <div><label>⏹ وقت انتهاء الإنتاج</label><input type="time" id="fEndT" value="${esc(o.end_time || '')}"></div>
      </div>
      <div class="row">
        <div><label>🏷️ رقم اللوط (LOT)</label><input id="fLot" value="${esc(o.lot)}" placeholder="L260519-001"></div>
        <div><label>📦 رقم الباتش (BATCH)</label><input id="fBatch" value="${esc(o.batch)}" placeholder="B001"></div>
      </div>
      <div><label>⏰ تاريخ الصلاحية (EXP) — تلقائي: سنة من تاريخ الصب</label><input type="date" id="fExp" value="${esc(o.exp)}"></div>

      <div style="margin-top:8px;padding:12px;background:var(--bg-2);border-radius:10px;border:1px solid var(--border);">
        <div style="font-weight:700;color:var(--primary);margin-bottom:8px;font-size:13px;">👷 فريق الإنتاج — 7 مراحل (للمتابعة والإنتاجية)</div>
        <div class="row">
          <div><label>🧪 صنع الباتش</label><input id="fProdMaker" value="${esc(o.prod_maker || '')}" placeholder="الاسم - الكود"></div>
          <div><label>🥫 الصبّ</label><input id="fProdPourer" value="${esc(o.prod_pourer || '')}" placeholder="الاسم - الكود"></div>
        </div>
        <div class="row" style="margin-top:8px;">
          <div><label>⚖️ الوزن</label><input id="fProdWeigher" value="${esc(o.prod_weigher || '')}" placeholder="الاسم - الكود"></div>
          <div><label>🧽 مسح البرطمان</label><input id="fProdWiper" value="${esc(o.prod_wiper || '')}" placeholder="الاسم - الكود"></div>
        </div>
        <div class="row" style="margin-top:8px;">
          <div><label>🏷️ استيكر الغطا</label><input id="fProdTopLabel" value="${esc(o.prod_top_labeler || '')}" placeholder="الاسم - الكود"></div>
          <div><label>🏷️ استيكر جانبي</label><input id="fProdSideLabel" value="${esc(o.prod_side_labeler || '')}" placeholder="الاسم - الكود"></div>
        </div>
        <div class="row" style="margin-top:8px;">
          <div><label>✅ المراجعة النهائية</label><input id="fProdReviewer" value="${esc(o.prod_reviewer || '')}" placeholder="الاسم - الكود"></div>
          <div></div>
        </div>
      </div>

      <div id="fSubsBox" style="margin-top:8px;padding:12px;background:var(--bg-2);border-radius:10px;border:1px solid var(--border);"></div>

      <div><label>ملاحظات</label><textarea id="fNotes">${esc(o.notes || '')}</textarea></div>
      <div style="margin-top:8px;padding:11px;border-radius:10px;background:rgba(245,158,11,0.10);border:1.5px solid #D97706;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
          <label style="margin:0;color:#92400E;font-weight:900;">⚗️ الموضوع فعليًا في الكونش (الريسيبي الأساسية ثابتة)</label>
          ${o.id ? `<button type="button" class="btn warning sm" onclick="closeModal();setTimeout(()=>openConcheEditor('${o.id}'),120);">⚗️ فتح محرر الكونش التفاعلي</button>` : '<span style="font-size:10.5px;color:var(--text-3);">بعد الحفظ افتح محرر الكونش لتعديل الأوزان الفعلية</span>'}
        </div>
        <textarea id="fKonshActual" placeholder="اكتب فقط اللي اتحط فعليًا واختلف عن التركيبة (أو استخدم محرر الكونش التفاعلي)">${esc(o.konshActual || '')}</textarea>
      </div>
    </div>
  `;
}

function _calcDuration(start, end) {
  if (!start || !end) return '';
  try {
    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    let diff = (eh * 60 + em) - (sh * 60 + sm);
    if (diff < 0) diff += 24 * 60;
    return `${Math.floor(diff/60)}س ${diff%60}د`;
  } catch (e) { return ''; }
}

function readOrderForm(r) {
  const startT = $('#fStartT') ? $('#fStartT').value : '';
  const endT = $('#fEndT') ? $('#fEndT').value : '';
  return {
    date: $('#fDate').value,
    molding_date: $('#fDate').value,  // تاريخ الصب = تاريخ الإنتاج
    conching_date: $('#fConching') ? $('#fConching').value : '',
    start_time: startT,
    end_time: endT,
    duration: _calcDuration(startT, endT),
    recipe_id: r.id,
    recipe_name: r.name,
    code: r.code,
    quantity: Number($('#fQty').value) || 0,
    unit: r.unit || 'كجم',
    operator: $('#fOp').value.trim(),
    qa_operator: $('#fQa') ? $('#fQa').value.trim() : '',
    status: $('#fStatus').value,
    lot: $('#fLot').value.trim(),
    batch: $('#fBatch').value.trim(),
    exp: $('#fExp').value,
    notes: $('#fNotes').value.trim(),
    konshActual: $('#fKonshActual') ? $('#fKonshActual').value.trim() : '',
    prod_maker: $('#fProdMaker') ? $('#fProdMaker').value.trim() : '',
    prod_pourer: $('#fProdPourer') ? $('#fProdPourer').value.trim() : '',
    prod_weigher: $('#fProdWeigher') ? $('#fProdWeigher').value.trim() : '',
    prod_wiper: $('#fProdWiper') ? $('#fProdWiper').value.trim() : '',
    prod_top_labeler: $('#fProdTopLabel') ? $('#fProdTopLabel').value.trim() : '',
    prod_side_labeler: $('#fProdSideLabel') ? $('#fProdSideLabel').value.trim() : '',
    prod_reviewer: $('#fProdReviewer') ? $('#fProdReviewer').value.trim() : '',
    subs: readSubsFromForm(),
  };
}

// تحديث تلقائي للـ EXP لما يتغير تاريخ الصب (سنة كاملة)
document.addEventListener('input', (e) => {
  if (e.target && e.target.id === 'fDate') {
    const expEl = document.getElementById('fExp');
    if (expEl && e.target.value) {
      expEl.value = addMonths(e.target.value, 12);
    }
  }
});

$('#newOrderBtn').addEventListener('click', () => {
  if (typeof requireDo === 'function' && !requireDo('order.create')) return;
  if (!STATE.recipes.recipes.length) { toast('أضف ريسيبي الأول', 'warning'); return; }
  openModal('أمر إنتاج جديد', orderFormHTML(), async () => {
    const rid = $('#fRecipe').value;
    const r = STATE.recipes.recipes.find(x => x.id === rid);
    if (!r) return false;
    const o = {
      id: uid(),
      number: STATE.orders.next_number || 1,
      ...readOrderForm(r),
      created_at: nowISO(),
      updated_at: nowISO(),
    };
    if (!confirmOrderStock(o)) return false;
    if (typeof checkOrderUnmapped === 'function' && !checkOrderUnmapped(o)) return false;
    STATE.orders.orders.push(o);
    STATE.orders.next_number = (STATE.orders.next_number || 1) + 1;
    const _okO = await saveOrders();
    if (_okO === false) { STATE.orders.orders = STATE.orders.orders.filter(x => x.id !== o.id); STATE.orders.next_number = Math.max(1, (STATE.orders.next_number || 2) - 1); toast('❌ فشل حفظ أمر الإنتاج. جرّب تاني.', 'danger'); return false; }
    await auditDiff('order.create', 'إنشاء أمر إنتاج #' + o.number + ' (' + (o.code || '') + ') كمية ' + o.quantity + ' ' + (o.unit || ''), {}, o, { number: o.number, code: o.code });
    renderAll();
    toast('تم إضافة أمر الإنتاج', 'success');
  });
  initSubsBox(null);
});

window.newOrderFor = (rid) => {
  if (typeof requireDo === 'function' && !requireDo('order.create')) return;
  if (!STATE.recipes.recipes.length) return;
  openModal('أمر إنتاج جديد', orderFormHTML(null, rid), async () => {
    const r = STATE.recipes.recipes.find(x => x.id === $('#fRecipe').value);
    if (!r) return false;
    const o = {
      id: uid(),
      number: STATE.orders.next_number || 1,
      ...readOrderForm(r),
      created_at: nowISO(),
      updated_at: nowISO(),
    };
    if (!confirmOrderStock(o)) return false;
    if (typeof checkOrderUnmapped === 'function' && !checkOrderUnmapped(o)) return false;
    STATE.orders.orders.push(o);
    STATE.orders.next_number = (STATE.orders.next_number || 1) + 1;
    await saveOrders();
    $$('.tab').forEach(x => x.classList.toggle('active', x.dataset.tab === 'orders'));
    $$('.tab-panel').forEach(p => p.classList.toggle('active', p.dataset.panel === 'orders'));
    renderAll();
    toast('تم إنشاء أمر إنتاج رقم #' + o.number, 'success');
  });
  initSubsBox(null);
};

window.editOrder = (id) => {
  if (typeof requireDo === 'function' && !requireDo('order.edit')) return;
  const o = STATE.orders.orders.find(x => x.id === id);
  if (!o) return;
  openModal(`تعديل أمر إنتاج #${o.number}`, orderFormHTML(o), async () => {
    if (typeof requireDo === 'function' && !requireDo('order.edit')) return false;
    const r = STATE.recipes.recipes.find(x => x.id === $('#fRecipe').value);
    if (!r) return false;
    const before = _deepCloneCfp(o);
    const draft = Object.assign({}, o, readOrderForm(r));
    if (!confirmOrderStock(draft)) return false;
    if (typeof checkOrderUnmapped === 'function' && !checkOrderUnmapped(draft)) return false;
    Object.assign(o, readOrderForm(r), { updated_at: nowISO() });
    const _okEO = await saveOrders();
    if (_okEO === false) { Object.keys(o).forEach(k => { delete o[k]; }); Object.assign(o, before); toast('❌ فشل حفظ تعديل الأمر — لم يتغير شيء. جرّب تاني.', 'danger'); return false; }
    await auditDiff('order.edit', 'تعديل أمر إنتاج #' + o.number + ' (' + (o.code || '') + ')', before, o, { number: o.number, code: o.code });
    renderAll();
    toast('تم حفظ التعديلات', 'success');
  });
  initSubsBox(o);
};

window.setOrderStatus = async (id, status) => {
  if (typeof requireDo === 'function' && !requireDo('order.execute')) return;
  const o = STATE.orders.orders.find(x => x.id === id);
  if (!o) return;
  const prev = o.status;
  const _beforeSt = _deepCloneCfp(o);
  o.status = status;
  o.updated_at = nowISO();
  await saveOrders();
  if (typeof auditDiff === 'function') await auditDiff('order.status', 'أمر #' + o.number + ': ' + prev + ' ← ' + status, _beforeSt, o, { number: o.number });
  else if (typeof auditLog === 'function') await auditLog('order.status', 'أمر #' + o.number + ': ' + prev + ' ← ' + status);
  renderAll();
  toast(`تم تحديث الحالة: ${status}`, 'success');
  if (status === 'منجز' && prev !== 'منجز' && !o.execution_batch_id) {
    setTimeout(() => { try { askStockLink({ order: o }); } catch (e) {} }, 400);
  }
};

window.deleteOrder = async (id) => {
  if (typeof requireDo === 'function' && !requireDo('order.edit')) return;
  const o = (STATE.orders.orders || []).find(x => x.id === id);
  if (!confirm('تأكيد حذف الأمر' + (o ? ' #' + o.number : '') + '؟')) return;
  const _beforeOD = o ? _deepCloneCfp(o) : {};
  STATE.orders.orders = STATE.orders.orders.filter(x => x.id !== id);
  await saveOrders();
  if (typeof auditDiff === 'function') await auditDiff('order.delete', 'حذف أمر #' + (o ? o.number : id) + ' (' + ((_beforeOD || {}).code || '') + ')', _beforeOD, {}, { number: (o ? o.number : null) });
  else if (typeof auditLog === 'function') await auditLog('order.delete', 'حذف أمر #' + (o ? o.number : id));
  renderAll();
  toast('تم الحذف', 'success');
};
