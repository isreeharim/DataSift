import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Search, CheckSquare, Square } from 'lucide-react';
import type { FieldNode, JsonValueType } from '@/types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { collectLeafPaths, leafPathsUnder } from './engine';

const typeBadge: Record<JsonValueType, string> = {
  string: 'text-emerald-500',
  number: 'text-sky-500',
  boolean: 'text-violet-500',
  null: 'text-muted',
  object: 'text-muted',
  array: 'text-amber-500',
};

function Checkbox({
  state,
  onChange,
}: {
  state: 'checked' | 'unchecked' | 'indeterminate';
  onChange: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = state === 'indeterminate';
  }, [state]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={state === 'checked'}
      onChange={onChange}
      className="h-4 w-4 shrink-0 cursor-pointer rounded border-border accent-brand"
    />
  );
}

function nodeState(
  node: FieldNode,
  selected: Set<string>
): 'checked' | 'unchecked' | 'indeterminate' {
  const leaves = leafPathsUnder(node);
  const on = leaves.filter((p) => selected.has(p)).length;
  if (on === 0) return 'unchecked';
  if (on === leaves.length) return 'checked';
  return 'indeterminate';
}

function TreeRow({
  node,
  depth,
  selected,
  onToggle,
  query,
}: {
  node: FieldNode;
  depth: number;
  selected: Set<string>;
  onToggle: (paths: string[], checked: boolean) => void;
  query: string;
}) {
  const [open, setOpen] = useState(depth < 1);
  const hasChildren = !!node.children?.length;

  const visible = useMemo(() => {
    if (!query) return true;
    const q = query.toLowerCase();
    const selfMatch = node.path.toLowerCase().includes(q);
    if (selfMatch) return true;
    if (hasChildren) return leafPathsUnder(node).some((p) => p.toLowerCase().includes(q));
    return false;
  }, [query, node, hasChildren]);

  if (!visible) return null;

  const state = hasChildren
    ? nodeState(node, selected)
    : selected.has(node.path)
      ? 'checked'
      : 'unchecked';

  function toggle() {
    const leaves = hasChildren ? leafPathsUnder(node) : [node.path];
    onToggle(leaves, state !== 'checked');
  }

  return (
    <div>
      <div
        className="group flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-surface-2"
        style={{ paddingLeft: depth * 16 + 6 }}
      >
        {hasChildren ? (
          <button
            onClick={() => setOpen((v) => !v)}
            className="flex h-4 w-4 items-center justify-center text-muted"
            aria-label={open ? 'Collapse' : 'Expand'}
          >
            <ChevronRight className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-90')} />
          </button>
        ) : (
          <span className="w-4" />
        )}

        <Checkbox state={state} onChange={toggle} />

        <button onClick={toggle} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          <span className="truncate font-mono text-xs text-fg">{node.key}</span>
          <span className={cn('shrink-0 text-[10px] uppercase tracking-wide', typeBadge[node.type])}>
            {node.type}
            {node.isArrayItem ? '[]' : ''}
          </span>
        </button>
      </div>

      {hasChildren && open && (
        <div>
          {node.children!.map((child) => (
            <TreeRow
              key={child.path}
              node={child}
              depth={depth + 1}
              selected={selected}
              onToggle={onToggle}
              query={query}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function FieldSelector({
  tree,
  selected,
  onChange,
}: {
  tree: FieldNode[];
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
}) {
  const [query, setQuery] = useState('');
  const allLeaves = useMemo(() => collectLeafPaths(tree), [tree]);
  const selectedCount = allLeaves.filter((p) => selected.has(p)).length;

  function toggle(paths: string[], checked: boolean) {
    const next = new Set(selected);
    for (const p of paths) {
      if (checked) next.add(p);
      else next.delete(p);
    }
    onChange(next);
  }

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 border-b border-border p-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            className="input-base h-9 pl-9 text-xs"
            placeholder="Search fields..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-muted">
            {selectedCount} / {allLeaves.length} selected
          </span>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" onClick={() => onChange(new Set(allLeaves))}>
              <CheckSquare className="h-3.5 w-3.5" /> All
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onChange(new Set())}>
              <Square className="h-3.5 w-3.5" /> None
            </Button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-2">
        {tree.length === 0 ? (
          <p className="p-4 text-center text-xs text-muted">
            No selectable fields. Fetch a JSON response to begin.
          </p>
        ) : (
          tree.map((node) => (
            <TreeRow
              key={node.path}
              node={node}
              depth={0}
              selected={selected}
              onToggle={toggle}
              query={query}
            />
          ))
        )}
      </div>
    </div>
  );
}
