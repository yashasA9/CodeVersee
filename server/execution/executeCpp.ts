import path from 'path';
import { formatTriedCommands, resolveRuntimeCommand, RuntimeUnavailableError } from './runtimeDetection';
import type { CodeExecutionRequest, CodeExecutionResult, LocalExecutorOptions } from './runtimeManager';
import { prepareExecutionWorkspace, runProcess, withTemporaryWorkspace } from './workspace';

export async function executeCpp(request: CodeExecutionRequest, options: LocalExecutorOptions = {}): Promise<CodeExecutionResult> {
  const runtime = await resolveRuntimeCommand('cpp');
  if (!runtime) throw new RuntimeUnavailableError('cpp', `Local C++ compiler unavailable. Tried: ${formatTriedCommands('cpp')}.`);
  return withTemporaryWorkspace(async (workspace) => {
    const { mainPath, writtenPaths } = await prepareExecutionWorkspace(workspace, request, 'main.cpp');
    const sources = writtenPaths.filter((item) => /\.(cpp|cc|cxx)$/i.test(item));
    if (!sources.includes(mainPath)) sources.unshift(mainPath);
    const binaryPath = workspace.pathFor(process.platform === 'win32' ? 'run.exe' : 'run');
    const compiled = await runProcess(runtime.command, ['-I', workspace.root, ...sources, '-o', binaryPath], { cwd: workspace.root, timeoutMs: options.timeoutMs });
    if (compiled.code !== 0) return result(compiled, runtime.command, runtime.version);
    const executed = await runProcess(path.resolve(binaryPath), [], { cwd: workspace.root, input: request.stdin ?? '', timeoutMs: options.timeoutMs });
    return result({ ...executed, stderr: [compiled.stderr, executed.stderr].filter(Boolean).join('\n'), executionTime: compiled.executionTime + executed.executionTime }, runtime.command, runtime.version);
  });
}

function result(value: { stdout: string; stderr: string; code: number; executionTime: number }, runtime: string, version?: string): CodeExecutionResult {
  return { ...value, runtime, version, executionMode: 'local', language: 'C++', memory: 'Local Runtime' };
}
