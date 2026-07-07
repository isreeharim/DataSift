import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LayoutTemplate, Play, Trash2, Filter } from 'lucide-react';
import toast from 'react-hot-toast';
import type { Template } from '@/types';
import { api, getErrorMessage } from '@/lib/api';
import { PageContainer, PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDate } from '@/lib/utils';

export default function TemplatesPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['templates'],
    queryFn: async () => (await api.get<{ templates: Template[] }>('/templates')).data.templates,
  });

  const del = useMutation({
    mutationFn: (id: string) => api.delete(`/templates/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['templates'] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
      toast.success('Template deleted');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  function useTemplate(t: Template) {
    navigate('/app/requests', {
      state: {
        config: t.requestConfig,
        selectedFields: t.selectedFields,
        renames: t.renames,
        flatten: t.flatten,
      },
    });
  }

  return (
    <PageContainer>
      <PageHeader
        title="Templates"
        subtitle="Reusable extraction recipes — fields, renames, and flatten options."
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : data?.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((t, i) => (
            <motion.div
              key={t._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="card flex flex-col p-5"
            >
              <div className="flex items-start justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand/15 text-brand">
                  <LayoutTemplate className="h-4 w-4" />
                </div>
                <Badge tone="muted">{t.requestConfig?.method || 'GET'}</Badge>
              </div>
              <h3 className="mt-3 truncate font-semibold">{t.name}</h3>
              <p className="mt-1 line-clamp-2 min-h-[2rem] text-xs text-muted">
                {t.description || 'No description'}
              </p>
              <p className="mt-2 truncate font-mono text-[11px] text-muted" title={t.requestConfig?.url}>
                {t.requestConfig?.url || '—'}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Badge tone="brand">
                  <Filter className="h-3 w-3" /> {t.selectedFields.length} fields
                </Badge>
                {t.flatten?.mode !== 'none' && <Badge>flatten: {t.flatten.mode}</Badge>}
              </div>
              <p className="mt-3 text-[11px] text-muted">Updated {formatDate(t.updatedAt)}</p>

              <div className="mt-4 flex gap-2 border-t border-border pt-4">
                <Button size="sm" className="flex-1" onClick={() => useTemplate(t)}>
                  <Play className="h-3.5 w-3.5" /> Use
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => del.mutate(t._id)}
                  className="text-muted hover:text-danger"
                  aria-label="Delete template"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="card">
          <EmptyState
            icon={<LayoutTemplate className="h-5 w-5" />}
            title="No templates yet"
            description="Save an extraction from the workspace to reuse it later."
            action={
              <Button size="sm" onClick={() => navigate('/app/requests')}>
                Go to workspace
              </Button>
            }
          />
        </div>
      )}
    </PageContainer>
  );
}
