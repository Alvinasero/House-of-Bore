document.addEventListener('DOMContentLoaded', () => {
  const BACKEND_URL = 'https://house-of-bore-fashionhub.onrender.com'; // No /api
  const productGrid = document.getElementById('productGrid');
  const filterButtons = document.querySelectorAll('.filter-btn');
  const searchInput = document.getElementById('searchInput'); // Get search input
  const searchButton = document.getElementById('searchButton'); // Get search button
  let allProducts = [];

  async function fetchProducts() {
    try {
      productGrid.innerHTML = '<p>Loading products...</p>';
      const response = await fetch(`${BACKEND_URL}/api/products`, { cache: 'no-cache' });
      if (!response.ok) throw new Error('Network response was not ok');
      allProducts = await response.json();

      // Check for search query in URL
      const urlParams = new URLSearchParams(window.location.search);
      const searchQuery = urlParams.get('search');

      if (searchQuery) {
        searchInput.value = searchQuery;
        performSearch(); // Perform initial search if query exists
      } else {
        renderProducts(allProducts); // Otherwise, render all products
      }
    } catch (error) {
      productGrid.innerHTML = '<p>Could not fetch products. Please try again later.</p>';
      console.error('Error fetching products:', error);
    }
  }

  // --- Search Functionality ---
  function performSearch() {
    const searchTerm = searchInput.value.toLowerCase();
    let productsToFilter = allProducts;

    // If a category filter is active, apply search on filtered category
    const activeCategoryBtn = document.querySelector('.filter-btn.active');
    if (activeCategoryBtn && activeCategoryBtn.dataset.category !== 'all' && searchTerm) {
      productsToFilter = allProducts.filter(product => product.category === activeCategoryBtn.dataset.category);
    }

    const filteredProducts = productsToFilter.filter(product =>
      product.name.toLowerCase().includes(searchTerm) ||
      product.description.toLowerCase().includes(searchTerm) ||
      product.category.toLowerCase().includes(searchTerm)
    );
    renderProducts(filteredProducts);
  }

  function renderProducts(productsToRender) {
    if (productsToRender.length === 0) {
      productGrid.innerHTML = '<p>No products found matching your criteria.</p>';
      return;
    }

    productGrid.innerHTML = productsToRender.map(product => {
      // Add size and stock display logic, consistent with other pages
      const sizeDisplay = product.size ? `Size: ${product.size}` : 'Size: N/A';
      const stockDisplay = product.stock === 0 ? `<s>Stock: 0</s>` : `Stock: ${product.stock}`;
      const isSoldOut = product.stock === 0;
      const priceDisplay = isSoldOut ? `KES 0` : `KES ${product.price.toLocaleString()}`;
      const cartButton = isSoldOut
        ? `<button class="btn" disabled>Sold Out</button>`
        : `<button class="btn add-to-cart-btn" data-product-id="${product._id}">Add to Cart</button>`;

      return `
      <div class="product-card">
        <a href="javascript:void(0);" class="${isSoldOut ? '' : 'add-to-cart-link'}" data-product-id="${product._id}" title="${isSoldOut ? 'Sold Out' : `Add ${escapeHtml(product.name)} to cart`}">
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

  productGrid.addEventListener('click', (e) => {
    const target = e.target.closest('.add-to-cart-btn, .add-to-cart-link');
    if (target) {
      e.preventDefault();
      const productId = target.dataset.productId;
      const product = allProducts.find(p => p._id === productId);

      if (product) {
        // The addToCart function is exposed globally by cart.js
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

  searchButton.addEventListener('click', performSearch);
  searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') performSearch();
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