import { useMemo, useState } from 'react';
import { Copy, Check, Pencil, FileJson, FileSpreadsheet } from 'lucide-react';
import toast from 'react-hot-toast';
import type { FlattenMode } from '@/types';
import type { Json } from './engine';
import { extractSelected, applyTransform, toCSV, countRows } from './engine';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { cn, copyToClipboard, downloadFile, formatBytes } from '@/lib/utils';
import { api } from '@/lib/api';

const flattenOptions: { label: string; value: FlattenMode }[] = [
  { label: 'Keep structure', value: 'none' },
  { label: 'Flatten (dot keys)', value: 'dot' },
  { label: 'Flatten (last key)', value: 'shallow' },
];

export function ResultPanel({
  sourceData,
  selectedPaths,
  flattenMode,
  onFlattenMode,
  renames,
  onRenames,
  sourceUrl,
}: {
  sourceData: Json;
  selectedPaths: Set<string>;
  flattenMode: FlattenMode;
  onFlattenMode: (m: FlattenMode) => void;
  renames: Record<string, string>;
  onRenames: (r: Record<string, string>) => void;
  sourceUrl?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [showRename, setShowRename] = useState(false);

  const output = useMemo(() => {
    const pruned = extractSelected(sourceData, selectedPaths);
    return applyTransform(pruned, { flattenMode, renames });
  }, [sourceData, selectedPaths, flattenMode, renames]);

  const jsonText = useMemo(() => JSON.stringify(output, null, 2), [output]);
  const selectedList = useMemo(() => [...selectedPaths].sort(), [selectedPaths]);
  const hasSelection = selectedPaths.size > 0;

  async function recordExport(format: 'json' | 'csv', content: string) {
    api
      .post('/analytics/exports', {
        format,
        rowCount: countRows(output),
        sizeBytes: new Blob([content]).size,
        sourceUrl: sourceUrl || '',
      })
      .catch(() => {});
  }

  async function copy() {
    await copyToClipboard(jsonText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
    toast.success('Copied to clipboard');
  }

  function downloadJSON() {
    downloadFile(jsonText, 'datasift-export.json', 'application/json');
    recordExport('json', jsonText);
    toast.success('JSON downloaded');
  }

  function downloadCSV() {
    const csv = toCSV(output);
    if (!csv) {
      toast.error('CSV export needs an object or array of objects');
      return;
    }
    downloadFile(csv, 'datasift-export.csv', 'text/csv');
    recordExport('csv', csv);
    toast.success('CSV downloaded');
  }

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="space-y-2 border-b border-border p-3">
        <div className="flex items-center gap-2">
          <Select
            value={flattenMode}
            options={flattenOptions}
            onChange={(e) => onFlattenMode(e.target.value as FlattenMode)}
            className="h-9 flex-1"
          />
          <Button
            variant={showRename ? 'primary' : 'secondary'}
            size="icon"
            onClick={() => setShowRename((v) => !v)}
            aria-label="Rename fields"
          >
            <Pencil className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={copy} disabled={!hasSelection}>
            {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
            Copy
          </Button>
          <Button variant="secondary" size="sm" onClick={downloadJSON} disabled={!hasSelection}>
            <FileJson className="h-3.5 w-3.5" /> JSON
          </Button>
          <Button variant="secondary" size="sm" onClick={downloadCSV} disabled={!hasSelection}>
            <FileSpreadsheet className="h-3.5 w-3.5" /> CSV
          </Button>
          <span className="ml-auto flex items-center gap-2 text-[11px] text-muted">
            {countRows(output)} rows · {formatBytes(new Blob([jsonText]).size)}
          </span>
        </div>
      </div>

      {/* Rename panel */}
      {showRename && (
        <div className="max-h-48 overflow-y-auto border-b border-border bg-surface-2/50 p-3">
          {selectedList.length === 0 ? (
            <p className="text-xs text-muted">Select fields to rename them.</p>
          ) : (
            <div className="space-y-1.5">
              {selectedList.map((path) => (
                <div key={path} className="flex items-center gap-2">
                  <span className="w-1/2 truncate font-mono text-[11px] text-muted" title={path}>
                    {path}
                  </span>
                  <input
                    className="input-base h-8 flex-1 text-xs"
                    placeholder={path.split('.').pop()?.replace('[]', '')}
                    value={renames[path] || ''}
                    onChange={(e) => {
                      const next = { ...renames };
                      if (e.target.value) next[path] = e.target.value;
                      else delete next[path];
                      onRenames(next);
                    }}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Output */}
      <div className="flex-1 overflow-auto">
        {hasSelection ? (
          <pre className="p-4 font-mono text-xs leading-relaxed text-fg">{jsonText}</pre>
        ) : (
          <div className={cn('flex h-full items-center justify-center p-6 text-center')}>
            <p className="text-xs text-muted">
              Select fields on the left to build your extracted result.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
