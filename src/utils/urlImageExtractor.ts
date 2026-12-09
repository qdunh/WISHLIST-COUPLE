import net from 'node:net';

export function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.trim().toLowerCase();
  if (!normalized) return true;

  // Handle IPv4-mapped IPv6 addresses like ::ffff:127.0.0.1
  if (normalized.startsWith('::ffff:')) {
    const mapped = normalized.slice('::ffff:'.length);
    if (net.isIPv4(mapped)) {
      return isPrivateOrReservedIp(mapped);
    }
  }

  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15
    if (a >= 224) return true; // multicast & reserved
    return false;
  }

  if (net.isIPv6(normalized)) {
    if (normalized === '::' || normalized === '::1') return true;
    if (normalized.startsWith('fe8') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')) {
      return true; // fe80::/10 link-local
    }
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) {
      return true; // fc00::/7 unique local
    }
    if (normalized.startsWith('ff')) {
      return true; // ff00::/8 multicast
    }
    return false;
  }

  return true;
}

export function validateExternalProductUrl(rawUrl: string): {
  valid: boolean;
  url?: URL;
  error?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 1000) {
    return { valid: false, error: 'Đường dẫn sản phẩm không hợp lệ.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: 'Đường dẫn cần bắt đầu bằng https:// hoặc http://.',
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      valid: false,
      error: 'Chỉ hỗ trợ đường dẫn http:// hoặc https://.',
    };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, error: 'Đường dẫn không được chứa thông tin đăng nhập.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return { valid: false, error: 'Không thể truy cập địa chỉ nội bộ.' };
  }

  const unbracketed = host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
  if (net.isIP(unbracketed) && isPrivateOrReservedIp(unbracketed)) {
    return { valid: false, error: 'Không thể truy cập địa chỉ IP nội bộ.' };
  }

  return { valid: true, url: parsed };
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');
}

function parseAttributes(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex = /([a-zA-Z0-9_:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(tag)) !== null) {
    const key = match[1].toLowerCase();
    const val = match[2] ?? match[3] ?? match[4] ?? '';
    attrs[key] = decodeHtmlEntities(val.trim());
  }
  return attrs;
}

function resolveSafeImageUrl(candidate: string, baseUrl: string): string | null {
  const cleaned = candidate.trim();
  if (!cleaned) return null;
  try {
    const resolved = new URL(cleaned, baseUrl);
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') {
      return null;
    }
    const finalUrl = resolved.toString();
    if (finalUrl.length > 500) return null;
    return finalUrl;
  } catch {
    return null;
  }
}

function extractJsonLdImage(html: string, baseUrl: string): string | null {
  const scriptRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = scriptRegex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(match[1].trim()) as unknown;
      const queue: unknown[] = Array.isArray(parsed) ? [...parsed] : [parsed];
      while (queue.length > 0) {
        const node = queue.shift();
        if (!node || typeof node !== 'object') continue;
        const record = node as Record<string, unknown>;
        const img = record.image;
        if (typeof img === 'string') {
          const safe = resolveSafeImageUrl(img, baseUrl);
          if (safe) return safe;
        } else if (Array.isArray(img)) {
          for (const item of img) {
            if (typeof item === 'string') {
              const safe = resolveSafeImageUrl(item, baseUrl);
              if (safe) return safe;
            } else if (item && typeof item === 'object' && typeof (item as Record<string, unknown>).url === 'string') {
              const safe = resolveSafeImageUrl((item as Record<string, unknown>).url as string, baseUrl);
              if (safe) return safe;
            }
          }
        } else if (img && typeof img === 'object' && typeof (img as Record<string, unknown>).url === 'string') {
          const safe = resolveSafeImageUrl((img as Record<string, unknown>).url as string, baseUrl);
          if (safe) return safe;
        }
        if (Array.isArray(record['@graph'])) {
          queue.push(...(record['@graph'] as unknown[]));
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }
  return null;
}

export function extractMetaImageFromHtml(
  html: string,
  baseUrl: string
): { imageUrl: string | null; title: string | null } {
  const candidates: Array<{ priority: number; url: string }> = [];
  let title: string | null = null;

  const metaRegex = /<meta\s+[^>]*>/gi;
  let match: RegExpExecArray | null;
  while ((match = metaRegex.exec(html)) !== null) {
    const attrs = parseAttributes(match[0]);
    const prop = (attrs.property || attrs.name || attrs.itemprop || '').toLowerCase();
    const content = attrs.content || '';
    if (!content) continue;

    if (prop === 'og:image:secure_url' || prop === 'og:image') {
      const resolved = resolveSafeImageUrl(content, baseUrl);
      if (resolved) candidates.push({ priority: 1, url: resolved });
    } else if (prop === 'twitter:image' || prop === 'twitter:image:src') {
      const resolved = resolveSafeImageUrl(content, baseUrl);
      if (resolved) candidates.push({ priority: 2, url: resolved });
    } else if (prop === 'image') {
      const resolved = resolveSafeImageUrl(content, baseUrl);
      if (resolved) candidates.push({ priority: 3, url: resolved });
    } else if ((prop === 'og:title' || prop === 'twitter:title') && !title) {
      title = content.slice(0, 120);
    }
  }

  const linkRegex = /<link\s+[^>]*>/gi;
  while ((match = linkRegex.exec(html)) !== null) {
    const attrs = parseAttributes(match[0]);
    if ((attrs.rel || '').toLowerCase() === 'image_src' && attrs.href) {
      const resolved = resolveSafeImageUrl(attrs.href, baseUrl);
      if (resolved) candidates.push({ priority: 4, url: resolved });
    }
  }

  if (!title) {
    const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
    if (titleMatch?.[1]) {
      title = decodeHtmlEntities(titleMatch[1].replace(/\s+/g, ' ').trim()).slice(0, 120);
    }
  }

  candidates.sort((a, b) => a.priority - b.priority);
  const imageUrl = candidates[0]?.url ?? extractJsonLdImage(html, baseUrl);

  return { imageUrl, title };
}
