// admin.js
// Replace with your backend base URL
const BACKEND_URL = "https://house-of-bore-fashionhub.onrender.com";
let returnsTableBody, ordersTableBody, feedbackTableBody, productTableBody, addProductForm, refreshBtn; // Declared here
let adminProducts = []; // Global array to store products

document.addEventListener('DOMContentLoaded', () => {
  if (!ensureAuth()) return;

  // Initialize DOM elements
  returnsTableBody = document.querySelector("#returnsTable tbody");
  ordersTableBody = document.querySelector("#ordersTable tbody");
  feedbackTableBody = document.querySelector("#feedbackTable tbody");
  productTableBody = document.querySelector("#productTableBody");
  addProductForm = document.getElementById("addProductForm");
  refreshBtn = document.getElementById("refreshBtn");

  refreshBtn.addEventListener("click", loadAll);
  addProductForm.addEventListener("submit", handleAddProduct);
  loadAll();
});
async function loadAll() {
  // Load products first, then others
  await Promise.all([loadProducts(), loadReturns(), loadOrders(), loadFeedback()]);
}
function getToken() { return localStorage.getItem('admin_token'); }

function ensureAuth() {
  const token = getToken();
  if (!token) {
    window.location.href = 'admin-login.html';
    return false;
  }
  const adminInfo = JSON.parse(localStorage.getItem('admin_info') || 'null');
  if (adminInfo) document.getElementById('adminName').innerText = adminInfo.name || adminInfo.email;
  return true;
}

document.getElementById('logoutBtn')?.addEventListener('click', () => {
  localStorage.removeItem('admin_token');
  localStorage.removeItem('admin_info');
  window.location.href = 'admin-login.html';
});

// Use token in fetch calls for admin actions
async function authFetch(url, options = {}) {
  const token = getToken();
  if (!options.headers) options.headers = {};
  options.headers['Authorization'] = 'Bearer ' + token;
  const res = await fetch(url, options);
  if (res.status === 401) {
    // token invalid / expired
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_info');
    window.location.href = 'admin-login.html';
    throw new Error('Unauthorized');
  }
  return res;
}

async function loadReturns() {
  returnsTableBody.innerHTML = "<tr><td colspan='8'>Loading...</td></tr>";
  try {
    const res = await authFetch(`${BACKEND_URL}/api/returns`);
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) {
      returnsTableBody.innerHTML = "<tr><td colspan='8'>No return requests.</td></tr>";
      return;
    }
    returnsTableBody.innerHTML = data.map(r => makeReturnRow(r)).join("");
  } catch (err) {
    returnsTableBody.innerHTML = "<tr><td colspan='8'>Failed to load returns.</td></tr>";
    console.error(err);
  }
}

function makeReturnRow(r) {
  const proofLink = r.image
    ? `<a href="${BACKEND_URL}${r.image}" target="_blank">View</a>`
    : "—";
  const statusClass = r.status.toLowerCase() === "pending" ? "pending"
                    : r.status.toLowerCase() === "approved" ? "approved"
                    : "rejected";
  return `
    <tr data-id="${r._id}">
      <td>${r.orderId}</td>
      <td>${escapeHtml(r.customerName || "")}</td>
      <td>${escapeHtml(r.phone || "")}<br/><small>${escapeHtml(r.email || "")}</small></td>
      <td style="max-width:240px;">${escapeHtml(r.reason || "")}</td>
      <td>${proofLink}</td>
      <td><span class="status ${statusClass}">${escapeHtml(r.status)}</span></td>
      <td>${new Date(r.dateRequested).toLocaleString()}</td>
      <td>
        <button class="btn-small btn-approve" onclick="updateReturn('${r._id}','Approved')">Approve</button>
        <button class="btn-small btn-reject" onclick="updateReturn('${r._id}','Rejected')" style="margin-bottom: 5px;">Reject</button>
        <button class="btn-small btn-reject" onclick="deleteReturn('${r._id}')">Delete</button>
      </td>
    </tr>
  `;
}

