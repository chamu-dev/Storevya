# Storevya – Your Business. Your Digital Store.

Storevya is a web-based online marketplace designed to connect customers with homemade product creators and small businesses.

The platform allows sellers to create and manage their digital stores while customers can discover products, place orders, and explore different businesses in one convenient marketplace.

## Screenshots

### Homepage

![Storevya Homepage](docs/screenshots/homepage.png)

### Marketplace

![Storevya Marketplace](docs/screenshots/marketplace.png)

---

## Features

### Customer

- Browse products from different sellers.
- Search and filter marketplace products.
- Add products to cart.
- Place and track orders.
- View order history.
- Submit product reviews.

### Seller

- Create and manage a digital store.
- Add, update, and delete products.
- Upload product images.
- Manage product availability and stock.
- View and manage customer orders.
- Monitor sales and top-selling products.
- Manage store profile and account settings.

### Administrator

- Manage customers and sellers.
- Manage marketplace products.
- View and manage orders.
- Update order statuses.
- Monitor marketplace sales and reports.
- Access administrative dashboard features.

## Technology Stack

### Frontend

- React.js
- Vite
- HTML5
- CSS3
- JavaScript

### Backend

- Node.js
- Express.js
- REST API

### Database

- MySQL

### Tools and Libraries

- JSON Web Token (JWT)
- bcryptjs
- Multer
- dotenv
- Git
- GitHub

## Project Structure

```text
Storevya/
│
├── backend/
│   ├── middleware/
│   ├── routes/
│   ├── uploads/
│   ├── db.js
│   ├── server.js
│   └── package.json
│
├── frontend/
│   └── src/
│
├── docs/
│   └── screenshots/
│       ├── homepage.png
│       └── marketplace.png
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js
- npm
- MySQL
- Git

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/chamu-dev/Storevya.git
```

**2. Navigate to the project**

```bash
cd Storevya
```

**3. Install backend dependencies**

```bash
cd backend
npm install
```

**4. Configure environment variables**

Create a `.env` file inside the `backend` folder.

Example configuration:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_database_password
DB_NAME=storevya_db
JWT_SECRET=your_secure_secret
PORT=5000
FRONTEND_URL=http://localhost:5173
```

Use your own database credentials and a secure JWT secret. Never upload your `.env` file to GitHub.

**5. Start the backend**

```bash
npm run dev
```

**6. Install and start the frontend**

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local frontend URL displayed by Vite in your browser.

## Security

- Password hashing using bcryptjs.
- JWT-based authentication.
- Role-based access control.
- Environment variables for sensitive configuration.
- Image upload type and size restrictions.
- Centralized API error handling.

## Project Status

Storevya is currently under active development.

Production deployment, payment gateway integration, and additional improvements are planned.

## Author

**Chamudi Poojya**

Software Engineering Undergraduate

GitHub: [chamu-dev](https://github.com/chamu-dev)

Project Repository: [Storevya](https://github.com/chamu-dev/Storevya)

---

*Storevya – Your Business. Your Digital Store.*
