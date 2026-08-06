import fs from 'fs/promises';
import path from 'path';
import { executionConfig } from '../config';
import {
  getRuntimeCandidates,
  resolveRuntimeCommand,
  RuntimeUnavailableError,
  type RuntimeCommand,
} from './runtimeDetection';
import { runProcess, type ProcessRunResult } from './workspace';

export type DependencyEcosystem = 'python' | 'node';

export interface DependencyInstallRequest {
  ecosystem: DependencyEcosystem;
  packages: string[];
}

export interface DependencyInstallResult extends ProcessRunResult {
  ecosystem: DependencyEcosystem;
  runtime: string;
  version?: string;
}

export interface InstalledDependency {
  name: string;
  version: string;
}

const dependencyRoot = executionConfig.dependencyRoot;
const pythonDependencyDir = path.join(dependencyRoot, 'python');
const nodeDependencyDir = path.join(dependencyRoot, 'node');

export function getNodeDependencyDirectory(): string {
  return path.join(nodeDependencyDir, 'node_modules');
}

export function getDependencyEnvironment(): NodeJS.ProcessEnv {
  return {
    PYTHONPATH: prependPath(process.env.PYTHONPATH, pythonDependencyDir),
    NODE_PATH: prependPath(process.env.NODE_PATH, path.join(nodeDependencyDir, 'node_modules')),
  };
}

export async function installDependency(request: DependencyInstallRequest): Promise<DependencyInstallResult> {
  if (request.packages.length === 0) {
    return {
      stdout: '',
      stderr: 'Package name required.',
      code: 1,
      executionTime: 0,
      ecosystem: request.ecosystem,
      runtime: request.ecosystem,
    };
  }

  if (request.ecosystem === 'python') {
    return installPythonDependencies(request.packages);
  }

  return installNodeDependencies(request.packages);
}

export async function uninstallDependency(request: DependencyInstallRequest): Promise<DependencyInstallResult> {
  if (request.packages.length === 0) {
    return emptyPackageResult(request.ecosystem, 'Package name required.');
  }
  const packages = validatePackages(request.packages);
  if (request.ecosystem === 'python') {
    const runtime = await resolvePythonWithPip();
    if (!runtime) throw new RuntimeUnavailableError('python', 'No Python interpreter with pip is available. Install pip or choose a complete Python installation.');
    const result = await runProcess(
      runtime.command,
      ['-m', 'pip', 'uninstall', '--yes', ...packages],
      { timeoutMs: executionConfig.installTimeoutMs, env: getDependencyEnvironment() },
    );
    return { ...result, ecosystem: 'python', runtime: runtime.command, version: runtime.version };
  }

  const runtime = await resolveRuntimeCommand('npm');
  if (!runtime) throw new RuntimeUnavailableError('npm', 'npm runtime unavailable.');
  await ensureNodePackageManifest();
  const result = await runProcess(
    runtime.command,
    ['uninstall', '--no-audit', '--no-fund', ...packages],
    { cwd: nodeDependencyDir, timeoutMs: executionConfig.installTimeoutMs, shell: process.platform === 'win32' },
  );
  return { ...result, ecosystem: 'node', runtime: runtime.command, version: runtime.version };
}

export async function listInstalledDependencies(ecosystem: DependencyEcosystem): Promise<InstalledDependency[]> {
  if (ecosystem === 'python') {
    const runtime = await resolvePythonWithPip();
    if (!runtime) throw new RuntimeUnavailableError('python', 'No Python interpreter with pip is available. Install pip or choose a complete Python installation.');
    await fs.mkdir(pythonDependencyDir, { recursive: true });
    const result = await runProcess(
      runtime.command,
      ['-m', 'pip', 'list', '--path', pythonDependencyDir, '--format=json'],
      { timeoutMs: executionConfig.installTimeoutMs },
    );
    if (result.code !== 0) throw new Error(result.stderr || 'Unable to list Python packages.');
    return (JSON.parse(result.stdout || '[]') as Array<{ name: string; version: string }>).map((item) => ({
      name: item.name,
      version: item.version,
    }));
  }

  const runtime = await resolveRuntimeCommand('npm');
  if (!runtime) return [];
  await ensureNodePackageManifest();
  const result = await runProcess(
    runtime.command,
    ['list', '--depth=0', '--json'],
    { cwd: nodeDependencyDir, timeoutMs: executionConfig.installTimeoutMs, shell: process.platform === 'win32' },
  );
  const parsed = JSON.parse(result.stdout || '{}') as { dependencies?: Record<string, { version?: string }> };
  return Object.entries(parsed.dependencies ?? {}).map(([name, details]) => ({
    name,
    version: details.version || 'unknown',
  }));
}

