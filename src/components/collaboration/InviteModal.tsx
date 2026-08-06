import React from 'react';
import { X, Share2, Users } from 'lucide-react';
import { CopyRoomButton } from './CopyRoomButton';

interface InviteModalProps {
  roomId: string;
  isOpen: boolean;
  onClose: () => void;
}

export const InviteModal: React.FC<InviteModalProps> = ({ roomId, isOpen, onClose }) => {
  if (!isOpen) return null;

  const inviteUrl = `${window.location.origin}/collaborate/room/${roomId}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-[#1a1a1f] border border-zinc-700/60 rounded-xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2 text-zinc-200 font-semibold">
            <Share2 className="w-5 h-5 text-indigo-400" />
            Invite Collaborators
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <label className="text-xs text-zinc-400 font-medium uppercase tracking-wider">Room ID</label>
            <div className="mt-1.5 flex items-center gap-2">
              <code className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2.5 text-lg font-mono font-bold text-indigo-300 tracking-widest text-center">
                {roomId}
              </code>
              <CopyRoomButton roomId={roomId} />
            </div>
          </div>

          <div>
            <label className="text-xs text-zinc-400 font-medium uppercase tracking-wider">Invite Link</label>
            <div className="mt-1.5 flex gap-2">
              <input
                readOnly
                value={inviteUrl}
                className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-300 font-mono truncate"
              />
              <button
                onClick={copyLink}
                className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium rounded-lg transition-colors"
              >
                Copy Link
              </button>
            </div>
          </div>

          <div className="flex items-start gap-2 bg-indigo-950/30 border border-indigo-800/40 rounded-lg p-3 text-xs text-indigo-200">
            <Users className="w-4 h-4 shrink-0 mt-0.5" />
            <p>Share the Room ID or link with up to 3 others. Everyone edits the same code in real time.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
