// ============================================================
//  LibraryQuiet – app-data.js
//  Shared data engine for Admin, Manager, and Staff
//  All roles read/write the SAME localStorage keys
//
//  USAGE:
//    AppData.getZones()              → get all zones
//    AppData.setSensorLevel(id, db)  → manually set zone noise (Admin)
//    AppData.initMap('zone-map')     → init Leaflet map
//    AppData.resetAll()              → wipe & reseed all data
// ============================================================

const AppData = (() => {

  // ── STORAGE KEYS (shared by all roles) ──────────────────────
  const KEYS = {
    zones:   'lq_zones',
    alerts:  'lq_alerts',
    reports: 'lq_reports',
    users:   'lq_users',
    session: 'lq_user',
    notifs:  'lq_notifications',
    sensor:  'lq_sensor_override',  // manual sensor values
  };

  // ── HELPERS ─────────────────────────────────────────────────
  function today() {
    return new Date().toLocaleDateString('en-PH', { year:'numeric', month:'long', day:'numeric' });
  }
  function yesterday() {
    const d = new Date(); d.setDate(d.getDate() - 1);
    return d.toLocaleDateString('en-PH', { year:'numeric', month:'long', day:'numeric' });
  }
  function nowTime() {
    return new Date().toLocaleTimeString('en-PH', { hour:'2-digit', minute:'2-digit' });
  }
  function save(key, data) {
    try { localStorage.setItem(key, JSON.stringify(data)); } catch(e) { console.warn('AppData save error:', e); }
  }
  function load(key) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch(e) { return null; }
  }

  // ── DEFAULT DATA ────────────────────────────────────────────
  const DEFAULT_ZONES = [
    { id:'Z-001', name:'Reading AREA',  floor:'1F', capacity:80,  occupied:45, level:28, warnThreshold:40, critThreshold:60, sensor:'SNS-001', status:'active', battery:85, desc:'Main reading area on the ground floor.' },
    { id:'Z-002', name:'Study AREA',    floor:'2F', capacity:20,  occupied:18, level:52, warnThreshold:40, critThreshold:60, sensor:'SNS-002', status:'active', battery:72, desc:'Private study room for small groups.' },
    { id:'Z-003', name:'Computer AREA', floor:'1F', capacity:40,  occupied:12, level:18, warnThreshold:35, critThreshold:55, sensor:'SNS-003', status:'active', battery:91, desc:'Computer laboratory section.' },
  ];

  const DEFAULT_ALERTS = [
    { id:'A-001', zone:'Computer AREA', time:'10:42 AM', date:today(), level:71, type:'warning',  msg:'Noise exceeded threshold', status:'active',   resolvedBy:null,           resolvedAt:null,       sentToAdmin:false, messages:[] },
    { id:'A-002', zone:'Study AREA',    time:'10:31 AM', date:today(), level:58, type:'warning',  msg:'Approaching noise limit',  status:'active',   resolvedBy:null,           resolvedAt:null,       sentToAdmin:false, messages:[{id:'M-001',from:'Johnlloyd P.',role:'Administrator',text:'Please monitor this zone closely. Students have exams today.',time:'10:45 AM',date:today()}] },
    { id:'A-003', zone:'Reading AREA',  time:'09:55 AM', date:today(), level:32, type:'resolved', msg:'Noise normalized',         status:'resolved', resolvedBy:'Johnlloyd P.', resolvedAt:'10:00 AM', sentToAdmin:false, messages:[] },
  ];

  const DEFAULT_REPORTS = [
    { id:'R-001', type:'Daily Noise Report',     generatedBy:'James Anticamars', role:'Library Manager', date:today(),     time:'09:00 AM', sentToAdmin:false, notes:'All zones within acceptable range in the morning.' },
    { id:'R-002', type:'Weekly Summary Report',  generatedBy:'James Anticamars', role:'Library Manager', date:yesterday(), time:'04:30 PM', sentToAdmin:true,  notes:'Study AREA had 3 violations this week.', adminReadAt:today() },
    { id:'R-003', type:'Alert Frequency Report', generatedBy:'Johnlloyd P.',     role:'Administrator',   date:yesterday(), time:'11:00 AM', sentToAdmin:false, notes:'Generated for records.' },
  ];

  const DEFAULT_USERS = [
    { id:'U-001', name:'Johnlloyd P.',     email:'admin@library.edu', password:'admin123', role:'Administrator',   status:'active', lastLogin:today()+' 08:00 AM', createdAt:'2025-01-01' },
    { id:'U-002', name:'James Anticamars', email:'james@library.edu', password:'james123', role:'Library Manager', status:'active', lastLogin:today()+' 07:45 AM', createdAt:'2025-01-05' },
    { id:'U-003', name:'Dimavier',         email:'staff@library.edu', password:'staff123', role:'Library Staff',   status:'active', lastLogin:today()+' 07:30 AM', createdAt:'2025-01-10' },
  ];

  // ── INIT (seed defaults if localStorage is empty) ───────────
  function init() {
    if (!load(KEYS.zones))   save(KEYS.zones,   DEFAULT_ZONES);
    if (!load(KEYS.alerts))  save(KEYS.alerts,  DEFAULT_ALERTS);
    if (!load(KEYS.reports)) save(KEYS.reports, DEFAULT_REPORTS);
    if (!load(KEYS.users))   save(KEYS.users,   DEFAULT_USERS);
    if (!load(KEYS.notifs))  save(KEYS.notifs,  []);
    if (!load(KEYS.sensor))  save(KEYS.sensor,  {});
  }

  // ── RESET ALL DATA ───────────────────────────────────────────
  function resetAll() {
    Object.values(KEYS).forEach(k => localStorage.removeItem(k));
    init();
    console.log('AppData: all data reset to defaults');
    window.location.reload();
  }

  // ════════════════════════════════════════════════════════════
  //  ZONES
  // ════════════════════════════════════════════════════════════
  function getZones()           { return load(KEYS.zones) || DEFAULT_ZONES; }
  function saveZones(zones)     { save(KEYS.zones, zones); }
  function getZone(id)          { return getZones().find(z => z.id === id); }
  function addZone(zone)        { const z = getZones(); z.push(zone); saveZones(z); }
  function updateZone(id, data) { saveZones(getZones().map(z => z.id===id ? {...z,...data} : z)); }
  function deleteZone(id)       { saveZones(getZones().filter(z => z.id!==id)); }

  // ── updateNoiseLevels — used by live simulation ──────────────
  function updateNoiseLevels(levels) {
    const zones = getZones().map(z => {
      const upd = levels.find(l => l.id === z.id);
      return upd ? { ...z, level: upd.level, occupied: upd.occupied || z.occupied } : z;
    });
    saveZones(zones);
    zones.forEach(z => {
      if (z.level >= z.critThreshold)      autoAlert(z, 'critical');
      else if (z.level >= z.warnThreshold) autoAlert(z, 'warning');
    });
  }

  // ════════════════════════════════════════════════════════════
  //  MANUAL SENSOR INPUT (Admin only — sets dB level directly)
  //  All roles see the updated value instantly via localStorage
  // ════════════════════════════════════════════════════════════

  // getSensorOverrides — returns object { 'Z-001': 65, 'Z-002': 38, ... }
  function getSensorOverrides() { return load(KEYS.sensor) || {}; }

  // setSensorLevel — Admin manually sets a zone's noise level
  // Saved to lq_sensor_override AND lq_zones so all pages see it
  function setSensorLevel(zoneId, db) {
    const level = Math.max(0, Math.min(120, parseFloat(db)));

    // Save override record
    const overrides = getSensorOverrides();
    overrides[zoneId] = { level, setAt: nowTime(), setDate: today() };
    save(KEYS.sensor, overrides);

    // Update the actual zone level so all pages see it
    updateZone(zoneId, { level, manualOverride: true });

    // Trigger alert if threshold exceeded
    const zone = getZone(zoneId);
    if (zone) {
      if (level >= zone.critThreshold)      autoAlert({...zone, level}, 'critical');
      else if (level >= zone.warnThreshold) autoAlert({...zone, level}, 'warning');
    }

    return level;
  }

  // clearSensorOverride — remove manual override for a zone
  function clearSensorOverride(zoneId) {
    const overrides = getSensorOverrides();
    delete overrides[zoneId];
    save(KEYS.sensor, overrides);
    updateZone(zoneId, { manualOverride: false });
  }

  // clearAllSensorOverrides — remove all manual overrides
  function clearAllSensorOverrides() {
    save(KEYS.sensor, {});
    saveZones(getZones().map(z => ({ ...z, manualOverride: false })));
  }

  // ════════════════════════════════════════════════════════════
  //  ALERTS
  // ════════════════════════════════════════════════════════════
  function getAlerts()       { return load(KEYS.alerts) || DEFAULT_ALERTS; }
  function saveAlerts(a)     { save(KEYS.alerts, a); }
  function getActiveAlerts() { return getAlerts().filter(a => a.status === 'active'); }

  function addAlert(alert) {
    const a = getAlerts();
    a.unshift(alert);
    saveAlerts(a);
    updateNotifBadge();
  }

  function resolveAlert(id, resolvedBy) {
    const alerts = getAlerts().map(a =>
      a.id === id ? { ...a, status:'resolved', resolvedBy, resolvedAt: nowTime() } : a
    );
    saveAlerts(alerts);
    updateNotifBadge();
  }

  function addAlertMessage(alertId, message) {
    const alerts = getAlerts().map(a => {
      if (a.id !== alertId) return a;
      const msgs = a.messages ? [...a.messages] : [];
      msgs.push(message);
      return { ...a, messages: msgs };
    });
    saveAlerts(alerts);
  }

  function getAlertMessages(alertId) {
    const a = getAlerts().find(x => x.id === alertId);
    return a ? (a.messages || []) : [];
  }

  function autoAlert(zone, type) {
    const existing = getAlerts().find(a => a.zone === zone.name && a.status === 'active');
    if (existing) return;
    addAlert({
      id:          'A-' + Date.now(),
      zone:        zone.name,
      time:        nowTime(),
      date:        today(),
      level:       Math.round(zone.level),
      type,
      msg:         type === 'critical' ? 'Critical noise level detected' : 'Noise threshold exceeded',
      status:      'active',
      resolvedBy:  null,
      resolvedAt:  null,
      sentToAdmin: false,
      messages:    [],
    });
  }

  // ════════════════════════════════════════════════════════════
  //  REPORTS
  // ════════════════════════════════════════════════════════════
  function getReports()   { return load(KEYS.reports) || DEFAULT_REPORTS; }
  function saveReports(r) { save(KEYS.reports, r); }
  function addReport(report) { const r = getReports(); r.unshift(report); saveReports(r); }

  function sendReportToAdmin(reportId, senderName) {
    const reports = getReports().map(r =>
      r.id === reportId ? { ...r, sentToAdmin:true, sentAt: nowTime() } : r
    );
    saveReports(reports);
    const report = reports.find(r => r.id === reportId);
    addNotification({
      id: 'N-' + Date.now(), type: 'report',
      title: 'New Report from Manager',
      msg:   `${senderName} sent: ${report?.type}`,
      from:  senderName,
      time:  nowTime(), date: today(), read: false, reportId,
    });
  }

  function markReportRead(reportId) {
    saveReports(getReports().map(r =>
      r.id === reportId ? { ...r, adminReadAt: nowTime() } : r
    ));
  }

  function getUnreadReports() {
    return getReports().filter(r => r.sentToAdmin && !r.adminReadAt);
  }

  // ════════════════════════════════════════════════════════════
  //  USERS
  // ════════════════════════════════════════════════════════════
  function getUsers()            { return load(KEYS.users) || DEFAULT_USERS; }
  function saveUsers(u)          { save(KEYS.users, u); }
  function getUser(id)           { return getUsers().find(u => u.id === id); }
  function addUser(user)         { const u = getUsers(); u.push(user); saveUsers(u); }
  function updateUser(id, data)  { saveUsers(getUsers().map(u => u.id===id ? {...u,...data} : u)); }
  function deleteUser(id)        { saveUsers(getUsers().filter(u => u.id!==id)); }
  function getUserByEmail(email) { return getUsers().find(u => u.email.toLowerCase() === email.toLowerCase()); }

  // ════════════════════════════════════════════════════════════
  //  NOTIFICATIONS
  // ════════════════════════════════════════════════════════════
  function getNotifications()    { return load(KEYS.notifs) || []; }
  function saveNotifications(n)  { save(KEYS.notifs, n); }
  function addNotification(n)    { const notifs = getNotifications(); notifs.unshift(n); saveNotifications(notifs); }
  function markNotifRead(id)     { saveNotifications(getNotifications().map(n => n.id===id ? {...n,read:true} : n)); }
  function markAllNotifsRead()   { saveNotifications(getNotifications().map(n => ({...n,read:true}))); }
  function getUnreadNotifs()     { return getNotifications().filter(n => !n.read); }

  // ════════════════════════════════════════════════════════════
  //  SESSION
  // ════════════════════════════════════════════════════════════
  function getSession() {
    try {
      // Check sessionStorage first, fall back to localStorage
      const s = sessionStorage.getItem(KEYS.session) || localStorage.getItem(KEYS.session);
      return s ? JSON.parse(s) : null;
    } catch(e) { return null; }
  }
  function isAdmin()   { const s = getSession(); return s && s.role === 'Administrator'; }
  function isManager() { const s = getSession(); return s && s.role === 'Library Manager'; }
  function isStaff()   { const s = getSession(); return s && s.role === 'Library Staff'; }

  function clearSession() {
    sessionStorage.removeItem(KEYS.session);
    localStorage.removeItem(KEYS.session);
    window.location.href = 'login.html';
  }

  // ════════════════════════════════════════════════════════════
  //  UI HELPERS
  // ════════════════════════════════════════════════════════════
  function updateNotifBadge() {
    const active = getActiveAlerts().length;
    document.querySelectorAll('.tb-bc, #bell-count').forEach(el => {
      el.textContent   = active;
      el.style.display = active > 0 ? 'flex' : 'none';
    });
    document.querySelectorAll('.nb, #alert-nb').forEach(el => {
      el.textContent   = active;
      el.style.display = active > 0 ? '' : 'none';
    });
  }

  function applySession() {
    const session = getSession();
    if (!session) return;
    const name     = session.name || session.email;
    const initial  = name.charAt(0).toUpperCase();
    const isAdmin  = session.role === 'Administrator';
    const isMgr    = session.role === 'Library Manager';
    const roleIcon = isAdmin ? '👑 ' : isMgr ? '📋 ' : '👤 ';
    const roleColor = isAdmin
      ? 'linear-gradient(135deg,#1d4ed8,#3b82f6)'
      : isMgr
        ? 'linear-gradient(135deg,#0d9488,#0f766e)'
        : 'linear-gradient(135deg,#7c3aed,#8b5cf6)';

    // Sidebar name / role / avatar
    document.querySelectorAll('.sb-uname, .sb-bname').forEach(el => el.textContent = name);
    document.querySelectorAll('.sb-urole').forEach(el => el.textContent = roleIcon + session.role);
    document.querySelectorAll('.sb-brole').forEach(el => el.textContent = session.role);
    document.querySelectorAll('.sb-av, .sb-av-lg, .tb-av, .top-av').forEach(el => {
      el.textContent = initial;
      el.style.background = roleColor;
    });

    // Topbar role badge — update text AND style
    const badge = document.getElementById('role-badge');
    if (badge) {
      badge.textContent = roleIcon + session.role;
      if (isAdmin) {
        badge.className = 'role-badge admin-badge';
      } else if (isMgr) {
        badge.className = 'role-badge manager-badge';
      } else {
        badge.className = 'role-badge staff-badge';
      }
    }

    updateNotifBadge();
  }

  // ════════════════════════════════════════════════════════════
  //  MAP MODULE — Leaflet (NBSC Campus)
  //  Requires in HTML before app-data.js:
  //    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
  //    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  //
  //  Usage: AppData.initMap('zone-map')
  // ════════════════════════════════════════════════════════════
  const MAP = {
    instance: null,
    markers:  {},
    interval: null,

    // ── NBSC exact coordinates ──────────────────────────────
    NBSC_LAT: 8.360235,
    NBSC_LNG: 124.868406,

    // ── Zone marker positions on campus ────────────────────
    ZONE_COORDS: {
      'Z-001': { lat: 8.359236, lng: 124.867988 },  // Reading AREA
      'Z-002': { lat: 8.359294, lng: 124.867806 },  // Study AREA
      'Z-003': { lat: 8.359347, lng: 124.867666 },  // Computer AREA
    },

    color(db)  { return db < 40 ? '#10b981' : db < 60 ? '#f59e0b' : '#ef4444'; },
    status(db) { return db < 40 ? 'Quiet'   : db < 60 ? 'Moderate' : 'Loud';   },

    makeIcon(color, db) {
      return L.divIcon({
        className: '',
        html: `<div style="
          width:52px;height:52px;border-radius:50%;
          background:${color};border:3px solid #fff;
          box-shadow:0 0 14px ${color}99;
          display:flex;align-items:center;justify-content:center;
          color:#fff;font-weight:900;font-size:12px;
          font-family:'Plus Jakarta Sans',sans-serif;
          flex-direction:column;line-height:1.2;text-align:center;">
          <div>${Math.round(db)}</div>
          <div style="font-size:9px;opacity:.85;">dB</div>
        </div>`,
        iconSize:[52,52], iconAnchor:[26,26], popupAnchor:[0,-32],
      });
    },

    makePopup(z) {
      const col = this.color(z.level), st = this.status(z.level);
      const sc  = z.level<40 ? {bg:'#d1fae5',tc:'#065f46'} : z.level<60 ? {bg:'#fef3c7',tc:'#92400e'} : {bg:'#fee2e2',tc:'#991b1b'};
      const pct = Math.min(100,(z.level/90)*100).toFixed(1);
      const coords = this.ZONE_COORDS[z.id];
      return `<div style="font-family:'Plus Jakarta Sans',sans-serif;min-width:180px;padding:2px;">
        <div style="font-weight:800;font-size:14px;color:#0f172a;margin-bottom:6px;">📍 ${z.name}</div>
        <div style="display:flex;gap:6px;margin-bottom:8px;">
          <span style="font-size:10px;background:#f1f5f9;color:#64748b;padding:2px 8px;border-radius:6px;">Floor ${z.floor}</span>
          <span style="font-size:10px;font-weight:700;background:${sc.bg};color:${sc.tc};padding:2px 8px;border-radius:20px;">${st}</span>
          ${z.manualOverride ? '<span style="font-size:10px;background:#fef9c3;color:#92400e;padding:2px 8px;border-radius:20px;">⚙ Manual</span>' : ''}
        </div>
        <div style="font-size:30px;font-weight:900;color:${col};line-height:1;">${Math.round(z.level)} <span style="font-size:13px;color:#64748b;font-weight:600;">dB</span></div>
        <div style="height:6px;background:#f1f5f9;border-radius:4px;overflow:hidden;margin:8px 0;">
          <div style="width:${pct}%;height:100%;background:${col};border-radius:4px;"></div>
        </div>
        <div style="font-size:11px;color:#94a3b8;">👥 ${z.occupied}/${z.capacity} occupied</div>
        <div style="font-size:11px;color:#94a3b8;">Sensor: ${z.sensor} · Battery: ${z.battery||'N/A'}%</div>
        <div style="font-size:11px;color:#94a3b8;">Threshold: warn ${z.warnThreshold} dB / crit ${z.critThreshold} dB</div>
        ${coords ? `<div style="font-size:10px;color:#cbd5e1;margin-top:6px;font-family:'JetBrains Mono',monospace;">${coords.lat}, ${coords.lng}</div>` : ''}
      </div>`;
    },

    init(containerId) {
      if (this.instance) return;
      if (!window.L) { console.warn('AppData.initMap: Leaflet not loaded'); return; }
      if (!document.getElementById(containerId)) { console.warn('AppData.initMap: #' + containerId + ' not found'); return; }

      this.instance = L.map(containerId, { zoomControl:true, scrollWheelZoom:true })
        .setView([this.NBSC_LAT, this.NBSC_LNG], 18);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://openstreetmap.org">OpenStreetMap</a> contributors',
        maxZoom: 20,
      }).addTo(this.instance);

      // Campus label pin
      L.marker([this.NBSC_LAT, this.NBSC_LNG], {
        icon: L.divIcon({
          className: '',
          html: `<div style="background:#1d4ed8;color:#fff;padding:5px 12px;border-radius:8px;font-size:11px;font-weight:800;font-family:'Plus Jakarta Sans',sans-serif;white-space:nowrap;box-shadow:0 2px 10px rgba(29,78,216,.45);border:2px solid #fff;">📡 NBSC Library</div>`,
          iconAnchor: [65,14],
        })
      }).addTo(this.instance);

      // Zone markers
      getZones().forEach(z => {
        const coords = this.ZONE_COORDS[z.id];
        if (!coords) return;
        const marker = L.marker([coords.lat, coords.lng], {
          icon: this.makeIcon(this.color(z.level), z.level)
        }).addTo(this.instance).bindPopup(this.makePopup(z), { maxWidth:240 });
        this.markers[z.id] = marker;
      });

      // Auto-update markers every 2s
      this.interval = setInterval(() => this.update(), 2000);
    },

    update() {
      if (!this.instance) return;
      getZones().forEach(z => {
        const m = this.markers[z.id]; if (!m) return;
        m.setIcon(this.makeIcon(this.color(z.level), z.level));
        m.setPopupContent(this.makePopup(z));
      });
    },

    destroy() {
      if (this.interval) clearInterval(this.interval);
      if (this.instance) { this.instance.remove(); this.instance = null; }
      this.markers = {};
    },
  };

  // ════════════════════════════════════════════════════════════
  //  PUBLIC API
  // ════════════════════════════════════════════════════════════
  return {
    init, resetAll, today, yesterday, nowTime,

    // Zones
    getZones, saveZones, getZone, addZone, updateZone, deleteZone, updateNoiseLevels,

    // Manual Sensor Input (Admin sets dB level manually)
    setSensorLevel,           // setSensorLevel('Z-001', 75) → sets Reading AREA to 75 dB
    clearSensorOverride,      // clearSensorOverride('Z-001')
    clearAllSensorOverrides,  // clearAllSensorOverrides()
    getSensorOverrides,       // getSensorOverrides() → { 'Z-001': { level:75, setAt:'...' } }

    // Alerts
    getAlerts, saveAlerts, getActiveAlerts, addAlert, resolveAlert,
    addAlertMessage, getAlertMessages, autoAlert,

    // Reports
    getReports, saveReports, addReport, sendReportToAdmin, markReportRead, getUnreadReports,

    // Users
    getUsers, saveUsers, getUser, addUser, updateUser, deleteUser, getUserByEmail,

    // Notifications
    getNotifications, addNotification, markNotifRead, markAllNotifsRead, getUnreadNotifs,

    // Session
    getSession, isAdmin, isManager, isStaff, clearSession,

    // UI
    updateNotifBadge, applySession,

    // Map (Leaflet — NBSC Campus)
    initMap:    (id) => MAP.init(id),
    updateMap:  ()   => MAP.update(),
    destroyMap: ()   => MAP.destroy(),
  };

})();

// Auto-init on load — seeds default data if localStorage is empty
AppData.init();