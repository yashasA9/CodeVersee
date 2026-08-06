import path from 'path';
import { formatTriedCommands, resolveRuntimeCommand, RuntimeUnavailableError } from './runtimeDetection';
import type { CodeExecutionRequest, CodeExecutionResult, LocalExecutorOptions } from './runtimeManager';
import { prepareExecutionWorkspace, runProcess, withTemporaryWorkspace } from './workspace';
import { executionConfig } from '../config';

export async function executeRust(request: CodeExecutionRequest, options: LocalExecutorOptions = {}): Promise<CodeExecutionResult> {
  const runtime = await resolveRuntimeCommand('rust');
  if (!runtime) throw new RuntimeUnavailableError('rust', `Local Rust compiler unavailable. Configure CODEVERSE_RUST_COMMAND with a toolchain compatible with CODEVERSE_RUST_TARGET and CODEVERSE_RUST_LINKER. Tried: ${formatTriedCommands('rust') || 'no command configured'}.`);
  return withTemporaryWorkspace(async (workspace) => {
    const { mainPath } = await prepareExecutionWorkspace(workspace, request, 'main.rs');
    const binaryPath = workspace.pathFor(process.platform === 'win32' ? 'run.exe' : 'run');
    const compiled = await runProcess(runtime.command, [mainPath, '--target', executionConfig.rustTarget, '-C', `linker=${executionConfig.rustLinker}`, '-o', binaryPath], { cwd: workspace.root, timeoutMs: options.timeoutMs });
    if (compiled.code !== 0) return wrap(compiled, runtime.command, runtime.version);
    const executed = await runProcess(path.resolve(binaryPath), [], { cwd: workspace.root, input: request.stdin ?? '', timeoutMs: options.timeoutMs });
    return wrap({ ...executed, stderr: [compiled.stderr, executed.stderr].filter(Boolean).join('\n'), executionTime: compiled.executionTime + executed.executionTime }, runtime.command, runtime.version);
  });
}

function wrap(value: { stdout: string; stderr: string; code: number; executionTime: number }, runtime: string, version?: string): CodeExecutionResult {
  return { ...value, runtime, version, executionMode: 'local', language: 'Rust', memory: 'Local Runtime' };
}
