document.addEventListener('DOMContentLoaded', async () => {
  const user = await DriveEase.init();
  if (!user || user.role !== 'admin') {
    window.location.href = '/admin-login';
    return;
  }

  let cachedCars = [];

  const tabs = document.querySelectorAll('.admin-tab');
  const panelCars = document.getElementById('panel-cars');
  const panelBookings = document.getElementById('panel-bookings');
  const panelCustomers = document.getElementById('panel-customers');

  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      tabs.forEach((t) => {
        const active = t.dataset.tab === target;
        t.className = `admin-tab px-4 py-2 rounded-xl text-xs font-bold transition ${
          active ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
        }`;
      });
      panelCars.classList.toggle('hidden', target !== 'cars');
      panelBookings.classList.toggle('hidden', target !== 'bookings');
      panelCustomers.classList.toggle('hidden', target !== 'customers');
      if (target === 'bookings') loadBookings();
      if (target === 'customers') loadCustomers();
    });
  });

  async function loadStats() {
    const stats = await DriveEase.api('/api/admin/stats');
    document.getElementById('stat-cars').textContent = stats.total_cars;
    document.getElementById('stat-customers').textContent = stats.total_customers;
    document.getElementById('stat-bookings').textContent = stats.total_bookings;
  }

  async function loadCars() {
    const { cars } = await DriveEase.api('/api/admin/cars');
    cachedCars = cars;
    const container = document.getElementById('cars-table');
    if (!cars.length) {
      container.innerHTML = '<p class="text-sm text-slate-400">No cars added yet.</p>';
      return;
    }

    container.innerHTML = `
      <table class="w-full text-left text-sm min-w-[700px]">
        <thead>
          <tr class="border-b border-slate-200 text-xs uppercase text-slate-400">
            <th class="py-2.5 pr-4">Car</th>
            <th class="py-2.5 pr-4">Category</th>
            <th class="py-2.5 pr-4">Specs</th>
            <th class="py-2.5 pr-4">Price / Day</th>
            <th class="py-2.5 pr-4">Status</th>
            <th class="py-2.5">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${cars
            .map(
              (c) => `
              <tr class="border-b border-slate-100">
                <td class="py-3 pr-4 flex items-center gap-3">
                  <img src="${DriveEase.escapeHtml(c.image_url)}" onerror="this.src='${DriveEase.FALLBACK_IMG}'" class="w-14 h-10 rounded-lg object-cover bg-slate-900" />
                  <span class="font-bold text-slate-900">${DriveEase.escapeHtml(c.name)}</span>
                </td>
                <td class="py-3 pr-4">${DriveEase.escapeHtml(c.category)}</td>
                <td class="py-3 pr-4 text-xs text-slate-600">${DriveEase.escapeHtml(c.fuel_type)} · ${DriveEase.escapeHtml(c.transmission)} · ${c.seats} seats</td>
                <td class="py-3 pr-4 font-bold text-emerald-600">${DriveEase.formatINR(c.price_per_day)}</td>
                <td class="py-3 pr-4 text-xs font-semibold ${c.is_available ? 'text-emerald-600' : 'text-rose-500'}">${c.is_available ? 'Available' : 'Hidden'}</td>
                <td class="py-3 space-x-3">
                  <button onclick="editCar(${c.id})" class="text-xs font-semibold text-sky-600 hover:underline">Edit</button>
                  <button onclick="deleteCar(${c.id})" class="text-xs font-semibold text-rose-600 hover:underline">Delete</button>
                </td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>`;
  }

  function resetForm() {
    document.getElementById('car-form').reset();
    document.getElementById('car-id').value = '';
    document.getElementById('car-form-title').textContent = 'Add New Car';
    document.getElementById('car-submit-btn').textContent = 'Save Car';
    document.getElementById('cancel-edit-btn').classList.add('hidden');
  }

  document.getElementById('cancel-edit-btn').addEventListener('click', resetForm);

  document.getElementById('car-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('car-id').value;
    const payload = {
      name: document.getElementById('car-name').value.trim(),
      category: document.getElementById('car-category').value.trim(),
      fuel_type: document.getElementById('car-fuel').value,
      transmission: document.getElementById('car-transmission').value,
      seats: Number(document.getElementById('car-seats').value),
      price_per_day: Number(document.getElementById('car-price').value),
      image_url: document.getElementById('car-image').value.trim(),
      description: document.getElementById('car-description').value.trim(),
      is_available: document.getElementById('car-available').checked,
      is_featured: document.getElementById('car-featured').checked,
    };

    try {
      if (id) {
        await DriveEase.api(`/api/admin/cars/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
        DriveEase.showToast('Car updated!', 'success');
      } else {
        await DriveEase.api('/api/admin/cars', { method: 'POST', body: JSON.stringify(payload) });
        DriveEase.showToast('Car added!', 'success');
      }
      resetForm();
      loadCars();
      loadStats();
    } catch (err) {
      DriveEase.showToast(err.message, 'error');
    }
  });

  window.editCar = (id) => {
    const c = cachedCars.find((x) => Number(x.id) === Number(id));
    if (!c) return;
    document.getElementById('car-id').value = c.id;
    document.getElementById('car-name').value = c.name;
    document.getElementById('car-category').value = c.category;
    document.getElementById('car-fuel').value = c.fuel_type;
    document.getElementById('car-transmission').value = c.transmission;
    document.getElementById('car-seats').value = c.seats;
    document.getElementById('car-price').value = c.price_per_day;
    document.getElementById('car-image').value = c.image_url;
    document.getElementById('car-description').value = c.description || '';
    document.getElementById('car-available').checked = Boolean(c.is_available);
    document.getElementById('car-featured').checked = Boolean(c.is_featured);
    document.getElementById('car-form-title').textContent = `Edit Car: ${c.name}`;
    document.getElementById('car-submit-btn').textContent = 'Update Car';
    document.getElementById('cancel-edit-btn').classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  window.deleteCar = async (id) => {
    if (!confirm('Delete this car?')) return;
    try {
      await DriveEase.api(`/api/admin/cars/${id}`, { method: 'DELETE' });
      DriveEase.showToast('Car deleted.', 'info');
      loadCars();
      loadStats();
    } catch (err) {
      DriveEase.showToast(err.message, 'error');
    }
  };

  async function loadBookings() {
    const { bookings } = await DriveEase.api('/api/admin/bookings');
    const container = document.getElementById('bookings-table');
    if (!bookings.length) {
      container.innerHTML = '<p class="text-sm text-slate-400">No bookings yet.</p>';
      return;
    }

    const badge = {
      Pending: 'bg-amber-50 text-amber-700',
      Approved: 'bg-emerald-50 text-emerald-700',
      Rejected: 'bg-rose-50 text-rose-700',
      Cancelled: 'bg-slate-100 text-slate-500',
    };

    container.innerHTML = `
      <table class="w-full text-left text-sm min-w-[820px]">
        <thead>
          <tr class="border-b border-slate-200 text-xs uppercase text-slate-400">
            <th class="py-2.5 pr-4">ID</th>
            <th class="py-2.5 pr-4">Customer</th>
            <th class="py-2.5 pr-4">Car</th>
            <th class="py-2.5 pr-4">Dates</th>
            <th class="py-2.5 pr-4">Total</th>
            <th class="py-2.5 pr-4">Status</th>
            <th class="py-2.5">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${bookings
            .map(
              (b) => `
              <tr class="border-b border-slate-100">
                <td class="py-3 pr-4 font-mono text-xs">#${b.id}</td>
                <td class="py-3 pr-4">
                  <div class="font-semibold text-slate-900">${DriveEase.escapeHtml(b.customer_name)}</div>
                  <div class="text-[11px] text-slate-400">${DriveEase.escapeHtml(b.customer_email)} · ${DriveEase.escapeHtml(b.customer_phone)}</div>
                </td>
                <td class="py-3 pr-4 font-medium">${DriveEase.escapeHtml(b.car_name)}</td>
                <td class="py-3 pr-4 text-xs text-slate-600">${b.pickup_date} → ${b.return_date} (${b.total_days}d)</td>
                <td class="py-3 pr-4 font-bold">${DriveEase.formatINR(b.total_price)}</td>
                <td class="py-3 pr-4"><span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold ${badge[b.status] || ''}">${DriveEase.escapeHtml(b.status)}</span></td>
                <td class="py-3 space-x-2">
                  ${
                    b.status === 'Pending'
                      ? `<button onclick="setBookingStatus(${b.id}, 'Approved')" class="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold">Approve</button>
                         <button onclick="setBookingStatus(${b.id}, 'Rejected')" class="px-2.5 py-1 rounded-lg bg-rose-500 text-white text-xs font-bold">Reject</button>`
                      : `<span class="text-xs text-slate-400">—</span>`
                  }
                </td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>`;
  }

  window.setBookingStatus = async (id, status) => {
    try {
      await DriveEase.api(`/api/admin/bookings/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      DriveEase.showToast(`Booking ${status}.`, 'success');
      loadBookings();
      loadStats();
    } catch (err) {
      DriveEase.showToast(err.message, 'error');
    }
  };

  async function loadCustomers() {
    const container = document.getElementById('customers-table');
    try {
      const { customers } = await DriveEase.api('/api/admin/customers');
      if (!customers.length) {
        container.innerHTML = '<p class="text-sm text-slate-400">No customers registered yet.</p>';
        return;
      }

      container.innerHTML = `
        <table class="w-full text-left text-sm min-w-[640px]">
          <thead>
            <tr class="border-b border-slate-200 text-xs uppercase text-slate-400">
              <th class="py-2.5 pr-4">ID</th>
              <th class="py-2.5 pr-4">Name</th>
              <th class="py-2.5 pr-4">Email</th>
              <th class="py-2.5 pr-4">Phone</th>
              <th class="py-2.5 pr-4">Bookings</th>
              <th class="py-2.5">Joined</th>
            </tr>
          </thead>
          <tbody>
            ${customers
              .map(
                (c) => `
                <tr class="border-b border-slate-100">
                  <td class="py-3 pr-4 font-mono text-xs">#${c.id}</td>
                  <td class="py-3 pr-4 font-semibold text-slate-900">${DriveEase.escapeHtml(c.name)}</td>
                  <td class="py-3 pr-4 text-slate-600">${DriveEase.escapeHtml(c.email)}</td>
                  <td class="py-3 pr-4 text-slate-600">${DriveEase.escapeHtml(c.phone)}</td>
                  <td class="py-3 pr-4 font-bold text-emerald-600">${Number(c.total_bookings || 0)}</td>
                  <td class="py-3 text-xs text-slate-500">${DriveEase.escapeHtml((c.created_at || '').slice(0, 10))}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>`;
    } catch (err) {
      container.innerHTML = `<p class="text-sm text-rose-600">${DriveEase.escapeHtml(err.message)}</p>`;
    }
  }

  try {
    await loadStats();
    await loadCars();
  } catch (err) {
    DriveEase.showToast(err.message || 'Failed to load admin dashboard.', 'error');
  }
});
