document.addEventListener('DOMContentLoaded', () => {
    const BACKEND_URL = 'https://house-of-bore-fashionhub.onrender.com'; // No /api

    const welcomeMessage = document.getElementById('welcomeMessage');
    const dashboardTitle = document.getElementById('dashboard-title');
    const logoutBtn = document.getElementById('logoutBtn');
    const orderHistoryContainer = document.getElementById('orderHistoryContainer');
    const returnsHistoryContainer = document.getElementById('returnsHistoryContainer');
    const cartCount = document.getElementById('cart-count');

    // --- Security Check & User Info ---
    const token = localStorage.getItem('user_token');
    const userInfo = JSON.parse(localStorage.getItem('user_info') || 'null');

    if (!token || !userInfo) {
        window.location.href = 'index.html'; // Redirect if not logged in
        return;
    }

    // --- Personalization ---
    welcomeMessage.textContent = `Welcome, ${userInfo.name}!`;
    dashboardTitle.textContent = `Dashboard for ${userInfo.name}`;
    logoutBtn.classList.remove('hidden');

    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('user_token');
        localStorage.removeItem('user_info');
        window.location.href = 'index.html';
    });

    // --- Update Cart Count ---
    function updateCartCount() {
        const cart = JSON.parse(localStorage.getItem('shopease_cart') || '[]');
        if (cartCount) {
            cartCount.textContent = cart.reduce((sum, item) => sum + item.qty, 0);
        }
    }

    // --- Fetch and Display Order History ---
    async function fetchOrderHistory() {
        try {
            const res = await fetch(`${BACKEND_URL}/api/orders/my-orders`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!res.ok) {
                throw new Error('Could not fetch order history.');
            }

            const orders = await res.json();
            renderOrderHistory(orders);

        } catch (error) {
            orderHistoryContainer.innerHTML = `<p class="error">${error.message}</p>`;
            console.error('Error fetching order history:', error);
        }
    }

    function renderOrderHistory(orders) {
        if (orders.length === 0) {
            orderHistoryContainer.innerHTML = '<p>You have not placed any orders yet.</p>';
            return;
        } 

        const table = `
            <table>
                <thead>
                    <tr>
                        <th>Order ID</th>
                        <th>Date</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th>Receipt</th>
                    </tr>
                </thead>
                <tbody>
                    ${orders.map(order => `
                        <tr>
                            <td>${order._id}</td>
                            <td>${new Date(order.createdAt).toLocaleDateString()}</td>
                            <td>KES ${order.total.toLocaleString()}</td>
                            <td>${order.status}</td>
                            <td><a href="${BACKEND_URL}/api/payments/receipt/${order._id}" class="btn btn-small" download>Download</a></td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        orderHistoryContainer.innerHTML = table;
    }

    // --- Fetch and Display Return History ---
    async function fetchReturnHistory() {
        try {
            const res = await fetch(`${BACKEND_URL}/api/returns/my-returns`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!res.ok) {
                throw new Error('Could not fetch return history.');
            }

            const returns = await res.json();
            renderReturnHistory(returns);

        } catch (error) {
            returnsHistoryContainer.innerHTML = `<p class="error">${error.message}</p>`;
            console.error('Error fetching return history:', error);
        }
    }

    function renderReturnHistory(returns) {
        if (returns.length === 0) {
            returnsHistoryContainer.innerHTML = '<p>You have not made any return requests.</p>';
            return;
        }

        const table = `
            <table>
                <thead>
                    <tr>
                        <th>Order ID</th>
                        <th>Date</th>
                        <th>Reason</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    ${returns.map(ret => `
                        <tr>
                            <td>${ret.orderId}</td>
                            <td>${new Date(ret.dateRequested).toLocaleDateString()}</td>
                            <td>${ret.reason}</td>
                            <td>${ret.status}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        returnsHistoryContainer.innerHTML = table;
    }

    // --- Initial Load ---
    updateCartCount();
    fetchOrderHistory();
    fetchReturnHistory();
});
