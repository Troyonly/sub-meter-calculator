import path from "path";

interface LogEntry {
  date: string;
  prev: number;
  curr: number;
  kwhUsed: number;
  rate: number;
  totalCost: number;
}
import readline from "readline";
import fs from "fs";

readline.emitKeypressEvents(process.stdin);
if (process.stdin.isTTY) {
  process.stdin.setRawMode(true);
}

function askNumber(question: string): Promise<number> {
  return new Promise((resolve) => {
    process.stdout.write(question);
    let input = "";

    const onKeypress = (str: string = "", key?: readline.Key) => {
      // Esc or Ctrl+C to exit
      if (key && (key.name === "escape" || (key.ctrl && key.name === "c"))) {
        process.stdout.write("\nCancelled by user.\n");
        if (process.stdin.isTTY) process.stdin.setRawMode(false);
        process.exit(0);
      }
      // Enter Submits (only if input has at least one digit)
      if (key && key.name === "return") {
        if (/^\d+(\.\d+)?$/.test(input)) {
          process.stdin.removeListener("keypress", onKeypress);
          process.stdout.write("\n");
          resolve(parseFloat(input));
        }
        return;
      }
      // Backspace removes the last character from screen and memory
      if (key && key.name === "backspace") {
        if (input.length > 0) {
          input = input.slice(0, -1);
          process.stdout.write("\b \b");
        }
        return;
      }
      // Only allow digits and a single decimal point
      const isDigit = /^[0-9]$/.test(str);
      const isFirstDot = str === "." && !input.includes(".");

      if (isDigit || isFirstDot) {
        input += str;
        process.stdout.write(str);
      }
      //Anything else is ignored
    };
    process.stdin.on("keypress", onKeypress);
  });
}

function calculateCost(
  prevReading: number,
  currReading: number,
  ratePerKwh: number,
): { kwhUsed: number; totalCost: number } {
  const kwhUsed = currReading - prevReading;
  const totalCost = kwhUsed * ratePerKwh;
  return { kwhUsed, totalCost };
}

const LOG_FILE = path.join(import.meta.dirname, "log.json");

function getLastLog(): LogEntry | null {
  if (!fs.existsSync(LOG_FILE)) return null;
  const raw = fs.readFileSync(LOG_FILE, "utf-8");
  const logs: LogEntry[] = JSON.parse(raw);
  return logs.length > 0 ? (logs[logs.length - 1] ?? null) : null;
}

function saveLog(entry: LogEntry): void {
  let logs: LogEntry[] = [];
  if (fs.existsSync(LOG_FILE)) {
    const raw = fs.readFileSync(LOG_FILE, "utf-8");
    logs = JSON.parse(raw);
  }

  logs.push(entry);
  fs.writeFileSync(LOG_FILE, JSON.stringify(logs, null, 2));
}

function showHistory(): void {
  if (!fs.existsSync(LOG_FILE)) {
    console.log("No Readings Logged Yet.");
    return;
  }

  const raw = fs.readFileSync(LOG_FILE, "utf-8");
  const logs: LogEntry[] = JSON.parse(raw);

  if (logs.length === 0) {
    console.log("No Readings Logged Yet.");
    return;
  }

  let totalKwh = 0;
  let totalCost = 0;

  console.log("=== Sub-Meter Reading History ===");
  for (const log of logs) {
    totalKwh += log.kwhUsed;
    totalCost += log.totalCost;
    console.log(
      `${log.date} | ${log.prev} -> ${log.curr} | ${log.kwhUsed.toFixed(2)} kWh | PHP ${log.totalCost.toFixed(2)}`,
    );
  }
  console.log("----------------------------------------");
  console.log(
    `Total: ${totalKwh.toFixed(2)} kWh | PHP ${totalCost.toFixed(2)}`,
  );
}

async function main() {
  if (process.argv.includes("--history")) {
    showHistory();
    if (process.stdin.isTTY) process.stdin.setRawMode(false);
    process.exit(0);
  }

  console.log("=== Sub-Meter Electricity Calculator ===");

  const lastLog = getLastLog();
  let prev: number, curr: number;

  if (lastLog) {
    console.log(`\nLast Readings: ${lastLog.curr} kWh (${lastLog.date})`);
  }

  while (true) {
    if (lastLog) {
      prev = lastLog.curr;
    } else {
      prev = await askNumber("Previous meter reading (kWh): ");
    }
    curr = await askNumber("Current meter reading (kWh): ");

    if (curr <= prev) {
      console.log(
        "\nCurrent reading cannot be lower or equal to previous reading. Try again. \n",
      );
      continue;
    }
    break;
  }
  const rate = await askNumber("Rate per kWh (PHP): ");
  const { kwhUsed, totalCost } = calculateCost(prev, curr, rate);

  console.log(`\nUsage: ${kwhUsed.toFixed(2)} kWh`);
  console.log(`Estimated Cost: PHP ${totalCost.toFixed(2)}`);

  if (process.stdin.isTTY) process.stdin.setRawMode(false);
  const entry = {
    date: new Date().toISOString().split("T")[0] ?? "",
    prev,
    curr,
    kwhUsed: Number(kwhUsed.toFixed(2)),
    rate,
    totalCost: Number(totalCost.toFixed(2)),
  };
  saveLog(entry);
  console.log(`Log saved to ${LOG_FILE}`);
  process.exit(0);
}

main();
