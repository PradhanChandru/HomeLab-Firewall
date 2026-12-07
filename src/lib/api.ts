/**
 * Centralized API & WebSocket URL resolver.
 * 
 * - Prevents mixed content by ensuring requests match the page protocol (HTTPS/WSS)
 * - Uses NEXT_PUBLIC_API_URL if configured, otherwise falls back to relative /api/
 *   which is proxied by Next.js rewrites to the backend.
 */

export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const protocol = window.location.protocol; // 'https:' or 'http:'
    const host = window.location.hostname || 'localhost';
    // If an explicit override is set and not on a different host, use it
    if (process.env.NEXT_PUBLIC_API_URL && !window.location.hostname.includes('192.168.56.1')) {
      return process.env.NEXT_PUBLIC_API_URL;
    }
    return `${protocol}//${host}:8080`;
  }
  return process.env.NEXT_PUBLIC_API_URL || 'https://127.0.0.1:8080';
}

export function apiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const base = getApiBaseUrl();
  return `${base}${cleanPath}`;
}

export function getWebSocketUrl(): string {
  if (typeof window !== 'undefined') {
    const isHttps = window.location.protocol === 'https:';
    const proto = isHttps ? 'wss:' : 'ws:';
    const host = window.location.hostname || 'localhost';
    return `${proto}//${host}:8080/ws`;
  }
  return process.env.NEXT_PUBLIC_WS_URL || 'wss://localhost:8080/ws';
}
