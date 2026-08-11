import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FilterInputError,
  buildFilter,
  buildFilters,
  chunkWindow,
  formatJsonl,
  parseBlockNumber,
  parseTopics,
  parseWindow,
  parseWindows,
} from '../src/filter.ts';

test('parseBlockNumber reads decimal and hex', () => {
  assert.equal(parseBlockNumber('18000000'), 18000000);
  assert.equal(parseBlockNumber('0x112a880'), 18000000);
});

test('parseBlockNumber rejects junk', () => {
  assert.throws(() => parseBlockNumber('nope'), FilterInputError);
  assert.throws(() => parseBlockNumber('-1'), FilterInputError);
});

test('parseWindow handles open and closed ranges', () => {
  assert.deepEqual(parseWindow('10-12'), { fromBlock: 10, toBlock: 12 });
  assert.deepEqual(parseWindow('0x10..0x12'), { fromBlock: 16, toBlock: 18 });
  assert.deepEqual(parseWindow('42'), { fromBlock: 42, toBlock: 42 });
});

test('parseWindow rejects reversed ranges', () => {
  assert.throws(() => parseWindow('12-10'), FilterInputError);
});

test('parseWindows splits commas', () => {
  assert.deepEqual(parseWindows(['1-2,4-5']), [
    { fromBlock: 1, toBlock: 2 },
    { fromBlock: 4, toBlock: 5 },
  ]);
});

test('parseTopics builds wildcard and OR groups', () => {
  assert.deepEqual(parseTopics(['*', '0xaa,0xbb', '0xcc']), [null, ['0xaa', '0xbb'], '0xcc']);
});

test('parseTopics rejects non-hex values', () => {
  assert.throws(() => parseTopics(['0xzz']), FilterInputError);
});

test('chunkWindow splits on max span', () => {
  assert.deepEqual(chunkWindow({ fromBlock: 10, toBlock: 15 }, 2), [
    { fromBlock: 10, toBlock: 11 },
    { fromBlock: 12, toBlock: 13 },
    { fromBlock: 14, toBlock: 15 },
  ]);
});

test('buildFilter emits hex block strings', () => {
  assert.deepEqual(buildFilter({ fromBlock: 16, toBlock: 18 }, ['0xdd']), {
    fromBlock: '0x10',
    toBlock: '0x12',
    topics: ['0xdd'],
  });
});

test('buildFilters applies chunking and address', () => {
  const filters = buildFilters([{ fromBlock: 1, toBlock: 3 }], ['0xaa'], {
    maxSpan: 2,
    address: '0x1234',
  });
  assert.equal(filters.length, 2);
  assert.equal(filters[1]?.address, '0x1234');
});

test('formatJsonl writes one object per line', () => {
  const text = formatJsonl([
    { fromBlock: '0x1', toBlock: '0x1', topics: [] },
    { fromBlock: '0x2', toBlock: '0x2', topics: ['0xaa'] },
  ]);
  assert.equal(text.trim().split('\n').length, 2);
  assert.ok(text.endsWith('\n'));
});
