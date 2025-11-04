document.addEventListener('DOMContentLoaded', () => {
  const BACKEND_URL = 'https://house-of-bore-fashionhub.onrender.com'; // No /api
  const productGrid = document.getElementById('productGrid');
  const filterButtons = document.querySelectorAll('.filter-btn');
  let allProducts = [];

  async function fetchProducts() {
    try {
      productGrid.innerHTML = '<p>Loading products...</p>';
      const response = await fetch(`${BACKEND_URL}/api/products`, { cache: 'no-cache' });
      if (!response.ok) throw new Error('Network response was not ok');
      allProducts = await response.json();
      renderProducts(allProducts);
    } catch (error) {
      productGrid.innerHTML = '<p>Could not fetch products. Please try again later.</p>';
      console.error('Error fetching products:', error);
    }
  }

  function renderProducts(productsToRender) {
    if (productsToRender.length === 0) {
      productGrid.innerHTML = '<p>No products found in this category.</p>';
      return;
    }

    productGrid.innerHTML = productsToRender.map(product => `
      <div class="product-card">
        <img src="${BACKEND_URL}/uploads/${product.image}" alt="${escapeHtml(product.name)}">
        <h3>${escapeHtml(product.name)}</h3>
        <p class="price">KES ${product.price.toLocaleString()}</p>
        <button class="btn add-to-cart-btn" data-product-id="${product._id}">Add to Cart</button>
      </div>
    `).join('');
  }

  productGrid.addEventListener('click', (e) => {
    if (e.target.classList.contains('add-to-cart-btn')) {
      const productId = e.target.dataset.productId;
      const product = allProducts.find(p => p._id === productId);

      if (product) {
        // The addToCart function is exposed globally by cart.js
        window.addToCart({
          id: product._id,
          name: product.name,
          price: product.price,
          image: `${BACKEND_URL}/uploads/${product.image}`
        });
      }
    }
  });

  filterButtons.forEach(button => {
    button.addEventListener('click', () => {
      // Toggle active class
      filterButtons.forEach(btn => btn.classList.remove('active'));
      button.classList.add('active');

      const category = button.dataset.category;
      if (category === 'all') {
        renderProducts(allProducts);
      } else {
        const filteredProducts = allProducts.filter(product => product.category === category);
        renderProducts(filteredProducts);
      }
    });
  });

  function escapeHtml(str) {
    if (!str) return "";
    return String(str)
      .replaceAll("&","&amp;")
      .replaceAll("<","&lt;")
      .replaceAll(">","&gt;")
      .replaceAll('"',"&quot;")
      .replaceAll("'","&#039;");
  }

  // Initial fetch
  fetchProducts();
});