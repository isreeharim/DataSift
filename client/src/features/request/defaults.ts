import type { RequestConfig, KeyValue } from '@/types';

export function emptyRow(): KeyValue {
  return { key: '', value: '', enabled: true };
}

export function defaultRequestConfig(): RequestConfig {
  return {
    url: '',
    method: 'GET',
    headers: [emptyRow()],
    params: [emptyRow()],
    auth: { type: 'none', apiKeyIn: 'header' },
    body: '',
  };
}

/** Normalize a (possibly partial) config coming from a template/history entry. */
export function normalizeConfig(partial?: Partial<RequestConfig> | null): RequestConfig {
  const base = defaultRequestConfig();
  if (!partial) return base;
  return {
    ...base,
    ...partial,
    headers: partial.headers?.length ? partial.headers : base.headers,
    params: partial.params?.length ? partial.params : base.params,
    auth: { ...base.auth, ...partial.auth },
  };
}

/** Strip disabled/empty rows before sending to the backend proxy. */
export function cleanConfigForRequest(config: RequestConfig): RequestConfig {
  const clean = (rows: KeyValue[]) => rows.filter((r) => r.enabled && r.key.trim());
  return {
    ...config,
    url: config.url.trim(),
    headers: clean(config.headers),
    params: clean(config.params),
  };
}
