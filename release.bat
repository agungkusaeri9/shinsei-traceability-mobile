@echo off
setlocal
cd /d "%~dp0"

echo ========================================================
echo   Shinsei Traceability Mobile - Tag ^& GitHub Actions Release
echo ========================================================
echo.

where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js tidak ditemukan di PATH.
    goto :fail
)

where git >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Git tidak ditemukan di PATH.
    goto :fail
)

set "HAS_CHANGES="
for /f "delims=" %%S in ('git status --porcelain') do set "HAS_CHANGES=1"
if defined HAS_CHANGES (
    echo [PERINGATAN] Ada perubahan file yang belum di-commit:
    git status -s
    echo.
    set "DIRTY_CONFIRM="
    set /p "DIRTY_CONFIRM=Tetap lanjutkan proses release? [y/N]: "
    if /i not "%DIRTY_CONFIRM%"=="y" (
        echo Dibatalkan oleh user.
        goto :end
    )
    echo.
)

for /f "tokens=1,* delims==" %%A in ('node "scripts\release-version.js" info') do set "%%A=%%B"
if errorlevel 1 goto :fail

set "LAST_TAG=(belum ada tag)"
for /f "delims=" %%T in ('git describe --tags --abbrev^=0 2^>nul') do set "LAST_TAG=%%T"

echo Versi saat ini:
echo   - versionName ^(build.gradle^) : %VERSION_NAME%
echo   - versionCode ^(build.gradle^) : %VERSION_CODE%
echo   - package.json               : %PACKAGE_VERSION%
echo   - Git tag terakhir           : %LAST_TAG%
echo.

:ask_tag
set "INPUT_TAG="
set /p "INPUT_TAG=Masukkan tag release baru (contoh v1.4.2 atau 1.4.2): "
for /f "tokens=1,* delims==" %%A in ('node "scripts\release-version.js" validate "%INPUT_TAG%"') do set "%%A=%%B"
if errorlevel 1 (
    echo.
    goto :ask_tag
)

git rev-parse -q --verify "refs/tags/%REL_TAG%" >nul 2>&1
if not errorlevel 1 (
    echo [ERROR] Tag "%REL_TAG%" sudah ada di Git local. Gunakan tag lain.
    echo.
    goto :ask_tag
)

git ls-remote --exit-code --tags origin "refs/tags/%REL_TAG%" >nul 2>&1
if not errorlevel 1 (
    echo [ERROR] Tag "%REL_TAG%" sudah ada di GitHub ^(origin^). Gunakan tag lain.
    echo.
    goto :ask_tag
)

:ask_code
set "INPUT_CODE="
set /p "INPUT_CODE=Masukkan versionCode baru [Default: %NEXT_VERSION_CODE%]: "
if "%INPUT_CODE%"=="" (
    set "NEW_VERSION_CODE=%NEXT_VERSION_CODE%"
) else (
    set "NEW_VERSION_CODE=%INPUT_CODE%"
)
echo %NEW_VERSION_CODE%| findstr /r "^[1-9][0-9]*$" >nul
if errorlevel 1 (
    echo [ERROR] versionCode harus berupa angka bulat positif.
    goto :ask_code
)

echo.
echo --------------------------------------------------------
echo   Ringkasan Release:
echo   - Tag GitHub   : %REL_TAG%
echo   - Version Name : %REL_VERSION%
echo   - Version Code : %NEW_VERSION_CODE%
echo   - Proses       : Bump versi, commit, push tag ke GitHub
echo                    ^(Build APK ^& Release otomatis di GitHub Actions^)
echo --------------------------------------------------------
set "CONFIRM="
set /p "CONFIRM=Lanjutkan bump versi ^& push tag ke GitHub? [Y/n]: "
if /i "%CONFIRM%"=="n" (
    echo Dibatalkan oleh user.
    goto :end
)

echo.
echo [1/3] Mengupdate versi di package.json, package-lock.json, appVersion.ts, dan build.gradle...
node "scripts\release-version.js" bump "%REL_VERSION%" "%NEW_VERSION_CODE%"
if errorlevel 1 (
    git checkout -- package.json package-lock.json src/config/appVersion.ts android/app/build.gradle >nul 2>&1
    goto :fail
)

echo.
echo [2/3] Commit perubahan versi dan membuat tag "%REL_TAG%"...
git add package.json package-lock.json src/config/appVersion.ts android/app/build.gradle
if errorlevel 1 goto :fail

git diff --cached --quiet
if errorlevel 1 (
    git commit -m "chore(release): %REL_TAG%"
    if errorlevel 1 goto :fail
) else (
    echo [INFO] Tidak ada perubahan versi baru untuk di-commit.
)

git tag -a "%REL_TAG%" -m "Release %REL_TAG%"
if errorlevel 1 goto :fail

echo.
echo [3/3] Push commit dan tag "%REL_TAG%" ke origin...
git push origin HEAD
if errorlevel 1 (
    echo [ERROR] Gagal push commit ke origin. Cek koneksi/akses GitHub.
    goto :fail
)

git push origin "%REL_TAG%"
if errorlevel 1 (
    echo [ERROR] Gagal push tag "%REL_TAG%" ke origin.
    goto :fail
)

echo.
echo ========================================================
echo   SUKSES! Tag %REL_TAG% berhasil di-push ke GitHub.
echo   GitHub Actions sedang menjalankan build APK ^& release.
echo   Cek progresnya di tab Actions pada repository GitHub.
echo ========================================================
echo.
pause
exit /b 0

:fail
echo.
echo [GAGAL] Proses release dihentikan.
echo.
pause
exit /b 1

:end
echo.
pause
exit /b 0
