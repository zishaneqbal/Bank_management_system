/* ========================================
   Bank Management System - Customer Portal JS
   ======================================== */

// Initialize customer dashboard
async function initCustomerDashboard() {
    const session = await requireAuth(['customer']);
    if (!session) return;

    // Update user info in header
    const userNameEl = document.querySelector('.user-info .name');
    if (userNameEl) {
        userNameEl.textContent = session.full_name || session.username;
    }

    // Load dashboard data
    await loadDashboardData();
}

// Load dashboard data
async function loadDashboardData() {
    const response = await apiRequest('/customer/dashboard');

    if (!response.success || !response.data.success) {
        utils.showAlert('Failed to load dashboard data', 'error');
        return;
    }

    const data = response.data;

    // Update user info
    const userNameEl = document.querySelector('.user-info .name');
    if (userNameEl && data.user) {
        userNameEl.textContent = data.user.full_name;
    }

    // Render accounts
    const accountsContainer = document.getElementById('accountsContainer');
    if (accountsContainer) {
        accountsContainer.innerHTML = '';
        if (data.accounts && data.accounts.length > 0) {
            data.accounts.forEach(account => {
                const accountEl = document.createElement('div');
                accountEl.className = 'account-card';
                accountEl.innerHTML = `
                    <div class="account-type">${utils.capitalize(account.account_type)} Account</div>
                    <div class="account-number">Account: ${account.account_number}</div>
                    <div class="account-balance">${utils.formatCurrency(account.balance)}</div>
                    <div>
                        <span class="account-status status-${account.status}">${utils.capitalize(account.status)}</span>
                    </div>
                `;
                accountsContainer.appendChild(accountEl);
            });
        } else {
            accountsContainer.innerHTML = '<p>No accounts found.</p>';
        }
    }

    // Render recent transactions
    const txnContainer = document.getElementById('recentTransactions');
    if (txnContainer) {
        txnContainer.innerHTML = '';
        if (data.recentTransactions && data.recentTransactions.length > 0) {
            data.recentTransactions.forEach(txn => {
                const isDeposit = txn.transaction_type === 'deposit' || txn.transaction_type === 'transfer';
                const isWithdrawal = txn.transaction_type === 'withdrawal';
                const amountClass = isDeposit ? 'positive' : 'negative';
                const amountPrefix = isDeposit ? '+' : '-';

                const txnEl = document.createElement('div');
                txnEl.className = 'transaction-item';
                txnEl.innerHTML = `
                    <div class="transaction-info">
                        <div class="transaction-type">${utils.capitalize(txn.transaction_type)}</div>
                        <div class="transaction-desc">${txn.description || 'No description'}</div>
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

    // Render cards
    const cardsContainer = document.getElementById('cardsContainer');
    if (cardsContainer) {
        cardsContainer.innerHTML = '';
        if (data.cards && data.cards.length > 0) {
            data.cards.forEach(card => {
                const cardEl = document.createElement('div');
                cardEl.className = 'card';
                cardEl.innerHTML = `
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <strong>${utils.capitalize(card.card_type)} Card</strong>
                            <div>${utils.maskCardNumber(card.card_number)}</div>
                            <div style="font-size: 0.8rem; color: #888;">Expiry: ${card.expiry_date}</div>
                        </div>
                        <span class="account-status status-${card.status}">${utils.capitalize(card.status)}</span>
                    </div>
                `;
                cardsContainer.appendChild(cardEl);
            });
        } else {
            cardsContainer.innerHTML = '<p>No cards found.</p>';
        }
    }

    // Render loans
    const loansContainer = document.getElementById('loansContainer');
    if (loansContainer) {
        loansContainer.innerHTML = '';
        if (data.loans && data.loans.length > 0) {
            data.loans.forEach(loan => {
                const loanEl = document.createElement('div');
                loanEl.className = 'card';
                loanEl.innerHTML = `
                    <div style="display: flex; justify-content: space-between;">
                        <div>
                            <strong>${loan.loan_type} Loan</strong>
                            <div>Principal: ${utils.formatCurrency(loan.principal_amount)}</div>
                            <div>Interest: ${loan.interest_rate}% | Term: ${loan.term_months} months</div>
                        </div>
                        <div style="text-align: right;">
                            <div>Balance: ${utils.formatCurrency(loan.remaining_balance)}</div>
                            <span class="account-status status-${loan.status}">${utils.capitalize(loan.status)}</span>
                        </div>
                    </div>
                `;
                loansContainer.appendChild(loanEl);
            });
        } else {
            loansContainer.innerHTML = '<p>No loans found.</p>';
        }
    }
}

// Load accounts for transfer form
async function loadTransferAccounts() {
    const response = await apiRequest('/customer/accounts');

    if (!response.success || !response.data.success) {
        utils.showAlert('Failed to load accounts', 'error');
        return;
    }

    const fromAccountSelect = document.getElementById('fromAccount');
    if (fromAccountSelect) {
        fromAccountSelect.innerHTML = '<option value="">Select Account</option>';
        response.data.accounts.forEach(account => {
            if (account.status === 'active') {
                const option = document.createElement('option');
                option.value = account.id;
                option.textContent = `${account.account_number} (${utils.capitalize(account.account_type)} - ${utils.formatCurrency(account.balance)})`;
                fromAccountSelect.appendChild(option);
            }
        });
    }
}

// Handle fund transfer
async function handleTransfer(e) {
    e.preventDefault();

    const fromAccountId = document.getElementById('fromAccount').value;
    const toAccountNumber = document.getElementById('toAccountNumber').value.trim();
    const amount = document.getElementById('transferAmount').value;
    const description = document.getElementById('transferDescription').value.trim();

    if (!fromAccountId || !toAccountNumber || !amount || amount <= 0) {
        utils.showAlert('Please fill in all required fields', 'error');
        return;
    }

    utils.showLoading(true, 'transferBtn');

    const response = await apiRequest('/customer/transfer', 'POST', {
        from_account_id: fromAccountId,
        to_account_number: toAccountNumber,
        amount: parseFloat(amount),
        description: description
    });

    utils.showLoading(false, 'transferBtn');

    if (response.success && response.data.success) {
        utils.showAlert('Transfer successful!', 'success');
        document.getElementById('transferForm').reset();
        setTimeout(() => {
            window.location.href = '/customer/dashboard';
        }, 1500);
    } else {
        utils.showAlert(response.data.message || 'Transfer failed', 'error');
    }
}

// Handle deposit
async function handleDeposit(e) {
    e.preventDefault();

    const accountId = document.getElementById('depositAccount').value;
    const amount = document.getElementById('depositAmount').value;
    const description = document.getElementById('depositDescription').value.trim();

    if (!accountId || !amount || amount <= 0) {
        utils.showAlert('Please fill in all required fields', 'error');
        return;
    }

    utils.showLoading(true, 'depositBtn');

    const response = await apiRequest('/customer/deposit', 'POST', {
        account_id: accountId,
        amount: parseFloat(amount),
        description: description
    });

    utils.showLoading(false, 'depositBtn');

    if (response.success && response.data.success) {
        utils.showAlert('Deposit successful!', 'success');
        document.getElementById('depositForm').reset();
        setTimeout(() => {
            window.location.href = '/customer/dashboard';
        }, 1500);
    } else {
        utils.showAlert(response.data.message || 'Deposit failed', 'error');
    }
}

// Handle withdrawal
async function handleWithdraw(e) {
    e.preventDefault();

    const accountId = document.getElementById('withdrawAccount').value;
    const amount = document.getElementById('withdrawAmount').value;
    const description = document.getElementById('withdrawDescription').value.trim();

    if (!accountId || !amount || amount <= 0) {
        utils.showAlert('Please fill in all required fields', 'error');
        return;
    }

    utils.showLoading(true, 'withdrawBtn');

    const response = await apiRequest('/customer/withdraw', 'POST', {
        account_id: accountId,
        amount: parseFloat(amount),
        description: description
    });

    utils.showLoading(false, 'withdrawBtn');

    if (response.success && response.data.success) {
        utils.showAlert('Withdrawal successful!', 'success');
        document.getElementById('withdrawForm').reset();
        setTimeout(() => {
            window.location.href = '/customer/dashboard';
        }, 1500);
    } else {
        utils.showAlert(response.data.message || 'Withdrawal failed', 'error');
    }
}

// Load accounts for deposit/withdraw forms
async function loadAccountSelects() {
    const response = await apiRequest('/customer/accounts');

    if (!response.success || !response.data.success) {
        return;
    }

    const depositSelect = document.getElementById('depositAccount');
    const withdrawSelect = document.getElementById('withdrawAccount');

    const options = response.data.accounts
        .filter(acc => acc.status === 'active')
        .map(acc => `<option value="${acc.id}">${acc.account_number} (${utils.capitalize(acc.account_type)} - ${utils.formatCurrency(acc.balance)})</option>`)
        .join('');

    if (depositSelect) {
        depositSelect.innerHTML = '<option value="">Select Account</option>' + options;
    }
    if (withdrawSelect) {
        withdrawSelect.innerHTML = '<option value="">Select Account</option>' + options;
    }
}

// Load transaction history
async function loadTransactionHistory() {
    const response = await apiRequest('/customer/transactions?limit=100');

    if (!response.success || !response.data.success) {
        utils.showAlert('Failed to load transaction history', 'error');
        return;
    }

    const tbody = document.getElementById('transactionTableBody');
    if (tbody) {
        tbody.innerHTML = '';
        if (response.data.transactions && response.data.transactions.length > 0) {
            response.data.transactions.forEach(txn => {
                const isDeposit = txn.transaction_type === 'deposit' || txn.transaction_type === 'transfer';
                const isWithdrawal = txn.transaction_type === 'withdrawal';
                const amountClass = isDeposit ? 'positive' : 'negative';
                const amountPrefix = isDeposit ? '+' : '-';

                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${utils.formatDate(txn.created_at)}</td>
                    <td>${utils.capitalize(txn.transaction_type)}</td>
                    <td>${txn.description || '-'}</td>
                    <td>${txn.related_account || '-'}</td>
                    <td class="${amountClass}">${amountPrefix}${utils.formatCurrency(txn.amount)}</td>
                    <td>${utils.formatCurrency(txn.balance_after)}</td>
                `;
                tbody.appendChild(row);
            });
        } else {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No transactions found</td></tr>';
        }
    }
}

