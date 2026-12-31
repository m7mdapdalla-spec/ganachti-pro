// ===== MODULE 14_export.js — تصدير PDF وExcel لكل المستندات والبيانات =====
/* ===== مولّد الطباعة الرسمي الموحّد: كل مستند ورقة A4 واحدة لوحده =====
   إذن الصرف / نسخة العامل / نسخة المهندس — نفس الناتج في الطباعة المباشرة وPDF */
function officialStageShort(nm){
  nm = String(nm || '');
  const isOilBinder = ['رابط الزيت', 'Oil Binder', 'oil binder', 'أويل بندر', 'اويل بندر', 'هيمونة', 'هيمونه'].some(k => nm.includes(k));
  const isEry = ['اريثريتول', 'إريثريتول', 'ايرثريتول', 'أريثيرتول', 'ايرثيرتول', 'اريثيرتول', 'إريثيريتول'].some(k => nm.includes(k));
  const isSugar = !isEry && ['سكر', 'ستيفيا', 'محلي', 'سكرالوز'].some(k => nm.includes(k));
  const isFat = !isOilBinder && !isSugar && ['زيت', 'بديل زبدة', 'زبدة', 'كوكوماس'].some(k => nm.includes(k));
  const isEmul = ['ليثيسين', 'PGPR', 'سيليكا'].some(k => nm.includes(k));
  if (isOilBinder) return '⑤ هيمونة/أويل بيندر — قبل غلق الكونش بساعة';
  if (isEry) return '④ إريثريتول مطحون — على نِسَب أخيرًا';
  if (isSugar) return '④ سكر/محلي — على نِسَب (شوية شوية)';
  if (isFat) return '① دهون (زبدة/سبريد)';
  if (isEmul) return /PGPR/i.test(nm) ? '② مستحلب (PGPR)' : '② مستحلب (ليثيسين)';
  if (/ملح/.test(nm)) return '③ ملح';
  return '③ ' + classifyIngName(nm);
}
function defaultRecipeSteps(r){
  const ings = collectAllIngredients(r);
  const names = ings.map(i => String(i.name || i.n || ''));
  const joined = names.join(' ');
  const nm = String(r.name || ''); const cat = String(r.category || '');
  let kind;
  if (cat === 'مربى' || /مرب[ىي]/.test(nm)) kind = 'مربى';
  else if (cat === 'حلاوة' || /حلاو/.test(nm)) kind = 'حلاوة';
  else if (cat === 'مشروبات') kind = 'مشروب';
  else kind = inferRecipeKind(r);
  const allergy = cat === 'حساسية';
  const nuts = /بندق|سوداني/.test(joined) || /(?<!سكرا)لوز/.test(joined);
  const milk = /لبن|شرش/.test(joined) || /ميلك|أبيض|ابيض/.test(nm);
  const ery = /اريثريتول|إريثريتول|ايرثريتول|أريثيرتول|ايرثيرتول|اريثيرتول|إريثيريتول/i.test(joined) || /erythritol/i.test(String(r.sweet || ''));
  const sugar = /سكر|ستيفيا|محلي|سكرالوز|ايزومالت/.test(joined);
  const derivative = names.some(n => n.includes('مخزن') || n.includes('عبوة'));
  const baseDeriv = r.qtyMode === 'base';
  let lecithin = null;
  if (!['مربى','حلاوة','مشروب','بودر'].includes(kind) && !derivative) lecithin = (cat === 'حساسية' || cat === 'خالي من اللبن') ? 'ليثيسين دوار الشمس' : 'ليثيسين صويا';
  const hymona = kind === 'سبريد';
  const pgpr = kind === 'شوكولاتة' && !derivative;
  const coffee = /قهوه|قهوة/.test(joined);
  const fatNames = [];
  names.forEach(n => { if (/زيت|بديل|زبدة|كوكوماس|شورتنج/.test(n) && !fatNames.includes(n)) fatNames.push(n); });
  const dryNames = [];
  names.forEach(n => { if (/ليثيسين|PGPR|سيليكا/.test(n)) return; if (fatNames.includes(n)) return; if (n && !dryNames.includes(n)) dryNames.push(n); });
  const fatTxt = fatNames.slice(0,4).join(' + ') || 'الدهون المقررة';
  const dryTxt = dryNames.slice(0,5).join('/') || 'المكونات الجافة';
  let steps = [];
  if (kind === 'مربى') {
    steps = ['تجهيز الفاكهة: تُغسل وتُفرز ثم تُطحن أو تُهرس، وتوضع في الحلة مع التقليب المستمر.'];
    if (/بولي/.test(joined)) steps.push('يُضاف البولي ديكستروز بالتدريج قبل الوصول إلى 90°م مع التقليب المستمر لمنع التكتل.');
    let s3 = 'عند 90°م: يُضاف البكتين (يُخلط مسبقًا مع جزء من المحلي حتى لا يتكتل)';
    if (/ايزومالت/.test(joined)) s3 += ' ثم الإيزومالت';
    steps.push(s3 + '، مع الاستمرار في التسوية والتقليب حتى تمام الذوبان.');
    if (/حمض ستريك|سوربات/.test(joined)) steps.push('يُضاف حمض الستريك وسوربات البوتاسيوم مذوّبين في محاليلهما (50:50 ماء)، ويُضبط الحمض تدريجيًا حسب الحموضة المطلوبة.');
    if (/سكرالوز|ستيفيا/.test(joined)) steps.push('يُضاف المحلي (مستخلص سكرالوز/ستيفيا بيور) حسب التركيبة مع التقليب حتى التجانس التام.');
    if (/انتي فومنج/.test(joined)) steps.push('يُضاف الأنتي فومنج بكمية التركيبة بالضبط (3 جم لكل طن فاكهة = 3 ppm) ولا تُزاد الكمية عنها.');
    steps.push('يُصبّ المربى ساخنًا في برطمانات زجاج معقّمة ويُقفل فورًا (هدف pH نحو 3.2–3.5).');
  } else if (kind === 'حلاوة') {
    steps = [
      'المطحنة: تُطحن الزيوت (جوز هند + شورتنج) مع السمسم على دفعات متتالية حتى نعومة كاملة، وتُنقل كل دفعة بعد الطحن مباشرة إلى الكونش.',
      'الكونش: بعد تجميع دفعات الطحن تُضاف المكونات الجافة المقررة (بولي ديكستروز + ملح + فانيليا + المحلي) تدريجيًا مع التقليب المستمر.'
    ];
    if (ery) steps.push('يُطحن الإريثريتول قبل إضافته ويُضاف في آخر الخليط تدريجيًا (شوية شوية) حتى الاختفاء الكامل.');
    if (baseDeriv || derivative) steps.push('للأمر المشتق: تُسخّن كمية الحلاوة السادة (الأساس) ثم تُضاف الإضافة المقررة (بندق/لوز/سوداني/كاكاو) بالنسبتها من وزن الأساس وتُخلط جيدًا حتى التجانس، ثم تُصب أو تُعبأ مباشرة.');
    steps.push('التعبئة: يُعبّأ المنتج في المقاس المطلوب مع طباعة LOT/BATCH/EXP بوضوح.');
  } else if (kind === 'مشروب' || kind === 'بودر') {
    steps = [
      'الخلط الجاف: تُخلط المكونات الجافة كلها تدريجيًا في الخلاط حتى التجانس التام.',
      'الغربلة: يُمرّر الخليط على منخل لضمان عدم وجود تكتلات.'
    ];
    steps.push('يُضاف السيليكا كمضاد تكتل في نهاية الخلط (الإضافة الوحيدة للمشروبات — بدون PGPR أو ليثيسين).');
    steps.push('التعبئة: تُعبّأ في أكياس/عبوات مانعة للرطوبة مع كيس داخلي محكم الغلق.');
  } else if (derivative) {
    steps = ['تُسخّن/تُذاب كميات الأساس المخزن والعبوات الجاهزة المقررة في التركيبة على حرارة هادئة مع التقليب.'];
    if (coffee) steps.push('تُضاف القهوة البيور تدريجيًا مع التقليب المستمر حتى التجانس التام.');
    if (nuts) steps.push('تُضاف المكسرات المقررة وتُخلط جيدًا قبل التعبئة.');
    steps.push('تُعبّأ مباشرة في المقاس المطلوب مع طباعة LOT/BATCH/EXP (الأساس مشتق جاهز — لا تُضاف ملحقات جديدة عليه).');
  } else if (kind === 'شوكولاتة') {
    steps = ['إذابة الدهون: تُذاب (' + fatTxt + ') على حرارة هادئة حتى إذابة كاملة دون تحميص.'];
    if (nuts) steps.push('تحمير المكسرات: يُستخدم جزء من الدهون (قاعدة الثلث عند وجود مكسرات) لتحمير المكسرات قبل إضافتها.');
    steps.push('الخلط والطحن: تُضاف المكونات الجافة (' + dryTxt + ') تدريجيًا إلى الدهون المذابة وتُطحن حتى نعومة كاملة.');
    steps.push('الكونش: تُنقل العجينة للكونش مع التقليب المستمر لضبط النكهة واللزوجة والسيولة.');
    if (pgpr || lecithin) {
      const emulTxt = (pgpr ? 'PGPR (0.3%)' : '') + ((pgpr && lecithin) ? ' و' : '') + (lecithin || '');
      steps.push('المستحلبات: يُضاف ' + emulTxt + ' في مرحلة الكونش لضبط القوام.');
    }
    if (ery) steps.push('المحلي: يُطحن الإريثريتول ويُضاف على نِسَب (شوية شوية) في نهاية الخلط مع السكرالوز المقرون به.');
    else if (sugar) steps.push('يُضاف المحلي/السكر المطحون على نِسَب تدريجيًا مع التقليب حتى الاختفاء الكامل.');
    steps.push('التمبريش والصب: تُموّج الشوكولاتة لحرارة العمل المناسبة (' + (milk ? 'ميلك 27–29°م' : 'دارك 28–32°م / ميلك 27–29°م') + ') ثم تُصب في القوالب أو العبوات وتُبرّد. (بدون هيمونة أو شورتنج في الشوكولاتة).');
  } else if (kind === 'زبدة') {
    steps = [
      'تجهيز الدهون: تُسخّن الزيوت حتى إذابة كاملة.',
      'الطحن: تُطحن المكسرات/جوز الهند مع الزيوت على دفعات حتى الحصول على القوام الكريمي الناعم.',
      'الكونش/الخلط: يُخلط الخليط مع التقليب المستمر، ويُضاف الملح والمحلي المقرران في النهاية تدريجيًا.',
      'التعبئة: يُعبّأ في المقاس المطلوب مع فحص وزن عشوائي وطباعة LOT/BATCH/EXP.'
    ];
  } else {
    if (nuts) steps.push('تحمير المكسرات: يُخصم ثلث إجمالي الزيوت ويُستخدم لتحمير المكسرات قبل الطحن، والثلثان الباقيان للخلط الأساسي.');
    else steps.push('تجهيز الدهون: تُسخّن (' + fatTxt + ') حتى إذابة كاملة.');
    steps.push('الطحن والخلط الأول: تُضاف الدهون الساخنة' + (nuts ? ' والمكسرات المحمّرة' : '') + ' تدريجيًا مع المكونات الجافة (' + dryTxt + ') وتُطحن حتى التجانس والنعومة.');
    steps.push(milk ? 'الكونش: يُنقل الخليط للكونش مع التقليب المستمر حتى الوصول للقوام واللزوجة المطلوبة (مراقبة الحرارة للمنتجات الميلك).' : 'الكونش: يُنقل الخليط للكونش مع التقليب المستمر حتى الوصول للقوام واللزوجة المطلوبة.');
    if (lecithin) steps.push('المستحلب: يُضاف ' + lecithin + ' في مرحلة الخلط/الكونش حسب نظام التركيبة (صويا للعادي — دوار الشمس للحساسية).');
    if (ery) steps.push('المحلي: يُطحن الإريثريتول ويُضاف على نِسَب (شوية شوية) في آخر التشغيل مع السكرالوز المقرون به.');
    else if (sugar) steps.push('يُضاف المحلي/السكر على نِسَب تدريجيًا مع التقليب حتى الاختفاء الكامل.');
    if (hymona) steps.push('قبل غلق الكونش بساعة: تُذوّب الهيمونة والأويل بيندر معًا في شورتنج بنفس وزنهما المجمّع (يُخصم من دهون التركيبة) ويُضاف الخليط، ويُترك في الكونش ساعة كاملة.');
    steps.push('الصب والتعبئة: يُعبّأ المنتج في العبوات المطلوبة بالمقاس المقرر مع فحص الوزن العشوائي وطباعة LOT/BATCH/EXP.');
  }
  let qc, pk;
  const jar = Number(r.jarSize || r.size || r.jar_size_g) || 0;
  if (kind === 'مربى') {
    qc = ['قياس pH قبل الصب (الهدف نحو 3.2–3.5)', 'فحص °Brix والقوام وحرارة الصب', 'فحص اللون والطعم والخلو من التكتلات والرواسب', 'وزن عشوائي للبرطمانات بعد التعبئة'];
    pk = ['تُصب ساخنة في برطمانات زجاج معقّمة ثم تُقفل فورًا', 'تبريد تدريجي ثم وضع الملصق (الاسم + LOT + BATCH + EXP)', 'تخزين بعيدًا عن الحرارة المباشرة والرطوبة'];
  } else if (kind === 'مشروب' || kind === 'بودر') {
    qc = ['فحص التجانس وعدم وجود تكتلات', 'فحص الطعم والذوبان عند التحضير', 'فحص الوزن والرطوبة'];
    pk = ['تعبئة في أكياس مانعة للرطوبة (ألومنيوم فويل) مع كيس داخلي', 'يُطبع على العبوة: المكونات + طريقة التحضير + LOT + EXP'];
  } else if (derivative) {
    qc = ['فحص التجانس والطعم على عينة من التشغيلة', 'فحص حرارة الخلط/التعبئة', 'وزن عشوائي للتحقق من مطابقة المقاس'];
    pk = ['إحكام غلق العبوة فورًا بعد التعبئة', 'طباعة التاريخ + LOT + BATCH + EXP بوضوح', 'تجنب التعرض المباشر للضوء', 'حرارة التغليف: 18–22°م ورطوبة أقل من 60%'];
  } else {
    qc = [];
    if (allergy) qc.push('⚠ تنظيف عميق للمعدات قبل البدء (تفادي التلوث بالألرجين)', 'التأكد من خط إنتاج منفصل أو 3 دورات تنظيف');
    qc.push(kind === 'شوكولاتة' ? 'تبريد/تمبريش مضبوط: دارك 28–32°م / ميلك 27–29°م' : 'فحص القوام واللزوجة بعد الكونش');
    if (kind === 'شوكولاتة') qc.push('اختبار snap بعد التبريد للتأكد من القوام واللمعان');
    qc.push('فحص اللون والطعم على عينة من التشغيلة', 'وزن عشوائي للتحقق من مطابقة المقاس');
    if (kind === 'حلاوة') qc.push('فحص نعومة الطحن وعدم وجود تكتلات أو انفصال زيت');
    pk = [];
    if (allergy) pk.push('⚠ تعبئة/تغليف منفصل مع ملصق الحساسية المقرر للصنف');
    if (jar) pk.push('مقاس العبوة: ' + jar + ' جم — يُراعى الصافي وعدد القطع عند الوزن');
    pk.push('إحكام غلق العبوة فورًا بعد التعبئة', 'طباعة التاريخ + LOT + BATCH + EXP بوضوح', 'تجنب التعرض المباشر للضوء', 'حرارة التغليف: 18–22°م ورطوبة أقل من 60%');
  }
  return { productionSteps: steps, qualityChecks: qc, packagingSteps: pk };
}
function ensureRecipeSteps(){
  (STATE.recipes.recipes || []).forEach(r => {
    if (!r) return;
    const g = defaultRecipeSteps(r);
    if (!officialListTexts(r.productionSteps).length && g.productionSteps.length) r.productionSteps = g.productionSteps;
    if (!officialListTexts(r.qualityChecks).length && g.qualityChecks.length) r.qualityChecks = g.qualityChecks;
    if (!officialListTexts(r.packagingSteps).length && g.packagingSteps.length) r.packagingSteps = g.packagingSteps;
  });
}
function officialOrderData(id){
  const o = STATE.orders.orders.find(x => x.id === id);
  if (!o) return null;
  const baseR = orderBaseRecipe(o);
  const r = orderRecipe(o);
  if (!r || !baseR) return null;
  const qty = Number(o.quantity) || 0;
  const unit = o.unit || 'كجم';
  const baseMode = isBaseQtyMode(r);
  const addOv = (o.actualOverrides && typeof o.actualOverrides === 'object') ? o.actualOverrides : {};
  const addsEff = recipeEffectiveAdditives(baseR, o);
  const baseIngs = collectAllIngredients(r).map(i => {
    const nm = (i.name || i.n || '').trim();
    const pct = Number(i.percentage ?? i.pct) || 0;
    const stdPct = i._stdPct !== undefined ? Number(i._stdPct) : pct;
    const stdAmt = i._overrideStdKg !== undefined ? Number(i._overrideStdKg) : (stdPct / 100) * qty;
    const actAmt = i._overrideActualKg !== undefined ? Number(i._overrideActualKg) : (pct / 100) * qty;
    return Object.assign({}, i, { name: nm, pct, stdPct, stdAmt, amt: actAmt, stage: officialStageShort(nm), _isMod: i._overrideStdKg !== undefined && !i._extra });
  });
  const addIngs = addsEff.map(a => {
    const nm = a.name;
    const pct = Number(a._pct) || 0;
    const stdPct = a._stdPct !== undefined ? Number(a._stdPct) : pct;
    const stdAmt = a._overrideStdKg !== undefined ? Number(a._overrideStdKg) : (stdPct / 100) * qty;
    const actAmt = a._overrideActualKg !== undefined ? Number(a._overrideActualKg) : (stdPct / 100) * qty;
    return { name: nm, cat: 'ملحق', percentage: pct, pct, stdPct, stdAmt, amt: actAmt, _add: true, _addRef: `${a.value} ${a.unit}`, stage: officialStageShort(nm), _isMod: a._overrideActualKg !== undefined };
  });
  const allIngs = [...baseIngs, ...addIngs];
  const totalStdPct = allIngs.filter(i => !i._extra).reduce((a, i) => a + i.stdPct, 0);
  const totalStdQty = allIngs.filter(i => !i._extra).reduce((a, i) => a + i.stdAmt, 0);
  const totalActQty = allIngs.reduce((a, i) => a + i.amt, 0);
  const totalPct = allIngs.reduce((a, i) => a + i.pct, 0);
  const hasConcheMods = allIngs.some(i => i._isMod || i._extra) || !!String(o.konshActual || '').trim() || Object.keys(o.subs || {}).length > 0;
  const konshSummary = o.konshActual || buildKonshSummaryText(o, baseR);
  return { o, r, baseR, qty, unit, baseMode, ings: sortIngredientsForProduction(allIngs, unit), baseIngs, addIngs,
           canonGroups: groupIngredientsCanonically(allIngs),
           totalPct, totalStdPct, totalStdQty, totalQty: totalActQty,
           hasConcheMods, konshSummary,
           addsCount: addIngs.length, baseCount: baseIngs.length };
}
function officialAmtTxt(amt, unit){
  const v = Number(amt) || 0;
  if (v > 0 && v < 0.01) return fmt(v * 1000, 3) + ' جم';
  return fmt(v, 3) + ' ' + esc(unit || 'كجم');
}
function officialPctTxt(ing){
  if (ing._add && ing._addRef && !/%/.test(ing._addRef) && !ing._isMod) return esc(ing._addRef);
  const p = Number(ing._extra ? ing.pct : (ing.stdPct !== undefined ? ing.stdPct : ing.pct)) || 0;
  return fmt(p, p > 0 && p < 0.01 ? 4 : 2) + '%';
}
function officialAddTag(ing){
  if (ing._extra) return ' <span class="extag">تعويضي</span>';
  if (ing._add) return ' <span class="addtag">ملحق</span>';
  return '';
}
function _printUserInfo(){
  try { const u = (typeof currentUser === 'function') ? currentUser() : null; return { name: u ? u.name : '', role: u ? userRoleLabel(u.role) : '', id: u ? u.id : '' }; } catch(e){ return { name:'', role:'', id:'' }; }
}
function _deviceIdCfp(){
  try { if (typeof _cloudDeviceId === 'function') return _cloudDeviceId(); } catch(e){}
  try { return localStorage.getItem('GANACHTI_DEVICE_ID') || ''; } catch(e){ return ''; }
}
// سجل طباعة: كل بناء مستند رسمي = إصدار ورقي واحد مربوط بالمستخدم الحالي (WP-6 O-06)
function registerOfficialPrint(d, types){
  if (!d || !d.o) return null;
  const o = d.o;
  if (!Array.isArray(o._printLog)) o._printLog = [];
  const ui = _printUserInfo();
  const entry = { at: nowISO(), by: ui.name, userId: ui.id, role: ui.role, deviceId: _deviceIdCfp(), types: (types || []).slice() };
  o._printLog.push(entry);
  if (o._printLog.length > 80) o._printLog = o._printLog.slice(-80);
  const counts = {};
  (types || []).forEach(t => { counts[t] = o._printLog.filter(e => e && Array.isArray(e.types) && e.types.includes(t)).length; });
  STATE._currentPrint = { orderNumber: o.number, entry: entry, counts: counts };
  try {
    if (STATE._printLogTimer) clearTimeout(STATE._printLogTimer);
    STATE._printLogTimer = setTimeout(() => { try { saveOrders().catch(() => {}); } catch(e){} }, 700);
  } catch(e){}
  try {
    if (typeof auditLog === 'function') auditLog('print.issue', 'إصدار ورقي: أمر #' + o.number + ' (' + (types || []).join('+') + ') بواسطة ' + (ui.name || '—') + ' — الطبعات: ' + JSON.stringify(counts), { number: o.number, types: (types || []), counts: counts, deviceId: entry.deviceId }).catch(() => {});
  } catch(e){}
  return entry;
}
function printCopyInfo(kindKey){
  const cp = STATE._currentPrint;
  if (!cp || !cp.counts || !kindKey) return null;
  const n = cp.counts[kindKey] || 1;
  return { n: n, label: n > 1 ? ('نسخة — طبعة ' + n) : 'أصل — طبعة 1' };
}
function officialHeadHTML(d, title, tag, kindKey){
  const o = d.o, r = d.r;
  return '<div class="doc-head"><div class="logo"><img src="logo.svg" alt=""></div>'
    + '<div class="dh-txt"><div class="co">شركة جاناشتي بلس لتصنيع الشوكولاتة والسبريد</div>'
    + '<h1>' + esc(title) + ' — ' + esc(r.name) + '</h1>'
    + '<div class="sub">كود التركيبة: <b>' + esc(r.code || o.code || '—') + '</b> • النوع: ' + esc(r.type || '—') + ' • الفئة: ' + esc(r.category || '—') + ' • إصدار التركيبة: <b>v' + esc((typeof recipeRevisionInfo === 'function' ? recipeRevisionInfo(r).revision : (Number(r.revision) || 1))) + '</b> (' + esc((typeof recipeRevisionInfo === 'function' && recipeRevisionInfo(r).approvalStatus === 'draft') ? 'مسودة' : 'معتمدة') + (typeof recipeRevisionInfo === 'function' && recipeRevisionInfo(r).approvedBy ? ' — ' + esc(recipeRevisionInfo(r).approvedBy) : '') + ')</div>'
    + '<div class="tags-row"><span class="tag">' + esc(tag) + '</span>'
    + (() => { const _ci = (typeof printCopyInfo === 'function') ? printCopyInfo(kindKey) : null; return _ci ? '<span class="tag' + (_ci.n > 1 ? ' warn' : '') + '">🖨️ ' + esc(_ci.label) + '</span>' : ''; })()
    + (d.hasConcheMods ? '<span class="tag warn">⚗️ تعديل فعلي بالكونش</span>' : '')
    + '</div></div>'
    + '<div class="obox"><div class="olab">رقم الأمر</div><div class="onum">#' + esc(o.number) + '</div><div class="odate">' + esc(o.date || '—') + '</div></div></div>';
}
function officialMetaHTML(d, cells){
  const _cols = cells.length === 6 ? 3 : Math.min(4, cells.length);
  return '<div class="meta meta' + _cols + '">' + cells.map(c =>
    '<div class="cell"><div class="lbl">' + esc(c[0]) + '</div><div class="val">' + esc(c[1]) + '</div></div>').join('') + '</div>';
}
function officialMetaStd(d){
  const o = d.o;
  return officialMetaHTML(d, [
    ['تاريخ الصب', o.date || '—'], ['LOT', o.lot || '—'], ['BATCH', o.batch || '—'], ['EXP', o.exp || '—'],
    ['تاريخ الكونش', o.conching_date || '—'], ['كمية الأمر', fmt(d.qty, 2) + ' ' + d.unit + (d.baseMode ? ' (أساس)' : '')],
    ['الإجمالي الفعلي', fmt(d.totalQty, 3) + ' ' + d.unit], ['الحالة', o.status || '—']
  ]);
}
function officialFootline(d, kindLabel){
  const _kindKey = /مهندس/.test(kindLabel || '') ? 'eng' : (/عامل/.test(kindLabel || '') ? 'worker' : 'voucher');
  const _ci = (typeof printCopyInfo === 'function') ? printCopyInfo(_kindKey) : null;
  const _ui = (typeof _printUserInfo === 'function') ? _printUserInfo() : { name: '', role: '' };
  const _dev = (typeof _deviceIdCfp === 'function') ? _deviceIdCfp() : '';
  const _ri = (typeof recipeRevisionInfo === 'function') ? recipeRevisionInfo(d.r) : { revision: 1, approvalStatus: 'approved' };
  return '<div class="footline">Ganachti Plus ERP • أمر #' + esc(d.o.number) + ' • ' + esc(d.r.code || d.o.code || '') + ' • ' + esc(kindLabel) + ' • طُبع في: ' + esc(new Date().toLocaleString('ar-EG-u-nu-latn')) + (_ci ? ' • ' + esc(_ci.label) : '')
    + '<br>✍️ توقيع إلكتروني: ' + esc(_ui.name || '—') + (_ui.role ? ' (' + esc(_ui.role) + ')' : '') + ' • الجهاز: ' + esc(_dev || '—') + ' • إصدار التركيبة v' + esc(_ri.revision) + ' (' + esc(_ri.approvalStatus === 'draft' ? 'مسودة' : 'معتمدة') + ')</div>';
}
function officialSigs(items){
  return '<div class="sigs">' + items.map(it =>
    '<div class="sig">' + esc(it[0]) + '<small>' + esc(it[1] || 'الاسم والتوقيع') + '</small></div>').join('') + '</div>';
}
function officialKonshBox(d){
  return '<div class="konsh-box' + (d.hasConcheMods ? ' active' : '') + '"><div class="kb-lab">⚗️ الموضوع فعليًا في الكونش / التعديل الفعلي على هذه التشغيلة (الريسيبي الأساسية ثابتة لا تتغيّر)</div><div class="kb-val">' + esc(d.konshSummary || 'مطابق للريسيبي القياسية (أو يُدوّن يدويًا عند التشغيل)') + '</div></div>';
}
function officialNotesLines(d){
  let h = '';
  if ((d.r.notes || '').trim()) h += '<div class="note-line"><b>ملاحظات التركيبة:</b> ' + esc(d.r.notes) + '</div>';
  if ((d.o.notes || '').trim()) h += '<div class="note-line"><b>ملاحظات الأمر:</b> ' + esc(d.o.notes) + '</div>';
  if (d.baseMode) h += '<div class="note-line"><b>نظام الأساس:</b> كمية الأمر = وزن الأساس (100%)، وكل النسب والإضافات محسوبة فوقه — الإجمالي ' + fmt(d.totalPct, 2) + '% ≈ ' + fmt(d.totalQty, 3) + ' ' + esc(d.unit) + '.</div>';
  return h;
}
function officialListTexts(v){
  return (v || []).map(x => typeof x === 'string' ? x : (x && (x.title || x.name || x.text || x.step || ''))).filter(Boolean);
}
function officialEngineerPage(d){
  const o = d.o, r = d.r;
  let seq = 0;
  const rows = d.canonGroups.map(grp => {
    const g = grp.group;
    const hdr = `<tr class="cat-band"><td colspan="7" style="border-right:4px solid ${g.color};background:${g.bg};color:${g.text};">${g.ico} ${g.order}. ${esc(g.label)} (${grp.items.length})</td></tr>`;
    const body = grp.items.map(ing => {
      seq++;
      const modCls = ing._extra ? ' class="ex-row"' : (ing._isMod ? ' class="ov-row"' : '');
      const diff = +(ing.amt - ing.stdAmt).toFixed(3);
      const actCell = ing._extra ? ('<b>' + officialAmtTxt(ing.amt, d.unit) + '</b> <span class="diff-pos">+' + fmt(ing.amt, 3) + '</span>')
        : ing._isMod ? ('<b>' + officialAmtTxt(ing.amt, d.unit) + '</b> <span class="' + (diff >= 0 ? 'diff-pos' : 'diff-neg') + '">(' + (diff >= 0 ? '+' : '') + fmt(diff, 3) + ')</span>')
        : '';
      return `<tr${modCls}><td class="tc">${seq}</td>`
        + '<td><b>' + esc(ing.name) + '</b>' + officialAddTag(ing) + '</td>'
        + '<td class="stage">' + esc(ing.stage) + '</td>'
        + '<td class="pct">' + officialPctTxt(ing) + '</td>'
        + '<td class="amt">' + officialAmtTxt(ing._extra ? 0 : ing.stdAmt, d.unit) + '</td>'
        + '<td class="actual">' + actCell + '</td>'
        + '<td class="chk"><span class="box"></span></td></tr>';
    }).join('');
    return hdr + body;
  }).join('');
  const totalDiff = +(d.totalQty - d.totalStdQty).toFixed(3);
  const totalRow = '<tr class="total"><td></td><td>الإجمالي الكلي (' + seq + ' بند' + (d.baseMode ? ' — نظام أساس' : '') + ')</td><td></td>'
    + '<td class="pct">' + fmt(d.totalStdPct, 2) + '%</td><td class="amt">' + fmt(d.totalStdQty, 3) + ' ' + esc(d.unit) + '</td>'
    + '<td class="actual"><b>' + fmt(d.totalQty, 3) + ' ' + esc(d.unit) + '</b>' + (Math.abs(totalDiff) > 0.001 ? (' (' + (totalDiff > 0 ? '+' : '') + fmt(totalDiff, 3) + ')') : '') + '</td><td></td></tr>';
  const rules = ((typeof buildManufacturingRules === 'function') && (r.category || '') !== 'مربى' && !String(r.name || '').includes('مربى')) ? buildManufacturingRules(r, d.qty) : '';
  const _genSteps = defaultRecipeSteps(r);
  const effQ = officialListTexts(r.qualityChecks).length ? officialListTexts(r.qualityChecks) : _genSteps.qualityChecks;
  const effP = officialListTexts(r.packagingSteps).length ? officialListTexts(r.packagingSteps) : _genSteps.packagingSteps;
  const pSteps = officialListTexts(r.productionSteps).length ? officialListTexts(r.productionSteps) : _genSteps.productionSteps;
  const stepsHtml = pSteps.length ? '<div class="sect">🏭 خطوات الإنتاج</div><ol class="mini steps-list">' + pSteps.slice(0, 7).map(x => '<li>' + esc(x) + '</li>').join('') + '</ol>' : '';
  const team = [['المسؤول', o.operator], ['الصانع', o.prod_maker], ['الوزّان', o.prod_weigher], ['الصبّ', o.prod_pourer], ['الجودة', o.qa_operator]]
    .filter(x => (x[1] || '').trim()).map(x => '<span>' + esc(x[0]) + ': ' + esc(x[1]) + '</span>').join('');
  const fit =
    officialHeadHTML(d, 'أمر إنتاج رسمي', '🛠 نسخة المهندس', 'eng')
    + officialMetaStd(d)
    + '<table><thead><tr><th style="width:4%">#</th><th style="width:23%">المكوّن</th><th style="width:18%">مرحلة الإضافة</th>'
    + '<th style="width:9%">النسبة</th><th style="width:13%">القياسي (ثابت)</th><th style="width:27%">الموضوع فعليًا في الكونش</th><th style="width:6%">تم</th></tr></thead><tbody>'
    + rows + totalRow + '</tbody></table>'
    + officialKonshBox(d)
    + '<div class="cols2"><div>' + (rules ? '<div class="sect">⚙️ قواعد التصنيع</div><div class="rules">' + rules + '</div>' : '') + stepsHtml + '</div>'
    + '<div><div class="sect">🛡 فحوصات الجودة</div><ul class="mini">' + effQ.slice(0, 6).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>'
    + '<div class="sect">📦 التغليف والتعبئة</div><ul class="mini">' + effP.slice(0, 5).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div></div>'
    + officialNotesLines(d)
    + (team ? '<div class="team">' + team + '</div>' : '');
  const foot = officialSigs([['مسؤول الإنتاج', o.operator || 'الاسم والتوقيع'], ['مسؤول الجودة', o.qa_operator || 'الاسم والتوقيع'], ['اعتماد الإدارة', '']]) + officialFootline(d, 'نسخة المهندس');
  return '<section class="doc-page"><div class="doc-fit">' + fit + '</div><div class="doc-foot">' + foot + '</div></section>';
}
function officialWorkerPage(d){
  const groups = [];
  d.ings.forEach(ing => {
    const last = groups[groups.length - 1];
    if (last && last.stage === ing.stage) last.items.push(ing);
    else groups.push({ stage: ing.stage, items: [ing] });
  });
  const steps = groups.map((g, gi) =>
    '<div class="step"><div class="snum">' + (gi + 1) + '</div><div class="sbody"><div class="stitle">' + esc(g.stage) + '</div>'
    + g.items.map(ing => {
      const zero = ing._isMod && ing.amt <= 0.0001;
      const modNote = ing._extra ? ' <span class="extag">تعويضي مضاف</span>' : (ing._isMod ? (' <span class="modtag">تعديل فعلي (القياسي: ' + officialAmtTxt(ing.stdAmt, d.unit) + ')</span>') : '');
      return '<div class="sline' + (ing._isMod || ing._extra ? ' modline' : '') + (zero ? ' zeroline' : '') + '"><span class="sname">' + esc(ing.name) + officialAddTag(ing) + modNote + '</span><span class="samt">' + (zero ? '0.000 (مستبعد)' : officialAmtTxt(ing.amt, d.unit)) + '</span><span class="schk"><span class="box"></span> اتوزن&nbsp;<span class="box"></span> اتضاف</span></div>';
    }).join('')
    + '</div></div>').join('');
  const fit =
    officialHeadHTML(d, 'كارت تشغيل', '👷 نسخة العامل — بالمراحل', 'worker')
    + officialMetaStd(d)
    + (d.hasConcheMods ? officialKonshBox(d) : '')
    + steps
    + '<div class="big-total"><span>إجمالي الباتش الفعلي (شامل الملحقات)</span><span>' + fmt(d.totalQty, 3) + ' ' + esc(d.unit) + '</span></div>'
    + officialNotesLines(d);
  const foot = officialSigs([['صنع الباتش', d.o.prod_maker || 'الاسم والتوقيع'], ['وقت البدء / الانتهاء', '__ : __ / __ : __'], ['المراجعة النهائية', d.o.prod_reviewer || 'الاسم والتوقيع']]) + officialFootline(d, 'نسخة العامل');
  return '<section class="doc-page"><div class="doc-fit">' + fit + '</div><div class="doc-foot">' + foot + '</div></section>';
}
function officialVoucherPage(d){
  const o = d.o, r = d.r;
  let dayName = '';
  try { if (o.date) dayName = new Date(o.date + 'T00:00:00').toLocaleDateString('ar-EG', { weekday: 'long' }); } catch (e) {}
  let seq = 0;
  const rows = d.canonGroups.map(grp => {
    const g = grp.group;
    const hdr = `<tr class="cat-band"><td colspan="7" style="border-right:4px solid ${g.color};background:${g.bg};color:${g.text};">${g.ico} ${g.order}. ${esc(g.label)} (${grp.items.length})</td></tr>`;
    const body = grp.items.map(ing => {
      seq++;
      const isGram = ing.amt > 0 && ing.amt < 0.01;
      const zero = ing._isMod && ing.amt <= 0.0001;
      const noteParts = [];
      if (ing._extra) noteParts.push('➕ تعويضي للكونش');
      else if (ing._isMod) noteParts.push(`🔄 تعديل فعلي (القياسي ${fmt(ing.stdAmt, 3)})`);
      else noteParts.push(ing.stage);
      return '<tr' + (ing._isMod || ing._extra ? ' class="ov-row"' : '') + '><td class="tc">' + seq + '</td>'
        + '<td><b>' + esc(ing.name) + '</b>' + officialAddTag(ing) + '</td>'
        + '<td class="tc">' + (isGram ? 'جم' : esc(d.unit)) + '</td>'
        + '<td class="amt">' + (zero ? '0' : (isGram ? fmt(ing.amt * 1000, 3) : fmt(ing.amt, 3))) + '</td>'
        + '<td class="lotcell"></td><td class="lotcell"></td>'
        + '<td class="stage">' + esc(noteParts.join(' • ')) + '</td></tr>';
    }).join('');
    return hdr + body;
  }).join('');
  const totalRow = '<tr class="total"><td></td><td>إجمالي بنود الصرف (' + seq + ' صنف)</td><td class="tc">' + esc(d.unit) + '</td>'
    + '<td class="amt">' + fmt(d.totalQty, 3) + '</td><td></td><td></td><td></td></tr>';
  const fit =
    officialHeadHTML(d, 'إذن صرف خامات', '🧾 إذن صرف رسمي SR-' + (o.number ?? '—'), 'voucher')
    + officialMetaHTML(d, [
        ['رقم إذن الصرف', 'SR-' + (o.number ?? '—')], ['تاريخ الإذن', (o.date || '—') + (dayName ? ' — ' + dayName : '')],
        ['الإدارة الطالبة', 'الإنتاج'], ['المخزن الصارف', 'مخزن الخامات'],
        ['أمر الإنتاج', '#' + (o.number ?? '—') + ' (' + (r.code || o.code || '') + ')'],
        ['LOT / BATCH', (o.lot || '—') + ' / ' + (o.batch || '—')],
        ['كمية الأمر', fmt(d.qty, 2) + ' ' + d.unit + (d.baseMode ? ' (أساس)' : '')],
        ['إجمالي المنصرف المطلوب', fmt(d.totalQty, 3) + ' ' + d.unit]
      ])
    + '<table class="voucher-tbl"><thead><tr><th style="width:4%">م</th><th style="width:26%">الصنف</th><th style="width:7%">الوحدة</th>'
    + '<th style="width:13%">الكمية المطلوبة</th><th style="width:15%">المنصرف فعليًا</th><th style="width:15%">رقم اللوط</th><th style="width:20%">ملاحظات / المرحلة</th></tr></thead><tbody>'
    + rows + totalRow + '</tbody></table>'
    + (d.hasConcheMods ? officialKonshBox(d) : '')
    + '<div class="note-line"><b>تعليمات الصرف:</b> تُصرف الكميات الفعلية المطلوبة أعلاه من مخزن الخامات (مشمول بها أي بدائل أو تعويضات معتمدة للكونش)، ويُدوّن المنصرف فعليًا ورقم اللوط لكل صنف عند الصرف. عند نقص أي صنف يُبلَّغ الإنتاج فورًا قبل صرف بديل.</div>';
  const sigs4 = '<div class="sigs sigs4">'
    + [['طلب الإنتاج', (o.operator || 'الاسم والتوقيع')], ['اعتماد مدير الإنتاج', 'الاسم والتوقيع'], ['صرف أمين المخزن', 'الاسم والتوقيع'], ['المستلم', (o.prod_maker || 'الاسم والتوقيع')]]
      .map(it => '<div class="sig">' + esc(it[0]) + '<small>' + esc(it[1]) + '</small></div>').join('')
    + '</div>';
  const foot = '<div class="vfoot-row"><div class="vfoot-sigs">' + sigs4 + '</div>'
    + '<div class="stamp"><span>ختم<br>مخزن الخامات</span></div></div>'
    + officialFootline(d, 'إذن صرف الخامات');
  return '<section class="doc-page"><div class="doc-fit">' + fit + '</div><div class="doc-foot">' + foot + '</div></section>';
}
const OFFICIAL_PRINT_CSS = `
*{margin:0;padding:0;box-sizing:border-box;letter-spacing:0!important;word-spacing:0!important}
html,body{background:#fff;color:#1F1612;font-family:'Cairo','Tajawal','IBM Plex Sans Arabic','Segoe UI',Tahoma,Arial,sans-serif;direction:rtl}
@page{size:A4 portrait;margin:0;@bottom-center{content:counter(page) ' / ' counter(pages);font-family:'Segoe UI',Tahoma,sans-serif;font-size:8pt;color:#8A7364}}
.doc-page{width:210mm;height:296.8mm;padding:7mm 8.5mm;display:flex;flex-direction:column;page-break-after:always;break-after:page;overflow:hidden;background:#fff}
.doc-page:last-child{page-break-after:auto;break-after:auto}
.doc-fit{flex:0 1 auto;transform-origin:top center}
.doc-foot{margin-top:auto}
.doc-head{display:flex;gap:11px;align-items:center;background:#2B1B14;color:#fff;border-bottom:4px solid #B88642;border-radius:9px;padding:9px 12px}
.logo{width:54px;height:54px;flex:0 0 54px;background:#FAF6F1;border:2px solid #B88642;border-radius:8px;padding:3px}.logo img{width:100%;height:100%;object-fit:contain;display:block}
.dh-txt{flex:1;min-width:0}
.co{font-size:9.5px;color:#E7D5BC;font-weight:700}
.doc-head h1{font-size:16.5px;line-height:1.22;color:#fff;font-weight:900;margin-top:1px}
.doc-head .sub{font-size:10px;color:#F1E5D5;margin-top:1px}
.tags-row{display:flex;gap:5px;flex-wrap:wrap;margin-top:4px}
.tag{display:inline-block;background:#B88642;color:#fff;font-size:9.5px;font-weight:800;border-radius:999px;padding:1.5px 9px}
.tag.warn{background:#D97706}
.obox{text-align:center;background:#FAF6F1;color:#2B1B14;border:2px solid #B88642;border-radius:8px;padding:4px 12px;min-width:90px;flex:0 0 auto}
.olab{font-size:8.5px;font-weight:800;color:#6B5E56}.onum{font-size:21px;font-weight:900;line-height:1.05;color:#2B1B14}.odate{font-size:9.5px;font-weight:700;color:#4A2E21}
.meta{display:grid;border:1.3px solid #4A2E21;border-radius:7px;overflow:hidden;margin:6px 0}
.meta4{grid-template-columns:repeat(4,1fr)}.meta3{grid-template-columns:repeat(3,1fr)}
.meta .cell{padding:3.5px 7px;background:#FAF6F1;border-bottom:1px solid #DFD5C9;border-inline-end:1px solid #DFD5C9}
.meta4 .cell:nth-last-child(-n+4){border-bottom:0}.meta3 .cell:nth-last-child(-n+3){border-bottom:0}
.meta4 .cell:nth-child(4n),.meta3 .cell:nth-child(3n){border-inline-end:0}
.lbl{font-size:8.5px;color:#6B5E56;font-weight:700}.val{font-size:11px;font-weight:900;color:#2B1B14;margin-top:0.5px}
table{width:100%;border-collapse:collapse;border:1.3px solid #4A2E21;font-size:10px}
thead th{background:#4A2E21;color:#fff;padding:4px 5px;font-size:9.5px;text-align:center;border-bottom:2px solid #B88642}
td{padding:3px 5px;border-bottom:1px solid #DFD5C9;border-inline-end:1px solid #EFE7DC;vertical-align:middle}
td:last-child{border-inline-end:0}
.tc{text-align:center;color:#6B5E56;font-weight:700}
tbody tr:nth-child(even) td{background:#FCF9F5}
tr.cat-band td{padding:2.8px 8px;font-size:9.5px;font-weight:900;border-bottom:1px solid #D5C8B7;border-top:1.1px solid #C6B19A}
tr.ov-row td{background:#FEF3C7!important}
tr.ex-row td{background:#ECFDF5!important}
.amt{font-weight:900;white-space:nowrap;font-size:10.5px;text-align:center;direction:ltr;unicode-bidi:isolate}
.pct{text-align:center;font-weight:800;white-space:nowrap;direction:ltr;unicode-bidi:isolate}
.stage{font-size:9px;font-weight:700;color:#6B4423}
.chk{text-align:center}
.addtag{font-size:8px;font-weight:800;background:#0F766E;color:#fff;border-radius:4px;padding:0 5px;white-space:nowrap}
.extag{font-size:8px;font-weight:800;background:#059669;color:#fff;border-radius:4px;padding:0 5px;white-space:nowrap}
.modtag{font-size:8.5px;font-weight:800;background:#FEF3C7;color:#92400E;border:1px solid #D97706;border-radius:4px;padding:0 5px;white-space:nowrap}
.diff-pos{color:#059669;font-size:8.5px;font-weight:900}.diff-neg{color:#DC2626;font-size:8.5px;font-weight:900}
tr.total td{background:#F1E5D5!important;color:#2B1B14!important;font-weight:900;border-top:1.8px solid #4A2E21;border-bottom:2px solid #2B1B14;font-size:10.5px}
td.actual{background:#FFFBEB!important;border-inline-start:1.8px dashed #D97706!important;min-height:20px;font-size:9.5px;text-align:center}
td.lotcell{background:#FFFBEB!important;min-height:20px}
.konsh-box{border:1.5px solid #C9B29A;background:#FAF6F1;border-radius:7px;padding:5px 9px;margin-top:6px}
.konsh-box.active{border:2px solid #D97706;background:#FEF3C7}
.kb-lab{font-weight:900;font-size:9.8px;color:#92400E}.kb-val{font-size:9.5px;min-height:16px;margin-top:2px;white-space:pre-line;line-height:1.35;color:#1F1612;font-weight:700}
.sect{background:#4A2E21;color:#fff;border-right:4px solid #B88642;font-size:10px;font-weight:800;border-radius:4px;padding:3px 8px;margin:5px 0 3px}
.cols2{display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:start;margin-top:3px}
.rules .mfg-box{border:1px solid #DFD5C9;border-radius:5px;padding:3px 6px;margin-bottom:3px;font-size:8.8px!important;line-height:1.25!important;background:#FAF6F1;color:#1F1612!important}
.rules .mfg-title{font-weight:900;font-size:9.2px!important;margin-bottom:1px;color:#2B1B14!important}
.rules .mfg-row{font-size:8.8px!important;padding:0.5px 0;color:#1F1612!important}
.rules .mfg-highlight,.rules .mfg-warn{font-size:8.8px!important;padding:1.5px 5px;margin-top:1px;background:#FEF3C7;border-radius:3px}
.rules .section-h{display:none}
.mini{font-size:8.9px;line-height:1.32;padding-inline-start:14px}
.steps-list{padding-inline-start:16px}.steps-list li,.mini li{margin-bottom:1.5px}
.note-line{font-size:9.2px;line-height:1.35;background:#FAF6F1;border:1px solid #DFD5C9;border-right:3.5px solid #B88642;border-radius:5px;padding:4px 8px;margin-top:5px}
.note-line b{color:#2B1B14}
.team{display:flex;gap:5px;flex-wrap:wrap;margin-top:5px}.team span{background:#F1E5D5;border:1px solid #DFD5C9;border-radius:999px;padding:1.5px 8px;font-size:9px;font-weight:700;color:#4A2E21}
.sigs{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:10px}
.sig{border-top:1.5px solid #2B1B14;padding-top:3px;text-align:center;font-size:10px;font-weight:800;color:#2B1B14}
.sig small{display:block;font-size:8.5px;color:#6B5E56;font-weight:600;margin-top:1px}
.footline{margin-top:6px;border-top:1px dashed #CBBFA9;padding-top:3px;text-align:center;font-size:8.5px;color:#6B5E56;font-weight:600}
.step{border:1.3px solid #4A2E21;border-radius:8px;padding:5px 8px;margin-bottom:5px;display:flex;gap:8px;align-items:flex-start;background:#fff}
.snum{background:#2B1B14;border:1.5px solid #B88642;color:#FAF6F1;font-weight:900;border-radius:7px;min-width:26px;height:26px;display:flex;align-items:center;justify-content:center;font-size:14px;flex:0 0 26px}
.sbody{flex:1;min-width:0}.stitle{font-weight:900;font-size:12px;color:#2B1B14;margin-bottom:2px}
.sline{display:flex;gap:7px;align-items:center;border-top:1px solid #EFE7DC;padding:2.8px 3px;font-size:11px}
.sline.modline{background:#FEF3C7;border-radius:4px}.sline.zeroline{background:#FEE2E2;text-decoration:line-through;opacity:0.8}
.sname{font-weight:800}.samt{margin-inline-start:auto;font-weight:900;white-space:nowrap;font-size:12px;color:#2B1B14;direction:ltr;unicode-bidi:isolate}
.schk{color:#6B5E56;font-size:9.5px;white-space:nowrap}
.sigs4{grid-template-columns:repeat(4,1fr);gap:10px}
.voucher-tbl td{padding:3.2px 5px}
.vfoot-row{display:flex;gap:12px;align-items:flex-end;margin-top:8px}
.vfoot-sigs{flex:1}.vfoot-sigs .sigs{margin-top:0}
.stamp{width:84px;height:84px;flex:0 0 84px;border:2px dashed #B88642;border-radius:50%;display:flex;align-items:center;justify-content:center;text-align:center;color:#6D4B16;font-weight:900;font-size:10.5px;line-height:1.25;background:#FAF6F1}
.box{display:inline-block;width:11px;height:11px;border:1.4px solid #2B1B14;border-radius:2px;background:#fff;vertical-align:-1px}
.big-total{display:flex;justify-content:space-between;background:#F1E5D5;border:2px solid #B88642;border-radius:8px;padding:6px 12px;font-weight:900;font-size:13.5px;color:#2B1B14;margin-top:6px}
@media print{*{print-color-adjust:exact!important;-webkit-print-color-adjust:exact!important}}
`;
const OFFICIAL_FIT_SCRIPT = "(function(){function fit(){document.querySelectorAll('.doc-page').forEach(function(pg){var f=pg.querySelector('.doc-fit'),foot=pg.querySelector('.doc-foot');if(!f)return;f.style.transform='';f.style.marginBottom='';var cs=getComputedStyle(pg);var footH=foot?foot.offsetHeight:0;var avail=pg.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-footH-8;var h=f.scrollHeight;if(h>avail&&avail>80){var z=Math.max(0.48,Math.floor((avail/h)*985)/1000);f.style.transform='scale('+z+')';f.style.transformOrigin='top center';f.style.marginBottom=-(h*(1-z))+'px';}});}function run(){fit();if(document.fonts&&document.fonts.ready){document.fonts.ready.then(function(){setTimeout(fit,40);});}setTimeout(fit,320);}if(document.readyState==='complete')run();else window.addEventListener('load',run);})();";
function buildOfficialOrderHTML(id, types){
  const d = officialOrderData(id);
  if (!d) return null;
  try { registerOfficialPrint(d, types || ['eng']); } catch(e){}
  const pages = (types || ['eng']).map(t => t === 'voucher' ? officialVoucherPage(d) : (t === 'worker' ? officialWorkerPage(d) : officialEngineerPage(d))).join('');
  const base = pdfAppBaseHref();
  const kindName = (types || []).length > 1 ? 'أمر إنتاج #' + d.o.number : ((types[0] === 'voucher' ? 'إذن صرف' : types[0] === 'worker' ? 'نسخة العامل' : 'نسخة المهندس') + ' #' + d.o.number);
  return '<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8"><meta name="color-scheme" content="light only"><title>'
    + esc(kindName + ' — ' + (d.r.name || '')) + '</title>' + (base ? '<base href="' + base + '">' : '')
    + '<link href="vendor/fonts.css" rel="stylesheet"><style>' + OFFICIAL_PRINT_CSS + '</style></head><body>'
    + pages + '<script>' + OFFICIAL_FIT_SCRIPT + '<\/script></body></html>';
}
async function openOfficialPrint(id, types){
  const html = buildOfficialOrderHTML(id, types);
  if (!html) { toast('تعذر تجهيز بيانات الأمر', 'danger'); return; }
  const d = officialOrderData(id);
  const label = (types || []).length > 1 ? `أمر_إنتاج_#${d ? d.o.number : ''}` : ((types[0] === 'voucher' ? 'إذن_صرف_' : types[0] === 'worker' ? 'نسخة_العامل_' : 'نسخة_المهندس_') + '#' + (d ? d.o.number : ''));
  const fname = pdfCleanName(`${label}_${d ? d.r.code + '_' + d.r.name : ''}`, 'order.pdf');
  const w = (typeof cfpIsMobile === 'function' && cfpIsMobile()) ? null : window.open('', '_blank');
  if (!w) { openDocPreview(html, label.replace(/_/g, ' '), fname); return; }
  w.document.open(); w.document.write(html); w.document.close();
  setTimeout(() => { try { w.print(); } catch (e) {} }, 900);
}
async function buildOrderPDFHTML(id, mode) {
  mode = mode || 'eng';
  const map = { voucher:['voucher'], worker:['worker'], eng:['eng'], both:['voucher','eng'], voucherEng:['voucher','eng'], all:['voucher','worker','eng'] };
  return buildOfficialOrderHTML(id, map[mode] || ['eng']);
}
// واجهة الطباعة / PDF تستخدم التصميم التشغيلي الغني الأصلي (إذن الصرف + نسخة المهندس بكل معلومات التشغيل)
async function buildCleanOrderPDFHTML(id, mode) {
  return buildOrderPDFHTML(id, mode || 'both');
}
window.exportOrderPDF = async function(id, mode) {
  mode = mode || 'all';
  const o = STATE.orders.orders.find(x => x.id === id);
  if (!o) { toast('الأمر مش موجود', 'danger'); return; }
  const r = orderRecipe(o);
  if (!r) { toast('الريسيبي مش موجود', 'danger'); return; }
  const html = await buildOrderPDFHTML(id, mode);
  if (!html) { toast('تعذر تجهيز بيانات الأمر', 'danger'); return; }
  const tagMap = { worker: 'نسخة_العامل_', eng: 'نسخة_المهندس_', voucher: 'إذن_صرف_', all: 'أمر_إنتاج_' };
  const fname = `${tagMap[mode] || 'أمر_إنتاج_'}#${o.number}_${r.code}_${r.name}_${fmt(o.quantity, 2)}${o.unit || 'كجم'}_${o.date || ''}`;
  await downloadPDFFromHTML(html, pdfCleanName(fname, 'order.pdf'));
};

