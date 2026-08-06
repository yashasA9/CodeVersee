import { executeC } from './executeC';
import { executeJavascript } from './executeJavascript';
import { executePython } from './executePython';
import { executeCpp } from './executeCpp';
import { executeGo } from './executeGo';
import { executeJava } from './executeJava';
import { executeRust } from './executeRust';
import { checkRuntime, RuntimeUnavailableError, type RuntimeAvailability } from './runtimeDetection';
import { executionConfig } from '../config';

export type ExecutionMode = 'local';

export interface CodeExecutionRequest {
  language: string;
  code: string;
  stdin?: string;
  fileName?: string;
  files?: Array<{ name?: string; path?: string; content: string }>;
}

export interface CodeExecutionResult {
  stdout: string;
  stderr: string;
  code: number;
  executionTime: number;
  runtime: string;
  version?: string;
  executionMode: ExecutionMode;
  memory?: string;
  language?: string;
}

export interface LocalExecutorOptions {
  timeoutMs?: number;
}

type LocalExecutor = (
  request: CodeExecutionRequest,
  options?: LocalExecutorOptions,
) => Promise<CodeExecutionResult>;

interface LanguageRegistration {
  id: string;
  displayName: string;
  aliases: string[];
  executeLocal: LocalExecutor;
}

const languageRegistry: LanguageRegistration[] = [
  {
    id: 'python',
    displayName: 'Python',
    aliases: ['python', 'py', 'python3'],
    executeLocal: executePython,
  },
  {
    id: 'javascript',
    displayName: 'JavaScript',
    aliases: ['javascript', 'js', 'node', 'nodejs'],
    executeLocal: executeJavascript,
  },
  {
    id: 'c',
    displayName: 'C',
    aliases: ['c', 'gcc'],
    executeLocal: executeC,
  },
  { id: 'cpp', displayName: 'C++', aliases: ['cpp', 'c++', 'g++'], executeLocal: executeCpp },
  { id: 'java', displayName: 'Java', aliases: ['java'], executeLocal: executeJava },
  { id: 'go', displayName: 'Go', aliases: ['go', 'golang'], executeLocal: executeGo },
  { id: 'rust', displayName: 'Rust', aliases: ['rust', 'rs', 'rustc'], executeLocal: executeRust },
];

export async function executeCode(request: CodeExecutionRequest): Promise<CodeExecutionResult> {
  const startedAt = Date.now();
  const registration = findLanguageRegistration(request.language);

  if (!registration) {
    return {
      stdout: '',
      stderr: `Unsupported language '${request.language}'. Supported local languages: ${languageRegistry
        .map((item) => item.displayName)
        .join(', ')}.`,
      code: 1,
      executionTime: Date.now() - startedAt,
      runtime: 'unsupported',
      executionMode: 'local',
      language: request.language,
    };
  }

  const normalizedRequest = {
    ...request,
    language: registration.id,
  };

  try {
    const localResult = await registration.executeLocal(normalizedRequest, { timeoutMs: executionConfig.timeoutMs });
    logExecution(registration.displayName, localResult);
    return {
      ...localResult,
      language: localResult.language ?? registration.displayName,
    };
  } catch (error: any) {
    if (error instanceof RuntimeUnavailableError) {
      const result = {
        stdout: '',
        stderr: error.message,
        code: 1,
        executionTime: Date.now() - startedAt,
        runtime: error.runtime,
        executionMode: 'local' as const,
        language: registration.displayName,
      };
      logExecution(registration.displayName, result);
      return result;
    }

    const result = {
      stdout: '',
      stderr: `Execution engine error: ${error?.message || 'Unknown local execution failure'}.`,
      code: 1,
      executionTime: Date.now() - startedAt,
      runtime: 'local',
      executionMode: 'local' as const,
      language: registration.displayName,
    };
    logExecution(registration.displayName, result);
    return result;
  }
}

export async function getRuntimeStatus(): Promise<RuntimeAvailability> {
  return checkRuntime();
}

function findLanguageRegistration(language: string): LanguageRegistration | undefined {
  const normalized = language.toLowerCase().trim();
  return languageRegistry.find((registration) => registration.aliases.includes(normalized));
}

function logExecution(language: string, result: CodeExecutionResult): void {
  console.info(`[${language}]\nRuntime: Local\nTime: ${result.executionTime} ms`);
}
