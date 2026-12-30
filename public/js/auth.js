document.addEventListener('DOMContentLoaded', async () => {
  await DriveEase.init();

  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const params = new URLSearchParams(window.location.search);
  const redirect = params.get('redirect');

  function setMode(mode) {
    const isReg = mode === 'register';
    loginForm.classList.toggle('hidden', isReg);
    registerForm.classList.toggle('hidden', !isReg);
    tabLogin.className = `flex-1 py-2 rounded-lg text-sm font-bold transition ${!isReg ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`;
    tabRegister.className = `flex-1 py-2 rounded-lg text-sm font-bold transition ${isReg ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`;
  }

  tabLogin.addEventListener('click', () => setMode('login'));
  tabRegister.addEventListener('click', () => setMode('register'));
  if (params.get('mode') === 'register') setMode('register');

  const user = DriveEase.getUser();
  if (user) {
    window.location.href = redirect || (user.role === 'admin' ? '/admin' : '/bookings');
    return;
  }

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('login-error');
    errEl.classList.add('hidden');
    try {
      const res = await DriveEase.api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: document.getElementById('login-email').value.trim(),
          password: document.getElementById('login-password').value,
        }),
      });
      DriveEase.setToken(res.token);
      DriveEase.showToast(`Welcome back, ${res.user.name}!`, 'success');
      setTimeout(() => {
        window.location.href = redirect || (res.user.role === 'admin' ? '/admin' : '/bookings');
      }, 350);
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    }
  });

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('reg-error');
    errEl.classList.add('hidden');

    const phone = document.getElementById('reg-phone').value.trim();
    if (!/^\d{10}$/.test(phone)) {
      errEl.textContent = 'Phone number must be exactly 10 digits.';
      errEl.classList.remove('hidden');
      return;
    }

    try {
      const res = await DriveEase.api('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: document.getElementById('reg-name').value.trim(),
          email: document.getElementById('reg-email').value.trim(),
          phone,
          password: document.getElementById('reg-password').value,
        }),
      });
      DriveEase.setToken(res.token);
      DriveEase.showToast('Account created successfully!', 'success');
      setTimeout(() => {
        window.location.href = redirect || '/cars';
      }, 400);
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    }
  });
});
