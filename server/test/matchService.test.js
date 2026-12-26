import test from 'node:test';
import assert from 'node:assert/strict';
import { bucketForRuns, distanceBucket } from '../src/services/matchService.js';
import { moderateChat } from '../src/services/aiService.js';

test('prediction buckets cover all run totals', () => {
  assert.equal(bucketForRuns(5), '0-5');
  assert.equal(bucketForRuns(6), '6-10');
  assert.equal(bucketForRuns(10), '6-10');
  assert.equal(bucketForRuns(11), '11+');
});

test('prediction scoring distances use adjacent buckets', () => {
  assert.equal(distanceBucket('0-5', '0-5'), 0);
  assert.equal(distanceBucket('0-5', '6-10'), 1);
  assert.equal(distanceBucket('0-5', '11+'), 2);
});

test('chat moderation blocks multilingual and leetspeak abuse locally', async () => {
  assert.equal(await moderateChat('m4d4rch0d'), true);
  assert.equal(await moderateChat('तुम चूतिया हो'), true);
  assert.equal(await moderateChat('I hate this team'), true);
  assert.equal(await moderateChat('Great six! India is batting well'), false);
});
