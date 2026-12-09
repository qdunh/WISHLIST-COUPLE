import dns from 'node:dns/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import {
  extractMetaImageFromHtml,
  isPrivateOrReservedIp,
  validateExternalProductUrl,
} from './src/utils/urlImageExtractor.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

async function assertSafeHostnameResolution(targetUrl: URL): Promise<void> {
  const host = targetUrl.hostname;
  const records = await dns.lookup(host, { all: true });
  if (!records || records.length === 0) {
    throw new Error('Không thể phân giải tên miền của đường dẫn này.');
  }
  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error('Không thể truy cập địa chỉ nội bộ hoặc không an toàn.');
    }
  }
}

async function fetchProductMetadataSafe(rawUrl: string): Promise<{
  imageUrl: string | null;
  title: string | null;
}> {
  let currentCheck = validateExternalProductUrl(rawUrl);
  if (!currentCheck.valid || !currentCheck.url) {
    throw new Error(currentCheck.error || 'Đường dẫn sản phẩm không hợp lệ.');
  }

  let currentUrl = currentCheck.url;
  const maxRedirects = 3;

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    await assertSafeHostnameResolution(currentUrl);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);

    try {
      const response = await fetch(currentUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (compatible; DoiMinhWishlistPreview/1.0; +https://example.com)',
          Accept:
            'text/html,application/xhtml+xml,image/avif,image/webp,image/png,image/jpeg,*/*;q=0.8',
          'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.8',
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location || hop === maxRedirects) {
          throw new Error('Đường dẫn chuyển hướng quá nhiều lần.');
        }
        const nextUrl = new URL(location, currentUrl);
        currentCheck = validateExternalProductUrl(nextUrl.toString());
        if (!currentCheck.valid || !currentCheck.url) {
          throw new Error(currentCheck.error || 'Liên kết chuyển hướng không hợp lệ.');
        }
        currentUrl = currentCheck.url;
        continue;
      }

      if (!response.ok) {
        throw new Error(`Trang sản phẩm phản hồi mã ${response.status}.`);
      }

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (contentType.startsWith('image/')) {
        const directUrl = currentUrl.toString();
        if (directUrl.length > 500) {
          throw new Error('Đường dẫn ảnh quá dài (tối đa 500 ký tự).');
        }
        return { imageUrl: directUrl, title: null };
      }

      if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
        throw new Error('Đường dẫn này không phải trang sản phẩm hoặc tệp ảnh.');
      }

      const reader = response.body?.getReader();
      if (!reader) {
        return { imageUrl: null, title: null };
      }

      const maxBytes = 512 * 1024;
      const chunks: Uint8Array[] = [];
      let total = 0;
      while (total < maxBytes) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          total += value.byteLength;
        }
      }
      void reader.cancel();

      const decoder = new TextDecoder('utf-8', { fatal: false });
      const html = decoder.decode(Buffer.concat(chunks));
      return extractMetaImageFromHtml(html, currentUrl.toString());
    } finally {
      clearTimeout(timer);
    }
  }

  return { imageUrl: null, title: null };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.post('/api/extract-product-image', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
    try {
      const result = await fetchProductMetadataSafe(rawUrl);
      if (!result.imageUrl) {
        res.status(422).json({
          error:
            'Không tìm thấy ảnh đại diện trên trang này. Bạn có thể dán trực tiếp link ảnh (URL) hoặc chọn ảnh minh họa có sẵn.',
          title: result.title,
        });
        return;
      }
      res.json(result);
    } catch (err) {
      const msg =
        err instanceof Error && err.name === 'AbortError'
          ? 'Trang sản phẩm phản hồi quá chậm. Bạn có thể dán trực tiếp link ảnh nhé.'
          : err instanceof Error
            ? err.message
            : 'Không thể lấy ảnh từ đường dẫn này.';
      res.status(400).json({ error: msg });
    }
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

void startServer();
