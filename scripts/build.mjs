#!/usr/bin/env node
// Validate a visual model (JSON) and render it into one self-contained, interactive HTML file.
// Usage: node build.mjs <model.json> <out.html> [--level 1|2|3]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const li = args.indexOf('--level');
const level = li >= 0 ? Number(args.splice(li, 2)[1]) : 2;
const [modelPath, outPath] = args;
if (!modelPath || !outPath) { console.error('usage: node build.mjs <model.json> <out.html> [--level 1|2|3]'); process.exit(2); }

const M = JSON.parse(fs.readFileSync(modelPath, 'utf8'));
const errors = [], warns = [];
const ids = new Map();
for (const n of M.nodes || []) {
  if (!n.id || !n.label) errors.push(`node needs id and label: ${JSON.stringify(n).slice(0, 80)}`);
  if (ids.has(n.id)) errors.push(`duplicate node id: ${n.id}`);
  ids.set(n.id, n);
  if (![1, 2, 3].includes(n.level)) errors.push(`node ${n.id}: level must be 1, 2 or 3`);
}
for (const n of M.nodes || []) {
  if (n.parent) {
    const p = ids.get(n.parent);
    if (!p) errors.push(`node ${n.id}: unknown parent ${n.parent}`);
    else if (p.level !== n.level - 1) errors.push(`node ${n.id} (level ${n.level}) needs a parent exactly one level up (level ${n.level - 1}); ${p.id} is level ${p.level}`);
  } else if (n.level > 1) {
    warns.push(`node ${n.id} is level ${n.level} with no parent: its edges vanish at lower levels (add "parent" so they roll up)`);
  }
}
const gids = new Set((M.groups || []).map(g => g.id));
for (const n of M.nodes || []) if (n.group && !gids.has(n.group)) errors.push(`node ${n.id}: unknown group ${n.group}`);
for (const e of M.edges || []) {
  if (!ids.has(e.from) || !ids.has(e.to)) errors.push(`edge ${e.from} -> ${e.to}: unknown node`);
  if (!e.label) warns.push(`edge ${e.from} -> ${e.to} has no label (say what flows or happens)`);
}
if (!(M.edges || []).some(e => e.basic)) warns.push('no edge has a "basic" label; the Basic view shows ONLY edges that have one (add them to the 4-7 edges that tell the main story)');
const count = l => (M.nodes || []).filter(n => n.level <= l).length;
if (count(1) > 9) warns.push(`Basic view has ${count(1)} nodes; aim for 5-7 so a newcomer can hold it in their head`);
if (count(2) > 30) warns.push(`Intermediate view has ${count(2)} nodes; consider moving some to level 3`);
if (!M.story || M.story.length < 3) warns.push('add a "story" (3-6 plain sentences) for the Basic view');
for (const n of M.nodes || []) {
  if (!n.basic && n.level === 1) warns.push(`node ${n.id}: level-1 nodes need a one-sentence "basic" explanation`);
  if (!(n.evidence || []).length && n.confidence !== 'assumed' && n.confidence !== 'inferred') warns.push(`node ${n.id}: no evidence and not marked inferred/assumed (every claim should trace to the source or admit it is a guess)`);
}
// Connectivity check per level, mirroring the viewer's collapse rules
for (const L of [1, 2, 3]) {
  const lv = n => n.level || 2, byId = Object.fromEntries((M.nodes || []).map(n => [n.id, n]));
  const vis = id => { let n = byId[id]; while (n && lv(n) > L) n = n.parent ? byId[n.parent] : null; return n && n.id; };
  const expanded = new Set((M.nodes || []).filter(n => lv(n) <= L && n.parent).map(n => n.parent));
  const shown = (M.nodes || []).filter(n => lv(n) <= L && !expanded.has(n.id));
  const touched = new Set();
  for (const e of M.edges || []) {
    if (L === 1 && !e.basic) continue;
    const f = vis(e.from), t = vis(e.to);
    if (!f || !t || f === t || expanded.has(f) || expanded.has(t)) continue;
    if (f === e.from && t === e.to && (e.level || 1) > L) continue;
    touched.add(f); touched.add(t);
  }
  const lonely = shown.filter(n => !touched.has(n.id)).map(n => n.id);
  if (lonely.length && shown.length > 1) warns.push(`level ${L}: no edges reach ${lonely.join(', ')} (edges on an expanded parent are dropped; write edges between leaf nodes so they roll up)`);
}
console.log(`nodes: L1=${count(1)} L2=${count(2)} L3=${count(3)} | edges: ${(M.edges || []).length}`);
warns.forEach(w => console.log('warn:  ' + w));
if (errors.length) { errors.forEach(e => console.error('ERROR: ' + e)); process.exit(1); }

const here = path.dirname(fileURLToPath(import.meta.url));
const tpl = fs.readFileSync(path.join(here, '..', 'assets', 'template.html'), 'utf8');
const json = JSON.stringify(M).replace(/</g, '\\u003c');
const html = tpl.replace('__TITLE__', () => String(M.title || 'Visual').replace(/[<&]/g, '')).replace('__LEVEL__', String(level)).replace('__MODEL__', () => json);
fs.writeFileSync(outPath, html);
console.log('wrote ' + outPath);
