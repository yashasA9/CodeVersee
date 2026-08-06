import { getDependencyEnvironment, getNodeDependencyDirectory } from './dependencyInstaller';
import { formatTriedCommands, resolveRuntimeCommand, RuntimeUnavailableError } from './runtimeDetection';
import type { CodeExecutionRequest, CodeExecutionResult, LocalExecutorOptions } from './runtimeManager';
import { prepareExecutionWorkspace, runProcess, withTemporaryWorkspace } from './workspace';

export async function executeJavascript(
  request: CodeExecutionRequest,
  options: LocalExecutorOptions = {},
): Promise<CodeExecutionResult> {
  const runtime = await resolveRuntimeCommand('node');
  if (!runtime) {
    throw new RuntimeUnavailableError('node', `Local Node.js runtime unavailable. Tried: ${formatTriedCommands('node')}.`);
  }

  return withTemporaryWorkspace(async (workspace) => {
    await workspace.linkDirectory('node_modules', getNodeDependencyDirectory());
    const usesModules = /^\s*(?:import|export)\s/m.test(request.code);
    const extension = request.fileName?.split('.').pop()?.toLowerCase();
    if (extension && ['ts', 'tsx', 'jsx'].includes(extension)) {
      return { stdout: '', stderr: `${extension.toUpperCase()} requires transpilation. Run a compiled JavaScript file or configure a TypeScript build step.`, code: 1, executionTime: 0, runtime: runtime.command, version: runtime.version, executionMode: 'local', language: 'JavaScript', memory: 'Local Runtime' };
    }
    const { mainPath: filePath, writtenPaths } = await prepareExecutionWorkspace(workspace, request, usesModules ? 'run.mjs' : 'run.cjs');
    if (usesModules && !writtenPaths.some((item) => item.toLowerCase().endsWith(`${pathSeparator()}package.json`))) {
      await workspace.writeFile('package.json', JSON.stringify({ type: 'module' }));
    }
    const result = await runProcess(runtime.command, [filePath], {
      cwd: workspace.root,
      env: getDependencyEnvironment(),
      input: request.stdin ?? '',
      timeoutMs: options.timeoutMs,
    });

    if (result.errorCode === 'ENOENT') {
      throw new RuntimeUnavailableError('node', `Node.js runtime disappeared before execution: ${runtime.command}.`);
    }

    return {
      ...result,
      runtime: runtime.command,
      version: runtime.version,
      executionMode: 'local',
      language: 'JavaScript',
      memory: 'Local Runtime',
    };
  });
}

function pathSeparator(): string {
  return process.platform === 'win32' ? '\\' : '/';
}
