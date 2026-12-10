import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canJoinCoupleSpace,
  computeDaysTogether,
  computeWishlistStats,
  createSeedDemoData,
  filterAndSortWishes,
  formatVnd,
  generateJoinCode,
  isValidJoinCode,
  normalizeJoinCode,
  sanitizeWishPayload,
  validateCreateCoupleInput,
  validateJoinCoupleInput,
  validateWishInput,
} from './wishlistLogic';

test('normalizeJoinCode strips invalid chars, uppercases, and truncates to 6', () => {
  assert.equal(normalizeJoinCode(' rose-26 '), 'ROSE26');
  assert.equal(normalizeJoinCode('ab12cd99'), 'AB12CD');
  assert.equal(isValidJoinCode('ROSE26'), true);
  assert.equal(isValidJoinCode('rose26'), false);
  assert.equal(isValidJoinCode('R26'), false);
});

test('generateJoinCode produces valid 6-char uppercase code from allowed alphabet', () => {
  const code = generateJoinCode(() => 0.5);
  assert.equal(code.length, 6);
  assert.equal(isValidJoinCode(code), true);
});

test('validateCreateCoupleInput and validateJoinCoupleInput reject empty or oversized inputs', () => {
  assert.equal(validateCreateCoupleInput({ title: '', partnerName: 'Minh' }).valid, false);
  assert.equal(validateCreateCoupleInput({ title: 'Hai Đứa', partnerName: '' }).valid, false);
  assert.equal(validateCreateCoupleInput({ title: 'Minh & Linh', partnerName: 'Minh' }).valid, true);

  const badJoin = validateJoinCoupleInput({ code: '123', partnerName: 'Linh' });
  assert.equal(badJoin.valid, false);

  const okJoin = validateJoinCoupleInput({ code: 'rose26', partnerName: 'Linh' });
  assert.equal(okJoin.valid, true);
  assert.equal(okJoin.normalizedCode, 'ROSE26');
});

test('canJoinCoupleSpace enforces 2-partner limit and allows existing members to re-enter', () => {
  const { couple } = createSeedDemoData('ROSE26', 'u1', 'Minh', null, null, 'Minh & Linh');
  assert.deepEqual(canJoinCoupleSpace(null, 'u2').allowed, false);
  assert.deepEqual(canJoinCoupleSpace(couple, 'u1'), { allowed: true, role: 'partner1' });
  assert.deepEqual(canJoinCoupleSpace(couple, 'u2'), { allowed: true, role: 'partner2' });

  const fullCouple = { ...couple, partner2Id: 'u2', partner2Name: 'Linh' };
  assert.equal(canJoinCoupleSpace(fullCouple, 'u2').allowed, true);
  assert.equal(canJoinCoupleSpace(fullCouple, 'u3').allowed, false);
});

test('validateWishInput and sanitizeWishPayload enforce schema bounds and URL check', () => {
  assert.equal(
    validateWishInput({ title: '', note: '', priceEstimate: 0, link: '' }).valid,
    false
  );
  assert.equal(
    validateWishInput({ title: 'Hoa hồng', note: '', priceEstimate: 100000, link: 'ftp://bad' }).valid,
    false
  );
  assert.equal(
    validateWishInput({ title: 'Hoa hồng', note: 'Tặng em', priceEstimate: 250000, link: 'https://example.com' }).valid,
    true
  );

  assert.equal(
    validateWishInput({
      title: 'Hoa hồng',
      note: 'Tặng em',
      priceEstimate: 250000,
      link: 'https://example.com',
      imageKey: 'custom',
      customImageUrl: '',
    }).valid,
    false
  );
  assert.equal(
    validateWishInput({
      title: 'Hoa hồng',
      note: 'Tặng em',
      priceEstimate: 250000,
      link: 'https://example.com',
      imageKey: 'custom',
      customImageUrl: 'https://cdn.example.com/roses.jpg',
    }).valid,
    true
  );

  const sanitized = sanitizeWishPayload({
    title: '  Áo len hồng  ',
    note: '  Size M  ',
    category: 'gift',
    priority: 'soon',
    priceEstimate: 450000.4,
    link: ' https://example.com ',
    imageKey: 'custom',
    customImageUrl: ' https://cdn.example.com/sweater.jpg ',
  });
  assert.equal(sanitized.title, 'Áo len hồng');
  assert.equal(sanitized.note, 'Size M');
  assert.equal(sanitized.priceEstimate, 450000);
  assert.equal(sanitized.customImageUrl, 'https://cdn.example.com/sweater.jpg');

  const driveSanitized = sanitizeWishPayload({
    title: 'Váy linen',
    note: '',
    category: 'gift',
    priority: 'soon',
    priceEstimate: 450000,
    link: '',
    imageKey: 'custom',
    customImageUrl: 'https://drive.google.com/file/d/1AbC_dEfG23456789/view?usp=sharing',
  });
  assert.equal(
    driveSanitized.customImageUrl,
    'https://drive.google.com/thumbnail?id=1AbC_dEfG23456789&sz=w1200'
  );

  const clearedCustom = sanitizeWishPayload({
    title: 'Áo len',
    note: '',
    category: 'gift',
    priority: 'soon',
    priceEstimate: 0,
    link: '',
    imageKey: 'none',
    customImageUrl: 'https://cdn.example.com/ignored.jpg',
  });
  assert.equal(clearedCustom.customImageUrl, '');
});

test('filterAndSortWishes and computeWishlistStats accurately categorize and sort', () => {
  const { wishes } = createSeedDemoData('ROSE26', 'u1', 'Minh', 'u2', 'Linh');
  const stats = computeWishlistStats(wishes);
  assert.equal(stats.total, 4);
  assert.equal(stats.openCount, 2);
  assert.equal(stats.reservedCount, 1);
  assert.equal(stats.fulfilledCount, 1);
  assert.equal(stats.highPriorityPendingCount, 1);
  assert.equal(stats.fulfilledPercent, 25);
  assert.equal(stats.totalEstimate, 6660000);
  assert.equal(stats.fulfilledEstimate, 890000);

  const travelOnly = filterAndSortWishes(
    wishes,
    { category: 'travel', status: 'all', search: '', authorFilter: 'all' },
    'u1'
  );
  assert.equal(travelOnly.length, 1);
  assert.equal(travelOnly[0].id, 'wish-demo-2');

  const sorted = filterAndSortWishes(
    wishes,
    { category: 'all', status: 'all', search: '', authorFilter: 'all' },
    'u1'
  );
  assert.equal(sorted[0].status, 'open');
  assert.equal(sorted[sorted.length - 1].status, 'fulfilled');
});

test('computeDaysTogether counts days accurately and rejects invalid or future dates', () => {
  const refNow = new Date(2026, 11, 9); // 2026-12-09
  assert.equal(computeDaysTogether('2026-12-09', refNow), 1);
  assert.equal(computeDaysTogether('2026-12-01', refNow), 9);
  assert.equal(computeDaysTogether('2026-12-15', refNow), null);
  assert.equal(computeDaysTogether('', refNow), null);
  assert.equal(computeDaysTogether('2024-02-31', refNow), null);
});

test('formatVnd formats currency cleanly', () => {
  assert.equal(formatVnd(0), 'Không đặt ngân sách');
  assert.match(formatVnd(1250000), /1\.250\.000\s₫/);
});
