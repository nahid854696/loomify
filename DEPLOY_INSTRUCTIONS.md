# Loomify — Deployment Guide for InfinityFree (Free Hosting)

> **Platform:** InfinityFree (https://infinityfree.com)  
> **Stack:** PHP 8.2+ REST API + MySQL + React SPA (single-file frontend)  
> **Last Updated:** 2025

---

## 📋 Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Step 1: Create InfinityFree Account](#2-step-1-create-infinityfree-account)
3. [Step 2: Create MySQL Database](#3-step-2-create-mysql-database)
4. [Step 3: Configure Database Credentials](#4-step-3-configure-database-credentials)
5. [Step 4: Import the SQL Database](#5-step-4-import-the-sql-database)
6. [Step 5: Build the React Frontend](#6-step-5-build-the-react-frontend)
7. [Step 6: Prepare the Upload Package](#7-step-6-prepare-the-upload-package)
8. [Step 7: Upload via FTP](#8-step-7-upload-via-ftp)
9. [Step 8: Set Up the InfinityFree Domain](#9-step-8-set-up-the-infinityfree-domain)
10. [Step 9: Verify the Backend API](#10-step-9-verify-the-backend-api)
11. [Step 10: Configure SMTP (Optional)](#11-step-10-configure-smtp-optional)
12. [Step 11: Test Everything](#12-step-11-test-everything)
13. [Troubleshooting](#troubleshooting)

---

## 1. Prerequisites

Before starting, make sure you have:

- ✅ Your Loomify project files (this folder)
- ✅ A web browser
- ✅ An email address (for InfinityFree registration)
- ✅ Node.js 18+ installed locally (for building the frontend)
- ✅ PHP 8.2+ installed locally OR you can skip Composer (PHPMailer is optional)

---

## 2. Step 1: Create InfinityFree Account

1. Go to **https://infinityfree.com**
2. Click **"Get Free Hosting"** or **"Register"**
3. Fill in the registration form:
   - **Username:** Choose something (e.g., `loomify` or your name)
   - **Email:** Your email address
   - **Password:** A strong password
4. Check your email and click the verification link
5. Log in to the **InfinityFree Control Panel** at https://cp.infinityfree.com/

---

## 3. Step 2: Create MySQL Database

1. In the InfinityFree Control Panel, go to **"MySQL Databases"**
2. Click **"Create MySQL Database"**
3. A new database will be created. **COPY THE CREDENTIALS IMMEDIATELY:**
   - **Database Name:** (e.g., `if0_12345678_loomify_db`)
   - **Username:** (e.g., `if0_12345678`)
   - **Password:** (the one you set)
   - **Server Hostname:** (e.g., `sql123.infinityfree.com`)
4. Save these credentials — you'll need them in the next step

---

## 4. Step 3: Configure Database Credentials

1. In your project folder, locate: `backend/config/database.production.php.example`
2. **Copy** it and rename to **`database.production.php`**
3. Edit `database.production.php` and fill in your InfinityFree MySQL credentials:

```php
return [
    'host'     => 'sql123.infinityfree.com',    // ← Your MySQL host from Step 2
    'port'     => '3306',
    'dbname'   => 'if0_12345678_loomify_db',    // ← Your database name
    'username' => 'if0_12345678',                // ← Your database username
    'password' => 'your_password_here',          // ← Your database password
    'charset'  => 'utf8mb4',
];
```

4. Also edit `backend/config/app.production.php`:
   - Find `'dev_mode' => true` and change to `false` if you want real emails
   - Update SMTP credentials if you have them (Gmail App Password)

---

## 5. Step 4: Import the SQL Database

### Option A: Using phpMyAdmin (Easiest)

1. In InfinityFree Control Panel, go to **"MySQL Databases"**
2. Click **"phpMyAdmin"** next to your database
3. In phpMyAdmin:
   - Select your database from the left sidebar
   - Click the **"Import"** tab at the top
   - Click **"Choose File"** and select `backend/database/loomify.sql`
   - Click **"Go"** to import
4. Wait for the import to complete (should take < 10 seconds)

### Option B: Using the MySQL Remote Access

If phpMyAdmin is not available:
1. Install MySQL Workbench or HeidiSQL locally
2. Connect using the credentials from Step 2
3. Import `backend/database/loomify.sql`

---

## 6. Step 5: Build the React Frontend

Run this command on your local machine in the project root:

```bash
cd c:/xampp/htdocs/Loomify
npm install
npm run build
```

This will create a `dist/` folder containing `index.html` — a single-file React application.

> **Note:** The build automatically uses the `VITE_API_URL` from the environment.  
> If you need to set a custom API URL, create `.env.production` with:
> ```
> VITE_API_URL=https://your-domain.infinityfreeapp.com/backend/api
> ```

---

## 7. Step 6: Prepare the Upload Package

Create a folder called `loomify-deploy/` with this exact structure:

```
loomify-deploy/
├── index.html                    # ← From dist/ folder (React build output)
├── .htaccess                     # ← Root routing rules
├── public/
│   └── favicon.svg               # ← From public/ folder
├── backend/
│   ├── api/
│   │   ├── .htaccess             # ← API routing
│   │   ├── debug_token.php
│   │   └── index.php             # ← Main API router
│   ├── config/
│   │   ├── app.php               # ← Dev config (fallback)
│   │   ├── app.production.php    # ← Production config (will be auto-detected)
│   │   ├── cors.php
│   │   ├── database.php          # ← Dev config (fallback)
│   │   ├── database.production.php  # ← Production database credentials
│   │   └── database.production.php.example
│   ├── controllers/
│   │   ├── AuthController.php
│   │   ├── CartController.php
│   │   ├── CategoryController.php
│   │   ├── OrderController.php
│   │   ├── ProductController.php
│   │   └── UserController.php
│   ├── helpers/
│   │   ├── Auth.php
│   │   ├── Database.php
│   │   ├── helpers.php
│   │   ├── Mailer.php
│   │   ├── Response.php
│   │   └── Validator.php
│   ├── uploads/
│   │   ├── avatars/
│   │   ├── mail_logs/
│   │   ├── misc/
│   │   ├── products/
│   │   └── reviews/
│   ├── .htaccess
│   ├── composer.json
│   └── vendor/                   # ← Skip this if not using PHPMailer
```

### PHPMailer (Optional — Skip if you don't need real emails)

If you want email functionality:

```bash
cd c:/xampp/htdocs/Loomify/backend
composer install --no-dev
```

Then include the `vendor/` folder in your upload package.

---

## 8. Step 7: Upload via FTP

### Get FTP Credentials

1. In InfinityFree Control Panel, go to **"FTP Accounts"**
2. Note the following:
   - **FTP Server:** (e.g., `ftp.infinityfree.com` or your domain)
   - **Username:** (your InfinityFree username)
   - **Password:** (your InfinityFree password)
   - **Port:** 21

### Upload the Files

**Using FileZilla (recommended):**

1. Download and install **FileZilla** from https://filezilla-project.org/
2. Open FileZilla → File → Site Manager → New Site
3. Fill in:
   - **Host:** Your FTP server from above
   - **Port:** 21
   - **Protocol:** FTP
   - **Encryption:** Use explicit FTP over TLS if available
   - **Logon Type:** Normal
   - **User:** Your FTP username
   - **Password:** Your FTP password
4. Click **"Connect"**
5. On the right side (remote server), you'll see `htdocs/` — double-click to enter it
6. On the left side (local), navigate to your `loomify-deploy/` folder
7. **Drag all files** from the left to the right panel
8. Wait for upload to complete

**Using cPanel File Manager (alternative):**

1. Log in to InfinityFree Control Panel
2. Go to **"File Manager"**
3. Navigate to `htdocs/`
4. Click **"Upload"** and select all files from `loomify-deploy/`

---

## 9. Step 8: Set Up the InfinityFree Domain

### Your Auto-Provided Domain

When you registered, InfinityFree gave you a free subdomain:
```
https://your-username.infinityfreeapp.com
```

Your site will be accessible at this URL once files are uploaded.

### Custom Domain (Optional — Free)

1. In InfinityFree Control Panel, go to **"Domains"**
2. Click **"Add Domain"**
3. Enter your custom domain (e.g., `loomify.com`)
4. Update your domain's nameservers to InfinityFree's nameservers

---

## 10. Step 9: Verify the Backend API

Once uploaded, check that the API works:

### Health Check
Visit in your browser:
```
https://your-domain.infinityfreeapp.com/backend/api/health
```

**Expected response:**
```json
{
  "success": true,
  "message": "Success",
  "data": {
    "status": "ok",
    "app": "Loomify API",
    "version": "1.0.0"
  }
}
```

### Test Categories
Visit:
```
https://your-domain.infinityfreeapp.com/backend/api/categories
```

**Expected response:** A list of categories.

### Test Products
Visit:
```
https://your-domain.infinityfreeapp.com/backend/api/products
```

**Expected response:** A list of products with pagination.

---

## 11. Step 10: Configure SMTP (Optional)

If you want to send real emails (verification, password reset, order confirmations):

1. Edit `backend/config/app.production.php`
2. Update the `mail` section:

```php
'mail' => [
    'host'       => 'smtp.gmail.com',
    'port'       => 587,
    'username'   => 'your-actual-email@gmail.com',
    'password'   => 'your-gmail-app-password',  // Get from Google App Passwords
    'from_email' => 'noreply@loomify.com',
    'from_name'  => 'Loomify',
    'encryption' => 'tls',
    'dev_mode'   => false,  // ← Change to false for real emails
],
```

> **How to get a Gmail App Password:**
> 1. Go to https://myaccount.google.com/apppasswords
> 2. Select "Mail" and "Windows Computer"
> 3. Copy the 16-character password

### Without SMTP (Dev Mode)

If you don't configure SMTP, emails will be logged to:
```
backend/uploads/mail_logs/emails.log
```

You can check this file to see OTP codes and email content for testing.

---

## 12. Step 11: Test Everything

### Login Test
1. Visit your site: `https://your-domain.infinityfreeapp.com`
2. Click **Login** in the navigation
3. Try these demo accounts:

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@loomify.com` | `password` |
| Customer | `customer@loomify.com` | `password` |

### Feature Checklist

- [ ] Home page loads with products
- [ ] Shop page with filters works
- [ ] Product details page works
- [ ] Add to cart works
- [ ] Checkout works (COD/bKash/Nagad)
- [ ] User registration works
- [ ] Login/Logout works
- [ ] Customer dashboard loads
- [ ] Admin dashboard loads
- [ ] Admin can manage products
- [ ] Admin can manage orders
- [ ] Admin can manage categories
- [ ] Image uploads work
- [ ] Dark mode toggle works
- [ ] Mobile menu works

---

## Troubleshooting

### "Database Connection Error"
- Check `backend/config/database.production.php` exists (not just the `.example` file)
- Verify MySQL host, username, password, and database name are correct
- In InfinityFree, you may need to wait 5-10 minutes after creating a database

### "404 Not Found" on API
- Make sure the `.htaccess` file is uploaded to both `backend/api/` and the root
- Check that `mod_rewrite` is enabled (InfinityFree has it by default)
- Visit `/backend/api/index.php` directly to test without routing

### "White Screen" on Frontend
- Open browser Developer Console (F12) → Console tab
- Check for JavaScript errors
- Verify the API URL is correct in the built `index.html`

### React Routes Don't Work on Refresh
- The `.htaccess` file in the root should handle this
- Make sure `.htaccess` was uploaded with the correct content
- Delete and re-upload if needed

### "500 Internal Server Error"
- Check `backend/config/app.production.php` — make sure there are no syntax errors
- Temporarily enable debug mode by changing `'debug' => false` to `'debug' => true`
- Check InfinityFree error logs in cPanel

### Upload Issues
- Don't upload the entire project — only the `loomify-deploy/` contents
- Make sure hidden files (`.htaccess`) are visible in your FTP client
- In FileZilla: Server → Force showing hidden files

---

## Quick Reference

| Item | Value |
|------|-------|
| InfinityFree | https://infinityfree.com |
| Control Panel | https://cp.infinityfree.com/ |
| Default Domain | `https://your-username.infinityfreeapp.com` |
| Root Directory | `htdocs/` in FTP |
| Database Tool | phpMyAdmin in Control Panel |
| API Base URL | `https://your-domain.infinityfreeapp.com/backend/api` |
| Demo Admin | `admin@loomify.com` / `password` |
| Demo Customer | `customer@loomify.com` / `password` |

---

> **Congratulations!** Your Loomify fashion e-commerce platform is now live on InfinityFree! 🎉

