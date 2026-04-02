import type { OutputFormat } from "./types.ts";

export function output(data: unknown, format: OutputFormat): void {
  if (format === "table") {
    if (Array.isArray(data)) {
      console.table(data);
    } else {
      console.table([data]);
    }
  } else {
    console.log(JSON.stringify(data, null, 2));
  }
}

export function outputError(message: string, code: string): never {
  console.error(JSON.stringify({ error: message, code }, null, 2));
  process.exit(1);
}
