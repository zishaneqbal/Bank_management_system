-- Bank Management System Database Schema
-- ========================================

CREATE DATABASE IF NOT EXISTS bank_management;
USE bank_management;

-- Users table (for both customers and employees)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('customer', 'employee') NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Customer profiles (additional info for customers)
CREATE TABLE IF NOT EXISTS customer_profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    address TEXT,
    date_of_birth DATE,
    id_proof_type VARCHAR(50),
    id_proof_number VARCHAR(100),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Employee profiles (additional info for employees)
CREATE TABLE IF NOT EXISTS employee_profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    employee_id VARCHAR(50) UNIQUE NOT NULL,
    department VARCHAR(100),
    position VARCHAR(100),
    hire_date DATE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Accounts table
CREATE TABLE IF NOT EXISTS accounts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    account_number VARCHAR(20) UNIQUE NOT NULL,
    user_id INT NOT NULL,
    account_type ENUM('savings', 'checking', 'business') NOT NULL,
    balance DECIMAL(15, 2) DEFAULT 0.00,
    status ENUM('active', 'inactive', 'closed') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    account_id INT NOT NULL,
    transaction_type ENUM('deposit', 'withdrawal', 'transfer', 'loan_payment') NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    description VARCHAR(255),
    balance_after DECIMAL(15, 2) NOT NULL,
    related_account_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE,
    FOREIGN KEY (related_account_id) REFERENCES accounts(id) ON DELETE SET NULL
);

-- Loans table
CREATE TABLE IF NOT EXISTS loans (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    account_id INT,
    loan_type VARCHAR(50) NOT NULL,
    principal_amount DECIMAL(15, 2) NOT NULL,
    interest_rate DECIMAL(5, 2) NOT NULL,
    term_months INT NOT NULL,
    remaining_balance DECIMAL(15, 2) NOT NULL,
    status ENUM('pending', 'approved', 'rejected', 'active', 'paid') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE SET NULL
);

-- Cards table
CREATE TABLE IF NOT EXISTS cards (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    account_id INT NOT NULL,
    card_number VARCHAR(20) UNIQUE NOT NULL,
    card_type ENUM('debit', 'credit') NOT NULL,
    expiry_date DATE NOT NULL,
    cvv VARCHAR(5) NOT NULL,
    status ENUM('active', 'inactive', 'blocked') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
);

-- Seed data for testing
-- Default password for all seed users: password
-- bcrypt hash generated with bcryptjs
INSERT INTO users (username, password, role, full_name, email, phone) VALUES
('admin', '$2a$10$WC4elpZzpF3VQLumPWh3Xeso2J8XUvGHW4PtmNBsir4CwuHlp7fxq', 'employee', 'Admin User', 'admin@bank.com', '9999999999'),
('customer1', '$2a$10$WC4elpZzpF3VQLumPWh3Xeso2J8XUvGHW4PtmNBsir4CwuHlp7fxq', 'customer', 'John Doe', 'john@example.com', '9876543210'),
('customer2', '$2a$10$WC4elpZzpF3VQLumPWh3Xeso2J8XUvGHW4PtmNBsir4CwuHlp7fxq', 'customer', 'Jane Smith', 'jane@example.com', '9876543211');

INSERT INTO employee_profiles (user_id, employee_id, department, position, hire_date) VALUES
(1, 'EMP001', 'Administration', 'Bank Manager', '2020-01-15');

INSERT INTO customer_profiles (user_id, address, date_of_birth, id_proof_type, id_proof_number) VALUES
(2, '123 Main Street, City', '1990-05-15', 'Aadhar', '123456789012'),
(3, '456 Park Avenue, City', '1985-08-20', 'PAN', 'ABCDE1234F');

INSERT INTO accounts (account_number, user_id, account_type, balance, status) VALUES
('1000010001', 2, 'savings', 50000.00, 'active'),
('1000010002', 3, 'checking', 25000.00, 'active');

INSERT INTO transactions (account_id, transaction_type, amount, description, balance_after) VALUES
(1, 'deposit', 50000.00, 'Initial deposit', 50000.00),
(2, 'deposit', 25000.00, 'Initial deposit', 25000.00);
