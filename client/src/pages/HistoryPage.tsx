import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { History, Star, RotateCw, Copy, Trash2, Clock, HardDrive } from 'lucide-react';
import toast from 'react-hot-toast';
import type { HistoryEntry } from '@/types';
import { api, getErrorMessage } from '@/lib/api';
import { PageContainer, PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn, formatBytes, formatDate, formatMs, statusColor } from '@/lib/utils';

export default function HistoryPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['history', { favoritesOnly }],
    queryFn: async () =>
      (
        await api.get<{ entries: HistoryEntry[] }>('/history', {
          params: favoritesOnly ? { favorite: 'true' } : {},
        })
      ).data.entries,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['history'] });
    qc.invalidateQueries({ queryKey: ['analytics'] });
  };

  const favorite = useMutation({
    mutationFn: (id: string) => api.patch(`/history/${id}/favorite`),
    onSuccess: invalidate,
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  const duplicate = useMutation({
    mutationFn: (id: string) => api.post(`/history/${id}/duplicate`),
    onSuccess: () => {
      invalidate();
      toast.success('Request duplicated');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/history/${id}`),
    onSuccess: () => {
      invalidate();
      toast.success('Entry deleted');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  const clear = useMutation({
    mutationFn: () => api.delete('/history'),
    onSuccess: () => {
      invalidate();
      toast.success('History cleared');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <PageContainer>
      <PageHeader
        title="Request History"
        subtitle="Every request you've run, ready to retry or reuse."
        action={
          <div className="flex gap-2">
            <Button
              variant={favoritesOnly ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setFavoritesOnly((v) => !v)}
            >
              <Star className="h-3.5 w-3.5" /> Favorites
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => clear.mutate()}
              loading={clear.isPending}
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear
            </Button>
          </div>
        }
      />

      <div className="card divide-y divide-border">
        {isLoading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-5 w-3/5" />
          </div>
        ) : data?.length ? (
          data.map((entry, i) => (
            <motion.div
              key={entry._id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.02, 0.3) }}
              className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <Badge tone="muted">{entry.method}</Badge>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-mono text-xs text-fg">{entry.url}</p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted">
                    <span className={cn('font-medium', statusColor(entry.status))}>
                      {entry.status ? `${entry.status} ${entry.statusText}` : 'Not sent'}
                    </span>
                    {entry.timeMs > 0 && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {formatMs(entry.timeMs)}
                      </span>
                    )}
                    {entry.sizeBytes > 0 && (
                      <span className="flex items-center gap-1">
                        <HardDrive className="h-3 w-3" /> {formatBytes(entry.sizeBytes)}
                      </span>
                    )}
                    <span>{formatDate(entry.createdAt)}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <IconBtn
                  label="Toggle favorite"
                  onClick={() => favorite.mutate(entry._id)}
                  className={entry.favorite ? 'text-warning' : ''}
                >
                  <Star className={cn('h-4 w-4', entry.favorite && 'fill-current')} />
                </IconBtn>
                <IconBtn
                  label="Retry"
                  onClick={() =>
                    navigate('/app/requests', { state: { config: entry.requestConfig } })
                  }
                >
                  <RotateCw className="h-4 w-4" />
                </IconBtn>
                <IconBtn label="Duplicate" onClick={() => duplicate.mutate(entry._id)}>
                  <Copy className="h-4 w-4" />
                </IconBtn>
                <IconBtn
                  label="Delete"
                  onClick={() => remove.mutate(entry._id)}
                  className="hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" />
                </IconBtn>
              </div>
            </motion.div>
          ))
        ) : (
          <EmptyState
            icon={<History className="h-5 w-5" />}
            title={favoritesOnly ? 'No favorites yet' : 'No history yet'}
            description={
              favoritesOnly
                ? 'Star a request to keep it handy here.'
                : 'Your API requests will be logged here automatically.'
            }
          />
        )}
      </div>
    </PageContainer>
  );
}

function IconBtn({
  children,
  onClick,
  label,
  className,
}: {
  children: React.ReactNode;
  onClick: () => void;
  label: string;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        'flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-fg',
        className
      )}
    >
      {children}
    </button>
  );
}
