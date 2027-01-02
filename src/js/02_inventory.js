// ===== MODULE 02_inventory.js — ثوابت الجرد وجدول الأسماء المستعارة وربط الخامات الدقيق وقايمة الربط (WP-3) =====
// ============== INVENTORY CONSTANTS ==============
// جرد المخزن الأولي - مدخل من المستخدم بتاريخ 2026-05-17
const DEFAULT_INVENTORY = {
  snapshot_date: '2026-05-17',
  materials: [
    { name: 'لبن', initial: 188, unit: 'كجم', note: 'مجموع 150 + 38' },
    { name: 'شرش', initial: 174, unit: 'كجم', note: 'مجموع 149 + 25' },
    { name: 'كريم شانتيه', initial: 19.5, unit: 'كجم' },
    { name: 'لبن فونترا', initial: 17, unit: 'كجم' },
    { name: 'جايسرين', initial: 25, unit: 'كجم' },
    { name: 'رز', initial: 40, unit: 'كجم' },
    { name: 'كاكاو اسباني', initial: 145, unit: 'كجم' },
    { name: 'كاكاو هولندي', initial: 17.5, unit: 'كجم' },
    { name: 'سكر ستيفيا', initial: 88, unit: 'كجم' },
    { name: 'كوكو ماس', initial: 102, unit: 'كجم' },
    { name: 'بن خام', initial: 4.5, unit: 'كجم' },
    { name: 'جوز هند', initial: 162, unit: 'كجم' },
    { name: 'بديل (بديل زبدة كاكاو)', initial: 133, unit: 'كجم' },
    { name: 'زبدة كاكاو', initial: 0, unit: 'كجم', price: 0, note: 'زبدة كاكاو حقيقية — خامة مستقلة عن البديل (WP-3 S-09)' },
    { name: 'كرتونة زبده بديل طبيعي', initial: 23, unit: 'كجم' },
    { name: 'زيت اسبريد', initial: 60, unit: 'كجم' },
    { name: 'سيليكه', initial: 34, unit: 'كجم' },
    { name: 'فول سوداني', initial: 29.5, unit: 'كجم' },
    { name: 'سمسم غامق', initial: 13.5, unit: 'كجم' },
    { name: 'سمسم فاتح', initial: 21, unit: 'كجم' },
    { name: 'ايزومالت', initial: 123, unit: 'كجم' },
    { name: 'بولي (بولي ديكستروز)', initial: 55, unit: 'كجم' },
    { name: 'ايرثيرتول', initial: 450, unit: 'كجم' },
    { name: 'نوا بلح', initial: 16.5, unit: 'كجم' },
    { name: 'سربيتول', initial: 6.5, unit: 'كجم' },
    { name: 'سكر تمر', initial: 557, unit: 'كجم' },
    { name: 'بندق', initial: 20, unit: 'كجم' },
    { name: 'لوز', initial: 11, unit: 'كجم' },
    { name: 'قرفه', initial: 7.4, unit: 'كجم' },
    { name: 'جنزبيل', initial: 7.9, unit: 'كجم' },
    { name: 'بندق مطحون', initial: 30, unit: 'كجم' },
  ],
};

