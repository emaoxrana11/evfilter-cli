export interface BlockWindow {
  fromBlock: number;
  toBlock: number;
}

export type TopicValue = string | string[] | null;

export interface LogFilter {
  fromBlock: string;
  toBlock: string;
  topics: TopicValue[];
  address?: string;
}

export interface FilterOptions {
  maxSpan?: number;
  address?: string;
}

const DECIMAL = /^[0-9]+$/;
const HEX = /^0x[0-9a-fA-F]+$/;
const TOPIC = /^0x[0-9a-fA-F]+$/;

export class FilterInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FilterInputError';
  }
}

export function parseBlockNumber(value: string | number): number {
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new FilterInputError(`invalid block number: ${value}`);
    }
    return value;
  }
  const text = value.trim();
  if (DECIMAL.test(text)) {
    const n = Number(text);
    if (!Number.isSafeInteger(n)) throw new FilterInputError(`block out of range: ${value}`);
    return n;
  }
  if (HEX.test(text)) {
    const n = Number.parseInt(text.slice(2), 16);
    if (!Number.isSafeInteger(n)) throw new FilterInputError(`block out of range: ${value}`);
    return n;
  }
  throw new FilterInputError(`invalid block number: ${value}`);
}

export function parseWindow(value: string): BlockWindow {
  const text = value.trim();
  if (!text) throw new FilterInputError('empty block window');
  const separator = text.includes('..') ? '..' : '-';
  const parts = text.split(separator);
  if (parts.length > 2) throw new FilterInputError(`invalid window: ${value}`);
  const fromBlock = parseBlockNumber(parts[0]);
  const toBlock = parts.length === 2 ? parseBlockNumber(parts[1]) : fromBlock;
  if (toBlock < fromBlock) throw new FilterInputError(`window ends before it starts: ${value}`);
  return { fromBlock, toBlock };
}

export function parseWindows(values: string[]): BlockWindow[] {
  if (values.length === 0) throw new FilterInputError('at least one block window is required');
  return values.flatMap((value) => value.split(',').map((part) => parseWindow(part)));
}

export function chunkWindow(window: BlockWindow, maxSpan = 1000): BlockWindow[] {
  if (!Number.isSafeInteger(maxSpan) || maxSpan < 1) {
    throw new FilterInputError(`invalid chunk size: ${maxSpan}`);
  }
  const chunks: BlockWindow[] = [];
  for (let start = window.fromBlock; start <= window.toBlock; start += maxSpan) {
    chunks.push({
      fromBlock: start,
      toBlock: Math.min(start + maxSpan - 1, window.toBlock),
    });
  }
  return chunks;
}

function parseTopicValue(value: string): TopicValue {
  const text = value.trim();
  if (!text) throw new FilterInputError('empty topic');
  if (text === '*' || text.toLowerCase() === 'any') return null;
  const parts = text.split(',').map((part) => part.trim()).filter(Boolean);
  if (parts.length === 0) throw new FilterInputError(`invalid topic: ${value}`);
  for (const part of parts) {
    if (!TOPIC.test(part)) throw new FilterInputError(`invalid topic: ${part}`);
  }
  return parts.length === 1 ? parts[0] : parts;
}

export function parseTopics(values: string[]): TopicValue[] {
  return values.map(parseTopicValue);
}

export function buildFilter(window: BlockWindow, topics: TopicValue[], address?: string): LogFilter {
  if (address && !TOPIC.test(address)) {
    throw new FilterInputError(`invalid address: ${address}`);
  }
  const filter: LogFilter = {
    fromBlock: `0x${window.fromBlock.toString(16)}`,
    toBlock: `0x${window.toBlock.toString(16)}`,
    topics,
  };
  if (address) filter.address = address;
  return filter;
}

export function buildFilters(windows: BlockWindow[], topics: TopicValue[], options: FilterOptions = {}): LogFilter[] {
  const maxSpan = options.maxSpan ?? 0;
  const expanded = maxSpan > 0 ? windows.flatMap((window) => chunkWindow(window, maxSpan)) : windows;
  return expanded.map((window) => buildFilter(window, topics, options.address));
}

export function formatJsonl(filters: LogFilter[]): string {
  return filters.map((filter) => JSON.stringify(filter)).join('\n') + (filters.length > 0 ? '\n' : '');
}
