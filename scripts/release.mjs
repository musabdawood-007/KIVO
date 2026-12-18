/**
 * One-command release: bumps the version everywhere, builds the signed
 * installers and writes the `latest.json` the in-app updater checks.
 *
 *   npm run release -- 0.1.1 "Bug fixes and improvements"
 *
 * Signing key:  ~/.tauri/kivo.key  (+ ~/.tauri/kivo.key.pass)
 * Never commit either file. Upload the two printed artifacts to the GitHub
 * release for the new tag — the updater endpoint reads `latest.json` from
 * `releases/latest`.
 */
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const [version, notes = ""] = process.argv.slice(2);

if (!/^\d+\.\d+\.\d+$/.test(version ?? "")) {
  console.error('Usage: npm run release -- 0.1.1 "release notes"');
  process.exit(1);
}

// --- 1. Bump the version in every place it lives --------------------------
function editFile(rel, pattern, transform) {
  const path = join(root, rel);
  const before = readFileSync(path, "utf8");
  if (!pattern.test(before)) {
    console.error(`release: version field not found in ${rel}`);
    process.exit(1);
  }
  writeFileSync(path, transform(before));
}

const semverJson = /"version":\s*"[^"]+"/;
editFile("package.json", semverJson, (s) =>
  s.replace(semverJson, `"version": "${version}"`),
);
editFile("src-tauri/tauri.conf.json", semverJson, (s) =>
  s.replace(semverJson, `"version": "${version}"`),
);
const semverCargo = /name = "kivo"\r?\nversion = "[^"]+"/;
editFile("src-tauri/Cargo.toml", semverCargo, (s) =>
  s.replace(semverCargo, `name = "kivo"\nversion = "${version}"`),
);
// Keep the shared APP_VERSION (shown in the About section) in sync.
editFile(
  "shared/constants/index.ts",
  /export const APP_VERSION = "[^"]+"/,
  (s) => s.replace(/export const APP_VERSION = "[^"]+"/, `export const APP_VERSION = "${version}"`),
);
console.log(`release: version → ${version}`);

// --- 2. Load .env into process env (release builds must bake the values) --
const envPath = join(root, ".env");
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (match) {
      process.env[match[1]] = match[2];
    }
  }
}

// --- 3. Signing credentials ----------------------------------------------
const keyPath = join(homedir(), ".tauri", "kivo.key");
const passPath = join(homedir(), ".tauri", "kivo.key.pass");
if (!existsSync(keyPath) || !existsSync(passPath)) {
  console.error("release: signing key missing (~/.tauri/kivo.key[.pass])");
  process.exit(1);
}
process.env.TAURI_SIGNING_PRIVATE_KEY = keyPath;
process.env.TAURI_SIGNING_PRIVATE_KEY_PASSWORD = readFileSync(passPath, "utf8").trim();

// --- 3. Build the signed installers ---------------------------------------
console.log("release: building (this takes a few minutes)…");
execSync("npm run tauri:build", { cwd: root, stdio: "inherit" });

// --- 4. Assemble latest.json from the produced .sig -----------------------
const bundleDir = join(root, "src-tauri/target/release/bundle/nsis");
const exeName = `KIVO_${version}_x64-setup.exe`;
const sigPath = join(bundleDir, `${exeName}.sig`);
if (!existsSync(sigPath)) {
  console.error(`release: signature not found (${sigPath})`);
  process.exit(1);
}

const latest = {
  version,
  notes,
  pubdate: new Date().toISOString(),
  platforms: {
    "windows-x86_64": {
      signature: readFileSync(sigPath, "utf8").trim(),
      url: `https://github.com/musabdawood-007/KIVO/releases/download/v${version}/${exeName}`,
    },
  },
};
const latestPath = join(bundleDir, "latest.json");
writeFileSync(latestPath, `${JSON.stringify(latest, null, 2)}\n`);
mkdirSync(join(root, "release"), { recursive: true });
writeFileSync(
  join(root, "release", "latest.json"),
  `${JSON.stringify(latest, null, 2)}\n`,
);

console.log(`
release: done — upload these to https://github.com/musabdawood-007/KIVO/releases/new
  1. ${join(bundleDir, exeName)}
  2. ${latestPath}   (keep the name exactly "latest.json")

The tag must be v${version}. Once published, every installed app picks the
update up on its next launch check.
`);
