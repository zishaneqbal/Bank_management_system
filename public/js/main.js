/* ========================================
   Bank Management System - Main JavaScript
   ======================================== */

// API base URL
const API_BASE = '/api';

// Utility functions
const utils = {
    // Format currency
    formatCurrency(amount) {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 2
        }).format(amount);
    },

    // Format date
    formatDate(dateString) {
        const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
        return new Date(dateString).toLocaleDateString('en-IN', options);
    },

    // Show alert message
    showAlert(message, type = 'success', containerId = 'alertContainer') {
        const container = document.getElementById(containerId);
        if (!container) return;

        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type} show`;
        alertDiv.textContent = message;

        container.appendChild(alertDiv);

        setTimeout(() => {
            alertDiv.remove();
        }, 5000);
    },

    // Show loading spinner
    showLoading(show = true, buttonId = null) {
        if (buttonId) {
            const btn = document.getElementById(buttonId);
            if (btn) {
                btn.disabled = show;
                btn.style.opacity = show ? '0.7' : '1';
            }
        }
    },

    // Escape HTML to prevent XSS
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    // Format account number (show last 4 digits)
    maskAccountNumber(accountNumber) {
        if (!accountNumber) return '';
        if (accountNumber.length <= 4) return accountNumber;
        return '****' + accountNumber.slice(-4);
    },

    // Format card number (show last 4 digits)
    maskCardNumber(cardNumber) {
        if (!cardNumber) return '';
        if (cardNumber.length <= 4) return cardNumber;
        return '**** **** **** ' + cardNumber.slice(-4);
    },

    // Capitalize first letter
    capitalize(str) {
        if (!str) return '';
        return str.charAt(0).toUpperCase() + str.slice(1);
    }
};

// API request helper
async function apiRequest(endpoint, method = 'GET', data = null) {
    const options = {
        method: method,
        headers: {
            'Content-Type': 'application/json'
        },
        credentials: 'include'
    };

    if (data) {
        options.body = JSON.stringify(data);
    }

    try {
        const response = await fetch(`${API_BASE}${endpoint}`, options);
        const result = await response.json();
        return { success: response.ok, status: response.status, data: result };
    } catch (error) {
        console.error('API request error:', error);
        return { success: false, status: 500, data: { message: 'Network error' } };
    }
}

// Check authentication on page load
async function checkAuth() {
    const response = await apiRequest('/session');
    if (response.success && response.data.authenticated) {
        return response.data;
    }
    return null;
}

// Redirect if not authenticated
async function requireAuth(allowedRoles = []) {
    const session = await checkAuth();
    if (!session) {
        window.location.href = '/';
        return null;
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(session.role)) {
        window.location.href = '/';
        return null;
    }

    return session;
}

// Logout function
async function logout() {
    const response = await apiRequest('/logout', 'POST');
    if (response.success) {
        window.location.href = '/';
    }
}

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    // Add active class to current nav link
    const currentPath = window.location.pathname;
    const navLinks = document.querySelectorAll('.nav-links a, .nav-list a');

    navLinks.forEach(link => {
        if (link.getAttribute('href') === currentPath) {
            link.classList.add('active');
        }
    });
});
