import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AVATAR_MAX_LENGTH,
  getPartnerInitial,
  isValidAvatarSrc,
  sanitizeAvatarSrc,
} from './avatarImage';

test('isValidAvatarSrc allows empty, https URLs, and safe raster data URLs while blocking SVG/JS', () => {
  assert.equal(isValidAvatarSrc(''), true);
  assert.equal(isValidAvatarSrc('https://cdn.example.com/avatar.jpg'), true);
  assert.equal(isValidAvatarSrc('data:image/jpeg;base64,/9j/4AAQSkZJRg=='), true);
  assert.equal(isValidAvatarSrc('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isValidAvatarSrc('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(isValidAvatarSrc('javascript:alert(1)'), false);
  assert.equal(isValidAvatarSrc(`https://example.com/${'a'.repeat(500)}`), false);
  assert.equal(
    isValidAvatarSrc(`data:image/jpeg;base64,${'A'.repeat(AVATAR_MAX_LENGTH)}`),
    false
  );
  assert.equal(sanitizeAvatarSrc('javascript:alert(1)'), '');
});

test('getPartnerInitial returns uppercase first character or fallback', () => {
  assert.equal(getPartnerInitial('minh'), 'M');
  assert.equal(getPartnerInitial('  Linh '), 'L');
  assert.equal(getPartnerInitial(''), '?');
  assert.equal(getPartnerInitial(null), '?');
});
