import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import cors from 'cors';
import { createServer as createHttpServer } from 'http';
import { createServer as createViteServer } from 'vite';
import { setupCollaborationSocket } from './server/collaboration/socket/index';
import {
  installDependency,
  uninstallDependency,
  listInstalledDependencies,
  parseDependencyInstallCommand,
  splitCommandLine,
  type DependencyEcosystem,
} from './server/execution';
import { executeCode, getRuntimeStatus } from './server/execution';
import { RuntimeUnavailableError } from './server/execution';
import { serverConfig, executionConfig } from './server/config';
import { AiConfigurationError, generateAiResponse, getAiStatus } from './server/ai/gemini';
import { searchRegistry } from './server/packages/registrySearch';
import { loadPersistedRooms } from './server/collaboration/services/roomService';

const app = express();

app.use(cors({
  origin(origin, callback) {
    if (!origin || serverConfig.corsOrigins.includes('*') || serverConfig.corsOrigins.includes(origin.replace(/\/$/, ''))) {
      callback(null, true);
      return;
    }
    callback(new Error(`Origin ${origin} is not allowed by CORS_ORIGINS.`));
  },
}));
app.use(express.json({ limit: serverConfig.jsonLimit }));

interface TerminalFile {
  name?: string;
  path?: string;
  content?: string;
}

// ==========================================
// API ROUTES
// ==========================================

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'CodeVerse Engine',
    appUrl: serverConfig.appUrl,
    ai: getAiStatus(),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/runtime', async (_req: Request, res: Response) => {
  res.json(await getRuntimeStatus());
});

app.get('/api/packages', async (req: Request, res: Response) => {
  try {
    const ecosystem = parseEcosystem(req.query.ecosystem);
    res.json({ ecosystem, packages: await listInstalledDependencies(ecosystem) });
  } catch (error: any) {
    res.status(400).json({ error: error?.message || 'Unable to list packages.' });
  }
});

app.get('/api/packages/search', async (req: Request, res: Response) => {
  try {
    const ecosystem = parseEcosystem(req.query.ecosystem);
    const query = String(req.query.query || '');
    res.json({ ecosystem, query, results: await searchRegistry(ecosystem, query) });
  } catch (error: any) {
    res.status(400).json({ error: error?.message || 'Package search failed.' });
  }
});

app.post('/api/packages/install', async (req: Request, res: Response) => {
  await handlePackageMutation(req, res, installDependency);
});

app.post('/api/packages/uninstall', async (req: Request, res: Response) => {
  await handlePackageMutation(req, res, uninstallDependency);
});

// Code Execution Endpoint via explicitly configured local runtimes
app.post('/api/run', async (req: Request, res: Response) => {
  const { language, code, stdin, fileName, files } = req.body;

  if (!code) {
    return res.status(400).json({
      stdout: '',
      stderr: 'Error: No code provided for execution.',
      code: 1,
      executionTime: 0,
      runtime: 'none',
      executionMode: 'local',
    });
  }

  const result = await executeCode({ language, code, stdin, fileName, files });
  return res.json(result);
});

