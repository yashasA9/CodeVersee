import { ExecutionResult, FileNode } from '../types';

export async function executeCode(params: {
  language: string;
  code: string;
  fileName: string;
  stdin?: string;
  files?: Array<{ name: string; path?: string; content: string }>;
}): Promise<ExecutionResult> {
  const startTime = Date.now();
  try {
    const response = await fetch('/api/run', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return {
      stdout: data.stdout || '',
      stderr: data.stderr || '',
      code: data.code ?? 0,
      executionTime: data.executionTime ?? (Date.now() - startTime),
      memory: data.memory,
      language: data.language || params.language,
      version: data.version,
      runtime: data.runtime,
      executionMode: data.executionMode,
      status: data.code === 0 ? 'success' : 'error',
      timestamp: new Date().toLocaleTimeString(),
    };
  } catch (error: any) {
    return {
      stdout: '',
      stderr: `Network/Execution Error: ${error?.message || 'Failed to communicate with CodeVerse execution server'}`,
      code: 1,
      executionTime: Date.now() - startTime,
      status: 'error',
      timestamp: new Date().toLocaleTimeString(),
    };
  }
}

export async function executeTerminalCommand(params: {
  command: string;
  files: Array<{ name: string; path: string; content?: string }>;
}): Promise<{ output: string; code: number }> {
  try {
    const response = await fetch('/api/terminal/exec', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      throw new Error(`Terminal server error (${response.status})`);
    }

    return await response.json();
  } catch (err: any) {
    return {
      output: `Terminal execution error: ${err?.message || 'Unknown server error'}`,
      code: 1,
    };
  }
}

export type AiAction = 'explain' | 'fix' | 'refactor' | 'generate' | 'chat';

export interface AiAssistantResponse {
  reply: string;
  operations: Array<{ type: 'create' | 'update'; path: string; content: string }>;
  model: string;
  modelVersion?: string;
}

export async function requestAiAssistance(params: {
  prompt?: string;
  code?: string;
  language?: string;
  fileName?: string;
  action?: AiAction;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  attachments?: Array<{ name: string; content: string }>;
  workspaceFiles?: string[];
}): Promise<AiAssistantResponse> {
  const response = await fetch('/api/ai/assistant', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || `Gemini request failed (${response.status}).`);
  }
  return data as AiAssistantResponse;
}

export async function getAiStatus(): Promise<{ configured: boolean; model: string; maxAttachmentBytes: number }> {
  const response = await fetch('/api/ai/status');
  if (!response.ok) throw new Error('Unable to read AI configuration.');
  return response.json();
}

export type PackageEcosystem = 'python' | 'node';

export interface InstalledPackage {
  name: string;
  version: string;
}

export interface PackageSearchResult extends InstalledPackage {
  description: string;
  homepage?: string;
}

export async function searchPackages(ecosystem: PackageEcosystem, query: string): Promise<PackageSearchResult[]> {
  const response = await fetch(`/api/packages/search?ecosystem=${ecosystem}&query=${encodeURIComponent(query)}`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Package search failed.');
  return data.results || [];
}

export async function listPackages(ecosystem: PackageEcosystem): Promise<InstalledPackage[]> {
  const response = await fetch(`/api/packages?ecosystem=${ecosystem}`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Unable to list packages.');
  return data.packages || [];
}

export async function changePackage(
  operation: 'install' | 'uninstall',
  ecosystem: PackageEcosystem,
  packageName: string,
): Promise<string> {
  const response = await fetch(`/api/packages/${operation}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ecosystem, package: packageName }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || data.stderr || `Package ${operation} failed.`);
  return [data.stdout, data.stderr].filter(Boolean).join('\n') || `Package ${operation} completed.`;
}
