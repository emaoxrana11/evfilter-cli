import {
  FilterInputError,
  parseBlockNumber,
  parseTopics,
  type BlockWindow,
  type TopicValue,
} from './filter.ts';
import { createInterface } from 'node:readline';
import type { Readable } from 'node:stream';

export interface JsonlRequest {
  window?: string;
  fromBlock?: string | number;
  toBlock?: string | number;
  topics?: string[];
  address?: string;
}

export interface ParsedRequest {
  window: BlockWindow;
  topics: TopicValue[];
  address?: string;
}

export function parseJsonlRequest(value: unknown, lineNumber: number): ParsedRequest {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new FilterInputError(`line ${lineNumber}: expected an object`);
  }
  const record = value as JsonlRequest;
  const windowText = typeof record.window === 'string' ? record.window : undefined;
  let fromBlock: number;
  let toBlock: number;
  if (windowText) {
    const parts = windowText.split(windowText.includes('..') ? '..' : '-');
    if (parts.length > 2) throw new FilterInputError(`line ${lineNumber}: invalid window`);
    fromBlock = parseBlockNumber(parts[0]);
    toBlock = parts.length === 2 ? parseBlockNumber(parts[1]) : fromBlock;
  } else {
    if (record.fromBlock === undefined || record.toBlock === undefined) {
      throw new FilterInputError(`line ${lineNumber}: window or fromBlock/toBlock required`);
    }
    fromBlock = parseBlockNumber(record.fromBlock);
    toBlock = parseBlockNumber(record.toBlock);
  }
  if (toBlock < fromBlock) throw new FilterInputError(`line ${lineNumber}: window ends before it starts`);
  const rawTopics = Array.isArray(record.topics) ? record.topics : [];
  const topics = parseTopics(rawTopics.filter((item): item is string => typeof item === 'string'));
  const address = typeof record.address === 'string' ? record.address : undefined;
  return { window: { fromBlock, toBlock }, topics, address };
}

export async function readJsonlRequests(stream: Readable): Promise<ParsedRequest[]> {
  const requests: ParsedRequest[] = [];
  const lines = createInterface({ input: stream, crlfDelay: Infinity });
  let lineNumber = 0;
  for await (const line of lines) {
    lineNumber += 1;
    if (!line.trim()) continue;
    let value: unknown;
    try {
      value = JSON.parse(line);
    } catch {
      throw new FilterInputError(`line ${lineNumber}: invalid json`);
    }
    requests.push(parseJsonlRequest(value, lineNumber));
  }
  return requests;
}
