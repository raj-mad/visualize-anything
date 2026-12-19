#!/usr/bin/env node
// Evidence-marked scan of a repo/directory or a single text file. Zero dependencies.
// Usage: node extract.mjs <path> [--max-files 400] [--max-lines 400]
import fs from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? Number(argv.splice(i, 2)[1]) : d; };
const MAX_FILES = opt('--max-files', 400), MAX_LINES = opt('--max-lines', 400);
const target = argv[0];
if (!target) { console.error('usage: node extract.mjs <path>'); process.exit(2); }

const SKIP = new Set(['node_modules', '.git', 'dist', 'build', 'target', '.next', '__pycache__', '.venv', 'venv', 'vendor', 'coverage', '.idea', '.gradle', 'bin', 'obj']);
const CODE = /\.(m?[jt]sx?|py|go|java|kt|rs|rb|php|cs|swift|scala|c|cc|cpp|h|hpp)$/;
const MANIFEST = /^(package\.json|pom\.xml|build\.gradle(\.kts)?|requirements\.txt|pyproject\.toml|go\.mod|Cargo\.toml|Gemfile|composer\.json|Dockerfile|docker-compose\.ya?ml|Makefile|\.env\.example|serverless\.ya?ml|openapi\.(ya?ml|json)|schema\.(sql|prisma|graphql)|README\.md)$/i;
const INFRA = /\.(tf|ya?ml)$|^Jenkinsfile$|\.github[\\/]workflows/;

const stat = fs.statSync(target);
if (stat.isFile()) { dumpFile(target, 'FILE'); process.exit(0); }

const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name.startsWith('.') && e.name !== '.github') continue;
    if (SKIP.has(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p); else if (files.length < MAX_FILES * 5) files.push(p);
  }
})(target);
const rel = p => path.relative(target, p).replace(/\\/g, '/');

console.log(`# TREE (${files.length} files)`);
const dirs = {};
files.forEach(f => { const d = path.dirname(rel(f)); dirs[d] = (dirs[d] || 0) + 1; });
Object.keys(dirs).sort().forEach(d => console.log(`${d}/  (${dirs[d]})`));

const byExt = {};
files.forEach(f => { const x = path.extname(f) || path.basename(f); byExt[x] = (byExt[x] || 0) + 1; });
console.log('\n# LANGUAGES / TYPES\n' + Object.entries(byExt).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${k}: ${v}`).join(', '));

console.log('\n# MANIFESTS AND INFRA (read these first)');
files.filter(f => MANIFEST.test(path.basename(f)) || INFRA.test(rel(f))).slice(0, 40).forEach(f => dumpFile(f, 'MANIFEST', 60));

console.log('\n# ENTRY POINTS (heuristic)');
const entry = /(^|\/)(main|index|app|server|cli|manage|__main__|handler|lambda_function)\.[a-z]+$|Application\.java$|@SpringBootApplication|if __name__ == ['"]__main__['"]|app\.(listen|get|post)\(|@(Get|Post|Put|Delete|Request)Mapping|@app\.route|router\.(get|post)|http\.HandleFunc|addEventListener\(['"]fetch|@KafkaListener|cron\(|schedule\./;
const imports = {};
let n = 0;
for (const f of files.filter(f => CODE.test(f))) {
  if (n++ > MAX_FILES) break;
  let text; try { text = fs.readFileSync(f, 'utf8'); } catch { continue; }
  const lines = text.split(/\r?\n/);
  lines.forEach((l, i) => { if (entry.test(l) || (i === 0 && entry.test(rel(f)))) console.log(`${rel(f)}:${i + 1}: ${l.trim().slice(0, 120)}`); });
  lines.forEach(l => {
    const tos = resolveImports(l, rel(f));
    tos.forEach(to => { if (to !== rel(f)) { const k = `${rel(f)} -> ${to}`; imports[k] = (imports[k] || 0) + 1; } });
  });
}
console.log('\n# IMPORT EDGES (file -> file inside this repo; Python, JS/TS, Java/Kotlin)');
Object.entries(imports).sort((a, b) => b[1] - a[1]).slice(0, 60).forEach(([k, v]) => console.log(`${k}  ×${v}`));

console.log('\n# EXTERNAL CALLS / CONFIG HINTS');
const hint = /(https?:\/\/[^\s'"`)]+|process\.env\.\w+|os\.environ\[?['"]?\w+|getenv\(['"]\w+|jdbc:[^\s'"]+|redis:\/\/|amqp:\/\/|kafka|s3:\/\/|SELECT .* FROM|CREATE TABLE \w+)/i;
let hc = 0;
for (const f of files.filter(f => CODE.test(f) || /\.(sql|ya?ml|env|properties)$/.test(f))) {
  if (hc > 80) break;
  let text; try { text = fs.readFileSync(f, 'utf8'); } catch { continue; }
  text.split(/\r?\n/).forEach((l, i) => { if (hc <= 80 && hint.test(l) && !/^\s*(\/\/|#)/.test(l)) { hc++; console.log(`${rel(f)}:${i + 1}: ${l.trim().slice(0, 140)}`); } });
}
console.log('\n# NEXT: read the entry points and 2-3 flows end to end, then write model.json (see references/sources.md).');

function dumpFile(f, tag, limit = MAX_LINES) {
  let text; try { text = fs.readFileSync(f, 'utf8'); } catch (e) { console.log(`[${tag}] ${f}: unreadable (${e.code}); binary/PDF/Office files need a dedicated skill`); return; }
  if (text.includes('\u0000')) { console.log(`[${tag}] ${f}: binary file; use a PDF/Office skill`); return; }
  console.log(`\n===== [${tag}] ${tag === 'FILE' ? f : rel(f)} =====`);
  text.split(/\r?\n/).slice(0, limit).forEach((l, i) => console.log(`${String(i + 1).padStart(4)}| ${l}`));
}

// Resolve one import line to repo-relative files that exist. Misses are silent (external packages).
function resolveImports(line, from) {
  const known = resolveImports.known || (resolveImports.known = new Set(files.map(rel)));
  const out = new Set();
  const tryPaths = base => { for (const x of ['', '.py', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.java', '.kt', '.go', '/__init__.py', '/index.ts', '/index.js']) if (known.has(base + x)) { out.add(base + x); return true; } return false; };
  let m;
  if ((m = line.match(/^\s*from\s+([\w.]+)\s+import\s+([\w, *]+)/))) {            // python: from a.b import c
    const dots = m[1].match(/^\.*/)[0].length, mod = m[1].slice(dots).split('.').filter(Boolean);
    const root = dots ? path.posix.join(path.posix.dirname(from), ...Array(dots - 1).fill('..')) : '.';
    const base = path.posix.normalize(path.posix.join(root, ...mod));
    if (!tryPaths(base)) m[2].split(',').forEach(n => tryPaths(base + '/' + n.trim()));
  } else if ((m = line.match(/^\s*import\s+([\w.]+)/)) && /\.py$/.test(from)) tryPaths(m[1].split('.').join('/'));
  else if ((m = line.match(/(?:from|import|require\()\s*\(?\s*['\"](\.{1,2}\/[^'\"]+)['\"]/))) tryPaths(path.posix.normalize(path.posix.join(path.posix.dirname(from), m[1])));
  else if ((m = line.match(/^\s*import\s+(?:static\s+)?([\w.]+);/))) { const p = m[1].split('.').join('/'); for (const k of known) if (k.endsWith(p + '.java') || k.endsWith(p + '.kt')) out.add(k); }
  return [...out];
}