// خريطة أسماء المكونات في الريسيبيهات → أسماء الخامات في المخزون
const MATERIAL_ALIASES = {
  // ألبان ومشتقات
  'لبن': 'لبن',
  'شرش': 'شرش',
  'كريم شانتيه': 'كريم شانتيه',
  'شانتيه': 'كريم شانتيه',
  'لبن فونترا': 'لبن فونترا',
  'لبن فونتيره': 'لبن فونترا',
  // كاكاو
  'كاكاو اسباني': 'كاكاو اسباني',
  'كاكاو اسباني غامق': 'كاكاو اسباني غامق',
  'كاكاو هولندي': 'كاكاو هولندي',
  'كاكاو فاتح هولندي': 'كاكاو فاتح هولندي',
  'كاكاو هولندي فاتح': 'كاكاو فاتح هولندي',
  'كاكاو هولندى فاتح': 'كاكاو فاتح هولندي',
  'كاكاو هولندى غامق': 'كاكاو هولندي',
  'كاكاو غامق هولندي': 'كاكاو هولندي',
  'كاكاو اسبانى': 'كاكاو اسباني',
  'كوكوماس': 'كوكو ماس',
  'كوكو ماس': 'كوكو ماس',
  // زيوت/دهون
  'زيت جوز هند': 'جوز هند',
  'جوز هند': 'جوز هند',
  'زيت سبريد': 'زيت اسبريد',
  'زيت اسبريد': 'زيت اسبريد',
  'زيت اوليين': 'زيت اولين',
  'زيت اولين': 'زيت اولين',
  'زيت أوليين': 'زيت اولين',
  'اولين': 'زيت اولين',
  'اوليين': 'زيت اولين',
  'بديل زبدة كاكاو': 'بديل (بديل زبدة كاكاو)',
  'بديل زبده كاكاو': 'بديل (بديل زبدة كاكاو)',
  'بديل': 'بديل (بديل زبدة كاكاو)',
  'زبده كاكاو بديل': 'بديل (بديل زبدة كاكاو)',
  'زبدة كاكاو بديل': 'بديل (بديل زبدة كاكاو)',
  'بديل (بديل زبدة كاكاو)': 'بديل (بديل زبدة كاكاو)',
  'زبدة كاكاو': 'زبدة كاكاو',
  'زبدة كاكاو مكافئ': 'زبده كاكاو مكافى',
  'زبده كاكاو مكافى': 'زبده كاكاو مكافى',
  'مكافئ': 'زبده كاكاو مكافى',
  'زبدة كاكاو طبيعي': 'زبدة كاكاو طبيعي',
  'زبده كاكاو طبيعي': 'زبدة كاكاو طبيعي',
  'شورتنج': 'شورتنج',
  'شورتينج': 'شورتنج',
  'زبده شورتينج': 'شورتنج',
  'زيت بارافين': 'زيت بارافين',
  'كرتونة زبده بديل طبيعي': 'كرتونة زبده بديل طبيعي',
  // محليات
  'سكر ستيفيا بليند': 'سكر ستيفيا',
  'سكر ستيفيا': 'سكر ستيفيا',
  'اريثريتول': 'ايرثيرتول',
  'اريثريتول (مطحون)': 'ايرثيرتول',
  'أريثيرتول': 'ايرثيرتول',
  'إريثريتول': 'ايرثيرتول',
  'ايرثريتول': 'ايرثيرتول',
  'ايرثيرتول': 'ايرثيرتول',
  'اريثيرتول': 'ايرثيرتول',
  'سكر اريثيتول': 'ايرثيرتول',
  'سكر اريثريتول': 'ايرثيرتول',
  'بولي ديكستروز': 'بولي (بولي ديكستروز)',
  'سكر بولى ديكستروز': 'بولي (بولي ديكستروز)',
  'بولى ديكستروز': 'بولي (بولي ديكستروز)',
  'بولي': 'بولي (بولي ديكستروز)',
  'سكر تمر': 'سكر تمر',
  'سكر عادي': 'سكر ابيض',
  'سكر عادى': 'سكر ابيض',
  'سكر ابيض': 'سكر ابيض',
  'سكر عادي مطحون': 'سكر ابيض',
  'ايزو مالت': 'ايزومالت',
  'سربتول': 'سربيتول',
  'بولي (بولي ديكستروز)': 'بولي (بولي ديكستروز)',
  'سكر ستيفيا طبيعي': 'سكر ستيفيا',
  'ايزومالت': 'ايزومالت',
  'سربيتول': 'سربيتول',
  // قهوة وبن
  'بن خام': 'بن خام',
  'قهوه تركي': 'قهوه تركي',
  'قهوه تركى': 'قهوه تركي',
  'قهوه تركي بيور': 'قهوه تركي',
  'قهوه عربي': 'قهوه عربي',
  'قهوه عربى': 'قهوه عربي',
  'قهوه عربي بيور': 'قهوه عربي',
  'نسكافيه': 'نسكافيه',
  'ناسكافيه': 'نسكافيه',
  'قهوه بيور او مستخلصات': 'بن خام',
  // مكسرات وحبوب
  'بندق مطحون': 'بندق',
  'مجروش بندق': 'بندق',
  'زبدة بديل': 'بديل (بديل زبدة كاكاو)',
  'بندق مجروش': 'بندق',
  'بندق': 'بندق',
  'لوز مطحون': 'لوز',
  'لوز مجروش': 'لوز',
  'لوز': 'لوز',
  'سوداني مطحون': 'فول سوداني',
  'فول سوداني': 'فول سوداني',
  'سمسم غامق': 'سمسم غامق',
  'سمسم فاتح': 'سمسم فاتح',
  'سمسم': 'سمسم فاتح',
  'سمسم ابيض': 'سمسم فاتح',
  // أرز وغيرها
  'رز مطحون': 'رز',
  'رز': 'رز',
  'نوي تمر': 'نوا بلح',
  'نوى تمر': 'نوا بلح',
  'نوي': 'نوا بلح',
  'نوا بلح': 'نوا بلح',
  'نوي بلح': 'نوا بلح',
  'نوى بلح': 'نوا بلح',
  // إضافات
  'قرفه': 'قرفه',
  'قرفة مطحونة': 'قرفه',
  'جنزبيل مطحون': 'جنزبيل',
  'قرفة': 'قرفه',
  'جنزبيل': 'جنزبيل',
  'سيليكا': 'سيليكه',
  'سيليكه': 'سيليكه',
  'جايسرين': 'جايسرين',
  // مستحلبات وروابط
  'ليثيسين دوار الشمس': 'ليثيسين دوار الشمس',
  'ليثيثين دوار الشمس': 'ليثيسين دوار الشمس',
  'ليثيثين دوار شمس سائل': 'ليثيسين دوار الشمس',
  'ليثيثين دوار شمس بودر': 'ليثيثين دوار شمس بودر',
  'لسسين دوار شمس': 'ليثيسين دوار الشمس',
  'ليثيسين صويا': 'ليثيسين صويا',
  'ليثيسين الصويا': 'ليثيسين صويا',
  'ليثيثين صويا': 'ليثيسين صويا',
  'هيمونة': 'هيمونه',
  'هيمونه': 'هيمونه',
  'PGPR': 'PGPR',
  'سكرالوز': 'مستخلص سكرالوز',
  'مستخلص سكرالوز': 'مستخلص سكرالوز',
  'ستيفيا بيور': 'ستيفيا بيور',
  'سكرالوز / منشّط': 'مستخلص سكرالوز',
  'مستخلص سيفيا': 'مستخلص سيبقا',
  'مستخلص سيبقا': 'مستخلص سيبقا',
  'فراولة': 'فراولة',
  'فراوله طبيعيه': 'فراولة',
  'ملح': 'ملح',
  'ملح طعام': 'ملح',
  'فانيليا': 'فانيليا',
  'فانيليا بودر': 'فانيليا',
  'بكتين': 'بكتين',
  'باكتين': 'بكتين',
  'حمض ستريك': 'حمض ستريك',
  'سيترك اسيد': 'حمض ستريك',
  'حمض سيتريك': 'حمض ستريك',
  'سوربات بوتاسيوم': 'سوربات بوتاسيوم',
  'انتي فومنج': 'انتي فومنج',
  'مانع رغوة': 'انتي فومنج',
  'Anti Foaming': 'انتي فومنج',
  // خامات جديدة (جرد 16/9)
  'عسل ابيض': 'عسل ابيض',
  'عسل': 'عسل ابيض',
  'دبس تمر': 'دبس تمر',
  'ارز كرسبى': 'ارز كرسبى',
  'رز كرسبي': 'ارز كرسبى',
  'مستخلص شاي اخضر': 'مستخلص شاي اخضر',
  'شاى اخضر': 'مستخلص شاي اخضر',
  'مستخلص قهوه خضراء': 'مستخلص قهوه خضراء',
  'مستخلص جارسينيا': 'مستخلص جارسينيا',
  'جراسينيا': 'مستخلص جارسينيا',
  'لب عباد': 'لب عباد',
  'لب قرع': 'لب قرع',
  'بذور شيا': 'بذور شيا',
  'بذور كتان': 'بذور كتان',
  'حب رشاد': 'حب رشاد',
  'خروب': 'خروب',
  'دوم': 'دوم',
  'روز ماري': 'روز ماري',
  'روز مارى': 'روز ماري',
  'كركاديه': 'كركاديه',
  'بروتين ايزو': 'بروتين ايزو',
  'بروتين كونس': 'بروتين كونس',
  'زنجبيل': 'جنزبيل',
  'سودانى': 'فول سوداني',
  'زبدة سوداني': 'فول سوداني',
  'زبدة بندق': 'بندق',
  'زبدة لوز': 'لوز',
};

