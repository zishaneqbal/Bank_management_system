/* ========================================
   Bank Management System - Authentication JS
   ======================================== */

// Login form handler
document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
});

// Handle login form submission
async function handleLogin(e) {
    e.preventDefault();

    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const role = document.getElementById('role').value;

    if (!username || !password || !role) {
        utils.showAlert('Please fill in all fields', 'error');
        return;
    }

    utils.showLoading(true, 'loginBtn');

    const response = await apiRequest('/login', 'POST', {
        username,
        password,
        role
    });

    utils.showLoading(false, 'loginBtn');

    if (response.success && response.data.success) {
        utils.showAlert('Login successful! Redirecting...', 'success');
        setTimeout(() => {
            if (role === 'customer') {
                window.location.href = '/customer/dashboard';
            } else {
                window.location.href = '/employee/dashboard';
            }
        }, 1000);
    } else {
        utils.showAlert(response.data.message || 'Login failed. Please try again.', 'error');
    }
}

// Handle registration form submission
async function handleRegister(e) {
    e.preventDefault();

    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const fullName = document.getElementById('fullName').value.trim();
    const email = document.getElementById('email').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const address = document.getElementById('address').value.trim();
    const dateOfBirth = document.getElementById('dateOfBirth').value;
    const idProofType = document.getElementById('idProofType').value;
    const idProofNumber = document.getElementById('idProofNumber').value.trim();

    // Validation
    if (!username || !password || !fullName || !email) {
        utils.showAlert('Please fill in all required fields', 'error');
        return;
    }

    if (password !== confirmPassword) {
        utils.showAlert('Passwords do not match', 'error');
        return;
    }

    if (password.length < 6) {
        utils.showAlert('Password must be at least 6 characters', 'error');
        return;
    }

    utils.showLoading(true, 'registerBtn');

    const response = await apiRequest('/register', 'POST', {
        username,
        password,
        full_name: fullName,
        email,
        phone,
        address,
        date_of_birth: dateOfBirth,
        id_proof_type: idProofType,
        id_proof_number: idProofNumber
    });

    utils.showLoading(false, 'registerBtn');

    if (response.success && response.data.success) {
        utils.showAlert('Registration successful! Please login.', 'success');
        setTimeout(() => {
            window.location.href = '/customer/login';
        }, 1500);
    } else {
        utils.showAlert(response.data.message || 'Registration failed. Please try again.', 'error');
    }
}

// Toggle password visibility
function togglePassword(fieldId) {
    const field = document.getElementById(fieldId);
    const type = field.getAttribute('type') === 'password' ? 'text' : 'password';
    field.setAttribute('type', type);
}
