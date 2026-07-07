import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Download, FileJson, FileSpreadsheet, FileText, FileCode } from 'lucide-react';
import type { ExportRecord } from '@/types';
import { api } from '@/lib/api';
import { PageContainer, PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatBytes, formatDate } from '@/lib/utils';

const formatIcon = {
  json: FileJson,
  csv: FileSpreadsheet,
  xml: FileCode,
  excel: FileText,
} as const;

export default function ExportsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['exports'],
    queryFn: async () => (await api.get<{ records: ExportRecord[] }>('/analytics/exports')).data.records,
  });

  return (
    <PageContainer>
      <PageHeader title="Exports" subtitle="A log of every dataset you've exported." />

      <div className="card divide-y divide-border">
        {isLoading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-5 w-2/3" />
          </div>
        ) : data?.length ? (
          data.map((r, i) => {
            const Icon = formatIcon[r.format] || FileText;
            return (
              <motion.div
                key={r._id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.02, 0.3) }}
                className="flex items-center gap-3 px-4 py-3"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand/15 text-brand">
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-mono text-xs text-fg">{r.sourceUrl || 'Extracted result'}</p>
                  <p className="mt-0.5 text-[11px] text-muted">{formatDate(r.createdAt)}</p>
                </div>
                <Badge tone="brand">{r.format.toUpperCase()}</Badge>
                <span className="hidden text-xs text-muted sm:block">{r.rowCount} rows</span>
                <span className="hidden text-xs text-muted sm:block">{formatBytes(r.sizeBytes)}</span>
              </motion.div>
            );
          })
        ) : (
          <EmptyState
            icon={<Download className="h-5 w-5" />}
            title="No exports yet"
            description="Export a result from the workspace to see it here."
          />
        )}
      </div>
    </PageContainer>
  );
}