// طباعة نظيفة من المتصفح (بدون تفكيك/ملحقات مشتقة)
window.cleanPrintOrder = async function (id) {
  return openOfficialPrint(id, ['voucher', 'worker', 'eng']);
};

// تصدير PDF واحد يجمع «إذن صرف الخامات» + «نسخة المهندس» في صفحتين منفصلتين
window.exportVoucherEngineerPDF = async function(id) {
  const o = STATE.orders.orders.find(x => x.id === id);
  if (!o) { toast('الأمر مش موجود', 'danger'); return; }
  const r = orderRecipe(o);
  if (!r) { toast('الريسيبي مش موجود', 'danger'); return; }
  toast('⏳ جاري تجهيز إذن الصرف + نسخة المهندس...', 'info');
  const html = await buildCleanOrderPDFHTML(id, 'both');
  if (!html) { toast('تعذر تجهيز بيانات الأمر', 'danger'); return; }
  const fname = `إذن_صرف_ومهندس_#${o.number}_${r.code}_${r.name}_${fmt(o.quantity, 2)}${o.unit || 'كجم'}_${o.date || ''}`;
  await downloadPDFFromHTML(html, pdfCleanName(fname, 'voucher_engineer.pdf'));
};

// ===== تصدير أمر إنتاج لـ Excel =====
window.exportOrderExcel = async function(id) {
  if (typeof ExcelJS === 'undefined') { toast('مكتبة Excel غير محملة بعد', 'danger'); return; }
  const d = officialOrderData(id);
  if (!d) { toast('الأمر أو الريسيبي مش موجود', 'danger'); return; }
  const o = d.o, r = d.r, unit = d.unit;
  const wb = new ExcelJS.Workbook();
  wb.title = `أمر إنتاج #${o.number} — ${r.code} ${r.name}`;
  const bdr = decThinBorder();
  const solid = hex => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + hex } });
  const fnt = (sz, bld, col) => ({ name: 'Segoe UI', size: sz || 10, bold: !!bld, color: { argb: 'FF' + (col || '1F1612') } });
  const aln = (h, v, wrap) => ({ horizontal: h || 'center', vertical: v || 'middle', wrapText: wrap !== false, readingOrder: 'rightToLeft' });

  // SHEET 1: أمر الإنتاج — نسخة المهندس (1×1 A4)
  const ws = wb.addWorksheet(decTruncSheetName(`#${o.number}_${r.code}_مهندس`, 'أمر الإنتاج'));
  ws.columns = [{ width: 6 }, { width: 32 }, { width: 22 }, { width: 12 }, { width: 14 }, { width: 20 }, { width: 13 }];
  const ncols = 7;
  let rr = 1;
  ws.mergeCells(rr, 1, rr, ncols);
  ws.getCell(rr, 1).value = `🍫 جاناشتي بلس  |  أمر إنتاج #${o.number} — ${r.name} (${r.code})`;
  ws.getCell(rr, 1).font = fnt(13, true, 'FFFFFF'); ws.getCell(rr, 1).fill = solid(DEC_XL.title); ws.getCell(rr, 1).alignment = aln('right');
  ws.getCell(rr, 1).border = { bottom: { style: 'medium', color: { argb: 'FF' + DEC_XL.gold } } };
  ws.getRow(rr).height = 28; rr++;

  // Metadata Strip
  const metaPairs = [
    [1, 2, `التاريخ: ${o.date || '—'}  |  الحالة: ${o.status || '—'}`],
    [3, 4, `LOT: ${o.lot || '—'}  |  BATCH: ${o.batch || '—'}`],
    [5, 5, `EXP: ${o.exp || '—'}`],
    [6, 7, `الكمية: ${fmt(d.qty, 2)} ${unit}${d.baseMode ? ' (أساس)' : ''}`],
  ];
  metaPairs.forEach(([c1, c2, txt]) => {
    if (c2 > c1) ws.mergeCells(rr, c1, rr, c2);
    const cell = ws.getCell(rr, c1); cell.value = txt; cell.font = fnt(9.5, true, '4A2E21'); cell.fill = solid(DEC_XL.soft); cell.alignment = aln('center'); cell.border = bdr;
    for (let c = c1; c <= c2; c++) { ws.getCell(rr, c).fill = solid(DEC_XL.soft); ws.getCell(rr, c).border = bdr; }
  });
  ws.getRow(rr).height = 20; rr++; rr++;

  const hdrs = ['#', 'المكوّن', 'مرحلة الإضافة', 'النسبة %', `القياسي (${unit})`, `الفعلي في الكونش (${unit})`, 'الفرق (±)'];
  hdrs.forEach((h, i) => {
    const c = ws.getCell(rr, i + 1); c.value = h; c.font = fnt(10, true, 'FFFFFF'); c.fill = solid(DEC_XL.head); c.alignment = aln('center');
    c.border = { bottom: { style: 'medium', color: { argb: 'FF' + DEC_XL.gold } }, left: { style: 'thin', color: { argb: 'FF5C3D2E' } }, right: { style: 'thin', color: { argb: 'FF5C3D2E' } } };
  });
  ws.getRow(rr).height = 26; rr++;

  let seq = 0; const itemRows = [];
  d.canonGroups.forEach(grp => {
    const g = grp.group;
    ws.mergeCells(rr, 1, rr, ncols);
    const gc = ws.getCell(rr, 1); gc.value = `${g.ico} ${g.order}. ${g.label} (${grp.items.length})`;
    gc.font = fnt(9.5, true, g.text.replace('#', '')); gc.fill = solid(g.bg.replace('#', '')); gc.alignment = aln('right');
    gc.border = { right: { style: 'medium', color: { argb: 'FF' + g.color.replace('#', '') } }, top: { style: 'thin', color: { argb: 'FFD5C8B7' } }, bottom: { style: 'thin', color: { argb: 'FFD5C8B7' } } };
    ws.getRow(rr).height = 18; rr++;
    grp.items.forEach((ing, ii) => {
      seq++; itemRows.push(rr);
      const isMod = !!ing._isMod, isEx = !!ing._extra;
      const bg = isEx ? 'ECFDF5' : (isMod ? DEC_XL.actual : (ii % 2 === 1 ? DEC_XL.band : 'FFFFFF'));
      ws.getCell(rr, 1).value = seq; ws.getCell(rr, 1).font = fnt(9.5, false, '6B5E56'); ws.getCell(rr, 1).alignment = aln('center');
      ws.getCell(rr, 2).value = ing.name + (isEx ? ' (تعويضي)' : (ing._add ? ' (ملحق)' : '')); ws.getCell(rr, 2).font = fnt(10, true, '1F1612'); ws.getCell(rr, 2).alignment = aln('right');
      ws.getCell(rr, 3).value = ing.stage; ws.getCell(rr, 3).font = fnt(8.8, false, '6B4423'); ws.getCell(rr, 3).alignment = aln('right');
      ws.getCell(rr, 4).value = (isEx ? 0 : ing.stdPct) / 100; ws.getCell(rr, 4).numFmt = '0.00%'; ws.getCell(rr, 4).font = fnt(9.5, false, '1F1612'); ws.getCell(rr, 4).alignment = aln('center');
      ws.getCell(rr, 5).value = +(isEx ? 0 : ing.stdAmt).toFixed(4); ws.getCell(rr, 5).numFmt = '#,##0.000'; ws.getCell(rr, 5).font = fnt(10, true, '1F1612'); ws.getCell(rr, 5).alignment = aln('center');
      ws.getCell(rr, 6).value = +(ing.amt).toFixed(4); ws.getCell(rr, 6).numFmt = '#,##0.000'; ws.getCell(rr, 6).font = fnt(10, true, isMod ? '92400E' : '1F1612'); ws.getCell(rr, 6).alignment = aln('center');
      ws.getCell(rr, 7).value = { formula: `F${rr}-E${rr}`, result: +(ing.amt - (isEx ? 0 : ing.stdAmt)).toFixed(4) }; ws.getCell(rr, 7).numFmt = '+#,##0.000;-#,##0.000;0.000'; ws.getCell(rr, 7).font = fnt(9.5, isMod || isEx, isMod || isEx ? '92400E' : '6B5E56'); ws.getCell(rr, 7).alignment = aln('center');
      for (let c = 1; c <= ncols; c++) { ws.getCell(rr, c).fill = solid(c === 6 && !isEx ? DEC_XL.actual : bg); ws.getCell(rr, c).border = bdr; }
      ws.getRow(rr).height = 17.5; rr++;
    });
  });
  const sumOf = col => itemRows.length ? itemRows.map(x => `${col}${x}`).join('+') : '0';
  ws.mergeCells(rr, 1, rr, 3);
  ws.getCell(rr, 1).value = `الإجمالي الكلي (${seq} بند شامل الملحقات)`; ws.getCell(rr, 1).font = fnt(10.5, true, '2B1B14'); ws.getCell(rr, 1).alignment = aln('right');
  ws.getCell(rr, 4).value = { formula: sumOf('D') }; ws.getCell(rr, 4).numFmt = '0.00%'; ws.getCell(rr, 4).font = fnt(10.5, true, '2B1B14'); ws.getCell(rr, 4).alignment = aln('center');
  ws.getCell(rr, 5).value = { formula: sumOf('E') }; ws.getCell(rr, 5).numFmt = '#,##0.000'; ws.getCell(rr, 5).font = fnt(10.5, true, '2B1B14'); ws.getCell(rr, 5).alignment = aln('center');
  ws.getCell(rr, 6).value = { formula: sumOf('F') }; ws.getCell(rr, 6).numFmt = '#,##0.000'; ws.getCell(rr, 6).font = fnt(10.5, true, '2B1B14'); ws.getCell(rr, 6).alignment = aln('center');
  ws.getCell(rr, 7).value = { formula: `F${rr}-E${rr}` }; ws.getCell(rr, 7).numFmt = '+#,##0.000;-#,##0.000;0.000'; ws.getCell(rr, 7).font = fnt(10.5, true, '137333'); ws.getCell(rr, 7).alignment = aln('center');
  for (let c = 1; c <= ncols; c++) { ws.getCell(rr, c).fill = solid(DEC_XL.total); ws.getCell(rr, c).border = { top: { style: 'thin', color: { argb: 'FF4A2E21' } }, bottom: { style: 'double', color: { argb: 'FF2B1B14' } }, left: { style: 'thin', color: { argb: 'FFDFD5C9' } }, right: { style: 'thin', color: { argb: 'FFDFD5C9' } } }; }
  ws.getRow(rr).height = 22; rr += 2;

  // Actual Conche Callout Box
  ws.mergeCells(rr, 1, rr, ncols);
  const kb = ws.getCell(rr, 1);
  kb.value = `⚗️ الموضوع فعليًا في الكونش (الريسيبي الأساسية ثابتة لا تتغيّر): ${d.konshSummary || 'مطابق للريسيبي القياسية'}`;
  kb.font = fnt(9.5, true, '92400E'); kb.fill = solid(DEC_XL.actual); kb.alignment = aln('right');
  kb.border = { right: { style: 'medium', color: { argb: 'FFD97706' } }, top: { style: 'thin', color: { argb: 'FFD97706' } }, bottom: { style: 'thin', color: { argb: 'FFD97706' } }, left: { style: 'thin', color: { argb: 'FFD97706' } } };
  ws.getRow(rr).height = Math.max(26, Math.ceil(String(kb.value).length / 80) * 15 + 10); rr++;
  if (o.notes) {
    ws.mergeCells(rr, 1, rr, ncols);
    const nc = ws.getCell(rr, 1); nc.value = `📝 ملاحظات الأمر: ${o.notes}`;
    nc.font = fnt(9, false, '2B1B14'); nc.fill = solid(DEC_XL.soft); nc.alignment = aln('right'); nc.border = bdr;
    ws.getRow(rr).height = Math.max(22, Math.ceil(String(o.notes).length / 90) * 14 + 8); rr++;
  }
  rr++;
  ws.mergeCells(rr, 1, rr, 2); ws.getCell(rr, 1).value = `مسؤول الإنتاج: ${o.operator || '____________'}`;
  ws.mergeCells(rr, 3, rr, 5); ws.getCell(rr, 3).value = `مسؤول الجودة: ${o.qa_operator || '____________'}`;
  ws.mergeCells(rr, 6, rr, 7); ws.getCell(rr, 6).value = 'اعتماد الإدارة: ____________';
  for (let c = 1; c <= ncols; c++) { ws.getCell(rr, c).font = fnt(9.5, true, '4A2E21'); ws.getCell(rr, c).alignment = aln('center'); }
  ws.views = [{ rightToLeft: true, showGridLines: true }];
  ws.pageSetup = { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 1, horizontalCentered: true };
  ws.pageSetUpPr = { fitToPage: true };
  ws.pageMargins = { left: 0.25, right: 0.25, top: 0.3, bottom: 0.3, header: 0.1, footer: 0.1 };
  try { ws.oddFooter.center.text = 'صفحة &P من &N'; ws.oddFooter.center.size = 9; ws.oddFooter.center.font = 'Calibri'; ws.oddHeader.center.text = `أمر إنتاج #${o.number} — ${r.name} (${r.code})`; ws.oddHeader.center.size = 9; ws.oddHeader.center.font = 'Calibri'; ws.oddHeader.center.color = '808080'; } catch(e){}

  // SHEET 2: إذن صرف الخامات (1×1 A4)
  const vRows = [];
  d.canonGroups.forEach(grp => grp.items.forEach(ing => {
    vRows.push([vRows.length + 1, ing.name + (ing._extra ? ' (تعويضي)' : (ing._add ? ' (ملحق)' : '')), grp.group.short, unit, +(ing.amt).toFixed(4), '', '', ing._isMod ? `تعديل فعلي (القياسي ${fmt(ing.stdAmt, 3)})` : ing.stage]);
  }));
  vRows.push(['', `الإجمالي (${vRows.length} صنف)`, '', unit, +(d.totalQty).toFixed(4), '', '', '']);
  decSheet(wb, decTruncSheetName(`#${o.number}_إذن_صرف`, 'إذن الصرف'), {
    title: `🧾 إذن صرف مخزن الخامات SR-${o.number} — ${r.name} (${r.code})`,
    subtitle: `التاريخ: ${o.date || '—'} | LOT: ${o.lot || '—'} | BATCH: ${o.batch || '—'} | إجمالي المنصرف: ${fmt(d.totalQty, 3)} ${unit}`,
    headers: ['م', 'الصنف', 'التصنيف', 'الوحدة', 'المطلوب', 'المنصرف فعليًا', 'رقم اللوط', 'ملاحظات'],
    rows: vRows, widths: [5, 30, 16, 8, 13, 14, 15, 24], fitHeight: 1, totalLastRow: true, actualCols: [5, 6],
    notes: d.hasConcheMods ? [{ label: 'تعديل فعلي بالكونش', value: d.konshSummary, actual: true }] : []
  });

  // SHEET 3: نسخة العامل بالمراحل (1×1 A4)
  const wRows = d.ings.map((ing, i) => [i + 1, ing.stage, ing.name + (ing._extra ? ' (تعويضي)' : (ing._add ? ' (ملحق)' : '')), +(ing.amt).toFixed(4), unit, '☐', '☐', ing._isMod ? `بدل ${fmt(ing.stdAmt, 3)}` : '']);
  wRows.push(['', '', 'الإجمالي الفعلي للباتش', +(d.totalQty).toFixed(4), unit, '', '', '']);
  decSheet(wb, decTruncSheetName(`#${o.number}_عامل`, 'نسخة العامل'), {
    title: `👷 كارت التشغيل (نسخة العامل) — أمر #${o.number} | ${r.name} (${r.code})`,
    subtitle: `التاريخ: ${o.date || '—'} | LOT: ${o.lot || '—'} | BATCH: ${o.batch || '—'} | الكمية: ${fmt(d.qty, 2)} ${unit}`,
    headers: ['#', 'المرحلة بالترتيب', 'الخامة', 'الوزن المطلوب', 'الوحدة', 'اتوزن', 'اتضاف', 'ملاحظات'],
    rows: wRows, widths: [5, 28, 30, 14, 8, 8, 8, 18], fitHeight: 1, totalLastRow: true,
    notes: d.hasConcheMods ? [{ label: '⚠️ تعديل فعلي بالكونش', value: d.konshSummary, actual: true }] : []
  });

  const xlsName = xlsxCleanName(`أمر_إنتاج_#${o.number || ''}_${r.code}_${r.name}_${d.qty}${unit}_${o.date || ''}`, `order_${o.number || ''}.xlsx`);
  if (await decDownloadWorkbook(wb, xlsName)) toast('✅ تم تصدير Excel الأمر (3 شيتات A4: مهندس + إذن صرف + عامل)', 'success');
};


