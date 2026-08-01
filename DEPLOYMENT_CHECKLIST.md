# Loomify Deployment Checklist ✅

> Use this checklist to ensure nothing is missed during deployment.

---

## 🔧 Pre-Deployment Preparation

### Configuration Files
- [ ] `backend/config/database.production.php` created with InfinityFree MySQL credentials
- [ ] `backend/config/app.production.php` has correct domain, debug=false
- [ ] `backend/config/app.production.php` has a secure `secret_key`
- [ ] CORS origins configured for production domain
- [ ] SMTP credentials set (or dev_mode=true for testing)

### Database
- [ ] InfinityFree MySQL database created in Control Panel
- [ ] phpMyAdmin accessible for the database
- [ ] `backend/database/loomify.sql` ready to import
- [ ] Database credentials saved (host, dbname, username, password)

### Frontend Build
- [ ] `npm install` completed
- [ ] `npm run build` completed successfully
- [ ] `dist/index.html` exists and is not empty
- [ ] `.env.production` has correct `VITE_API_URL` (optional, auto-detect works)

---

## 📦 Deployment Package

### File Structure Verification

```
loomify-deploy/
├── index.html                    ✅ Built React app
├── .htaccess                     ✅ Root routing rules
├── public/favicon.svg            ✅ Favicon
├── backend/
│   ├── api/
│   │   ├── .htaccess             ✅ API routing
│   │   ├── debug_token.php       ✅ Debug utility
│   │   ├── index.php             ✅ Main router
│   │   └── ... (controllers, helpers, config)
│   ├── uploads/                  ✅ Writeable directories
│   │   ├── avatars/
│   │   ├── mail_logs/
│   │   ├── misc/
│   │   ├── products/
│   │   └── reviews/
│   ├── vendor/                   ✅ Composer dependencies (optional)
│   └── composer.json             ✅ Dependency manifest
```

---

## ☁️ Upload

### FTP Upload
- [ ] FTP client installed (FileZilla recommended)
- [ ] FTP credentials from InfinityFree Control Panel
- [ ] Connected to FTP server
- [ ] Uploaded all files to `htdocs/`
- [ ] `.htaccess` files uploaded (they may be hidden)
- [ ] File permissions correct (folders: 755, files: 644)
- [ ] `uploads/` directory is writable

### Database Import
- [ ] Imported `loomify.sql` via phpMyAdmin
- [ ] Checked that tables exist (should be 17 tables)
- [ ] Sample data loaded (users, categories, brands, products)
- [ ] Settings table populated

---

## 🌐 Post-Deployment Verification

### Backend API
- [ ] Health check: `/backend/api/health` → returns JSON success
- [ ] Categories: `/backend/api/categories` → returns categories
- [ ] Products: `/backend/api/products` → returns products with pagination
- [ ] Login: POST `/backend/api/auth/login` → returns token + user
- [ ] Registration: POST `/backend/api/auth/register` → creates account

### Frontend
- [ ] Site loads at `https://your-domain.infinityfreeapp.com`
- [ ] Homepage displays products
- [ ] Navigation links work
- [ ] Shop page loads with filters
- [ ] Product details page loads
- [ ] Cart functionality works
- [ ] Checkout process works
- [ ] Login/Registration works
- [ ] Dark mode toggle works
- [ ] Mobile responsive layout works

### Admin Panel
- [ ] Login as `admin@loomify.com` / `password`
- [ ] Admin dashboard loads with stats
- [ ] Product management (CRUD) works
- [ ] Category management works
- [ ] Order management works
- [ ] User management works
- [ ] Coupon management works
- [ ] Settings page loads

### Security
- [ ] Debug mode is OFF (`debug: false` in app.production.php)
- [ ] Secret key is a random string
- [ ] `.htaccess` blocks sensitive files
- [ ] CORS is properly configured
- [ ] HTTPS is working (InfinityFree provides free SSL)

---

## ⚠️ Common Issues & Fixes

| Issue | Fix |
|-------|-----|
| Blank page | Check browser console for JS errors |
| API returns 404 | Check .htaccess in backend/api/ folder |
| Database error | Verify database.production.php exists and credentials are correct |
| Login doesn't work | Check if email verification is required, or import fresh SQL dump |
| Images not loading | Products use external Unsplash URLs — they should work anywhere |
| Session lost on refresh | Check that `withCredentials` is set in API calls (already configured) |
| Routes broken on reload | The root .htaccess should handle SPA routing |

---

## ✅ Final Sign-Off

- [ ] All checklist items complete
- [ ] Site is publicly accessible
- [ ] API endpoints respond correctly
- [ ] Core user flows work (browse → cart → checkout)
- [ ] Admin panel fully functional
- [ ] Site looks good on mobile
- [ ] Site looks good on desktop

---

> **Deployment completed on:** ___________
> **Domain:** ______________________________
> **Deployed by:** _________________________

