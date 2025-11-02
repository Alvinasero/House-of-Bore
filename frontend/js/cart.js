// cart.js
// Cart item = { id, name, price, qty, image }

const CART_KEY = "shopease_cart";

function getCart() {
  const raw = localStorage.getItem(CART_KEY);
  return raw ? JSON.parse(raw) : [];
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function addToCart(item) {
  const cart = getCart();
  const idx = cart.findIndex(c => c.id === item.id);
  if (idx > -1) {
    cart[idx].qty += item.qty || 1;
  } else {
    cart.push({ ...item, qty: item.qty || 1 });
  }
  saveCart(cart);
  showToast("Item added to cart");
}

function removeFromCart(id) {
  let cart = getCart();
  cart = cart.filter(i => i.id !== id);
  saveCart(cart);
  renderCart();
}

function updateQty(id, qty) {
  const cart = getCart();
  const idx = cart.findIndex(i => i.id === id);
  if (idx > -1) {
    cart[idx].qty = qty;
    if (cart[idx].qty <= 0) cart.splice(idx, 1);
    saveCart(cart);
    renderCart();
  }
}

function calculateTotal(cart) {
  return cart.reduce((s, it) => s + (it.price * it.qty), 0);
}

function renderCart() {
  const container = document.getElementById("cartItems");
  if (!container) return;
  const cart = getCart();
  if (cart.length === 0) {
    container.innerHTML = "<p>Your cart is empty.</p>";
    document.getElementById("totalAmount").innerText = "0";
    return;
  }
  container.innerHTML = cart.map(item => `
    <div class="product-card" style="display:flex;gap:12px;align-items:center;">
      <img src="${item.image || 'images/placeholder.png'}" alt="" style="width:80px;height:80px;border-radius:6px;object-fit:cover;">
      <div style="flex:1;">
        <h4>${item.name}</h4>
        <p>KES ${item.price} x <input type="number" min="1" value="${item.qty}" onchange="updateQty('${item.id}', parseInt(this.value))" style="width:70px"></p>
      </div>
      <div>
        <button class="btn" onclick="removeFromCart('${item.id}')">Remove</button>
      </div>
    </div>
  `).join("");
  document.getElementById("totalAmount").innerText = calculateTotal(cart);
}

let toastTimeout;
function showToast(message, isError = false) {
  // This function requires an element with id="toast" in your HTML.
  const toast = document.getElementById('toast');
  if (!toast) return;

  toast.textContent = message;
  toast.className = 'show';
  if (isError) toast.classList.add('error');

  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.className = toast.className.replace('show', '');
    if (isError) toast.classList.remove('error');
  }, 3000); // Hide after 3 seconds
}

// Expose functions for inline usage (if adding to product cards)
window.addToCart = addToCart;
window.renderCart = renderCart;
window.updateQty = updateQty;
window.removeFromCart = removeFromCart;

document.addEventListener("DOMContentLoaded", renderCart);
