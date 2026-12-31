// ===== MODULE 16_quality_enhancement.js — الأخطاء والجودة والحساسيات والتغليف والتنظيف وحساب البرطمانات =====
// ============================================================
// ============== ENHANCEMENT v2 - START ==================
// تابات: تتبع الأخطاء، الجودة والحساسيات، التغليف، التنظيف
// ============================================================

function _uid(prefix) { return prefix + '_' + Date.now() + '_' + Math.random().toString(36).slice(2,7); }
function _esc(s) { return String(s||'').replace(/[<>"'&]/g, c => ({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[c])); }
function _nowLocalISO() { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0,16); }
function _todayStr() { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0,10); }
function _fmtDT(dt) { if (!dt) return '—'; try { return new Date(dt).toLocaleString('ar-EG', { dateStyle:'short', timeStyle:'short' }); } catch { return dt; } }
function _sevLabel(s) { return s==='low'?'🟢 بسيط':s==='high'?'🔴 جسيم':'🟡 متوسط'; }
function _sevColor(s) { return s==='low'?'var(--success)':s==='high'?'var(--danger)':'var(--warning)'; }
function _getActiveWorkers() {
  // قراءة آخر إصدار من localStorage في كل مرة (لو تم تحديث الموظفين من تاب المرتبات)
  try {
    const pr = JSON.parse(localStorage.getItem('GANACHTI_MONTHLY_BROWSER_V1') || '{}');
    return (pr.emps || []).filter(e => e.active !== false);
  } catch { return STATE.workers.emps.filter(e => e.active !== false); }
}
function _getAllWorkers() {
  try {
    const pr = JSON.parse(localStorage.getItem('GANACHTI_MONTHLY_BROWSER_V1') || '{}');
    return pr.emps || [];
  } catch { return STATE.workers.emps || []; }
}

// =========================
// تبويب: تتبع الأخطاء
// =========================
function openNewErrorModal() {
  const workers = _getActiveWorkers();
  if (!workers.length) { toast('⚠️ مفيش موظفين. افتح تاب "المرتبات والحضور" الأول وأضف الموظفين.', 'warning'); return; }
  const allTypes = [...DEFAULT_ERROR_TYPES, ...(STATE.errors.customTypes || [])];
  const orders = (STATE.orders.orders || []).slice(-50).reverse();

  const bodyHtml = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
      <div>
        <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:4px;font-weight:600;">👤 الموظف *</label>
        <select id="errMW" style="width:100%;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);">
          <option value="">-- اختر --</option>
          ${workers.map(w => `<option value="${_esc(w.id)}">${_esc(w.id)} - ${_esc(w.name)} (${_esc(w.job||'')})</option>`).join('')}
        </select>
      </div>
      <div>
        <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:4px;font-weight:600;">📅 التاريخ والوقت</label>
        <input type="datetime-local" id="errMDt" value="${_nowLocalISO()}" style="width:100%;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);">
      </div>
      <div>
        <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:4px;font-weight:600;">🔧 المرحلة *</label>
        <select id="errMStage" style="width:100%;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);">
          ${PRODUCTION_STAGES.map(s => `<option value="${_esc(s)}">${_esc(s)}</option>`).join('')}
        </select>
      </div>
      <div>
        <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:4px;font-weight:600;">📋 الطلب المرتبط (اختياري)</label>
        <select id="errMOrd" style="width:100%;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);">
          <option value="">-- بدون --</option>
          ${orders.map(o => `<option value="${_esc(o.id)}">#${o.number||'?'} - ${_esc(o.recipe_name||o.code||'')} (${_esc(o.date||'')})</option>`).join('')}
        </select>
      </div>
    </div>
    <div style="margin-top:14px;">
      <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:6px;font-weight:600;">⚡ نوع الخطأ *</label>
      <div id="errMTypes" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px;max-height:200px;overflow-y:auto;padding:6px;background:var(--bg-1);border-radius:7px;border:1px solid var(--border);">
        ${allTypes.map(t => `<div data-t="${_esc(t)}" onclick="this.parentElement.querySelectorAll('div').forEach(x=>x.classList.remove('sel'));this.classList.add('sel');document.getElementById('errMTypeCustom').value='';" style="padding:8px;background:var(--surface);border:1px solid var(--border);border-radius:6px;cursor:pointer;font-size:12px;text-align:center;transition:all 0.15s;" onmouseover="this.style.borderColor='var(--primary)'" onmouseout="if(!this.classList.contains('sel'))this.style.borderColor='var(--border)'">${_esc(t)}</div>`).join('')}
      </div>
      <input type="text" id="errMTypeCustom" placeholder="أو اكتب نوع خطأ جديد..." style="width:100%;margin-top:6px;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);">
    </div>
    <div style="margin-top:14px;">
      <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:6px;font-weight:600;">🚨 درجة الخطورة</label>
      <div style="display:flex;gap:6px;">
        <button type="button" onclick="this.parentElement.querySelectorAll('button').forEach(x=>x.dataset.active='0');this.dataset.active='1';this.parentElement.dataset.sev='low';" style="flex:1;padding:9px;background:var(--bg-1);border:2px solid var(--success);border-radius:7px;color:var(--success);font-weight:600;cursor:pointer;" data-active="0">🟢 بسيط</button>
        <button type="button" onclick="this.parentElement.querySelectorAll('button').forEach(x=>x.dataset.active='0');this.dataset.active='1';this.parentElement.dataset.sev='med';" style="flex:1;padding:9px;background:var(--warning-soft);border:2px solid var(--warning);border-radius:7px;color:var(--warning);font-weight:700;cursor:pointer;" data-active="1" id="errSevDefault">🟡 متوسط</button>
        <button type="button" onclick="this.parentElement.querySelectorAll('button').forEach(x=>x.dataset.active='0');this.dataset.active='1';this.parentElement.dataset.sev='high';" style="flex:1;padding:9px;background:var(--bg-1);border:2px solid var(--danger);border-radius:7px;color:var(--danger);font-weight:600;cursor:pointer;" data-active="0">🔴 جسيم</button>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:14px;">
      <div>
        <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:4px;font-weight:600;">📝 ملاحظات تفصيلية</label>
        <textarea id="errMNotes" rows="3" placeholder="مثال: نسي تصفير الميزان قبل الصب، باتش L260530-002، الكمية 3 برطمانات" style="width:100%;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);font-family:inherit;resize:vertical;"></textarea>
      </div>
      <div>
        <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:4px;font-weight:600;">💊 الإجراء التصحيحي</label>
        <textarea id="errMAction" rows="3" placeholder="مثال: تم التنبيه، إعادة وزن البرطمانات، خصم بسيط" style="width:100%;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);font-family:inherit;resize:vertical;"></textarea>
      </div>
    </div>
    <style>#errMTypes .sel { background: var(--primary) !important; color: white !important; border-color: var(--primary) !important; font-weight: bold; }</style>
  `;
  _openModal('⚠️ تسجيل خطأ جديد', bodyHtml, async () => {
    const workerId = document.getElementById('errMW').value;
    if (!workerId) { toast('اختر الموظف', 'danger'); return false; }
    const sel = document.querySelector('#errMTypes .sel');
    const custom = document.getElementById('errMTypeCustom').value.trim();
    const errorType = custom || (sel ? sel.dataset.t : '');
    if (!errorType) { toast('اختر نوع خطأ أو اكتب نوع جديد', 'danger'); return false; }
    if (custom && !DEFAULT_ERROR_TYPES.includes(custom) && !(STATE.errors.customTypes||[]).includes(custom)) {
      if (!STATE.errors.customTypes) STATE.errors.customTypes = [];
      STATE.errors.customTypes.push(custom);
    }
    const worker = _getAllWorkers().find(w => w.id === workerId) || { name:'', job:'' };
    const sev = document.querySelector('#errMTypes').parentElement.querySelector('[data-sev]')?.dataset.sev || 'med';
    if (!STATE.errors.errors) STATE.errors.errors = [];
    STATE.errors.errors.push({
      id: _uid('err'), workerId, workerName: worker.name, workerJob: worker.job,
      datetime: document.getElementById('errMDt').value,
      stage: document.getElementById('errMStage').value,
      orderId: document.getElementById('errMOrd').value || null,
      errorType, severity: sev,
      notes: document.getElementById('errMNotes').value.trim(),
      action: document.getElementById('errMAction').value.trim(),
      createdAt: new Date().toISOString(),
    });
    await saveErrors();
    toast('✅ تم تسجيل الخطأ', 'success');
    renderErrorsList();
    return true;
  });
}

function renderErrorsList() {
  const list = document.getElementById('errList');
  if (!list) return;
  const errs = (STATE.errors.errors || []);

  // KPIs
  document.getElementById('errKpiTotal').textContent = errs.length;
  const weekAgo = Date.now() - 7*24*60*60*1000;
  document.getElementById('errKpiWeek').textContent = errs.filter(e => new Date(e.createdAt||e.datetime).getTime() > weekAgo).length;
  document.getElementById('errKpiHigh').textContent = errs.filter(e => e.severity === 'high').length;
  const wCounts = {};
  errs.forEach(e => { wCounts[e.workerId] = (wCounts[e.workerId]||0) + 1; });
  const top = Object.entries(wCounts).sort((a,b) => b[1]-a[1])[0];
  document.getElementById('errKpiTopWorker').textContent = top ? `${top[0]} (${top[1]})` : '—';
  const bErr = document.getElementById('bErr');
  if (bErr) { bErr.textContent = errs.length; bErr.style.background = errs.length > 0 ? 'var(--danger)' : ''; }

  // Filters
  const fW = document.getElementById('errFltWorker');
  const fS = document.getElementById('errFltStage');
  const curW = fW.value, curS = fS.value;
  const allW = _getAllWorkers();
  fW.innerHTML = '<option value="">كل العمال</option>' + allW.map(w => `<option value="${_esc(w.id)}" ${curW===w.id?'selected':''}>${_esc(w.id)} - ${_esc(w.name)}</option>`).join('');
  const stages = [...new Set(errs.map(e => e.stage))];
  fS.innerHTML = '<option value="">كل المراحل</option>' + stages.map(s => `<option value="${_esc(s)}" ${curS===s?'selected':''}>${_esc(s)}</option>`).join('');

  const search = (document.getElementById('errSearch').value || '').toLowerCase();
  const filterW = fW.value, filterS = fS.value, filterSev = document.getElementById('errFltSev').value;
  let arr = [...errs].reverse().filter(e => {
    if (filterW && e.workerId !== filterW) return false;
    if (filterS && e.stage !== filterS) return false;
    if (filterSev && e.severity !== filterSev) return false;
    if (search) {
      const t = `${e.workerName} ${e.errorType} ${e.stage} ${e.notes}`.toLowerCase();
      if (!t.includes(search)) return false;
    }
    return true;
  });
  if (!arr.length) {
    list.innerHTML = '<div class="empty"><div class="emo">📋</div><h4>لا يوجد أخطاء مسجلة</h4><p>ابدأ بتسجيل خطأ جديد</p></div>';
    return;
  }
  list.innerHTML = `
    <table style="width:100%;border-collapse:collapse;background:var(--surface);border-radius:12px;overflow:hidden;border:1px solid var(--border);">
      <thead>
        <tr style="background:var(--bg-2);">
          <th style="padding:10px;text-align:right;font-size:12px;color:var(--text-2);">التاريخ</th>
          <th style="padding:10px;text-align:right;font-size:12px;color:var(--text-2);">الموظف</th>
          <th style="padding:10px;text-align:right;font-size:12px;color:var(--text-2);">المرحلة</th>
          <th style="padding:10px;text-align:right;font-size:12px;color:var(--text-2);">نوع الخطأ</th>
          <th style="padding:10px;text-align:center;font-size:12px;color:var(--text-2);">الخطورة</th>
          <th style="padding:10px;text-align:right;font-size:12px;color:var(--text-2);">ملاحظات</th>
          <th style="padding:10px;text-align:center;font-size:12px;color:var(--text-2);"></th>
        </tr>
      </thead>
      <tbody>
        ${arr.map(e => `
          <tr style="border-top:1px solid var(--border);">
            <td style="padding:9px;font-size:12px;">${_fmtDT(e.datetime)}</td>
            <td style="padding:9px;font-size:12px;"><strong style="color:var(--primary);">${_esc(e.workerId)}</strong> ${_esc(e.workerName||'')}</td>
            <td style="padding:9px;font-size:12px;">${_esc(e.stage)}</td>
            <td style="padding:9px;font-size:12px;">${_esc(e.errorType)}</td>
            <td style="padding:9px;text-align:center;"><span style="padding:3px 8px;border-radius:10px;font-size:11px;background:${_sevColor(e.severity)};color:white;font-weight:bold;">${_sevLabel(e.severity)}</span></td>
            <td style="padding:9px;font-size:11px;color:var(--text-3);max-width:200px;">${_esc(e.notes)||'—'}</td>
            <td style="padding:9px;text-align:center;"><button class="btn ghost sm" onclick="deleteError('${e.id}')" style="font-size:11px;color:var(--danger);">🗑️</button></td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

async function deleteError(id) {
  if (!confirm('حذف هذا الخطأ نهائياً؟')) return;
  STATE.errors.errors = (STATE.errors.errors || []).filter(e => e.id !== id);
  await saveErrors();
  renderErrorsList();
  toast('تم الحذف', 'success');
}

async function exportErrorsExcel() {
  const errs = STATE.errors.errors || [];
  if (!errs.length) { toast('لا يوجد أخطاء للتصدير', 'warning'); return; }
  if (typeof ExcelJS === 'undefined') { toast('مكتبة Excel غير محملة بعد', 'danger'); return; }
  const headers = ['التاريخ', 'كود الموظف', 'الاسم', 'الوظيفة', 'المرحلة', 'نوع الخطأ', 'الخطورة', 'رقم الطلب', 'ملاحظات', 'الإجراء'];
  const rows = errs.map(e => [_fmtDT(e.datetime), e.workerId, e.workerName, e.workerJob || '', e.stage, e.errorType, _sevLabel(e.severity), e.orderId || '', e.notes || '', e.action || '']);
  const wb = new ExcelJS.Workbook();
  decSheet(wb, 'سجل الأخطاء', { headers, rows, widths:decAutoWidths([headers].concat(rows), 40), landscape:true });
  if (await decDownloadWorkbook(wb, `errors_${_todayStr()}.xlsx`)) toast('✅ تم التصدير', 'success');
}

// =========================
// تبويب: الجودة والحساسيات
// =========================
function qcLimitsSettingsHTML() {
  const lim = qcLimits();
  const canEdit = (typeof canDo === 'function') ? canDo('qc.limits') : false;
  const dis = canEdit ? '' : 'disabled title="تعديل الحدود للمدير/المهندس فقط"';
  const inp = (fam, key, val, step) => `<input type="number" step="${step || '0.1'}" min="0" value="${val}" ${dis} onchange="setQcLimit('${fam}','${key}',this.value)" style="width:64px;padding:5px 6px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);">`;
  const famRow = (fam, label, fields) => `<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:6px 0;border-top:1px dashed var(--border);"><strong style="min-width:86px;font-size:12.5px;">${label}</strong>${fields.map(f => `<label style="font-size:12px;color:var(--text-3);">${f[0]} ${inp(fam, f[1], lim[fam][f[1]], f[2])}</label>`).join('')}</div>`;
  return `<div style="margin-top:12px;border-top:1.5px solid var(--border);padding-top:10px;">
    <div style="font-weight:800;font-size:13px;margin-bottom:2px;">🧪 حدود القياسات والصلاحية لكل عائلة منتج</div>
    <div style="font-size:11.5px;color:var(--text-3);margin-bottom:4px;">تغيير أي حد بيعيد تقييم حكم كل التشغيلات فورًا (الحكم بيتحسب من القياسات والحدود الحالية، مش متخزن). الصلاحية من تاريخ الإنتاج. ${canEdit ? '' : '🔒 التعديل للمدير/المهندس فقط.'}</div>
    ${famRow('jam', '🍓 مربى', [['pH أقل', 'phMin'], ['pH أعلى', 'phMax'], ['Brix أدنى °Bx', 'brixMin'], ['aw أقصى', 'awMax'], ['صلاحية (يوم)', 'shelfLifeDays', '1']])}
    ${famRow('halawa', '🌰 حلاوة', [['رطوبة % أقصى', 'moistureMax'], ['نعومة µm أقصى', 'finenessMax', '1'], ['صلاحية (يوم)', 'shelfLifeDays', '1']])}
    ${famRow('spread', '🥜 سبريد', [['رطوبة % أقصى', 'moistureMax'], ['نعومة µm أقصى', 'finenessMax', '1'], ['صلاحية (يوم)', 'shelfLifeDays', '1']])}
    ${famRow('choc', '🍫 شوكولاتة', [['رطوبة % أقصى', 'moistureMax'], ['نعومة µm أقصى', 'finenessMax', '1'], ['صلاحية (يوم)', 'shelfLifeDays', '1']])}
    ${famRow('powder', '🥤 بودر', [['رطوبة % أقصى', 'moistureMax'], ['صلاحية (يوم)', 'shelfLifeDays', '1']])}
    ${famRow('drink', '🧃 مشروبات', [['صلاحية (يوم)', 'shelfLifeDays', '1']])}
  </div>`;
}
function setQcLimit(fam, key, val) {
  if (typeof requireDo === 'function' && !requireDo('qc.limits')) { renderSPC(); return; }
  const db = ensureProDb();
  const num = Number(val);
  if (!isFinite(num) || num < 0) { toast('قيمة الحد غير صالحة', 'danger'); renderSPC(); return; }
  if (!db.settings.qcLimits || typeof db.settings.qcLimits !== 'object') db.settings.qcLimits = {};
  if (!db.settings.qcLimits[fam] || typeof db.settings.qcLimits[fam] !== 'object') db.settings.qcLimits[fam] = {};
  db.settings.qcLimits[fam][key] = num;
  saveProDb().catch(() => {}).finally(() => { renderSPC(); renderDeviationReport(); });
  toast('✅ تم حفظ حد ' + fam + ' — ' + key + ' = ' + num + ' (أعيد تقييم التشغيلات)', 'success');
}
window.setQcLimit = setQcLimit;
function clearQcMonth() { STATE._qcMonth = ''; renderDeviationReport(); }
function setQcTolerance(val, which) {
  const db = ensureProDb(); const v = Math.max(0.5, Number(val) || 5);
  if (which === 'tol') db.settings.qcTolerancePct = v; else db.settings.qcCriticalPct = v;
  if (Number(db.settings.qcCriticalPct) < Number(db.settings.qcTolerancePct)) db.settings.qcCriticalPct = db.settings.qcTolerancePct;
  saveProDb().catch(() => {}).finally(() => { renderSPC(); renderDeviationReport(); });
  toast('✅ تم حفظ حدود ضبط الجودة: قبول ' + db.settings.qcTolerancePct + '% — حرج ' + db.settings.qcCriticalPct + '%', 'success');
}
function buildSpcSvg(pts, st, tolBand) {
  const W = 920, H = 300, L = 58, R = 16, T = 18, B = 42;
  const pw = W - L - R, ph = H - T - B;
  let yMin = Math.min(st.lcl, ...pts.map(p => p.v)), yMax = Math.max(st.ucl, ...pts.map(p => p.v));
  if (yMax - yMin < 0.001) { yMax += 1; yMin -= 1; }
  const pad = (yMax - yMin) * 0.15; yMin -= pad; yMax += pad;
  const X = i => L + (pts.length === 1 ? pw / 2 : i * pw / (pts.length - 1));
  const Y = v => T + (yMax - v) / (yMax - yMin) * ph;
  let g = '';
  for (let k = 0; k <= 4; k++) { const v = yMin + (yMax - yMin) * k / 4; const y = Y(v); g += `<line x1="${L}" y1="${y}" x2="${W - R}" y2="${y}" stroke="var(--border)" stroke-width="0.6" opacity="0.55"/><text x="${L - 7}" y="${y + 4}" text-anchor="end" font-size="11" fill="var(--text-3)">${fmt(v, 1)}%</text>`; }
  const hl = (v, color, dash, w) => (v >= yMin && v <= yMax && isFinite(v)) ? `<line x1="${L}" y1="${Y(v)}" x2="${W - R}" y2="${Y(v)}" stroke="${color}" stroke-width="${w}" stroke-dasharray="${dash}"/>` : '';
  g += hl(st.ucl, 'var(--danger)', '7 5', 1.4) + hl(st.lcl, 'var(--danger)', '7 5', 1.4) + hl(st.mean, 'var(--primary)', '2 4', 1.6);
  if (tolBand) g += hl(tolBand, 'var(--accent)', '3 5', 1.1) + hl(-tolBand, 'var(--accent)', '3 5', 1.1);
  const path = pts.map((p, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join(' ');
  if (pts.length > 1) g += `<path d="${path}" fill="none" stroke="var(--primary)" stroke-width="2" opacity="0.75"/>`;
  pts.forEach((p, i) => { const out = st.sd > 0 && Math.abs(p.v - st.mean) > 3 * st.sd; g += `<circle cx="${X(i)}" cy="${Y(p.v)}" r="${out ? 6.5 : 4.5}" fill="${out ? 'var(--danger)' : 'var(--primary)'}" stroke="var(--bg-0)" stroke-width="1.2"><title>${esc(p.label)} — ${fmt(p.v, 2)}%${out ? ' — خارج الضبط' : ''}</title></circle>`; });
  const lab = idx => pts[idx] ? `<text x="${X(idx)}" y="${H - 12}" text-anchor="middle" font-size="11" fill="var(--text-3)">${esc(pts[idx].date || '')}</text>` : '';
  g += lab(0) + lab(Math.floor((pts.length - 1) / 2)) + lab(pts.length - 1);
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;background:var(--bg-1);border:1px solid var(--border);border-radius:10px;">${g}</svg>`;
}
function renderSPC() {
  const block = document.getElementById('spcBlock'); if (!block) return;
  const q = qcSettings();
  let metric = STATE._spcMetric || 'total';
  const mats = spcAllMaterials();
  if (metric.indexOf('mat:') === 0 && !mats.includes(metric.slice(4))) metric = 'total';
  STATE._spcMetric = metric;
  const pts = spcSeries(metric);
  const st = spcStats(pts.map(p => p.v));
  const isDev = metric !== 'waste';
  let outCount = 0, inTol = 0;
  if (st) pts.forEach(p => { if (st.sd > 0 && Math.abs(p.v - st.mean) > 3 * st.sd) outCount++; if (Math.abs(p.v) <= q.tol) inTol++; });
  const opt = (v, l) => `<option value="${esc(v)}" ${metric === v ? 'selected' : ''}>${esc(l)}</option>`;
  const chip = (l, v2, c) => `<div style="background:var(--bg-1);border:1px solid var(--border);border-radius:9px;padding:7px 12px;font-size:12px;color:var(--text-2);">${l}: <b style="color:${c || 'var(--text)'};">${v2}</b></div>`;
  let chart = '';
  if (!pts.length) chart = '<div style="padding:18px;text-align:center;color:var(--text-3);font-size:13px;">📭 لا توجد تشغيلات منفذة بعد — نفّذ أي أمر إنتاج من تبويب الأوامر وهتظهر هنا تلقائياً</div>';
  else chart = buildSpcSvg(pts, st, isDev ? q.tol : null);
  block.innerHTML = `
    <div style="background:var(--surface);padding:16px;border-radius:12px;border:1px solid var(--border);">
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:6px;">
        <h3 style="color:var(--primary);font-size:15px;margin:0;">📈 خريطة الضبط الإحصائي SPC — سيكس سيجما</h3>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <select onchange="STATE._spcMetric=this.value;renderSPC()" style="padding:7px 10px;background:var(--bg-1);border:1px solid var(--border);border-radius:8px;color:var(--text);font-size:13px;">${opt('total', 'انحراف إجمالي الباتش %')}${opt('waste', 'نسبة الهالك %')}${mats.map(m => opt('mat:' + m, 'انحراف خامة: ' + m)).join('')}</select>
          <label style="font-size:12px;color:var(--text-3);">حد القبول % <input type="number" step="0.5" min="0.5" value="${q.tol}" onchange="setQcTolerance(this.value,'tol')" style="width:62px;padding:6px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);"></label>
          <label style="font-size:12px;color:var(--text-3);">الحد الحرج % <input type="number" step="0.5" min="0.5" value="${q.crit}" onchange="setQcTolerance(this.value,'crit')" style="width:62px;padding:6px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);"></label>
        </div>
      </div>
      ${st ? `<div style="display:flex;flex-wrap:wrap;gap:8px;margin:10px 0;">${chip('عدد التشغيلات', fmt(st.n, 0))}${chip('المتوسط', fmt(st.mean, 2) + '%')}${chip('الانحراف المعياري σ', fmt(st.sd, 2) + '%')}${chip('الحد الأعلى UCL', fmt(st.ucl, 2) + '%', 'var(--danger)')}${chip('الحد الأدنى LCL', fmt(st.lcl, 2) + '%', 'var(--danger)')}${chip('خارج الضبط', outCount ? '🚨 ' + outCount : '0', outCount ? 'var(--danger)' : 'var(--success)')}${isDev ? chip('داخل حد القبول', fmt(st.n ? inTol / st.n * 100 : 0, 1) + '%', inTol === st.n ? 'var(--success)' : 'var(--warning)') : ''}</div>` : ''}
      ${chart}
      ${qcLimitsSettingsHTML()}
      <div style="font-size:11px;color:var(--text-3);margin-top:8px;">الخط البنفسجي = المتوسط • الأحمر المتقطع = حدود الضبط (±3σ) • النقطة الحمراء = تشغيلة خارج الضبط${isDev ? ' • السماوي المتقطع = حد القبول' : ''}${st && st.n < 3 ? ' • ⚠️ محتاج 3 تشغيلات على الأقل عشان حدود الضبط تبقى موثوقة' : ''}</div>
    </div>`;
}
function renderDeviationReport() {
  const block = document.getElementById('devReportBlock'); if (!block) return;
  const q = qcSettings();
  const month = STATE._qcMonth || '';
  const batches = executedBatches(month);
  const agg = {};
  let breachBatches = 0;
  batches.forEach(b => {
    let hasBreach = false;
    (b.ingredients || []).forEach(ing => {
      const m = ing.material || ing.sourceMaterial || '—';
      const a = agg[m] || (agg[m] = { planned: 0, actual: 0, costPlanned: 0, costActual: 0, count: 0, breaches: 0 });
      a.planned += Number(ing.planned) || 0; a.actual += Number(ing.actual) || 0;
      a.costPlanned += Number(ing.costPlanned) || 0; a.costActual += Number(ing.costActual) || 0;
      a.count++;
      if ((Number(ing.planned) || 0) > 0 && Math.abs(Number(ing.variancePct) || 0) > q.tol) { a.breaches++; hasBreach = true; }
    });
    if (hasBreach) breachBatches++;
  });
  const rows = Object.entries(agg).map(([m, a]) => { const variance = a.actual - a.planned; const pct = a.planned > 0 ? variance / a.planned * 100 : 0; return { m, planned: a.planned, actual: a.actual, count: a.count, breaches: a.breaches, variance, pct, costVar: a.costActual - a.costPlanned }; });
  rows.sort((x, y) => Math.abs(y.costVar) - Math.abs(x.costVar) || Math.abs(y.variance) - Math.abs(x.variance));
  const totalCostVar = rows.reduce((s, r) => s + r.costVar, 0);
  const maxCost = Math.max(1, ...rows.map(r => Math.abs(r.costVar)));
  const rowHtml = rows.map(r => {
    const pctC = r.pct > 0 ? 'var(--danger)' : (r.pct < 0 ? 'var(--warning)' : 'var(--success)');
    return `<tr><td style="padding:8px 10px;font-weight:600;">${esc(r.m)}</td><td style="padding:8px 10px;">${fmt(r.planned, 1)}</td><td style="padding:8px 10px;">${fmt(r.actual, 1)}</td><td style="padding:8px 10px;color:${pctC};font-weight:600;white-space:nowrap;">${r.variance > 0 ? '+' : ''}${fmt(r.variance, 1)} (${fmt(r.pct, 1)}%)</td><td style="padding:8px 10px;min-width:160px;"><div style="display:flex;align-items:center;gap:8px;"><div style="flex:1;height:9px;background:var(--bg-3);border-radius:5px;overflow:hidden;"><div style="height:100%;width:${fmt(Math.abs(r.costVar) / maxCost * 100, 1)}%;background:${r.breaches ? 'var(--danger)' : 'var(--warning)'};"></div></div><span style="font-size:12px;white-space:nowrap;">${formatMoney(r.costVar)}</span></div></td><td style="padding:8px 10px;text-align:center;">${fmt(r.count, 0)}</td><td style="padding:8px 10px;text-align:center;color:${r.breaches ? 'var(--danger)' : 'var(--text-3)'};font-weight:${r.breaches ? '700' : '400'};">${r.breaches ? '🚨 ' + fmt(r.breaches, 0) : '—'}</td></tr>`;
  }).join('');
  block.innerHTML = `
    <div style="background:var(--surface);padding:16px;border-radius:12px;border:1px solid var(--border);">
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:10px;">
        <h3 style="color:var(--primary);font-size:15px;margin:0;">🎯 تقرير الفاقد والانحراف (باريتو)</h3>
        <div style="display:flex;gap:8px;align-items:center;">
          <input type="month" value="${esc(month)}" onchange="STATE._qcMonth=this.value;renderDeviationReport()" style="padding:7px 10px;background:var(--bg-1);border:1px solid var(--border);border-radius:8px;color:var(--text);font-size:13px;">
          ${month ? '<button class="btn sm" onclick="clearQcMonth()">كل الفترة</button>' : ''}
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
        <div style="background:var(--bg-1);border:1px solid var(--border);border-radius:9px;padding:7px 12px;font-size:12px;color:var(--text-2);">تشغيلات الفترة: <b style="color:var(--text);">${fmt(batches.length, 0)}</b></div>
        <div style="background:var(--bg-1);border:1px solid var(--border);border-radius:9px;padding:7px 12px;font-size:12px;color:var(--text-2);">إجمالي تكلفة الانحراف: <b style="color:${totalCostVar > 0 ? 'var(--danger)' : 'var(--success)'};">${formatMoney(totalCostVar)}</b></div>
        <div style="background:var(--bg-1);border:1px solid var(--border);border-radius:9px;padding:7px 12px;font-size:12px;color:var(--text-2);">تشغيلات تجاوزت حد القبول (${fmt(q.tol, 1)}%): <b style="color:${breachBatches ? 'var(--danger)' : 'var(--success)'};">${fmt(breachBatches, 0)}</b></div>
      </div>
      ${rows.length ? `<div style="overflow-x:auto;max-height:460px;overflow-y:auto;"><table style="width:100%;border-collapse:collapse;font-size:13px;color:var(--text-2);"><thead><tr style="background:var(--bg-3);color:var(--text);position:sticky;top:0;"><th style="padding:9px 10px;text-align:right;">الخامة</th><th style="padding:9px 10px;text-align:right;">مخطط</th><th style="padding:9px 10px;text-align:right;">فعلي</th><th style="padding:9px 10px;text-align:right;">الفرق</th><th style="padding:9px 10px;text-align:right;">تكلفة الفرق</th><th style="padding:9px 10px;">تشغيلات</th><th style="padding:9px 10px;">خروج عن الحد</th></tr></thead><tbody>${rowHtml}</tbody></table></div><div style="font-size:11px;color:var(--text-3);margin-top:8px;">مرتب حسب الأعلى تكلفة انحراف أولاً — ركّز على أول الخامات في الجدول، هما دول اللي بيضيّعوا الفلوس. الفرق الموجب = استهلاك زيادة (فاقد)، والسالب = أقل من المخطط (راجع الوصفة أو الميزان).</div>` : '<div style="padding:18px;text-align:center;color:var(--text-3);font-size:13px;">📭 مفيش تشغيلات منفذة في الفترة دي</div>'}
    </div>`;
}
function renderQualityTab() {
  const qs = STATE.quality.checks || [];
  const als = STATE.quality.allergens || [];
  document.getElementById('quaKpiToday').textContent = qs.find(q => q.date === _todayStr()) ? '✅ تم' : '⏳ لم يتم';
  document.getElementById('quaKpiAvg').textContent = qs.length ? Math.round(qs.reduce((a,b) => a + (b.percent||0), 0) / qs.length) + '%' : '0%';
  document.getElementById('quaKpiAllergens').textContent = als.length;
  const lastClean = qs.length ? qs[qs.length-1].date : '—';
  document.getElementById('quaKpiLastClean').textContent = lastClean;
  const bQua = document.getElementById('bQua');
  if (bQua) bQua.textContent = qs.length + als.length;

  const content = document.getElementById('quaContent');
  if (!content) return;
  const recent = [...qs].reverse().slice(0, 5);
  const recentAl = [...als].reverse().slice(0, 5);
  content.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
      <div style="background:var(--surface);padding:14px;border-radius:10px;border:1px solid var(--border);">
        <h3 style="color:var(--primary);margin-bottom:10px;font-size:14px;">📅 آخر 5 شيك ليست</h3>
        ${recent.length ? recent.map(q => `
          <div style="padding:8px;border-bottom:1px solid var(--border);font-size:12px;">
            <div style="display:flex;justify-content:space-between;">
              <strong>${q.date}</strong>
              <span style="color:${q.percent>=90?'var(--success)':q.percent>=70?'var(--warning)':'var(--danger)'};font-weight:bold;">${q.percent}% (${q.done}/${q.total})</span>
            </div>
          </div>
        `).join('') : '<p style="color:var(--muted);font-size:12px;">لم تتم أي شيك ليست بعد</p>'}
      </div>
      <div style="background:var(--surface);padding:14px;border-radius:10px;border:1px solid var(--border);">
        <h3 style="color:#A855F7;margin-bottom:10px;font-size:14px;">⚠️ آخر 5 سجلات حساسية</h3>
        ${recentAl.length ? recentAl.map(a => `
          <div style="padding:8px;border-bottom:1px solid var(--border);font-size:12px;">
            <div style="display:flex;justify-content:space-between;">
              <strong>${_esc(a.recipeName||'?')}</strong>
              <span>${a.allChecked ? '✅' : '⚠️'} ${_fmtDT(a.datetime)}</span>
            </div>
            <div style="color:var(--text-3);font-size:11px;">المسؤول: ${_esc(a.operatorName||'—')}</div>
          </div>
        `).join('') : '<p style="color:var(--muted);font-size:12px;">لم يتم تسجيل أي كونش حساسية بعد</p>'}
      </div>
    </div>
  `;
  ensureQcBlocks();
  try { renderSPC(); } catch (e) {}
  try { renderDeviationReport(); } catch (e) {}
}

function openQualityChecklist() {
  const today = _todayStr();
  const existing = (STATE.quality.checks || []).find(q => q.date === today);
  const existingChecks = existing ? existing.checks : {};
  const bodyHtml = `
    <div style="display:flex;gap:10px;margin-bottom:14px;align-items:center;">
      <label style="font-weight:600;color:var(--text-2);">التاريخ:</label>
      <input type="date" id="qcDate" value="${today}" style="padding:8px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);">
      ${existing ? '<span style="color:var(--warning);font-size:12px;">⚠️ يوجد شيك ليست لهذا اليوم - سيتم استبدالها</span>' : ''}
    </div>
    <div id="qcChecklist" style="max-height:50vh;overflow-y:auto;">
      ${Object.entries(QUALITY_TEMPLATE).map(([sec, items]) => `
        <h4 style="color:var(--primary);margin:10px 0 6px;font-size:14px;">${sec}</h4>
        ${items.map((it, i) => {
          const wasChecked = existingChecks[sec] && existingChecks[sec].find(x => x.item === it && x.checked);
          return `
          <div style="padding:8px 12px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;margin-bottom:5px;">
            <label style="display:flex;gap:10px;align-items:center;cursor:pointer;font-size:13px;">
              <input type="checkbox" data-sec="${_esc(sec)}" data-item="${_esc(it)}" ${wasChecked?'checked':''} style="width:18px;height:18px;cursor:pointer;">
              <span>${_esc(it)}</span>
            </label>
          </div>
        `}).join('')}
      `).join('')}
    </div>
  `;
  _openModal('📋 شيك ليست الجودة اليومية', bodyHtml, async () => {
    const date = document.getElementById('qcDate').value || _todayStr();
    const checks = {};
    let total = 0, done = 0;
    document.querySelectorAll('#qcChecklist input[type=checkbox]').forEach(cb => {
      const sec = cb.dataset.sec;
      if (!checks[sec]) checks[sec] = [];
      checks[sec].push({ item: cb.dataset.item, checked: cb.checked });
      total++;
      if (cb.checked) done++;
    });
    const percent = total ? Math.round(done/total*100) : 0;
    if (!STATE.quality.checks) STATE.quality.checks = [];
    STATE.quality.checks = STATE.quality.checks.filter(q => q.date !== date);
    STATE.quality.checks.push({ id: _uid('q'), date, checks, total, done, percent, createdAt: new Date().toISOString() });
    await saveQuality();
    toast(`✅ تم الحفظ: ${done}/${total} (${percent}%)`, 'success');
    renderQualityTab();
    return true;
  });
}

function alFillBatches() {
  const sel = document.getElementById('alBatch'); if (!sel) return;
  const oid = (document.getElementById('alOrder') || {}).value || '';
  const bs = oid ? ((STATE.proDb && STATE.proDb.batches) || []).filter(b => b.orderId === oid && b.status !== 'ملغي') : [];
  sel.innerHTML = '<option value="">-- بدون تشغيلة محددة --</option>' + bs.map(b => `<option value="${_esc(b.id)}">${_esc(b.lotCode || b.code || '')} — ${_esc(b.productionDate || b.date || '')}</option>`).join('');
}
window.alFillBatches = alFillBatches;
function openAllergenLog() {
  const workers = _getActiveWorkers();
  const allergenRecipes = (STATE.recipes.recipes || []).filter(r => r.category === 'حساسية');
  if (!allergenRecipes.length) { toast('لا يوجد وصفات حساسية في الريسيبيهات', 'warning'); return; }
  const bodyHtml = `
    <div style="background:var(--danger-soft);border:1px solid var(--danger);padding:10px;border-radius:8px;margin-bottom:14px;color:var(--danger);font-size:13px;">
      ⚠️ سجل تشغيل كونش الحساسية وأكد كل بنود التنظيف قبل البدء. أي اختلاط = خطر صحي على المستهلك.
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
      <div>
        <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:4px;font-weight:600;">التاريخ والوقت</label>
        <input type="datetime-local" id="alDt" value="${_nowLocalISO()}" style="width:100%;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);">
      </div>
      <div>
        <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:4px;font-weight:600;">المسؤول *</label>
        <select id="alOp" style="width:100%;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);">
          <option value="">--</option>
          ${workers.map(w => `<option value="${_esc(w.id)}">${_esc(w.id)} - ${_esc(w.name)}</option>`).join('')}
        </select>
      </div>
    </div>
    <div style="margin-top:12px;">
      <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:4px;font-weight:600;">الوصفة *</label>
      <select id="alRec" style="width:100%;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);">
        <option value="">--</option>
        ${allergenRecipes.map(r => `<option value="${_esc(r.id)}">${_esc(r.code||'')} - ${_esc(r.name)}</option>`).join('')}
      </select>
    </div>
    <div style="margin-top:14px;">
      <h4 style="color:var(--primary);margin-bottom:8px;font-size:13px;">يجب تأكيد كل البنود:</h4>
      ${ALLERGEN_CHECKS.map((c, i) => `
        <div style="padding:8px 12px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;margin-bottom:5px;">
          <label style="display:flex;gap:10px;align-items:center;cursor:pointer;font-size:13px;">
            <input type="checkbox" class="alc" data-text="${_esc(c)}" style="width:18px;height:18px;cursor:pointer;">
            <span>${_esc(c)}</span>
          </label>
        </div>
      `).join('')}
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px;">
      <div>
        <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:4px;font-weight:600;">الأمر المرتبط (اختياري)</label>
        <select id="alOrder" onchange="alFillBatches()" style="width:100%;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);">
          <option value="">-- بدون أمر محدد --</option>
          ${[...(STATE.orders.orders || [])].sort((a, b) => (b.number || 0) - (a.number || 0)).map(o => `<option value="${_esc(o.id)}">#${esc(o.number)} — ${esc(o.code || '')} ${_esc(o.recipe_name || '')}</option>`).join('')}
        </select>
      </div>
      <div>
        <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:4px;font-weight:600;">التشغيلة المرتبطة (اختياري)</label>
        <select id="alBatch" style="width:100%;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);">
          <option value="">-- بدون تشغيلة محددة --</option>
        </select>
      </div>
    </div>
    <div style="margin-top:12px;">
      <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:4px;font-weight:600;">ملاحظات</label>
      <textarea id="alNotes" rows="2" style="width:100%;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);font-family:inherit;"></textarea>
    </div>
  `;
  _openModal('⚠️ تسجيل تشغيل كونش حساسية', bodyHtml, async () => {
    const recId = document.getElementById('alRec').value;
    if (!recId) { toast('اختر الوصفة', 'danger'); return false; }
    const checks = [...document.querySelectorAll('#modalBody .alc')].map(cb => ({ item: cb.dataset.text, checked: cb.checked }));
    const allChecked = checks.every(c => c.checked);
    if (!allChecked) { toast('⛔ لازم تأكيد كل بنود التنظيف قبل الحفظ — علّم على البنود الناقصة الأول', 'danger'); return false; }
    const recipe = STATE.recipes.recipes.find(r => r.id === recId);
    const op = _getAllWorkers().find(w => w.id === document.getElementById('alOp').value);
    const _alOrder = (STATE.orders.orders || []).find(o => o.id === (document.getElementById('alOrder')?.value || ''));
    const _alBatch = ((STATE.proDb && STATE.proDb.batches) || []).find(b => b.id === (document.getElementById('alBatch')?.value || ''));
    if (!STATE.quality.allergens) STATE.quality.allergens = [];
    const _alEntry = {
      id: _uid('al'), datetime: document.getElementById('alDt').value,
      operatorId: op ? op.id : '', operatorName: op ? op.name : '',
      recipeId: recId, recipeName: recipe ? recipe.name : '', recipeCode: recipe ? recipe.code : '',
      orderId: _alOrder ? _alOrder.id : '', orderNumber: _alOrder ? _alOrder.number : null,
      batchId: _alBatch ? _alBatch.id : '', batchCode: _alBatch ? (_alBatch.code || '') : '', lotCode: _alBatch ? (_alBatch.lotCode || '') : '',
      checks, allChecked, notes: document.getElementById('alNotes').value.trim(),
      createdAt: new Date().toISOString(),
    };
    STATE.quality.allergens.push(_alEntry);
    await saveQuality();
    if (_alBatch) {
      _alBatch.allergenLogId = _alEntry.id;
      await saveProDb();
    }
    try { await auditLog('allergen.log', 'سجل تشغيل كونش حساسية: ' + _alEntry.recipeCode + ' — ' + _alEntry.recipeName + (_alOrder ? ' — أمر #' + _alOrder.number : '') + (_alBatch ? ' — تشغيلة ' + _alBatch.lotCode : ''), { allergenLogId: _alEntry.id, orderId: _alEntry.orderId, batchId: _alEntry.batchId }); } catch (e) {}
    toast('✅ تم التسجيل' + (_alBatch ? ' وتم ربطه بالتشغيلة ' + _alBatch.lotCode : ''), 'success');
    renderQualityTab();
    return true;
  });
}

function renderQualityHistoryView() {
  const qs = STATE.quality.checks || [];
  const als = STATE.quality.allergens || [];
  const content = document.getElementById('quaContent');
  if (!qs.length && !als.length) { content.innerHTML = '<div class="empty"><div class="emo">📜</div><h4>لا يوجد سجلات</h4></div>'; return; }
  content.innerHTML = `
    <h3 style="color:var(--primary);margin:10px 0;font-size:14px;">📅 شيك ليست الجودة (${qs.length})</h3>
    ${qs.length ? `<table style="width:100%;border-collapse:collapse;background:var(--surface);border-radius:10px;overflow:hidden;border:1px solid var(--border);margin-bottom:14px;">
      <thead><tr style="background:var(--bg-2);"><th style="padding:9px;text-align:right;font-size:12px;">التاريخ</th><th style="padding:9px;text-align:center;font-size:12px;">النسبة</th><th style="padding:9px;text-align:center;font-size:12px;">تم/إجمالي</th><th style="padding:9px;text-align:center;font-size:12px;"></th></tr></thead>
      <tbody>${[...qs].reverse().map(q => `<tr style="border-top:1px solid var(--border);">
        <td style="padding:9px;font-size:12px;">${q.date}</td>
        <td style="padding:9px;text-align:center;"><strong style="color:${q.percent>=90?'var(--success)':q.percent>=70?'var(--warning)':'var(--danger)'};">${q.percent}%</strong></td>
        <td style="padding:9px;text-align:center;font-size:12px;">${q.done}/${q.total}</td>
        <td style="padding:9px;text-align:center;"><button class="btn ghost sm" onclick="deleteQualityCheck('${q.id}')" style="color:var(--danger);font-size:11px;">🗑️</button></td>
      </tr>`).join('')}</tbody>
    </table>` : '<p style="color:var(--muted);font-size:12px;">لا يوجد</p>'}

    <h3 style="color:#A855F7;margin:10px 0;font-size:14px;">⚠️ سجل الحساسيات (${als.length})</h3>
    ${als.length ? `<table style="width:100%;border-collapse:collapse;background:var(--surface);border-radius:10px;overflow:hidden;border:1px solid var(--border);">
      <thead><tr style="background:var(--bg-2);"><th style="padding:9px;text-align:right;font-size:12px;">التاريخ</th><th style="padding:9px;text-align:right;font-size:12px;">الوصفة</th><th style="padding:9px;text-align:right;font-size:12px;">المسؤول</th><th style="padding:9px;text-align:center;font-size:12px;">التحقق</th><th style="padding:9px;text-align:center;font-size:12px;"></th></tr></thead>
      <tbody>${[...als].reverse().map(a => `<tr style="border-top:1px solid var(--border);">
        <td style="padding:9px;font-size:12px;">${_fmtDT(a.datetime)}</td>
        <td style="padding:9px;font-size:12px;"><strong>${_esc(a.recipeCode||'')}</strong> ${_esc(a.recipeName||'')}${a.orderNumber ? '<div style="font-size:10.5px;color:var(--text-3);">أمر #' + _esc(a.orderNumber) + (a.lotCode ? ' • لوت ' + _esc(a.lotCode) : '') + '</div>' : ''}</td>
        <td style="padding:9px;font-size:12px;">${_esc(a.operatorName||'—')}</td>
        <td style="padding:9px;text-align:center;">${a.allChecked ? '<span style="color:var(--success);font-weight:bold;">✅ مكتمل</span>' : '<span style="color:var(--warning);">⚠️ ناقص</span>'}</td>
        <td style="padding:9px;text-align:center;"><button class="btn ghost sm" onclick="deleteAllergenLog('${a.id}')" style="color:var(--danger);font-size:11px;">🗑️</button></td>
      </tr>`).join('')}</tbody>
    </table>` : '<p style="color:var(--muted);font-size:12px;">لا يوجد</p>'}
  `;
}

async function deleteQualityCheck(id) {
  if (!confirm('حذف الشيك ليست؟')) return;
  STATE.quality.checks = (STATE.quality.checks || []).filter(q => q.id !== id);
  await saveQuality();
  renderQualityHistoryView();
}
async function deleteAllergenLog(id) {
  if (!confirm('حذف سجل الحساسية؟')) return;
  STATE.quality.allergens = (STATE.quality.allergens || []).filter(a => a.id !== id);
  await saveQuality();
  renderQualityHistoryView();
}

// =========================
// تبويب: التغليف والتنظيف
// =========================
function renderPackaging() {
  const items = STATE.packaging.items || [];
  const list = document.getElementById('pkgList');
  if (!list) return;
  document.getElementById('pkgKpiTotal').textContent = items.length;
  document.getElementById('pkgKpiJars').textContent = items.filter(i => i.cat === 'برطمان').length;
  document.getElementById('pkgKpiStickers').textContent = items.filter(i => i.cat === 'استيكر').length;
  const low = items.filter(i => i.qty <= i.min);
  document.getElementById('pkgKpiLow').textContent = low.length;
  const bPkg = document.getElementById('bPkg');
  if (bPkg) { bPkg.textContent = low.length || items.length; bPkg.style.background = low.length > 0 ? 'var(--warning)' : ''; }

  const search = (document.getElementById('pkgSearch')?.value || '').toLowerCase();
  const flt = document.getElementById('pkgFlt')?.value || 'all';
  let arr = items.filter(i => {
    if (flt !== 'all' && i.cat !== flt) return false;
    if (search && !i.name.toLowerCase().includes(search)) return false;
    return true;
  });
  // Sort: critical first
  arr.sort((a,b) => {
    const sa = a.qty <= a.min*0.5 ? 0 : a.qty <= a.min ? 1 : 2;
    const sb = b.qty <= b.min*0.5 ? 0 : b.qty <= b.min ? 1 : 2;
    return sa - sb;
  });
  if (!arr.length) { list.innerHTML = '<div class="empty"><div class="emo">🏷️</div><h4>لا يوجد أصناف</h4></div>'; return; }
  list.innerHTML = _renderInvTable(arr, 'packaging');
}

function renderCleaning() {
  const items = STATE.cleaning.items || [];
  const list = document.getElementById('clnList');
  if (!list) return;
  document.getElementById('clnKpiTotal').textContent = items.length;
  document.getElementById('clnKpiPPE').textContent = items.filter(i => i.cat === 'ppe').length;
  document.getElementById('clnKpiCleaners').textContent = items.filter(i => i.cat === 'cleaner').length;
  const low = items.filter(i => i.qty <= i.min);
  document.getElementById('clnKpiLow').textContent = low.length;
  const bCln = document.getElementById('bCln');
  if (bCln) { bCln.textContent = low.length || items.length; bCln.style.background = low.length > 0 ? 'var(--warning)' : ''; }

  const search = (document.getElementById('clnSearch')?.value || '').toLowerCase();
  let arr = items.filter(i => !search || i.name.toLowerCase().includes(search));
  arr.sort((a,b) => {
    const sa = a.qty <= a.min*0.5 ? 0 : a.qty <= a.min ? 1 : 2;
    const sb = b.qty <= b.min*0.5 ? 0 : b.qty <= b.min ? 1 : 2;
    return sa - sb;
  });
  if (!arr.length) { list.innerHTML = '<div class="empty"><div class="emo">🧼</div><h4>لا يوجد أصناف</h4></div>'; return; }
  list.innerHTML = _renderInvTable(arr, 'cleaning');
}

function _renderInvTable(arr, type) {
  return `
    <table style="width:100%;border-collapse:collapse;background:var(--surface);border-radius:12px;overflow:hidden;border:1px solid var(--border);">
      <thead>
        <tr style="background:var(--bg-2);">
          <th style="padding:10px;text-align:right;font-size:12px;color:var(--text-2);">الصنف</th>
          <th style="padding:10px;text-align:center;font-size:12px;color:var(--text-2);">الفئة</th>
          <th style="padding:10px;text-align:center;font-size:12px;color:var(--text-2);">المتاح</th>
          <th style="padding:10px;text-align:center;font-size:12px;color:var(--text-2);">الحد الأدنى</th>
          <th style="padding:10px;text-align:center;font-size:12px;color:var(--text-2);">الحالة</th>
          <th style="padding:10px;text-align:right;font-size:12px;color:var(--text-2);">ملاحظات</th>
          <th style="padding:10px;text-align:center;font-size:12px;color:var(--text-2);"></th>
        </tr>
      </thead>
      <tbody>
        ${arr.map((it, idx) => {
          const realIdx = STATE[type].items.indexOf(it);
          const _disInv = (typeof canDo === 'function' && canDo(type === 'packaging' ? 'packaging.edit' : 'cleaning.edit')) ? '' : 'disabled title="صلاحيتك لا تسمح"';
          let badge = '', bg = '';
          if (it.qty <= 0) { badge = '🚫 نفذت'; bg = 'background:var(--danger);color:white;'; }
          else if (it.qty <= it.min * 0.5) { badge = '🔴 حرجة'; bg = 'background:#DC2626;color:white;'; }
          else if (it.qty <= it.min) { badge = '⚠️ منخفضة'; bg = 'background:var(--warning);color:white;'; }
          else { badge = '✅ متاحة'; bg = 'background:var(--success);color:white;'; }
          const catLabels = { 'برطمان':'🫙 برطمان','استيكر':'📜 استيكر','كرتونة':'📦 كرتونة','طبة':'🔘 طبة','other':'📦 أخرى','cleaner':'🧽 مادة تنظيف','ppe':'🦺 مهمات' };
          return `<tr style="border-top:1px solid var(--border);">
            <td style="padding:9px;font-size:13px;font-weight:600;">${_esc(it.name)}</td>
            <td style="padding:9px;text-align:center;font-size:11px;color:var(--text-3);">${catLabels[it.cat] || it.cat}</td>
            <td style="padding:9px;text-align:center;"><strong style="color:${it.qty <= it.min ? 'var(--danger)' : 'var(--success)'};font-size:15px;">${it.qty}</strong> <small style="color:var(--muted);">${it.unit}</small></td>
            <td style="padding:9px;text-align:center;font-size:12px;color:var(--text-3);">${it.min}</td>
            <td style="padding:9px;text-align:center;"><span style="padding:3px 9px;border-radius:10px;font-size:11px;font-weight:bold;${bg}">${badge}</span></td>
            <td style="padding:9px;font-size:11px;color:var(--text-3);max-width:200px;">${_esc(it.note||'')||'—'}</td>
            <td style="padding:9px;text-align:center;white-space:nowrap;">
              <button class="btn ghost sm" onclick="quickInvTx('${type}',${realIdx},'add')" title="إضافة" style="color:var(--success);font-size:11px;padding:3px 8px;" ${_disInv}>➕</button>
              <button class="btn ghost sm" onclick="quickInvTx('${type}',${realIdx},'sub')" title="سحب" style="color:var(--warning);font-size:11px;padding:3px 8px;" ${_disInv}>➖</button>
              <button class="btn ghost sm" onclick="editInvItem('${type}',${realIdx})" title="تعديل" style="color:var(--info);font-size:11px;padding:3px 8px;" ${_disInv}>✏️</button>
              <button class="btn ghost sm" onclick="deleteInvItem('${type}',${realIdx})" title="حذف" style="color:var(--danger);font-size:11px;padding:3px 8px;" ${_disInv}>🗑️</button>
            </td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>
  `;
}

async function quickInvTx(type, idx, op) {
  if (typeof requireDo === 'function' && !requireDo(type === 'packaging' ? 'packaging.edit' : 'cleaning.edit')) return;
  const item = STATE[type].items[idx];
  const amount = parseFloat(prompt(`${op === 'add' ? 'إضافة' : 'سحب'} كمية من "${item.name}" (${item.unit}):`));
  if (!amount || amount <= 0) return;
  const ref = prompt('السبب / المرجع (اختياري):') || '';
  if (op === 'add') item.qty = +(item.qty + amount).toFixed(3);
  else item.qty = +(Math.max(0, item.qty - amount)).toFixed(3);
  if (!STATE[type].transactions) STATE[type].transactions = [];
  STATE[type].transactions.push({ id:_uid('tx'), item: item.name, type: op, amount, ref, date: _todayStr(), createdAt: new Date().toISOString() });
  if (type === 'packaging') { await savePackaging(); renderPackaging(); }
  else { await saveCleaning(); renderCleaning(); }
  try { await auditLog('inv.tx.' + type, (op === 'add' ? 'إضافة' : 'سحب') + ' ' + amount + ' ' + (item.unit || '') + ' من ' + item.name + (ref ? ' — ' + ref : ''), { store: type, item: item.name, op: op, amount: amount, ref: ref }); } catch (e) {}
  toast(`✅ ${op === 'add' ? 'تم الإضافة' : 'تم السحب'}: ${item.name} ${amount} ${item.unit}`, 'success');
}

function openInvItemModal(type) {
  if (typeof requireDo === 'function' && !requireDo(type === 'packaging' ? 'packaging.edit' : 'cleaning.edit')) return;
  const cats = type === 'packaging'
    ? [['برطمان','🫙 برطمان'],['استيكر','📜 استيكر'],['كرتونة','📦 كرتونة'],['طبة','🔘 طبة'],['other','📦 أخرى']]
    : [['cleaner','🧽 مادة تنظيف'],['ppe','🦺 مهمات وقاية']];
  const units = ['قطعة','كرتونة','عبوة','كجم','جرام','لتر','مل'];
  const bodyHtml = `
    <input type="hidden" id="invItemEditIdx" value="">
    <div style="display:grid;grid-template-columns:2fr 1fr;gap:12px;">
      <div>
        <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:4px;font-weight:600;">الاسم *</label>
        <input type="text" id="invItName" style="width:100%;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);">
      </div>
      <div>
        <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:4px;font-weight:600;">الفئة</label>
        <select id="invItCat" style="width:100%;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);">
          ${cats.map(([v,l]) => `<option value="${v}">${l}</option>`).join('')}
        </select>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-top:12px;">
      <div>
        <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:4px;font-weight:600;">الكمية الحالية</label>
        <input type="number" id="invItQty" value="0" step="0.1" style="width:100%;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);">
      </div>
      <div>
        <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:4px;font-weight:600;">الوحدة</label>
        <select id="invItUnit" style="width:100%;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);">
          ${units.map(u => `<option value="${u}">${u}</option>`).join('')}
        </select>
      </div>
      <div>
        <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:4px;font-weight:600;">الحد الأدنى للتنبيه</label>
        <input type="number" id="invItMin" value="0" step="0.1" style="width:100%;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);">
      </div>
    </div>
    <div style="margin-top:12px;">
      <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:4px;font-weight:600;">ملاحظات</label>
      <input type="text" id="invItNote" style="width:100%;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);">
    </div>
  `;
  _openModal(type === 'packaging' ? '🏷️ إضافة صنف تغليف' : '🧼 إضافة صنف تنظيف', bodyHtml, async () => {
    const name = document.getElementById('invItName').value.trim();
    if (!name) { toast('الاسم مطلوب', 'danger'); return false; }
    const editIdx = document.getElementById('invItemEditIdx').value;
    const item = {
      name, cat: document.getElementById('invItCat').value,
      qty: parseFloat(document.getElementById('invItQty').value) || 0,
      unit: document.getElementById('invItUnit').value,
      min: parseFloat(document.getElementById('invItMin').value) || 0,
      note: document.getElementById('invItNote').value.trim(),
    };
    if (!STATE[type].items) STATE[type].items = [];
    const _beforeItem = editIdx !== '' ? _deepCloneCfp(STATE[type].items[parseInt(editIdx)] || {}) : {};
    if (editIdx !== '') STATE[type].items[parseInt(editIdx)] = item;
    else STATE[type].items.push(item);
    if (type === 'packaging') { await savePackaging(); renderPackaging(); }
    else { await saveCleaning(); renderCleaning(); }
    try { await auditDiff('inv.item.' + type, (editIdx !== '' ? 'تعديل صنف' : 'إضافة صنف') + ' ' + item.name + ' في ' + type, _beforeItem, item, { store: type }); } catch (e) {}
    toast('✅ تم الحفظ', 'success');
    return true;
  });
}

function editInvItem(type, idx) {
  if (typeof requireDo === 'function' && !requireDo(type === 'packaging' ? 'packaging.edit' : 'cleaning.edit')) return;
  const it = STATE[type].items[idx];
  openInvItemModal(type);
  setTimeout(() => {
    document.getElementById('invItemEditIdx').value = idx;
    document.getElementById('invItName').value = it.name;
    document.getElementById('invItCat').value = it.cat;
    document.getElementById('invItQty').value = it.qty;
    document.getElementById('invItUnit').value = it.unit;
    document.getElementById('invItMin').value = it.min;
    document.getElementById('invItNote').value = it.note || '';
  }, 50);
}

async function deleteInvItem(type, idx) {
  if (typeof requireDo === 'function' && !requireDo(type === 'packaging' ? 'packaging.edit' : 'cleaning.edit')) return;
  const it = STATE[type].items[idx];
  if (!confirm(`حذف "${it.name}" من المخزون؟`)) return;
  const _beforeDelInv = _deepCloneCfp(it);
  STATE[type].items.splice(idx, 1);
  if (type === 'packaging') { await savePackaging(); renderPackaging(); }
  else { await saveCleaning(); renderCleaning(); }
  try { await auditDiff('inv.item.' + type, 'حذف صنف ' + it.name + ' من ' + type, _beforeDelInv, {}, { store: type }); } catch (e) {}
  toast('تم الحذف', 'success');
}

function openInvTxModal(type, op) {
  if (typeof requireDo === 'function' && !requireDo(type === 'packaging' ? 'packaging.edit' : 'cleaning.edit')) return;
  const items = STATE[type].items || [];
  if (!items.length) { toast('لا يوجد أصناف. أضف أصناف الأول.', 'warning'); return; }
  const bodyHtml = `
    <div>
      <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:4px;font-weight:600;">الصنف</label>
      <select id="txItem" style="width:100%;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);">
        ${items.map((it, i) => `<option value="${i}">${_esc(it.name)} (متاح: ${it.qty} ${it.unit})</option>`).join('')}
      </select>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px;">
      <div>
        <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:4px;font-weight:600;">الكمية</label>
        <input type="number" id="txQty" step="0.1" style="width:100%;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);">
      </div>
      <div>
        <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:4px;font-weight:600;">التاريخ</label>
        <input type="date" id="txDate" value="${_todayStr()}" style="width:100%;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);">
      </div>
    </div>
    <div style="margin-top:12px;">
      <label style="display:block;font-size:12px;color:var(--text-2);margin-bottom:4px;font-weight:600;">السبب / المرجع</label>
      <input type="text" id="txRef" placeholder="${op === 'add' ? 'مثال: شراء من المورد، استلام كرتونة...' : 'مثال: طلب #15، تنظيف يومي...'}" style="width:100%;padding:9px;background:var(--bg-1);border:1px solid var(--border);border-radius:7px;color:var(--text);">
    </div>
  `;
  _openModal(op === 'add' ? '➕ إضافة كمية' : '➖ صرف كمية', bodyHtml, async () => {
    const idx = parseInt(document.getElementById('txItem').value);
    const qty = parseFloat(document.getElementById('txQty').value);
    if (!qty || qty <= 0) { toast('الكمية مطلوبة', 'danger'); return false; }
    const item = STATE[type].items[idx];
    if (op === 'add') item.qty = +(item.qty + qty).toFixed(3);
    else item.qty = +(Math.max(0, item.qty - qty)).toFixed(3);
    if (!STATE[type].transactions) STATE[type].transactions = [];
    STATE[type].transactions.push({
      id: _uid('tx'), item: item.name, type: op, amount: qty,
      date: document.getElementById('txDate').value, ref: document.getElementById('txRef').value.trim(),
      createdAt: new Date().toISOString(),
    });
    if (type === 'packaging') { await savePackaging(); renderPackaging(); }
    else { await saveCleaning(); renderCleaning(); }
    try { await auditLog('inv.tx.' + type, (op === 'add' ? 'إضافة' : 'سحب') + ' ' + qty + ' ' + (item.unit || '') + ' من ' + item.name + (document.getElementById('txRef') && document.getElementById('txRef').value.trim() ? ' — ' + document.getElementById('txRef').value.trim() : ''), { store: type, item: item.name, op: op, amount: qty }); } catch (e) {}
    toast('✅ تم', 'success');
    return true;
  });
}

// =========================
// Modal Helper - يستخدم openModal الموجود أصلاً في التطبيق
// =========================
function _openModal(title, bodyHtml, onSave) {
  // openModal: متاحة على مستوى السكريبت
  openModal(title, bodyHtml, onSave);
}
