# Sub-Meter Electricity Calculator

A lightweight TypeScript CLI tool for calculating electricity usage and cost from sub-meter readings, with local logging.

## Features

- Raw terminal input validation (digits and a single decimal point only)
- Instant exit with `Esc` or `Ctrl + C`
- Prevents backwards meter readings using `log.json` history
- Saves dated usage and cost entries locally to `log.json` (PHP)

## Requirements

- Node.js (v26+ to run `.ts` files directly)

## Usage

```bash
node index.ts
```
