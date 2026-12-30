document.addEventListener('DOMContentLoaded', async () => {
  await DriveEase.init();

  const searchInput = document.getElementById('search-input');
  const categorySelect = document.getElementById('category-select');
  const grid = document.getElementById('cars-grid');
  const initialParams = new URLSearchParams(window.location.search);

  if (initialParams.get('search')) {
    searchInput.value = initialParams.get('search');
  }

  // Load categories
  try {
    const { categories } = await DriveEase.api('/api/cars/categories');
    categories.forEach((cat) => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      categorySelect.appendChild(opt);
    });
    if (initialParams.get('category')) {
      categorySelect.value = initialParams.get('category');
    }
  } catch (_e) {
    // ignore
  }

  async function loadCars() {
    const params = new URLSearchParams();
    const q = searchInput.value.trim();
    const cat = categorySelect.value;
    if (q) params.set('search', q);
    if (cat && cat !== 'all') params.set('category', cat);

    try {
      const { cars } = await DriveEase.api(`/api/cars?${params.toString()}`);
      if (!cars.length) {
        grid.innerHTML = '<div class="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">No cars found matching your search.</div>';
        return;
      }
      grid.innerHTML = cars.map((car) => DriveEase.renderCarCard(car)).join('');
    } catch (err) {
      grid.innerHTML = `<p class="col-span-full text-rose-600 text-sm">${DriveEase.escapeHtml(err.message)}</p>`;
    }
  }

  let timer = null;
  searchInput.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(loadCars, 250);
  });
  categorySelect.addEventListener('change', loadCars);

  loadCars();
});