// Load accounts for accounts page
async function loadAccountsPage() {
    const response = await apiRequest('/customer/accounts');

    if (!response.success || !response.data.success) {
        utils.showAlert('Failed to load accounts', 'error');
        return;
    }

    const container = document.getElementById('accountsList');
    if (container) {
        container.innerHTML = '';
        if (response.data.accounts && response.data.accounts.length > 0) {
            response.data.accounts.forEach(account => {
                const accountEl = document.createElement('div');
                accountEl.className = 'account-card';
                accountEl.innerHTML = `
                    <div class="account-type">${utils.capitalize(account.account_type)} Account</div>
                    <div class="account-number">Account: ${account.account_number}</div>
                    <div class="account-balance">${utils.formatCurrency(account.balance)}</div>
                    <div>
                        <span class="account-status status-${account.status}">${utils.capitalize(account.status)}</span>
                    </div>
                    <div style="margin-top: 1rem;">
                        <button class="btn btn-sm btn-secondary" onclick="viewAccountDetails(${account.id})">View Details</button>
                    </div>
                `;
                container.appendChild(accountEl);
            });
        } else {
            container.innerHTML = '<p>No accounts found.</p>';
        }
    }
}

// View account details
async function viewAccountDetails(accountId) {
    const response = await apiRequest(`/customer/accounts/${accountId}`);

    if (!response.success || !response.data.success) {
        utils.showAlert('Failed to load account details', 'error');
        return;
    }

    const account = response.data.account;
    const modal = document.getElementById('accountModal');
    const modalBody = document.querySelector('.modal-content');

    if (modal && modalBody) {
        modalBody.innerHTML = `
            <div class="modal-header">
                <h3>Account Details</h3>
                <button class="modal-close" onclick="closeModal('accountModal')">&times;</button>
            </div>
            <div class="modal-body">
                <p><strong>Account Number:</strong> ${account.account_number}</p>
                <p><strong>Account Type:</strong> ${utils.capitalize(account.account_type)}</p>
                <p><strong>Balance:</strong> ${utils.formatCurrency(account.balance)}</p>
                <p><strong>Status:</strong> <span class="account-status status-${account.status}">${utils.capitalize(account.status)}</span></p>
                <p><strong>Created:</strong> ${utils.formatDate(account.created_at)}</p>
            </div>
        `;
        modal.classList.add('show');
    }
}

