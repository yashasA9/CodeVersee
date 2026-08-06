import React from 'react';
import { Users } from 'lucide-react';
import { CollaborationAccess, CollaborationMember, Participant } from '../../types/collaboration';
import { ParticipantCard } from './ParticipantCard';

interface ParticipantListProps {
  participants: Participant[];
  members: CollaborationMember[];
  count: number;
  max: number;
  currentSocketId?: string;
  width: number;
  canManage: boolean;
  onAccessChange: (memberId: string, access: CollaborationAccess) => void;
  onRemove: (memberId: string) => void;
}

export const ParticipantList: React.FC<ParticipantListProps> = React.memo(
  ({ participants, members, count, max, currentSocketId, width, canManage, onAccessChange, onRemove }) => {
    return (
      <aside style={{ width }} className="shrink-0 flex flex-col bg-[#101012] overflow-hidden">
        <div className="h-10 px-3 border-b border-[#252528] flex items-center justify-between">
          <div className="flex items-center gap-2 text-[9px] font-semibold text-zinc-400 uppercase tracking-[0.13em]">
            <Users className="w-3.5 h-3.5 text-blue-400" />
            <span>Participants</span>
          </div>
          <span className="text-[10px] font-mono text-zinc-500 bg-[#1d1d20] px-2 py-0.5">
            {count}/{max}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
          {members.length === 0 ? (
            <p className="text-xs text-zinc-500 text-center py-6">No participants yet</p>
          ) : (
            members.map((member) => {
              const participant = participants.find((item) => item.memberId === member.id);
              return (
              <ParticipantCard
                key={member.id}
                member={member}
                participant={participant}
                isSelf={participant?.socketId === currentSocketId}
                canManage={canManage}
                onAccessChange={(access) => onAccessChange(member.id, access)}
                onRemove={() => onRemove(member.id)}
              />
              );
            })
          )}
        </div>
      </aside>
    );
  },
);

ParticipantList.displayName = 'ParticipantList';
