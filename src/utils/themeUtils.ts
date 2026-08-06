import { ThemeName } from '../types';

export const THEME_CONFIGS: Record<ThemeName, { name: string; bg: string; sidebarBg: string; text: string; monacoTheme: string }> = {
  'vs-dark': {
    name: 'VS Code Dark',
    bg: '#1e1e1e',
    sidebarBg: '#252526',
    text: '#cccccc',
    monacoTheme: 'vs-dark',
  },
  'one-dark': {
    name: 'One Dark Pro',
    bg: '#282c34',
    sidebarBg: '#21252b',
    text: '#abb2bf',
    monacoTheme: 'one-dark-custom',
  },
  'monokai': {
    name: 'Monokai Pro',
    bg: '#2d2a2e',
    sidebarBg: '#221f22',
    text: '#fcfcfa',
    monacoTheme: 'monokai-custom',
  },
  'cyberpunk': {
    name: 'Cyberpunk Neon',
    bg: '#0d0221',
    sidebarBg: '#050014',
    text: '#00f6ff',
    monacoTheme: 'cyberpunk-custom',
  },
  'vs-light': {
    name: 'VS Code Light',
    bg: '#ffffff',
    sidebarBg: '#f3f3f3',
    text: '#333333',
    monacoTheme: 'vs',
  },
};

export function defineMonacoThemes(monaco: any) {
  // Define custom themes for Monaco
  monaco.editor.defineTheme('one-dark-custom', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '5c6370', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'c678dd' },
      { token: 'string', foreground: '98c379' },
      { token: 'number', foreground: 'd19a66' },
      { token: 'type', foreground: 'e5c07b' },
      { token: 'function', foreground: '61afef' },
      { token: 'variable', foreground: 'e06c75' },
    ],
    colors: {
      'editor.background': '#282c34',
      'editor.foreground': '#abb2bf',
      'editor.lineHighlightBackground': '#2c313c',
      'editorLineNumber.foreground': '#4b5263',
      'editor.selectionBackground': '#3e4451',
    },
  });

  monaco.editor.defineTheme('monokai-custom', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '727072', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'ff6188' },
      { token: 'string', foreground: 'ffd866' },
      { token: 'number', foreground: 'ab9df2' },
      { token: 'type', foreground: '78dce8' },
      { token: 'function', foreground: 'a9dc76' },
    ],
    colors: {
      'editor.background': '#2d2a2e',
      'editor.foreground': '#fcfcfa',
      'editor.lineHighlightBackground': '#3a383b',
      'editorLineNumber.foreground': '#5b595c',
    },
  });

  monaco.editor.defineTheme('cyberpunk-custom', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '5d6380', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'ff0055', fontStyle: 'bold' },
      { token: 'string', foreground: '00ff9f' },
      // Monaco accepts six-digit RGB values here; CSS-style shorthand throws.
      { token: 'number', foreground: 'ff00ff' },
      { token: 'type', foreground: '00f6ff' },
      { token: 'function', foreground: 'ffe600' },
    ],
    colors: {
      'editor.background': '#0d0221',
      'editor.foreground': '#00f6ff',
      'editor.lineHighlightBackground': '#180738',
      'editorLineNumber.foreground': '#ff0055',
    },
  });
}
