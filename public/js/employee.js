/* ========================================
   Bank Management System - Employee Portal JS
   ======================================== */

// Initialize employee dashboard
async function initEmployeeDashboard() {
    const session = await requireAuth(['employee']);
    if (!session) return;

    // Update user info in header
    const userNameEl = document.querySelector('.user-info .name');
    if (userNameEl) {
        userNameEl.textContent = session.full_name || session.username;
    }

    // Load dashboard data
    await loadEmployeeDashboardData();
}

// Load employee dashboard data
async function loadEmployeeDashboardData() {
    const response = await apiRequest('/employee/dashboard');

    if (!response.success || !response.data.success) {
        utils.showAlert('Failed to load dashboard data', 'error');
        return;
    }

    const data = response.data;

    // Update user info
    const userNameEl = document.querySelector('.user-info .name');
    if (userNameEl && data.profile) {
        userNameEl.textContent = data.profile.full_name;
    }

    // Render statistics
    const statsContainer = document.getElementById('statsContainer');
    if (statsContainer && data.stats) {
        statsContainer.innerHTML = `
            <div class="stat-card">
                <div class="stat-value">${data.stats.total_customers}</div>
                <div class="stat-label">Total Customers</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${data.stats.total_accounts}</div>
                <div class="stat-label">Total Accounts</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${data.stats.total_transactions}</div>
                <div class="stat-label">Total Transactions</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${data.stats.pending_loans}</div>
                <div class="stat-label">Pending Loans</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${utils.formatCurrency(data.stats.total_balance)}</div>
                <div class="stat-label">Total Balance</div>
            </div>
        `;
    }

    // Render recent transactions
    const txnContainer = document.getElementById('recentTransactions');
    if (txnContainer) {
        txnContainer.innerHTML = '';
        if (data.recentTransactions && data.recentTransactions.length > 0) {
            data.recentTransactions.forEach(txn => {
                const isDeposit = txn.transaction_type === 'deposit' || txn.transaction_type === 'transfer';
                const amountClass = isDeposit ? 'positive' : 'negative';
                const amountPrefix = isDeposit ? '+' : '-';

                const txnEl = document.createElement('div');
                txnEl.className = 'transaction-item';
                txnEl.innerHTML = `
                    <div class="transaction-info">
                        <div class="transaction-type">${utils.capitalize(txn.transaction_type)}</div>
                        <div class="transaction-desc">${txn.description || 'No description'} | ${txn.full_name} (${txn.account_number})</div>
                    </div>
                    <div class="transaction-amount ${amountClass}">
                        ${amountPrefix}${utils.formatCurrency(txn.amount)}
                    </div>
                    <div class="transaction-time">${utils.formatDate(txn.created_at)}</div>
                `;
                txnContainer.appendChild(txnEl);
            });
        } else {
            txnContainer.innerHTML = '<p>No recent transactions.</p>';
        }
    }
}

