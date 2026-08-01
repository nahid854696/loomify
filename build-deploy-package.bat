@echo off
REM ============================================================
REM Loomify Deployment Package Builder
RUN THIS SCRIPT to create a ready-to-upload deployment package
REM ============================================================

echo.
echo [LOOMIFY] Building deployment package...
echo.

REM Step 1: Build the React frontend
echo [1/4] Building React frontend...
cd /d "%~dp0"
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Frontend build failed!
    exit /b 1
)
echo [DONE] Frontend built successfully.
echo.

REM Step 2: Install Composer dependencies
echo [2/4] Installing Composer dependencies (if composer is available)...
if exist "backend\composer.json" (
    where composer >nul 2>nul
    if %ERRORLEVEL% EQU 0 (
        cd backend
        call composer install --no-dev --no-interaction --quiet 2>nul
        cd ..
    ) else (
        echo [SKIP] Composer not installed. PHPMailer will use dev mode.
    )
)
echo [DONE] Dependencies ready.
echo.

REM Step 3: Create deployment folder
echo [3/4] Creating deployment folder structure...
set DEPLOY_DIR="%~dp0loomify-deploy"

if exist %DEPLOY_DIR% (
    rmdir /s /q %DEPLOY_DIR%
)
mkdir %DEPLOY_DIR%
mkdir %DEPLOY_DIR%\backend
mkdir %DEPLOY_DIR%\backend\api
mkdir %DEPLOY_DIR%\backend\config
mkdir %DEPLOY_DIR%\backend\controllers
mkdir %DEPLOY_DIR%\backend\helpers
mkdir %DEPLOY_DIR%\backend\uploads
mkdir %DEPLOY_DIR%\backend\uploads\avatars
mkdir %DEPLOY_DIR%\backend\uploads\mail_logs
mkdir %DEPLOY_DIR%\backend\uploads\misc
mkdir %DEPLOY_DIR%\backend\uploads\products
mkdir %DEPLOY_DIR%\backend\uploads\reviews
mkdir %DEPLOY_DIR%\public

REM Copy frontend build
copy "dist\index.html" %DEPLOY_DIR%\ /Y

REM Copy backend files
xcopy "backend\api\*" %DEPLOY_DIR%\backend\api\ /E /I /Y
xcopy "backend\config\*" %DEPLOY_DIR%\backend\config\ /E /I /Y
xcopy "backend\controllers\*" %DEPLOY_DIR%\backend\controllers\ /E /I /Y
xcopy "backend\helpers\*" %DEPLOY_DIR%\backend\helpers\ /E /I /Y
copy "backend\composer.json" %DEPLOY_DIR%\backend\ /Y
copy "backend\.htaccess" %DEPLOY_DIR%\backend\ /Y

REM Copy vendor if exists
if exist "backend\vendor" (
    xcopy "backend\vendor" %DEPLOY_DIR%\backend\vendor\ /E /I /Y
)

REM Copy root files
copy ".htaccess" %DEPLOY_DIR%\ /Y
copy "public\favicon.svg" %DEPLOY_DIR%\public\ /Y

echo [DONE] Deployment folder created.
echo.

REM Step 4: Generate summary
echo [4/4] Deployment package summary...
echo.
echo ===============================================
echo   LOOMIFY DEPLOYMENT PACKAGE READY
echo ===============================================
echo.
echo   Location: %DEPLOY_DIR%
echo.
echo   Contents:
dir /s /b %DEPLOY_DIR%
echo.
echo   To deploy:
echo   1. FTP to your InfinityFree server
echo   2. Upload everything in loomify-deploy\ to htdocs\
echo   3. Import backend/database/loomify.sql into MySQL
echo   4. Update database.production.php with your credentials
echo   5. Visit https://your-domain.infinityfreeapp.com
echo.
echo ===============================================
echo.

pause
