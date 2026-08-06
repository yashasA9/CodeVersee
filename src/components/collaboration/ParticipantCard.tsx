import React from 'react';
import { Crown, Circle, UserMinus, Eye, Pencil } from 'lucide-react';
import { CollaborationAccess, CollaborationMember, Participant } from '../../types/collaboration';

interface ParticipantCardProps {
  member: CollaborationMember;
  participant?: Participant;
  isSelf?: boolean;
  canManage?: boolean;
  onAccessChange?: (access: CollaborationAccess) => void;
  onRemove?: () => void;
}

export const ParticipantCard: React.FC<ParticipantCardProps> = React.memo(
  ({ member, participant, isSelf = false, canManage = false, onAccessChange, onRemove }) => {
    const initial = member.username.charAt(0).toUpperCase();
    const cursorLine = participant?.cursor?.lineNumber;
    const color = participant?.color || '#71717a';

    return (
      <div
        className={`flex items-center gap-2.5 border px-2.5 py-2 transition-colors ${
          isSelf
            ? 'bg-[#1a1e29] border-blue-900/70'
            : 'bg-[#151517] border-[#27272b] hover:border-[#39393e]'
        }`}
      >
        <div className="relative shrink-0">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white"
            style={{ backgroundColor: color }}
          >
            {initial}
          </div>
          <span
            className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#141418] ${
              member.isOnline ? 'bg-emerald-400' : 'bg-zinc-500'
            }`}
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-zinc-200 truncate">
              {member.username}
              {isSelf && <span className="text-zinc-500 ml-1">(you)</span>}
            </span>
            {member.isHost && (
              <span title="Host" aria-label="Host">
                <Crown className="w-3 h-3 text-amber-400 shrink-0" />
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 text-[10px] text-zinc-500 mt-0.5">
            <Circle className="w-2 h-2 fill-current" style={{ color }} />
            {cursorLine ? (
              <span>Line {cursorLine}</span>
            ) : (
              <span>{member.isOnline ? 'Idle' : 'Offline'}</span>
            )}
          </div>
          {!member.isHost && <div className={`mt-1 flex items-center gap-1 text-[9px] ${member.access === 'edit' ? 'text-emerald-400' : 'text-amber-400'}`}>{member.access === 'edit' ? <Pencil className="h-2.5 w-2.5" /> : <Eye className="h-2.5 w-2.5" />}{member.access === 'edit' ? 'Can edit' : 'Read only'}</div>}
        </div>
        {canManage && !member.isHost && <div className="flex shrink-0 items-center gap-1">
          <select aria-label={`Access for ${member.username}`} value={member.access} onChange={(event) => onAccessChange?.(event.target.value as CollaborationAccess)} className="max-w-20 border border-[#343438] bg-[#111113] px-1 py-1 text-[9px] text-zinc-300 outline-none">
            <option value="edit">Edit</option>
            <option value="read">Read only</option>
          </select>
          <button onClick={onRemove} title={`Remove ${member.username}`} className="p-1 text-zinc-500 hover:bg-red-950 hover:text-red-300"><UserMinus className="h-3.5 w-3.5" /></button>
        </div>}
      </div>
    );
  },
);

ParticipantCard.displayName = 'ParticipantCard';
