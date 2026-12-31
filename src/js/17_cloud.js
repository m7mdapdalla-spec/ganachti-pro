// ===== MODULE 17_cloud.js — المزامنة السحابية Google Drive لكل ملف (WP-7) =====
// =========================================================
// 🫙 JAR SIZE LOGIC - حساب أحجام البرطمانات
// =========================================================
// قواعد تحديد حجم البرطمان حسب اسم/نوع الوصفة (مستخرجة من وصف المصنع)
const JAR_SIZE_RULES = [
  // 210g - الحلاوة / 220g - المربى (تحديث 2024-12-16 - أعلى أولوية)
  { size: 210, label: 'حلاوة طحينية', match: r => (r.category === 'حلاوة') || /حلاو/i.test(r.name || '') },
  { size: 220, label: 'مربى', match: r => (r.category === 'مربى') || /مرب[ىي]/i.test(r.name || '') },
  // 200g - السبريدات الأساسية
  { size: 200, label: 'سبريد كابتشينو', match: r => /كابتش|كابوتش/i.test(r.name) },
  { size: 200, label: 'سبريد إيليت', match: r => /ايليت|إيليت|elite/i.test(r.name) },
  { size: 200, label: 'سبريد قهوة تركي', match: r => /(قهوه|قهوة).*(تركي|تركى)/i.test(r.name) },
  { size: 200, label: 'زبدة فول سوداني', match: r => /(زبد|زبدة).*(فول|سوداني)/i.test(r.name) },
  { size: 200, label: 'زبدة بندق', match: r => /(زبد|زبدة).*بندق/i.test(r.name) && !/لوز/.test(r.name) },
  // 190g - زبدة لوز
  { size: 190, label: 'زبدة لوز', match: r => /(زبد|زبدة).*لوز/i.test(r.name) },
  // 250g - سبريد بدون زيت
  { size: 250, label: 'سبريد بدون زيت', match: r => /بدون\s*زيت/i.test(r.name) },
  // 180g - سكر تمر سادة
  { size: 180, label: 'سكر تمر سادة', match: r => /سكر\s*تمر/i.test(r.name) && /(ساد|عادي|plain)/i.test(r.name) },
  // 330g - باقي البودر (كلاسيك، نسكافيه، قرفه، جنزبيل، كاكاو، حليب)
  { size: 330, label: 'بودر/مشروب', match: r => {
    const t = (r.type || '').toLowerCase();
    const n = (r.name || '').toLowerCase();
    if (t.includes('بودر') || t.includes('مشروب')) return true;
    if (/(كلاسيك|نسكافيه|قرفه|قرفة|جنزبيل)/i.test(n)) return true;
    if (/سكر\s*تمر/i.test(n) && /(حليب|نسكافيه|قرفه|قرفة|جنزبيل|كاكاو)/i.test(n)) return true;
    return false;
  }},
  // الشوكولاتة (مش في برطمان - في علب)
  { size: 0, label: 'شوكولاتة (علبة - مش برطمان)', match: r => /شوكولاته|شوكولاتة|chocolate/i.test(r.name) && !/سبريد/.test(r.name) },
  // 350g - الافتراضي للسبريدات الإضافية
  { size: 350, label: 'سبريد إضافي', match: r => /سبريد|spread/i.test(r.name) || (r.type || '').includes('سبريد') },
];

function detectJarSize(recipe) {
  if (!recipe) return { size: 0, label: 'غير محدد' };
  // أولوية للتعديل اليدوي
  if (recipe.jarSize && recipe.jarSize > 0) return { size: recipe.jarSize, label: 'محدد يدوياً', manual: true };
  // البحث في القواعد
  for (const rule of JAR_SIZE_RULES) {
    if (rule.match(recipe)) return { size: rule.size, label: rule.label };
  }
  return { size: 0, label: 'غير محدد - يحتاج تعديل يدوي' };
}

function calcJarsFromOrder(order, recipe) {
  if (!order || !recipe) return null;
  const qtyKg = Number(order.quantity) || 0;
  if (qtyKg <= 0) return null;
  const jar = detectJarSize(recipe);
  if (!jar.size) return { ...jar, count: 0, totalGrams: qtyKg * 1000 };
  const totalGrams = qtyKg * 1000;
  const count = Math.floor(totalGrams / jar.size);
  const remainder = totalGrams - (count * jar.size);
  return { ...jar, count, totalGrams, remainder };
}

function jarsBadgeHtml(order) {
  const r = STATE.recipes.recipes.find(x => x.id === order.recipe_id);
  if (!r) return '';
  const j = calcJarsFromOrder(order, r);
  if (!j) return '';
  if (j.size === 0 && /شوكولاته|شوكولاتة/i.test(r.name || '')) {
    return `<span style="display:inline-block;background:#7C3AED;color:white;padding:2px 8px;border-radius:10px;font-size:11px;font-weight:700;margin-right:6px;" title="${esc(j.label)}">🍫 شوكولاتة</span>`;
  }
  if (!j.size) {
    return `<span style="display:inline-block;background:var(--muted);color:white;padding:2px 8px;border-radius:10px;font-size:11px;font-weight:700;margin-right:6px;" title="${esc(j.label)}">⚠️ حجم غير محدد</span>`;
  }
  return `<span style="display:inline-block;background:var(--success);color:white;padding:2px 8px;border-radius:10px;font-size:11px;font-weight:700;margin-right:6px;" title="${esc(j.label)} - ${j.size}g">🫙 ${j.count} برطمان × ${j.size}g</span>`;
}

