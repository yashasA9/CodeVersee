import React from 'react';
import { ShieldAlert, Trash2 } from 'lucide-react';

interface TerminateRoomDialogProps {
  isOpen: boolean;
  roomId: string;
  onConfirm: () => void;
  onCancel: () => void;
  isTerminating: boolean;
}

export const TerminateRoomDialog: React.FC<TerminateRoomDialogProps> = ({
  isOpen,
  roomId,
  onConfirm,
  onCancel,
  isTerminating,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="mx-4 w-full max-w-sm overflow-hidden rounded-xl border border-red-900/70 bg-[#1a1a1f] shadow-2xl">
        <div className="space-y-4 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-950/60">
              <ShieldAlert className="h-5 w-5 text-red-400" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-100">Terminate Room {roomId}?</h3>
              <p className="mt-0.5 text-xs text-zinc-400">Only the host can perform this permanent action.</p>
            </div>
          </div>

          <p className="rounded-lg border border-red-900/50 bg-red-950/30 p-3 text-xs leading-5 text-red-200">
            Every collaborator will be disconnected and the persistent files, chat, and activity history for this room will be deleted.
          </p>

          <div className="flex justify-end gap-2">
            <button onClick={onCancel} disabled={isTerminating} className="rounded-lg bg-zinc-800 px-4 py-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-700 disabled:opacity-50">
              Cancel
            </button>
            <button onClick={onConfirm} disabled={isTerminating} className="flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-red-500 disabled:opacity-50">
              <Trash2 className="h-3.5 w-3.5" />
              {isTerminating ? 'Terminating...' : 'Terminate Room'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
