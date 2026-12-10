import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractGoogleDriveFileId,
  isValidWishImageSrc,
  normalizeWishImageInput,
} from './wishImage';

test('extractGoogleDriveFileId parses file/d, open?id, and uc?id share links', () => {
  assert.equal(
    extractGoogleDriveFileId('https://drive.google.com/file/d/1AbC_dEfG23456789/view?usp=sharing'),
    '1AbC_dEfG23456789'
  );
  assert.equal(
    extractGoogleDriveFileId('https://drive.google.com/open?id=1AbC_dEfG23456789'),
    '1AbC_dEfG23456789'
  );
  assert.equal(
    extractGoogleDriveFileId('https://drive.google.com/uc?export=view&id=1AbC_dEfG23456789'),
    '1AbC_dEfG23456789'
  );
  assert.equal(extractGoogleDriveFileId('https://example.com/photo.jpg'), null);
});

test('normalizeWishImageInput converts Google Drive share URLs into thumbnail display URLs', () => {
  const drive = normalizeWishImageInput(
    'https://drive.google.com/file/d/1AbC_dEfG23456789/view?usp=drive_link'
  );
  assert.equal(drive.isGoogleDrive, true);
  assert.equal(
    drive.url,
    'https://drive.google.com/thumbnail?id=1AbC_dEfG23456789&sz=w1200'
  );

  const regular = normalizeWishImageInput('https://cdn.example.com/gift.jpg');
  assert.equal(regular.isGoogleDrive, false);
  assert.equal(regular.url, 'https://cdn.example.com/gift.jpg');
});

test('isValidWishImageSrc allows https URLs and raster data URLs while blocking SVG/JS', () => {
  assert.equal(isValidWishImageSrc(''), true);
  assert.equal(isValidWishImageSrc('https://drive.google.com/thumbnail?id=abc&sz=w1200'), true);
  assert.equal(isValidWishImageSrc('data:image/jpeg;base64,/9j/4AAQSkZJRg=='), true);
  assert.equal(isValidWishImageSrc('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(isValidWishImageSrc('javascript:alert(1)'), false);
});
