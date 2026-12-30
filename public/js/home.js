document.addEventListener('DOMContentLoaded', async () => {
  await DriveEase.init();

  const heroForm = document.getElementById('hero-search-form');
  const heroSearch = document.getElementById('hero-search-input');
  const heroCategory = document.getElementById('hero-category-select');

  if (heroCategory) {
    try {
      const { categories } = await DriveEase.api('/api/cars/categories');
      categories.forEach((cat) => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        heroCategory.appendChild(opt);
      });
    } catch (_e) {
      // ignore
    }
  }

  if (heroForm) {
    heroForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const params = new URLSearchParams();
      const q = heroSearch.value.trim();
      const cat = heroCategory.value;
      if (q) params.set('search', q);
      if (cat && cat !== 'all') params.set('category', cat);
      const qs = params.toString();
      window.location.href = qs ? `/cars?${qs}` : '/cars';
    });
  }

  const grid = document.getElementById('featured-cars-grid');
  try {
    const { cars } = await DriveEase.api('/api/cars?featured=1');
    if (!cars.length) {
      grid.innerHTML = '<p class="text-sm text-slate-500 col-span-full">No featured cars available right now.</p>';
      return;
    }
    grid.innerHTML = cars.slice(0, 6).map((car) => DriveEase.renderCarCard(car)).join('');
  } catch (err) {
    grid.innerHTML = `<p class="text-sm text-rose-600 col-span-full">${DriveEase.escapeHtml(err.message)}</p>`;
  }
});
