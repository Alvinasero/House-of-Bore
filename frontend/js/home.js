document.addEventListener('DOMContentLoaded', () => {
  const BACKEND_URL = 'https://house-of-bore-fashionhub.onrender.com'; // No /api

  const welcomeMessage = document.getElementById('welcomeMessage'); // This is now an <a> tag
  const logoutBtn = document.getElementById('logoutBtn');
  const featuredProductsContainer = document.getElementById('featuredProducts');
  const searchInput = document.getElementById('searchInput'); // Keep for redirect
  const searchButton = document.getElementById('searchButton'); // Keep for redirect
  const hamburger = document.getElementById('hamburger');
  const mobileSideNav = document.getElementById('mobile-side-nav'); // Changed from headerNav
  const cartCount = document.getElementById('cart-count'); // Keep cartCount
  // --- Security Check ---
  let allProducts = []; // Store all products for searching
  const token = localStorage.getItem('user_token');
  const userInfo = JSON.parse(localStorage.getItem('user_info') || 'null');

  if (!token || !userInfo) {
    // If no token/user info, redirect to login page
    window.location.href = 'index.html';
    return; // Stop executing the rest of the script
  }

  // --- Personalization ---
  welcomeMessage.textContent = `Hi, ${userInfo.name.split(' ')[0]}`; // Show first name
  logoutBtn.classList.remove('hidden');

  logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('user_token');
    localStorage.removeItem('user_info');
    window.location.href = 'index.html';
  });

  // --- Mobile Side Nav Toggle ---
  if (hamburger && mobileSideNav) {
    hamburger.addEventListener('click', () => {
      mobileSideNav.classList.toggle('active');
    });
  }
  // Close mobile side nav when clicking any link
if (mobileSideNav) {
  mobileSideNav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      mobileSideNav.classList.remove('active');
    });
  });
}


document.addEventListener("DOMContentLoaded", function() {
  const hamburger = document.querySelector(".hamburger");
  const sideNav = document.querySelector(".mobile-side-nav");

  if (!hamburger || !sideNav) return;

  // Toggle side nav open/close
  hamburger.addEventListener("click", function() {
    sideNav.classList.toggle("active");
  });

  // Close side nav when clicking outside
  document.addEventListener('click', (e) => {
  if (
    mobileSideNav.classList.contains('active') &&
    !mobileSideNav.contains(e.target) &&
    !hamburger.contains(e.target)
  ) {
    mobileSideNav.classList.remove('active');
    document.body.classList.remove('menu-open');
  }
});

  // Close when clicking on a link
  sideNav.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => sideNav.classList.remove("active"));
  });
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
      allProducts = await response.json(); // Store all products
      renderProducts(allProducts); // Render all fetched products
    } catch (error) {
      featuredProductsContainer.innerHTML = '<p>Could not fetch products.</p>';
      console.error('Error fetching products:', error);
    }
  }

  // --- Search Redirect ---
  function redirectToSearch() {
    const searchTerm = searchInput.value.trim();
    if (searchTerm) {
      window.location.href = `products.html?search=${encodeURIComponent(searchTerm)}`;
    }
  }

  searchButton.addEventListener('click', redirectToSearch);
  searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') redirectToSearch();
  });
  
  function renderProducts(products) {
    if (products.length === 0) {
      featuredProductsContainer.innerHTML = '<p>No featured products available.</p>';
      return;
    }
    featuredProductsContainer.innerHTML = products.map(product => `
      <div class="product-card">
        <a href="javascript:void(0);" onclick="addToCartAndRefresh('${product._id}', '${escapeHtml(product.name)}', ${product.price}, '${BACKEND_URL}/uploads/${product.image}')" title="Add ${escapeHtml(product.name)} to cart">
          <img src="${BACKEND_URL}/uploads/${product.image}" alt="${escapeHtml(product.name)}" loading="lazy">
        </a>
        <div class="product-card-content">
          <h3>${escapeHtml(product.name)}</h3>
          <p class="price">KES ${product.price.toLocaleString()}</p>
          <button class="btn" onclick="addToCartAndRefresh('${product._id}', '${escapeHtml(product.name)}', ${product.price}, '${BACKEND_URL}/uploads/${product.image}')">Add to Cart</button>
        </div>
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
