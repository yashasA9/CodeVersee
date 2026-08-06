/**
 * CodeVerse Execution Engine
 * 
 * A modular, cross-platform code execution system with:
 * - Local runtime execution (Python, JavaScript, C)
 * - Runtime detection and availability checking
 * - Dependency installation support
 */

// Re-export all public APIs for clean imports
export { executeCode, getRuntimeStatus, type CodeExecutionRequest, type CodeExecutionResult, type ExecutionMode, type LocalExecutorOptions } from './runtimeManager';
export { checkRuntime, resolveRuntimeCommand, checkCommandAvailable, formatTriedCommands, getRuntimeCandidates, type RuntimeAvailability, type RuntimeCommand, type RuntimeName, RuntimeUnavailableError } from './runtimeDetection';
export { executePython } from './executePython';
export { executeJavascript } from './executeJavascript';
export { executeC } from './executeC';
export { installDependency, uninstallDependency, listInstalledDependencies, parseDependencyInstallCommand, splitCommandLine, getDependencyEnvironment, getNodeDependencyDirectory, type DependencyEcosystem, type DependencyInstallRequest, type DependencyInstallResult, type InstalledDependency } from './dependencyInstaller';
export { runProcess, withTemporaryWorkspace, createTemporaryWorkspace, type ProcessRunResult, type RunProcessOptions, TemporaryWorkspace } from './workspace';
