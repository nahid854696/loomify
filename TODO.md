# Loomify – New Products Not Showing on Frontend: Fix Progress

## Root causes identified
1. Deployed frontend build baked a placeholder API URL (`YOUR_DOMAIN.infinityfreeapp.com/backend/api`).
2. Production config (`app.production.php` / `database.production.php`) was never auto-loaded.
3. `ProductController::update()` corrupts image URLs via `htmlspecialchars` (`&` → `&amp;` → `&amp;amp;`).
4. `productRow()` produced negative discount percentages on corrupted data.
5. Root `.htaccess` missing for SPA routing + it must not swallow `/backend/` API requests.

## Steps
- [x] Create fix tracker (this file)
- [x] Auto-load production DB config in `Database.php`
- [x] Auto-load production app config in `cors.php`, `api/index.php`, `api/bootstrap.php`
- [x] Document `.env` (no placeholder baked in)
- [x] Create `backend/database/fix_product_image_urls.sql`
- [ ] Fix `ProductController.php`: do not HTML-encode thumbnail on update
- [ ] Fix `helpers.php`: `loomify_config()` + negative discount clamp
- [ ] Fix `Auth.php` + `Mailer.php`: use `loomify_config()`
- [ ] Create root `.htaccess` (SPA + exclude `/backend/`)
- [ ] Harden `resolveAssetUrl()` in `src/services/api.ts` (decode `&amp;`)
- [ ] Rebuild frontend (`npm run build`) + refresh `loomify-deploy/`
- [ ] Run SQL migration on local DB
- [ ] Verify local API returns products with images

