import { getDependencyEnvironment } from './dependencyInstaller';
import { formatTriedCommands, resolveRuntimeCommand, RuntimeUnavailableError } from './runtimeDetection';
import type { CodeExecutionRequest, CodeExecutionResult, LocalExecutorOptions } from './runtimeManager';
import { prepareExecutionWorkspace, runProcess, withTemporaryWorkspace } from './workspace';

export async function executePython(
  request: CodeExecutionRequest,
  options: LocalExecutorOptions = {},
): Promise<CodeExecutionResult> {
  const runtime = await resolveRuntimeCommand('python');
  if (!runtime) {
    throw new RuntimeUnavailableError(
      'python',
      `Local Python runtime unavailable. Tried: ${formatTriedCommands('python')}.`,
    );
  }

  return withTemporaryWorkspace(async (workspace) => {
    const { mainPath: filePath } = await prepareExecutionWorkspace(workspace, request, 'run.py');
    const result = await runProcess(runtime.command, [filePath], {
      cwd: workspace.root,
      env: getDependencyEnvironment(),
      input: request.stdin ?? '',
      timeoutMs: options.timeoutMs,
    });

    if (result.errorCode === 'ENOENT') {
      throw new RuntimeUnavailableError('python', `Python runtime disappeared before execution: ${runtime.command}.`);
    }

    return {
      ...result,
      runtime: runtime.command,
      version: runtime.version,
      executionMode: 'local',
      language: 'Python',
      memory: 'Local Runtime',
    };
  });
}