// Interactive Terminal Command Execution
app.post('/api/terminal/exec', async (req: Request, res: Response) => {
  const { command, files } = req.body;
  const trimmed = (command || '').trim();

  if (!trimmed) {
    return res.json({ output: '', code: 0 });
  }

  const parts = splitCommandLine(trimmed);
  const cmd = parts[0].toLowerCase();
  const args = parts.slice(1);

  if (cmd === 'clear' || cmd === 'cls') {
    return res.json({ output: '__CLEAR__', code: 0 });
  }

  if (cmd === 'help') {
    const helpText = `CodeVerse Terminal CLI v1.0.0
Available commands:
  python <file.py>   Run Python script
  py <file.py>       Run Python script on Windows
  node <file.js>     Run JavaScript node script
  gcc <file.c>       Compile and run C code
  g++ <file.cpp>     Compile and run C++ code
  java <file.java>   Compile and run Java code
  go <file.go>       Run Go code when configured
  rustc <file.rs>    Compile and run Rust code when configured
  pip install <pkg>  Install Python dependency
  npm install <pkg>  Install Node dependency
  ls                 List project files
  cat <filename>     Display content of file
  pwd                Print working directory
  echo <text>        Print text
  clear              Clear terminal output
  help               Display this help menu`;
    return res.json({ output: helpText, code: 0 });
  }

  if (cmd === 'pwd') {
    return res.json({ output: executionConfig.terminalCwd, code: 0 });
  }

  if (cmd === 'echo') {
    return res.json({ output: args.join(' '), code: 0 });
  }

  const installRequest = parseDependencyInstallCommand(trimmed);
  if (installRequest) {
    try {
      const result = await installDependency(installRequest);
      return res.json({ output: formatCommandOutput(result.stdout, result.stderr) || 'Dependency installed.', code: result.code });
    } catch (error: any) {
      const message = error instanceof RuntimeUnavailableError ? error.message : error?.message || 'Dependency install failed.';
      return res.json({ output: message, code: 1 });
    }
  }

  const packageCommand = parseTerminalPackageCommand(parts);
  if (packageCommand) {
    try {
      if (packageCommand.operation === 'list') {
        const packages = await listInstalledDependencies(packageCommand.ecosystem);
        const output = packages.length
          ? packages.map((item) => `${item.name}@${item.version}`).join('\n')
          : 'No packages installed.';
        return res.json({ output, code: 0 });
      }
      const result = await uninstallDependency({
        ecosystem: packageCommand.ecosystem,
        packages: packageCommand.packages,
      });
      return res.json({ output: formatCommandOutput(result.stdout, result.stderr), code: result.code });
    } catch (error: any) {
      return res.json({ output: error?.message || 'Package command failed.', code: 1 });
    }
  }

  if (cmd === 'ls') {
    if (!files || !Array.isArray(files)) return res.json({ output: 'empty workspace', code: 0 });
    const fileList = files.map((f: any) => f.name || f.path).join('  ');
    return res.json({ output: fileList || 'empty workspace', code: 0 });
  }

  if (cmd === 'cat') {
    const target = args[0];
    if (!target) {
      return res.json({ output: 'cat: missing filename argument', code: 1 });
    }
    const found = findWorkspaceFile(files, target);
    if (found) {
      return res.json({ output: found.content || '', code: 0 });
    }
    return res.json({ output: `cat: ${target}: No such file or directory`, code: 1 });
  }

  // Execute source files from the current workspace snapshot.
  const commandLanguages: Record<string, { language: string; defaultFile: string }> = {
    python: { language: 'python', defaultFile: 'main.py' }, python3: { language: 'python', defaultFile: 'main.py' }, py: { language: 'python', defaultFile: 'main.py' },
    node: { language: 'javascript', defaultFile: 'index.js' }, gcc: { language: 'c', defaultFile: 'main.c' }, clang: { language: 'c', defaultFile: 'main.c' },
    'g++': { language: 'cpp', defaultFile: 'main.cpp' }, 'clang++': { language: 'cpp', defaultFile: 'main.cpp' },
    java: { language: 'java', defaultFile: 'Main.java' }, javac: { language: 'java', defaultFile: 'Main.java' },
    go: { language: 'go', defaultFile: 'main.go' }, rustc: { language: 'rust', defaultFile: 'main.rs' }, cargo: { language: 'rust', defaultFile: 'main.rs' },
  };
  const executionCommand = commandLanguages[cmd];
  if (executionCommand) {
    const targetFile = args.find((arg: string) => !arg.startsWith('-'));
    let fileToRun = targetFile;

    if (!fileToRun) fileToRun = executionCommand.defaultFile;

    let found = findWorkspaceFile(files, fileToRun);
    if (!found && executionCommand.language === 'java' && !fileToRun.toLowerCase().endsWith('.java')) {
      fileToRun = `${fileToRun}.java`;
      found = findWorkspaceFile(files, fileToRun);
    }
    if (!found) {
      return res.json({ output: `Error: File '${fileToRun}' not found in workspace.`, code: 1 });
    }

    const workspaceFiles = Array.isArray(files) ? files.map((file: any) => ({ name: file.name || file.path, path: file.path, content: file.content || '' })) : undefined;
    const result = await executeCode({ language: executionCommand.language, code: found.content || '', fileName: found.name || found.path, files: workspaceFiles });
    return res.json({ output: formatCommandOutput(result.stdout, result.stderr) || `(Process exited with code ${result.code})`, code: result.code });
  }

  return res.json({ output: `bash: command not found: ${cmd}. Type 'help' for available commands.`, code: 127 });
});

