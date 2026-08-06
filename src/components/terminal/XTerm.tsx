import React, { useEffect, useRef } from 'react';
import { Terminal as XTermTerminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { executeTerminalCommand } from '../../services/executionService';
import { useIdeStore } from '../../store/ideStore';
import { useTerminalStore } from '../../store/terminalStore';
import { FileNode } from '../../types';
import { TerminalSession } from '../../types/terminal';
import { terminalDarkPlusTheme } from './terminalTheme';

interface XTermProps {
  session: TerminalSession;
  height: number;
  workspaceFiles?: Array<{ name: string; path: string; content?: string }>;
  recordIdeEntries?: boolean;
}

const PROMPT = '\x1b[38;2;86;156;214mcodeverse@cloud\x1b[0m:\x1b[38;2;78;201;176m~\x1b[0m$ ';

export const XTerm: React.FC<XTermProps> = ({ session, height, workspaceFiles, recordIdeEntries = true }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const terminalRef = useRef<XTermTerminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const commandRef = useRef('');
  const historyRef = useRef<string[]>([]);
  const historyIndexRef = useRef<number | null>(null);
  const isRunningRef = useRef(false);
  const lastClearVersionRef = useRef(session.clearVersion);
  const filesRef = useRef<Array<{ name: string; path: string; content?: string }>>(
    workspaceFiles ?? flattenWorkspaceFiles(useIdeStore.getState().files),
  );
  const disposedRef = useRef(false);

  useEffect(() => {
    if (workspaceFiles) return;
    return useIdeStore.subscribe((state) => {
      filesRef.current = flattenWorkspaceFiles(state.files);
    });
  }, [workspaceFiles]);

  useEffect(() => {
    if (workspaceFiles) filesRef.current = workspaceFiles;
  }, [workspaceFiles]);

  useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    disposedRef.current = false;
    const terminal = new XTermTerminal({
      theme: terminalDarkPlusTheme,
      cursorBlink: true,
      cursorStyle: 'bar',
      scrollback: 5000,
      fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
      fontSize: 12,
      lineHeight: 1.25,
      letterSpacing: 0,
      convertEol: true,
      rightClickSelectsWord: true,
    });
    const fitAddon = new FitAddon();

    terminal.loadAddon(fitAddon);
    terminal.open(containerRef.current);
    terminal.focus();
    terminalRef.current = terminal;
    fitAddonRef.current = fitAddon;

    terminal.writeln('CodeVerse Cloud Terminal [Version 1.0.0]');
    terminal.writeln('Type "help" to see available CLI commands.');
    terminal.writeln('');
    terminal.write(PROMPT);

    const handleResize = () => {
      window.requestAnimationFrame(() => {
        try {
          fitAddon.fit();
        } catch {
          // Fitting can fail while the panel is hidden during transitions.
        }
      });
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(containerRef.current);
    window.addEventListener('resize', handleResize);
    handleResize();

    const handleBackspace = () => {
      if (commandRef.current.length === 0 || isRunningRef.current) {
        return;
      }

      commandRef.current = commandRef.current.slice(0, -1);
      terminal.write('\b \b');
    };

    const handleInterrupt = () => {
      if (isRunningRef.current) {
        terminal.write('^C\r\n');
        terminal.write('Cancellation is not available for REST terminal commands yet.\r\n');
      } else {
        commandRef.current = '';
        terminal.write('^C\r\n');
      }
      terminal.write(PROMPT);
    };

    const writeOutput = (output: string) => {
      if (!output) {
        return;
      }

      const normalizedOutput = output.replace(/\r?\n/g, '\r\n');
      terminal.write(normalizedOutput);
      if (!normalizedOutput.endsWith('\r\n')) {
        terminal.write('\r\n');
      }
    };

    const submitCommand = async () => {
      if (isRunningRef.current) {
        return;
      }

      terminal.write('\r\n');
      const command = commandRef.current.trim();
      commandRef.current = '';
      historyIndexRef.current = null;

      if (!command) {
        terminal.write(PROMPT);
        return;
      }

      historyRef.current = [...historyRef.current, command];
      if (recordIdeEntries) {
        useIdeStore.getState().addTerminalEntry({ command, output: '', type: 'command' });
      }

      isRunningRef.current = true;
      useTerminalStore.getState().setTerminalStatus(session.id, 'running');

      const result = await executeTerminalCommand({
        command,
        files: filesRef.current,
      });

      if (disposedRef.current) {
        return;
      }

      if (result.output === '__CLEAR__') {
        if (recordIdeEntries) useIdeStore.getState().clearTerminal();
        terminal.clear();
      } else {
        writeOutput(result.output);
        if (recordIdeEntries) {
          useIdeStore.getState().addTerminalEntry({
            command: '',
            output: result.output,
            type: result.code === 0 ? 'output' : 'error',
          });
        }
      }

      isRunningRef.current = false;
      useTerminalStore.getState().setTerminalStatus(session.id, result.code === 0 ? 'idle' : 'error');
      terminal.write(PROMPT);
    };

    const processInput = (input: string) => {
      const normalizedInput = input.replace(/\r\n/g, '\r');
      for (const char of normalizedInput) {
        if (char === '\r' || char === '\n') {
          void submitCommand();
          continue;
        }

        if (char === '\u007f') {
          handleBackspace();
          continue;
        }

        if (char === '\u0003') {
          handleInterrupt();
          continue;
        }

        if (char >= ' ' && char !== '\u007f' && !isRunningRef.current) {
          commandRef.current += char;
          terminal.write(char);
        }
      }
    };

    const replaceCurrentLine = (nextCommand: string) => {
      commandRef.current = nextCommand;
      terminal.write(`\x1b[2K\r${PROMPT}${nextCommand}`);
    };

    const dataDisposable = terminal.onData((data) => {
      if (data === '\x1b[A') {
        if (historyRef.current.length === 0 || isRunningRef.current) {
          return;
        }
        const nextIndex =
          historyIndexRef.current === null
            ? historyRef.current.length - 1
            : Math.max(0, historyIndexRef.current - 1);
        historyIndexRef.current = nextIndex;
        replaceCurrentLine(historyRef.current[nextIndex] ?? '');
        return;
      }

      if (data === '\x1b[B') {
        if (historyIndexRef.current === null || isRunningRef.current) {
          return;
        }
        const nextIndex = historyIndexRef.current + 1;
        if (nextIndex >= historyRef.current.length) {
          historyIndexRef.current = null;
          replaceCurrentLine('');
        } else {
          historyIndexRef.current = nextIndex;
          replaceCurrentLine(historyRef.current[nextIndex] ?? '');
        }
        return;
      }

      processInput(data);
    });

    terminal.attachCustomKeyEventHandler((event) => {
      if (event.type !== 'keydown') {
        return true;
      }

      const key = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && key === 'c' && terminal.hasSelection()) {
        void navigator.clipboard?.writeText(terminal.getSelection());
        return false;
      }

      if ((event.ctrlKey || event.metaKey) && key === 'v') {
        void navigator.clipboard?.readText().then(processInput).catch(() => undefined);
        return false;
      }

      return true;
    });

    return () => {
      disposedRef.current = true;
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      dataDisposable.dispose();
      terminal.dispose();
      terminalRef.current = null;
      fitAddonRef.current = null;
      useTerminalStore.getState().setTerminalStatus(session.id, 'idle');
    };
  }, [session.id, recordIdeEntries]);

  useEffect(() => {
    window.requestAnimationFrame(() => {
      try {
        fitAddonRef.current?.fit();
      } catch {
        // The terminal can be hidden briefly during panel resize/collapse.
      }
    });
  }, [height]);

  useEffect(() => {
    if (session.clearVersion === lastClearVersionRef.current) {
      return;
    }

    lastClearVersionRef.current = session.clearVersion;
    commandRef.current = '';
    terminalRef.current?.clear();
    terminalRef.current?.write(PROMPT);
    if (recordIdeEntries) useIdeStore.getState().clearTerminal();
  }, [session.clearVersion, recordIdeEntries]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full overflow-hidden bg-[#1e1e1e] px-2 py-1 focus-within:outline-none"
      aria-label={`${session.title} terminal`}
    />
  );
};

function flattenWorkspaceFiles(nodes: FileNode[]) {
  const flatFiles: Array<{ name: string; path: string; content?: string }> = [];

  const traverse = (items: FileNode[]) => {
    for (const item of items) {
      if (item.type === 'file') {
        flatFiles.push({ name: item.name, path: item.path, content: item.content });
      }
      if (item.children) {
        traverse(item.children);
      }
    }
  };

  traverse(nodes);
  return flatFiles;
}
