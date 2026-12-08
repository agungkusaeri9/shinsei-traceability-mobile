@echo off
setlocal
cd /d "%~dp0"

echo ========================================================
echo   Shinsei Traceability Mobile - Local Build ^& Release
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

where gh >nul 2>&1
if errorlevel 1 (
    echo [ERROR] GitHub CLI ^(gh^) tidak ditemukan di PATH.
    echo         Install dari: https://cli.github.com/
    goto :fail
)

gh auth status >nul 2>&1
if errorlevel 1 (
    echo [ERROR] GitHub CLI belum login. Jalankan perintah ini dulu:
    echo         gh auth login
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

set "REL_NOTES="
set /p "REL_NOTES=Release notes (kosongkan untuk auto-generate dari commit): "

set "APK_FILE_NAME=shinsei-traceability-%REL_TAG%.apk"
set "APK_OUTPUT_DIR=%~dp0android\app\build\outputs\apk\release"
set "APK_RAW_PATH=%APK_OUTPUT_DIR%\app-release.apk"
set "APK_RELEASE_PATH=%APK_OUTPUT_DIR%\%APK_FILE_NAME%"
set "VERSION_JSON_PATH=%APK_OUTPUT_DIR%\version.json"

echo.
echo --------------------------------------------------------
echo   Ringkasan Release:
echo   - Tag GitHub   : %REL_TAG%
echo   - Version Name : %REL_VERSION%
echo   - Version Code : %NEW_VERSION_CODE%
echo   - File APK     : %APK_FILE_NAME%
echo --------------------------------------------------------
set "CONFIRM="
set /p "CONFIRM=Lanjutkan build APK ^& upload ke GitHub Releases? [Y/n]: "
if /i "%CONFIRM%"=="n" (
    echo Dibatalkan oleh user.
    goto :end
)

echo.
echo [1/5] Mengupdate versi di package.json, appVersion.ts, dan build.gradle...
node "scripts\release-version.js" bump "%REL_VERSION%" "%NEW_VERSION_CODE%"
if errorlevel 1 goto :fail

echo.
echo [2/5] Menjalankan Gradle assembleRelease ^(butuh beberapa menit^)...
pushd "%~dp0android"
call gradlew.bat assembleRelease
set "BUILD_ERR=%ERRORLEVEL%"
popd
if not "%BUILD_ERR%"=="0" (
    echo [ERROR] Build APK gagal. Mengembalikan perubahan versi...
    git checkout -- package.json src/config/appVersion.ts android/app/build.gradle
    goto :fail
)

if not exist "%APK_RAW_PATH%" (
    echo [ERROR] File APK tidak ditemukan di: "%APK_RAW_PATH%"
    goto :fail
)

echo.
echo [3/5] Menyiapkan file APK ^& metadata version.json...
copy /y "%APK_RAW_PATH%" "%APK_RELEASE_PATH%" >nul
if errorlevel 1 (
    echo [ERROR] Gagal menyalin file APK ke "%APK_RELEASE_PATH%".
    goto :fail
)

node "scripts\release-version.js" metadata "%REL_VERSION%" "%NEW_VERSION_CODE%" "%REL_TAG%" "%APK_FILE_NAME%" "%VERSION_JSON_PATH%"
if errorlevel 1 goto :fail

echo.
echo [4/5] Commit perubahan versi, buat tag "%REL_TAG%", dan push ke origin...
git add package.json src/config/appVersion.ts android/app/build.gradle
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
echo [5/5] Membuat GitHub Release ^& mengupload APK...
if "%REL_NOTES%"=="" (
    gh release create "%REL_TAG%" "%APK_RELEASE_PATH%" "%VERSION_JSON_PATH%" --title "%REL_TAG%" --generate-notes
) else (
    gh release create "%REL_TAG%" "%APK_RELEASE_PATH%" "%VERSION_JSON_PATH%" --title "%REL_TAG%" --notes "%REL_NOTES%"
)
if errorlevel 1 (
    echo [ERROR] Gagal membuat GitHub Release atau mengupload asset.
    goto :fail
)

echo.
echo ========================================================
echo   SUKSES! Release %REL_TAG% berhasil di-upload ke GitHub.
echo   File APK lokal: %APK_RELEASE_PATH%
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