app.get('/api/ai/status', (_req: Request, res: Response) => {
  res.json(getAiStatus());
});

// AI Assistance via Gemini (server-side so the API key is never sent to the browser)
app.post('/api/ai/assistant', async (req: Request, res: Response) => {
  try {
    return res.json(await generateAiResponse(req.body));
  } catch (error: any) {
    const status = error instanceof AiConfigurationError ? 503 : 502;
    return res.status(status).json({ error: error?.message || 'Gemini request failed.' });
  }
});

// ==========================================
// VITE MIDDLEWARE / PRODUCTION SERVER
// ==========================================

async function startServer() {
  await loadPersistedRooms();
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const httpServer = createHttpServer(app);
  setupCollaborationSocket(httpServer);

  httpServer.listen(serverConfig.port, serverConfig.host, () => {
    console.log(`[CodeVerse Server] Running on ${serverConfig.appUrl}`);
    console.log(`[CodeVerse Server] Socket.IO collaboration enabled`);
  });

}

function parseEcosystem(value: unknown): DependencyEcosystem {
  if (value === 'python' || value === 'node') return value;
  throw new Error("ecosystem must be either 'python' or 'node'.");
}

async function handlePackageMutation(
  req: Request,
  res: Response,
  operation: typeof installDependency,
): Promise<void> {
  try {
    const ecosystem = parseEcosystem(req.body?.ecosystem);
    const packages = Array.isArray(req.body?.packages)
      ? req.body.packages.map(String)
      : [String(req.body?.package || '')].filter(Boolean);
    const result = await operation({ ecosystem, packages });
    res.status(result.code === 0 ? 200 : 400).json(result);
  } catch (error: any) {
    const message = error instanceof RuntimeUnavailableError ? error.message : error?.message || 'Package operation failed.';
    res.status(400).json({ error: message });
  }
}

function parseTerminalPackageCommand(parts: string[]): {
  ecosystem: DependencyEcosystem;
  operation: 'list' | 'uninstall';
  packages: string[];
} | null {
  const executable = parts[0]?.toLowerCase();
  const action = parts[1]?.toLowerCase();
  if (executable === 'pip' && action === 'list') return { ecosystem: 'python', operation: 'list', packages: [] };
  if (executable === 'npm' && (action === 'list' || action === 'ls')) return { ecosystem: 'node', operation: 'list', packages: [] };
  if (executable === 'pip' && action === 'uninstall') {
    return { ecosystem: 'python', operation: 'uninstall', packages: parts.slice(2).filter((part) => part !== '-y') };
  }
  if (executable === 'npm' && (action === 'uninstall' || action === 'remove')) {
    return { ecosystem: 'node', operation: 'uninstall', packages: parts.slice(2) };
  }
  return null;
}

startServer();

function findWorkspaceFile(files: TerminalFile[] | undefined, target: string | undefined): TerminalFile | undefined {
  if (!target || !Array.isArray(files)) {
    return undefined;
  }

  return files.find((file) => file.name === target || file.path === target || file.path === `/${target}`);
}

function formatCommandOutput(stdout: string, stderr: string): string {
  return [stdout, stderr].filter(Boolean).join(stdout && stderr ? '\n' : '');
}
