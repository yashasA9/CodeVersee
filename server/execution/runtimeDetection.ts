import { spawn } from 'child_process';
import { runtimeCommands } from '../config';

export type RuntimeName = 'python' | 'node' | 'gcc' | 'java' | 'javac' | 'cpp' | 'go' | 'rust' | 'npm';

export interface RuntimeCommand {
  name: RuntimeName;
  command: string;
  path?: string;
  version?: string;
}

export interface RuntimeAvailability {
  python: boolean;
  node: boolean;
  gcc: boolean;
  java: boolean;
  cpp: boolean;
  go: boolean;
  rust: boolean;
}

const isWindows = process.platform === 'win32';

const runtimeCandidates: Record<RuntimeName, string[]> = Object.fromEntries(
  Object.entries(runtimeCommands).map(([name, command]) => [name, command ? [command] : []]),
) as Record<RuntimeName, string[]>;

export class RuntimeUnavailableError extends Error {
  constructor(
    public readonly runtime: RuntimeName,
    message: string,
  ) {
    super(message);
    this.name = 'RuntimeUnavailableError';
  }
}

export function getRuntimeCandidates(runtime: RuntimeName): string[] {
  return runtimeCandidates[runtime] ?? [];
}

export async function checkRuntime(): Promise<RuntimeAvailability> {
  const runtimeNames: Array<keyof RuntimeAvailability> = ['python', 'node', 'gcc', 'java', 'cpp', 'go', 'rust'];
  const checks = await Promise.all(
    runtimeNames.map(async (runtime) => [runtime, Boolean(await resolveRuntimeCommand(runtime))] as const),
  );

  return checks.reduce(
    (acc, [runtime, available]) => ({ ...acc, [runtime]: available }),
    {
      python: false,
      node: false,
      gcc: false,
      java: false,
      cpp: false,
      go: false,
      rust: false,
    },
  );
}

export async function resolveRuntimeCommand(
  runtime: RuntimeName,
  candidates = getRuntimeCandidates(runtime),
): Promise<RuntimeCommand | null> {
  for (const command of candidates) {
    const commandPath = await checkCommandAvailable(command);
    if (!commandPath) {
      continue;
    }

    const version = await getCommandVersion(commandPath);
    if (!version) {
      continue;
    }

    return {
      name: runtime,
      command,
      path: commandPath,
      version,
    };
  }

  return null;
}

export async function checkCommandAvailable(command: string): Promise<string | null> {
  const locator = isWindows ? 'where' : 'which';
  const result = await runProbe(locator, [command]);

  if (result.code !== 0) {
    return null;
  }

  return result.output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean) ?? null;
}

export function formatTriedCommands(runtime: RuntimeName): string {
  return getRuntimeCandidates(runtime).join(', ');
}

async function getCommandVersion(command: string): Promise<string | undefined> {
  const result = await runProbe(command, ['--version']);
  if (result.code !== 0) {
    return undefined;
  }

  return result.output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean);
}

function runProbe(command: string, args: string[]): Promise<{ code: number; output: string }> {
  return new Promise((resolve) => {
    let output = '';
    // On Windows, use shell for built-in commands like 'where' and for .cmd files
    const isWindowsShellCommand = process.platform === 'win32' && (command.toLowerCase() === 'where' || command.toLowerCase().endsWith('.cmd'));
    const child = spawn(command, args, {
      shell: isWindowsShellCommand,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    child.stdout.on('data', (chunk) => {
      output += chunk.toString();
    });

    child.stderr.on('data', (chunk) => {
      output += chunk.toString();
    });

    child.on('error', (error: NodeJS.ErrnoException) => {
      resolve({ code: 1, output: error.message });
    });

    child.on('close', (code) => {
      resolve({ code: code ?? 0, output });
    });
  });
}