// Load all customers
async function loadCustomers() {
    const response = await apiRequest('/employee/customers');

    if (!response.success || !response.data.success) {
        utils.showAlert('Failed to load customers', 'error');
        return;
    }

    const tbody = document.getElementById('customersTableBody');
    if (tbody) {
        tbody.innerHTML = '';
        if (response.data.customers && response.data.customers.length > 0) {
            response.data.customers.forEach(customer => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${customer.id}</td>
                    <td>${customer.username}</td>
                    <td>${customer.full_name}</td>
                    <td>${customer.email}</td>
                    <td>${customer.phone || '-'}</td>
                    <td>${customer.created_at ? utils.formatDate(customer.created_at) : '-'}</td>
                    <td>
                        <button class="btn btn-sm btn-secondary" onclick="viewCustomer(${customer.id})">View</button>
                        <button class="btn btn-sm btn-danger" onclick="deleteCustomer(${customer.id})">Delete</button>
                    </td>
                `;
                tbody.appendChild(row);
            });
        } else {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">No customers found</td></tr>';
        }
    }
}

// View customer details
async function viewCustomer(customerId) {
    const response = await apiRequest(`/employee/customers/${customerId}`);

    if (!response.success || !response.data.success) {
        utils.showAlert('Failed to load customer details', 'error');
        return;
    }

    const data = response.data;
    const modal = document.getElementById('customerModal');
    const modalBody = document.querySelector('.modal-content');

    if (modal && modalBody) {
        let accountsHtml = '';
        if (data.accounts && data.accounts.length > 0) {
            accountsHtml = data.accounts.map(acc => `
                <div style="padding: 0.5rem; background: #f8f9fa; border-radius: 5px; margin-bottom: 0.5rem;">
                    <strong>${acc.account_number}</strong> - ${utils.capitalize(acc.account_type)}
                    <div>Balance: ${utils.formatCurrency(acc.balance)} | Status: ${utils.capitalize(acc.status)}</div>
                </div>
            `).join('');
        } else {
            accountsHtml = '<p>No accounts found.</p>';
        }

        let loansHtml = '';
        if (data.loans && data.loans.length > 0) {
            loansHtml = data.loans.map(loan => `
                <div style="padding: 0.5rem; background: #f8f9fa; border-radius: 5px; margin-bottom: 0.5rem;">
                    <strong>${loan.loan_type}</strong> - ${utils.formatCurrency(loan.principal_amount)}
                    <div>Interest: ${loan.interest_rate}% | Status: ${utils.capitalize(loan.status)}</div>
                </div>
            `).join('');
        } else {
            loansHtml = '<p>No loans found.</p>';
        }

        let cardsHtml = '';
        if (data.cards && data.cards.length > 0) {
            cardsHtml = data.cards.map(card => `
                <div style="padding: 0.5rem; background: #f8f9fa; border-radius: 5px; margin-bottom: 0.5rem;">
                    <strong>${utils.maskCardNumber(card.card_number)}</strong> - ${utils.capitalize(card.card_type)}
                    <div>Expiry: ${card.expiry_date} | Status: ${utils.capitalize(card.status)}</div>
                </div>
            `).join('');
        } else {
            cardsHtml = '<p>No cards found.</p>';
        }

        modalBody.innerHTML = `
            <div class="modal-header">
                <h3>Customer Details - ${data.customer.full_name}</h3>
                <button class="modal-close" onclick="closeModal('customerModal')">&times;</button>
            </div>
            <div class="modal-body">
                <h4>Personal Information</h4>
                <p><strong>Username:</strong> ${data.customer.username}</p>
                <p><strong>Email:</strong> ${data.customer.email}</p>
                <p><strong>Phone:</strong> ${data.customer.phone || '-'}</p>
                <p><strong>Member Since:</strong> ${utils.formatDate(data.customer.created_at)}</p>
                ${data.profile ? `
                <p><strong>Address:</strong> ${data.profile.address || '-'}</p>
                <p><strong>Date of Birth:</strong> ${data.profile.date_of_birth || '-'}</p>
                <p><strong>ID Proof:</strong> ${data.profile.id_proof_type || '-'} - ${data.profile.id_proof_number || '-'}</p>
                ` : ''}
                <h4 style="margin-top: 1rem;">Accounts</h4>
                ${accountsHtml}
                <h4 style="margin-top: 1rem;">Loans</h4>
                ${loansHtml}
                <h4 style="margin-top: 1rem;">Cards</h4>
                ${cardsHtml}
            </div>
        `;
        modal.classList.add('show');
    }
}

// Delete customer
async function deleteCustomer(customerId) {
    if (!confirm('Are you sure you want to delete this customer? This action cannot be undone.')) {
        return;
    }

    const response = await apiRequest(`/employee/customers/${customerId}`, 'DELETE');

    if (response.success && response.data.success) {
        utils.showAlert('Customer deleted successfully', 'success');
        await loadCustomers();
    } else {
        utils.showAlert(response.data.message || 'Failed to delete customer', 'error');
    }
}

// Handle create customer form
async function handleCreateCustomer(e) {
    e.preventDefault();

    const username = document.getElementById('newUsername').value.trim();
    const password = document.getElementById('newPassword').value;
    const fullName = document.getElementById('newFullName').value.trim();
    const email = document.getElementById('newEmail').value.trim();
    const phone = document.getElementById('newPhone').value.trim();
    const address = document.getElementById('newAddress').value.trim();
    const dateOfBirth = document.getElementById('newDateOfBirth').value;
    const idProofType = document.getElementById('newIdProofType').value;
    const idProofNumber = document.getElementById('newIdProofNumber').value.trim();
    const accountType = document.getElementById('newAccountType').value;

    if (!username || !password || !fullName || !email) {
        utils.showAlert('Please fill in all required fields', 'error');
        return;
    }

    utils.showLoading(true, 'createCustomerBtn');

    const response = await apiRequest('/employee/customers', 'POST', {
        username,
        password,
        full_name: fullName,
        email,
        phone,
        address,
        date_of_birth: dateOfBirth,
        id_proof_type: idProofType,
        id_proof_number: idProofNumber,
        account_type: accountType
    });

    utils.showLoading(false, 'createCustomerBtn');

    if (response.success && response.data.success) {
        utils.showAlert('Customer created successfully!', 'success');
        document.getElementById('createCustomerForm').reset();
        setTimeout(() => {
            window.location.reload();
        }, 1500);
    } else {
        utils.showAlert(response.data.message || 'Failed to create customer', 'error');
    }
}

// Load all accounts
async function loadAccounts() {
    const response = await apiRequest('/employee/accounts');

    if (!response.success || !response.data.success) {
        utils.showAlert('Failed to load accounts', 'error');
        return;
    }

    const tbody = document.getElementById('accountsTableBody');
    if (tbody) {
        tbody.innerHTML = '';
        if (response.data.accounts && response.data.accounts.length > 0) {
            response.data.accounts.forEach(account => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${account.account_number}</td>
                    <td>${account.full_name}</td>
                    <td>${utils.capitalize(account.account_type)}</td>
                    <td>${utils.formatCurrency(account.balance)}</td>
                    <td><span class="account-status status-${account.status}">${utils.capitalize(account.status)}</span></td>
                    <td>${utils.formatDate(account.created_at)}</td>
                    <td>
                        <select onchange="updateAccountStatus(${account.id}, this.value)" class="form-group">
                            <option value="active" ${account.status === 'active' ? 'selected' : ''}>Active</option>
                            <option value="inactive" ${account.status === 'inactive' ? 'selected' : ''}>Inactive</option>
                            <option value="closed" ${account.status === 'closed' ? 'selected' : ''}>Closed</option>
                        </select>
                    </td>
                `;
                tbody.appendChild(row);
            });
        } else {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">No accounts found</td></tr>';
        }
    }
}

