import type { AuthConfig, AuthType } from '@/types';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

const authTypes: { label: string; value: AuthType }[] = [
  { label: 'No Auth', value: 'none' },
  { label: 'Bearer Token', value: 'bearer' },
  { label: 'API Key', value: 'apikey' },
  { label: 'Basic Auth', value: 'basic' },
];

export function AuthEditor({
  auth,
  onChange,
}: {
  auth: AuthConfig;
  onChange: (auth: AuthConfig) => void;
}) {
  const set = (patch: Partial<AuthConfig>) => onChange({ ...auth, ...patch });

  return (
    <div className="space-y-3">
      <Select
        label="Authorization type"
        value={auth.type}
        options={authTypes}
        onChange={(e) => set({ type: e.target.value as AuthType })}
      />

      {auth.type === 'bearer' && (
        <Input
          label="Token"
          placeholder="eyJhbGciOi..."
          value={auth.token || ''}
          onChange={(e) => set({ token: e.target.value })}
        />
      )}

      {auth.type === 'basic' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Username"
            value={auth.username || ''}
            onChange={(e) => set({ username: e.target.value })}
          />
          <Input
            label="Password"
            type="password"
            value={auth.password || ''}
            onChange={(e) => set({ password: e.target.value })}
          />
        </div>
      )}

      {auth.type === 'apikey' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Key name"
              placeholder="X-API-Key"
              value={auth.apiKeyName || ''}
              onChange={(e) => set({ apiKeyName: e.target.value })}
            />
            <Input
              label="Key value"
              value={auth.apiKeyValue || ''}
              onChange={(e) => set({ apiKeyValue: e.target.value })}
            />
          </div>
          <Select
            label="Add to"
            value={auth.apiKeyIn || 'header'}
            options={[
              { label: 'Header', value: 'header' },
              { label: 'Query parameter', value: 'query' },
            ]}
            onChange={(e) => set({ apiKeyIn: e.target.value as 'header' | 'query' })}
          />
        </div>
      )}
    </div>
  );
}
