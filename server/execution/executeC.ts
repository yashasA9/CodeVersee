import path from 'path';
import { formatTriedCommands, resolveRuntimeCommand, RuntimeUnavailableError } from './runtimeDetection';
import type { CodeExecutionRequest, CodeExecutionResult, LocalExecutorOptions } from './runtimeManager';
import { prepareExecutionWorkspace, runProcess, withTemporaryWorkspace } from './workspace';

export async function executeC(
  request: CodeExecutionRequest,
  options: LocalExecutorOptions = {},
): Promise<CodeExecutionResult> {
  const runtime = await resolveRuntimeCommand('gcc');
  if (!runtime) {
    throw new RuntimeUnavailableError('gcc', `Local gcc runtime unavailable. Tried: ${formatTriedCommands('gcc')}.`);
  }

  return withTemporaryWorkspace(async (workspace) => {
    const { mainPath: sourcePath, writtenPaths } = await prepareExecutionWorkspace(workspace, request, 'run.c');
    const sourcePaths = writtenPaths.filter((filePath) => filePath.toLowerCase().endsWith('.c'));
    if (!sourcePaths.includes(sourcePath)) sourcePaths.unshift(sourcePath);
    const binaryName = process.platform === 'win32' ? 'run.exe' : 'run';
    const binaryPath = workspace.pathFor(binaryName);

    const compileResult = await runProcess(runtime.command, ['-I', workspace.root, ...sourcePaths, '-o', binaryPath], {
      cwd: workspace.root,
      timeoutMs: options.timeoutMs,
    });

    if (compileResult.errorCode === 'ENOENT') {
      throw new RuntimeUnavailableError('gcc', `gcc runtime disappeared before compilation: ${runtime.command}.`);
    }

    if (compileResult.code !== 0) {
      return {
        stdout: compileResult.stdout,
        stderr: compileResult.stderr || 'C compilation failed.',
        code: compileResult.code,
        executionTime: compileResult.executionTime,
        runtime: runtime.command,
        version: runtime.version,
        executionMode: 'local',
        language: 'C',
        memory: 'Local Runtime',
      };
    }

    const runResult = await runProcess(path.resolve(binaryPath), [], {
      cwd: workspace.root,
      input: request.stdin ?? '',
      timeoutMs: options.timeoutMs,
    });

    return {
      stdout: runResult.stdout,
      stderr: [compileResult.stderr, runResult.stderr].filter(Boolean).join('\n'),
      code: runResult.code,
      executionTime: compileResult.executionTime + runResult.executionTime,
      runtime: runtime.command,
      version: runtime.version,
      executionMode: 'local',
      language: 'C',
      memory: 'Local Runtime',
    };
  });
}
