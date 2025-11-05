document.addEventListener('DOMContentLoaded', () => {
    const BACKEND_URL = 'https://house-of-bore-fashionhub.onrender.com'; // No /api
    const checkoutForm = document.getElementById('checkoutForm');
    const paymentStatus = document.getElementById('paymentStatus');

    // --- Security Check ---
    const token = localStorage.getItem('user_token');
    if (!token) {
        window.location.href = 'index.html'; // Redirect if not logged in
        return;
    }

    // Helper to format phone number to 254... format
    function formatPhoneNumber(phone) {
        if (phone.startsWith('07')) {
            return '254' + phone.substring(1);
        }
        if (phone.startsWith('+254')) {
            return phone.substring(1);
        }
        return phone; // Assume it's already in the correct format
    }

    checkoutForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        paymentStatus.textContent = 'Processing payment... Please check your phone to enter your M-Pesa PIN.';
        const phone = document.getElementById('phone').value;
        const cart = JSON.parse(localStorage.getItem('shopease_cart') || '[]');

        if (cart.length === 0) {
            paymentStatus.textContent = 'Your cart is empty.';
            paymentStatus.style.color = 'red';
            return;
        }

        const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

        const paymentData = {
            items: cart,
            total,
            phone: formatPhoneNumber(phone),
        };

        try {
            const res = await fetch(`${BACKEND_URL}/api/payments/stk-push`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(paymentData)
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || data.message || 'Failed to initiate payment.');
            }

            // Payment initiated successfully
            paymentStatus.textContent = 'Payment request sent! Please complete the transaction on your phone. We will redirect you upon confirmation.';
            paymentStatus.style.color = 'green';

            // Clear the cart
            localStorage.removeItem('shopease_cart');

        } catch (error) {
            paymentStatus.textContent = `Error: ${error.message}`;
            paymentStatus.style.color = 'red';
            console.error('Checkout error:', error);
        }
    });
});