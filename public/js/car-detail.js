document.addEventListener('DOMContentLoaded', async () => {
  await DriveEase.init();

  const carId = new URLSearchParams(window.location.search).get('id');
  const loadingEl = document.getElementById('loading-state');
  const detailEl = document.getElementById('car-detail');

  if (!carId) {
    loadingEl.innerHTML = 'Car not specified. <a href="/cars" class="text-emerald-600 font-semibold">Browse cars</a>';
    return;
  }

  let car = null;
  const pickupInput = document.getElementById('pickup-date');
  const returnInput = document.getElementById('return-date');

  const today = new Date();
  const tomorrow = new Date(today.getTime() + 86400000);
  const twoDaysLater = new Date(today.getTime() + 2 * 86400000);
  const fmt = (d) => d.toISOString().slice(0, 10);

  pickupInput.min = fmt(today);
  pickupInput.value = fmt(tomorrow);
  returnInput.min = fmt(tomorrow);
  returnInput.value = fmt(twoDaysLater);

  function calculateTotal() {
    if (!car || !pickupInput.value || !returnInput.value) return;
    const start = new Date(pickupInput.value);
    const end = new Date(returnInput.value);
    const days = Math.round((end - start) / 86400000);
    if (days >= 1) {
      document.getElementById('calc-days').textContent = `${days} day${days === 1 ? '' : 's'}`;
      document.getElementById('calc-total').textContent = DriveEase.formatINR(days * Number(car.price_per_day));
    } else {
      document.getElementById('calc-days').textContent = 'Invalid dates';
      document.getElementById('calc-total').textContent = '₹0';
    }
  }

  try {
    const data = await DriveEase.api(`/api/cars/${encodeURIComponent(carId)}`);
    car = data.car;

    document.title = `${car.name} | DriveEase`;
    const img = document.getElementById('car-image');
    img.src = car.image_url;
    img.alt = car.name;
    img.onerror = () => (img.src = DriveEase.FALLBACK_IMG);

    document.getElementById('car-category').textContent = car.category;
    document.getElementById('car-name').textContent = car.name;
    document.getElementById('car-description').textContent = car.description || '';
    document.getElementById('car-fuel').textContent = car.fuel_type;
    document.getElementById('car-transmission').textContent = car.transmission;
    document.getElementById('car-seats').textContent = `${car.seats} Seats`;
    document.getElementById('car-price-spec').textContent = DriveEase.formatINR(car.price_per_day);
    document.getElementById('sidebar-price').textContent = DriveEase.formatINR(car.price_per_day);

    if (data.booked_ranges && data.booked_ranges.length > 0) {
      document.getElementById('booked-ranges-box').classList.remove('hidden');
      document.getElementById('booked-ranges-list').innerHTML = data.booked_ranges
        .map((r) => `<span class="px-2.5 py-1 rounded-full bg-white border border-amber-300 font-medium">${r.pickup_date} → ${r.return_date}</span>`)
        .join('');
    }

    loadingEl.classList.add('hidden');
    detailEl.classList.remove('hidden');

    if (!car.is_available) {
      const btn = document.getElementById('book-btn');
      const errEl = document.getElementById('booking-error');
      btn.disabled = true;
      btn.className = 'w-full py-3 rounded-xl bg-slate-300 text-slate-500 font-bold text-sm cursor-not-allowed';
      btn.textContent = 'Currently Unavailable';
      errEl.textContent = 'This car is currently unavailable for booking.';
      errEl.classList.remove('hidden');
    }

    calculateTotal();
  } catch (err) {
    loadingEl.innerHTML = `<span class="text-rose-600">${DriveEase.escapeHtml(err.message)}</span>`;
    return;
  }

  pickupInput.addEventListener('change', () => {
    returnInput.min = pickupInput.value;
    if (returnInput.value <= pickupInput.value) {
      const next = new Date(new Date(pickupInput.value).getTime() + 86400000);
      returnInput.value = fmt(next);
    }
    calculateTotal();
  });
  returnInput.addEventListener('change', calculateTotal);

  document.getElementById('booking-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('booking-error');
    const btn = document.getElementById('book-btn');
    errEl.classList.add('hidden');

    if (!DriveEase.getUser()) {
      DriveEase.showToast('Please log in to book a car.', 'info');
      setTimeout(() => {
        window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`;
      }, 600);
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Booking...';

    try {
      await DriveEase.api('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          car_id: car.id,
          pickup_date: pickupInput.value,
          return_date: returnInput.value,
        }),
      });
      DriveEase.showToast('Booking submitted! Status: Pending.', 'success');
      setTimeout(() => {
        window.location.href = '/bookings';
      }, 700);
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
      btn.disabled = false;
      btn.textContent = 'Book Now';
    }
  });
});
