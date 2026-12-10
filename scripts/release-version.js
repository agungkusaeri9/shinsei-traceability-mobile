'use strict';

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const PACKAGE_JSON_PATH = path.join(ROOT_DIR, 'package.json');
const PACKAGE_LOCK_PATH = path.join(ROOT_DIR, 'package-lock.json');
const APP_VERSION_PATH = path.join(ROOT_DIR, 'src', 'config', 'appVersion.ts');
const BUILD_GRADLE_PATH = path.join(ROOT_DIR, 'android', 'app', 'build.gradle');

function readCurrentInfo() {
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, 'utf8'));
  const gradleContent = fs.readFileSync(BUILD_GRADLE_PATH, 'utf8');

  const codeMatch = gradleContent.match(/^\s*versionCode\s+(\d+)/m);
  const nameMatch = gradleContent.match(/^\s*versionName\s+"([^"]+)"/m);

  if (!codeMatch || !nameMatch) {
    throw new Error('Could not find versionCode or versionName in android/app/build.gradle');
  }

  return {
    packageVersion: pkg.version,
    versionCode: parseInt(codeMatch[1], 10),
    versionName: nameMatch[1],
  };
}

function normalizeAndValidateTag(rawInput) {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) {
    throw new Error('Tag tidak boleh kosong.');
  }

  const version = trimmed.startsWith('v') || trimmed.startsWith('V')
    ? trimmed.slice(1)
    : trimmed;

  const semverPattern = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
  if (!semverPattern.test(version)) {
    throw new Error(
      `Format tag "${trimmed}" tidak valid. Gunakan format seperti v1.4.2 atau 1.4.2.`
    );
  }

  return {
    tag: `v${version}`,
    version,
  };
}

function bumpVersion(version, versionCodeRaw) {
  const versionCode = parseInt(versionCodeRaw, 10);
  if (!Number.isInteger(versionCode) || versionCode <= 0) {
    throw new Error(`versionCode tidak valid: ${versionCodeRaw}`);
  }

  // 1. Update package.json
  const pkgRaw = fs.readFileSync(PACKAGE_JSON_PATH, 'utf8');
  const pkgUpdated = pkgRaw.replace(
    /("version"\s*:\s*")[^"]+(")/,
    `$1${version}$2`
  );
  if (pkgUpdated === pkgRaw && JSON.parse(pkgRaw).version !== version) {
    throw new Error('Gagal mengupdate version di package.json');
  }
  fs.writeFileSync(PACKAGE_JSON_PATH, pkgUpdated, 'utf8');

  // 1b. Update package-lock.json so npm ci stays in sync across releases
  if (fs.existsSync(PACKAGE_LOCK_PATH)) {
    const lockRaw = fs.readFileSync(PACKAGE_LOCK_PATH, 'utf8');
    const eol = lockRaw.includes('\r\n') ? '\r\n' : '\n';
    const lockJson = JSON.parse(lockRaw);
    lockJson.version = version;
    if (lockJson.packages && lockJson.packages['']) {
      lockJson.packages[''].version = version;
    }
    const lockFormatted = JSON.stringify(lockJson, null, 2).replace(/\n/g, eol) + eol;
    fs.writeFileSync(PACKAGE_LOCK_PATH, lockFormatted, 'utf8');
  }

  // 2. Update src/config/appVersion.ts
  const appVersionRaw = fs.readFileSync(APP_VERSION_PATH, 'utf8');
  const appVersionUpdated = appVersionRaw.replace(
    /(export\s+const\s+APP_VERSION\s*=\s*['"])[^'"]+(['"];?)/,
    `$1${version}$2`
  );
  if (appVersionUpdated === appVersionRaw && !appVersionRaw.includes(version)) {
    throw new Error('Gagal mengupdate APP_VERSION di src/config/appVersion.ts');
  }
  fs.writeFileSync(APP_VERSION_PATH, appVersionUpdated, 'utf8');

  // 3. Update android/app/build.gradle
  const gradleRaw = fs.readFileSync(BUILD_GRADLE_PATH, 'utf8');
  let gradleUpdated = gradleRaw.replace(
    /^(\s*versionCode\s+)\d+/m,
    `$1${versionCode}`
  );
  gradleUpdated = gradleUpdated.replace(
    /^(\s*versionName\s+)"[^"]+"/m,
    `$1"${version}"`
  );
  if (
    !new RegExp(`versionCode\\s+${versionCode}`).test(gradleUpdated) ||
    !new RegExp(`versionName\\s+"${version.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`).test(gradleUpdated)
  ) {
    throw new Error('Gagal mengupdate versionCode/versionName di android/app/build.gradle');
  }
  fs.writeFileSync(BUILD_GRADLE_PATH, gradleUpdated, 'utf8');

  console.log(`Updated version -> ${version} (versionCode: ${versionCode})`);
}

function writeMetadata(version, versionCodeRaw, tag, apkFileName, outPath) {
  const metadata = {
    version,
    versionCode: parseInt(versionCodeRaw, 10),
    tag,
    apkFileName,
    releasedAt: new Date().toISOString(),
  };
  fs.writeFileSync(outPath, JSON.stringify(metadata, null, 2) + '\n', 'utf8');
}

function main() {
  const [, , command, ...args] = process.argv;

  switch (command) {
    case 'info': {
      const info = readCurrentInfo();
      const nextCode = info.versionCode + 1;
      console.log(`PACKAGE_VERSION=${info.packageVersion}`);
      console.log(`VERSION_NAME=${info.versionName}`);
      console.log(`VERSION_CODE=${info.versionCode}`);
      console.log(`NEXT_VERSION_CODE=${nextCode}`);
      break;
    }
    case 'validate': {
      const { tag, version } = normalizeAndValidateTag(args[0]);
      console.log(`REL_TAG=${tag}`);
      console.log(`REL_VERSION=${version}`);
      break;
    }
    case 'bump': {
      if (args.length < 2) {
        throw new Error('Usage: bump <version> <versionCode>');
      }
      bumpVersion(args[0], args[1]);
      break;
    }
    case 'metadata': {
      if (args.length < 5) {
        throw new Error('Usage: metadata <version> <versionCode> <tag> <apkFileName> <outPath>');
      }
      writeMetadata(args[0], args[1], args[2], args[3], args[4]);
      break;
    }
    default:
      throw new Error(`Unknown command: ${command}`);
  }
}

try {
  main();
} catch (err) {
  console.error(`[ERROR] ${err.message}`);
  process.exit(1);
}
