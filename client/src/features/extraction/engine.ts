/**
 * DataSift extraction engine (pure, framework-free).
 *
 * Path model: dot notation for object keys, `[]` for array descent.
 *   user.name          -> data.user.name
 *   orders[].price     -> every data.orders[i].price
 *   [].id              -> data[i].id  (when the root itself is an array)
 *
 * Selection is expressed as a set of LEAF paths. Container inclusion is
 * reconstructed automatically during extraction. This keeps the door open for
 * future AI selection: an LLM only needs to emit a list of leaf paths.
 */
import type { FieldNode, FlattenMode, JsonValueType } from '@/types';

export type Json = unknown;

const OMIT = Symbol('omit');

// ---------- type helpers ----------

export function getType(value: Json): JsonValueType {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  const t = typeof value;
  if (t === 'object') return 'object';
  if (t === 'number') return 'number';
  if (t === 'boolean') return 'boolean';
  return 'string';
}

function isPlainObject(v: Json): v is Record<string, Json> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

// ---------- field tree ----------

const ARRAY_SAMPLE_LIMIT = 100;

/** Merge object keys across array elements so the tree shows every possible field. */
function mergeArraySample(arr: Json[]): Json {
  let merged: Json | undefined;
  for (const el of arr.slice(0, ARRAY_SAMPLE_LIMIT)) {
    if (isPlainObject(el)) {
      merged = isPlainObject(merged) ? deepMergeShape(merged, el) : { ...el };
    } else if (Array.isArray(el)) {
      if (merged === undefined) merged = mergeArraySample(el);
    } else if (merged === undefined) {
      merged = el;
    }
  }
  return merged;
}

function deepMergeShape(a: Record<string, Json>, b: Record<string, Json>): Record<string, Json> {
  const out: Record<string, Json> = { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (isPlainObject(v) && isPlainObject(out[k])) {
      out[k] = deepMergeShape(out[k] as Record<string, Json>, v);
    } else if (!(k in out) || out[k] === null || out[k] === undefined) {
      out[k] = v;
    }
  }
  return out;
}

function buildNodes(value: Json, basePath: string): FieldNode[] {
  if (!isPlainObject(value)) return [];
  return Object.entries(value).map(([key, val]) => {
    const path = basePath ? `${basePath}.${key}` : key;
    return makeNode(key, path, val);
  });
}

function makeNode(key: string, path: string, value: Json): FieldNode {
  const type = getType(value);
  const node: FieldNode = { path, key, type };

  if (type === 'object') {
    const children = buildNodes(value, path);
    if (children.length) node.children = children;
  } else if (type === 'array') {
    const sample = mergeArraySample(value as Json[]);
    const itemPath = `${path}[]`;
    if (isPlainObject(sample)) {
      const children = buildNodes(sample, itemPath);
      if (children.length) {
        node.isArrayItem = true;
        node.children = children;
      }
    }
    // array of primitives -> node stays a selectable leaf
  }
  return node;
}

export function buildFieldTree(data: Json): FieldNode[] {
  if (Array.isArray(data)) {
    const sample = mergeArraySample(data);
    if (isPlainObject(sample)) return buildNodes(sample, '[]');
    return [];
  }
  if (isPlainObject(data)) return buildNodes(data, '');
  return [];
}

/** All selectable leaf paths (nodes without children). */
export function collectLeafPaths(nodes: FieldNode[]): string[] {
  const out: string[] = [];
  const walk = (list: FieldNode[]) => {
    for (const n of list) {
      if (n.children && n.children.length) walk(n.children);
      else out.push(n.path);
    }
  };
  walk(nodes);
  return out;
}

/** Leaf paths beneath (and including) a given node — powers "select entire object". */
export function leafPathsUnder(node: FieldNode): string[] {
  if (!node.children || !node.children.length) return [node.path];
  return node.children.flatMap(leafPathsUnder);
}

// ---------- extraction ----------

/** Return a pruned copy of `data` keeping only selected leaf paths, preserving structure. */
export function extractSelected(data: Json, selected: Iterable<string>): Json {
  const set = selected instanceof Set ? selected : new Set(selected);
  const result = prune(data, '', set);
  return result === OMIT ? (Array.isArray(data) ? [] : {}) : result;
}