function openJarBreakdown(orderId) {
  const o = STATE.orders.orders.find(x => x.id === orderId);
  if (!o) return;
  const r = orderRecipe(o);
  if (!r) { toast('الريسيبي محذوف', 'danger'); return; }
  const j = calcJarsFromOrder(o, r);
  if (!j) { toast('لا يمكن حساب البرطمانات', 'danger'); return; }
  const qtyKg = Number(o.quantity) || 0;
  const totalGrams = qtyKg * 1000;
  const ings = (r.ingredients || []);
  const totalPct = ings.reduce((s, i) => s + (Number(i.percentage) || 0), 0);

  // حساب الكميات لكل برطمان وللباتش الكلي
  const rows = ings.map(ing => {
    const pct = Number(ing.percentage) || 0;
    const totalIngGrams = (pct / 100) * totalGrams;
    const perJarGrams = j.size > 0 ? (pct / 100) * j.size : 0;
    return { name: ing.name, pct, totalIngGrams, perJarGrams };
  });

  const isJarProduct = j.size > 0;
  const isChocolate = /شوكولاته|شوكولاتة/i.test(r.name || '') && !/سبريد/.test(r.name || '');

  const bodyHtml = `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px;">
      <div style="background:var(--bg-2);padding:10px 14px;border-radius:10px;border-right:3px solid var(--primary);">
        <div style="font-size:11px;color:var(--text-3);">الوصفة</div>
        <div style="font-size:14px;font-weight:700;color:var(--primary);">${esc(r.code||'')} - ${esc(r.name||'')}</div>
      </div>
      <div style="background:var(--bg-2);padding:10px 14px;border-radius:10px;border-right:3px solid var(--info);">
        <div style="font-size:11px;color:var(--text-3);">كمية الباتش</div>
        <div style="font-size:18px;font-weight:800;color:var(--info);">${fmt(qtyKg, 2)} <small>كجم</small></div>
        <div style="font-size:11px;color:var(--text-3);">= ${fmt(totalGrams, 0)} جرام</div>
      </div>
      ${isJarProduct ? `
        <div style="background:var(--bg-2);padding:10px 14px;border-radius:10px;border-right:3px solid var(--success);">
          <div style="font-size:11px;color:var(--text-3);">حجم البرطمان</div>
          <div style="font-size:18px;font-weight:800;color:var(--success);">${j.size} <small>جرام</small></div>
          <div style="font-size:11px;color:var(--text-3);">${esc(j.label)}${j.manual ? ' ✏️' : ''}</div>
        </div>
        <div style="background:var(--bg-2);padding:10px 14px;border-radius:10px;border-right:3px solid var(--warning);">
          <div style="font-size:11px;color:var(--text-3);">عدد البرطمانات</div>
          <div style="font-size:22px;font-weight:800;color:var(--warning);">${j.count} 🫙</div>
          ${j.remainder > 0 ? `<div style="font-size:11px;color:var(--danger);">+ متبقي ${fmt(j.remainder, 1)}g</div>` : '<div style="font-size:11px;color:var(--success);">✅ مفيش متبقي</div>'}
        </div>
      ` : (isChocolate ? `
        <div style="background:var(--bg-2);padding:10px 14px;border-radius:10px;border-right:3px solid #7C3AED;grid-column:span 2;">
          <div style="font-size:11px;color:var(--text-3);">منتج شوكولاتة 🍫</div>
          <div style="font-size:14px;font-weight:700;color:#7C3AED;">يُصب في قوالب (مش برطمانات)</div>
          <div style="font-size:11px;color:var(--text-3);">حسب الباتش: ${fmt(qtyKg, 2)} كجم</div>
        </div>
      ` : `
        <div style="background:var(--warning-soft);padding:10px 14px;border-radius:10px;border-right:3px solid var(--warning);grid-column:span 2;">
          <div style="font-size:13px;color:var(--warning);font-weight:700;">⚠️ حجم البرطمان غير محدد لهذه الوصفة</div>
          <div style="font-size:11px;color:var(--text-3);">عدل الوصفة وحدد الـ jarSize يدوياً، أو راجع قواعد JAR_SIZE_RULES</div>
        </div>
      `)}
    </div>

    <div style="background:var(--bg-2);padding:10px 14px;border-radius:8px;margin-bottom:14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
      <span style="color:var(--text-2);font-weight:600;font-size:13px;">✏️ حجم البرطمان لهذه الوصفة:</span>
      <input type="number" id="jbOverride" value="${recipe_jarSize_default(r)}" min="0" step="10" style="width:100px;padding:6px 9px;background:var(--bg-1);border:1px solid var(--border);border-radius:6px;color:var(--text);">
      <span style="font-size:11px;color:var(--muted);">جرام (0 = استخدم القاعدة التلقائية)</span>
      <button class="btn primary sm" onclick="saveJarOverride('${r.id}', document.getElementById('jbOverride').value)">💾 حفظ في الوصفة</button>
    </div>

    <h4 style="color:var(--primary);margin-bottom:8px;font-size:14px;">📊 توزيع المكونات</h4>
    <table style="width:100%;border-collapse:collapse;background:var(--surface);border-radius:10px;overflow:hidden;border:1px solid var(--border);">
      <thead>
        <tr style="background:var(--bg-2);">
          <th style="padding:9px;text-align:right;font-size:12px;color:var(--text-2);">المكون</th>
          <th style="padding:9px;text-align:center;font-size:12px;color:var(--text-2);">النسبة</th>
          <th style="padding:9px;text-align:center;font-size:12px;color:var(--text-2);">إجمالي الباتش</th>
          ${isJarProduct ? '<th style="padding:9px;text-align:center;font-size:12px;color:var(--text-2);background:var(--success-soft);">📌 لكل برطمان واحد</th>' : ''}
        </tr>
      </thead>
      <tbody>
        ${rows.map(row => `
          <tr style="border-top:1px solid var(--border);">
            <td style="padding:9px;font-size:13px;font-weight:600;">${esc(row.name)}</td>
            <td style="padding:9px;text-align:center;font-size:13px;color:var(--text-3);">${row.pct}%</td>
            <td style="padding:9px;text-align:center;font-size:13px;">
              <strong>${fmt(row.totalIngGrams / 1000, 3)}</strong> <small style="color:var(--muted);">كجم</small>
              <div style="font-size:11px;color:var(--text-3);">= ${fmt(row.totalIngGrams, 1)} جرام</div>
            </td>
            ${isJarProduct ? `<td style="padding:9px;text-align:center;font-size:13px;background:rgba(16,185,129,0.05);">
              <strong style="color:var(--success);font-size:14px;">${fmt(row.perJarGrams, 2)}</strong> <small style="color:var(--muted);">جرام</small>
              <div style="font-size:11px;color:var(--text-3);">= ${fmt(row.perJarGrams / 1000, 4)} كجم</div>
            </td>` : ''}
          </tr>
        `).join('')}
        <tr style="border-top:2px solid var(--primary);background:var(--primary-soft);font-weight:800;">
          <td style="padding:11px;font-size:13px;">📊 الإجمالي</td>
          <td style="padding:11px;text-align:center;">${totalPct}%</td>
          <td style="padding:11px;text-align:center;">
            <strong>${fmt(qtyKg, 2)}</strong> <small>كجم</small>
            <div style="font-size:11px;">= ${fmt(totalGrams, 0)} جرام</div>
          </td>
          ${isJarProduct ? `<td style="padding:11px;text-align:center;background:var(--success-soft);">
            <strong style="color:var(--success);">${j.size}</strong> <small>جرام/برطمان</small>
            <div style="font-size:11px;">× ${j.count} برطمان</div>
          </td>` : ''}
        </tr>
      </tbody>
    </table>

    ${isJarProduct ? `
      <div style="margin-top:14px;background:var(--info-soft);padding:10px 14px;border-radius:8px;font-size:12px;color:var(--text-2);">
        💡 <strong>ملحوظة:</strong> الكميات لكل برطمان هي قبل الإضافات (الليثيسين، PGPR، الملح، الهيمونة). الإضافات تُضاف على إجمالي الكونش، مش لكل برطمان.
      </div>
    ` : ''}
  `;

  openModal(`🫙 توزيع البرطمان - أمر #${o.number}`, bodyHtml, null);
  // إخفاء زر الحفظ (مفيش حفظ هنا، عرض فقط)
  setTimeout(() => {
    const sb = document.getElementById('modalSave');
    if (sb) sb.style.display = 'none';
  }, 50);
}

function recipe_jarSize_default(r) {
  if (r.jarSize) return r.jarSize;
  // حلاوة 210 جم - مربى 220 جم (تحديث 2024-12-16)
  if ((r.category === 'حلاوة') || /حلاو/i.test(r.name || '')) return 210;
  if ((r.category === 'مربى') || /مرب[ىي]/i.test(r.name || '')) return 220;
  const j = detectJarSize(r);
  return j.size || 0;
}