// ===== تصدير Word (.doc) منسّق — نفس هوية المستندات الرسمية =====
const WORD_CSS = `
@page { size: A4; margin: 1.3cm 1.4cm; }
body { font-family: 'Segoe UI', Tahoma, Arial, sans-serif; font-size: 10.5pt; color: #1F1612; direction: rtl; }
.doc-head { background: #2B1B14; color: #FFFFFF; padding: 10px 14px; border-bottom: 3px solid #B88642; }
.doc-head .co { font-size: 10pt; color: #E7D5BC; }
.doc-head h1 { font-size: 16pt; margin: 3px 0 2px 0; }
.doc-head .sub { font-size: 9.5pt; color: #E7D5BC; }
table { border-collapse: collapse; width: 100%; margin: 8px 0; }
th { background: #4A2E21; color: #FFFFFF; font-size: 9.5pt; padding: 6px 7px; border: 1px solid #DFD5C9; }
td { border: 1px solid #DFD5C9; padding: 5px 7px; font-size: 10pt; vertical-align: middle; }
.meta td { background: #F7EFE2; font-size: 9.5pt; }
.meta td b { color: #2B1B14; }
.group td { font-weight: bold; font-size: 10pt; }
.total td { background: #F1E5D5; font-weight: bold; }
.mod td { background: #FEF3C7; }
.konsh { background: #FEF3C7; border: 1.5px solid #D97706; padding: 8px 10px; margin: 10px 0; font-size: 10pt; }
.note { background: #FAF6F1; border-right: 3px solid #B88642; padding: 7px 10px; margin: 8px 0; font-size: 9.5pt; }
.sect { background: #4A2E21; color: #FFFFFF; font-weight: bold; font-size: 11pt; padding: 5px 9px; margin: 12px 0 4px 0; }
.sigs td { height: 44px; text-align: center; font-weight: bold; font-size: 9.5pt; background: #FAF6F1; }
.foot { font-size: 8.5pt; color: #6B5E56; border-top: 1px dashed #CBBFA9; margin-top: 12px; padding-top: 5px; line-height: 1.7; }
.pagebreak { page-break-after: always; }
.chk { text-align: center; font-size: 12pt; }
`;
function _wordHeadHTML(d, title, kindKey) {
  const o = d.o, r = d.r;
  const ri = (typeof recipeRevisionInfo === 'function') ? recipeRevisionInfo(r) : { revision: 1, approvalStatus: 'approved', approvedBy: '' };
  const ci = (typeof printCopyInfo === 'function') ? printCopyInfo(kindKey) : null;
  return `<div class="doc-head"><div class="co">شركة جاناشتي بلس لتصنيع الشوكولاتة والسبريد — Ganachti Plus</div>`
    + `<h1>${esc(title)} — ${esc(r.name)}</h1>`
    + `<div class="sub">كود التركيبة: <b>${esc(r.code || o.code || '—')}</b> • النوع: ${esc(r.type || '—')} • الفئة: ${esc(r.category || '—')} • إصدار التركيبة: <b>v${esc(ri.revision)}</b> (${esc(ri.approvalStatus === 'draft' ? 'مسودة' : 'معتمدة')}${ri.approvedBy ? ' — ' + esc(ri.approvedBy) : ''})${ci ? ' • 🖨️ ' + esc(ci.label) : ''}</div></div>`;
}
function _wordFootHTML(d, kindLabel, kindKey) {
  const ci = (typeof printCopyInfo === 'function') ? printCopyInfo(kindKey) : null;
  const ui = (typeof _printUserInfo === 'function') ? _printUserInfo() : { name: '', role: '' };
  const ri = (typeof recipeRevisionInfo === 'function') ? recipeRevisionInfo(d.r) : { revision: 1, approvalStatus: 'approved' };
  return `<div class="foot">Ganachti Plus ERP • أمر #${esc(d.o.number)} • ${esc(d.r.code || d.o.code || '')} • ${esc(kindLabel)} • طُبع في: ${esc(new Date().toLocaleString('ar-EG-u-nu-latn'))}${ci ? ' • ' + esc(ci.label) : ''}<br>✍️ توقيع إلكتروني: ${esc(ui.name || '—')}${ui.role ? ' (' + esc(ui.role) + ')' : ''} • إصدار التركيبة v${esc(ri.revision)} (${esc(ri.approvalStatus === 'draft' ? 'مسودة' : 'معتمدة')})</div>`;
}
function _wordMetaTable(d) {
  const o = d.o;
  const cell = (l, v) => `<td><b>${esc(l)}:</b> ${esc(v)}</td>`;
  return `<table class="meta"><tr>`
    + cell('تاريخ الصب', o.date || '—') + cell('LOT', o.lot || '—') + cell('BATCH', o.batch || '—') + cell('EXP', o.exp || '—')
    + `</tr><tr>`
    + cell('تاريخ الكونش', o.conching_date || '—')
    + cell('كمية الأمر', fmt(d.qty, 2) + ' ' + d.unit + (d.baseMode ? ' (أساس)' : ''))
    + cell('الإجمالي الفعلي', fmt(d.totalQty, 3) + ' ' + d.unit)
    + cell('الحالة', o.status || '—')
    + `</tr></table>`;
}
function _wordKonshHTML(d) {
  return `<div class="konsh"><b>⚗️ الموضوع فعليًا في الكونش / التعديل الفعلي على هذه التشغيلة (الريسيبي الأساسية ثابتة لا تتغيّر):</b><br>${esc(d.konshSummary || 'مطابق للريسيبي القياسية (أو يُدوّن يدويًا عند التشغيل)')}</div>`;
}
function _wordSigsHTML(rows) {
  return `<table class="sigs">${rows.map(cells => '<tr>' + cells.map(c => `<td>${esc(c[0])}<br><span style="font-weight:normal;font-size:9pt;color:#6B5E56;">${esc(c[1] || 'الاسم والتوقيع')}</span></td>`).join('') + '</tr>').join('')}</table>`;
}
function _wordStepsHTML(d) {
  const r = d.r;
  const gen = (typeof defaultRecipeSteps === 'function') ? defaultRecipeSteps(r) : { productionSteps: [], qualityChecks: [], packagingSteps: [] };
  const list = v => (typeof officialListTexts === 'function') ? officialListTexts(v) : (v || []);
  const pSteps = list(r.productionSteps).length ? list(r.productionSteps) : gen.productionSteps;
  const qSteps = list(r.qualityChecks).length ? list(r.qualityChecks) : gen.qualityChecks;
  const pkSteps = list(r.packagingSteps).length ? list(r.packagingSteps) : gen.packagingSteps;
  const sec = (t, items) => items && items.length ? `<div class="sect">${esc(t)}</div><ol>${items.slice(0, 8).map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : '';
  return sec('🏭 خطوات الإنتاج', pSteps) + sec('🛡 فحوصات الجودة', qSteps) + sec('📦 التغليف والتعبئة', pkSteps);
}
function buildWordOrderHTML(id, types) {
  const d = officialOrderData(id);
  if (!d) return null;
  types = types || ['eng'];
  try { registerOfficialPrint(d, types); } catch (e) {}
  const o = d.o, r = d.r;
  const pages = [];
  if (types.includes('eng')) {
    let seq = 0;
    const rows = d.canonGroups.map(grp => {
      const g = grp.group;
      let h = `<tr class="group"><td colspan="7" style="background:${esc(g.bg)};color:${esc(g.text)};">${esc(g.ico)} ${esc(g.order)}. ${esc(g.label)} (${grp.items.length})</td></tr>`;
      grp.items.forEach(ing => {
        seq++;
        const mod = ing._extra ? ' (تعويضي)' : (ing._add ? ' (ملحق)' : '');
        const act = ing._extra ? ('<b>' + esc(officialAmtTxt(ing.amt, d.unit)) + '</b>') : (ing._isMod ? ('<b>' + esc(officialAmtTxt(ing.amt, d.unit)) + '</b> (' + esc(fmt(ing.amt - ing.stdAmt, 3)) + ')') : '');
        h += `<tr${ing._isMod || ing._extra ? ' class="mod"' : ''}><td style="text-align:center;">${seq}</td><td><b>${esc(ing.name)}</b>${esc(mod)}</td><td>${esc(ing.stage)}</td><td style="text-align:center;">${esc((typeof officialPctTxt === 'function') ? officialPctTxt(ing).replace(/<[^>]+>/g, '') : fmt(ing.stdPct, 2) + '%')}</td><td style="text-align:center;">${esc(officialAmtTxt(ing._extra ? 0 : ing.stdAmt, d.unit))}</td><td style="text-align:center;">${act}</td><td class="chk">☐</td></tr>`;
      });
      return h;
    }).join('');
    pages.push(_wordHeadHTML(d, 'أمر إنتاج رسمي', 'eng') + _wordMetaTable(d)
      + `<table><tr><th style="width:4%;">#</th><th style="width:24%;">المكوّن</th><th style="width:17%;">مرحلة الإضافة</th><th style="width:10%;">النسبة</th><th style="width:14%;">القياسي (ثابت)</th><th style="width:24%;">الموضوع فعليًا في الكونش</th><th style="width:7%;">تم</th></tr>${rows}`
      + `<tr class="total"><td></td><td>الإجمالي الكلي (${seq} بند${d.baseMode ? ' — نظام أساس' : ''})</td><td></td><td style="text-align:center;">${fmt(d.totalStdPct, 2)}%</td><td style="text-align:center;">${fmt(d.totalStdQty, 3)} ${esc(d.unit)}</td><td style="text-align:center;">${fmt(d.totalQty, 3)} ${esc(d.unit)}</td><td></td></tr></table>`
      + _wordKonshHTML(d)
      + _wordStepsHTML(d)
      + ((r.notes || '').trim() ? `<div class="note"><b>ملاحظات التركيبة:</b> ${esc(r.notes)}</div>` : '')
      + ((o.notes || '').trim() ? `<div class="note"><b>ملاحظات الأمر:</b> ${esc(o.notes)}</div>` : '')
      + _wordSigsHTML([[['مسؤول الإنتاج', o.operator || ''], ['مسؤول الجودة', o.qa_operator || ''], ['اعتماد الإدارة', ''], ['الصبّ / المراجعة', o.prod_reviewer || '']]])
      + _wordFootHTML(d, 'نسخة المهندس', 'eng'));
  }
  if (types.includes('voucher')) {
    let seq = 0;
    const rows = d.canonGroups.map(grp => grp.items.map(ing => {
      seq++;
      const note = ing._isMod ? `تعديل فعلي (القياسي ${fmt(ing.stdAmt, 3)})` : ing.stage;
      return `<tr${ing._isMod || ing._extra ? ' class="mod"' : ''}><td style="text-align:center;">${seq}</td><td><b>${esc(ing.name)}</b>${ing._add ? ' (ملحق)' : ''}${ing._extra ? ' (تعويضي)' : ''}</td><td style="text-align:center;">${esc(d.unit)}</td><td style="text-align:center;"><b>${fmt(ing.amt, 3)}</b></td><td></td><td></td><td>${esc(note)}</td></tr>`;
    }).join('')).join('');
    pages.push(_wordHeadHTML(d, 'إذن صرف خامات', 'voucher')
      + `<table class="meta"><tr><td><b>رقم إذن الصرف:</b> SR-${esc(o.number)}</td><td><b>تاريخ الإذن:</b> ${esc(o.date || '—')}</td><td><b>الإدارة الطالبة:</b> الإنتاج</td><td><b>المخزن الصارف:</b> مخزن الخامات</td></tr><tr><td><b>أمر الإنتاج:</b> #${esc(o.number)} (${esc(r.code || o.code || '')})</td><td><b>LOT / BATCH:</b> ${esc(o.lot || '—')} / ${esc(o.batch || '—')}</td><td><b>كمية الأمر:</b> ${fmt(d.qty, 2)} ${esc(d.unit)}</td><td><b>إجمالي المنصرف المطلوب:</b> ${fmt(d.totalQty, 3)} ${esc(d.unit)}</td></tr></table>`
      + `<table><tr><th style="width:4%;">م</th><th style="width:27%;">الصنف</th><th style="width:8%;">الوحدة</th><th style="width:14%;">الكمية المطلوبة</th><th style="width:15%;">المنصرف فعليًا</th><th style="width:14%;">رقم اللوط</th><th style="width:18%;">ملاحظات / المرحلة</th></tr>${rows}`
      + `<tr class="total"><td></td><td>إجمالي بنود الصرف (${seq} صنف)</td><td style="text-align:center;">${esc(d.unit)}</td><td style="text-align:center;">${fmt(d.totalQty, 3)}</td><td></td><td></td><td></td></tr></table>`
      + (d.hasConcheMods ? _wordKonshHTML(d) : '')
      + `<div class="note"><b>تعليمات الصرف:</b> تُصرف الكميات الفعلية المطلوبة أعلاه من مخزن الخامات (مشمول بها أي بدائل أو تعويضات معتمدة للكونش)، ويُدوّن المنصرف فعليًا ورقم اللوط لكل صنف عند الصرف. عند نقص أي صنف يُبلَّغ الإنتاج فورًا قبل صرف بديل.</div>`
      + _wordSigsHTML([[['طلب الإنتاج', o.operator || ''], ['اعتماد مدير الإنتاج', ''], ['صرف أمين المخزن', ''], ['المستلم', o.prod_maker || '']]])
      + `<div class="foot">ختم مخزن الخامات: ____________ &nbsp;&nbsp;•&nbsp;&nbsp; </div>`
      + _wordFootHTML(d, 'إذن صرف الخامات', 'voucher'));
  }
  if (types.includes('worker')) {
    const groups = [];
    d.ings.forEach(ing => {
      const last = groups[groups.length - 1];
      if (last && last.stage === ing.stage) last.items.push(ing);
      else groups.push({ stage: ing.stage, items: [ing] });
    });
    const body = groups.map((g, gi) => {
      const rows = g.items.map(ing => `<tr${ing._isMod || ing._extra ? ' class="mod"' : ''}><td><b>${esc(ing.name)}</b>${ing._add ? ' (ملحق)' : ''}${ing._extra ? ' (تعويضي)' : ''}${ing._isMod ? ' — بدل ' + esc(fmt(ing.stdAmt, 3)) : ''}</td><td style="text-align:center;"><b>${esc(officialAmtTxt(ing.amt, d.unit))}</b></td><td class="chk">☐</td><td class="chk">☐</td></tr>`).join('');
      return `<div class="sect">${gi + 1}. ${esc(g.stage)}</div><table><tr><th style="width:52%;">الخامة</th><th style="width:22%;">الكمية</th><th style="width:13%;">اتوزن</th><th style="width:13%;">اتضاف</th></tr>${rows}</table>`;
    }).join('');
    pages.push(_wordHeadHTML(d, 'كارت تشغيل', 'worker') + _wordMetaTable(d)
      + body
      + `<table><tr class="total"><td>الإجمالي الفعلي للباتش</td><td style="text-align:center;">${fmt(d.totalQty, 3)} ${esc(d.unit)}</td><td></td><td></td></tr></table>`
      + _wordKonshHTML(d)
      + _wordSigsHTML([[['صنع الباتش', o.prod_maker || ''], ['وقت البدء / الانتهاء', '__ : __ / __ : __'], ['المراجعة النهائية', o.prod_reviewer || '']]])
      + _wordFootHTML(d, 'نسخة العامل', 'worker'));
  }
  const kindName = types.length > 1 ? ('أمر إنتاج #' + o.number) : ((types[0] === 'voucher' ? 'إذن صرف' : types[0] === 'worker' ? 'نسخة العامل' : 'نسخة المهندس') + ' #' + o.number);
  return '<!DOCTYPE html><html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" dir="rtl" lang="ar"><head><meta charset="utf-8"><title>'
    + esc(kindName + ' — ' + (r.name || '')) + '</title><style>' + WORD_CSS + '</style></head><body>'
    + pages.map((pg, i) => pg + (i < pages.length - 1 ? '<div class="pagebreak"></div>' : '')).join('')
    + '</body></html>';
}
window.exportOrderWord = async function(id, mode) {
  mode = mode || 'all';
  const o = STATE.orders.orders.find(x => x.id === id);
  if (!o) { toast('الأمر مش موجود', 'danger'); return; }
  const r = orderRecipe(o);
  if (!r) { toast('الريسيبي مش موجود', 'danger'); return; }
  const map = { voucher: ['voucher'], worker: ['worker'], eng: ['eng'], both: ['voucher', 'eng'], all: ['voucher', 'worker', 'eng'] };
  const types = map[mode] || ['eng'];
  const html = buildWordOrderHTML(id, types);
  if (!html) { toast('تعذر تجهيز بيانات الأمر', 'danger'); return; }
  const tagMap = { worker: 'نسخة_العامل_', eng: 'نسخة_المهندس_', voucher: 'إذن_صرف_', all: 'أمر_إنتاج_' };
  const fname = pdfCleanName(`${tagMap[mode] || 'أمر_إنتاج_'}#${o.number}_${r.code}_${r.name}_${fmt(o.quantity, 2)}${o.unit || 'كجم'}_${o.date || ''}`, 'order.doc').replace(/\.pdf$/i, '.doc');
  triggerBlobDownload(new Blob(['\ufeff' + html], { type: 'application/msword' }), fname);
  toast('✅ تم تصدير Word: ' + fname, 'success');
};
function buildWordRecipeHTML(r) {
  const ri = (typeof recipeRevisionInfo === 'function') ? recipeRevisionInfo(r) : { revision: 1, approvalStatus: 'approved', approvedBy: '' };
  const all = (typeof collectAllIngredients === 'function') ? collectAllIngredients(r) : (r.ingredients || []);
  const rows = all.map((i, idx) => {
    const pct = Number(i.percentage ?? i.pct) || 0;
    return `<tr${idx % 2 ? ' class="mod"' : ''}><td style="text-align:center;">${idx + 1}</td><td><b>${esc(i.name || i.n || '')}</b></td><td>${esc(i.cat || '')}</td><td style="text-align:center;">${fmt(pct, pct > 0 && pct < 0.01 ? 4 : 2)}%</td><td style="text-align:center;">${fmt(pct, 3)} كجم</td></tr>`;
  }).join('');
  const totalPct = all.reduce((a, i) => a + (Number(i.percentage ?? i.pct) || 0), 0);
  const gen = (typeof defaultRecipeSteps === 'function') ? defaultRecipeSteps(r) : { productionSteps: [], qualityChecks: [], packagingSteps: [] };
  const list = v => (typeof officialListTexts === 'function') ? officialListTexts(v) : (v || []);
  const sec = (t, items) => items && items.length ? `<div class="sect">${esc(t)}</div><ol>${items.slice(0, 10).map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : '';
  const pSteps = list(r.productionSteps).length ? list(r.productionSteps) : gen.productionSteps;
  const qSteps = list(r.qualityChecks).length ? list(r.qualityChecks) : gen.qualityChecks;
  const pkSteps = list(r.packagingSteps).length ? list(r.packagingSteps) : gen.packagingSteps;
  return '<!DOCTYPE html><html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" dir="rtl" lang="ar"><head><meta charset="utf-8"><title>'
    + esc('تركيبة ' + (r.code || '') + ' — ' + (r.name || '')) + '</title><style>' + WORD_CSS + '</style></head><body>'
    + `<div class="doc-head"><div class="co">شركة جاناشتي بلس لتصنيع الشوكولاتة والسبريد — Ganachti Plus</div><h1>🍫 تركيبة — ${esc(r.name)}</h1><div class="sub">كود التركيبة: <b>${esc(r.code || '—')}</b> • النوع: ${esc(r.type || '—')} • الفئة: ${esc(r.category || '—')} • إصدار التركيبة: <b>v${esc(ri.revision)}</b> (${esc(ri.approvalStatus === 'draft' ? 'مسودة' : 'معتمدة')}${ri.approvedBy ? ' — ' + esc(ri.approvedBy) : ''})</div></div>`
    + `<table class="meta"><tr><td><b>الوحدة:</b> ${esc(r.unit || 'كجم')}</td><td><b>عدد المكونات:</b> ${all.length}</td><td><b>نسبة التركيبة:</b> ${fmt(totalPct, 2)}%</td><td><b>الكمية المرجعية:</b> 100 كجم</td></tr></table>`
    + `<table><tr><th style="width:5%;">#</th><th style="width:42%;">المكوّن</th><th style="width:18%;">التصنيف</th><th style="width:15%;">النسبة %</th><th style="width:20%;">لكل 100 كجم</th></tr>${rows}`
    + `<tr class="total"><td></td><td>الإجمالي (${all.length} مكوّن)</td><td></td><td style="text-align:center;">${fmt(totalPct, 2)}%</td><td style="text-align:center;">${fmt(totalPct, 3)} كجم</td></tr></table>`
    + sec('🏭 خطوات الإنتاج', pSteps) + sec('🛡 فحوصات الجودة', qSteps) + sec('📦 التغليف والتعبئة', pkSteps)
    + ((r.notes || '').trim() ? `<div class="note"><b>ملاحظات التركيبة:</b> ${esc(r.notes)}</div>` : '')
    + `<table class="sigs"><tr><td>اعتماد التركيبة<br><span style="font-weight:normal;font-size:9pt;color:#6B5E56;">${esc(ri.approvedBy || 'الاسم والتوقيع')}</span></td><td>مسؤول الإنتاج<br><span style="font-weight:normal;font-size:9pt;color:#6B5E56;">الاسم والتوقيع</span></td></tr></table>`
    + `<div class="foot">Ganachti Plus ERP • مستند تركيبة ${esc(r.code || '')} • إصدار v${esc(ri.revision)} • صُدّر في: ${esc(new Date().toLocaleString('ar-EG-u-nu-latn'))}</div>`
    + '</body></html>';
}
window.exportRecipeWord = async function(id) {
  const r = STATE.recipes.recipes.find(x => x.id === id);
  if (!r) { toast('الريسيبي مش موجود', 'danger'); return; }
  const html = buildWordRecipeHTML(r);
  const fname = pdfCleanName(`تركيبة_${r.code || ''}_${r.name || ''}`, 'recipe.doc').replace(/\.pdf$/i, '.doc');
  triggerBlobDownload(new Blob(['\ufeff' + html], { type: 'application/msword' }), fname);
  toast('✅ تم تصدير Word: ' + fname, 'success');
};

