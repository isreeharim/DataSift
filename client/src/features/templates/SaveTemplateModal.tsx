import { useState } from 'react';
import toast from 'react-hot-toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { FlattenMode, RequestConfig } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { api, getErrorMessage } from '@/lib/api';

export function SaveTemplateModal({
  open,
  onClose,
  payload,
}: {
  open: boolean;
  onClose: () => void;
  payload: {
    selectedFields: string[];
    renames: Record<string, string>;
    flatten: { mode: FlattenMode };
    requestConfig: RequestConfig;
  };
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const qc = useQueryClient();

  const mutation = useMutation({
    mutationFn: () =>
      api.post('/templates', { name, description, exportType: 'json', ...payload }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['templates'] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
      toast.success('Template saved');
      setName('');
      setDescription('');
      onClose();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Save extraction template"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => mutation.mutate()} loading={mutation.isPending} disabled={!name.trim()}>
            Save template
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Input
          label="Template name"
          placeholder="e.g. GitHub user essentials"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
        <Input
          label="Description (optional)"
          placeholder="What this template extracts"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="rounded-xl border border-border bg-surface-2 p-3 text-xs text-muted">
          Saving {payload.selectedFields.length} selected field
          {payload.selectedFields.length === 1 ? '' : 's'}
          {Object.keys(payload.renames).length > 0 &&
            `, ${Object.keys(payload.renames).length} rename(s)`}
          , flatten: {payload.flatten.mode}.
        </div>
      </div>
    </Modal>
  );
}