async function saveJarOverride(recipeId, valueStr) {
  if (typeof requireDo === 'function' && !requireDo('jar.override')) return;
  const value = parseInt(valueStr) || 0;
  const r = STATE.recipes.recipes.find(x => x.id === recipeId);
  if (!r) { toast('الوصفة غير موجودة', 'danger'); return; }
  const _beforeJar = _deepCloneCfp(r);
  if (value === 0) {
    delete r.jarSize;
    toast('✅ تم إزالة التعديل اليدوي - سيتم استخدام القاعدة التلقائية', 'success');
  } else {
    r.jarSize = value;
    toast(`✅ تم حفظ حجم البرطمان: ${value}g`, 'success');
  }
  r.updated_at = new Date().toISOString();
  bumpRecipeRevision(r);
  await saveRecipes();
  try { await auditDiff('recipe.jarOverride', 'تعديل حجم برطمان التركيبة ' + (r.code || '') + ' — إصدار جديد v' + r.revision, _beforeJar, r, { code: r.code, revision: r.revision }); } catch (e) {}
  // إعادة فتح النافذة بقيم محدثة
  const o = STATE.orders.orders.find(x => x.recipe_id === recipeId);
  closeModal();
  renderOrders();
  if (o) setTimeout(() => openJarBreakdown(o.id), 200);
}

// ============== ☁️ المزامنة السحابية (Google Drive) ==============
// البيانات تتخزن في مساحة خاصة مخفية داخل حساب جوجل بتاعك (appDataFolder)
// وتسري بين اللاب والفون في ثواني. محتاجة Client ID من Google Cloud Console.
const CLOUD_DEFAULT_CLIENT_ID = '971560015940-3l4ppcj515dgu73jja20o0r9hph668em.apps.googleusercontent.com';
const CLOUD_SCOPES = 'https://www.googleapis.com/auth/drive.appdata';
const CLOUD_FILES = DATA_FILES.slice();
let _cloudToken = null, _cloudTokenExp = 0, _cloudFileIds = {}, _cloudTokenClient = null, _cloudGisReady = false;
let _cloudPushTimer = null, _cloudPushing = false, _cloudPending = new Set(), _cloudLastPush = 0;

