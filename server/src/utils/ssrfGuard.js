import dns from 'node:dns/promises';
import net from 'node:net';
import { ApiError } from './ApiError.js';

// Blocks requests that could be used for Server-Side Request Forgery:
// non-http(s) schemes, and hostnames that resolve to loopback / private /
// link-local / reserved IP ranges.

function isPrivateIPv4(ip) {
  const parts = ip.split('.').map(Number);
  const [a, b] = parts;
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 127) return true; // loopback
  if (a === 169 && b === 254) return true; // link-local
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
  if (a === 0) return true;
  return false;
}

function isPrivateIPv6(ip) {
  const lower = ip.toLowerCase();
  if (lower === '::1' || lower === '::') return true; // loopback / unspecified
  if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // unique local
  if (lower.startsWith('fe80')) return true; // link-local
  // IPv4-mapped IPv6 (::ffff:a.b.c.d)
  if (lower.startsWith('::ffff:')) {
    const v4 = lower.split(':').pop();
    if (v4 && net.isIPv4(v4)) return isPrivateIPv4(v4);
  }
  return false;
}

function isBlockedIP(ip) {
  if (net.isIPv4(ip)) return isPrivateIPv4(ip);
  if (net.isIPv6(ip)) return isPrivateIPv6(ip);
  return true; // unknown format -> block
}

export async function assertSafeUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw ApiError.badRequest('Invalid request URL');
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw ApiError.badRequest('Only http and https URLs are allowed');
  }

  const host = parsed.hostname;

  // Direct IP literal
  if (net.isIP(host)) {
    if (isBlockedIP(host)) {
      throw ApiError.forbidden('Requests to private/reserved IP addresses are not allowed');
    }
    return parsed;
  }

  if (host === 'localhost') {
    throw ApiError.forbidden('Requests to localhost are not allowed');
  }

  // Resolve DNS and verify none of the addresses are private.
  let addresses = [];
  try {
    addresses = await dns.lookup(host, { all: true });
  } catch {
    throw ApiError.badRequest('Unable to resolve host');
  }

  if (addresses.some((a) => isBlockedIP(a.address))) {
    throw ApiError.forbidden('Host resolves to a private/reserved IP address');
  }

  return parsed;
}