async function updateReturn(id, status) {
  showConfirmation(`Set return ${id} to ${status}?`, async () => {
    try { // This function is correct, using /returns
      const res = await authFetch(`${BACKEND_URL}/api/returns/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });
      const json = await res.json();
      showToast(json.message || "Updated");
      await loadReturns();
    } catch (err) {
      showToast("Update failed", true);
      console.error("Update return error:", err);
    }
  });
}

async function deleteReturn(id) {
  showConfirmation('Are you sure you want to delete this return request?', async () => {
    try {
      const res = await authFetch(`${BACKEND_URL}/api/returns/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Failed to delete return request');
      }
      showToast('Return request deleted successfully!');
      await loadReturns(); // Refresh the returns list
    } catch (err) {
      showToast(`Error: ${err.message}`, true);
      console.error("Delete return error:", err);
    }
  });
}

/* --- Orders section (simple) --- */
async function loadOrders() {
  ordersTableBody.innerHTML = "<tr><td colspan='9'>Loading...</td></tr>";
  try {
    const res = await authFetch(`${BACKEND_URL}/api/orders/recent`);
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) {
      ordersTableBody.innerHTML = "<tr><td colspan='9'>No recent orders.</td></tr>";
      return;
    }
    ordersTableBody.innerHTML = data.map(o => makeOrderRow(o)).join("");
  } catch (err) {
    ordersTableBody.innerHTML = "<tr><td colspan='9'>Failed to load orders.</td></tr>";
    console.error(err);
  }
}

function makeOrderRow(o) {
  const itemsHtml = (o.items || []).map(i => `${escapeHtml(i.name)} x${i.qty}`).join(", ");
  return `
    <tr data-id="${o._id}">
      <td>${o._id}</td>
      <td>${escapeHtml(o.customerName || "N/A")}</td>
      <td>${escapeHtml(o.address || "N/A")}</td>
      <td>${escapeHtml(o.phone || "N/A")}</td>
      <td>${escapeHtml(itemsHtml)}</td>
      <td>${o.total}</td>
      <td>${escapeHtml(o.transactionCode || "—")}</td>
      <td>${escapeHtml(o.status || "—")}</td>
      <td>
        <button class="btn-small btn-refund" onclick="markRefunded('${o._id}')">Mark Refunded</button>
        <button class="btn-small btn-reject" onclick="deleteOrder('${o._id}')" style="margin-left: 5px;">Delete</button>
      </td>
    </tr>
  `;
}

async function markRefunded(orderId) {
  showConfirmation(`Mark order ${orderId} as Refunded?`, async () => { // Note: The POST method was changed in a previous step.
    try {
      const res = await authFetch(`${BACKEND_URL}/api/orders/${orderId}/refund`, { method: "POST" });
      const json = await res.json();
      showToast(json.message || "Updated");
      await loadOrders();
    } catch (err) {
      showToast("Failed to update order", true);
      console.error("Mark refunded error:", err);
    }
  });
}

async function deleteOrder(orderId) {
  showConfirmation(`Are you sure you want to permanently delete order ${orderId}? This cannot be undone.`, async () => {
    try {
      const res = await authFetch(`${BACKEND_URL}/api/orders/${orderId}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Failed to delete order');
      }
      showToast('Order deleted successfully!');
      await loadOrders(); // Refresh the orders list
    } catch (err) {
      showToast(`Error: ${err.message}`, true);
      console.error("Delete order error:", err);
    }
  });
}

/* --- Feedback section --- */
async function loadFeedback() {
  feedbackTableBody.innerHTML = "<tr><td colspan='6'>Loading...</td></tr>";
  try {
    const res = await authFetch(`${BACKEND_URL}/api/feedback`);
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) {
      feedbackTableBody.innerHTML = "<tr><td colspan='6'>No feedback submissions.</td></tr>";
      return;
    }
    feedbackTableBody.innerHTML = data.map(f => makeFeedbackRow(f)).join("");
  } catch (err) {
    feedbackTableBody.innerHTML = "<tr><td colspan='6'>Failed to load feedback.</td></tr>";
    console.error(err);
  }
}

function makeFeedbackRow(f) {
  return `
    <tr data-id="${f._id}">
      <td>${new Date(f.date).toLocaleDateString()}</td>
      <td>${escapeHtml(f.name)}</td>
      <td><a href="mailto:${escapeHtml(f.email)}">${escapeHtml(f.email)}</a></td>
      <td>${escapeHtml(f.subject)}</td>
      <td style="max-width:300px; white-space: pre-wrap;">${escapeHtml(f.message)}</td>
      <td>
        <button class="btn-small btn-reject" onclick="deleteFeedback('${f._id}')">Delete</button>
      </td>
    </tr>
  `;
}

async function deleteFeedback(id) {
  showConfirmation('Are you sure you want to delete this feedback?', async () => {
    try {
      const res = await authFetch(`${BACKEND_URL}/api/feedback/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Failed to delete feedback');
      }
      showToast('Feedback deleted successfully!');
      await loadFeedback(); // Refresh the feedback list
    } catch (err) {
      showToast(`Error: ${err.message}`, true);
      console.error("Delete feedback error:", err);
    }
  });
}
/* --- Products Section --- */
async function loadProducts() {
  productTableBody.innerHTML = "<tr><td colspan='6'>Loading...</td></tr>";
  try { // The colspan will be updated to 8 after this change
    // This is a public route, so we can use normal fetch
    const res = await fetch(`${BACKEND_URL}/api/products`);
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) {
      productTableBody.innerHTML = "<tr><td colspan='6'>No products found.</td></tr>";
      return;
    }
    adminProducts = data; // Store fetched products globally
    productTableBody.innerHTML = data.map((p, i) => makeProductRow(p, i)).join("");
  } catch (err) {
    productTableBody.innerHTML = "<tr><td colspan='8'>Failed to load products.</td></tr>"; // Updated colspan
    console.error(err);
  }
}

