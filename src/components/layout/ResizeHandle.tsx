import React from 'react';

interface ResizeHandleProps {
  orientation: 'vertical' | 'horizontal';
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  direction?: 1 | -1;
  label: string;
  className?: string;
}

export const ResizeHandle: React.FC<ResizeHandleProps> = ({
  orientation,
  value,
  min,
  max,
  onChange,
  direction = 1,
  label,
  className = '',
}) => {
  const startResize = (event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const start = orientation === 'vertical' ? event.clientX : event.clientY;
    const startValue = value;
    document.body.style.cursor = orientation === 'vertical' ? 'ew-resize' : 'ns-resize';
    document.body.style.userSelect = 'none';

    const move = (moveEvent: PointerEvent) => {
      const current = orientation === 'vertical' ? moveEvent.clientX : moveEvent.clientY;
      onChange(Math.max(min, Math.min(max, startValue + (current - start) * direction)));
    };
    const stop = () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop, { once: true });
    window.addEventListener('pointercancel', stop, { once: true });
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const decrease = orientation === 'vertical' ? 'ArrowLeft' : 'ArrowUp';
    const increase = orientation === 'vertical' ? 'ArrowRight' : 'ArrowDown';
    if (event.key !== decrease && event.key !== increase) return;
    event.preventDefault();
    const delta = event.key === increase ? 12 : -12;
    onChange(Math.max(min, Math.min(max, value + delta * direction)));
  };

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-orientation={orientation}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      onPointerDown={startResize}
      onKeyDown={handleKeyDown}
      className={`${orientation === 'vertical' ? 'w-[3px] cursor-ew-resize' : 'h-[3px] cursor-ns-resize'} group z-20 shrink-0 touch-none bg-[#222225] outline-none hover:bg-blue-500 focus:bg-blue-500 ${className}`}
    />
  );
};
