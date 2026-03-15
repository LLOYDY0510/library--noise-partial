// ============================================================
//  LibraryQuiet – login.js
//  Sign In + Create Account
//  Requires: app-data.js loaded first
// ============================================================

const MAX_ATTEMPTS = 5;
let loginAttempts = 0;

// ── HELPERS ────────────────────────────────────────────────
function el(id) { return document.getElementById(id); }

function showError(id, msg) {
  const box = el(id);
  if (!box) return;
  box.querySelector('span:last-child').textContent = msg;
  box.style.display = 'flex';
}
function hideError(id) { const b = el(id); if (b) b.style.display = 'none'; }

function showSuccess(id, msg) {
  const box = el(id);
  if (!box) return;
  box.querySelector('span:last-child').textContent = msg;
  box.style.display = 'flex';
}
function hideSuccess(id) { const b = el(id); if (b) b.style.display = 'none'; }

// ── TAB SWITCHING ──────────────────────────────────────────
function showTab(tab) {
  const isSignIn = tab === 'signin';
  el('panel-signin').style.display    = isSignIn ? '' : 'none';
  el('panel-register').style.display  = isSignIn ? 'none' : '';
  el('tab-signin').classList.toggle('active',   isSignIn);
  el('tab-register').classList.toggle('active', !isSignIn);
  // Clear messages when switching
  hideError('error-msg');
  hideError('reg-error');
  hideSuccess('reg-success');
}

// ── TOGGLE PASSWORD VISIBILITY ─────────────────────────────
function togglePw(inputId, btnId) {
  const inp = el(inputId);
  const btn = el(btnId);
  if (!inp) return;
  inp.type = inp.type === 'password' ? 'text' : 'password';
  if (btn) btn.textContent = inp.type === 'password' ? '👁' : '🙈';
}

// ── PASSWORD STRENGTH ──────────────────────────────────────
function checkStrength() {
  const val   = el('reg-password')?.value || '';
  const bar   = el('pw-strength');
  const fill  = el('pw-fill');
  const label = el('pw-label');
  if (!bar) return;
  if (!val) { bar.style.display='none'; return; }
  bar.style.display = 'flex';
  let score = 0;
  if (val.length >= 6)              score++;
  if (val.length >= 10)             score++;
  if (/[A-Z]/.test(val))            score++;
  if (/[0-9]/.test(val))            score++;
  if (/[^A-Za-z0-9]/.test(val))    score++;
  const levels = [
    { pct:'20%',  bg:'#ef4444', lbl:'Weak',        col:'#ef4444' },
    { pct:'40%',  bg:'#f97316', lbl:'Fair',         col:'#f97316' },
    { pct:'60%',  bg:'#f59e0b', lbl:'Good',         col:'#f59e0b' },
    { pct:'80%',  bg:'#10b981', lbl:'Strong',       col:'#10b981' },
    { pct:'100%', bg:'#059669', lbl:'Very Strong',  col:'#059669' },
  ];
  const lvl = levels[Math.min(score, 4)];
  fill.style.width      = lvl.pct;
  fill.style.background = lvl.bg;
  label.textContent     = lvl.lbl;
  label.style.color     = lvl.col;
}

// ── REMEMBER ME ────────────────────────────────────────────
function toggleRemember() {
  const chk = el('remember');
  const box = el('remember-check');
  if (!chk || !box) return;
  box.classList.toggle('checked', chk.checked);
}

// ── FORGOT PASSWORD ────────────────────────────────────────
function forgotPassword() {
  alert('Please contact your Administrator to reset your password.');
}

// ── DEMO FILL ──────────────────────────────────────────────
function fillDemo(email, password) {
  if (el('email'))    el('email').value    = email;
  if (el('password')) el('password').value = password;
  hideError('error-msg');
}

// Keep old names for backward compatibility
function fillAdmin()   { fillDemo('admin@library.edu',  'admin123'); }
function fillManager() { fillDemo('james@library.edu',  'james123'); }
function fillStaff()   { fillDemo('staff@library.edu',  'staff123'); }

// ── SIGN IN ────────────────────────────────────────────────
function doLogin() {
  const email    = (el('email')?.value    || '').trim().toLowerCase();
  const password = (el('password')?.value || '').trim();
  const btnText  = el('btn-text');

  hideError('error-msg');

  if (!email || !password) {
    showError('error-msg', 'Please enter your email and password.');
    return;
  }

  if (loginAttempts >= MAX_ATTEMPTS) {
    showError('error-msg', 'Too many failed attempts. Please refresh and try again.');
    return;
  }

  // Loading state
  if (btnText) btnText.textContent = 'Signing in...';

  setTimeout(() => {
    const users   = AppData.getUsers();
    const account = users.find(u =>
      u.email.toLowerCase() === email && u.password === password
    );

    if (account) {
      if (account.status === 'inactive') {
        showError('error-msg', 'Your account is inactive. Contact your Administrator.');
        if (btnText) btnText.textContent = 'Sign In →';
        return;
      }

      // Save session to both storages
      const sessionData = JSON.stringify({
        name:  account.name,
        email: account.email,
        role:  account.role,
      });
      sessionStorage.setItem('lq_user', sessionData);
      localStorage.setItem('lq_user',   sessionData);

      // Update last login time
      AppData.updateUser(account.id, {
        lastLogin: new Date().toLocaleDateString('en-PH',{year:'numeric',month:'long',day:'numeric'})
          + ' ' + new Date().toLocaleTimeString('en-PH',{hour:'2-digit',minute:'2-digit'})
      });

      // Remember me
      const cb = el('remember');
      if (cb?.checked) {
        localStorage.setItem('lq_remember', account.email);
      } else {
        localStorage.removeItem('lq_remember');
      }

      loginSuccess(account);
    } else {
      loginAttempts++;
      const remaining = MAX_ATTEMPTS - loginAttempts;
      showError('error-msg',
        remaining > 0
          ? `Invalid email or password. ${remaining} attempt${remaining!==1?'s':''} remaining.`
          : 'Too many failed attempts. Please refresh the page.'
      );
      if (btnText) btnText.textContent = 'Sign In →';
    }
  }, 600);
}

