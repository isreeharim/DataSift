import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80),
  email: z.string().trim().email('A valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email('A valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  email: z.string().trim().email().optional(),
  settings: z
    .object({
      theme: z.enum(['light', 'dark', 'system']).optional(),
      language: z.string().min(2).max(10).optional(),
      apiTimeoutMs: z.number().int().min(1000).max(120000).optional(),
    })
    .optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

const kvSchema = z.object({
  key: z.string().default(''),
  value: z.string().default(''),
  enabled: z.boolean().default(true),
});

export const authConfigSchema = z.object({
  type: z.enum(['none', 'bearer', 'apikey', 'basic']).default('none'),
  token: z.string().optional(),
  apiKeyName: z.string().optional(),
  apiKeyValue: z.string().optional(),
  apiKeyIn: z.enum(['header', 'query']).default('header').optional(),
  username: z.string().optional(),
  password: z.string().optional(),
});

export const requestConfigSchema = z.object({
  url: z.string().trim().min(1, 'Request URL is required'),
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']).default('GET'),
  headers: z.array(kvSchema).default([]),
  params: z.array(kvSchema).default([]),
  auth: authConfigSchema.default({ type: 'none' }),
  body: z.string().default(''),
});

export const proxyFetchSchema = requestConfigSchema;

export const templateSchema = z.object({
  name: z.string().trim().min(1, 'Template name is required').max(120),
  description: z.string().max(500).optional().default(''),
  selectedFields: z.array(z.string()).default([]),
  renames: z.record(z.string(), z.string()).default({}),
  flatten: z
    .object({ mode: z.enum(['none', 'dot', 'shallow']).default('none') })
    .default({ mode: 'none' }),
  exportType: z.enum(['json', 'csv', 'xml', 'excel']).default('json'),
  requestConfig: requestConfigSchema.partial().default({}),
});

export const exportRecordSchema = z.object({
  format: z.enum(['json', 'csv', 'xml', 'excel']).default('json'),
  rowCount: z.number().int().min(0).default(0),
  sizeBytes: z.number().int().min(0).default(0),
  sourceUrl: z.string().default(''),
});
