import { useState } from 'react';
import { Send, Save } from 'lucide-react';
import type { RequestConfig, HttpMethod } from '@/types';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import { KeyValueEditor } from './KeyValueEditor';
import { AuthEditor } from './AuthEditor';
import { CodeEditor } from './CodeEditor';

const methods: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
const methodColor: Record<HttpMethod, string> = {
  GET: 'text-success',
  POST: 'text-brand',
  PUT: 'text-warning',
  PATCH: 'text-warning',
  DELETE: 'text-danger',
};

const tabs = ['Params', 'Headers', 'Auth', 'Body'] as const;
type Tab = (typeof tabs)[number];

export function RequestBuilder({
  config,
  onChange,
  onSend,
  onSaveTemplate,
  loading,
}: {
  config: RequestConfig;
  onChange: (config: RequestConfig) => void;
  onSend: () => void;
  onSaveTemplate: () => void;
  loading: boolean;
}) {
  const [tab, setTab] = useState<Tab>('Params');
  const set = (patch: Partial<RequestConfig>) => onChange({ ...config, ...patch });

  const activeParams = config.params.filter((p) => p.enabled && p.key).length;
  const activeHeaders = config.headers.filter((h) => h.enabled && h.key).length;

  return (
    <div className="flex h-full flex-col">
      {/* URL bar */}
      <div className="flex flex-col gap-2 border-b border-border p-3 sm:flex-row">
        <div className="flex flex-1 items-center overflow-hidden rounded-xl border border-border bg-surface-2">
          <select
            value={config.method}
            onChange={(e) => set({ method: e.target.value as HttpMethod })}
            className={cn(
              'h-10 shrink-0 cursor-pointer border-r border-border bg-transparent px-3 text-sm font-semibold outline-none',
              methodColor[config.method]
            )}
          >
            {methods.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <input
            className="h-10 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-muted"
            placeholder="https://api.example.com/v1/users"
            value={config.url}
            onChange={(e) => set({ url: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onSend();
            }}
          />
        </div>
        <div className="flex gap-2">
          <Button onClick={onSend} loading={loading} className="flex-1 sm:flex-none">
            {!loading && <Send className="h-4 w-4" />}
            Fetch API
          </Button>
          <Button variant="secondary" size="icon" onClick={onSaveTemplate} aria-label="Save as template">
            <Save className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border px-3">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'relative flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium transition',
              tab === t ? 'text-fg' : 'text-muted hover:text-fg'
            )}
          >
            {t}
            {t === 'Params' && activeParams > 0 && <Badge tone="brand">{activeParams}</Badge>}
            {t === 'Headers' && activeHeaders > 0 && <Badge tone="brand">{activeHeaders}</Badge>}
            {t === 'Auth' && config.auth.type !== 'none' && <span className="h-1.5 w-1.5 rounded-full bg-brand" />}
            {tab === t && (
              <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand" />
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto p-4">
        {tab === 'Params' && (
          <KeyValueEditor
            rows={config.params}
            onChange={(params) => set({ params })}
            keyPlaceholder="Parameter"
          />
        )}
        {tab === 'Headers' && (
          <KeyValueEditor
            rows={config.headers}
            onChange={(headers) => set({ headers })}
            keyPlaceholder="Header"
          />
        )}
        {tab === 'Auth' && <AuthEditor auth={config.auth} onChange={(auth) => set({ auth })} />}
        {tab === 'Body' && (
          <div className="space-y-2">
            <p className="text-xs text-muted">
              JSON request body (sent with POST, PUT, PATCH, DELETE).
            </p>
            <CodeEditor value={config.body} onChange={(body) => set({ body })} height={260} />
          </div>
        )}
      </div>
    </div>
  );
}
