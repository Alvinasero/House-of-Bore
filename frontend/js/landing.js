document.addEventListener('DOMContentLoaded', () => {
  const BACKEND_URL = 'https://house-of-bore-fashionhub.onrender.com'; // No /api

  // Auth form elements
  const showSignInBtn = document.getElementById('showSignIn');
  const showSignUpBtn = document.getElementById('showSignUp');
  const signInForm = document.getElementById('signInForm');
  const signUpForm = document.getElementById('signUpForm');
  const switchToSignUp = document.getElementById('switchToSignUp');
  const switchToSignIn = document.getElementById('switchToSignIn');

  // --- Form Switching Logic ---
   const showSignUp = () => {
    signInForm.style.display = 'none';
    signUpForm.style.display = 'block';
  }; 

  const showSignIn = () => {
    signUpForm.style.display = 'none';
    signInForm.style.display = 'block';
  };

  showSignInBtn.addEventListener('click', showSignIn);
/*   showSignUpBtn.addEventListener('click', showSignUp);
 */  switchToSignUp.addEventListener('click', showSignUp);
  switchToSignIn.addEventListener('click', showSignIn);

  // --- Auth Form Submission ---
  signInForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('signinEmail').value;
    const password = document.getElementById('signinPassword').value;
    
    try {
      // NOTE: This assumes you have a '/api/users/login' endpoint on your backend
      const res = await fetch(`${BACKEND_URL}/api/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Login failed.');
      }
      // On success, save token and user info, then redirect
      localStorage.setItem('user_token', data.token);
      localStorage.setItem('user_info', JSON.stringify({ id: data.user.id, name: data.user.name, email: data.user.email }));
      window.location.href = 'home.html';
    } catch (err) {
      console.error('Sign-in error:', err);
      showToast(err.message, true);
    }
  });

  signUpForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    // TODO: Implement backend call for sign-up
    const name = document.getElementById('signupName').value;
    const email = document.getElementById('signupEmail').value;
    const password = document.getElementById('signupPassword').value;

    try {
      // NOTE: This assumes you have a '/api/users/register' endpoint
      const res = await fetch(`${BACKEND_URL}/api/users/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Sign-up failed');
      }
      showToast('Sign-up successful! Please sign in.');
      showSignIn(); // Switch to the sign-in form
    } catch (err) {
      console.error('Sign-up error:', err);
      showToast(err.message, true);
    }
  });

  // --- Featured Products Logic ---
  const featuredProductsGrid = document.getElementById('featuredProducts');

  async function fetchFeaturedProducts() {
    try {
      featuredProductsGrid.innerHTML = '<p>Loading products...</p>';
      // Assuming your /products route returns all products
      const response = await fetch(`${BACKEND_URL}/api/products`);
      if (!response.ok) throw new Error('Network response was not ok');
      const allProducts = await response.json();
      renderProducts(allProducts); // Display all fetched products
    } catch (error) {
      featuredProductsGrid.innerHTML = '<p>Could not fetch products.</p>';
      console.error('Error fetching products:', error);
    }
  }

  function renderProducts(products) {
    if (products.length === 0) {
      featuredProductsGrid.innerHTML = '<p>No featured products available.</p>';
      return;
    }
    featuredProductsGrid.innerHTML = products.map(product => {
      // Format size for display, handling cases where it might be empty
      const sizeDisplay = product.size ? `Size: ${product.size}` : 'Size: N/A';
      const isSoldOut = product.stock === 0;
      const stockDisplay = isSoldOut ? `<s>Stock: 0</s>` : `Stock: ${product.stock}`;
      const priceDisplay = isSoldOut ? `KES 0` : `KES ${product.price.toLocaleString()}`;
      const cartButton = isSoldOut
        ? `<button class="btn" disabled>Sold Out</button>`
        : `<a href="#authSection" class="btn">Sign In to Shop</a>`;

      return `
      <div class="product-card">
        <a href="${isSoldOut ? 'javascript:void(0);' : '#authSection'}" title="${isSoldOut ? 'Sold Out' : 'Sign in to shop this item'}">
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

  function escapeHtml(str) {
    if (!str) return "";
    return String(str).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;");
  }

  // --- Toast Notification ---
  let toastTimeout;
  function showToast(message, isError = false) {
    const toast = document.getElementById('toast');
    if (!toast) return;

    toast.textContent = message;
    toast.className = 'show';
    if (isError) toast.classList.add('error');

    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toast.className = toast.className.replace('show', '');
      if (isError) toast.classList.remove('error');
    }, 3000);
  }

  // Initial load
  fetchFeaturedProducts();
});