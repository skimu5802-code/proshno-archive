import "dotenv/config";
import { stdin as input, stdout as output } from "node:process";
import { createInterface, type Interface } from "node:readline/promises";
import { messages } from "@/lib/messages";
import { AppError } from "@/server/errors/app-error";
import { createSuperAdmin } from "@/server/services/admin-service";

interface Credentials {
  name: string;
  email: string;
  password: string;
}

/** Reads a password with echo disabled on a TTY; the value is never printed or logged. */
async function readPassword(rl: Interface, label: string): Promise<string> {
  rl.pause();
  output.write(`${label}: `);
  return new Promise<string>((resolve, reject) => {
    const stream = input;
    const wasRaw = stream.isRaw ?? false;
    stream.setRawMode(true);
    stream.resume();
    stream.setEncoding("utf8");

    let value = "";
    const cleanup = (): void => {
      stream.off("data", onData);
      stream.setRawMode(wasRaw);
      stream.pause();
    };
    const onData = (chunk: string): void => {
      for (const character of chunk) {
        if (character === "\r" || character === "\n") {
          cleanup();
          output.write("\n");
          resolve(value);
          return;
        }
        if (character === "\u0003") {
          cleanup();
          output.write("\n");
          reject(new Error("Aborted"));
          return;
        }
        if (character === "\u007f" || character === "\b") {
          value = value.slice(0, -1);
          continue;
        }
        value += character;
        output.write("*");
      }
    };
    stream.on("data", onData);
  });
}

async function readCredentials(rl: Interface): Promise<Credentials> {
  if (!input.isTTY) {
    output.write(`${messages.cli.name}: ${messages.cli.email}: ${messages.cli.password}: `);
    const lines: string[] = [];
    for await (const line of rl) {
      lines.push(line);
      if (lines.length === 3) {
        break;
      }
    }
    return {
      name: (lines[0] ?? "").trim(),
      email: (lines[1] ?? "").trim(),
      password: (lines[2] ?? "").trimEnd(),
    };
  }

  const name = (await rl.question(`${messages.cli.name}: `)).trim();
  const email = (await rl.question(`${messages.cli.email}: `)).trim();
  return { name, email, password: await readPassword(rl, messages.cli.password) };
}

async function main(): Promise<void> {
  const rl = createInterface({ input, output });
  try {
    const credentials = await readCredentials(rl);
    rl.close();
    const admin = await createSuperAdmin(credentials);
    output.write(`${messages.cli.created} ${admin.email}\n`);
  } catch (error) {
    output.write(`${error instanceof AppError ? error.message : messages.errors.internal}\n`);
    process.exitCode = 1;
  } finally {
    rl.close();
  }
}

void main();