function _cloudDeviceId() {
  try {
    let id = localStorage.getItem('GANACHTI_DEVICE_ID');
    if (!id) { id = 'dev_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); localStorage.setItem('GANACHTI_DEVICE_ID', id); }
    return id;
  } catch (e) { return 'dev_unknown'; }
}
function cloudClientId() {
  try { const s = (STATE && STATE.proDb && STATE.proDb.settings) || {}; return s.cloudClientId || localStorage.getItem('GANACHTI_CLOUD_CLIENT_ID') || CLOUD_DEFAULT_CLIENT_ID; } catch (e) { return localStorage.getItem('GANACHTI_CLOUD_CLIENT_ID') || CLOUD_DEFAULT_CLIENT_ID; }
}
try { if (!localStorage.getItem('GANACHTI_CLOUD_CLIENT_ID')) localStorage.setItem('GANACHTI_CLOUD_CLIENT_ID', CLOUD_DEFAULT_CLIENT_ID); } catch (e) {}
function cloudSetClientId(id) {
  try {
    if (typeof ensureProDb === 'function') ensureProDb();
    if (STATE && STATE.proDb) { STATE.proDb.settings = STATE.proDb.settings || {}; STATE.proDb.settings.cloudClientId = id || ''; }
    localStorage.setItem('GANACHTI_CLOUD_CLIENT_ID', id || '');
    if (typeof saveProDb === 'function') saveProDb().catch(() => {});
  } catch (e) { try { localStorage.setItem('GANACHTI_CLOUD_CLIENT_ID', id || ''); } catch (e2) {} }
}
function cloudSignedIn() { return !!(_cloudToken && Date.now() < _cloudTokenExp); }
function cloudStatusText() {
  if (!cloudClientId()) return 'غير مفعّلة — اضغط دخول جوجل';
  if (cloudSignedIn()) return 'متصل ✅ (مزامنة تلقائية)';
  return 'جاهزة — اضغط دخول جوجل';
}
function cloudLoadScript(src) {
  return new Promise((res, rej) => {
    const exist = Array.from(document.querySelectorAll('script')).find(s => s.src === src);
    if (exist) return res();
    const s = document.createElement('script'); s.src = src; s.async = true; s.defer = true;
    s.onload = () => res(); s.onerror = () => rej(new Error('تعذر تحميل ' + src));
    document.head.appendChild(s);
  });
}
function _cloudRefreshLabel() {
  try { document.querySelectorAll('[data-cloud-status]').forEach(el => { el.textContent = 'Cloud: ' + cloudStatusText(); }); } catch (e) {}
}
async function cloudInit() {
  const cid = cloudClientId();
  if (!cid) return false;
  await cloudLoadScript('https://accounts.google.com/gsi/client');
  await new Promise((res, rej) => {
    let n = 0; const t = setInterval(() => {
      n++; if (window.google && google.accounts && google.accounts.oauth2) { clearInterval(t); res(); }
      else if (n > 100) { clearInterval(t); rej(new Error('تعذر تحميل خدمات جوجل')); }
    }, 100);
  });
  if (!_cloudTokenClient || _cloudTokenClient._cid !== cid) {
    _cloudTokenClient = google.accounts.oauth2.initTokenClient({
      client_id: cid,
      scope: CLOUD_SCOPES,
      callback: (resp) => {
        if (resp && resp.access_token) {
          _cloudToken = resp.access_token;
          _cloudTokenExp = Date.now() + ((Number(resp.expires_in) || 3600) - 120) * 1000;
          try { localStorage.setItem('GANACHTI_CLOUD_OK', '1'); } catch (e) {}
          _cloudRefreshLabel();
          toast('✅ تم تسجيل الدخول بجوجل — المزامنة شغالة', 'success');
          // after sign-in, pull remote then push local
          cloudPullThenPush().catch(() => {});
        } else if (resp && resp.error) {
          console.warn('cloud auth error', resp);
          if (resp.error === 'origin_mismatch') {
            try {
              openModal('☁️ لازم تضيف أصل الموقع في Google Cloud', `<div style="line-height:1.9;font-size:13px;">
                <p>الدخول فشل لأن الأصل ده مش مضاف في <b>Authorized JavaScript origins</b> في إعدادات OAuth Client.</p>
                <p>الأصل الحالي عندك: <code dir="ltr" style="background:var(--bg-2);padding:3px 7px;border-radius:6px;">${esc(location.origin)}</code></p>
                <p>روح Google Cloud Console → APIs & Services → Credentials → افتح <b>Ganachti Web</b> → أضف الأصل ده (+z Add URI) → Save. بعدين اعمل Refresh للصفحة وجرّب تاني.</p>
                <p style="color:var(--danger);">لو العنوان بيبدأ بـ <code>file://</code> لازم تفتح البرنامج من <code>http://127.0.0.1:8765</code> عن طريق START_CLOUD_UPLOAD.bat — Google مش بيسمح بـ file://.</p>
              </div>`);
            } catch (e) { toast('origin_mismatch: أضف ' + location.origin + ' في Authorized JavaScript origins', 'danger'); }
          } else if (resp.error === 'invalid_request') {
            try {
              openModal('☁️ جوجل رفض الدخول (invalid_request)', `<div style="line-height:1.9;font-size:13px;">
                <p>الغالب إن الحساب اللي بتسجّل بيه مش مضاف كـ <b>Test user</b> في شاشة OAuth، أو إن التطبيق مش في وضع <b>Testing</b>.</p>
                <ol style="margin:4px 18px;">
                  <li>روح <b>OAuth consent screen</b> → تأكد إن <b>Publishing status = Testing</b>.</li>
                  <li>تحت <b>Test users</b> اضف الإيميل اللي بتستخدمه على الجهاز ده (ولو مش متأكد ضيف كل الحسابات على الموبايل).</li>
                  <li>احفظ، استنى دقيقتين، امسح بيانات الموقع وجرّب تاني.</li>
                </ol>
                <p>لو باقي، اضغط في شاشة جوجل على <b>see error details</b> وابعث الصورة.</p>
              </div>`);
            } catch (e) { toast('invalid_request: ضيف الإيميل كـ Test user في OAuth consent screen', 'danger'); }
          } else if (resp.error !== 'interaction_required' && resp.error !== 'access_denied') toast('مشكلة دخول جوجل: ' + resp.error, 'warning');
        }
      },
      error_callback: (err) => { console.warn('cloud gis error', err); toast('تعذر تسجيل الدخول بجوجل', 'warning'); }
    });
    _cloudTokenClient._cid = cid;
    _cloudGisReady = true;
  }
  return true;
}
function cloudSignIn() {
  if (!cloudClientId()) {
    openModal('☁️ إعداد المزامنة السحابية (Google)', `<div style="line-height:1.9;font-size:13px;">
      <p>المزامنة بتحفظ بيانات البرنامج في مساحة <b>خاصة مخفية</b> جوه حساب جوجل بتاعك (appDataFolder) — محدش يشوفها غيرك — وتتزامن بين اللاب والفون تلقائيًا.</p>
      <p style="font-weight:800;margin-top:8px;">الخطوات (مرة واحدة):</p>
      <ol style="margin:4px 18px;">
        <li>افتح <b dir="ltr">console.cloud.google.com</b> وسجّل بنفس حساب جوجل.</li>
        <li>أنشئ مشروع جديد (New Project).</li>
        <li>من <b>APIs &amp; Services → Library</b> فعّل <b>Google Drive API</b>.</li>
        <li><b>OAuth consent screen</b> → External → أكمل البيانات → أضف إيميلك في <b>Test users</b>.</li>
        <li><b>Credentials → Create Credentials → OAuth client ID</b> → النوع <b>Web application</b>.</li>
        <li>في <b>Authorized JavaScript origins</b> أضف عناوين البرنامج (مثال: <code dir="ltr">http://localhost:8765</code> و <code dir="ltr">http://127.0.0.1:8765</code> و/أو رابط الاستضافة https). ولو فتحت الملف مباشرة أضف <code dir="ltr">http://localhost</code>.</li>
        <li>انسخ الـ <b>Client ID</b> والصقه هنا:</li>
      </ol>
      <p style="font-weight:800;margin-top:10px;">Client ID:</p>
      <input id="cloudClientInput" dir="ltr" placeholder="xxxx.apps.googleusercontent.com" style="width:100%;padding:8px;border-radius:7px;background:var(--bg-2);border:1px solid var(--border);color:var(--text);" value="${esc(cloudClientId())}">
      <p style="font-size:11px;color:var(--text-3);margin-top:8px;">مهم: ما تبعتش باسورد جوجل لأي حد. الـ Client ID مش سر.</p>
    </div>`, async () => {
      const v = (document.getElementById('cloudClientInput').value || '').trim();
      if (!v) { toast('ادخل Client ID', 'warning'); return false; }
      cloudSetClientId(v);
      toast('✅ تم حفظ Client ID — جاري فتح تسجيل الدخول...', 'success');
      _cloudRefreshLabel();
      setTimeout(() => cloudSignIn(), 200);
    });
    return;
  }
  cloudInit().then(() => {
    try {
      // prompt consent on first time; '' tries silent if already granted
      const first = !localStorage.getItem('GANACHTI_CLOUD_OK');
      _cloudTokenClient.requestAccessToken({ prompt: first ? 'consent' : '' });
    } catch (e) { toast('تعذر فتح نافذة الدخول: ' + e.message, 'danger'); }
  }).catch(e => toast(e.message, 'danger'));
}
function cloudResetAuth() {
  try {
    ['GANACHTI_CLOUD_CLIENT_ID','GANACHTI_CLOUD_OK','GANACHTI_CLOUD_TOKEN','GANACHTI_CLOUD_EXP'].forEach(k => localStorage.removeItem(k));
  } catch (e) {}
  try { if (STATE && STATE.proDb && STATE.proDb.settings) { delete STATE.proDb.settings.cloudClientId; saveProDb && saveProDb(); } } catch (e) {}
  _cloudToken = null; _cloudTokenExp = 0; _cloudTokenClient = null; _cloudGisReady = false;
  try { _cloudRefreshLabel && _cloudRefreshLabel(); } catch (e) {}
  toast('✅ اتمسح إعداد الدخول — جرّب دخول جوجل تاني', 'success');
  return true;
}
async function cloudEnsureToken(interactive) {
  if (cloudSignedIn()) return _cloudToken;
  const cid = cloudClientId();
  if (!cid) throw new Error('Cloud غير مُعدّ (مفيش Client ID)');
  await cloudInit();
  return await new Promise((resolve, reject) => {
    const prev = _cloudTokenClient.callback;
    const timer = setTimeout(() => { _cloudTokenClient.callback = prev; reject(new Error('انتهى وقت تسجيل الدخول')); }, interactive ? 120000 : 15000);
    _cloudTokenClient.callback = (resp) => {
      clearTimeout(timer); _cloudTokenClient.callback = prev; prev(resp);
      if (resp && resp.access_token) resolve(resp.access_token);
      else reject(new Error((resp && (resp.error_description || resp.error)) || 'فشل تسجيل الدخول'));
    };
    try { _cloudTokenClient.requestAccessToken({ prompt: interactive ? 'consent' : '' }); }
    catch (e) { clearTimeout(timer); _cloudTokenClient.callback = prev; reject(e); }
  });
}
async function cloudToken(interactive) {
  if (cloudSignedIn()) return _cloudToken;
  if (interactive) return cloudEnsureToken(true);
  // try silent
  try { return await cloudEnsureToken(false); } catch (e) { throw new Error('محتاج تسجيل دخول جوجل (اضغط زر الدخول)'); }
}
async function cloudApi(path, opts, interactive) {
  const tk = await cloudToken(!!interactive);
  const r = await fetch('https://www.googleapis.com/drive/v3/' + path, Object.assign({}, opts || {}, { headers: Object.assign({ Authorization: 'Bearer ' + tk }, (opts && opts.headers) || {}) }));
  if (r.status === 401) { _cloudToken = null; _cloudTokenExp = 0; throw new Error('انتهت جلسة جوجل — اضغط دخول تاني'); }
  if (!r.ok) throw new Error('Drive API: ' + r.status + ' ' + (await r.text()).slice(0, 160));
  return r;
}
async function cloudFindFile(name) {
  const q = encodeURIComponent("name='" + name + "' and trashed=false");
  const r = await cloudApi("files?spaces=appDataFolder&q=" + q + "&fields=files(id,name,modifiedTime)&pageSize=10&orderBy=modifiedTime desc");
  const j = await r.json();
  return (j.files || [])[0] || null;
}
async function cloudUpload(name, data, existingId) {
  const meta = existingId ? { name } : { name, parents: ['appDataFolder'] };
  const boundary = 'cfp' + Math.random().toString(36).slice(2);
  const body = "--" + boundary + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" + JSON.stringify(meta) + "\r\n--" + boundary + "\r\nContent-Type: application/json\r\n\r\n" + JSON.stringify(data) + "\r\n--" + boundary + "--";
  const tk = await cloudToken(false);
  const url = existingId
    ? "https://www.googleapis.com/upload/drive/v3/files/" + encodeURIComponent(existingId) + "?uploadType=multipart&fields=id,name,modifiedTime"
    : "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime";
  const r = await fetch(url, { method: existingId ? 'PATCH' : 'POST', headers: { Authorization: 'Bearer ' + tk, 'Content-Type': 'multipart/related; boundary=' + boundary }, body });
  if (r.status === 401) { _cloudToken = null; _cloudTokenExp = 0; throw new Error('انتهت جلسة جوجل — اضغط دخول تاني'); }
  if (!r.ok) throw new Error('رفع: ' + r.status + ' ' + (await r.text()).slice(0, 160));
  return await r.json();
}
async function cloudDownloadFile(fileId) {
  const r = await cloudApi("files/" + encodeURIComponent(fileId) + "?alt=media");
  return await r.json();
}
async function cloudGetMeta() {
  try {
    const f = await cloudFindFile('_sync_meta.json');
    if (!f) return null;
    const meta = await cloudDownloadFile(f.id);
    meta._id = f.id; meta._modifiedTime = f.modifiedTime;
    return meta;
  } catch (e) { return null; }
}
async function cloudSetMeta(patch) {
  try {
    const prev = (await cloudGetMeta()) || {};
    const meta = Object.assign({}, prev, patch, { updatedAt: new Date().toISOString(), deviceId: _cloudDeviceId() });
    delete meta._id; delete meta._modifiedTime;
    const existing = prev._id ? { id: prev._id } : await cloudFindFile('_sync_meta.json');
    await cloudUpload('_sync_meta.json', meta, existing ? existing.id : null);
    return meta;
  } catch (e) { console.warn('meta save failed', e); return null; }
}

function _localStamp() { try { return localStorage.getItem('GANACHTI_LAST_LOCAL_WRITE') || ''; } catch (e) { return ''; } }
function _markLocalWrite() { try { localStorage.setItem('GANACHTI_LAST_LOCAL_WRITE', new Date().toISOString()); } catch (e) {} }

// Wrap local write marker by monkey-patching _writeLocal (defined earlier)
(function(){
  const _orig = _writeLocal;
  window._writeLocal = _writeLocal = function(name, data) {
    const ok = _orig(name, data);
    if (ok) {
      _markLocalWrite();
      try {
        const rawSt = localStorage.getItem('GANACHTI_CLOUD_SYNC_V1');
        const st = rawSt ? JSON.parse(rawSt) : { v: 1, files: {} };
        st.files = st.files || {};
        st.files[name] = Object.assign({}, st.files[name], { localAt: new Date().toISOString() });
        localStorage.setItem('GANACHTI_CLOUD_SYNC_V1', JSON.stringify(st));
      } catch (e) {}
    }
    return ok;
  };
})();

// ============== WP-7 مزامنة لكل ملف: هاش + وقت + جهاز، تعارض بيوقف ويعرض، لقطة قبل السحب ==============
function _cloudSyncState() {
  try {
    const raw = localStorage.getItem('GANACHTI_CLOUD_SYNC_V1');
    const st = raw ? JSON.parse(raw) : { v: 1, files: {} };
    if (!st || typeof st !== 'object') return { v: 1, files: {} };
    if (!st.files || typeof st.files !== 'object') st.files = {};
    return st;
  } catch (e) { return { v: 1, files: {} }; }
}
function _saveCloudSyncState(st) {
  try { localStorage.setItem('GANACHTI_CLOUD_SYNC_V1', JSON.stringify(st)); } catch (e) {}
}
async function _cloudHash(data) {
  try { return await _sha256Text(JSON.stringify(data == null ? null : data)); } catch (e) { return 'h' + String(JSON.stringify(data)).length; }
}
function _cloudCountForFile(name, data) {
  if (data == null) return '—';
  try {
    switch (name) {
      case 'recipes.json': return (Array.isArray(data.recipes) ? data.recipes.length : 0) + ' تركيبة';
      case 'orders.json': return (Array.isArray(data.orders) ? data.orders.length : 0) + ' أمر';
      case 'inventory.json': return (Array.isArray(data.materials) ? data.materials.length : 0) + ' خامة';
      case 'errors.json': return (Array.isArray(data.errors) ? data.errors.length : 0) + ' خطأ';
      case 'packaging.json': case 'cleaning.json': return (Array.isArray(data.items) ? data.items.length : 0) + ' صنف';
      case 'quality.json': return (Array.isArray(data.checks) ? data.checks.length : 0) + ' شيك ليست';
      case 'factory_pro_db.json': return (Array.isArray(data.lots) ? data.lots.length : 0) + ' لوت / ' + (Array.isArray(data.audit) ? data.audit.length : 0) + ' تدقيق';
      case 'finished.json': case 'wip.json': return (Array.isArray(data.items) ? data.items.length : 0) + ' بند';
      case 'sales.json': return (Array.isArray(data.orders) ? data.orders.length : 0) + ' طلبية';
      case 'daily.json': return (Array.isArray(data.entries) ? data.entries.length : 0) + ' يوم';
      case 'payroll.json': return (Array.isArray(data.emps) ? data.emps.length : 0) + ' موظف';
      case 'session.json': return 'جلسة';
      default: return 'بيانات';
    }
  } catch (e) { return '—'; }
}
async function cloudSnapshotBeforePull() {
  const at = new Date().toISOString();
  const key = 'cfp_pre_cloud_pull_' + at.replace(/[:.]/g, '-').replace('T', '_').slice(0, 19);
  let ok = false;
  try {
    localStorage.setItem(key, JSON.stringify({ at: at, backup: buildBackupObject() }));
    ok = true;
  } catch (e) { ok = false; }
  if (!ok) {
    try { triggerBlobDownload(new Blob([JSON.stringify(buildBackupObject(), null, 2)], { type: 'application/json' }), 'cloud_pre_pull_snapshot.json'); } catch (e) {}
  }
  try {
    const st = _cloudSyncState();
    st.lastPrePullSnapshotAt = at;
    st.lastPrePullSnapshotKey = ok ? key : 'download';
    _saveCloudSyncState(st);
  } catch (e) {}
  return { ok: ok, at: at, key: ok ? key : 'download' };
}
async function cloudBuildSyncPlan(onlyNames) {
  const meta = (await cloudGetMeta()) || {};
  const metaFiles = (meta.files && typeof meta.files === 'object') ? meta.files : {};
  const st = _cloudSyncState();
  const names = (onlyNames && onlyNames.length) ? CLOUD_FILES.filter(n => onlyNames.includes(n)) : CLOUD_FILES.slice();
  const plan = [];
  for (const name of names) {
    if (name === 'session.json') {
      // الجلسة (آخر تبويب/آخر تركيبة) حالة خاصة بكل جهاز — بتتغير مع كل تبديل تبويب، فلو دخلت المزامنة هتتعارض دايمًا. بتفضل محلية.
      plan.push({ name: name, action: 'local-only', localPresent: _readLocal(name) !== undefined, remoteExists: false, localHash: null, remoteHash: null, baseHash: null, localAt: '', remoteAt: '', remoteBy: '', localCount: 'جلسة الجهاز', remoteCount: '—', remoteData: undefined });
      continue;
    }
    const local = _readLocal(name);
    const localPresent = local !== undefined;
    const localHash = localPresent ? await _cloudHash(local) : null;
    const fstate = st.files[name] || {};
    const baseHash = fstate.baseHash || null;
    let remoteFile = null;
    try {
      remoteFile = _cloudFileIds[name] ? { id: _cloudFileIds[name] } : await cloudFindFile(name);
      if (remoteFile) _cloudFileIds[name] = remoteFile.id;
    } catch (e) {}
    let remoteExists = !!remoteFile;
    let remoteHash = null, remoteAt = '', remoteBy = '', remoteData = undefined;
    const mEntry = metaFiles[name] || null;
    if (remoteExists) {
      remoteAt = (mEntry && mEntry.at) || remoteFile.modifiedTime || meta.updatedAt || '';
      remoteBy = (mEntry && mEntry.deviceId) || meta.deviceId || '';
      if (mEntry && mEntry.hash) remoteHash = mEntry.hash;
      else {
        try { remoteData = await cloudDownloadFile(remoteFile.id); remoteHash = await _cloudHash(remoteData); }
        catch (e) { remoteExists = false; }
      }
    }
    let action;
    if (!localPresent && !remoteExists) action = 'none';
    else if (localPresent && !remoteExists) action = 'push';
    else if (!localPresent && remoteExists) action = 'pull';
    else if (localHash && remoteHash && localHash === remoteHash) action = 'same';
    else if (baseHash && localHash === baseHash) action = 'pull';
    else if (baseHash && remoteHash === baseHash) action = 'push';
    else action = 'conflict';
    if (remoteExists && remoteData === undefined && (action === 'conflict' || action === 'pull')) {
      try { remoteData = await cloudDownloadFile(remoteFile.id); if (!remoteHash) remoteHash = await _cloudHash(remoteData); } catch (e) {}
    }
    plan.push({
      name: name, action: action, localPresent: localPresent, remoteExists: remoteExists,
      localHash: localHash, remoteHash: remoteHash, baseHash: baseHash,
      localAt: fstate.localAt || '', remoteAt: remoteAt, remoteBy: remoteBy,
      localCount: _cloudCountForFile(name, localPresent ? local : null),
      remoteCount: remoteExists ? _cloudCountForFile(name, remoteData !== undefined ? remoteData : null) : '—',
      remoteData: remoteData,
    });
  }
  return plan;
}
async function cloudApplySyncPlan(plan, choices, opts) {
  opts = opts || {};
  choices = choices || {};
  const needsPull = (plan || []).some(p => p.action === 'pull' || (p.action === 'conflict' && choices[p.name] === 'remote'));
  let snap = null;
  if (needsPull) snap = await cloudSnapshotBeforePull();
  const meta = (await cloudGetMeta()) || {};
  const filesMeta = Object.assign({}, (meta.files && typeof meta.files === 'object') ? meta.files : {});
  const st = _cloudSyncState();
  let pushed = 0, pulled = 0;
  const skipped = [];
  for (const p of (plan || [])) {
    let action = p.action;
    if (action === 'conflict') action = choices[p.name] === 'remote' ? 'pull' : (choices[p.name] === 'local' ? 'push' : 'skip');
    if (opts.pullOnly && action === 'push') action = 'skip';
    if (opts.restoreMode && action === 'push') action = 'skip';
    if (action === 'skip' || action === 'none' || action === 'local-only') { if (action === 'skip') skipped.push(p.name); continue; }
    if (action === 'same') {
      if (p.localHash) {
        st.files[p.name] = { baseHash: p.localHash, localAt: p.localAt || '', remoteHash: p.remoteHash || p.localHash };
        if (p.remoteHash && !filesMeta[p.name]) filesMeta[p.name] = { hash: p.remoteHash, at: p.remoteAt || '', deviceId: p.remoteBy || '' };
      }
      continue;
    }
    if (action === 'pull') {
      let data = p.remoteData;
      if (data === undefined) {
        const f = await cloudFindFile(p.name);
        if (!f) { skipped.push(p.name); continue; }
        _cloudFileIds[p.name] = f.id;
        data = await cloudDownloadFile(f.id);
      }
      _writeLocal(p.name, data);
      const h = p.remoteHash || await _cloudHash(data);
      filesMeta[p.name] = { hash: h, at: p.remoteAt || new Date().toISOString(), deviceId: p.remoteBy || '' };
      st.files[p.name] = { baseHash: h, localAt: new Date().toISOString(), remoteHash: h };
      pulled++;
    } else if (action === 'push') {
      const local = _readLocal(p.name);
      if (local === undefined) { skipped.push(p.name); continue; }
      const ex = _cloudFileIds[p.name] ? { id: _cloudFileIds[p.name] } : await cloudFindFile(p.name);
      const up = await cloudUpload(p.name, local, ex && ex.id ? ex.id : null);
      if (up && up.id) _cloudFileIds[p.name] = up.id;
      const h = p.localHash || await _cloudHash(local);
      const at = new Date().toISOString();
      filesMeta[p.name] = { hash: h, at: at, deviceId: _cloudDeviceId() };
      st.files[p.name] = { baseHash: h, localAt: p.localAt || at, remoteHash: h };
      pushed++;
    }
  }
  _saveCloudSyncState(st);
  if (pushed > 0 || pulled > 0 || Object.keys(filesMeta).length) {
    await cloudSetMeta({
      schema: 2, files: filesMeta,
      lastPushAt: pushed > 0 ? new Date().toISOString() : (meta.lastPushAt || ''),
      lastPushedBy: pushed > 0 ? _cloudDeviceId() : (meta.lastPushedBy || ''),
      fileCount: Object.keys(filesMeta).length,
    });
  }
  return { pushed: pushed, pulled: pulled, skipped: skipped, snapshot: snap };
}
function showCloudConflictModal(plan) {
  STATE._cloudConflictPlan = plan;
  const conflicts = plan.filter(p => p.action === 'conflict');
  const autoLines = plan.filter(p => p.action === 'push' || p.action === 'pull').map(p => {
    const verb = p.action === 'push' ? 'هيترفع من الجهاز' : 'هيتنزل من السحابة';
    return '<div style="font-size:12px;color:var(--text-2);padding:3px 0;">• <strong dir="ltr">' + esc(p.name) + '</strong> — ' + verb + ' (' + esc(p.action === 'push' ? p.localCount : p.remoteCount) + ')</div>';
  }).join('');
  const rows = conflicts.map(p => `
    <div style="border:1.5px solid var(--warning);border-radius:10px;padding:10px 12px;margin-bottom:10px;background:var(--warning-soft);">
      <div style="font-weight:900;font-size:13px;" dir="ltr">${esc(p.name)}</div>
      <div style="font-size:12px;line-height:1.9;margin:4px 0;">
        📱 نسخة الجهاز: <strong>${esc(p.localCount)}</strong> — آخر تعديل محلي ${esc(String(p.localAt || 'غير معروف').replace('T', ' ').slice(0, 19))}
        <br>☁️ نسخة السحابة: <strong>${esc(p.remoteCount)}</strong> — آخر رفع ${esc(String(p.remoteAt || 'غير معروف').replace('T', ' ').slice(0, 19))}${p.remoteBy ? ' • جهاز ' + esc(p.remoteBy) : ''}
      </div>
      <label style="display:flex;gap:7px;align-items:center;font-size:13px;font-weight:700;padding:3px 0;cursor:pointer;"><input type="radio" name="cf_${esc(p.name)}" value="local" style="width:auto;"> الاحتفاظ بنسخة الجهاز ورفعها (السحابة الحالية هتستبدل)</label>
      <label style="display:flex;gap:7px;align-items:center;font-size:13px;font-weight:700;padding:3px 0;cursor:pointer;"><input type="radio" name="cf_${esc(p.name)}" value="remote" style="width:auto;"> أخذ نسخة السحابة واستبدال الجهاز بيها</label>
    </div>`).join('');
  const body = `<div style="font-size:13px;line-height:1.9;margin-bottom:10px;">⚠️ الملفات دي اتغيرت على الجهازين من آخر مزامنة — <strong>مفيش حاجة اتكتبت فوقها</strong>. اختر لكل ملف النسخة اللي تكمل بيها، وبعدين احفظ. (قبل أي سحب بيتحفظ لقطة محلية من بيانات الجهاز الحالي.)${conflicts.length >= 3 ? '<br>💡 دي غالبًا أول مزامنة بعد التحديث: لو الجهاز اللي فتحته دلوقتي هو اللي فيه أحدث شغل، اختر «نسخة الجهاز للكل» — ولو السحابة أحدث، اختر «نسخة السحابة للكل».' : ''}</div>
  ${conflicts.length > 1 ? `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
    <button type="button" class="btn accent sm" onclick="cfPickAll('local')">📱 الكل: نسخة الجهاز</button>
    <button type="button" class="btn ghost sm" onclick="cfPickAll('remote')">☁️ الكل: نسخة السحابة</button>
  </div>` : ''}${rows}${autoLines ? '<div style="margin-top:6px;"><div style="font-weight:800;font-size:12.5px;margin-bottom:2px;">ملفات من غير تعارض (هتتنفذ لوحدها):</div>' + autoLines + '</div>' : ''}`;
  openModal('☁️ تعارض مزامنة — اختر لكل ملف', body, async () => {
    const choices = {};
    const missing = [];
    conflicts.forEach(p => {
      const inp = document.querySelector('input[name="cf_' + p.name + '"]:checked');
      if (inp) choices[p.name] = inp.value; else missing.push(p.name);
    });
    if (missing.length) { toast('⛔ اختر نسخة لكل ملف متعارض: ' + missing.join('، '), 'danger'); return false; }
    const res = await cloudApplySyncPlan(plan, choices);
    if (res.pulled > 0) { await loadAll(); renderAll(); }
    STATE._cloudConflicts = [];
    try { await auditLog('cloud.conflict.resolve', 'حل تعارض مزامنة: ' + JSON.stringify(choices) + ' — رفع ' + res.pushed + ' وتنزيل ' + res.pulled, { choices: choices }); } catch (e) {}
    toast('✅ تم حل التعارض — اترفع ' + res.pushed + ' ملف واتنزل ' + res.pulled + ' ملف', 'success');
    _cloudRefreshLabel();
  });
}
window.showCloudConflictModal = showCloudConflictModal;
function cfPickAll(v) {
  document.querySelectorAll('#modalBody input[type=radio][name^="cf_"]').forEach(r => { r.checked = (r.value === v); });
}
window.cfPickAll = cfPickAll;
window.cloudBuildSyncPlan = cloudBuildSyncPlan;
window.cloudApplySyncPlan = cloudApplySyncPlan;
function cloudSchedulePush(name) {
  if (!cloudClientId()) return; // not configured
  try { if (STATE.proDb && STATE.proDb.settings && STATE.proDb.settings.autoSyncEnabled === false) return; } catch (e) {}
  if (name) _cloudPending.add(name);
  clearTimeout(_cloudPushTimer);
  _cloudPushTimer = setTimeout(() => { cloudPushPending().catch(e => console.warn('cloud push', e)); }, 2500);
}
async function cloudPushPending(forceAll) {
  if (_cloudPushing) return;
  if (!cloudClientId()) return;
  if (forceAll) { await cloudSyncNow({ interactive: false, quiet: true }); return; }
  let tk; try { tk = await cloudToken(false); } catch (e) { _cloudRefreshLabel(); return; }
  if (!tk) return;
  const names = Array.from(_cloudPending);
  if (!names.length) return;
  _cloudPushing = true;
  try {
    const plan = await cloudBuildSyncPlan(names);
    const conflicts = plan.filter(p => p.action === 'conflict');
    const rest = plan.filter(p => p.action !== 'conflict');
    if (rest.length) await cloudApplySyncPlan(rest, {});
    conflicts.forEach(p => _cloudPending.delete(p.name));
    rest.forEach(p => _cloudPending.delete(p.name));
    if (conflicts.length) {
      STATE._cloudConflicts = conflicts.map(p => p.name);
      toast('☁️ تعارض مزامنة في: ' + conflicts.map(p => p.name).join('، ') + ' — مفيش حاجة اتكتبت فوقها. اضغط «مزامنة الآن» لاختيار النسخة.', 'warning');
      try { if (typeof showSaveBanner === 'function') showSaveBanner('☁️ تعارض مزامنة في ' + conflicts.map(p => p.name).join('، ') + ' — افتح المزامنة لاختيار النسخة، مفيش حاجة اتكتبت فوقها.'); } catch (e) {}
    }
    _cloudLastPush = Date.now();
    _cloudRefreshLabel();
  } catch (e) {
    console.warn('cloud push failed', e);
    // رجّع الملفات للانتظار عشان المحاولة الجاية تكملها
    names.forEach(n => _cloudPending.add(n));
  } finally { _cloudPushing = false; }
}
async function cloudPullRemote(interactive, choices) {
  // مساعد قديم اتحدّث: بيبني خطة وينفّذ السحب بس (والاختيارات الصريحة للتعارض لو اتبعتت)
  if (!cloudClientId()) return { pulled: 0, pushed: 0 };
  await cloudToken(!!interactive);
  const plan = await cloudBuildSyncPlan();
  const res = await cloudApplySyncPlan(plan, choices || {}, { pullOnly: true });
  return { pulled: res.pulled, pushed: res.pushed, plan: plan };
}
async function cloudPullThenPush() {
  // WP-7: خطة لكل ملف — ممنوع أي كتابة فوق نسخة متعارضة، والتعارض بيتعرض للمستخدم
  try {
    if (!cloudClientId()) return;
    if (!cloudSignedIn()) { try { await cloudToken(false); } catch (e) { return; } }
    const plan = await cloudBuildSyncPlan();
    const conflicts = plan.filter(p => p.action === 'conflict');
    if (conflicts.length) {
      STATE._cloudConflicts = conflicts.map(p => p.name);
      toast('☁️ تعارض مزامنة في ' + conflicts.length + ' ملف — اختر النسخة لكل ملف (مفيش حاجة اتكتبت فوقها)', 'warning');
      showCloudConflictModal(plan);
      return { conflict: true, plan: plan };
    }
    const res = await cloudApplySyncPlan(plan, {});
    if (res.pulled > 0) {
      if (typeof loadAll === 'function') { await loadAll(); if (typeof renderAll === 'function') renderAll(); }
      toast('✅ اتسحبت نسخة السحابة (' + res.pulled + ' ملف) واترفع ' + res.pushed + ' ملف', 'success');
    } else if (res.pushed > 0) {
      toast('✅ اترفع ' + res.pushed + ' ملف للسحابة', 'success');
    }
    STATE._cloudConflicts = [];
    return res;
  } catch (e) { console.warn('cloudPullThenPush', e); }
}
async function cloudBackupNow() {
  if (!cloudClientId()) { cloudSignIn(); return; }
  toast('☁️ جاري رفع البيانات للسحابة...', 'info');
  try {
    await cloudEnsureToken(true);
    const st = _cloudSyncState();
    const filesMeta = {};
    let n = 0;
    for (const name of CLOUD_FILES) {
      const val = _readLocal(name) !== undefined ? _readLocal(name) : await readJSON(name, null);
      if (val == null) continue;
      const ex = _cloudFileIds[name] ? { id: _cloudFileIds[name] } : await cloudFindFile(name);
      const up = await cloudUpload(name, val, ex && ex.id ? ex.id : null);
      if (up && up.id) _cloudFileIds[name] = up.id;
      const h = await _cloudHash(val);
      const at = new Date().toISOString();
      filesMeta[name] = { hash: h, at: at, deviceId: _cloudDeviceId() };
      st.files[name] = { baseHash: h, localAt: at, remoteHash: h };
      n++;
    }
    _saveCloudSyncState(st);
    await cloudSetMeta({ schema: 2, files: filesMeta, lastPushAt: new Date().toISOString(), lastPushedBy: _cloudDeviceId(), fileCount: n });
    STATE._cloudConflicts = [];
    toast('✅ تم رفع ' + n + ' ملف للسحابة', 'success');
    _cloudRefreshLabel();
    if (typeof auditLog === 'function') auditLog('cloud.backup', 'رفع يدوي ' + n + ' ملف لـ Google Drive appData');
  } catch (e) { toast('فشل الرفع: ' + e.message, 'danger'); console.warn(e); }
}
async function cloudRestoreNow() {
  if (!cloudClientId()) { cloudSignIn(); return; }
  toast('☁️ جاري تجهيز معاينة السحابة...', 'info');
  try {
    await cloudEnsureToken(true);
    const plan = await cloudBuildSyncPlan();
    const rows = plan.filter(p => p.remoteExists);
    if (!rows.length) { toast('مفيش بيانات في السحابة لسه', 'warning'); return; }
    const body = `<div style="font-size:13px;line-height:1.9;margin-bottom:10px;">دي مقارنة قبل/بعد — الاسترجاع هيستبدل الملفات اللي تحت بنسخة السحابة. <strong>قبل أي استبدال بيتحفظ لقطة محلية من بيانات جهازك الحالي</strong> عشان ترجع لها لو لزم. الملفات اللي مش موجودة في السحابة هتفضل زي ما هي على الجهاز.</div>
    <div style="overflow:auto;"><table class="pro-table" style="margin-bottom:0;"><thead><tr><th>الملف</th><th>جهازك دلوقتي</th><th>السحابة</th><th>الحالة</th></tr></thead><tbody>
    ${plan.map(p => `<tr>
      <td dir="ltr" style="text-align:left;font-weight:700;">${esc(p.name)}</td>
      <td>${p.localPresent ? esc(p.localCount) : '— مش موجود —'}</td>
      <td>${p.remoteExists ? esc(p.remoteCount) : '— مش موجود في السحابة —'}</td>
      <td>${p.action === 'same' ? '✅ متطابق' : p.remoteExists ? 'هيتستبدل من السحابة' : 'هيتسيب زي ما هو'}</td>
    </tr>`).join('')}
    </tbody></table></div>`;
    openModal('☁️ معاينة الاسترجاع من السحابة', body, async () => {
      const choices = {};
      plan.forEach(p => { if (p.remoteExists) choices[p.name] = 'remote'; });
      const res = await cloudApplySyncPlan(plan, choices, { restoreMode: true });
      await loadAll();
      renderAll();
      toast('✅ تم الاسترجاع من السحابة (' + res.pulled + ' ملف) — اللقطة المحلية قبل الاسترجاع محفوظة في التخزين', 'success');
      _cloudRefreshLabel();
      try { await auditLog('cloud.restore', 'استرجاع بمعاينة من Google Drive appData — ' + res.pulled + ' ملف', { pulled: res.pulled }); } catch (e) {}
      return true;
    });
  } catch (e) { toast('فشل تجهيز الاسترجاع: ' + e.message, 'danger'); console.warn(e); }
}
async function cloudSyncNow(opts) {
  opts = opts || {};
  if (!cloudClientId()) { cloudSignIn(); return; }
  if (!opts.quiet) toast('☁️ جاري المزامنة...', 'info');
  try {
    await cloudEnsureToken(opts.interactive !== false);
    const plan = await cloudBuildSyncPlan();
    const conflicts = plan.filter(p => p.action === 'conflict');
    if (conflicts.length) {
      STATE._cloudConflicts = conflicts.map(p => p.name);
      toast('☁️ تعارض مزامنة في ' + conflicts.length + ' ملف — اختر النسخة لكل ملف (مفيش حاجة اتكتبت فوقها)', 'warning');
      showCloudConflictModal(plan);
      return { conflict: true, plan: plan };
    }
    const res = await cloudApplySyncPlan(plan, {});
    if (res.pulled > 0) { await loadAll(); renderAll(); }
    STATE._cloudConflicts = [];
    if (!opts.quiet) toast('✅ تمت المزامنة — اترفع ' + res.pushed + ' واتنزل ' + res.pulled + ' ملف', 'success');
    _cloudRefreshLabel();
    return res;
  } catch (e) {
    if (!opts.quiet) toast('فشل المزامنة: ' + e.message, 'danger');
    console.warn('cloudSyncNow', e);
    return { error: e.message };
  }
}
// Auto-try silent sign-in on load when previously connected
async function cloudAutoStart() {
  try {
    if (!cloudClientId()) return;
    if (!localStorage.getItem('GANACHTI_CLOUD_OK')) { _cloudRefreshLabel(); return; }
    await cloudInit();
    // silent token attempt
    try { await cloudEnsureToken(false); } catch (e) { _cloudRefreshLabel(); return; }
  } catch (e) { /* silent */ }
}
if (typeof window !== 'undefined') {
  window.cloudSignIn = cloudSignIn; window.cloudBackupNow = cloudBackupNow;
  window.cloudRestoreNow = cloudRestoreNow; window.cloudSyncNow = cloudSyncNow;
  window.cloudStatusText = cloudStatusText; window.cloudAutoStart = cloudAutoStart;
  window.cloudSchedulePush = cloudSchedulePush;
}
// ============== ENHANCEMENT v2 - END ==================