export function parseDependencyInstallCommand(command: string): DependencyInstallRequest | null {
  const parts = splitCommandLine(command);
  const executable = parts[0]?.toLowerCase();

  if (!executable) {
    return null;
  }

  if (executable === 'pip' && parts[1]?.toLowerCase() === 'install') {
    return { ecosystem: 'python', packages: sanitizePackages(parts.slice(2)) };
  }

  if (
    ['python', 'python3', 'py'].includes(executable) &&
    parts[1] === '-m' &&
    parts[2]?.toLowerCase() === 'pip' &&
    parts[3]?.toLowerCase() === 'install'
  ) {
    return { ecosystem: 'python', packages: sanitizePackages(parts.slice(4)) };
  }

  if (executable === 'npm' && parts[1]?.toLowerCase() === 'install') {
    return { ecosystem: 'node', packages: sanitizePackages(parts.slice(2)) };
  }

  return null;
}

export function splitCommandLine(command: string): string[] {
  const matches = command.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g);
  return Array.from(matches, (match) => match[1] ?? match[2] ?? match[3]).filter(Boolean);
}

async function installPythonDependencies(packages: string[]): Promise<DependencyInstallResult> {
  const runtime = await resolvePythonWithPip();
  if (!runtime) {
    throw new RuntimeUnavailableError('python', 'No Python interpreter with pip is available. Cannot install Python packages.');
  }

  const validatedPackages = validatePackages(packages);
  await fs.mkdir(pythonDependencyDir, { recursive: true });
  const result = await runProcess(
    runtime.command,
    ['-m', 'pip', 'install', '--upgrade', '--target', pythonDependencyDir, ...validatedPackages],
    { timeoutMs: executionConfig.installTimeoutMs },
  );

  return {
    ...result,
    ecosystem: 'python',
    runtime: runtime.command,
    version: runtime.version,
  };
}

async function installNodeDependencies(packages: string[]): Promise<DependencyInstallResult> {
  const runtime = await resolveRuntimeCommand('npm');
  if (!runtime) {
    throw new RuntimeUnavailableError('npm', 'npm runtime unavailable. Cannot run npm install.');
  }

  const validatedPackages = validatePackages(packages);
  await ensureNodePackageManifest();
  const result = await runProcess(
    runtime.command,
    ['install', '--no-audit', '--no-fund', ...validatedPackages],
    { cwd: nodeDependencyDir, timeoutMs: executionConfig.installTimeoutMs, shell: process.platform === 'win32' },
  );

  return {
    ...result,
    ecosystem: 'node',
    runtime: runtime.command,
    version: runtime.version,
  };
}

function sanitizePackages(packages: string[]): string[] {
  return packages.filter((value) => value && !['--save', '--save-dev', '-S', '-D'].includes(value));
}

function validatePackages(packages: string[]): string[] {
  const invalid = packages.find((value) => !/^(?:@[a-z0-9_.-]+\/)?[a-z0-9_.-]+(?:@[a-z0-9*^~<>=.!+-]+)?$/i.test(value));
  if (invalid) throw new Error(`Invalid or unsupported package specification: ${invalid}`);
  return packages;
}

async function ensureNodePackageManifest(): Promise<void> {
  await fs.mkdir(nodeDependencyDir, { recursive: true });
  const manifestPath = path.join(nodeDependencyDir, 'package.json');
  try {
    await fs.writeFile(
      manifestPath,
      JSON.stringify({ name: 'codeverse-runtime-dependencies', private: true }, null, 2),
      { encoding: 'utf8', flag: 'wx' },
    );
  } catch (error: any) {
    if (error?.code !== 'EEXIST') throw error;
  }
}

async function resolvePythonWithPip(): Promise<RuntimeCommand | null> {
  for (const candidate of getRuntimeCandidates('python')) {
    const runtime = await resolveRuntimeCommand('python', [candidate]);
    if (!runtime) continue;
    const pipProbe = await runProcess(runtime.command, ['-m', 'pip', '--version'], { timeoutMs: 10_000 });
    if (pipProbe.code === 0) return runtime;
  }
  return null;
}

function emptyPackageResult(ecosystem: DependencyEcosystem, stderr: string): DependencyInstallResult {
  return { stdout: '', stderr, code: 1, executionTime: 0, ecosystem, runtime: ecosystem };
}

function prependPath(existing: string | undefined, nextPath: string): string {
  return existing ? `${nextPath}${path.delimiter}${existing}` : nextPath;
}
