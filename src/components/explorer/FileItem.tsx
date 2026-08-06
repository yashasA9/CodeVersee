import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronRight,
  ChevronDown,
  FileCode,
  Folder,
  FolderOpen,
  FileText,
  FileJson,
  FileSpreadsheet,
  Edit2,
  Trash2,
  Copy,
  Plus,
  MoreVertical,
} from 'lucide-react';
import { FileNode } from '../../types';
import { useIdeStore } from '../../store/ideStore';
import { WORKSPACE_FILE_DRAG_TYPE } from '../../utils/workspaceFiles';

interface FileItemProps {
  node: FileNode;
  depth: number;
}

export const FileItem: React.FC<FileItemProps> = ({ node, depth }) => {
  const {
    activeFileId,
    openFile,
    toggleFolder,
    deleteFileNode,
    renameFileNode,
    duplicateFileNode,
    createFile,
    moveFileNode,
  } = useIdeStore();

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(node.name);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [isAddingInFolder, setIsAddingInFolder] = useState<'file' | 'folder' | null>(null);
  const [newItemName, setNewItemName] = useState('');

  const editInputRef = useRef<HTMLInputElement>(null);
  const newItemInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [isEditing]);

  useEffect(() => {
    if (isAddingInFolder && newItemInputRef.current) {
      newItemInputRef.current.focus();
    }
  }, [isAddingInFolder]);

  const getFileIcon = (name: string, isFolder: boolean, isOpen?: boolean) => {
    if (isFolder) {
      return isOpen ? (
        <FolderOpen className="w-4 h-4 text-amber-400 shrink-0" />
      ) : (
        <Folder className="w-4 h-4 text-amber-400 shrink-0" />
      );
    }

    const ext = name.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'py':
        return <FileCode className="w-4 h-4 text-sky-400 shrink-0" />;
      case 'js':
      case 'ts':
        return <FileCode className="w-4 h-4 text-amber-300 shrink-0" />;
      case 'c':
      case 'h':
        return <FileCode className="w-4 h-4 text-blue-400 shrink-0" />;
      case 'html':
        return <FileCode className="w-4 h-4 text-orange-400 shrink-0" />;
      case 'css':
        return <FileCode className="w-4 h-4 text-cyan-300 shrink-0" />;
      case 'json':
        return <FileJson className="w-4 h-4 text-emerald-400 shrink-0" />;
      case 'md':
        return <FileText className="w-4 h-4 text-purple-400 shrink-0" />;
      default:
        return <FileSpreadsheet className="w-4 h-4 text-zinc-400 shrink-0" />;
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (node.type === 'folder') {
      toggleFolder(node.id);
    } else {
      openFile(node.id);
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ x: e.clientX, y: e.clientY });
  };

  const handleRenameSubmit = () => {
    if (editName.trim() && editName !== node.name) {
      renameFileNode(node.id, editName.trim());
    }
    setIsEditing(false);
  };

  const handleAddInFolderSubmit = () => {
    if (newItemName.trim() && isAddingInFolder) {
      createFile(newItemName.trim(), isAddingInFolder, node.id);
    }
    setIsAddingInFolder(null);
    setNewItemName('');
  };

  // Drag and Drop
  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('text/plain', node.id);
    if (node.type === 'file') {
      e.dataTransfer.setData(WORKSPACE_FILE_DRAG_TYPE, node.id);
      e.dataTransfer.effectAllowed = 'copyMove';
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const sourceId = e.dataTransfer.getData('text/plain');
    if (sourceId && sourceId !== node.id) {
      const targetFolderId = node.type === 'folder' ? node.id : node.parentId || null;
      moveFileNode(sourceId, targetFolderId);
    }
  };

  const isSelected = activeFileId === node.id;

  return (
    <div className="select-none text-xs" onContextMenu={handleContextMenu}>
      {/* Node Row */}
      <div
        draggable
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={handleClick}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
        className={`group flex h-7 items-center justify-between pr-2 cursor-pointer transition-colors ${
          isSelected
            ? 'bg-[#242429] text-zinc-100 font-medium border-l border-blue-500'
            : 'border-l border-transparent text-zinc-400 hover:bg-[#1b1b1e] hover:text-zinc-100'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          {node.type === 'folder' && (
            <span className="text-zinc-400">
              {node.isExpanded ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
            </span>
          )}

          {getFileIcon(node.name, node.type === 'folder', node.isExpanded)}

          {isEditing ? (
            <input
              ref={editInputRef}
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onBlur={handleRenameSubmit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleRenameSubmit();
                if (e.key === 'Escape') setIsEditing(false);
              }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#0f0f11] border border-blue-500 text-white text-xs px-1 py-0.5 outline-none w-full"
            />
          ) : (
            <span className="truncate">{node.name}</span>
          )}
        </div>

        {/* Action icons on hover */}
        <div className="hidden group-hover:flex items-center gap-1 text-zinc-400">
          {node.type === 'folder' && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsAddingInFolder('file');
              }}
              title="New File in Folder"
              className="hover:text-white p-0.5"
            >
              <Plus className="w-3 h-3" />
            </button>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setContextMenu({ x: e.clientX, y: e.clientY });
            }}
            title="Options"
            className="hover:text-white p-0.5"
          >
            <MoreVertical className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Input for new file inside folder */}
      {isAddingInFolder && (
        <div style={{ paddingLeft: `${(depth + 1) * 12 + 8}px` }} className="py-1">
          <input
            ref={newItemInputRef}
            type="text"
            placeholder={`New ${isAddingInFolder}...`}
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            onBlur={handleAddInFolderSubmit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddInFolderSubmit();
              if (e.key === 'Escape') setIsAddingInFolder(null);
            }}
            className="bg-[#0f0f11] border border-blue-500 text-white text-xs px-1 py-0.5 outline-none w-full"
          />
        </div>
      )}

      {/* Children if Folder Expanded */}
      {node.type === 'folder' && node.isExpanded && node.children && (
        <div>
          {node.children.map((child) => (
            <FileItem key={child.id} node={child} depth={depth + 1} />
          ))}
        </div>
      )}

      {/* Context Menu Modal */}
      {contextMenu && (
        <div
          className="fixed inset-0 z-50"
          onClick={() => setContextMenu(null)}
          onContextMenu={(e) => {
            e.preventDefault();
            setContextMenu(null);
          }}
        >
          <div
            style={{ top: contextMenu.y, left: contextMenu.x }}
            className="absolute bg-[#17171a] border border-[#36363b] py-1 text-xs text-zinc-300 w-40 z-50"
          >
            {node.type === 'folder' && (
              <>
                <button
                  onClick={() => setIsAddingInFolder('file')}
                  className="w-full text-left px-3 py-1.5 hover:bg-indigo-600 hover:text-white flex items-center gap-2"
                >
                  <Plus className="w-3.5 h-3.5" /> New File
                </button>
                <button
                  onClick={() => setIsAddingInFolder('folder')}
                  className="w-full text-left px-3 py-1.5 hover:bg-indigo-600 hover:text-white flex items-center gap-2"
                >
                  <Folder className="w-3.5 h-3.5" /> New Folder
                </button>

                <div className="h-[1px] bg-zinc-800 my-1" />
              </>
            )}

            <button
              onClick={() => {
                setIsEditing(true);
                setContextMenu(null);
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-indigo-600 hover:text-white flex items-center gap-2"
            >
              <Edit2 className="w-3.5 h-3.5" /> Rename
            </button>

            {node.type === 'file' && (
              <button
                onClick={() => {
                  duplicateFileNode(node.id);
                  setContextMenu(null);
                }}
                className="w-full text-left px-3 py-1.5 hover:bg-indigo-600 hover:text-white flex items-center gap-2"
              >
                <Copy className="w-3.5 h-3.5" /> Duplicate
              </button>
            )}

            <div className="h-[1px] bg-zinc-800 my-1" />

            <button
              onClick={() => {
                deleteFileNode(node.id);
                setContextMenu(null);
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-red-600 hover:text-white text-red-400 flex items-center gap-2"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
