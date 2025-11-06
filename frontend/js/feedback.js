javascriptconst BACKEND_URL = "https://house-of-bore-fashionhub.onrender.com"; // change if backend is hosted

document.getElementById("feedbackForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim();
  const subject = document.getElementById("subject").value.trim();
  const message = document.getElementById("message").value.trim();

  if (!name || !email || !subject || !message) {
    showToast("All fields are required.", true);
    return;
  }

  try {
    const res = await fetch(`${BACKEND_URL}/api/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, subject, message })
    });

    const data = await res.json();

    if (res.ok) {
      showToast("Thank you! Your feedback has been sent.");
      document.getElementById("feedbackForm").reset();
    } else {
      showToast(`Failed to send feedback: ${data.message || "Unknown error"}`, true);
    }
  } catch (err) {
    console.error(err);
    showToast("Network error. Please try again later.", true);
  }
});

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
  }, 3000); // Hide after 3 seconds
}