// تطبيع اسم المكوّن → اسم خامة من المخزون
function normalizeMaterialName(ingName) {
  // WP-3: مطابقة دقيقة فقط — ربط مستخدم صريح، ثم alias تام، ثم اسم جرد تام (بعد إزالة الأقواس)، وإلا غير مربوطة. ممنوع التخمين الجزئي.
  if (!ingName) return null;
  const s = String(ingName).trim();
  const sn = s.replace(/\s+/g, ' ');
  const links = (STATE.inventory && STATE.inventory.materialLinks && typeof STATE.inventory.materialLinks === 'object') ? STATE.inventory.materialLinks : {};
  const fromLink = (key) => {
    const lk = links[key];
    if (!lk) return undefined;
    if (lk.notStocked) return null;
    if (lk.target) return lk.target;
    return undefined;
  };
  let v = fromLink(s);
  if (v !== undefined) return v;
  v = fromLink(sn);
  if (v !== undefined) return v;
  if (MATERIAL_ALIASES[s]) return MATERIAL_ALIASES[s];
  if (MATERIAL_ALIASES[sn]) return MATERIAL_ALIASES[sn];
  const cleaned = s.replace(/\s*\([^)]*\)\s*/g, '').trim().replace(/\s+/g, ' ');
  v = fromLink(cleaned);
  if (v !== undefined) return v;
  if (MATERIAL_ALIASES[cleaned]) return MATERIAL_ALIASES[cleaned];
  const invNames = (typeof inventoryMaterialNames === 'function') ? inventoryMaterialNames() : [];
  if (invNames.includes(s)) return s;
  if (invNames.includes(sn)) return sn;
  if (invNames.includes(cleaned)) return cleaned;
  return null;
}
function materialLinkFor(name) {
  const links = (STATE.inventory && STATE.inventory.materialLinks && typeof STATE.inventory.materialLinks === 'object') ? STATE.inventory.materialLinks : {};
  return links[String(name || '').trim()] || null;
}
function isMaterialNotStocked(name) {
  const lk = materialLinkFor(name);
  return !!(lk && lk.notStocked);
}
function resolvedMaterialStatus(name) {
  const s = String(name || '').trim();
  if (!s) return { status: 'unmapped', material: null };
  const lk = materialLinkFor(s);
  if (lk && lk.notStocked) return { status: 'not-stocked', material: null };
  if (lk && lk.target) return { status: 'linked', material: lk.target };
  const m = normalizeMaterialName(s);
  if (!m) return { status: 'unmapped', material: null };
  if (!inventoryMaterialNames().includes(m)) return { status: 'unmapped-target', material: m };
  return { status: 'ok', material: m };
}
function materialLinkRowsHTML(names) {
  const inv = inventoryMaterialNames();
  return (names || []).map(nm => `<div class="wp3-row" style="display:grid;grid-template-columns:1fr;gap:4px;border:1px solid var(--border);border-radius:9px;padding:9px 11px;margin-bottom:8px;background:var(--bg-1);">
    <div style="font-weight:800;font-size:13px;">${esc(nm)}</div>
    <select class="wp3-sel" data-name="${esc(nm)}" style="width:100%;padding:8px;border:1px solid var(--border);border-radius:7px;background:var(--bg-2);color:var(--text);">
      <option value="">— اختر خامة من المخزون —</option>
      ${inv.map(m => `<option value="${esc(m)}">${esc(m)}</option>`).join('')}
    </select>
    <label style="display:flex;gap:7px;align-items:center;font-size:12.5px;font-weight:700;cursor:pointer;"><input type="checkbox" class="wp3-notstocked" data-name="${esc(nm)}" style="width:auto;"> مش متخزنة في المخزون (مش هتتخصم)</label>
  </div>`).join('');
}
function collectMaterialLinkChoices(root) {
  const links = {}, missing = [];
  root.querySelectorAll('.wp3-row').forEach(row => {
    const sel = row.querySelector('.wp3-sel');
    const ns = row.querySelector('.wp3-notstocked');
    const nm = sel ? sel.dataset.name : '';
    if (!nm) return;
    if (ns && ns.checked) links[nm] = { notStocked: true };
    else if (sel && sel.value) links[nm] = { target: sel.value };
    else missing.push(nm);
  });
  return { links: links, missing: missing };
}
async function persistMaterialLinks(links) {
  if (!STATE.inventory) STATE.inventory = JSON.parse(JSON.stringify(DEFAULT_INVENTORY));
  if (!STATE.inventory.materialLinks || typeof STATE.inventory.materialLinks !== 'object') STATE.inventory.materialLinks = {};
  const u = currentUser();
  Object.keys(links).forEach(nm => {
    STATE.inventory.materialLinks[nm] = Object.assign({}, links[nm], { by: u ? u.name : '', byId: STATE.currentUserId || '', at: nowISO() });
  });
  const ok = await saveInventory();
  if (ok === false) return false;
  for (const nm of Object.keys(links)) {
    try { await auditLog('material.link', 'ربط الخامة «' + nm + '» ' + (links[nm].notStocked ? 'كغير متخزنة (لا تُخصم من المخزون)' : 'بخامة المخزون «' + links[nm].target + '»'), { ingredient: nm, target: links[nm].target || '', notStocked: !!links[nm].notStocked }); } catch (e) {}
  }
  return true;
}
window.persistMaterialLinks = persistMaterialLinks;
async function saveMaterialLinksFromPanel(btn) {
  const panel = btn && btn.closest ? btn.closest('#orderUnmappedPanel') : null;
  if (!panel) return;
  const got = collectMaterialLinkChoices(panel);
  if (got.missing.length) { toast('⛔ حدد خامة أو علّم «مش متخزنة» لكل سطر: ' + got.missing.join('، '), 'danger'); return; }
  const ok = await persistMaterialLinks(got.links);
  if (ok === false) { toast('❌ فشل حفظ الربط', 'danger'); return; }
  panel.remove();
  toast('✅ اتحفظ الربط — كمّل حفظ الأمر بالضغط على حفظ تاني', 'success');
}
window.saveMaterialLinksFromPanel = saveMaterialLinksFromPanel;
function orderUnmappedLines(order) {
  const cons = calcOrderConsumption(order) || {};
  const out = [];
  Object.keys(cons).forEach(k => {
    if (k.indexOf('❓ ') === 0) {
      const nm = k.slice(2);
      if (!isMaterialNotStocked(nm) && !out.some(x => x.name === nm)) out.push({ name: nm, qty: cons[k] });
    }
  });
  return out;
}
function checkOrderUnmapped(order) {
  const unmapped = orderUnmappedLines(order);
  if (!unmapped.length) return true;
  const mb = document.getElementById('modalBody');
  if (mb) {
    let panel = document.getElementById('orderUnmappedPanel');
    if (!panel) { panel = document.createElement('div'); panel.id = 'orderUnmappedPanel'; mb.appendChild(panel); }
    panel.innerHTML = `<div style="border:1.5px solid var(--danger);background:var(--danger-soft);border-radius:12px;padding:12px 14px;margin:12px 0;">
      <div style="font-weight:900;color:var(--danger);font-size:13.5px;margin-bottom:4px;">⛔ خامات مش مربوطة بالمخزون — الأمر مش هيتحفظ لحد ما تتربط</div>
      <div style="font-size:12px;color:var(--text-2);margin-bottom:10px;">اربط كل سطر بخامة من الجرد (هتتخصم منها) أو علّمه «مش متخزنة» (مش هتتخصم)، وبعدين احفظ الربط وكمّل حفظ الأمر.</div>
      ${materialLinkRowsHTML(unmapped.map(u => u.name))}
      <button class="btn accent sm" onclick="saveMaterialLinksFromPanel(this)">💾 حفظ الربط</button>
    </div>`;
    try { panel.scrollIntoView({ behavior: 'smooth' }); } catch (e) {}
  }
  toast('⛔ الأمر فيه خامات مش مربوطة بالمخزون (' + unmapped.map(u => u.name).join('، ') + ') — اربطها الأول من اللوحة اللي ظهرت في نموذج الأمر', 'danger');
  return false;
}
window.checkOrderUnmapped = checkOrderUnmapped;
function allUnmappedIngredientNames() {
  const seen = new Map();
  (STATE.recipes.recipes || []).forEach(r => {
    let ings = [];
    try { ings = collectAllIngredients(r); } catch (e) { ings = (r.ingredients || []).map(i => ({ name: i.name || i.n })); }
    ings.forEach(i => {
      const nm = String(i.name || '').trim();
      if (!nm) return;
      try { if (typeof resolveBaseRecipe === 'function' && resolveBaseRecipe({ name: nm }, r)) return; } catch (e) {}
      const st = resolvedMaterialStatus(nm);
      if ((st.status === 'unmapped' || st.status === 'unmapped-target') && !seen.has(nm)) seen.set(nm, st);
    });
  });
  return [...seen.keys()];
}
function openMaterialQueue() {
  if (typeof requireDo === 'function' && !requireDo('material.link')) return;
  const names = allUnmappedIngredientNames();
  if (!names.length) { toast('✅ كل الخامات المستخدمة في التركيبات مربوطة بالمخزون', 'success'); return; }
  const body = `<div style="font-size:12.5px;line-height:1.9;margin-bottom:10px;">دي خامات مستخدمة في التركيبات ومش مربوطة بخامة في الجرد — أوامر فيها السطور دي مش هتتحفظ لحد ما تتربط. اربط كل سطر بخامة من الجرد أو علّمه «مش متخزنة».</div>` + materialLinkRowsHTML(names);
  openModal('🔗 خامات مش مربوطة بالمخزون (' + names.length + ')', body, async () => {
    const got = collectMaterialLinkChoices(document.getElementById('modalBody'));
    if (got.missing.length) { toast('⛔ حدد لكل سطر خامة أو «مش متخزنة»: ' + got.missing.join('، '), 'danger'); return false; }
    const ok = await persistMaterialLinks(got.links);
    if (ok === false) { toast('❌ فشل حفظ الربط', 'danger'); return false; }
    renderAll();
    toast('✅ اتحفظ ربط ' + Object.keys(got.links).length + ' خامة', 'success');
  });
}
window.openMaterialQueue = openMaterialQueue;

