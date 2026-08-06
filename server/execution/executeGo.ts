import { formatTriedCommands, resolveRuntimeCommand, RuntimeUnavailableError } from './runtimeDetection';
import type { CodeExecutionRequest, CodeExecutionResult, LocalExecutorOptions } from './runtimeManager';
import { prepareExecutionWorkspace, runProcess, withTemporaryWorkspace } from './workspace';

export async function executeGo(request: CodeExecutionRequest, options: LocalExecutorOptions = {}): Promise<CodeExecutionResult> {
  const runtime = await resolveRuntimeCommand('go');
  if (!runtime) throw new RuntimeUnavailableError('go', `Local Go runtime unavailable. Install Go and configure CODEVERSE_GO_COMMAND. Tried: ${formatTriedCommands('go') || 'no command configured'}.`);
  return withTemporaryWorkspace(async (workspace) => {
    const { mainPath, writtenPaths } = await prepareExecutionWorkspace(workspace, request, 'main.go');
    const sources = writtenPaths.filter((item) => item.toLowerCase().endsWith('.go'));
    if (!sources.includes(mainPath)) sources.unshift(mainPath);
    const executed = await runProcess(runtime.command, ['run', ...sources], { cwd: workspace.root, input: request.stdin ?? '', timeoutMs: options.timeoutMs });
    return { ...executed, runtime: runtime.command, version: runtime.version, executionMode: 'local', language: 'Go', memory: 'Local Runtime' };
  });
}
