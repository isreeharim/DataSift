import axios from 'axios';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assertSafeUrl } from '../utils/ssrfGuard.js';
import { buildAxiosRequest } from '../utils/buildAxiosRequest.js';
import { HistoryEntry } from '../models/HistoryEntry.js';
import { env } from '../config/env.js';

function byteLength(data) {
  try {
    if (typeof data === 'string') return Buffer.byteLength(data);
    return Buffer.byteLength(JSON.stringify(data));
  } catch {
    return 0;
  }
}

// POST /api/proxy/fetch — execute an external request on the user's behalf.
export const fetchExternal = asyncHandler(async (req, res) => {
  const config = req.body;

  await assertSafeUrl(config.url);

  const timeoutMs = req.user?.settings?.apiTimeoutMs || env.proxyTimeoutMs;
  const axiosConfig = buildAxiosRequest(config, {
    timeoutMs,
    maxBytes: env.proxyMaxBytes,
  });

  const started = Date.now();
  let response;
  let errorMessage = '';

  try {
    response = await axios(axiosConfig);
  } catch (err) {
    errorMessage = err.code === 'ECONNABORTED' ? 'Request timed out' : err.message;
  }
  const timeMs = Date.now() - started;

  const result = response
    ? {
        status: response.status,
        statusText: response.statusText,
        ok: response.status >= 200 && response.status < 300,
        headers: response.headers,
        data: response.data,
        timeMs,
        sizeBytes: byteLength(response.data),
      }
    : {
        status: 0,
        statusText: 'Request failed',
        ok: false,
        headers: {},
        data: null,
        timeMs,
        sizeBytes: 0,
        error: errorMessage,
      };

  // Fire-and-forget history logging (never blocks the response).
  HistoryEntry.create({
    owner: req.user._id,
    url: config.url,
    method: config.method,
    status: result.status,
    statusText: result.statusText,
    ok: result.ok,
    timeMs: result.timeMs,
    sizeBytes: result.sizeBytes,
    error: errorMessage,
    requestConfig: config,
  }).catch(() => {});

  res.json(result);
});
