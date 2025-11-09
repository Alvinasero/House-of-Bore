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
    const fullName = document.getElementById('fullName').value;
    const address = document.getElementById('address').value;
    const mpesaPhone = document.getElementById('mpesaPhone').value; // Renamed for clarity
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
            customerName: fullName,
            address: address,
            phone: formatPhoneNumber(mpesaPhone), // Use the M-Pesa specific phone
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
                throw new Error(data.error || data.message || 'Failed to initiate payment. Please try again.');
            }

            // Payment initiated successfully
            paymentStatus.textContent = 'Payment request sent! Please complete the transaction on your phone. We are waiting for confirmation...';
            paymentStatus.style.color = 'green';

            // --- START POLLING FOR PAYMENT STATUS ---
            pollForPaymentStatus(data.checkoutRequestId);

        } catch (error) {
            paymentStatus.textContent = `Error: ${error.message}`;
            paymentStatus.style.color = 'red';
            console.error('Checkout error:', error);
        }
    });

    // --- POLLING FUNCTION ---
    function pollForPaymentStatus(checkoutRequestId) {
        const interval = setInterval(async () => {
            try {
                const res = await fetch(`${BACKEND_URL}/api/payments/status/${checkoutRequestId}`);
                if (!res.ok) {
                    // Stop polling on server error
                    clearInterval(interval);
                    return;
                }

                const data = await res.json();

                if (data.status === 'completed') {
                    clearInterval(interval);
                    paymentStatus.textContent = 'Payment confirmed! Redirecting to your dashboard...';
                    localStorage.removeItem('shopease_cart'); // Clear cart ON SUCCESS
                    setTimeout(() => {
                        window.location.href = 'dashboard.html'; // Redirect to dashboard
                    }, 2000); // Wait 2 seconds before redirecting
                } else if (data.status === 'failed') {
                    clearInterval(interval);
                    paymentStatus.textContent = 'Payment failed or was cancelled. Please try again.';
                    paymentStatus.style.color = 'red';
                }
                // If status is 'pending' or 'not_found', the loop will just continue
            } catch (error) {
                console.error('Polling error:', error);
                clearInterval(interval); // Stop on network error
            }
        }, 3000); // Poll every 3 seconds
    }
});