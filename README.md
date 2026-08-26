# evfilter-cli

Build `eth_getLogs` filter objects from block windows and topic lists. Input is plain args or JSONL; output is one JSON filter per line.

## Quick start

```sh
node --experimental-strip-types src/cli.ts 18000000-18001000 --topic 0xdd
```

Local checkout:

```sh
git clone https://github.com/emaoxrana11/evfilter-cli
cd evfilter-cli
node --experimental-strip-types src/cli.ts 18000000-18001000 --topic 0xdd
```

## Flags

| flag | default | notes |
| --- | --- | --- |
| `--topic <hex>` | none | repeatable; comma values become an OR group; `any` or `*` becomes null |
| `--address <hex>` | none | adds an address field to every filter |
| `--chunk <n>` | none | split each window into ranges of at most n blocks |
| `--jsonl` | off | read records from stdin instead of positionals |
| `-h`, `--help` | off | print usage |

Positionals accept `from-to`, `from..to`, or a single block. Commas split multiple windows.

## JSONL input

Each line is an object. `window` is shorthand; `fromBlock` and `toBlock` are the explicit form. `topics` and `address` are optional.

```sh
echo '{"window":"18000000-18000003","topics":["0xdd"]}' | node --experimental-strip-types src/cli.ts --jsonl --chunk 2
```

Output:

```json
{"fromBlock":"0x112a880","toBlock":"0x112a881","topics":["0xdd"]}
{"fromBlock":"0x112a882","toBlock":"0x112a883","topics":["0xdd"]}
```

## Exit codes

| code | meaning |
| --- | --- |
| 0 | filters written |
| 2 | invalid window, topic, address, chunk, or JSONL |

## Tests

```sh
npm test
```

The suite uses `node:test` and needs Node 22+. No dependencies.

## Limits

Topics are checked for `0x` hex shape, not 32-byte length. Chunking runs after window expansion.
