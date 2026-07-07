import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  CheckCircle2,
  XCircle,
  LayoutTemplate,
  Download,
  Gauge,
  ArrowRight,
  Zap,
} from 'lucide-react';
import type { AnalyticsSummary, HistoryEntry } from '@/types';
import { api } from '@/lib/api';
import { PageContainer, PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/context/AuthContext';
import { cn, formatDate, formatMs, statusColor } from '@/lib/utils';

interface SummaryResponse {
  summary: AnalyticsSummary;
  recent: HistoryEntry[];
}

export default function DashboardHome() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['analytics', 'summary'],
    queryFn: async () => (await api.get<SummaryResponse>('/analytics/summary')).data,
  });

  const s = data?.summary;
  const cards = [
    { label: 'Total Requests', value: s?.totalRequests, icon: Activity, tone: 'brand' as const },
    { label: 'Successful', value: s?.successfulRequests, icon: CheckCircle2, tone: 'success' as const },
    { label: 'Failed', value: s?.failedRequests, icon: XCircle, tone: 'danger' as const },
    { label: 'Templates', value: s?.templates, icon: LayoutTemplate, tone: 'brand' as const },
    { label: 'Exports', value: s?.exports, icon: Download, tone: 'brand' as const },
    { label: 'Avg Response', value: s ? formatMs(s.avgResponseMs) : undefined, icon: Gauge, tone: 'success' as const },
  ];

  return (
    <PageContainer>
      <PageHeader
        title={`Welcome back, ${user?.name?.split(' ')[0] || 'there'}`}
        subtitle="Here's what's happening in your workspace."
        action={
          <Link to="/app/requests">
            <Button>
              <Zap className="h-4 w-4" /> New request
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {cards.map((c, i) => (
          <motion.div
            key={c.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="card p-5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">{c.label}</span>
              <span
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-lg',
                  c.tone === 'success' && 'bg-success/15 text-success',
                  c.tone === 'danger' && 'bg-danger/15 text-danger',
                  c.tone === 'brand' && 'bg-brand/15 text-brand'
                )}
              >
                <c.icon className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 text-2xl font-semibold">
              {isLoading ? <Skeleton className="h-7 w-16" /> : (c.value ?? 0)}
            </div>
          </motion.div>
        ))}
      </div>

      <div className="card">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h3 className="text-sm font-semibold">Recent activity</h3>
          <Link to="/app/history" className="text-xs font-medium text-brand hover:underline">
            View all
          </Link>
        </div>
        <div className="divide-y divide-border">
          {isLoading ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ) : data?.recent.length ? (
            data.recent.map((entry) => (
              <button
                key={entry._id}
                onClick={() =>
                  navigate('/app/requests', { state: { config: entry.requestConfig } })
                }
                className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-surface-2"
              >
                <Badge tone="muted">{entry.method}</Badge>
                <span className="min-w-0 flex-1 truncate font-mono text-xs text-fg">
                  {entry.url}
                </span>
                <span className={cn('text-xs font-medium', statusColor(entry.status))}>
                  {entry.status || 'ERR'}
                </span>
                <span className="hidden text-xs text-muted sm:block">
                  {formatDate(entry.createdAt)}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-muted" />
              </button>
            ))
          ) : (
            <EmptyState
              icon={<Activity className="h-5 w-5" />}
              title="No requests yet"
              description="Send your first API request to see activity here."
              action={
                <Link to="/app/requests">
                  <Button size="sm">Start a request</Button>
                </Link>
              }
            />
          )}
        </div>
      </div>
    </PageContainer>
  );
}
