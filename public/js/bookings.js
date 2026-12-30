document.addEventListener('DOMContentLoaded', async () => {
  const user = await DriveEase.init();
  if (!user) {
    window.location.href = '/login?redirect=/bookings';
    return;
  }

  document.getElementById('profile-name').textContent = user.name || '—';
  document.getElementById('profile-email').textContent = user.email || '—';
  document.getElementById('profile-phone').textContent = user.phone || '—';

  const badgeColors = {
    Pending: 'bg-amber-50 text-amber-700 border-amber-200',
    Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Cancelled: 'bg-slate-100 text-slate-500 border-slate-200',
    Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  };

  async function loadBookings() {
    const list = document.getElementById('bookings-list');
    try {
      const { bookings } = await DriveEase.api('/api/bookings/my');
      if (!bookings.length) {
        list.innerHTML = `
          <div class="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <p class="font-display text-lg font-bold text-slate-900 mb-2">No bookings yet</p>
            <p class="text-sm text-slate-500 mb-5">Browse our fleet to reserve your first car.</p>
            <a href="/cars" class="inline-block px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 text-sm font-bold">Browse Cars</a>
          </div>`;
        return;
      }

      list.innerHTML = bookings
        .map((b) => {
          const canCancel = b.status === 'Pending' || b.status === 'Approved';
          return `
            <div class="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col md:flex-row items-start md:items-center gap-5 shadow-sm">
              <img src="${DriveEase.escapeHtml(b.image_url)}" alt="${DriveEase.escapeHtml(b.car_name)}"
                   onerror="this.src='${DriveEase.FALLBACK_IMG}'"
                   class="w-full md:w-40 h-24 rounded-xl object-cover bg-slate-900 shrink-0" />
              <div class="flex-1 space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${badgeColors[b.status] || badgeColors.Pending}">${DriveEase.escapeHtml(b.status)}</span>
                  <span class="text-xs text-slate-400">Booking #${b.id}</span>
                </div>
                <h2 class="font-display text-lg font-bold text-slate-900">${DriveEase.escapeHtml(b.car_name)}</h2>
                <p class="text-xs text-slate-600">${b.pickup_date} → ${b.return_date} (${b.total_days} day${b.total_days === 1 ? '' : 's'})</p>
              </div>
              <div class="flex md:flex-col items-center md:items-end justify-between w-full md:w-auto gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
                <p class="font-display text-xl font-extrabold text-slate-900">${DriveEase.formatINR(b.total_price)}</p>
                ${
                  canCancel
                    ? `<button onclick="cancelBooking(${b.id})" class="px-3.5 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold transition">Cancel Booking</button>`
                    : ''
                }
              </div>
            </div>`;
        })
        .join('');
    } catch (err) {
      list.innerHTML = `<p class="text-sm text-rose-600">${DriveEase.escapeHtml(err.message)}</p>`;
    }
  }

  window.cancelBooking = async (id) => {
    if (!confirm('Cancel this booking?')) return;
    try {
      await DriveEase.api(`/api/bookings/${id}/cancel`, { method: 'PATCH' });
      DriveEase.showToast('Booking cancelled.', 'info');
      loadBookings();
    } catch (err) {
      DriveEase.showToast(err.message, 'error');
    }
  };

  loadBookings();
});
