import { useMemo, useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { AlertCircle, Clock, HardDrive, ListTree, Braces } from 'lucide-react';
import toast from 'react-hot-toast';
import type { FlattenMode, ProxyResponse, RequestConfig } from '@/types';
import { api, getErrorMessage } from '@/lib/api';
import { cn, formatBytes, formatMs, statusColor } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { RequestBuilder } from '@/features/request/RequestBuilder';
import { defaultRequestConfig, normalizeConfig, cleanConfigForRequest } from '@/features/request/defaults';
import { JsonTree } from '@/features/viewer/JsonTree';
import { FieldSelector } from '@/features/extraction/FieldSelector';
import { ResultPanel } from '@/features/extraction/ResultPanel';
import { buildFieldTree } from '@/features/extraction/engine';
import { SaveTemplateModal } from '@/features/templates/SaveTemplateModal';

interface PrefillState {
  config?: RequestConfig;
  selectedFields?: string[];
  renames?: Record<string, string>;
  flatten?: { mode: FlattenMode };
}

export default function WorkspacePage() {
  const location = useLocation();
  const prefill = location.state as PrefillState | null;

  const [config, setConfig] = useState<RequestConfig>(() =>
    prefill?.config ? normalizeConfig(prefill.config) : defaultRequestConfig()
  );
  const [response, setResponse] = useState<ProxyResponse | null>(null);
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(prefill?.selectedFields || [])
  );
  const [renames, setRenames] = useState<Record<string, string>>(prefill?.renames || {});
  const [flattenMode, setFlattenMode] = useState<FlattenMode>(prefill?.flatten?.mode || 'none');
  const [viewerTab, setViewerTab] = useState<'fields' | 'raw'>('fields');
  const [saveOpen, setSaveOpen] = useState(false);

  // If we arrived from a template/history, keep prefill applied on first mount only.
  useEffect(() => {
    if (prefill?.config) window.history.replaceState({}, '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tree = useMemo(() => (response ? buildFieldTree(response.data) : []), [response]);

  const fetchMutation = useMutation({
    mutationFn: async () => {
      const clean = cleanConfigForRequest(config);
      const { data } = await api.post<ProxyResponse>('/proxy/fetch', clean);
      return data;
    },
    onSuccess: (data) => {
      setResponse(data);
      setSelected(new Set());
      setRenames({});
      setViewerTab('fields');
      if (data.error) toast.error(data.error);
      else if (!data.ok) toast.error(`Request returned ${data.status}`);
      else toast.success(`${data.status} · ${formatMs(data.timeMs)}`);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  function onSend() {
    if (!config.url.trim()) {
      toast.error('Enter a request URL first');
      return;
    }
    fetchMutation.mutate();
  }

  return (
    <div className="flex h-full flex-col">
      <div className="grid flex-1 grid-cols-1 gap-4 overflow-auto p-4 xl:grid-cols-3 xl:overflow-hidden">
        {/* Panel 1 — API Configuration */}
        <Panel title="API Configuration" icon={<Braces className="h-4 w-4" />}>
          <RequestBuilder
            config={config}
            onChange={setConfig}
            onSend={onSend}
            onSaveTemplate={() => setSaveOpen(true)}
            loading={fetchMutation.isPending}
          />
        </Panel>

        {/* Panel 2 — JSON Response Viewer + Field selection */}
        <Panel
          title="JSON Response"
          icon={<ListTree className="h-4 w-4" />}
          action={
            response && (
              <div className="flex items-center gap-2 text-[11px]">
                <Badge tone={response.ok ? 'success' : 'danger'}>
                  <span className={statusColor(response.status)}>
                    {response.status || 'ERR'}
                  </span>
                </Badge>
                <span className="flex items-center gap-1 text-muted">
                  <Clock className="h-3 w-3" /> {formatMs(response.timeMs)}
                </span>
                <span className="flex items-center gap-1 text-muted">
                  <HardDrive className="h-3 w-3" /> {formatBytes(response.sizeBytes)}
                </span>
              </div>
            )
          }
        >
          {fetchMutation.isPending ? (
            <LoadingState />
          ) : !response ? (
            <EmptyResponse />
          ) : response.error ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
              <AlertCircle className="h-8 w-8 text-danger" />
              <p className="text-sm font-medium">Request failed</p>
              <p className="text-xs text-muted">{response.error}</p>
            </div>
          ) : (
            <div className="flex h-full flex-col">
              <div className="flex gap-1 border-b border-border px-2 pt-2">
                <TabButton active={viewerTab === 'fields'} onClick={() => setViewerTab('fields')}>
                  Select Fields
                </TabButton>
                <TabButton active={viewerTab === 'raw'} onClick={() => setViewerTab('raw')}>
                  Raw JSON
                </TabButton>
              </div>
              <div className="min-h-0 flex-1">
                {viewerTab === 'fields' ? (
                  <FieldSelector tree={tree} selected={selected} onChange={setSelected} />
                ) : (
                  <JsonTree data={response.data} />
                )}
              </div>
            </div>
          )}
        </Panel>

        {/* Panel 3 — Extracted Result */}
        <Panel title="Extracted Result" icon={<Braces className="h-4 w-4" />}>
          {response && !response.error ? (
            <ResultPanel
              sourceData={response.data}
              selectedPaths={selected}
              flattenMode={flattenMode}
              onFlattenMode={setFlattenMode}
              renames={renames}
              onRenames={setRenames}
              sourceUrl={config.url}
            />
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-center">
              <p className="text-xs text-muted">
                Your extracted, transformed output will appear here.
              </p>
            </div>
          )}
        </Panel>
      </div>

      <SaveTemplateModal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        payload={{
          selectedFields: [...selected],
          renames,
          flatten: { mode: flattenMode },
          requestConfig: config,
        }}
      />
    </div>
  );
}

function Panel({
  title,
  icon,
  action,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="card flex min-h-[440px] flex-col overflow-hidden xl:h-full xl:min-h-0"
    >
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-border px-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <span className="text-brand">{icon}</span>
          {title}
        </div>
        {action}
      </div>
      <div className="min-h-0 flex-1">{children}</div>
    </motion.section>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'relative px-3 py-2 text-xs font-medium transition',
        active ? 'text-fg' : 'text-muted hover:text-fg'
      )}
    >
      {children}
      {active && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand" />}
    </button>
  );
}

const skeletonWidths = ['w-3/4', 'w-1/2', 'w-2/3', 'w-5/6', 'w-1/3', 'w-3/5', 'w-4/5', 'w-1/2'];

function LoadingState() {
  return (
    <div className="space-y-2 p-4">
      {skeletonWidths.map((w, i) => (
        <Skeleton key={i} className={cn('h-4', w)} />
      ))}
    </div>
  );
}

function EmptyResponse() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
      <ListTree className="h-8 w-8 text-muted" />
      <p className="text-sm font-medium">No response yet</p>
      <p className="text-xs text-muted">
        Configure a request and hit <span className="font-medium text-fg">Fetch API</span>.
      </p>
    </div>
  );
}