// ===== تصدير كل أوامر الإنتاج =====
window.exportAllOrdersExcel = async function() {
  if (typeof ExcelJS === 'undefined') { toast('مكتبة Excel غير محملة بعد', 'danger'); return; }
  (STATE.orders.orders || []).forEach((o, i) => { if (o.number === undefined || o.number === null) o.number = i + 1; });
  const ordersSorted = (STATE.orders.orders || []).slice().sort((a,b) => Number(a.number||0) - Number(b.number||0));
  const wb = new ExcelJS.Workbook();
  wb.title = 'كل أوامر الإنتاج';
  const headers = ['رقم الأمر', 'التاريخ', 'الريسيبي', 'الكود', 'الكمية', 'الوحدة', 'LOT', 'BATCH', 'EXP', 'الحالة', 'ملاحظات', 'الموضوع فعليًا في الكونش'];
  const rows = ordersSorted.map(o => [
    Number(o.number) || o.number, o.date || '', o.recipe_name || '', o.code || (orderRecipe(o) ? orderRecipe(o).code : ''),
    Number(o.quantity) || 0, o.unit || 'كجم', o.lot || '', o.batch || '', o.exp || '', o.status || '', o.notes || '', o.konshActual || ''
  ]);
  decSheet(wb, 'الأوامر', { headers, rows, widths:[10,12,40,9,10,8,16,10,12,14,32,90], landscape:true, actualCols:[11] });
  const consHeaders = ['رقم الأمر', 'التاريخ', 'الريسيبي', 'الكمية المعلنة', 'المكوّن', 'النوع', 'النسبة %', 'الكمية (كجم)', 'الموضوع فعليًا في الكونش'];
  const cons = [];
  ordersSorted.forEach(o => {
    const rr = orderRecipe(o) || (STATE.recipes.recipes || []).find(x => x.id === o.recipe_id);
    if (!rr) return;
    const qty = Number(o.quantity) || 0;
    orderedIngredientsWithAdds(rr).forEach(i => {
      const p = Number(i.percentage ?? i.pct) || 0;
      cons.push([Number(o.number)||o.number, o.date || '', rr.name + ' (' + rr.code + ')', qty, (i.name || i.n || '') + (i._add ? ' (ملحق)' : ''), i._add ? 'ملحق' : 'أساسي', p, Number((p/100*qty).toFixed(6)), '']);
    });
  });
  decSheet(wb, 'مكونات الأوامر', { headers:consHeaders, rows:cons, widths:[10,12,36,14,34,10,11,13,28], landscape:true, actualCols:[8] });
  const konshRows = ordersSorted.filter(o => (o.konshActual || '').trim()).map(o => [Number(o.number)||o.number, o.date || '', o.recipe_name || '', o.konshActual || '']);
  decSheet(wb, 'الموضوع فعليًا في الكونش', { headers:['رقم الأمر', 'التاريخ', 'الريسيبي', 'التعديل الفعلي'], rows:konshRows, widths:[10,12,40,120], landscape:true, actualCols:[3] });
  if (await decDownloadWorkbook(wb, `كل_أوامر_الإنتاج_${new Date().toISOString().slice(0,10)}.xlsx`)) toast(`✅ تم تصدير ${ordersSorted.length} أمر بمكوّنات التركيبة والملحقات`, 'success');
};

// ===== مركز التصدير: أدوات PDF/Excel موحدة لكل بيانات البرنامج =====
function openExportPrintWindow(title, subtitle, bodyHtml) {
  // الطريقة الموثوقة: نفس مسار PDF المباشر (html2pdf) — بيحفظ الملف على الجهاز علطول
  exportReportPDF(title, subtitle || '', bodyHtml, pdfCleanName(String(title || 'تقرير').replace(/\s+/g, '_'), 'report.pdf'));
  return true;
}
