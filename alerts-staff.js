// ============================================================
//  LibraryQuiet – alerts-staff.js
//  Staff: view only — NO resolve, NO acknowledge, NO delete
//  Requires: app-data.js loaded first
// ============================================================

function el(id)        { return document.getElementById(id); }
function setText(id,v) { const e=el(id); if(e) e.textContent=v; }

let currentTab    = 'all';
let currentSearch = '';
let currentType   = '';
let currentZone   = '';
let viewTargetId  = null;

// ── CLOCK ──────────────────────────────────────────────────
function startClock() {
  const update = () => {
    const now = new Date();
    setText('tb-date',
      now.toLocaleDateString('en-PH',{weekday:'long',year:'numeric',month:'long',day:'numeric'})
      + ' · ' + now.toLocaleTimeString('en-PH'));
  };
  update(); setInterval(update, 1000);
}

function toggleSidebar() { el('sidebar').classList.toggle('collapsed'); }

// ── STATS ──────────────────────────────────────────────────
function renderStats() {
  const alerts   = AppData.getAlerts();
  const active   = alerts.filter(a => a.status==='active').length;
  const critical = alerts.filter(a => a.type==='critical').length;
  const resolved = alerts.filter(a => a.status==='resolved').length;
  setText('s-active',   active);
  setText('s-critical', critical);
  setText('s-resolved', resolved);
  setText('s-total',    alerts.length);
  AppData.updateNotifBadge();
}

// ── ZONE FILTER POPULATE ───────────────────────────────────
function populateZoneFilter() {
  const sel   = el('zone-filter'); if (!sel) return;
  const zones = [...new Set(AppData.getAlerts().map(a => a.zone))];
  zones.forEach(z => {
    const opt = document.createElement('option');
    opt.value = z; opt.textContent = z;
    sel.appendChild(opt);
  });
}

// ── FILTER ────────────────────────────────────────────────
function setTab(tab, btn) {
  currentTab = tab;
  document.querySelectorAll('.ftab').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderTable();
}

function filterAlerts() {
  currentSearch = (el('search-input')?.value || '').toLowerCase();
  currentType   = el('type-filter')?.value  || '';
  currentZone   = el('zone-filter')?.value  || '';
  renderTable();
}

function resetFilters() {
  currentSearch = ''; currentType = ''; currentZone = ''; currentTab = 'all';
  if (el('search-input')) el('search-input').value = '';
  if (el('type-filter'))  el('type-filter').value  = '';
  if (el('zone-filter'))  el('zone-filter').value  = '';
  document.querySelectorAll('.ftab').forEach((b,i) => b.classList.toggle('active', i===0));
  renderTable();
}

// ── TABLE ─────────────────────────────────────────────────
function renderTable() {
  const tbody = el('alerts-tbody'); if (!tbody) return;
  let alerts = AppData.getAlerts();

  if (currentTab === 'active')   alerts = alerts.filter(a => a.status==='active');
  if (currentTab === 'resolved') alerts = alerts.filter(a => a.status==='resolved');
  if (currentSearch) alerts = alerts.filter(a =>
    a.zone.toLowerCase().includes(currentSearch) ||
    (a.msg||'').toLowerCase().includes(currentSearch)
  );
  if (currentType) alerts = alerts.filter(a => a.type === currentType);
  if (currentZone) alerts = alerts.filter(a => a.zone === currentZone);

  const noiseColor = db => db<40?'#10b981':db<60?'#f59e0b':'#ef4444';

  tbody.innerHTML = alerts.map((a, i) => {
    const tb = a.type==='critical'
      ? '<span class="badge b-red">Critical</span>'
      : '<span class="badge b-yellow">Warning</span>';
    const sb = a.status==='active'
      ? '<span class="badge b-red">Active</span>'
      : '<span class="badge b-gray">Resolved</span>';
    return `<tr class="${a.type==='critical'?'row-critical':''}">
      <td style="color:#94a3b8;font-size:12px;">${i+1}</td>
      <td style="font-size:12px;color:#64748b;white-space:nowrap;">${a.date||''}<br><span style="font-family:'JetBrains Mono',monospace;font-size:11px;">${a.time}</span></td>
      <td style="font-weight:700;">${a.zone}</td>
      <td><span style="font-weight:900;color:${noiseColor(a.level)};font-family:'JetBrains Mono',monospace;">${a.level} dB</span></td>
      <td>${tb}</td>
      <td style="color:#64748b;max-width:160px;">${a.msg}</td>
      <td>${sb}</td>
      <td style="font-size:11px;color:#94a3b8;">${a.resolvedBy||'—'}</td>
    </tr>`;
  }).join('');

  setText('tbl-count', `Showing ${alerts.length} of ${AppData.getAlerts().length} alerts`);
}

// ── MODAL — view only ──────────────────────────────────────
function openView(id) {
  const a = AppData.getAlerts().find(x => x.id===id);
  if (!a) return;
  viewTargetId = id;
  const noiseColor = db => db<40?'#10b981':db<60?'#f59e0b':'#ef4444';
  const col = noiseColor(a.level);
  const body = el('view-body');
  body.innerHTML = `
    <div class="view-grid">
      <div class="view-field"><div class="vf-label">Zone</div><div class="vf-val">${a.zone}</div></div>
      <div class="view-field"><div class="vf-label">Noise Level</div><div class="vf-val" style="color:${col};">${a.level} dB</div></div>
      <div class="view-field"><div class="vf-label">Type</div><div class="vf-val">${a.type}</div></div>
      <div class="view-field"><div class="vf-label">Status</div><div class="vf-val">${a.status==='active'?'🔴 Active':'✅ Resolved'}</div></div>
      <div class="view-field"><div class="vf-label">Date</div><div class="vf-val">${a.date||'—'}</div></div>
      <div class="view-field"><div class="vf-label">Time</div><div class="vf-val">${a.time}</div></div>
      <div class="view-divider"></div>
      <div class="view-field" style="grid-column:1/-1"><div class="vf-label">Message</div><div class="vf-val">${a.msg}</div></div>
      <div class="view-field"><div class="vf-label">Resolved By</div><div class="vf-val">${a.resolvedBy||'—'}</div></div>
      <div class="view-field"><div class="vf-label">Resolved At</div><div class="vf-val">${a.resolvedAt||'—'}</div></div>
    </div>
    <div style="margin-top:16px;padding:12px 14px;background:#faf5ff;border:1.5px solid #c4b5fd;border-radius:10px;font-size:12px;color:#5b21b6;">
      🔒 <strong>View Only</strong> — Only the Library Manager can resolve or acknowledge this alert.
    </div>`;
  el('view-overlay').classList.add('show');
  el('view-modal').classList.add('show');
}

function closeView() {
  el('view-overlay').classList.remove('show');
  el('view-modal').classList.remove('show');
  viewTargetId = null;
}

// ── LIVE UPDATE ────────────────────────────────────────────
function startLiveUpdate() {
  setInterval(() => {
    renderStats();
    renderTable();
    AppData.updateNotifBadge();
  }, 2000);
}

// ── INIT ───────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  AppData.applySession();
  startClock();
  renderStats();
  populateZoneFilter();
  renderTable();
  startLiveUpdate();
});