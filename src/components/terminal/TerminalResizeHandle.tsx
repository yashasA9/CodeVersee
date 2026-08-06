import React from 'react';
import { TERMINAL_MAX_HEIGHT, TERMINAL_MIN_HEIGHT } from '../../store/terminalStore';

interface TerminalResizeHandleProps {
  height: number;
  disabled?: boolean;
  onResize: (height: number) => void;
}

export const TerminalResizeHandle: React.FC<TerminalResizeHandleProps> = ({
  height,
  disabled,
  onResize,
}) => {
  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) {
      return;
    }

    event.preventDefault();
    const startY = event.clientY;
    const startHeight = height;
    const maxHeight = Math.min(TERMINAL_MAX_HEIGHT, window.innerHeight - 104);

    document.body.style.cursor = 'ns-resize';
    document.body.style.userSelect = 'none';

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const nextHeight = Math.max(
        TERMINAL_MIN_HEIGHT,
        Math.min(maxHeight, startHeight + (startY - moveEvent.clientY)),
      );
      onResize(nextHeight);
    };

    const handlePointerUp = () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp, { once: true });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
    event.preventDefault();
    onResize(height + (event.key === 'ArrowUp' ? 16 : -16));
  };

  return (
    <div
      role="separator"
      tabIndex={disabled ? -1 : 0}
      aria-label="Resize terminal"
      aria-orientation="horizontal"
      aria-valuemin={TERMINAL_MIN_HEIGHT}
      aria-valuemax={TERMINAL_MAX_HEIGHT}
      aria-valuenow={Math.round(height)}
      onPointerDown={handlePointerDown}
      onKeyDown={handleKeyDown}
      className={`absolute left-0 right-0 top-0 z-10 h-1 ${
        disabled ? 'cursor-default' : 'cursor-ns-resize hover:bg-[#007acc]'
      }`}
    />
  );
};
