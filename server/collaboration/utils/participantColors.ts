const CURSOR_COLORS = [
  '#f472b6',
  '#60a5fa',
  '#34d399',
  '#fbbf24',
  '#a78bfa',
  '#fb7185',
  '#2dd4bf',
  '#f97316',
];

export function getParticipantColor(index: number): string {
  return CURSOR_COLORS[index % CURSOR_COLORS.length];
}
