// ===== MODULE 03_flex_consumption.js — مرونة الخامات البديلة وحساب الاستهلاك والملحقات =====
// ============== مرونة الخامات v6 (2026-09-16) ==============
// مجموعات البدائل: أي خامة ممكن تتبدل بخامة من نفس المجموعة (الإعداد محفوظ في inventory.json → families)
const DEFAULT_FAMILIES = [
  { name: 'الكاكاو',  members: ['كاكاو هولندي', 'كاكاو اسباني', 'كاكاو فاتح هولندي'] },
  { name: 'السكر والمحليات', members: ['سكر ابيض', 'ايرثيرتول', 'سكر ستيفيا', 'سكر تمر', 'ايزومالت', 'سربيتول'] },
  { name: 'الزيوت',   members: ['جوز هند', 'زيت اسبريد', 'زيت اولين'] },
  { name: 'الدهون',   members: ['بديل (بديل زبدة كاكاو)', 'زبده كاكاو مكافى', 'زبدة كاكاو طبيعي', 'شورتنج'] },
  { name: 'الألبان',  members: ['لبن', 'لبن فونترا', 'شرش'] },
];
// الاسم اللي يتكتب في التركيبة لما نختار خامة من المخزون (عشان قواعد التصنيع تفضل شغالة)
const RECIPE_NAME_FOR_MATERIAL = {
  'جوز هند': 'زيت جوز هند',
  'زيت اسبريد': 'زيت سبريد',
  'زيت اولين': 'زيت اوليين',
  'بديل (بديل زبدة كاكاو)': 'بديل زبدة كاكاو',
  'زبده كاكاو مكافى': 'زبدة كاكاو مكافئ',
  'سكر ابيض': 'سكر عادي',
  'ايرثيرتول': 'اريثريتول',
  'سكر ستيفيا': 'سكر ستيفيا بليند',
  'بولي (بولي ديكستروز)': 'بولي ديكستروز',
};
const SUB_MARK = ' 🔁';
function recipeNameForMaterial(m) { return RECIPE_NAME_FOR_MATERIAL[m] || m; }
function getFamilies() {
  const f = STATE.inventory && Array.isArray(STATE.inventory.families) ? STATE.inventory.families : null;
  return (f && f.length) ? f : DEFAULT_FAMILIES;
}
function familyOfMaterial(mat) {
  if (!mat) return null;
  return getFamilies().find(f => (f.members || []).includes(mat)) || null;
}
function inventoryMaterialNames() {
  return ((STATE.inventory && STATE.inventory.materials) || []).map(m => m.name);
}
// نوع التركيبة: شوكولاتة فعلاً (مش سبريد ومش قهوة بيور)
function isChocolateRecipe(r) {
  if (!r) return false;
  const n = r.name || '';
  if (/سبريد/.test(n) || (r.type || '') === 'سبريد') return false;
  return (r.type || '') === 'شوكولاتة' || /شوكولا/.test(n);
}
function isSpreadKind(r) {
  if (!r) return false;
  return (r.type || '') === 'سبريد' || /سبريد/.test(r.name || '');
}
// الحساسية والخالي من اللبن → ليثيسين دوار الشمس
function isAllergyCategory(r) {
  return /حساسي|خالي/.test((r && r.category) || '');
}
// تطبيق بدائل أمر الإنتاج على نسخة من التركيبة (التركيبة الأصلية مبتتغيرش)
// النسخة بتكون «مفرودة»: الدهون والمحلي المتسجلين في خانات منفصلة بيبقوا مكونات عادية عشان يتخصموا ويتبدلوا
function applySubs(r, subs) {
  if (!r) return r;
  subs = subs || {};
  const hasFields = (r.coconut > 0 || r.spreadOil > 0 || r.olein > 0 || r.cbutter > 0 || r.coconutChoc > 0 ||
                     r.sweetPct > 0 || r.boosterPct > 0 || (r.usesCocoamas && r.cocoamasPct > 0) || (r.emuls || []).length);
  if (!hasFields && !Object.keys(subs).length) return r;
  const flat = collectAllIngredients(r).map(i => ({ name: i.name, cat: i.cat || '', percentage: Number(i.percentage) || 0 }));
  const list = flat.map(i => {
    const mat = subs[i.name];
    if (!mat) return i;
    return Object.assign({}, i, { name: recipeNameForMaterial(mat) + SUB_MARK, _mat: mat, _orig: i.name });
  });
  const c = Object.assign({}, r, {
    ingredients: list, coconut: 0, spreadOil: 0, olein: 0, cbutter: 0, coconutChoc: 0,
    sweetPct: 0, boosterPct: 0, usesCocoamas: false, cocoamasPct: 0, emuls: [],
  });
  delete c.ings;
  return c;
}
function applyOrderOverrides(r, o) {
  if (!r || !o) return r;
  const ov = (o.actualOverrides && typeof o.actualOverrides === 'object') ? o.actualOverrides : {};
  const extras = Array.isArray(o.actualExtras) ? o.actualExtras.filter(x => x && String(x.name || '').trim() && Number(x.kg) > 0) : [];
  const qty = Number(o.quantity) || 0;
  if (qty <= 0 || (!Object.keys(ov).length && !extras.length)) return r;
  const baseList = (r.ings || r.ingredients || []).map(i => Object.assign({}, i));
  const list = baseList.map(i => {
    const nm = String(i.name || i.n || '').trim();
    const origKey = i._orig ? String(i._orig).trim() : '';
    const matchKey = Object.prototype.hasOwnProperty.call(ov, nm) ? nm : (origKey && Object.prototype.hasOwnProperty.call(ov, origKey) ? origKey : null);
    if (matchKey !== null) {
      const actualKg = Math.max(0, Number(ov[matchKey]) || 0);
      const stdPct = Number(i.percentage ?? i.pct) || 0;
      const stdKg = stdPct / 100 * qty;
      return Object.assign({}, i, {
        percentage: +(actualKg / qty * 100).toFixed(6),
        _stdPct: stdPct,
        _overrideStdKg: stdKg,
        _overrideActualKg: actualKg
      });
    }
    return i;
  });
  extras.forEach(ex => {
    const exName = String(ex.name || '').trim();
    const exKg = Math.max(0, Number(ex.kg) || 0);
    if (!exName || exKg <= 0) return;
    list.push({
      name: exName,
      cat: ex.cat || '',
      percentage: +(exKg / qty * 100).toFixed(6),
      _extra: true,
      _extraNote: ex.note || '',
      _stdPct: 0,
      _overrideStdKg: 0,
      _overrideActualKg: exKg
    });
  });
  return Object.assign({}, r, { ingredients: list, _additiveOverrides: Object.assign({}, ov) });
}
function orderHasActualChanges(o) {
  if (!o) return false;
  if (o.actualOverrides && Object.keys(o.actualOverrides).length > 0) return true;
  if (Array.isArray(o.actualExtras) && o.actualExtras.some(x => x && String(x.name || '').trim() && Number(x.kg) > 0)) return true;
  if (o.subs && Object.keys(o.subs).length > 0) return true;
  if (String(o.konshActual || '').trim()) return true;
  return false;
}
function orderBaseRecipe(o) {
  if (!o) return null;
  return STATE.recipes.recipes.find(x => x.id === o.recipe_id) || null;
}
function orderRecipe(o) {
  if (!o) return null;
  const r = STATE.recipes.recipes.find(x => x.id === o.recipe_id);
  return r ? applyOrderOverrides(applySubs(r, o.subs), o) : null;
}
// الخامة اللي المكوّن بيسحب منها — المحلي بيتحسب زي ما هو مكتوب بالظبط من غير استبدال
function ingredientMaterial(r, ing) {
  const name = (ing.n || ing.name || '').trim();
  return ing._mat || normalizeMaterialName(name);
}
// الملحقات اللي بتتخصم من المخزون (بس اللي ليها خامة متسجلة في الجرد)
function additivesConsumption(r, qty) {
  const out = {};
  const names = new Set(inventoryMaterialNames());
  (STATE.recipes.additives || []).forEach(a => {
    if (!additiveApplies(a, r)) return;
    const mat = normalizeMaterialName(a.name);
    if (!mat || !names.has(mat)) return;
    const amt = a.unit === '%' ? (Number(a.value) / 100) * qty
              : a.unit === 'جرام/كجم' ? (Number(a.value) * qty) / 1000 : 0;
    if (amt > 0) out[mat] = (out[mat] || 0) + amt;
  });
  return out;
}
// مقارنة استهلاك أمر بالمتاح → قائمة النواقص
function orderShortages(order) {
  const st = computeInventoryStatus(order.id);
  const map = {}; st.materials.forEach(m => map[m.name] = m);
  const cons = calcOrderConsumption(order);
  const short = [], unknown = [];
  Object.keys(cons).forEach(k => {
    if (k.startsWith('❓')) { unknown.push({ name: k.replace('❓ ', ''), need: cons[k] }); return; }
    const avail = map[k] ? map[k].remaining : 0;
    if (cons[k] > avail + 1e-9) short.push({ name: k, need: cons[k], avail: avail });
  });
  return { short, unknown, cons, map };
}

