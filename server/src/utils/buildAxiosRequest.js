// Translate a DataSift request config into an axios config object.
// Applies headers, query params, and the chosen authorization strategy.

function kvToObject(list = []) {
  const out = {};
  for (const item of list) {
    if (!item || item.enabled === false) continue;
    if (!item.key) continue;
    out[item.key] = item.value ?? '';
  }
  return out;
}

export function buildAxiosRequest(config, { timeoutMs, maxBytes }) {
  const { url, method = 'GET', auth = { type: 'none' } } = config;

  const headers = kvToObject(config.headers);
  const params = kvToObject(config.params);

  switch (auth.type) {
    case 'bearer':
      if (auth.token) headers.Authorization = `Bearer ${auth.token}`;
      break;
    case 'basic':
      if (auth.username != null) {
        const encoded = Buffer.from(
          `${auth.username || ''}:${auth.password || ''}`
        ).toString('base64');
        headers.Authorization = `Basic ${encoded}`;
      }
      break;
    case 'apikey':
      if (auth.apiKeyName) {
        if (auth.apiKeyIn === 'query') params[auth.apiKeyName] = auth.apiKeyValue ?? '';
        else headers[auth.apiKeyName] = auth.apiKeyValue ?? '';
      }
      break;
    default:
      break;
  }

  const axiosConfig = {
    url,
    method: method.toLowerCase(),
    headers,
    params,
    timeout: timeoutMs,
    maxContentLength: maxBytes,
    maxBodyLength: maxBytes,
    // Never throw on non-2xx — we surface the real status to the user.
    validateStatus: () => true,
    // Avoid following redirects into private space silently.
    maxRedirects: 3,
  };

  const methodUpper = method.toUpperCase();
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(methodUpper) && config.body) {
    // Attempt to send JSON; fall back to raw string.
    try {
      axiosConfig.data = JSON.parse(config.body);
      if (!headers['Content-Type'] && !headers['content-type']) {
        axiosConfig.headers['Content-Type'] = 'application/json';
      }
    } catch {
      axiosConfig.data = config.body;
    }
  }

  return axiosConfig;
}
