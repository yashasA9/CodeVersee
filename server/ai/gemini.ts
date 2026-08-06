import { GoogleGenAI, Type, type Content } from '@google/genai';
import { aiConfig } from '../config';

export type AiAction = 'chat' | 'explain' | 'fix' | 'refactor' | 'generate';

export interface AiMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiAttachment {
  name: string;
  content: string;
}

export interface AiFileOperation {
  type: 'create' | 'update';
  path: string;
  content: string;
}

export interface AiRequest {
  prompt?: string;
  code?: string;
  language?: string;
  fileName?: string;
  action?: AiAction;
  history?: AiMessage[];
  attachments?: AiAttachment[];
  workspaceFiles?: string[];
}

export interface AiResult {
  reply: string;
  operations: AiFileOperation[];
  model: string;
  modelVersion?: string;
}

const SYSTEM_INSTRUCTION = `You are CodeVerse AI, a senior software engineer with permission to propose workspace file operations.
Return a concise user-facing reply and zero or more complete-file operations.
When the user asks to create a file, return a create operation. When they ask to fix or modify a workspace or attached file, return an update operation.
Operation paths must be relative, must not contain '..', and each operation content must be the entire final file without Markdown fences.
For questions or explanations that need no file change, return an empty operations array.
Never claim code was executed unless execution output was supplied.`;

export function getAiStatus() {
  return {
    configured: Boolean(aiConfig.apiKey && aiConfig.model),
    model: aiConfig.model,
    maxAttachmentBytes: aiConfig.maxAttachmentBytes,
  };
}

export async function generateAiResponse(request: AiRequest): Promise<AiResult> {
  if (!aiConfig.apiKey) throw new AiConfigurationError('GEMINI_API_KEY is not configured.');
  if (!aiConfig.model) throw new AiConfigurationError('GEMINI_MODEL is not configured.');

  validateAttachments(request.attachments ?? []);
  const ai = new GoogleGenAI({ apiKey: aiConfig.apiKey });
  const response = await ai.models.generateContent({
    model: aiConfig.model,
    contents: buildContents(request),
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      maxOutputTokens: aiConfig.maxOutputTokens,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING, description: 'Concise explanation of the result.' },
          operations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING, enum: ['create', 'update'] },
                path: { type: Type.STRING },
                content: { type: Type.STRING },
              },
              required: ['type', 'path', 'content'],
            },
          },
        },
        required: ['reply', 'operations'],
      },
    },
  });

  const text = response.text?.trim();
  if (!text) throw new Error('Gemini returned an empty response.');
  const parsed = JSON.parse(text) as { reply?: string; operations?: AiFileOperation[] };
  const operations = (parsed.operations ?? []).map(validateOperation);
  return {
    reply: parsed.reply?.trim() || (operations.length ? 'Workspace files updated.' : 'Done.'),
    operations,
    model: aiConfig.model,
    modelVersion: response.modelVersion,
  };
}

function buildContents(request: AiRequest): Content[] {
  const history: Content[] = (request.history ?? [])
    .filter((message) => message.content.trim())
    .slice(-12)
    .map((message) => ({
      role: message.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: message.content }],
    }));
  const action = request.action ?? 'chat';
  const sections = [
    `Action: ${action}`,
    `User request: ${request.prompt?.trim() || defaultPrompt(action, request.fileName)}`,
    `Workspace paths: ${(request.workspaceFiles ?? []).join(', ') || '(none)'}`,
  ];
  if (request.fileName) {
    sections.push(`Active file: ${request.fileName}\nLanguage: ${request.language || 'plaintext'}\n<active-file>\n${request.code || ''}\n</active-file>`);
  }
  for (const attachment of request.attachments ?? []) {
    sections.push(`Attached file: ${attachment.name}\n<attached-file>\n${attachment.content}\n</attached-file>`);
  }
  history.push({ role: 'user', parts: [{ text: sections.join('\n\n') }] });
  return history;
}

function defaultPrompt(action: AiAction, fileName?: string): string {
  const target = fileName || 'the requested file';
  if (action === 'explain') return `Explain ${target}.`;
  if (action === 'fix') return `Fix defects in ${target}.`;
  if (action === 'refactor') return `Refactor ${target} without changing intended behavior.`;
  if (action === 'generate') return `Create the requested implementation.`;
  return `Help with ${target}.`;
}

function validateAttachments(attachments: AiAttachment[]): void {
  for (const attachment of attachments) {
    if (!attachment.name?.trim()) throw new Error('Every attachment requires a file name.');
    if (Buffer.byteLength(attachment.content || '', 'utf8') > aiConfig.maxAttachmentBytes) {
      throw new Error(`${attachment.name} exceeds the configured attachment size limit.`);
    }
  }
}

function validateOperation(operation: AiFileOperation): AiFileOperation {
  const path = operation.path?.trim().replace(/\\/g, '/').replace(/^\/+/, '');
  if (!path || path.split('/').includes('..')) throw new Error('Gemini returned an unsafe file path.');
  if (operation.type !== 'create' && operation.type !== 'update') throw new Error('Gemini returned an unsupported file operation.');
  return { type: operation.type, path, content: operation.content ?? '' };
}

export class AiConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiConfigurationError';
  }
}