// Update account status
async function updateAccountStatus(accountId, status) {
    const response = await apiRequest(`/employee/accounts/${accountId}/status`, 'PUT', { status });

    if (response.success && response.data.success) {
        utils.showAlert('Account status updated', 'success');
    } else {
        utils.showAlert(response.data.message || 'Failed to update account status', 'error');
    }
}

// Load all transactions
async function loadTransactions() {
    const response = await apiRequest('/employee/transactions?limit=100');

    if (!response.success || !response.data.success) {
        utils.showAlert('Failed to load transactions', 'error');
        return;
    }

    const tbody = document.getElementById('transactionsTableBody');
    if (tbody) {
        tbody.innerHTML = '';
        if (response.data.transactions && response.data.transactions.length > 0) {
            response.data.transactions.forEach(txn => {
                const isDeposit = txn.transaction_type === 'deposit' || txn.transaction_type === 'transfer';
                const amountClass = isDeposit ? 'positive' : 'negative';
                const amountPrefix = isDeposit ? '+' : '-';

                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${utils.formatDate(txn.created_at)}</td>
                    <td>${utils.capitalize(txn.transaction_type)}</td>
                    <td>${txn.full_name}</td>
                    <td>${txn.account_number}</td>
                    <td class="${amountClass}">${amountPrefix}${utils.formatCurrency(txn.amount)}</td>
                    <td>${txn.description || '-'}</td>
                    <td>${utils.formatCurrency(txn.balance_after)}</td>
                `;
                tbody.appendChild(row);
            });
        } else {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">No transactions found</td></tr>';
        }
    }
}

// Load all loans
async function loadLoans() {
    const response = await apiRequest('/employee/loans');

    if (!response.success || !response.data.success) {
        utils.showAlert('Failed to load loans', 'error');
        return;
    }

    const tbody = document.getElementById('loansTableBody');
    if (tbody) {
        tbody.innerHTML = '';
        if (response.data.loans && response.data.loans.length > 0) {
            response.data.loans.forEach(loan => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${loan.loan_type}</td>
                    <td>${loan.full_name}</td>
                    <td>${loan.account_number || '-'}</td>
                    <td>${utils.formatCurrency(loan.principal_amount)}</td>
                    <td>${loan.interest_rate}%</td>
                    <td>${loan.term_months} months</td>
                    <td>${utils.formatCurrency(loan.remaining_balance)}</td>
                    <td>
                        <select onchange="updateLoanStatus(${loan.id}, this.value)" class="form-group">
                            <option value="pending" ${loan.status === 'pending' ? 'selected' : ''}>Pending</option>
                            <option value="approved" ${loan.status === 'approved' ? 'selected' : ''}>Approved</option>
                            <option value="rejected" ${loan.status === 'rejected' ? 'selected' : ''}>Rejected</option>
                            <option value="active" ${loan.status === 'active' ? 'selected' : ''}>Active</option>
                            <option value="paid" ${loan.status === 'paid' ? 'selected' : ''}>Paid</option>
                        </select>
                    </td>
                `;
                tbody.appendChild(row);
            });
        } else {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align: center;">No loans found</td></tr>';
        }
    }
}

