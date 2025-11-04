document.addEventListener('DOMContentLoaded', () => {
  const BACKEND_URL = 'https://house-of-bore-fashionhub.onrender.com'; // No /api

  const welcomeMessage = document.getElementById('welcomeMessage');
  const logoutBtn = document.getElementById('logoutBtn');
  const featuredProductsContainer = document.getElementById('featuredProducts');
  const cartCount = document.getElementById('cart-count');

  // --- Security Check ---
  const token = localStorage.getItem('user_token');
  const userInfo = JSON.parse(localStorage.getItem('user_info') || 'null');

  if (!token || !userInfo) {
    // If no token/user info, redirect to login page
    window.location.href = 'index.html';
    return; // Stop executing the rest of the script
  }

  // --- Personalization ---
  welcomeMessage.textContent = `Welcome, ${userInfo.name}!`;
  logoutBtn.classList.remove('hidden');

  logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('user_token');
    localStorage.removeItem('user_info');
    window.location.href = 'index.html';
  });

  // --- Update Cart Count ---
  function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem('shopease_cart') || '[]');
    cartCount.textContent = cart.reduce((sum, item) => sum + item.qty, 0);
  }

  // --- Featured Products Logic ---
  async function fetchFeaturedProducts() {
    try {
      featuredProductsContainer.innerHTML = '<p>Loading products...</p>';
      const response = await fetch(`${BACKEND_URL}/api/products`);
      if (!response.ok) throw new Error('Network response was not ok');
      const allProducts = await response.json();
      renderProducts(allProducts.slice(0, 4)); // Show first 4
    } catch (error) {
      featuredProductsContainer.innerHTML = '<p>Could not fetch products.</p>';
      console.error('Error fetching products:', error);
    }
  }

  function renderProducts(products) {
    if (products.length === 0) {
      featuredProductsContainer.innerHTML = '<p>No featured products available.</p>';
      return;
    }
    featuredProductsContainer.innerHTML = products.map(product => `
      <div class="product-card">
        <img src="${BACKEND_URL}/uploads/${product.image}" alt="${escapeHtml(product.name)}">
        <h3>${escapeHtml(product.name)}</h3>
        <p class="price">KES ${product.price.toLocaleString()}</p>
        <button class="btn" onclick="addToCartAndRefresh('${product._id}', '${escapeHtml(product.name)}', ${product.price}, '${BACKEND_URL}/uploads/${product.image}')">Add to Cart</button>
      </div>
    `).join('');
  }

  // --- Initial Load ---
  fetchFeaturedProducts();
  updateCartCount();
});

// Helper functions to be globally available
function escapeHtml(str) {
  if (!str) return "";
  return String(str).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;");
}

function addToCartAndRefresh(id, name, price, image) {
  // Assumes cart.js is loaded on the page or its functions are globally available
  window.addToCart({ id, name, price, image });
  // Manually update count on this page
  const cartCountEl = document.getElementById('cart-count');
  const cart = JSON.parse(localStorage.getItem('shopease_cart') || '[]');
  cartCountEl.textContent = cart.reduce((sum, item) => sum + item.qty, 0);
}