// ── LOGIN SUCCESS ANIMATION ────────────────────────────────
function loginSuccess(account) {
  const roleIcon = account.role==='Administrator' ? '👑' : account.role==='Library Manager' ? '📋' : '👤';
  const redirect = account.role==='Administrator'
    ? 'dashboard-admin.html'
    : account.role==='Library Manager'
      ? 'dashboard-manager.html'
      : 'dashboard-staff.html';

  el('success-name').textContent = `${roleIcon} ${account.name}`;
  el('success-role').textContent = account.role;
  el('login-card').style.display = 'none';
  el('success-overlay').style.display = 'flex';

  let progress = 0;
  const bar = el('progress-bar');
  const interval = setInterval(() => {
    progress += 2;
    if (bar) bar.style.width = progress + '%';
    if (progress >= 100) {
      clearInterval(interval);
      window.location.href = redirect;
    }
  }, 30);
}

// ── CREATE ACCOUNT ─────────────────────────────────────────
function doRegister() {
  const name     = (el('reg-name')?.value     || '').trim();
  const email    = (el('reg-email')?.value    || '').trim().toLowerCase();
  const role     = el('reg-role')?.value      || '';
  const password = el('reg-password')?.value  || '';
  const confirm  = el('reg-confirm')?.value   || '';
  const btnText  = el('reg-btn-text');

  hideError('reg-error');
  hideSuccess('reg-success');

  // Validate
  if (!name) {
    showError('reg-error', 'Please enter your full name.');
    return;
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showError('reg-error', 'Please enter a valid email address.');
    return;
  }
  if (!role) {
    showError('reg-error', 'Please select your role.');
    return;
  }
  if (password.length < 6) {
    showError('reg-error', 'Password must be at least 6 characters.');
    return;
  }
  if (password !== confirm) {
    showError('reg-error', 'Passwords do not match.');
    return;
  }

  // Check if email already exists
  const existing = AppData.getUserByEmail(email);
  if (existing) {
    showError('reg-error', 'An account with this email already exists.');
    return;
  }

  // Loading
  if (btnText) btnText.textContent = 'Creating account...';

  setTimeout(() => {
    // Create new user
    const newUser = {
      id:        'U-' + Date.now(),
      name,
      email,
      password,
      role,
      status:    'active',
      lastLogin: '—',
      createdAt: new Date().toLocaleDateString('en-PH',{year:'numeric',month:'long',day:'numeric'}),
    };
    AppData.addUser(newUser);

    // Clear form
    ['reg-name','reg-email','reg-password','reg-confirm'].forEach(id => {
      const inp = el(id); if (inp) inp.value = '';
    });
    if (el('reg-role')) el('reg-role').value = '';
    if (el('pw-strength')) el('pw-strength').style.display = 'none';

    showSuccess('reg-success', `Account created for ${name}! You can now sign in.`);
    if (btnText) btnText.textContent = 'Create Account →';

    // Auto switch to sign in after 2s
    setTimeout(() => {
      showTab('signin');
      if (el('email')) el('email').value = email;
    }, 2000);

  }, 700);
}

// ── INIT ───────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Auto-fill remembered email
  const remembered = localStorage.getItem('lq_remember');
  if (remembered && el('email')) {
    el('email').value = remembered;
    const cb = el('remember');
    const box = el('remember-check');
    if (cb)  cb.checked = true;
    if (box) box.classList.add('checked');
  }

  // Enter key on password → login
  const pw = el('password');
  if (pw) pw.addEventListener('keydown', e => { if (e.key==='Enter') doLogin(); });

  const regConfirm = el('reg-confirm');
  if (regConfirm) regConfirm.addEventListener('keydown', e => { if (e.key==='Enter') doRegister(); });

  // Particles
  const container = el('particles');
  if (container) {
    for (let i = 0; i < 18; i++) {
      const p = document.createElement('div');
      p.className = 'particle';
      p.style.cssText = `
        left:${Math.random()*100}%;
        top:${Math.random()*100}%;
        animation-delay:${Math.random()*8}s;
        animation-duration:${6+Math.random()*6}s;
        width:${3+Math.random()*4}px;
        height:${3+Math.random()*4}px;
        opacity:${0.2+Math.random()*0.4};
      `;
      container.appendChild(p);
    }
  }
});