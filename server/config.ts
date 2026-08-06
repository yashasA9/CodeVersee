import { throws } from 'assert';
import 'dotenv/config';

import path from 'path';

function requiredString(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} must be configured in .env.`);
  return value;
}

function requiredNumber(name: string, min = 0): number {
  const value = Number(requiredString(name));
  if (!Number.isFinite(value) || value < min) throw new Error(`${name} must be a number greater than or equal to ${min}.`);
  return value;
}

const port = requiredNumber('PORT', 1);
const host = requiredString('HOST');
const appUrl = requiredString('APP_URL').replace(/\/$/, '');

export const serverConfig = {
  port,
  host,
  appUrl,
  corsOrigins: requiredString('CORS_ORIGINS')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean),
  jsonLimit: requiredString('JSON_BODY_LIMIT'),
};

export const aiConfig = {
  apiKey: process.env.GEMINI_API_KEY?.trim() || '',
  model: process.env.GEMINI_MODEL?.trim() || '',
  maxOutputTokens: requiredNumber('GEMINI_MAX_OUTPUT_TOKENS', 256),
  maxAttachmentBytes: requiredNumber('AI_MAX_ATTACHMENT_BYTES', 1_024),
};

export const executionConfig = {
  timeoutMs: requiredNumber('CODE_EXECUTION_TIMEOUT_MS', 100),
  installTimeoutMs: requiredNumber('PACKAGE_INSTALL_TIMEOUT_MS', 1_000),
  dependencyRoot: path.resolve(
    requiredString('CODEVERSE_DATA_DIR'),
    'dependencies',
  ),
  terminalCwd: requiredString('TERMINAL_DISPLAY_CWD'),
  rustTarget: requiredString('CODEVERSE_RUST_TARGET'),
  rustLinker: requiredString('CODEVERSE_RUST_LINKER'),
};

export const runtimeCommands = {
  python: process.env.CODEVERSE_PYTHON_COMMAND?.trim() || '',
  node: process.env.CODEVERSE_NODE_COMMAND?.trim() || '',
  npm: process.env.CODEVERSE_NPM_COMMAND?.trim() || '',
  gcc: process.env.CODEVERSE_GCC_COMMAND?.trim() || '',
  java: process.env.CODEVERSE_JAVA_COMMAND?.trim() || '',
  javac: process.env.CODEVERSE_JAVAC_COMMAND?.trim() || '',
  cpp: process.env.CODEVERSE_CPP_COMMAND?.trim() || '',
  go: process.env.CODEVERSE_GO_COMMAND?.trim() || '',
  rust: process.env.CODEVERSE_RUST_COMMAND?.trim() || '',
};

export const packageRegistryConfig = {
  npmRegistryUrl: requiredString('NPM_REGISTRY_URL').replace(/\/$/, ''),
  pypiUrl: requiredString('PYPI_URL').replace(/\/$/, ''),
  searchResultLimit: requiredNumber('PACKAGE_SEARCH_RESULT_LIMIT', 1),
};

export const collaborationConfig = {
  maxParticipants: requiredNumber('COLLAB_MAX_PARTICIPANTS', 2),
  maxChatMessageLength: requiredNumber('COLLAB_MAX_CHAT_MESSAGE_LENGTH', 1),
  maxFiles: requiredNumber('COLLAB_MAX_FILES', 1),
  maxFileBytes: requiredNumber('COLLAB_MAX_FILE_BYTES', 1_024),
  roomIdLength: requiredNumber('COLLAB_ROOM_ID_LENGTH', 4),
  pingTimeoutMs: requiredNumber('COLLAB_PING_TIMEOUT_MS', 1_000),
  pingIntervalMs: requiredNumber('COLLAB_PING_INTERVAL_MS', 1_000),
  recoveryDurationMs: requiredNumber('COLLAB_RECOVERY_DURATION_MS', 1_000),
  maxActivityItems: requiredNumber('COLLAB_MAX_ACTIVITY_ITEMS', 1),
  activitySnippetChars: requiredNumber('COLLAB_ACTIVITY_SNIPPET_CHARS', 1),
  roomsFile: path.resolve(
    requiredString('CODEVERSE_DATA_DIR'),
    requiredString('COLLAB_ROOMS_FILE'),
  ),
  persistDebounceMs: requiredNumber('COLLAB_PERSIST_DEBOUNCE_MS', 0),
  minPasswordLength: requiredNumber('COLLAB_MIN_PASSWORD_LENGTH', 1),
  maxPasswordLength: requiredNumber('COLLAB_MAX_PASSWORD_LENGTH', 1),
};
