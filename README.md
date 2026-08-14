<div align="center">

# 🏦 Bank Management System

**A full-featured web-based banking platform with dedicated portals for customers and employees**

![Node.js](https://img.shields.io/badge/Node.js-18.x-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.x-000000?style=for-the-badge&logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.x-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)

[Features](#-features) • [Tech Stack](#-tech-stack) • [Getting Started](#-getting-started) • [API Reference](#-api-reference) • [Project Structure](#-project-structure) • [Security](#-security) • [License](#-license)

</div>

---

## ✨ Features

### 👤 Customer Portal

| Feature | Description |
|---------|-------------|
| 🔐 **Registration & Authentication** | Secure sign-up with bcrypt password hashing |
| 📊 **Dashboard** | Real-time overview of accounts, transactions, cards & loans |
| 💳 **Account Management** | View all accounts with balances and status |
| 💸 **Fund Transfer** | Secure transfers between accounts with full transaction logging |
| 🏧 **Deposit & Withdrawal** | Cash deposit and withdrawal operations |
| 📜 **Transaction History** | Complete history with filtering capabilities |
| 💳 **Card Management** | View and request new debit/credit cards |
| 🏦 **Loan Management** | Apply for loans and track application status |

### 👨‍💼 Employee Portal

| Feature | Description |
|---------|-------------|
| 📊 **Dashboard** | System statistics and recent transactions overview |
| 👥 **Customer Management** | Full CRUD operations for customer records |
| 💳 **Account Management** | View and update account statuses |
| 🔄 **Transaction Monitoring** | View all system transactions |
| 🏦 **Loan Management** | Review and update loan application statuses |
| 💳 **Card Management** | View and update card statuses |

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | HTML5, CSS3, JavaScript (ES6+) |
| **Backend** | Node.js, Express.js |
| **Database** | MySQL |
| **Authentication** | bcryptjs, express-session |
| **Development** | nodemon |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v14 or higher
- **MySQL** v8 or higher
- **npm** (bundled with Node.js)

### Installation

#### 1. Clone the repository

```bash
git clone https://github.com/zishaneqbal/Bank_management_system.git
cd "Bank Management System"
```

#### 2. Install dependencies

```bash
npm install
```

#### 3. Configure environment variables

Copy the example environment file and edit it with your credentials:

```bash
cp .env.example .env
```

Then edit `.env` with your MySQL credentials:

```env
# Database Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=bank_management
DB_PORT=3306

# Application
PORT=3000
SESSION_SECRET=your_secret_key
```

> ⚠️ **Important:** Never commit your `.env` file to version control. It's already excluded via `.gitignore`. Use `.env.example` as a template for required environment variables.

#### 4. Set up the database

```bash
mysql -u root -p < database/schema.sql
```

#### 5. Start the server

**Production mode:**
```bash
npm start
```

**Development mode** (with auto-restart):
```bash
npm run dev
```

#### 6. Access the application

Open your browser and navigate to:

```
http://localhost:3000
```

---

## 🔑 Default Credentials

### Employee Login

| Username | Password | Role |
|----------|----------|------|
| `admin` | `password` | Employee |

### Customer Login

| Username | Password | Role |
|----------|----------|------|
| `customer1` | `password` | Customer |
| `customer2` | `password` | Customer |

---

## 📡 API Reference

### 🔐 Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/login` | User login |
| `POST` | `/api/register` | Customer registration |
| `POST` | `/api/logout` | User logout |
| `GET` | `/api/session` | Check session status |

### 👤 Customer API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/customer/dashboard` | Get dashboard data |
| `GET` | `/api/customer/accounts` | Get all accounts |
| `GET` | `/api/customer/accounts/:id` | Get account details |
| `POST` | `/api/customer/transfer` | Transfer funds |
| `POST` | `/api/customer/deposit` | Deposit funds |
| `POST` | `/api/customer/withdraw` | Withdraw funds |
| `GET` | `/api/customer/transactions` | Get transaction history |
| `POST` | `/api/customer/loan/apply` | Apply for loan |
| `GET` | `/api/customer/cards` | Get customer cards |
| `POST` | `/api/customer/card/request` | Request new card |

### 👨‍💼 Employee API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/employee/dashboard` | Get dashboard data |
| `GET` | `/api/employee/customers` | Get all customers |
| `GET` | `/api/employee/customers/:id` | Get customer details |
| `POST` | `/api/employee/customers` | Create new customer |
| `PUT` | `/api/employee/customers/:id` | Update customer |
| `DELETE` | `/api/employee/customers/:id` | Delete customer |
| `GET` | `/api/employee/accounts` | Get all accounts |
| `PUT` | `/api/employee/accounts/:id/status` | Update account status |
| `GET` | `/api/employee/transactions` | Get all transactions |
| `GET` | `/api/employee/loans` | Get all loans |
| `PUT` | `/api/employee/loans/:id/status` | Update loan status |
| `GET` | `/api/employee/cards` | Get all cards |
| `PUT` | `/api/employee/cards/:id/status` | Update card status |

---

## 🗄 Database Schema

| Table | Description |
|-------|-------------|
| `users` | User accounts (customers and employees) |
| `customer_profiles` | Additional customer information |
| `employee_profiles` | Additional employee information |
| `accounts` | Bank accounts with balances and status |
| `transactions` | Transaction records with type, amount, and balance |
| `loans` | Loan applications with status tracking |
| `cards` | Debit and credit cards linked to accounts |

---

## 📁 Project Structure

```
Bank Management System/
├── 📁 database/
│   └── schema.sql              # Database schema and seed data
├── 📁 public/
│   ├── 📁 css/
│   │   └── style.css           # Main stylesheet
│   ├── 📁 js/
│   │   ├── main.js             # Shared utilities and API helpers
│   │   ├── auth.js             # Authentication logic
│   │   ├── customer.js         # Customer portal logic
│   │   └── employee.js         # Employee portal logic
│   ├── 📁 customer/
│   │   ├── login.html
│   │   ├── register.html
│   │   ├── dashboard.html
│   │   ├── transfer.html
│   │   ├── history.html
│   │   ├── accounts.html
│   │   ├── cards.html
│   │   └── loans.html
│   ├── 📁 employee/
│   │   ├── login.html
│   │   ├── dashboard.html
│   │   ├── customers.html
│   │   ├── accounts.html
│   │   ├── transactions.html
│   │   ├── loans.html
│   │   └── cards.html
│   └── index.html              # Landing page
├── .env.example                # Environment variable template
├── .gitignore                  # Git ignore rules
├── db.js                       # MySQL connection
├── LICENSE                     # MIT License
├── package.json
├── README.md
└── server.js                   # Express server and API routes
```

---

## 🔒 Security

- 🔐 **Bcrypt password hashing** — Secure password storage
- 🛡️ **Session-based authentication** — Protected routes and user sessions
- 👮 **Role-based access control** — Separate permissions for customers and employees
- 🧪 **SQL injection prevention** — Parameterized queries throughout
- 💰 **Transaction safety** — Atomic operations for financial transactions
- ⏰ **Session timeout** — Automatic logout after 24 hours

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

Made with ❤️ by [Mohammad Zishan Eqbal](https://github.com/zishaneqbal)

</div>
