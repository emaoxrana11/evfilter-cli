#!/usr/bin/env node
import { parseArgs } from 'node:util';
import {
  FilterInputError,
  buildFilters,
  formatJsonl,
  parseTopics,
  parseWindows,
} from './filter.ts';
import { readJsonlRequests } from './jsonl.ts';

const HELP = `evfilter <window...> [options]

Build eth_getLogs filters from block windows and topic lists.

Examples:
  evfilter 18000000-18001000 --topic 0xdd
  evfilter 0x10..0x20 --topic 0xaa,0xbb --chunk 4
  cat requests.jsonl | evfilter --jsonl --chunk 100

Options:
  --topic <hex>       repeatable; comma values become an OR group
  --address <hex>     address to include on every filter
  --chunk <n>         split each window into ranges of at most n blocks
  --jsonl             read JSONL records from stdin
  -h, --help          show this help
`;

function parseChunk(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const chunk = Number(value);
  if (!Number.isSafeInteger(chunk) || chunk < 1) {
    throw new FilterInputError(`invalid chunk size: ${value}`);
  }
  return chunk;
}

export async function main(argv: string[]): Promise<number> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      topic: { type: 'string', multiple: true },
      address: { type: 'string' },
      chunk: { type: 'string' },
      jsonl: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });

  if (values.help) {
    process.stdout.write(HELP);
    return 0;
  }

  const topics = parseTopics(values.topic ?? []);
  const maxSpan = parseChunk(values.chunk);
  const address = values.address;

  if (values.jsonl) {
    if (positionals.length > 0) {
      throw new FilterInputError('--jsonl does not take positional windows');
    }
    const requests = await readJsonlRequests(process.stdin);
    const filters = requests.flatMap((request) =>
      buildFilters([request.window], request.topics.length > 0 ? request.topics : topics, {
        address: request.address ?? address,
        maxSpan,
      }),
    );
    process.stdout.write(formatJsonl(filters));
    return 0;
  }

  const windows = parseWindows(positionals);
  const filters = buildFilters(windows, topics, { address, maxSpan });
  process.stdout.write(formatJsonl(filters));
  return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  }).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`evfilter: ${message}`);
    process.exitCode = 2;
  });
}
