// DriveEase shared utilities: API calls, auth helpers, navbar, footer, car cards

const DriveEase = (() => {
  const TOKEN_KEY = 'driveease_token';
  let currentUser = null;

  const FALLBACK_IMG =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
        <rect width="800" height="500" fill="#0f172a"/>
        <text x="50%" y="50%" fill="#10b981" font-family="sans-serif" font-size="34" font-weight="700" text-anchor="middle" dominant-baseline="middle">DriveEase</text>
      </svg>`
    );

  function getToken() {
    try {
      return localStorage.getItem(TOKEN_KEY) || '';
    } catch (_e) {
      return '';
    }
  }

  function setToken(token) {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch (_e) {
      // ignore
    }
  }

  function formatINR(value) {
    return '₹' + Math.round(Number(value || 0)).toLocaleString('en-IN');
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }

    const styles = {
      success: 'bg-slate-900 text-white border-emerald-500/60',
      error: 'bg-rose-950 text-white border-rose-500/60',
      info: 'bg-slate-900 text-white border-sky-400/60',
    };

    const el = document.createElement('div');
    el.className = `toast px-4 py-3 rounded-xl border shadow-xl text-sm font-medium ${styles[type] || styles.success}`;
    el.textContent = message;
    container.appendChild(el);

    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3200);
  }

  async function api(url, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    const token = getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(url, { credentials: 'include', ...options, headers });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  async function fetchCurrentUser() {
    try {
      const data = await api('/api/auth/me');
      currentUser = data.user;
    } catch (_err) {
      currentUser = null;
    }
    return currentUser;
  }

  function getUser() {
    return currentUser;
  }

  async function logout(redirectTo = '/') {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch (_e) {
      // ignore
    }
    setToken('');
    currentUser = null;
    showToast('Logged out.', 'info');
    setTimeout(() => {
      window.location.href = redirectTo;
    }, 300);
  }

  function renderNavbar() {
    const header = document.getElementById('site-header');
    if (!header) return;

    const path = window.location.pathname;
    const active = (target) =>
      (target === '/' && (path === '/' || path === '/index.html')) ||
      (target !== '/' && path.startsWith(target));

    const linkClass = (target) =>
      `text-sm font-medium transition ${active(target) ? 'text-emerald-400' : 'text-slate-200 hover:text-white'}`;

    const authButtons = currentUser
      ? `
        <div class="flex items-center gap-3">
          ${
            currentUser.role === 'admin'
              ? `<a href="/admin" class="px-3.5 py-2 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/30 text-xs font-semibold transition">Admin Panel</a>`
              : `<a href="/bookings" class="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition">My Bookings</a>`
          }
          <button onclick="DriveEase.logout()" class="px-3.5 py-2 rounded-lg border border-white/20 text-slate-300 hover:text-white text-xs font-medium transition">Logout</button>
        </div>`
      : `
        <div class="flex items-center gap-2.5">
          <a href="/login" class="px-3.5 py-2 text-sm font-medium text-slate-200 hover:text-white transition">Login</a>
          <a href="/login?mode=register" class="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-semibold transition">Register</a>
        </div>`;

    header.className = 'bg-[#070C17]/95 backdrop-blur-md border-b border-white/10 sticky top-0 z-50';
    header.innerHTML = `
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex items-center justify-between h-16">
          <a href="/" class="flex items-center gap-2.5">
            <span class="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center">
              <svg class="w-4 h-4 text-slate-950" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3 13l2-5a2 2 0 012-1h10a2 2 0 012 1l2 5M5 13h14M6 16h.01M18 16h.01"/>
              </svg>
            </span>
            <span class="font-display text-lg font-extrabold text-white">Drive<span class="text-emerald-400">Ease</span></span>
          </a>

          <nav class="hidden md:flex items-center gap-6">
            <a href="/" class="${linkClass('/')}">Home</a>
            <a href="/cars" class="${linkClass('/cars')}">Cars</a>
            ${currentUser && currentUser.role === 'customer' ? `<a href="/bookings" class="${linkClass('/bookings')}">My Bookings</a>` : ''}
            <a href="/admin-login" class="${linkClass('/admin-login')}">Admin</a>
          </nav>

          <div class="hidden md:flex items-center">${authButtons}</div>

          <button id="mobile-menu-btn" aria-label="Toggle menu" class="md:hidden p-2 rounded-lg text-slate-200 hover:bg-white/10">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16"/>
            </svg>
          </button>
        </div>

        <div id="mobile-menu" class="hidden md:hidden pb-4 pt-2 border-t border-white/10 space-y-2">
          <a href="/" class="block py-2 text-sm text-slate-200 hover:text-emerald-400">Home</a>
          <a href="/cars" class="block py-2 text-sm text-slate-200 hover:text-emerald-400">Cars</a>
          ${currentUser && currentUser.role === 'customer' ? `<a href="/bookings" class="block py-2 text-sm text-slate-200 hover:text-emerald-400">My Bookings</a>` : ''}
          ${currentUser && currentUser.role === 'admin' ? `<a href="/admin" class="block py-2 text-sm text-emerald-400 font-semibold">Admin Dashboard</a>` : `<a href="/admin-login" class="block py-2 text-sm text-slate-200 hover:text-emerald-400">Admin Login</a>`}
          <div class="pt-2 border-t border-white/10 flex gap-2">
            ${
              currentUser
                ? `<button onclick="DriveEase.logout()" class="w-full py-2 rounded-lg border border-white/20 text-slate-200 text-sm">Logout</button>`
                : `<a href="/login" class="flex-1 text-center py-2 rounded-lg border border-white/20 text-white text-sm">Login</a>
                   <a href="/login?mode=register" class="flex-1 text-center py-2 rounded-lg bg-emerald-500 text-slate-950 text-sm font-semibold">Register</a>`
            }
          </div>
        </div>
      </div>
    `;

    const btn = document.getElementById('mobile-menu-btn');
    const menu = document.getElementById('mobile-menu');
    if (btn && menu) {
      btn.addEventListener('click', () => menu.classList.toggle('hidden'));
    }
  }

  function renderFooter() {
    const footer = document.getElementById('site-footer');
    if (!footer) return;
    footer.className = 'bg-[#070C17] text-slate-400 border-t border-white/10 mt-auto';
    footer.innerHTML = `
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
          <div>
            <span class="font-display text-lg font-extrabold text-white">Drive<span class="text-emerald-400">Ease</span></span>
            <p class="text-xs text-slate-400 mt-1">Simple, reliable, and modern car rentals.</p>
          </div>
          <div class="text-xs sm:text-right space-y-1">
            <p class="text-slate-200 font-medium">Contact Us: support@driveease.com | +91 98765 43210</p>
            <p class="text-slate-500">Mumbai, India · © ${new Date().getFullYear()} DriveEase</p>
          </div>
        </div>
      </div>
    `;
  }

  function renderCarCard(car) {
    return `
      <article class="car-card bg-white rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col">
        <a href="/car-detail?id=${car.id}" class="block h-48 overflow-hidden bg-slate-900">
          <img src="${escapeHtml(car.image_url)}" alt="${escapeHtml(car.name)}"
               loading="lazy"
               onerror="this.onerror=null;this.src='${FALLBACK_IMG}'"
               class="car-thumb w-full h-full object-cover" />
        </a>
        <div class="p-5 flex-1 flex flex-col">
          <div class="flex items-start justify-between gap-2 mb-2">
            <div>
              <span class="text-[11px] font-bold uppercase tracking-wider text-emerald-600">${escapeHtml(car.category)}</span>
              <h3 class="font-display text-lg font-bold text-slate-900">${escapeHtml(car.name)}</h3>
            </div>
            <span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">${car.seats} Seats</span>
          </div>
          <div class="flex flex-wrap gap-2 text-xs text-slate-600 my-2">
            <span class="px-2.5 py-1 rounded-md bg-slate-100">${escapeHtml(car.fuel_type)}</span>
            <span class="px-2.5 py-1 rounded-md bg-slate-100">${escapeHtml(car.transmission)}</span>
          </div>
          <div class="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <span class="font-display text-xl font-extrabold text-slate-900">${formatINR(car.price_per_day)}</span>
              <span class="text-xs text-slate-500">/day</span>
            </div>
            <a href="/car-detail?id=${car.id}" class="px-4 py-2 rounded-lg bg-slate-900 hover:bg-emerald-600 text-white text-xs font-semibold transition">
              View Details
            </a>
          </div>
        </div>
      </article>
    `;
  }

  async function init() {
    await fetchCurrentUser();
    renderNavbar();
    renderFooter();
    return currentUser;
  }

  return {
    init,
    api,
    getToken,
    setToken,
    getUser,
    logout,
    formatINR,
    escapeHtml,
    FALLBACK_IMG,
    showToast,
    renderCarCard,
  };
})();
