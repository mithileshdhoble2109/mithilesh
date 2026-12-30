document.addEventListener('DOMContentLoaded', async () => {
  const user = await DriveEase.init();
  if (user && user.role === 'admin') {
    window.location.href = '/admin';
    return;
  }

  document.getElementById('admin-login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('admin-login-error');
    errEl.classList.add('hidden');

    try {
      const res = await DriveEase.api('/api/auth/admin-login', {
        method: 'POST',
        body: JSON.stringify({
          email: document.getElementById('admin-email').value.trim(),
          password: document.getElementById('admin-password').value,
        }),
      });
      DriveEase.setToken(res.token);
      DriveEase.showToast('Signed in as Admin.', 'success');
      setTimeout(() => {
        window.location.href = '/admin';
      }, 350);
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    }
  });
});
