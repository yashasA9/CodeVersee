import path from 'path';
import { formatTriedCommands, resolveRuntimeCommand, RuntimeUnavailableError } from './runtimeDetection';
import type { CodeExecutionRequest, CodeExecutionResult, LocalExecutorOptions } from './runtimeManager';
import { prepareExecutionWorkspace, runProcess, withTemporaryWorkspace } from './workspace';

export async function executeJava(request: CodeExecutionRequest, options: LocalExecutorOptions = {}): Promise<CodeExecutionResult> {
  const [java, javac] = await Promise.all([resolveRuntimeCommand('java'), resolveRuntimeCommand('javac')]);
  if (!java) throw new RuntimeUnavailableError('java', `Local Java runtime unavailable. Tried: ${formatTriedCommands('java')}.`);
  if (!javac) throw new RuntimeUnavailableError('javac', `Local Java compiler unavailable. Tried: ${formatTriedCommands('javac')}.`);
  return withTemporaryWorkspace(async (workspace) => {
    const classMatch = request.code.match(/public\s+(?:final\s+)?class\s+([A-Za-z_$][\w$]*)/);
    const className = classMatch?.[1] || path.basename(request.fileName || 'Main.java', path.extname(request.fileName || 'Main.java'));
    const packageName = request.code.match(/^\s*package\s+([\w.]+)\s*;/m)?.[1];
    const defaultName = `${className}.java`;
    const requestedDirectory = (request.fileName || '').replace(/\\/g, '/').split('/').slice(0, -1).filter(Boolean).join('/');
    const mainFileName = requestedDirectory ? `${requestedDirectory}/${defaultName}` : defaultName;
    const { writtenPaths } = await prepareExecutionWorkspace(workspace, { ...request, fileName: mainFileName }, defaultName);
    const sources = writtenPaths.filter((item) => item.toLowerCase().endsWith('.java'));
    const compiled = await runProcess(javac.command, ['-d', workspace.root, ...sources], { cwd: workspace.root, timeoutMs: options.timeoutMs });
    if (compiled.code !== 0) return wrap(compiled, javac.command, javac.version);
    const executed = await runProcess(java.command, ['-cp', workspace.root, packageName ? `${packageName}.${className}` : className], { cwd: workspace.root, input: request.stdin ?? '', timeoutMs: options.timeoutMs });
    return wrap({ ...executed, stderr: [compiled.stderr, executed.stderr].filter(Boolean).join('\n'), executionTime: compiled.executionTime + executed.executionTime }, java.command, java.version);
  });
}

function wrap(value: { stdout: string; stderr: string; code: number; executionTime: number }, runtime: string, version?: string): CodeExecutionResult {
  return { ...value, runtime, version, executionMode: 'local', language: 'Java', memory: 'Local Runtime' };
}
