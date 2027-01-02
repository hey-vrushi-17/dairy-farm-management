// Single product list — update your farm's real products, sizes, prices, and storage here.
const PRODUCTS = [
  {
    id: 'p1',
    name: '[Product 1 — Whole Cow Milk]',
    size: '[500 ml / 1 L]',
    price: '[Price]',
    ingredients: '[100% Cow Milk]',
    availability: '[Available]',
    storage: '[Keep refrigerated at X°C. Use within X days.]',
    description: '[Short description of this milk product.]'
  },
  {
    id: 'p2',
    name: '[Product 2 — Buffalo Milk]',
    size: '[500 ml / 1 L]',
    price: '[Price]',
    ingredients: '[100% Buffalo Milk]',
    availability: '[Available]',
    storage: '[Keep refrigerated at X°C. Use within X days.]',
    description: '[Short description of this milk product.]'
  },
  {
    id: 'p3',
    name: '[Product 3 — Curd / Paneer / Ghee]',
    size: '[250 g / 500 g]',
    price: '[Price]',
    ingredients: '',
    availability: '[Available]',
    storage: '[Keep refrigerated at X°C.]',
    description: '[Short description of this dairy product.]'
  }
];

function renderProductCards() {
  const grid = document.getElementById('products-grid');
  if (!grid) return;

  grid.innerHTML = PRODUCTS.map((p) => `
    <article class="card">
      <div class="photo-placeholder" style="min-height:130px;margin-bottom:0.85rem;" aria-label="Product image placeholder">
        [Product Image]
      </div>
      <h3>${p.name}</h3>
      <p><strong>Size:</strong> ${p.size} &bull; <strong>Price:</strong> ${p.price}</p>
      <div id="details-${p.id}" hidden style="margin:0.6rem 0;font-size:0.9rem;color:#52606d;">
        <p style="margin:0 0 0.35rem;">${p.description}</p>
        <p style="margin:0;"><strong>Storage:</strong> ${p.storage}</p>
      </div>
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-top:0.75rem;">
        <a href="product-details.html?id=${p.id}" class="btn" style="margin-top:0;background:#fff;color:#1b4332;border:1px solid #d9e2ec;">View Details</a>
        <a href="contact.html" class="btn" style="margin-top:0;">Ask About Ordering</a>
      </div>
    </article>
  `).join('');

  grid.querySelectorAll('.toggle-details').forEach((btn) => {
    btn.addEventListener('click', () => {
      const box = document.getElementById(`details-${btn.dataset.id}`);
      const isHidden = box.hidden;
      box.hidden = !isHidden;
      btn.textContent = isHidden ? 'Hide Details' : 'View Details';
    });
  });
}

renderProductCards();
