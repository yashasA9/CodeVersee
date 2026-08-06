import { useMemo } from 'react';
import { useTerminalStore } from '../store/terminalStore';

export function useTerminal() {
  const terminal = useTerminalStore();

  return useMemo(
    () => ({
      ...terminal,
      open: terminal.open,
      close: terminal.close,
      toggle: terminal.toggle,
      resize: terminal.resize,
      createTerminal: terminal.createTerminal,
      removeTerminal: terminal.removeTerminal,
      clear: terminal.clear,
      maximize: terminal.maximize,
      restore: terminal.restore,
      setActive: terminal.setActive,
      collapse: terminal.collapse,
      expand: terminal.expand,
    }),
    [terminal],
  );
}
