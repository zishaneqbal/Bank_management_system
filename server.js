const express = require('express');
const session = require('express-session');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const path = require('path');
const db = require('./db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
    origin: true,
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Session configuration
app.use(session({
    secret: process.env.SESSION_SECRET || 'bank_management_secret_key_2024',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false,
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
}));

// Helper function to generate account number
function generateAccountNumber() {
    const prefix = '100001';
    const random = Math.floor(1000 + Math.random() * 9000);
    return prefix + random;
}

// Helper function to generate card number
function generateCardNumber() {
    let card = '';
    for (let i = 0; i < 16; i++) {
        card += Math.floor(Math.random() * 10);
    }
    return card;
}

// Helper function to generate CVV
function generateCVV() {
    return Math.floor(100 + Math.random() * 900).toString();
}

// Helper function to generate expiry date (3 years from now)
function generateExpiryDate() {
    const now = new Date();
    const year = now.getFullYear() + 3;
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}-01`;
}

// ============================================
// AUTHENTICATION ROUTES
// ============================================

// Login route
app.post('/api/login', async (req, res) => {
    try {
        const { username, password, role } = req.body;

        if (!username || !password || !role) {
            return res.status(400).json({ success: false, message: 'All fields are required' });
        }

        const [rows] = await db.query(
            'SELECT * FROM users WHERE username = ? AND role = ?',
            [username, role]
        );

        if (rows.length === 0) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        const user = rows[0];
        const validPassword = await bcrypt.compare(password, user.password);

        if (!validPassword) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        req.session.userId = user.id;
        req.session.role = user.role;
        req.session.username = user.username;

        res.json({
            success: true,
            message: 'Login successful',
            user: {
                id: user.id,
                username: user.username,
                role: user.role,
                full_name: user.full_name,
                email: user.email,
                phone: user.phone
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Register new customer
app.post('/api/register', async (req, res) => {
    try {
        const { username, password, full_name, email, phone, address, date_of_birth, id_proof_type, id_proof_number } = req.body;

        if (!username || !password || !full_name || !email) {
            return res.status(400).json({ success: false, message: 'Required fields missing' });
        }

        // Check if username or email already exists
        const [existing] = await db.query(
            'SELECT id FROM users WHERE username = ? OR email = ?',
            [username, email]
        );

        if (existing.length > 0) {
            return res.status(409).json({ success: false, message: 'Username or email already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert user
        const [result] = await db.query(
            'INSERT INTO users (username, password, role, full_name, email, phone) VALUES (?, ?, ?, ?, ?, ?)',
            [username, hashedPassword, 'customer', full_name, email, phone]
        );

        const userId = result.insertId;

        // Insert customer profile
        await db.query(
            'INSERT INTO customer_profiles (user_id, address, date_of_birth, id_proof_type, id_proof_number) VALUES (?, ?, ?, ?, ?)',
            [userId, address, date_of_birth, id_proof_type, id_proof_number]
        );

        // Create default savings account
        const accountNumber = generateAccountNumber();
        await db.query(
            'INSERT INTO accounts (account_number, user_id, account_type, balance, status) VALUES (?, ?, ?, ?, ?)',
            [accountNumber, userId, 'savings', 0.00, 'active']
        );

        res.status(201).json({
            success: true,
            message: 'Registration successful',
            user: { id: userId, username, full_name, email, role: 'customer' }
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Logout route
app.post('/api/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Logout failed' });
        }
        res.clearCookie('connect.sid');
        res.json({ success: true, message: 'Logged out successfully' });
    });
});

// Check session
app.get('/api/session', (req, res) => {
    if (req.session.userId) {
        res.json({
            authenticated: true,
            userId: req.session.userId,
            role: req.session.role,
            username: req.session.username
        });
    } else {
        res.json({ authenticated: false });
    }
});

// ============================================
// CUSTOMER API ROUTES
// ============================================

// Get customer dashboard data
app.get('/api/customer/dashboard', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'customer') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const userId = req.session.userId;

        // Get user info
        const [userRows] = await db.query(
            'SELECT id, username, full_name, email, phone, created_at FROM users WHERE id = ?',
            [userId]
        );

        // Get customer profile
        const [profileRows] = await db.query(
            'SELECT * FROM customer_profiles WHERE user_id = ?',
            [userId]
        );

        // Get all accounts
        const [accountRows] = await db.query(
            'SELECT id, account_number, account_type, balance, status, created_at FROM accounts WHERE user_id = ?',
            [userId]
        );

        // Get recent transactions (last 5)
        const [transactionRows] = await db.query(
            `SELECT t.id, t.transaction_type, t.amount, t.description, t.balance_after, t.created_at,
                    a.account_number as related_account
             FROM transactions t
             LEFT JOIN accounts a ON t.related_account_id = a.id
             WHERE t.account_id IN (SELECT id FROM accounts WHERE user_id = ?)
             ORDER BY t.created_at DESC LIMIT 5`,
            [userId]
        );

        // Get cards
        const [cardRows] = await db.query(
            'SELECT id, card_number, card_type, expiry_date, status FROM cards WHERE user_id = ?',
            [userId]
        );

        // Get loans
        const [loanRows] = await db.query(
            'SELECT id, loan_type, principal_amount, interest_rate, term_months, remaining_balance, status, created_at FROM loans WHERE user_id = ?',
            [userId]
        );

        res.json({
            success: true,
            user: userRows[0],
            profile: profileRows[0] || null,
            accounts: accountRows,
            recentTransactions: transactionRows,
            cards: cardRows,
            loans: loanRows
        });
    } catch (error) {
        console.error('Dashboard error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Get all accounts for customer
app.get('/api/customer/accounts', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'customer') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const [rows] = await db.query(
            'SELECT id, account_number, account_type, balance, status, created_at FROM accounts WHERE user_id = ?',
            [req.session.userId]
        );

        res.json({ success: true, accounts: rows });
    } catch (error) {
        console.error('Get accounts error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Get account details
app.get('/api/customer/accounts/:accountId', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'customer') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const [rows] = await db.query(
            'SELECT id, account_number, account_type, balance, status, created_at FROM accounts WHERE id = ? AND user_id = ?',
            [req.params.accountId, req.session.userId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Account not found' });
        }

        res.json({ success: true, account: rows[0] });
    } catch (error) {
        console.error('Get account error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Fund transfer
app.post('/api/customer/transfer', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'customer') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const { from_account_id, to_account_number, amount, description } = req.body;

        if (!from_account_id || !to_account_number || !amount || amount <= 0) {
            return res.status(400).json({ success: false, message: 'Invalid transfer details' });
        }

        const transferAmount = parseFloat(amount);

        // Start transaction
        await db.query('START TRANSACTION');

        try {
            // Get source account
            const [sourceRows] = await db.query(
                'SELECT id, account_number, balance FROM accounts WHERE id = ? AND user_id = ? FOR UPDATE',
                [from_account_id, req.session.userId]
            );

            if (sourceRows.length === 0) {
                await db.query('ROLLBACK');
                return res.status(404).json({ success: false, message: 'Source account not found' });
            }

            const sourceAccount = sourceRows[0];

            if (parseFloat(sourceAccount.balance) < transferAmount) {
                await db.query('ROLLBACK');
                return res.status(400).json({ success: false, message: 'Insufficient balance' });
            }

            // Get destination account
            const [destRows] = await db.query(
                'SELECT id, account_number, balance FROM accounts WHERE account_number = ? FOR UPDATE',
                [to_account_number]
            );

            if (destRows.length === 0) {
                await db.query('ROLLBACK');
                return res.status(404).json({ success: false, message: 'Destination account not found' });
            }

            const destAccount = destRows[0];

            if (sourceAccount.id === destAccount.id) {
                await db.query('ROLLBACK');
                return res.status(400).json({ success: false, message: 'Cannot transfer to the same account' });
            }

            // Deduct from source
            const newSourceBalance = parseFloat(sourceAccount.balance) - transferAmount;
            await db.query(
                'UPDATE accounts SET balance = ? WHERE id = ?',
                [newSourceBalance, sourceAccount.id]
            );

            // Add to destination
            const newDestBalance = parseFloat(destAccount.balance) + transferAmount;
            await db.query(
                'UPDATE accounts SET balance = ? WHERE id = ?',
                [newDestBalance, destAccount.id]
            );

            // Record transaction for source (withdrawal/transfer out)
            await db.query(
                'INSERT INTO transactions (account_id, transaction_type, amount, description, balance_after, related_account_id) VALUES (?, ?, ?, ?, ?, ?)',
                [sourceAccount.id, 'transfer', transferAmount, description || `Transfer to ${to_account_number}`, newSourceBalance, destAccount.id]
            );

            // Record transaction for destination (deposit/transfer in)
            await db.query(
                'INSERT INTO transactions (account_id, transaction_type, amount, description, balance_after, related_account_id) VALUES (?, ?, ?, ?, ?, ?)',
                [destAccount.id, 'transfer', transferAmount, description || `Transfer from ${sourceAccount.account_number}`, newDestBalance, sourceAccount.id]
            );

            await db.query('COMMIT');

            res.json({
                success: true,
                message: 'Transfer successful',
                transaction: {
                    from_account: sourceAccount.account_number,
                    to_account: to_account_number,
                    amount: transferAmount,
                    new_balance: newSourceBalance
                }
            });
        } catch (error) {
            await db.query('ROLLBACK');
            throw error;
        }
    } catch (error) {
        console.error('Transfer error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Deposit
app.post('/api/customer/deposit', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'customer') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const { account_id, amount, description } = req.body;

        if (!account_id || !amount || amount <= 0) {
            return res.status(400).json({ success: false, message: 'Invalid deposit details' });
        }

        const depositAmount = parseFloat(amount);

        await db.query('START TRANSACTION');

        try {
            const [rows] = await db.query(
                'SELECT id, account_number, balance FROM accounts WHERE id = ? AND user_id = ? FOR UPDATE',
                [account_id, req.session.userId]
            );

            if (rows.length === 0) {
                await db.query('ROLLBACK');
                return res.status(404).json({ success: false, message: 'Account not found' });
            }

            const account = rows[0];
            const newBalance = parseFloat(account.balance) + depositAmount;

            await db.query('UPDATE accounts SET balance = ? WHERE id = ?', [newBalance, account.id]);

            await db.query(
                'INSERT INTO transactions (account_id, transaction_type, amount, description, balance_after) VALUES (?, ?, ?, ?, ?)',
                [account.id, 'deposit', depositAmount, description || 'Deposit', newBalance]
            );

            await db.query('COMMIT');

            res.json({
                success: true,
                message: 'Deposit successful',
                new_balance: newBalance
            });
        } catch (error) {
            await db.query('ROLLBACK');
            throw error;
        }
    } catch (error) {
        console.error('Deposit error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Withdrawal
app.post('/api/customer/withdraw', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'customer') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const { account_id, amount, description } = req.body;

        if (!account_id || !amount || amount <= 0) {
            return res.status(400).json({ success: false, message: 'Invalid withdrawal details' });
        }

        const withdrawAmount = parseFloat(amount);

        await db.query('START TRANSACTION');

        try {
            const [rows] = await db.query(
                'SELECT id, account_number, balance FROM accounts WHERE id = ? AND user_id = ? FOR UPDATE',
                [account_id, req.session.userId]
            );

            if (rows.length === 0) {
                await db.query('ROLLBACK');
                return res.status(404).json({ success: false, message: 'Account not found' });
            }

            const account = rows[0];

            if (parseFloat(account.balance) < withdrawAmount) {
                await db.query('ROLLBACK');
                return res.status(400).json({ success: false, message: 'Insufficient balance' });
            }

            const newBalance = parseFloat(account.balance) - withdrawAmount;

            await db.query('UPDATE accounts SET balance = ? WHERE id = ?', [newBalance, account.id]);

            await db.query(
                'INSERT INTO transactions (account_id, transaction_type, amount, description, balance_after) VALUES (?, ?, ?, ?, ?)',
                [account.id, 'withdrawal', withdrawAmount, description || 'Withdrawal', newBalance]
            );

            await db.query('COMMIT');

            res.json({
                success: true,
                message: 'Withdrawal successful',
                new_balance: newBalance
            });
        } catch (error) {
            await db.query('ROLLBACK');
            throw error;
        }
    } catch (error) {
        console.error('Withdrawal error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Get transaction history
app.get('/api/customer/transactions', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'customer') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const { account_id, limit = 50, offset = 0 } = req.query;

        let query = `
            SELECT t.id, t.transaction_type, t.amount, t.description, t.balance_after, t.created_at,
                   a.account_number as related_account
            FROM transactions t
            LEFT JOIN accounts a ON t.related_account_id = a.id
            WHERE t.account_id IN (SELECT id FROM accounts WHERE user_id = ?)
        `;
        let params = [req.session.userId];

        if (account_id) {
            query += ' AND t.account_id = ?';
            params.push(account_id);
        }

        query += ' ORDER BY t.created_at DESC LIMIT ? OFFSET ?';
        params.push(parseInt(limit), parseInt(offset));

        const [rows] = await db.query(query, params);

        res.json({ success: true, transactions: rows });
    } catch (error) {
        console.error('Transaction history error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Apply for loan
app.post('/api/customer/loan/apply', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'customer') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const { account_id, loan_type, principal_amount, interest_rate, term_months } = req.body;

        if (!account_id || !loan_type || !principal_amount || !interest_rate || !term_months) {
            return res.status(400).json({ success: false, message: 'All fields are required' });
        }

        const [result] = await db.query(
            'INSERT INTO loans (user_id, account_id, loan_type, principal_amount, interest_rate, term_months, remaining_balance, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [req.session.userId, account_id, loan_type, principal_amount, interest_rate, term_months, principal_amount, 'pending']
        );

        res.status(201).json({
            success: true,
            message: 'Loan application submitted successfully',
            loan_id: result.insertId
        });
    } catch (error) {
        console.error('Loan application error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Get customer cards
app.get('/api/customer/cards', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'customer') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const [rows] = await db.query(
            'SELECT id, card_number, card_type, expiry_date, status, created_at FROM cards WHERE user_id = ?',
            [req.session.userId]
        );

        res.json({ success: true, cards: rows });
    } catch (error) {
        console.error('Get cards error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Request new card
app.post('/api/customer/card/request', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'customer') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const { account_id, card_type } = req.body;

        if (!account_id || !card_type) {
            return res.status(400).json({ success: false, message: 'Account and card type are required' });
        }

        // Verify account belongs to user
        const [accountRows] = await db.query(
            'SELECT id FROM accounts WHERE id = ? AND user_id = ?',
            [account_id, req.session.userId]
        );

        if (accountRows.length === 0) {
            return res.status(404).json({ success: false, message: 'Account not found' });
        }

        const cardNumber = generateCardNumber();
        const cvv = generateCVV();
        const expiry = generateExpiryDate();

        const [result] = await db.query(
            'INSERT INTO cards (user_id, account_id, card_number, card_type, expiry_date, cvv, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [req.session.userId, account_id, cardNumber, card_type, expiry, cvv, 'active']
        );

        res.status(201).json({
            success: true,
            message: 'Card request submitted successfully',
            card: {
                id: result.insertId,
                card_number: cardNumber,
                card_type: card_type,
                expiry_date: expiry,
                status: 'active'
            }
        });
    } catch (error) {
        console.error('Card request error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ============================================
// EMPLOYEE API ROUTES
// ============================================

// Get employee dashboard data
app.get('/api/employee/dashboard', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'employee') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const userId = req.session.userId;

        // Get employee profile
        const [profileRows] = await db.query(
            `SELECT u.full_name, u.email, u.phone, ep.employee_id, ep.department, ep.position, ep.hire_date
             FROM users u
             JOIN employee_profiles ep ON u.id = ep.user_id
             WHERE u.id = ?`,
            [userId]
        );

        // Get statistics
        const [stats] = await db.query(
            `SELECT 
                (SELECT COUNT(*) FROM users WHERE role = 'customer') as total_customers,
                (SELECT COUNT(*) FROM accounts) as total_accounts,
                (SELECT COUNT(*) FROM transactions) as total_transactions,
                (SELECT COUNT(*) FROM loans WHERE status = 'pending') as pending_loans,
                (SELECT COALESCE(SUM(balance), 0) FROM accounts) as total_balance
            `
        );

        // Get recent transactions
        const [recentTxns] = await db.query(
            `SELECT t.id, t.transaction_type, t.amount, t.description, t.created_at,
                    a.account_number, u.full_name
             FROM transactions t
             JOIN accounts a ON t.account_id = a.id
             JOIN users u ON a.user_id = u.id
             ORDER BY t.created_at DESC LIMIT 10`
        );

        res.json({
            success: true,
            profile: profileRows[0],
            stats: stats[0],
            recentTransactions: recentTxns
        });
    } catch (error) {
        console.error('Employee dashboard error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Get all customers (CRUD - Read)
app.get('/api/employee/customers', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'employee') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const [rows] = await db.query(
            `SELECT u.id, u.username, u.full_name, u.email, u.phone, u.created_at,
                    cp.address, cp.date_of_birth, cp.id_proof_type, cp.id_proof_number
             FROM users u
             LEFT JOIN customer_profiles cp ON u.id = cp.user_id
             WHERE u.role = 'customer'
             ORDER BY u.created_at DESC`
        );

        res.json({ success: true, customers: rows });
    } catch (error) {
        console.error('Get customers error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Get single customer
app.get('/api/employee/customers/:customerId', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'employee') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const [userRows] = await db.query(
            'SELECT id, username, full_name, email, phone, created_at FROM users WHERE id = ? AND role = ?',
            [req.params.customerId, 'customer']
        );

        if (userRows.length === 0) {
            return res.status(404).json({ success: false, message: 'Customer not found' });
        }

        const [profileRows] = await db.query(
            'SELECT * FROM customer_profiles WHERE user_id = ?',
            [req.params.customerId]
        );

        const [accountRows] = await db.query(
            'SELECT id, account_number, account_type, balance, status, created_at FROM accounts WHERE user_id = ?',
            [req.params.customerId]
        );

        const [loanRows] = await db.query(
            'SELECT id, loan_type, principal_amount, interest_rate, term_months, remaining_balance, status, created_at FROM loans WHERE user_id = ?',
            [req.params.customerId]
        );

        const [cardRows] = await db.query(
            'SELECT id, card_number, card_type, expiry_date, status FROM cards WHERE user_id = ?',
            [req.params.customerId]
        );

        res.json({
            success: true,
            customer: userRows[0],
            profile: profileRows[0] || null,
            accounts: accountRows,
            loans: loanRows,
            cards: cardRows
        });
    } catch (error) {
        console.error('Get customer error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Create new customer (CRUD - Create)
app.post('/api/employee/customers', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'employee') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const { username, password, full_name, email, phone, address, date_of_birth, id_proof_type, id_proof_number, account_type } = req.body;

        if (!username || !password || !full_name || !email) {
            return res.status(400).json({ success: false, message: 'Required fields missing' });
        }

        const [existing] = await db.query(
            'SELECT id FROM users WHERE username = ? OR email = ?',
            [username, email]
        );

        if (existing.length > 0) {
            return res.status(409).json({ success: false, message: 'Username or email already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const [result] = await db.query(
            'INSERT INTO users (username, password, role, full_name, email, phone) VALUES (?, ?, ?, ?, ?, ?)',
            [username, hashedPassword, 'customer', full_name, email, phone]
        );

        const userId = result.insertId;

        await db.query(
            'INSERT INTO customer_profiles (user_id, address, date_of_birth, id_proof_type, id_proof_number) VALUES (?, ?, ?, ?, ?)',
            [userId, address, date_of_birth, id_proof_type, id_proof_number]
        );

        const accountNumber = generateAccountNumber();
        await db.query(
            'INSERT INTO accounts (account_number, user_id, account_type, balance, status) VALUES (?, ?, ?, ?, ?)',
            [accountNumber, userId, account_type || 'savings', 0.00, 'active']
        );

        res.status(201).json({
            success: true,
            message: 'Customer created successfully',
            customer: { id: userId, username, full_name, email, phone }
        });
    } catch (error) {
        console.error('Create customer error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Update customer (CRUD - Update)
app.put('/api/employee/customers/:customerId', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'employee') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const { full_name, email, phone, address, id_proof_type, id_proof_number } = req.body;

        await db.query(
            'UPDATE users SET full_name = ?, email = ?, phone = ? WHERE id = ? AND role = ?',
            [full_name, email, phone, req.params.customerId, 'customer']
        );

        await db.query(
            'UPDATE customer_profiles SET address = ?, id_proof_type = ?, id_proof_number = ? WHERE user_id = ?',
            [address, id_proof_type, id_proof_number, req.params.customerId]
        );

        res.json({ success: true, message: 'Customer updated successfully' });
    } catch (error) {
        console.error('Update customer error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Delete customer (CRUD - Delete)
app.delete('/api/employee/customers/:customerId', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'employee') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const [result] = await db.query(
            'DELETE FROM users WHERE id = ? AND role = ?',
            [req.params.customerId, 'customer']
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Customer not found' });
        }

        res.json({ success: true, message: 'Customer deleted successfully' });
    } catch (error) {
        console.error('Delete customer error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Get all accounts
app.get('/api/employee/accounts', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'employee') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const [rows] = await db.query(
            `SELECT a.id, a.account_number, a.account_type, a.balance, a.status, a.created_at,
                    u.full_name, u.email
             FROM accounts a
             JOIN users u ON a.user_id = u.id
             ORDER BY a.created_at DESC`
        );

        res.json({ success: true, accounts: rows });
    } catch (error) {
        console.error('Get accounts error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Update account status
app.put('/api/employee/accounts/:accountId/status', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'employee') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const { status } = req.body;

        if (!status || !['active', 'inactive', 'closed'].includes(status)) {
            return res.status(400).json({ success: false, message: 'Invalid status' });
        }

        const [result] = await db.query(
            'UPDATE accounts SET status = ? WHERE id = ?',
            [status, req.params.accountId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Account not found' });
        }

        res.json({ success: true, message: 'Account status updated successfully' });
    } catch (error) {
        console.error('Update account status error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Get all transactions (for employee view)
app.get('/api/employee/transactions', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'employee') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const { limit = 100, offset = 0 } = req.query;

        const [rows] = await db.query(
            `SELECT t.id, t.transaction_type, t.amount, t.description, t.balance_after, t.created_at,
                    a.account_number, u.full_name
             FROM transactions t
             JOIN accounts a ON t.account_id = a.id
             JOIN users u ON a.user_id = u.id
             ORDER BY t.created_at DESC LIMIT ? OFFSET ?`,
            [parseInt(limit), parseInt(offset)]
        );

        res.json({ success: true, transactions: rows });
    } catch (error) {
        console.error('Get transactions error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Get all loans
app.get('/api/employee/loans', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'employee') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const [rows] = await db.query(
            `SELECT l.id, l.loan_type, l.principal_amount, l.interest_rate, l.term_months,
                    l.remaining_balance, l.status, l.created_at, u.full_name, a.account_number
             FROM loans l
             JOIN users u ON l.user_id = u.id
             LEFT JOIN accounts a ON l.account_id = a.id
             ORDER BY l.created_at DESC`
        );

        res.json({ success: true, loans: rows });
    } catch (error) {
        console.error('Get loans error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Update loan status
app.put('/api/employee/loans/:loanId/status', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'employee') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const { status } = req.body;

        if (!status || !['pending', 'approved', 'rejected', 'active', 'paid'].includes(status)) {
            return res.status(400).json({ success: false, message: 'Invalid status' });
        }

        const [result] = await db.query(
            'UPDATE loans SET status = ? WHERE id = ?',
            [status, req.params.loanId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Loan not found' });
        }

        res.json({ success: true, message: 'Loan status updated successfully' });
    } catch (error) {
        console.error('Update loan status error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Get all cards
app.get('/api/employee/cards', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'employee') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const [rows] = await db.query(
            `SELECT c.id, c.card_number, c.card_type, c.expiry_date, c.status, c.created_at,
                    u.full_name, a.account_number
             FROM cards c
             JOIN users u ON c.user_id = u.id
             JOIN accounts a ON c.account_id = a.id
             ORDER BY c.created_at DESC`
        );

        res.json({ success: true, cards: rows });
    } catch (error) {
        console.error('Get cards error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Update card status
app.put('/api/employee/cards/:cardId/status', async (req, res) => {
    try {
        if (!req.session.userId || req.session.role !== 'employee') {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const { status } = req.body;

        if (!status || !['active', 'inactive', 'blocked'].includes(status)) {
            return res.status(400).json({ success: false, message: 'Invalid status' });
        }

        const [result] = await db.query(
            'UPDATE cards SET status = ? WHERE id = ?',
            [status, req.params.cardId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Card not found' });
        }

        res.json({ success: true, message: 'Card status updated successfully' });
    } catch (error) {
        console.error('Update card status error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ============================================
// FRONTEND ROUTES
// ============================================

// Serve static HTML pages
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/about', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'about.html'));
});

app.get('/contact', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'contact.html'));
});

app.get('/customer/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'customer', 'login.html'));
});

app.get('/customer/register', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'customer', 'register.html'));
});

app.get('/customer/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'customer', 'dashboard.html'));
});

app.get('/customer/transfer', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'customer', 'transfer.html'));
});

app.get('/customer/history', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'customer', 'history.html'));
});

app.get('/customer/accounts', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'customer', 'accounts.html'));
});

app.get('/customer/cards', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'customer', 'cards.html'));
});

app.get('/customer/loans', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'customer', 'loans.html'));
});

app.get('/employee/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'employee', 'login.html'));
});

app.get('/employee/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'employee', 'dashboard.html'));
});

app.get('/employee/customers', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'employee', 'customers.html'));
});

app.get('/employee/accounts', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'employee', 'accounts.html'));
});

app.get('/employee/transactions', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'employee', 'transactions.html'));
});

app.get('/employee/loans', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'employee', 'loans.html'));
});

app.get('/employee/cards', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'employee', 'cards.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`Bank Management System server running on http://localhost:${PORT}`);
});