// حساب استهلاك أمر إنتاج واحد للخامات (مع تطبيق قواعد التصنيع)
function calcOrderConsumption(order, _seen) {
  const _isTop = !_seen;
  const r = applyOrderOverrides(applySubs(STATE.recipes.recipes.find(x => x.id === order.recipe_id), order.subs), order);
  if (!r) return {};
  const qty = Number(order.quantity) || 0;
  if (qty <= 0) return {};

  _seen = _seen || new Set();
  if (_seen.has(r.id)) return {}; // منع الحلقات اللانهائية
  _seen.add(r.id);

  const consumption = {};
  const ings = (r.ings || r.ingredients || []);
  const isSpread = isSpreadRecipe(r);
  const isDarkAllergy = isDarkOrAllergy(r);

  ings.forEach(ing => {
    const name = (ing.n || ing.name || '').trim();
    const pct = Number(ing.pct ?? ing.percentage) || 0;
    let kg = (ing._overrideActualKg !== undefined) ? Number(ing._overrideActualKg) : (pct / 100) * qty;
    if (!(kg > 0)) return;

    // 1) فحص هل هذه الإضافية مصنوعة من ريسيبي آخر (مثل سبريد كابيتشينو 90% سبريد شوكولا بيضاء)
    const baseRecipe = (typeof resolveBaseRecipe === 'function') ? resolveBaseRecipe(ing, r) : STATE.recipes.recipes.find(x => x.id !== r.id && (x.name === name || x.code === name));
    if (baseRecipe) {
      const subConsumption = calcOrderConsumption(
        { recipe_id: baseRecipe.id, quantity: kg }, _seen
      );
      Object.keys(subConsumption).forEach(m => {
        consumption[m] = (consumption[m] || 0) + subConsumption[m];
      });
      return;
    }

    // المحلي بيتحسب زي ما هو مكتوب في التركيبة بالظبط (بليند أو إريثريتول عند نسبة السكر) —
    // معزز التحلية (سكرالوز/بيور) بييجي من الملحقات حسب sweetenerBoost، من غير تقسيم ولا استبدال
    let material = ing._mat || normalizeMaterialName(name);
    if (!ing._mat && name === 'ليثيسين') material = getEmulsifierName(r).replace('الصويا', 'صويا');

    // خامة ليها اسم معروف بس مش متسجلة في الجرد → تنبيه «غير معرفة» بدل «نفذت»
    if (material && STATE.inventory && !inventoryMaterialNames().includes(material)) material = null;
    if (material) {
      consumption[material] = (consumption[material] || 0) + kg;
    } else {
      // مكوّن غير معرف في المخزون - نضيفه باسم خاص للتنبيه
      const unmappedKey = `❓ ${name}`;
      consumption[unmappedKey] = (consumption[unmappedKey] || 0) + kg;
    }
  });

  // الملحقات (ليثيسين / PGPR / هيمونة ...) بتتخصم لو ليها خامة في الجرد — مع احترام تعديل الكونش الفعلي
  if (!recipeHasBase(r)) {
    const addOv = r._additiveOverrides || {};
    const addC = additivesConsumption(r, qty);
    Object.keys(addC).forEach(m => {
      let amt = addC[m];
      if (Object.prototype.hasOwnProperty.call(addOv, m)) amt = Math.max(0, Number(addOv[m]) || 0);
      else {
        const hitKey = Object.keys(addOv).find(k => normalizeMaterialName(k) === m);
        if (hitKey !== undefined) amt = Math.max(0, Number(addOv[hitKey]) || 0);
      }
      if (amt > 0) consumption[m] = (consumption[m] || 0) + amt;
    });
  }
  return consumption;
}

