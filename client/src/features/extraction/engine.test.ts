import { describe, it, expect } from 'vitest';
import {
  buildFieldTree,
  collectLeafPaths,
  extractSelected,
  applyTransform,
  toCSV,
  getType,
} from './engine';

describe('getType', () => {
  it('classifies JSON values', () => {
    expect(getType(null)).toBe('null');
    expect(getType([])).toBe('array');
    expect(getType({})).toBe('object');
    expect(getType('x')).toBe('string');
    expect(getType(1)).toBe('number');
    expect(getType(true)).toBe('boolean');
  });
});

describe('buildFieldTree', () => {
  it('builds nested paths for objects', () => {
    const tree = buildFieldTree({ user: { name: 'John', email: 'j@e.com' } });
    expect(collectLeafPaths(tree).sort()).toEqual(['user.email', 'user.name']);
  });

  it('builds array item paths with []', () => {
    const tree = buildFieldTree({ orders: [{ id: 1, price: 100 }] });
    expect(collectLeafPaths(tree).sort()).toEqual(['orders[].id', 'orders[].price']);
  });

  it('merges keys across array elements', () => {
    const tree = buildFieldTree({ items: [{ a: 1 }, { b: 2 }] });
    expect(collectLeafPaths(tree).sort()).toEqual(['items[].a', 'items[].b']);
  });

  it('handles a root-level array', () => {
    const tree = buildFieldTree([{ id: 1, status: 'ok' }]);
    expect(collectLeafPaths(tree).sort()).toEqual(['[].id', '[].status']);
  });
});

describe('extractSelected', () => {
  it('keeps only selected leaves, preserving structure', () => {
    const input = { user: { name: 'John', email: 'john@email.com', phone: '123456' } };
    const pruned = extractSelected(input, ['user.name', 'user.email']);
    expect(pruned).toEqual({ user: { name: 'John', email: 'john@email.com' } });
  });

  it('extracts fields from arrays element-wise', () => {
    const input = {
      orders: [
        { id: 1, status: 'Delivered', price: 100, secret: 'x' },
        { id: 2, status: 'Pending', price: 50, secret: 'y' },
      ],
    };
    const pruned = extractSelected(input, ['orders[].id', 'orders[].status', 'orders[].price']);
    expect(pruned).toEqual({
      orders: [
        { id: 1, status: 'Delivered', price: 100 },
        { id: 2, status: 'Pending', price: 50 },
      ],
    });
  });

  it('supports root arrays', () => {
    const input = [
      { id: 1, keep: 'a', drop: 'z' },
      { id: 2, keep: 'b', drop: 'z' },
    ];
    expect(extractSelected(input, ['[].id', '[].keep'])).toEqual([
      { id: 1, keep: 'a' },
      { id: 2, keep: 'b' },
    ]);
  });
});

describe('applyTransform — flatten', () => {
  const input = { user: { profile: { age: 20 } } };

  it('dot mode joins the path', () => {
    const pruned = extractSelected(input, ['user.profile.age']);
    expect(applyTransform(pruned, { flattenMode: 'dot' })).toEqual({ 'user.profile.age': 20 });
  });

  it('shallow mode keeps only the last key', () => {
    const pruned = extractSelected(input, ['user.profile.age']);
    expect(applyTransform(pruned, { flattenMode: 'shallow' })).toEqual({ age: 20 });
  });

  it('none mode preserves nesting', () => {
    const pruned = extractSelected(input, ['user.profile.age']);
    expect(applyTransform(pruned, { flattenMode: 'none' })).toEqual({
      user: { profile: { age: 20 } },
    });
  });
});

describe('applyTransform — renames', () => {
  it('renames a leaf by its canonical path', () => {
    const input = { user: { name: 'John' } };
    const pruned = extractSelected(input, ['user.name']);
    expect(applyTransform(pruned, { flattenMode: 'shallow', renames: { 'user.name': 'customerName' } })).toEqual({
      customerName: 'John',
    });
  });
});

describe('toCSV', () => {
  it('converts an array of objects to rows', () => {
    const csv = toCSV([
      { id: 1, status: 'Delivered', price: 100 },
      { id: 2, status: 'Pending', price: 50 },
    ]);
    expect(csv).toBe('id,status,price\n1,Delivered,100\n2,Pending,50');
  });

  it('quotes values containing commas', () => {
    const csv = toCSV([{ name: 'Doe, John' }]);
    expect(csv).toBe('name\n"Doe, John"');
  });

  it('converts a single object to one row', () => {
    expect(toCSV({ a: 1, b: 2 })).toBe('a,b\n1,2');
  });
});
