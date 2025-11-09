document.addEventListener('DOMContentLoaded', () => {
  const BACKEND_URL = 'https://house-of-bore-fashionhub.onrender.com'; // No /api

  const welcomeMessage = document.getElementById('welcomeMessage'); // This is now an <a> tag
  const logoutBtn = document.getElementById('logoutBtn');
  const featuredProductsContainer = document.getElementById('featuredProducts');
  const searchInput = document.getElementById('searchInput'); // Keep for redirect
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

// Close side nav when clicking outside of it
document.addEventListener('click', (e) => {
if (
  mobileSideNav &&
  hamburger &&
  mobileSideNav.classList.contains('active') &&
  !mobileSideNav.contains(e.target) &&
  !hamburger.contains(e.target)
) {
  mobileSideNav.classList.remove('active');
  document.body.classList.remove('menu-open');
}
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

  // --- Live Search Filter ---
  function filterProducts() {
    const searchTerm = searchInput.value.toLowerCase().trim();
    const filteredProducts = allProducts.filter(product =>
      product.name.toLowerCase().includes(searchTerm)
    );
    renderProducts(filteredProducts);
  }

  // Filter products as the user types.
  if (searchInput) {
    searchInput.addEventListener('input', filterProducts);
    searchInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') e.preventDefault(); // Prevent form submission if it's in a form
    });
  }
  
  function renderProducts(products) {
    if (!featuredProductsContainer) return; // Don't render if the container doesn't exist
    if (products.length === 0) {
      // If a search is active, show a different message
      if (searchInput && searchInput.value) {
        featuredProductsContainer.innerHTML = '<p>No products found matching your search.</p>';
      } else {
        featuredProductsContainer.innerHTML = '<p>No featured products available.</p>';
      }
      return;
    }
    featuredProductsContainer.innerHTML = products.map(product => {
      // Format size for display, handling cases where it might be empty
      const sizeDisplay = product.size ? `Size: ${product.size}` : 'Size: N/A';
      const isSoldOut = product.stock === 0;
      const stockDisplay = isSoldOut ? `<s>Stock: 0</s>` : `Stock: ${product.stock}`;
      const priceDisplay = isSoldOut ? `KES 0` : `KES ${product.price.toLocaleString()}`;
      const cartButton = isSoldOut
        ? `<button class="btn" disabled>Sold Out</button>`
        : `<button class="btn add-to-cart-btn" data-product-id="${product._id}">Add to Cart</button>`;

      return `
      <div class="product-card">
        <a href="${isSoldOut ? 'javascript:void(0);' : `javascript:void(0);`}" class="${isSoldOut ? '' : 'add-to-cart-link'}" data-product-id="${product._id}" title="${isSoldOut ? 'Sold Out' : `Add ${escapeHtml(product.name)} to cart`}">
          <img src="${BACKEND_URL}/uploads/${product.image}" alt="${escapeHtml(product.name)}" loading="lazy">
        </a>
        <div class="product-card-content">
          <h3>${escapeHtml(product.name)}</h3>
          <p class="product-meta">${escapeHtml(sizeDisplay)}</p>
          <p class="product-meta">${stockDisplay}</p>
          <p class="price">${priceDisplay}</p>
          ${cartButton}
        </div>
      </div>
    `}).join('');
  }

  // --- Event Delegation for Add to Cart ---
  if (featuredProductsContainer) {
    featuredProductsContainer.addEventListener('click', (e) => {
      // Find the closest button or link with the data-product-id
      const target = e.target.closest('.add-to-cart-btn, .add-to-cart-link');
      if (target) {
        e.preventDefault(); // Prevent link from navigating
        const productId = target.dataset.productId;
        const product = allProducts.find(p => p._id === productId);
  
        if (product) {
          // Use the globally available addToCart function from cart.js
          window.addToCart({
            id: product._id,
            name: product.name,
            price: product.price,
            image: `${BACKEND_URL}/uploads/${product.image}`,
            stock: product.stock // Pass stock to the function
          });
        }
      }
    });
  }

  // --- Initial Load ---
  // Only fetch featured products if the container exists on the page
  if (featuredProductsContainer) {
    fetchFeaturedProducts();
  }
  updateCartCount();
});

// --- OVERRIDE AND IMPROVE addToCart ---
// By defining this here, it becomes the global addToCart function for all pages including this script.
window.addToCart = function(product) {
  let cart = JSON.parse(localStorage.getItem('shopease_cart') || '[]');
  const existingItem = cart.find(item => item.id === product.id);

  if (existingItem) {
    // Check stock before increasing quantity
    if (existingItem.qty < product.stock) {
      existingItem.qty++;
      showToast(`${product.name} quantity updated to ${existingItem.qty}.`);
    } else {
      showToast(`Cannot add more. Only ${product.stock} of ${product.name} in stock.`, true);
      return; // Stop execution
    }
  } else {
    // Check stock before adding a new item
    if (product.stock > 0) {
      cart.push({ ...product, qty: 1 });
      showToast(`${product.name} added to cart.`);
    } else {
      showToast(`${product.name} is out of stock.`, true);
      return; // Stop execution
    }
  }
  localStorage.setItem('shopease_cart', JSON.stringify(cart));
  document.dispatchEvent(new Event('cartUpdated')); // Dispatch event for cart count update
};

// Helper functions to be globally available
function escapeHtml(str) {
  if (!str) return "";
  return String(str).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;");
}
