import test from 'node:test';
import assert from 'node:assert/strict';
import { FilterInputError } from '../src/filter.ts';
import { parseJsonlRequest } from '../src/jsonl.ts';

test('jsonl accepts window shorthand', () => {
  const parsed = parseJsonlRequest({ window: '10-12', topics: ['0xdd'] }, 1);
  assert.deepEqual(parsed.window, { fromBlock: 10, toBlock: 12 });
  assert.deepEqual(parsed.topics, ['0xdd']);
});

test('jsonl accepts explicit block fields', () => {
  const parsed = parseJsonlRequest({ fromBlock: '0x10', toBlock: 18, address: '0x1234' }, 2);
  assert.deepEqual(parsed.window, { fromBlock: 16, toBlock: 18 });
  assert.equal(parsed.address, '0x1234');
});

test('jsonl rejects missing bounds', () => {
  assert.throws(() => parseJsonlRequest({ topics: [] }, 3), FilterInputError);
});

test('jsonl rejects reversed ranges', () => {
  assert.throws(() => parseJsonlRequest({ window: '12-10' }, 4), FilterInputError);
});
