// Verifies that every public download reference matches release.json (the single source of truth).
// Usage: node tools/check-release.mjs          (local files only)
//        node tools/check-release.mjs --live   (also checks GitHub "latest" and the published .sha256)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const release = JSON.parse(readFileSync(join(root, 'release.json'), 'utf8'));
const read = (file) => readFileSync(join(root, file), 'utf8');
const failures = [];
const check = (ok, message) => { if (!ok) failures.push(message); };

const { version, tag, installer, downloadUrl, releaseNotesUrl, sha256 } = release;
check(/^\d+\.\d+\.\d+$/.test(version) && tag === `v${version}` && installer === `DRIFTR-Setup-${version}.exe`, 'release.json version, tag and installer agree');
check(downloadUrl === `https://github.com/aliriojunior/DRIFTR/releases/download/${tag}/${installer}`, 'downloadUrl matches tag and installer');
check(releaseNotesUrl === `https://github.com/aliriojunior/DRIFTR/releases/tag/${tag}`, 'releaseNotesUrl matches tag');
check(/^[0-9A-F]{64}$/.test(sha256), 'sha256 is 64 uppercase hex characters');

const html = read('index.html');
const script = read('script.js');
const downloads = html.match(/https:\/\/github\.com\/aliriojunior\/DRIFTR\/releases\/download\/[^"']+/g) ?? [];
check(downloads.length > 0 && downloads.every((url) => url === downloadUrl), `every installer link is ${downloadUrl} (found ${[...new Set(downloads)].join(', ')})`);
const tags = html.match(/https:\/\/github\.com\/aliriojunior\/DRIFTR\/releases\/tag\/[^"']+/g) ?? [];
check(tags.every((url) => url === releaseNotesUrl), `every release-notes link is ${releaseNotesUrl}`);
check(html.includes(`Get-FileHash -LiteralPath .\\${installer} -Algorithm SHA256`), 'verification command names the installer');
check(html.includes(`<code>${sha256}</code>`), 'published SHA-256 matches release.json');
const hashes = html.match(/\b[0-9A-F]{64}\b/g) ?? [];
check(hashes.every((hash) => hash === sha256), 'no other SHA-256 is published');
for (const text of [html, script]) {
  const versions = [...text.matchAll(/(?:Version|Versão|Notas da versão) (\d+\.\d+\.\d+)/g)].map((match) => match[1]);
  check(versions.every((found) => found === version), `release texts name ${version} (found ${[...new Set(versions)].join(', ')})`);
}

if (process.argv.includes('--live')) {
  const latest = await (await fetch('https://api.github.com/repos/aliriojunior/DRIFTR/releases/latest', { headers: { 'User-Agent': 'driftr-release-check' } })).json();
  check(latest.tag_name === tag, `GitHub latest release is ${tag} (found ${latest.tag_name})`);
  const published = await (await fetch(`${downloadUrl}.sha256`)).text();
  check(published.trim() === `${sha256}  ${installer}`, 'published .sha256 matches release.json');
}

if (failures.length) {
  for (const failure of failures) console.error(`FAIL: ${failure}`);
  process.exit(1);
}
console.log(`Release metadata OK: DRIFTR ${version} (${sha256}).`);
