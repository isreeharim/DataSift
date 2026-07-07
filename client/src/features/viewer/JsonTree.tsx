import { useMemo, useState } from 'react';
import { ChevronRight, Copy, Check, Search } from 'lucide-react';
import { getType } from '@/features/extraction/engine';
import type { Json } from '@/features/extraction/engine';
import { cn, copyToClipboard } from '@/lib/utils';

const typeColor: Record<string, string> = {
  string: 'text-emerald-500 dark:text-emerald-400',
  number: 'text-sky-500 dark:text-sky-400',
  boolean: 'text-violet-500 dark:text-violet-400',
  null: 'text-muted',
  object: 'text-fg',
  array: 'text-fg',
};

function renderPrimitive(value: Json) {
  const type = getType(value);
  if (type === 'string') return `"${value as string}"`;
  if (type === 'null') return 'null';
  return String(value);
}

function matches(value: Json, key: string, query: string): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  if (key.toLowerCase().includes(q)) return true;
  const type = getType(value);
  if (type === 'object' || type === 'array') {
    return Object.entries(value as Record<string, Json>).some(([k, v]) => matches(v, k, query));
  }
  return String(value).toLowerCase().includes(q);
}

function JsonNode({
  keyName,
  value,
  depth,
  query,
  defaultOpen,
}: {
  keyName: string;
  value: Json;
  depth: number;
  query: string;
  defaultOpen: boolean;
}) {
  const type = getType(value);
  const isContainer = type === 'object' || type === 'array';
  const [open, setOpen] = useState(defaultOpen || depth < 1);
  const [copied, setCopied] = useState(false);

  if (query && !matches(value, keyName, query)) return null;

  async function copy() {
    const text = isContainer ? JSON.stringify(value, null, 2) : renderPrimitive(value);
    await copyToClipboard(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  }

  const entries = isContainer ? Object.entries(value as Record<string, Json>) : [];
  const count = entries.length;
  const preview =
    type === 'array' ? `[${count}]` : type === 'object' ? `{${count}}` : '';

  return (
    <div className="leading-relaxed">
      <div
        className="group flex items-center gap-1 rounded px-1 hover:bg-surface-2"
        style={{ paddingLeft: depth * 14 }}
      >
        {isContainer ? (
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

        <span className="font-mono text-xs text-brand">{keyName}</span>
        <span className="text-muted">:</span>

        {isContainer ? (
          <span className="font-mono text-xs text-muted">
            {type === 'array' ? 'Array' : 'Object'} <span className="opacity-60">{preview}</span>
          </span>
        ) : (
          <span className={cn('truncate font-mono text-xs', typeColor[type])}>
            {renderPrimitive(value)}
          </span>
        )}

        <button
          onClick={copy}
          className="ml-1 opacity-0 transition group-hover:opacity-100"
          aria-label="Copy value"
        >
          {copied ? (
            <Check className="h-3 w-3 text-success" />
          ) : (
            <Copy className="h-3 w-3 text-muted hover:text-fg" />
          )}
        </button>
      </div>

      {isContainer && open && (
        <div>
          {entries.map(([k, v]) => (
            <JsonNode
              key={k}
              keyName={k}
              value={v}
              depth={depth + 1}
              query={query}
              defaultOpen={!!query}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function JsonTree({ data }: { data: Json }) {
  const [query, setQuery] = useState('');

  const rootEntries = useMemo(() => {
    if (Array.isArray(data)) return data.map((v, i) => [String(i), v] as [string, Json]);
    if (data && typeof data === 'object')
      return Object.entries(data as Record<string, Json>);
    return [];
  }, [data]);

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border p-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            className="input-base h-9 pl-9 text-xs"
            placeholder="Search keys or values..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>
      <div className="flex-1 overflow-auto p-2 font-mono text-xs">
        {rootEntries.length === 0 ? (
          <p className="p-4 text-center text-muted">
            {getType(data) === 'null' ? 'null' : 'Empty response'}
          </p>
        ) : (
          rootEntries.map(([k, v]) => (
            <JsonNode key={k} keyName={k} value={v} depth={0} query={query} defaultOpen={false} />
          ))
        )}
      </div>
    </div>
  );
}
