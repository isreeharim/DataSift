import Editor from '@monaco-editor/react';
import { useTheme } from '@/context/ThemeContext';

export function CodeEditor({
  value,
  onChange,
  language = 'json',
  readOnly = false,
  height = 220,
}: {
  value: string;
  onChange?: (value: string) => void;
  language?: string;
  readOnly?: boolean;
  height?: number | string;
}) {
  const { resolved } = useTheme();

  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <Editor
        height={height}
        language={language}
        theme={resolved === 'dark' ? 'vs-dark' : 'light'}
        value={value}
        onChange={(v) => onChange?.(v ?? '')}
        options={{
          readOnly,
          minimap: { enabled: false },
          fontSize: 13,
          fontFamily: 'JetBrains Mono, monospace',
          lineNumbers: 'on',
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 2,
          padding: { top: 10, bottom: 10 },
          renderLineHighlight: 'none',
        }}
      />
    </div>
  );
}
