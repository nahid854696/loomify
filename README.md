# Loomify — Premium Fashion E-Commerce

**Where Style Comes to Life.**

University Final Year Project · Full Stack Fashion E-Commerce Platform

## Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, Axios, React Hook Form, Framer Motion, SweetAlert2, Recharts |
| Backend | **Core PHP 8.2+** REST API (no Laravel / frameworks) |
| Database | MySQL 8 · PDO prepared statements |
| Mail | PHPMailer (dev-mode file logging supported) |
| Server | Apache (XAMPP) |

## Features

- Secure auth: register, email OTP verification, login, remember me, forgot/reset password
- Customer dashboard: profile, addresses, orders, wishlist, notifications, password change
- Premium storefront: hero slider, categories, featured/trending/new/flash collections, brands, reviews, blog, Instagram, newsletter
- Dynamic products & categories from MySQL (admin CRUD)
- Product details: gallery zoom, sizes/colors, reviews, related products
- Search & filters: category, brand, price, color, size, sort
- Cart, coupons, tax, shipping, checkout (COD + bKash + Nagad demo payment)
- Bangladeshi Taka pricing (`BDT` / `৳`) across storefront, invoices, emails, and analytics
- Order management & status emails
- Admin dashboard: analytics chart, products, categories, orders, users, coupons, messages, settings
- Export orders to PDF / Excel
- Dark / light mode, skeleton loaders, responsive UI, back-to-top
- Security: bcrypt hashing, PDO, XSS sanitization, secure uploads, role-based access

## Demo accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@loomify.com` | `password` |
| Customer | `customer@loomify.com` | `password` |

> The React app includes a **local demo fallback** so the full UI works without PHP/MySQL. When the Core PHP API is available on XAMPP, the frontend automatically uses live endpoints.

## Project structure

```
├── src/                      # React frontend
│   ├── components/
│   ├── context/
│   ├── data/                 # Demo seed (mirrors SQL)
│   ├── pages/
│   ├── services/             # Axios API + offline fallback
│   └── ...
├── backend/                  # Core PHP API
│   ├── api/index.php         # Router entry
│   ├── config/
│   ├── controllers/
│   ├── helpers/
│   ├── middleware/
│   ├── models/
│   ├── uploads/
│   ├── database/loomify.sql
│   └── composer.json
└── README.md
```

## Installation (XAMPP)

### 1. Database

1. Start **Apache** + **MySQL** in XAMPP.
2. Open phpMyAdmin → Import `backend/database/loomify.sql`.
3. Confirm database `loomify_db` and seed data.
4. If you already imported an older USD version, import `backend/database/migrate_usd_to_bdt.sql` once. It safely converts existing prices only when the stored currency is still USD.

### 2. Backend

1. Copy the project (or at least `backend/`) into your XAMPP web root, e.g.:
   - `C:/xampp/htdocs/loomify/`
2. Update credentials if needed in `backend/config/database.php`.
3. Optional PHPMailer:
   ```bash
   cd backend
   composer install
   ```
4. Configure SMTP in `backend/config/app.php` and set `mail.dev_mode` to `false` for real emails.
5. Ensure `backend/uploads` is writable.
6. API base URL: `http://localhost/loomify/backend/api`

### 3. Frontend

```bash
npm install
```

Create `.env` (optional):

```env
VITE_API_URL=http://localhost/loomify/backend/api
```

```bash
npm run dev
```

Open the Vite URL (usually `http://localhost:5173`).

### 4. Production build

```bash
npm run build
```

Serve `dist/` via Apache or deploy as static assets pointing at the PHP API.

## API overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register |
| POST | `/auth/login` | Login |
| POST | `/auth/verify-email` | OTP / link verify |
| POST | `/auth/forgot-password` | Reset request |
| POST | `/auth/reset-password` | Reset password |
| GET | `/products` | List / filter products |
| GET | `/products/{id\|slug}` | Product details |
| GET | `/categories` | Categories |
| GET/POST | `/cart` | Cart ops |
| POST | `/orders/checkout` | Place order |
| GET | `/admin/dashboard` | Admin stats |
| CRUD | `/admin/products` | Product management |

All admin routes require authenticated admin role (Bearer token or session).

## Security notes

- Passwords hashed with `password_hash` / bcrypt
- PDO prepared statements against SQL injection
- `htmlspecialchars` / strip_tags on user text
- Role checks on admin controllers
- Secure image upload MIME + extension validation
- CSRF-friendly cookie session + SPA token support

## Author

Loomify · University Final Year Project  
Frontend: React + Vite + Tailwind  
Backend: Core PHP 8.2 REST API + MySQL

## License

Educational / academic use.
