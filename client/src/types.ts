export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type AuthType = 'none' | 'bearer' | 'apikey' | 'basic';
export type FlattenMode = 'none' | 'dot' | 'shallow';
export type ExportFormat = 'json' | 'csv' | 'xml' | 'excel';

export interface KeyValue {
  key: string;
  value: string;
  enabled: boolean;
}

export interface AuthConfig {
  type: AuthType;
  token?: string;
  apiKeyName?: string;
  apiKeyValue?: string;
  apiKeyIn?: 'header' | 'query';
  username?: string;
  password?: string;
}

export interface RequestConfig {
  url: string;
  method: HttpMethod;
  headers: KeyValue[];
  params: KeyValue[];
  auth: AuthConfig;
  body: string;
}

export interface ProxyResponse {
  status: number;
  statusText: string;
  ok: boolean;
  headers: Record<string, string>;
  data: unknown;
  timeMs: number;
  sizeBytes: number;
  error?: string;
}

export interface UserSettings {
  theme: 'light' | 'dark' | 'system';
  language: string;
  apiTimeoutMs: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  settings: UserSettings;
  createdAt: string;
}

export interface Template {
  _id: string;
  name: string;
  description: string;
  selectedFields: string[];
  renames: Record<string, string>;
  flatten: { mode: FlattenMode };
  exportType: ExportFormat;
  requestConfig: RequestConfig;
  createdAt: string;
  updatedAt: string;
}

export interface HistoryEntry {
  _id: string;
  url: string;
  method: HttpMethod;
  status: number;
  statusText: string;
  ok: boolean;
  timeMs: number;
  sizeBytes: number;
  error?: string;
  favorite: boolean;
  requestConfig: RequestConfig;
  createdAt: string;
}

export interface ExportRecord {
  _id: string;
  format: ExportFormat;
  rowCount: number;
  sizeBytes: number;
  sourceUrl: string;
  createdAt: string;
}

export interface AnalyticsSummary {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  templates: number;
  exports: number;
  avgResponseMs: number;
}

// ---- Extraction engine field tree ----
export type JsonValueType =
  | 'object'
  | 'array'
  | 'string'
  | 'number'
  | 'boolean'
  | 'null';

export interface FieldNode {
  /** Dot/bracket path, e.g. `user.name` or `orders[].price` */
  path: string;
  /** Display key for this node */
  key: string;
  type: JsonValueType;
  /** Whether this node represents an item template inside an array */
  isArrayItem?: boolean;
  children?: FieldNode[];
}
