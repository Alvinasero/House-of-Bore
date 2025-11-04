document.addEventListener('DOMContentLoaded', () => {
  const BACKEND_URL = 'https://house-of-bore-fashionhub.onrender.com'; // No /api
  const nameInput = document.getElementById('name');
  const emailInput = document.getElementById('email');

  // --- Security Check & Pre-fill User Info ---
  const token = localStorage.getItem('user_token');
  const userInfo = JSON.parse(localStorage.getItem('user_info') || 'null');

  if (!token || !userInfo) {
    // If not logged in, redirect to login page as they can't make a return without an account
    window.location.href = 'index.html';
    return;
  }

  // Pre-fill user details and make them read-only
  nameInput.value = userInfo.name;
  nameInput.readOnly = true;
  emailInput.value = userInfo.email;
  emailInput.readOnly = true;

  const returnForm = document.getElementById('returnForm');
  returnForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const formData = new FormData();
  formData.append("orderId", document.getElementById("orderId").value);
  formData.append("customerName", document.getElementById("name").value);
  formData.append("email", document.getElementById("email").value);
  formData.append("phone", document.getElementById("phone").value);
  formData.append("reason", document.getElementById("reason").value);

  const imageFile = document.getElementById("image").files[0];
  if (imageFile) formData.append("image", imageFile);

  try {
    const res = await fetch(`${BACKEND_URL}/api/returns`, {
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    if (res.ok) {
      showToast(data.message || 'Return request submitted successfully!');
      returnForm.reset();
      // Since name/email are readonly, we need to restore their values after reset
      nameInput.value = userInfo.name;
      emailInput.value = userInfo.email;
    } else {
      showToast(data.message || 'An unknown error occurred.', true);
    }
  } catch (err) {
    console.error("Submit return error:", err);
    showToast("Network error. Could not submit return request.", true);
  }
  });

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
});
