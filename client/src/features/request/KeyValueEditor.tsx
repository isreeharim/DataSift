import { Plus, Trash2 } from 'lucide-react';
import type { KeyValue } from '@/types';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Switch';
import { emptyRow } from './defaults';

export function KeyValueEditor({
  rows,
  onChange,
  keyPlaceholder = 'Key',
  valuePlaceholder = 'Value',
}: {
  rows: KeyValue[];
  onChange: (rows: KeyValue[]) => void;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
}) {
  function update(index: number, patch: Partial<KeyValue>) {
    const next = rows.map((r, i) => (i === index ? { ...r, ...patch } : r));
    // Keep a trailing empty row for quick entry.
    const last = next[next.length - 1];
    if (last && (last.key || last.value)) next.push(emptyRow());
    onChange(next);
  }

  function remove(index: number) {
    const next = rows.filter((_, i) => i !== index);
    onChange(next.length ? next : [emptyRow()]);
  }

  return (
    <div className="space-y-2">
      {rows.map((row, i) => (
        <div key={i} className="flex items-center gap-2">
          <Switch
            checked={row.enabled}
            onChange={(enabled) => update(i, { enabled })}
            label="Enable row"
          />
          <input
            className="input-base h-9 flex-1"
            placeholder={keyPlaceholder}
            value={row.key}
            onChange={(e) => update(i, { key: e.target.value })}
          />
          <input
            className="input-base h-9 flex-1"
            placeholder={valuePlaceholder}
            value={row.value}
            onChange={(e) => update(i, { value: e.target.value })}
          />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => remove(i)}
            aria-label="Remove row"
            className="text-muted hover:text-danger"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button variant="ghost" size="sm" onClick={() => onChange([...rows, emptyRow()])}>
        <Plus className="h-3.5 w-3.5" /> Add row
      </Button>
    </div>
  );
}
