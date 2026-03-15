// ============================================================
//  LibraryQuiet – alerts-admin.js  (uses AppData)
//  Admin: full controls + message thread on every alert
// ============================================================

let currentTab       = 'all';
let selectedIds      = new Set();
let viewTargetId     = null;
let currentFilters   = { search:'', type:'', zone:'' };

function noiseColor(db)  { return db < 40 ? '#10b981' : db < 60 ? '#f59e0b' : '#ef4444'; }
function el(id)          { return document.getElementById(id); }
function setText(id,v)   { const e=el(id); if(e) e.textContent=v; }
function escapeHtml(str) { return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>'); }

function startClock() {
  const update = () => {
    const now = new Date();
    setText('tb-date', now.toLocaleDateString('en-PH',{weekday:'long',year:'numeric',month:'long',day:'numeric'}) + ' · ' + now.toLocaleTimeString('en-PH'));
  };
  update(); setInterval(update, 1000);
}
function toggleSidebar() { el('sidebar').classList.toggle('collapsed'); }

function renderStats() {
  const alerts   = AppData.getAlerts();
  const active   = alerts.filter(a=>a.status==='active').length;
  const critical = alerts.filter(a=>a.type==='critical').length;
  const resolved = alerts.filter(a=>a.status==='resolved').length;
  setText('s-active', active); setText('s-critical', critical);
  setText('s-resolved', resolved); setText('s-total', alerts.length);
  setText('bell-count', active); setText('alert-nb', active);
}

function populateZoneFilter() {
  const sel = el('zone-filter'); if (!sel) return;
  const zones = [...new Set(AppData.getAlerts().map(a=>a.zone))];
  sel.innerHTML = '<option value="">All Zones</option>' + zones.map(z=>`<option>${z}</option>`).join('');
}

function getFiltered() {
  let alerts = AppData.getAlerts();
  if (currentTab==='active')   alerts = alerts.filter(a=>a.status==='active');
  if (currentTab==='resolved') alerts = alerts.filter(a=>a.status==='resolved');
  if (currentFilters.search)   alerts = alerts.filter(a=>a.zone.toLowerCase().includes(currentFilters.search.toLowerCase())||a.msg.toLowerCase().includes(currentFilters.search.toLowerCase()));
  if (currentFilters.type)     alerts = alerts.filter(a=>a.type===currentFilters.type);
  if (currentFilters.zone)     alerts = alerts.filter(a=>a.zone===currentFilters.zone);
  return alerts;
}

function filterAlerts() {
  currentFilters.search = el('search-input').value;
  currentFilters.type   = el('type-filter').value;
  currentFilters.zone   = el('zone-filter').value;
  renderTable();
}

function setTab(tab, btn) {
  currentTab = tab;
  document.querySelectorAll('.ftab').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active'); clearSelection(); renderTable();
}

function resetFilters() {
  currentTab = 'all'; currentFilters = { search:'', type:'', zone:'' };
  el('search-input').value=''; el('type-filter').value=''; el('zone-filter').value='';
  document.querySelectorAll('.ftab').forEach(b=>b.classList.remove('active'));
  document.querySelector('.ftab').classList.add('active');
  clearSelection(); renderTable();
}

function renderTable() {
  const tbody  = el('alerts-tbody'); if (!tbody) return;
  const alerts = getFiltered();
  setText('tbl-count', `Showing ${alerts.length} of ${AppData.getAlerts().length} alert${AppData.getAlerts().length!==1?'s':''}`);
  if (alerts.length===0) { tbody.innerHTML=`<tr><td colspan="10" style="text-align:center;padding:40px;color:var(--light);">No alerts found.</td></tr>`; return; }
  tbody.innerHTML = alerts.map((a,i) => {
    const typeBadge   = a.type==='critical'?'<span class="badge b-red">🔴 Critical</span>':a.type==='warning'?'<span class="badge b-yellow">⚠️ Warning</span>':'<span class="badge b-green">ℹ Info</span>';
    const statusBadge = a.status==='active'?'<span class="badge b-red">Active</span>':'<span class="badge b-gray">Resolved</span>';
    const resolveBtn  = a.status==='active'?'<span style="font-size:11px;color:#94a3b8;">Pending</span>':'<span style="font-size:11px;color:#94a3b8;">—</span>';
    const checked     = selectedIds.has(a.id)?'checked':'';
    const rowClass    = a.type==='critical'?'row-critical':'';
    const msgCount    = (a.messages||[]).length;
    const msgBubble   = msgCount>0?`<span class="msg-bubble">${msgCount}</span>`:'';
    return `<tr class="${rowClass}" id="row-${a.id}">
      <td><input type="checkbox" ${checked} onchange="toggleSelect('${a.id}',this)"/></td>
      <td class="mono">${i+1}</td>
      <td style="color:var(--muted);font-size:12px;white-space:nowrap;">${a.date||''}<br>${a.time}</td>
      <td style="font-weight:800;">${a.zone}</td>
      <td><span style="font-weight:900;color:${noiseColor(a.level)};font-family:'JetBrains Mono',monospace;">${a.level} dB</span></td>
      <td>${typeBadge}</td>
      <td style="color:var(--muted);">${a.msg}</td>
      <td>${statusBadge}</td>
      <td style="font-size:12px;color:var(--muted);">${a.resolvedBy||'—'}</td>
      <td><div class="action-btns">
        <button class="tbl-btn tb-view" onclick="openView('${a.id}')">💬 ${msgBubble}</button>
        ${resolveBtn}
        <button class="tbl-btn tb-del" onclick="deleteAlert('${a.id}')">🗑</button>
      </div></td>
    </tr>`;
  }).join('');
}

function toggleSelect(id, cb) { if(cb.checked) selectedIds.add(id); else selectedIds.delete(id); updateBulkBar(); }
function toggleSelectAll(cb) { const a=getFiltered(); if(cb.checked) a.forEach(x=>selectedIds.add(x.id)); else selectedIds.clear(); renderTable(); updateBulkBar(); }
function clearSelection() { selectedIds.clear(); const sa=el('select-all'); if(sa) sa.checked=false; updateBulkBar(); renderTable(); }
function updateBulkBar() { const bar=el('bulk-bar'); setText('bulk-count',selectedIds.size); if(selectedIds.size>0) bar.classList.add('show'); else bar.classList.remove('show'); }
function bulkResolve() { showToast('🔒 Only the Library Manager can resolve alerts.','info'); }
function bulkDelete() { AppData.saveAlerts(AppData.getAlerts().filter(a=>!selectedIds.has(a.id))); showToast(`🗑️ ${selectedIds.size} deleted.`,'info'); clearSelection(); renderStats(); renderTable(); populateZoneFilter(); }
function quickResolve(id,e) { e.stopPropagation(); showToast('🔒 Only the Library Manager can resolve alerts.','info'); }
function deleteAlert(id) { AppData.saveAlerts(AppData.getAlerts().filter(a=>a.id!==id)); showToast('🗑️ Deleted.','info'); renderStats(); renderTable(); populateZoneFilter(); }
function resolveAllActive() { showToast('🔒 Only the Library Manager can resolve alerts.','info'); }
function simulateAlert() {
  const zones=['Group Study Area','Study Room B','Computer Lab','Reading Hall A',"Children's Corner"];
  const zone=zones[Math.floor(Math.random()*zones.length)]; const level=Math.floor(Math.random()*30)+60;
  const now=new Date();
  AppData.addAlert({ id:'A-'+Date.now(),zone,level,time:now.toLocaleTimeString('en-PH',{hour:'2-digit',minute:'2-digit'}),date:now.toLocaleDateString('en-PH',{year:'numeric',month:'long',day:'numeric'}),type:level>=75?'critical':'warning',msg:level>=75?'Critical noise level detected':'Noise threshold exceeded',status:'active',resolvedBy:null,resolvedAt:null,sentToAdmin:false,messages:[] });
  showToast(`⚠️ Simulated alert for ${zone}`,'info'); renderStats(); renderTable(); populateZoneFilter();
}

// ── VIEW MODAL + MESSAGE THREAD ────────────────────────────
function openView(id) {
  viewTargetId = id;
  refreshViewModal(id);
  el('view-overlay').classList.add('show');
  el('view-modal').classList.add('show');
  setTimeout(()=>{ const t=el('msg-thread'); if(t) t.scrollTop=t.scrollHeight; },80);
}

function refreshViewModal(id) {
  const a = AppData.getAlerts().find(x=>x.id===id); if(!a) return;
  const col=noiseColor(a.level), session=AppData.getSession();
  const msgs = a.messages||[];
  const btn  = el('modal-resolve-btn');
  if (btn) {
    if (a.status==='resolved') {
      btn.disabled=true; btn.textContent='✓ Already Resolved';
      btn.style.cssText='background:#f1f5f9;color:#94a3b8;cursor:not-allowed;border:none;';
    } else {
      btn.disabled=true;
      btn.textContent='🔒 Manager Resolves Only';
      btn.style.cssText='background:#f1f5f9;color:#94a3b8;cursor:not-allowed;border:none;padding:8px 16px;border-radius:8px;font-size:12px;font-weight:700;';
    }
  }
  el('view-body').innerHTML=`
    <div class="view-grid">
      <div class="view-field"><div class="vf-label">Zone</div><div class="vf-val">${a.zone}</div></div>
      <div class="view-field"><div class="vf-label">Noise Level</div><div class="vf-val" style="color:${col};font-size:20px;">${a.level} dB</div></div>
      <div class="view-field"><div class="vf-label">Type</div><div class="vf-val">${a.type==='critical'?'🔴 Critical':a.type==='warning'?'⚠️ Warning':'ℹ Info'}</div></div>
      <div class="view-field"><div class="vf-label">Status</div><div class="vf-val">${a.status==='active'?'🔴 Active':'✅ Resolved'}</div></div>
      <div class="view-field"><div class="vf-label">Date & Time</div><div class="vf-val" style="font-size:12px;">${a.date||''} · ${a.time}</div></div>
      <div class="view-field"><div class="vf-label">Resolved By</div><div class="vf-val">${a.resolvedBy||'—'}</div></div>
      <div class="view-field" style="grid-column:1/-1"><div class="vf-label">Alert Message</div><div class="vf-val" style="font-weight:500;color:var(--muted);">${a.msg}</div></div>
    </div>
    <div class="msg-section">
      <div class="msg-thread-header">
        <div class="msg-thread-title">💬 Notes & Messages <span class="msg-count-badge">${msgs.length}</span></div>
        <div class="msg-thread-sub">Visible to Admin and Manager</div>
      </div>
      <div class="msg-thread" id="msg-thread">
        ${msgs.length===0?'<div class="msg-empty">No notes yet. Add one below.</div>':msgs.map(m=>bubbleHtml(m,session)).join('')}
      </div>
      <div class="msg-compose">
        <div class="msg-compose-top">
          <div class="msg-av admin-av">${session?.name?session.name[0].toUpperCase():'A'}</div>
          <textarea class="msg-input" id="msg-input" placeholder="Type a note or instruction..." rows="2"></textarea>
        </div>
        <div class="msg-compose-footer">
          <span class="msg-hint">👑 Posting as <strong>${session?.name||'Administrator'}</strong></span>
          <button class="btn-msg-send" onclick="sendMessage('${id}')">📨 Send</button>
        </div>
      </div>
    </div>`;
  setTimeout(()=>{ const t=el('msg-thread'); if(t) t.scrollTop=t.scrollHeight; },30);
}

function bubbleHtml(m, session) {
  const isMe    = session && m.from===session.name;
  const avColor = m.role==='Administrator'||m.role==='admin'?'admin-av':'manager-av';
  const init    = m.from?m.from[0].toUpperCase():'?';
  const roleLbl = m.role==='Administrator'||m.role==='admin'?'👑 Admin':'📋 Manager';
  return `<div class="msg-bubble-wrap ${isMe?'msg-me':'msg-other'}">
    ${!isMe?`<div class="msg-av ${avColor}">${init}</div>`:''}
    <div class="msg-bubble-content">
      <div class="msg-meta"><span class="msg-from">${m.from}</span><span class="msg-role">${roleLbl}</span><span class="msg-time">${m.time}</span></div>
      <div class="msg-text">${escapeHtml(m.text)}</div>
    </div>
    ${isMe?`<div class="msg-av ${avColor}">${init}</div>`:''}
  </div>`;
}

function sendMessage(alertId) {
  const input=el('msg-input'); const text=input.value.trim();
  if(!text){ input.style.borderColor='#ef4444'; setTimeout(()=>input.style.borderColor='',1500); return; }
  const session=AppData.getSession(); const now=new Date();
  AppData.addAlertMessage(alertId,{ id:'M-'+Date.now(), from:session?.name||'Administrator', role:session?.role||'Administrator', text, time:now.toLocaleTimeString('en-PH',{hour:'2-digit',minute:'2-digit'}), date:now.toLocaleDateString('en-PH') });
  input.value=''; refreshViewModal(alertId); renderTable();
  setTimeout(()=>{ const t=el('msg-thread'); if(t) t.scrollTop=t.scrollHeight; },50);
  showToast('📨 Note sent!','success');
}

function closeView() { el('view-overlay').classList.remove('show'); el('view-modal').classList.remove('show'); viewTargetId=null; }
function showToast(msg,type='info') { const t=el('toast'); t.textContent=msg; t.className=`toast ${type} show`; clearTimeout(t._t); t._t=setTimeout(()=>t.classList.remove('show'),3000); }
document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeView(); });
document.addEventListener('DOMContentLoaded',()=>{ AppData.applySession(); startClock(); renderStats(); populateZoneFilter(); renderTable(); AppData.updateNotifBadge(); setInterval(()=>{ renderStats(); renderTable(); AppData.updateNotifBadge(); },3000); });