function prune(value: Json, path: string, selected: Set<string>): Json | typeof OMIT {
  const type = getType(value);

  if (type === 'array') {
    if (selected.has(path)) return value; // whole array-of-primitives selected
    const elemPath = `${path}[]`;
    const mapped = (value as Json[])
      .map((el) => prune(el, elemPath, selected))
      .filter((v) => v !== OMIT);
    return mapped.length ? mapped : OMIT;
  }

  if (type === 'object') {
    if (selected.has(path)) return value;
    const out: Record<string, Json> = {};
    for (const [k, v] of Object.entries(value as Record<string, Json>)) {
      const childPath = path ? `${path}.${k}` : k;
      const pruned = prune(v, childPath, selected);
      if (pruned !== OMIT) out[k] = pruned;
    }
    return Object.keys(out).length ? out : OMIT;
  }

  // primitive / null
  return selected.has(path) ? value : OMIT;
}

// ---------- transform (rename + flatten) ----------

export interface TransformOptions {
  flattenMode?: FlattenMode;
  renames?: Record<string, string>;
}

/** Shape the pruned structure into final output: apply flatten mode + renames. */
export function applyTransform(pruned: Json, opts: TransformOptions = {}): Json {
  const { flattenMode = 'none', renames = {} } = opts;
  return shape(pruned, flattenMode, renames, '');
}

function keyFor(
  canonicalPath: string,
  key: string,
  mode: FlattenMode,
  renames: Record<string, string>,
  rootPath: string
): string {
  if (renames[canonicalPath]) return renames[canonicalPath];
  if (mode === 'shallow') return key;
  if (mode === 'dot') {
    return rootPath ? canonicalPath.slice(rootPath.length + 1) : canonicalPath;
  }
  return key;
}

function shape(
  value: Json,
  mode: FlattenMode,
  renames: Record<string, string>,
  path: string
): Json {
  if (Array.isArray(value)) {
    const elemPath = `${path}[]`;
    return value.map((v) => shape(v, mode, renames, elemPath));
  }

  if (isPlainObject(value)) {
    if (mode === 'none') {
      const out: Record<string, Json> = {};
      for (const [k, v] of Object.entries(value)) {
        const cp = path ? `${path}.${k}` : k;
        out[renames[cp] || k] = shape(v, mode, renames, cp);
      }
      return out;
    }
    // dot / shallow: collapse object nesting into a single level (arrays preserved)
    const out: Record<string, Json> = {};
    flattenInto(value, mode, renames, path, path, out);
    return out;
  }

  return value;
}

function flattenInto(
  obj: Record<string, Json>,
  mode: FlattenMode,
  renames: Record<string, string>,
  path: string,
  rootPath: string,
  out: Record<string, Json>
) {
  for (const [k, v] of Object.entries(obj)) {
    const cp = path ? `${path}.${k}` : k;
    if (isPlainObject(v)) {
      flattenInto(v, mode, renames, cp, rootPath, out);
    } else if (Array.isArray(v)) {
      // Keep arrays as arrays; shape their elements recursively.
      out[keyFor(cp, k, mode, renames, rootPath)] = shape(v, mode, renames, cp);
    } else {
      out[keyFor(cp, k, mode, renames, rootPath)] = v;
    }
  }
}

// Convenience wrappers matching the documented API.
export function renameFields(pruned: Json, renames: Record<string, string>): Json {
  return applyTransform(pruned, { flattenMode: 'none', renames });
}

export function flatten(pruned: Json, mode: FlattenMode): Json {
  return applyTransform(pruned, { flattenMode: mode });
}

// ---------- CSV ----------

function csvEscape(value: Json): string {
  if (value === null || value === undefined) return '';
  let str: string;
  if (typeof value === 'object') str = JSON.stringify(value);
  else str = String(value);
  if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

/** Convert a JSON value to CSV. Array of objects -> rows; single object -> one row. */
export function toCSV(data: Json): string {
  const rows: Record<string, Json>[] = Array.isArray(data)
    ? (data.filter(isPlainObject) as Record<string, Json>[])
    : isPlainObject(data)
      ? [data]
      : [];

  if (!rows.length) return '';

  // Column union, preserving first-seen order.
  const columns: string[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!seen.has(key)) {
        seen.add(key);
        columns.push(key);
      }
    }
  }

  const header = columns.map(csvEscape).join(',');
  const body = rows
    .map((row) => columns.map((col) => csvEscape(row[col])).join(','))
    .join('\n');

  return `${header}\n${body}`;
}

/** Count rows an export would produce (for analytics / labels). */
export function countRows(data: Json): number {
  if (Array.isArray(data)) return data.length;
  if (isPlainObject(data)) return 1;
  return 0;
}