// Close modal
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('show');
    }
}

// Load cards page
async function loadCardsPage() {
    const response = await apiRequest('/customer/cards');

    if (!response.success || !response.data.success) {
        utils.showAlert('Failed to load cards', 'error');
        return;
    }

    const container = document.getElementById('cardsList');
    if (container) {
        container.innerHTML = '';
        if (response.data.cards && response.data.cards.length > 0) {
            response.data.cards.forEach(card => {
                const cardEl = document.createElement('div');
                cardEl.className = 'card';
                cardEl.innerHTML = `
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <strong>${utils.capitalize(card.card_type)} Card</strong>
                            <div>${utils.maskCardNumber(card.card_number)}</div>
                            <div style="font-size: 0.8rem; color: #888;">Expiry: ${card.expiry_date}</div>
                        </div>
                        <span class="account-status status-${card.status}">${utils.capitalize(card.status)}</span>
                    </div>
                `;
                container.appendChild(cardEl);
            });
        } else {
            container.innerHTML = '<p>No cards found. Request one below.</p>';
        }
    }
}

// Load accounts for card request
async function loadCardRequestAccounts() {
    const response = await apiRequest('/customer/accounts');

    if (!response.success || !response.data.success) {
        return;
    }

    const select = document.getElementById('cardAccount');
    if (select) {
        select.innerHTML = '<option value="">Select Account</option>';
        response.data.accounts
            .filter(acc => acc.status === 'active')
            .forEach(account => {
                const option = document.createElement('option');
                option.value = account.id;
                option.textContent = `${account.account_number} (${utils.capitalize(account.account_type)})`;
                select.appendChild(option);
            });
    }
}

