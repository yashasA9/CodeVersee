import type { FileNode, SupportedLanguage } from '../types';

export const WORKSPACE_FILE_DRAG_TYPE = 'application/x-codeverse-workspace-file';

export function flattenFiles(nodes: FileNode[]): FileNode[] {
  const files: FileNode[] = [];
  const visit = (items: FileNode[]) => {
    for (const item of items) {
      if (item.type === 'file') files.push(item);
      if (item.children) visit(item.children);
    }
  };
  visit(nodes);
  return files;
}

export function findFileById(nodes: FileNode[], id: string | null): FileNode | null {
  if (!id) return null;
  return flattenFiles(nodes).find((file) => file.id === id) || null;
}

export function executableLanguage(fileName: string): SupportedLanguage | null {
  const extension = fileName.split('.').pop()?.toLowerCase();
  if (extension === 'py') return 'python';
  if (extension === 'js' || extension === 'mjs' || extension === 'cjs') return 'javascript';
  if (extension === 'c') return 'c';
  if (['cpp', 'cc', 'cxx'].includes(extension || '')) return 'cpp';
  if (extension === 'java') return 'java';
  if (extension === 'go') return 'go';
  if (extension === 'rs') return 'rust';
  return null;
}
