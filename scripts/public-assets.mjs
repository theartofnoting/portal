/** Allowlist of public source files and of every key path in public JSON. Unknown means refused. */
import fs from 'node:fs';
import path from 'node:path';

export function listFiles(dir) {
  return fs.readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => !e.isDirectory())
    .map((e) => {
      const full = path.join(e.parentPath, e.name);
      if (!e.isFile()) throw new Error(`${full} is not a regular file`);
      return path.relative(dir, full).split(path.sep).join('/');
    })
    .sort();
}

const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);

/** Every key path with its type, e.g. "hero.metaVi string". Path parts are JSON-quoted when unusual. */
export function shapeOf(value, at = '$', seen = new Set()) {
  seen.add(`${at} ${typeOf(value)}`);
  if (Array.isArray(value)) value.forEach((v) => shapeOf(v, `${at}[]`, seen));
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) shapeOf(v, `${at}.${/^\w+$/.test(k) ? k : JSON.stringify(k)}`, seen);
  }
  return seen;
}

/** Snapshot = { files: [...], json: { "data/x.json": ["$ object", ...] } } */
export function snapshotOf(dir) {
  const files = listFiles(dir);
  const json = {};
  for (const f of files.filter((x) => x.endsWith('.json'))) json[f] = [...shapeOf(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))].sort();
  return { files, json };
}

/** Compares a folder with the reviewed snapshot; `ignore` lists files checked elsewhere. */
export function assetErrors(dir, snapshot, ignore = () => false) {
  const errors = [];
  const files = listFiles(dir).filter((f) => !ignore(f));
  for (const f of files) if (!snapshot.files.includes(f)) errors.push(`unknown asset ${f}`);
  for (const f of snapshot.files) if (!files.includes(f)) errors.push(`missing asset ${f}`);
  for (const f of files.filter((x) => x.endsWith('.json'))) {
    const allowed = new Set(snapshot.json[f] || []);
    try {
      for (const p of shapeOf(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))) if (!allowed.has(p)) errors.push(`${f}: unknown field ${p}`);
    } catch {
      errors.push(`${f}: not valid JSON`);
    }
  }
  return errors;
}
