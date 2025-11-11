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

    function showSkeletonLoader(container, rows = 3, cols = 4) {
        let skeletonHTML = `
            <table>
                <tbody>`;
        for (let i = 0; i < rows; i++) {
            skeletonHTML += '<tr>';
            for (let j = 0; j < cols; j++) {
                skeletonHTML += '<td><div class="skeleton skeleton-text"></div></td>';
            }
            skeletonHTML += '</tr>';
        }
        skeletonHTML += `</tbody></table>`;
        container.innerHTML = skeletonHTML;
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
        orderHistoryContainer.classList.remove('skeleton-container');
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
                            <td><button class="btn btn-small download-receipt-btn" data-order-id="${order._id}">Download</button></td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        orderHistoryContainer.innerHTML = table;
    }
    // --- Event Listener for Download Buttons ---
    orderHistoryContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('download-receipt-btn')) {
            const orderId = e.target.dataset.orderId;
            downloadReceipt(orderId);
        }
    });


    // --- Download Receipt Logic ---
    async function downloadReceipt(orderId) {
        showToast('Preparing your receipt...');
        try {
            const res = await fetch(`${BACKEND_URL}/api/payments/receipt/${orderId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!res.ok) {
                const errorData = await res.json();
                throw new Error(errorData.message || 'Could not download receipt.');
            }

            // Get the filename from the Content-Disposition header
            const disposition = res.headers.get('Content-Disposition');
            let filename = `receipt-${orderId}.pdf`; // A fallback filename
            if (disposition && disposition.indexOf('attachment') !== -1) {
                const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
                const matches = filenameRegex.exec(disposition);
                if (matches != null && matches[1]) {
                    filename = matches[1].replace(/['"]/g, '');
                }
            }

            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            a.remove();
        } catch (error) {
            showToast(error.message, true);
            console.error('Error downloading receipt:', error);
        }
    }

    // --- Fetch and Display Return History ---
    async function fetchReturnHistory() {
        try {
            showSkeletonLoader(returnsHistoryContainer, 2, 4);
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

    // --- Toast Notification Logic ---
    let toastTimeout;
    function showToast(message, isError = false) {
        const toast = document.getElementById('toast');
        if (!toast) return;

        toast.textContent = message;
        toast.className = 'toast show'; // Ensure base class is always present
        if (isError) {
            toast.classList.add('error');
        }

        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => {
            toast.className = 'toast'; // Remove show and error classes
        }, 3000);
    }

    // --- Initial Load ---
    updateCartCount();
    showSkeletonLoader(orderHistoryContainer, 4, 5); // Show skeleton before fetching
    fetchOrderHistory();
    fetchReturnHistory();
});