// Handle card request
async function handleCardRequest(e) {
    e.preventDefault();

    const accountId = document.getElementById('cardAccount').value;
    const cardType = document.getElementById('cardType').value;

    if (!accountId || !cardType) {
        utils.showAlert('Please select an account and card type', 'error');
        return;
    }

    utils.showLoading(true, 'cardRequestBtn');

    const response = await apiRequest('/customer/card/request', 'POST', {
        account_id: accountId,
        card_type: cardType
    });

    utils.showLoading(false, 'cardRequestBtn');

    if (response.success && response.data.success) {
        utils.showAlert('Card request submitted successfully!', 'success');
        document.getElementById('cardRequestForm').reset();
        setTimeout(() => {
            window.location.reload();
        }, 1500);
    } else {
        utils.showAlert(response.data.message || 'Card request failed', 'error');
    }
}

// Load loans page
async function loadLoansPage() {
    const response = await apiRequest('/customer/dashboard');

    if (!response.success || !response.data.success) {
        return;
    }

    const container = document.getElementById('loansList');
    if (container) {
        container.innerHTML = '';
        if (response.data.loans && response.data.loans.length > 0) {
            response.data.loans.forEach(loan => {
                const loanEl = document.createElement('div');
                loanEl.className = 'card';
                loanEl.innerHTML = `
                    <div style="display: flex; justify-content: space-between;">
                        <div>
                            <strong>${loan.loan_type} Loan</strong>
                            <div>Principal: ${utils.formatCurrency(loan.principal_amount)}</div>
                            <div>Interest: ${loan.interest_rate}% | Term: ${loan.term_months} months</div>
                        </div>
                        <div style="text-align: right;">
                            <div>Balance: ${utils.formatCurrency(loan.remaining_balance)}</div>
                            <span class="account-status status-${loan.status}">${utils.capitalize(loan.status)}</span>
                        </div>
                    </div>
                `;
                container.appendChild(loanEl);
            });
        } else {
            container.innerHTML = '<p>No loans found.</p>';
        }
    }
}