// حساب حالة المخزون الحالية (المتبقي + المستهلك + التفاصيل)
function computeInventoryStatus(excludeOrderId) {
  const inv = STATE.inventory || DEFAULT_INVENTORY;
  const snapshotDate = inv.snapshot_date;
  const materials = (inv.materials || []).map(m => ({
    name: m.name, initial: Number(m.initial) || 0, consumed: 0,
    remaining: Number(m.initial) || 0, unit: m.unit || 'كجم',
    note: m.note || '', orders: [], isUnmapped: false,
    price: Number(m.price) || 0, movementNet: 0, receipts: 0, adjustments: 0, waste: 0, returns: 0,
  }));
  const map = {};
  materials.forEach(m => map[m.name] = m);

  // حركات المخزون PRO (استلام/تسوية/هالك/مرتجع) — تُضاف للجرد الأساسي لو تاريخها >= تاريخ الجرد
  const proMovements = ((typeof STATE !== 'undefined' && STATE.proDb && STATE.proDb.movements) || [])
    .filter(mv => ['receipt', 'adjustment', 'waste', 'return', 'correction'].includes(mv.type) && (mv.date || '') >= (snapshotDate || ''));
  proMovements.forEach(mv => {
    const matName = mv.material;
    if (!matName) return;
    if (!map[matName]) {
      materials.push({ name: matName, initial: 0, consumed: 0, remaining: 0, unit: mv.unit || 'كجم', note: '', orders: [], isUnmapped: false, price: Number(mv.price) || 0, movementNet: 0, receipts: 0, adjustments: 0, waste: 0, returns: 0 });
      map[matName] = materials[materials.length - 1];
    }
    const q = Number(mv.qty) || 0;
    map[matName].movementNet += q;
    if (mv.type === 'receipt') map[matName].receipts += q;
    else if (mv.type === 'waste') map[matName].waste += Math.abs(q);
    else if (mv.type === 'return') map[matName].returns += q;
    else map[matName].adjustments += q;
  });

  // مجموع استهلاك جميع الأوامر بعد تاريخ الجرد
  const orders = (STATE.orders.orders || [])
    .filter(o => (o.date || '') >= snapshotDate && o.status !== 'ملغي' && !o._inOpeningSnapshot && (!excludeOrderId || o.id !== excludeOrderId)); // أوامر منعكسة في رصيد جرد الافتتاح (اتعملت قبله) ما بتتخصمش تاني

  orders.forEach(o => {
    const cons = (typeof getBatchConsumptionForOrder === 'function' ? getBatchConsumptionForOrder(o) : null) || calcOrderConsumption(o);
    Object.keys(cons).forEach(matName0 => {
      const matName = normalizeMaterialName(matName0.replace(/^❓\s*/, '')) || matName0;
      if (!map[matName]) {
        // خامة جديدة لم تكن في الجرد - أضفها (مع تنبيه إذا كانت غير معرفة)
        const isUnmapped = matName.startsWith('❓');
        materials.push({
          name: matName, initial: 0, consumed: cons[matName],
          remaining: -cons[matName], unit: 'كجم', note: '',
          orders: [{ id: o.id, number: o.number, amount: cons[matName] }],
          isUnmapped: isUnmapped, price: 0, movementNet: 0, receipts: 0, adjustments: 0, waste: 0, returns: 0,
        });
        map[matName] = materials[materials.length - 1];
      } else {
        map[matName].consumed += cons[matName];
        map[matName].orders.push({ id: o.id, number: o.number, amount: cons[matName] });
      }
    });
  });

  materials.forEach(m => { m.remaining = m.initial + (Number(m.movementNet) || 0) - m.consumed; });
  return { snapshot_date: snapshotDate, materials, ordersCount: orders.length };
}
