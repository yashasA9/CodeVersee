import { spawn } from 'child_process';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

export interface ProcessRunResult {
  stdout: string;
  stderr: string;
  code: number;
  executionTime: number;
  timedOut?: boolean;
  errorCode?: string;
}

export interface RunProcessOptions {
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  input?: string;
  timeoutMs?: number;
  shell?: boolean;
}

export class TemporaryWorkspace {
  constructor(public readonly root: string) {}

  pathFor(fileName: string): string {
    return path.join(this.root, fileName);
  }

  async writeFile(fileName: string, content: string): Promise<string> {
    const normalized = fileName.replace(/\\/g, '/').replace(/^\/+/, '');
    const segments = normalized.split('/').filter(Boolean);
    if (!segments.length || segments.includes('..')) throw new Error(`Invalid workspace file path: ${fileName}`);
    const filePath = path.resolve(this.root, ...segments);
    const rootPrefix = `${path.resolve(this.root)}${path.sep}`;
    if (!filePath.startsWith(rootPrefix)) throw new Error(`Workspace file path escapes execution root: ${fileName}`);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, content, 'utf8');
    return filePath;
  }

  async linkDirectory(name: string, target: string): Promise<void> {
    const linkPath = this.pathFor(name);
    try {
      await fs.symlink(target, linkPath, process.platform === 'win32' ? 'junction' : 'dir');
    } catch (error: any) {
      if (error?.code !== 'EEXIST') throw error;
    }
  }

  async cleanup(): Promise<void> {
    await fs.rm(this.root, { recursive: true, force: true });
  }
}

export async function prepareExecutionWorkspace(
  workspace: TemporaryWorkspace,
  request: { code: string; fileName?: string; files?: Array<{ name?: string; path?: string; content: string }> },
  defaultFileName: string,
): Promise<{ mainPath: string; writtenPaths: string[] }> {
  const writtenPaths: string[] = [];
  for (const file of request.files ?? []) {
    const filePath = file.path || file.name;
    if (!filePath || typeof file.content !== 'string') continue;
    writtenPaths.push(await workspace.writeFile(filePath, file.content));
  }
  const mainName = request.fileName || defaultFileName;
  const mainPath = await workspace.writeFile(mainName, request.code);
  if (!writtenPaths.includes(mainPath)) writtenPaths.push(mainPath);
  return { mainPath, writtenPaths };
}

export async function createTemporaryWorkspace(): Promise<TemporaryWorkspace> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'codeverse-run-'));
  return new TemporaryWorkspace(root);
}

export async function withTemporaryWorkspace<T>(callback: (workspace: TemporaryWorkspace) => Promise<T>): Promise<T> {
  const workspace = await createTemporaryWorkspace();
  try {
    return await callback(workspace);
  } finally {
    await workspace.cleanup();
  }
}

export function runProcess(command: string, args: string[], options: RunProcessOptions = {}): Promise<ProcessRunResult> {
  return new Promise((resolve) => {
    const startTime = Date.now();
    const timeoutMs = options.timeoutMs ?? 10000;
    let stdout = '';
    let stderr = '';
    let settled = false;

    const child = spawn(command, args, {
      cwd: options.cwd,
      env: { ...process.env, ...options.env },
      shell: options.shell ?? false,
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    const finish = (result: Omit<ProcessRunResult, 'executionTime'>) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      resolve({
        ...result,
        executionTime: Date.now() - startTime,
      });
    };

    const timer = setTimeout(() => {
      try {
        child.kill('SIGKILL');
      } catch {
        child.kill();
      }

      finish({
        stdout,
        stderr: appendLine(stderr, `Error: Execution timed out (${timeoutMs} ms limit exceeded).`),
        code: 124,
        timedOut: true,
      });
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    child.on('error', (error: NodeJS.ErrnoException) => {
      finish({
        stdout,
        stderr: appendLine(stderr, `Process error: ${error.message}`),
        code: 1,
        errorCode: error.code,
      });
    });

    child.on('close', (code) => {
      finish({
        stdout,
        stderr,
        code: code ?? 0,
      });
    });

    try {
      child.stdin.write(options.input ?? '');
      child.stdin.end();
    } catch {
      // The process may exit before stdin is written; stdout/stderr still carry the useful result.
    }
  });
}

function appendLine(value: string, line: string): string {
  return value ? `${value}\n${line}` : line;
}
