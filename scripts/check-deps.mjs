// Dependency check for the new app in app/. No dependencies. Run: node scripts/check-deps.mjs
//
// What this script checks:
//   1. Every package in app/package.json is in app/deps-allowlist.json.
//   2. Every version is exact (for example "19.1.0"), not a range.
//   3. app/package.json pins the package manager ("packageManager": "pnpm@x.y.z").
// If app/package.json does not exist, the script passes. The legacy page has no dependencies.
// To add a package: the owner adds its name to the allowlist in a separate pull request.

import { existsSync, readFileSync } from 'node:fs';

const PACKAGE = new URL('../app/package.json', import.meta.url);
const ALLOWLIST = new URL('../app/deps-allowlist.json', import.meta.url);
// A version is exact when it is "major.minor.patch" with an optional pre-release tag.
const EXACT = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;
const MANAGER = /^pnpm@\d+\.\d+\.\d+$/;
// Sections of package.json and the allowlist list that belongs to each section.
const SECTIONS = ['dependencies', 'devDependencies'];
// These sections hide packages from the check. They are not allowed.
const FORBIDDEN_SECTIONS = ['optionalDependencies', 'peerDependencies', 'bundledDependencies', 'bundleDependencies'];

if (!existsSync(PACKAGE)) {
  console.log('app/package.json does not exist. Nothing to check.');
  process.exit(0);
}

const errors = [];
const fail = (message) => errors.push(message);

function readJson(url, label) {
  try {
    return JSON.parse(readFileSync(url, 'utf8'));
  } catch (error) {
    fail(`Cannot read ${label}: ${error.message}`);
    return null;
  }
}

const pkg = readJson(PACKAGE, 'app/package.json');
const allow = readJson(ALLOWLIST, 'app/deps-allowlist.json');

if (pkg && allow) {
  for (const section of SECTIONS) {
    if (!Array.isArray(allow[section])) {
      fail(`app/deps-allowlist.json needs a list named "${section}".`);
    }
  }
  for (const section of FORBIDDEN_SECTIONS) {
    if (pkg[section] !== undefined) {
      fail(`app/package.json has "${section}". Use "dependencies" or "devDependencies" only.`);
    }
  }
  if (!MANAGER.test(String(pkg.packageManager ?? ''))) {
    fail('app/package.json needs "packageManager": "pnpm@x.y.z" with an exact version.');
  }
  for (const section of SECTIONS) {
    const allowed = new Set(Array.isArray(allow[section]) ? allow[section] : []);
    for (const [name, version] of Object.entries(pkg[section] ?? {})) {
      if (!allowed.has(name)) {
        fail(`"${name}" (${section}) is not in the allowlist section "${section}".`);
      }
      if (typeof version !== 'string' || !EXACT.test(version)) {
        fail(`"${name}" (${section}) has the version "${version}". Pin an exact version, for example "1.2.3".`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error('Dependency check failed:');
  for (const message of errors) console.error(`  - ${message}`);
  process.exit(1);
}
console.log('Dependency check passed.');
