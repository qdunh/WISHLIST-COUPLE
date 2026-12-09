import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractMetaImageFromHtml,
  isPrivateOrReservedIp,
  validateExternalProductUrl,
} from './urlImageExtractor';

test('isPrivateOrReservedIp blocks loopback, private ranges, and cloud metadata IPs', () => {
  assert.equal(isPrivateOrReservedIp('127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('10.0.0.5'), true);
  assert.equal(isPrivateOrReservedIp('172.16.0.1'), true);
  assert.equal(isPrivateOrReservedIp('192.168.1.10'), true);
  assert.equal(isPrivateOrReservedIp('169.254.169.254'), true);
  assert.equal(isPrivateOrReservedIp('::1'), true);
  assert.equal(isPrivateOrReservedIp('::ffff:127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('93.184.216.34'), false);
});

test('validateExternalProductUrl enforces http/https and rejects internal hosts', () => {
  assert.equal(validateExternalProductUrl('http://localhost:3000/test').valid, false);
  assert.equal(validateExternalProductUrl('http://127.0.0.1/admin').valid, false);
  assert.equal(validateExternalProductUrl('javascript:alert(1)').valid, false);
  assert.equal(validateExternalProductUrl('file:///etc/passwd').valid, false);
  assert.equal(validateExternalProductUrl('https://shop.example.com/item/123').valid, true);
});

test('extractMetaImageFromHtml extracts og:image, relative URLs, JSON-LD, and title', () => {
  const html = `
    <html>
      <head>
        <title>Váy hoa hồng pastel</title>
        <meta property="og:title" content="Váy Linen Hồng Phấn &amp; Ren" />
        <meta property="og:image" content="/images/dress-pink.jpg?w=800" />
      </head>
    </html>
  `;
  const result = extractMetaImageFromHtml(html, 'https://boutique.example.com/p/1');
  assert.equal(result.imageUrl, 'https://boutique.example.com/images/dress-pink.jpg?w=800');
  assert.equal(result.title, 'Váy Linen Hồng Phấn & Ren');

  const jsonLdHtml = `
    <html>
      <head>
        <script type="application/ld+json">
          {"@type": "Product", "name": "Cốc gốm", "image": ["https://cdn.example.com/mug.webp"]}
        </script>
      </head>
    </html>
  `;
  const ldResult = extractMetaImageFromHtml(jsonLdHtml, 'https://shop.example.com/mug');
  assert.equal(ldResult.imageUrl, 'https://cdn.example.com/mug.webp');
});