// Update loan status
async function updateLoanStatus(loanId, status) {
    const response = await apiRequest(`/employee/loans/${loanId}/status`, 'PUT', { status });

    if (response.success && response.data.success) {
        utils.showAlert('Loan status updated', 'success');
    } else {
        utils.showAlert(response.data.message || 'Failed to update loan status', 'error');
    }
}

// Load all cards
async function loadCards() {
    const response = await apiRequest('/employee/cards');

    if (!response.success || !response.data.success) {
        utils.showAlert('Failed to load cards', 'error');
        return;
    }

    const tbody = document.getElementById('cardsTableBody');
    if (tbody) {
        tbody.innerHTML = '';
        if (response.data.cards && response.data.cards.length > 0) {
            response.data.cards.forEach(card => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${utils.maskCardNumber(card.card_number)}</td>
                    <td>${card.full_name}</td>
                    <td>${card.account_number}</td>
                    <td>${utils.capitalize(card.card_type)}</td>
                    <td>${card.expiry_date}</td>
                    <td>
                        <select onchange="updateCardStatus(${card.id}, this.value)" class="form-group">
                            <option value="active" ${card.status === 'active' ? 'selected' : ''}>Active</option>
                            <option value="inactive" ${card.status === 'inactive' ? 'selected' : ''}>Inactive</option>
                            <option value="blocked" ${card.status === 'blocked' ? 'selected' : ''}>Blocked</option>
                        </select>
                    </td>
                `;
                tbody.appendChild(row);
            });
        } else {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No cards found</td></tr>';
        }
    }
}

// Update card status
async function updateCardStatus(cardId, status) {
    const response = await apiRequest(`/employee/cards/${cardId}/status`, 'PUT', { status });

    if (response.success && response.data.success) {
        utils.showAlert('Card status updated', 'success');
    } else {
        utils.showAlert(response.data.message || 'Failed to update card status', 'error');
    }
}

// Close modal
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('show');
    }
}

// Initialize page based on current page
document.addEventListener('DOMContentLoaded', function() {
    const path = window.location.pathname;

    if (path.includes('/employee/dashboard')) {
        initEmployeeDashboard();
    } else if (path.includes('/employee/customers')) {
        requireAuth(['employee']).then(session => {
            if (session) {
                loadCustomers();
                const form = document.getElementById('createCustomerForm');
                if (form) form.addEventListener('submit', handleCreateCustomer);
            }
        });
    } else if (path.includes('/employee/accounts')) {
        requireAuth(['employee']).then(session => {
            if (session) {
                loadAccounts();
            }
        });
    } else if (path.includes('/employee/transactions')) {
        requireAuth(['employee']).then(session => {
            if (session) {
                loadTransactions();
            }
        });
    } else if (path.includes('/employee/loans')) {
        requireAuth(['employee']).then(session => {
            if (session) {
                loadLoans();
            }
        });
    } else if (path.includes('/employee/cards')) {
        requireAuth(['employee']).then(session => {
            if (session) {
                loadCards();
            }
        });
    }
});