function makeProductRow(p, index) {
  const product = p.product || p; // Handle both nested and flat structures
  const sizeDisplay = product.size || 'N/A'; // Display size as a string
  return `
    <tr data-id="${product._id}">
      <td>${index + 1}</td>
      <td><img src="${BACKEND_URL}/uploads/${product.image}" alt="${escapeHtml(product.name)}" width="50" loading="lazy" /></td>
      <td id="name-${product._id}">${escapeHtml(product.name)}</td>
      <td id="category-${product._id}">${escapeHtml(product.category)}</td>
      <td id="price-${product._id}">${product.price}</td>
      <td id="size-${product._id}">${escapeHtml(sizeDisplay)}</td>
      <td id="stock-${product._id}">${product.stock}</td>
      <td id="actions-${product._id}">
        <button class="btn-small btn-edit" onclick="toggleEditState('${product._id}')">Edit</button>
        <button class="btn-small btn-reject" onclick="deleteProduct('${product._id}')">Delete</button>
      </td>
    </tr>
  `;
}

function toggleEditState(productId) {
  const productToEdit = adminProducts.find(p => p._id === productId);
  if (!productToEdit) {
    console.error('Product not found for editing:', productId);
    return;
  }

  const nameCell = document.getElementById(`name-${productId}`);
  const categoryCell = document.getElementById(`category-${productId}`);
  const priceCell = document.getElementById(`price-${productId}`);
  const sizeCell = document.getElementById(`size-${productId}`);
  const stockCell = document.getElementById(`stock-${productId}`);
  const actionsCell = document.getElementById(`actions-${productId}`);
  // Store original values in case of cancellation
  const originalProductData = {
    _id: productToEdit._id,
    name: productToEdit.name,
    category: productToEdit.category,
    price: productToEdit.price,
    size: productToEdit.size, // Use actual size, not 'N/A'
    stock: productToEdit.stock,
  };

  // Create input fields
  nameCell.innerHTML = `<input type="text" id="edit-name-${productId}" value="${escapeHtml(originalProductData.name)}" class="form-control">`;
  categoryCell.innerHTML = `<input type="text" id="edit-category-${productId}" value="${escapeHtml(originalProductData.category)}" class="form-control">`;
  priceCell.innerHTML = `<input type="number" id="edit-price-${productId}" value="${originalProductData.price}" class="form-control" step="any">`;
  sizeCell.innerHTML = `<input type="text" id="edit-size-${productId}" value="${escapeHtml(originalProductData.size || '')}" class="form-control">`; // Use empty string if size is null/undefined
  stockCell.innerHTML = `<input type="number" id="edit-stock-${productId}" value="${originalProductData.stock}" class="form-control">`;

  // Update buttons
  actionsCell.innerHTML = `
    <button class="btn-small btn-approve" onclick="saveProduct('${productId}')">Save</button>
    <button class="btn-small btn-cancel" onclick='cancelEdit(${JSON.stringify(originalProductData)})'>Cancel</button>
  `;
}