// Load accounts for loan application
async function loadLoanApplicationAccounts() {
    const response = await apiRequest('/customer/accounts');

    if (!response.success || !response.data.success) {
        return;
    }

    const select = document.getElementById('loanAccount');
    if (select) {
        select.innerHTML = '<option value="">Select Account</option>';
        response.data.accounts
            .filter(acc => acc.status === 'active')
            .forEach(account => {
                const option = document.createElement('option');
                option.value = account.id;
                option.textContent = `${account.account_number} (${utils.capitalize(account.account_type)})`;
                select.appendChild(option);
            });
    }
}

// Handle loan application
async function handleLoanApplication(e) {
    e.preventDefault();

    const accountId = document.getElementById('loanAccount').value;
    const loanType = document.getElementById('loanType').value;
    const principalAmount = document.getElementById('loanAmount').value;
    const interestRate = document.getElementById('loanInterestRate').value;
    const termMonths = document.getElementById('loanTerm').value;

    if (!accountId || !loanType || !principalAmount || !interestRate || !termMonths) {
        utils.showAlert('Please fill in all required fields', 'error');
        return;
    }

    utils.showLoading(true, 'loanApplyBtn');

    const response = await apiRequest('/customer/loan/apply', 'POST', {
        account_id: accountId,
        loan_type: loanType,
        principal_amount: parseFloat(principalAmount),
        interest_rate: parseFloat(interestRate),
        term_months: parseInt(termMonths)
    });

    utils.showLoading(false, 'loanApplyBtn');

    if (response.success && response.data.success) {
        utils.showAlert('Loan application submitted successfully!', 'success');
        document.getElementById('loanApplicationForm').reset();
        setTimeout(() => {
            window.location.reload();
        }, 1500);
    } else {
        utils.showAlert(response.data.message || 'Loan application failed', 'error');
    }
}

// Initialize page based on current page
document.addEventListener('DOMContentLoaded', function() {
    const path = window.location.pathname;

    if (path.includes('/customer/dashboard')) {
        initCustomerDashboard();
    } else if (path.includes('/customer/transfer')) {
        requireAuth(['customer']).then(session => {
            if (session) {
                loadTransferAccounts();
                const form = document.getElementById('transferForm');
                if (form) form.addEventListener('submit', handleTransfer);
            }
        });
    } else if (path.includes('/customer/history')) {
        requireAuth(['customer']).then(session => {
            if (session) {
                loadTransactionHistory();
            }
        });
    } else if (path.includes('/customer/accounts')) {
        requireAuth(['customer']).then(session => {
            if (session) {
                loadAccountsPage();
            }
        });
    } else if (path.includes('/customer/cards')) {
        requireAuth(['customer']).then(session => {
            if (session) {
                loadCardsPage();
                loadCardRequestAccounts();
                const form = document.getElementById('cardRequestForm');
                if (form) form.addEventListener('submit', handleCardRequest);
            }
        });
    } else if (path.includes('/customer/loans')) {
        requireAuth(['customer']).then(session => {
            if (session) {
                loadLoansPage();
                loadLoanApplicationAccounts();
                const form = document.getElementById('loanApplicationForm');
                if (form) form.addEventListener('submit', handleLoanApplication);
            }
        });
    }
});