function cancelEdit(originalProductData) {
  const productId = originalProductData._id;
  const nameCell = document.getElementById(`name-${productId}`);
  const categoryCell = document.getElementById(`category-${productId}`);
  const priceCell = document.getElementById(`price-${productId}`);
  const sizeCell = document.getElementById(`size-${productId}`);
  const stockCell = document.getElementById(`stock-${productId}`);
  const actionsCell = document.getElementById(`actions-${productId}`);
  
  nameCell.textContent = escapeHtml(originalProductData.name);
  categoryCell.textContent = escapeHtml(originalProductData.category);
  priceCell.textContent = originalProductData.price;
  sizeCell.textContent = escapeHtml(originalProductData.size || 'N/A'); // Display 'N/A' if empty
  stockCell.textContent = originalProductData.stock;

  actionsCell.innerHTML = `
    <button class="btn-small btn-edit" onclick="toggleEditState('${productId}')">Edit</button>
    <button class="btn-small btn-reject" onclick="deleteProduct('${productId}')">Delete</button>
  `;
}

async function saveProduct(productId) {
  const newName = document.getElementById(`edit-name-${productId}`).value;
  const newCategory = document.getElementById(`edit-category-${productId}`).value;
  const newPrice = document.getElementById(`edit-price-${productId}`).value;
  const newSize = document.getElementById(`edit-size-${productId}`).value;
  const newStock = document.getElementById(`edit-stock-${productId}`).value;

  if (!newName || !newPrice || !newStock) {
    showToast('Name, price, and stock cannot be empty.', true);
    return;
  }

  try {
    const res = await authFetch(`${BACKEND_URL}/api/products/${productId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: newName,
        category: newCategory,
        price: newPrice,
        size: newSize,
        stock: newStock,
      }),
    });
    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.message || 'Failed to update product');
    }
    const updatedProduct = await res.json(); // Parse response here
    showToast('Product updated successfully!');
    // Update the UI instantly without a full reload.
    const newRow = makeProductRow(updatedProduct, 0); // Index doesn't matter for this update
    document.querySelector(`tr[data-id="${productId}"]`).outerHTML = newRow.replace(`<td>1</td>`, `<td>${document.getElementById(`name-${productId}`).closest('tr').querySelector('td:first-child').innerText}</td>`); // Preserve original index
  } catch (err) {
    showToast(`Error: ${err.message}`, true);
    console.error("Update product error:", err);
  }
}

async function handleAddProduct(e) {
  e.preventDefault();
  const formData = new FormData(e.target);

  try {
    const res = await authFetch(`${BACKEND_URL}/api/products`, {
      method: 'POST',
      body: formData, // When using FormData, browser sets Content-Type automatically
    });
    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.message || 'Failed to add product');
    }
    showToast('Product added successfully!');
    addProductForm.reset();
    await loadProducts(); // Refresh the product list
  } catch (err) {
    showToast(`Error: ${err.message}`, true);
    console.error("Add product error:", err);
  }
}

async function deleteProduct(id) {
  showConfirmation('Are you sure you want to delete this product?', async () => {
    try {
      const res = await authFetch(`${BACKEND_URL}/api/products/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Failed to delete product');
      }
      showToast('Product deleted successfully!');
      await loadProducts(); // Refresh the product list
    } catch (err) {
      showToast(`Error: ${err.message}`, true);
      console.error("Delete product error:", err);
    }
  });
}

/* small helper to avoid XSS from server data */
function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replaceAll("&","&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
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
  }, 3000);
}
function showConfirmation(message, onConfirm) {
  const modal = document.getElementById('confirmationModal');
  const modalText = document.getElementById('modalText');
  const confirmBtn = document.getElementById('modalConfirm');
  const cancelBtn = document.getElementById('modalCancel');

  modalText.textContent = message;
  modal.style.display = 'flex';

  const close = () => modal.style.display = 'none';

  confirmBtn.onclick = () => {
    close();
    onConfirm();
  };
  cancelBtn.onclick = close;
}

// auth helpers
//const BACKEND_URL = "https://your-backend-url.com"; // same as earlier
