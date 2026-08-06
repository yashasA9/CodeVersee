import React from 'react';
import {
  Play,
  Loader2,
  Share2,
  LogOut,
  Wifi,
  WifiOff,
  RefreshCw,
  ArrowLeft,
  Trash2,
  Database,
  Bot,
  Terminal,
  Users,
  MessageSquare,
} from 'lucide-react';
import { CopyRoomButton } from './CopyRoomButton';
import { ConnectionStatus } from '../../types/collaboration';

interface RoomHeaderProps {
  roomId: string;
  username: string;
  activeFileName?: string;
  canRun: boolean;
  connectionStatus: ConnectionStatus;
  isExecuting: boolean;
  onRun: () => void;
  runLabel?: string;
  onInvite: () => void;
  onLeave: () => void;
  isHost: boolean;
  hostConnected: boolean;
  hostUsername: string;
  onTerminate: () => void;
  onBackToIde: () => void;
  onToggleTerminal: () => void;
  terminalOpen: boolean;
  onToggleAi: () => void;
  aiOpen: boolean;
  onToggleParticipants: () => void;
  participantsOpen: boolean;
  onToggleChat: () => void;
  chatOpen: boolean;
}

export const RoomHeader: React.FC<RoomHeaderProps> = ({
  roomId,
  username,
  activeFileName,
  canRun,
  connectionStatus,
  isExecuting,
  onRun,
  runLabel = 'Run',
  onInvite,
  onLeave,
  isHost,
  hostConnected,
  hostUsername,
  onTerminate,
  onBackToIde,
  onToggleTerminal,
  terminalOpen,
  onToggleAi,
  aiOpen,
  onToggleParticipants,
  participantsOpen,
  onToggleChat,
  chatOpen,
}) => {
  const statusConfig = {
    connected: { icon: Wifi, text: 'Connected', color: 'text-emerald-400' },
    connecting: { icon: RefreshCw, text: 'Connecting...', color: 'text-amber-400' },
    reconnecting: { icon: RefreshCw, text: 'Reconnecting...', color: 'text-amber-400' },
    disconnected: { icon: WifiOff, text: 'Disconnected', color: 'text-red-400' },
  };

  const status = statusConfig[connectionStatus];
  const StatusIcon = status.icon;
  const controlClass = 'flex h-8 w-8 shrink-0 items-center justify-center border border-transparent text-zinc-500 transition-colors duration-150 hover:bg-[#202023] hover:text-zinc-100';

  return (
    <header className="flex h-11 shrink-0 items-center justify-between border-b border-[#252528] bg-[#101012] px-1.5 z-20">
      <div className="flex min-w-0 items-center gap-1.5">
        <button onClick={onBackToIde} title="Back to IDE" className={controlClass}><ArrowLeft className="h-4 w-4" /></button>
        <div className="mx-1 h-4 w-px bg-[#2a2a2d]" />
        <div className="flex h-8 min-w-0 items-center gap-2 border border-[#2a2a2e] bg-[#161618] px-2.5">
          <span className={`h-2 w-2 shrink-0 rounded-full ${hostConnected ? 'bg-emerald-500' : 'bg-zinc-600'}`} />
          <code className="truncate text-[11px] font-semibold tracking-wide text-zinc-300">{roomId}</code>
          <span className="hidden text-[9px] text-zinc-600 sm:inline">{username}</span>
        </div>
        <CopyRoomButton roomId={roomId} />
        <span title={`Persistent room owned by ${hostUsername}`} className="hidden h-8 items-center gap-1.5 border border-[#2a2a2e] px-2 text-[9px] text-zinc-500 lg:flex"><Database className="h-3 w-3" />Persistent</span>
      </div>

      <span className="hidden max-w-64 truncate font-mono text-[10px] text-zinc-600 md:block">{activeFileName || 'No file selected'}</span>

      <div className="flex items-center gap-1">
        <span className="mr-1 hidden h-8 items-center border border-blue-500 bg-blue-600 px-3 text-[10px] font-semibold text-white sm:flex">Collaboration</span>
        <button onClick={onToggleParticipants} aria-pressed={participantsOpen} className={`${controlClass} ${participantsOpen ? 'border-[#34343a] bg-[#202023] text-zinc-100' : ''}`} title="Participants"><Users className="h-4 w-4" /></button>
        <button onClick={onToggleChat} aria-pressed={chatOpen} className={`${controlClass} ${chatOpen ? 'border-[#34343a] bg-[#202023] text-zinc-100' : ''}`} title="Chat"><MessageSquare className="h-4 w-4" /></button>
        <button onClick={onToggleTerminal} aria-pressed={terminalOpen} className={`${controlClass} ${terminalOpen ? 'border-[#34343a] bg-[#202023] text-zinc-100' : ''}`} title="Terminal"><Terminal className="h-4 w-4" /></button>
        <button onClick={onToggleAi} aria-pressed={aiOpen} className={`${controlClass} ${aiOpen ? 'border-[#34343a] bg-[#202023] text-zinc-100' : ''}`} title="Gemini AI"><Bot className="h-4 w-4" /></button>
        <button onClick={onRun} disabled={isExecuting || !canRun} className={`${controlClass} disabled:cursor-not-allowed disabled:opacity-40`} title={runLabel}>{isExecuting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}</button>
        <button onClick={onInvite} className={controlClass} title="Invite"><Share2 className="h-4 w-4" /></button>
        {isHost && <button onClick={onTerminate} className={`${controlClass} hover:text-red-300`} title="Terminate Room (host only)"><Trash2 className="h-4 w-4" /></button>}
        <button onClick={onLeave} className={`${controlClass} hover:text-red-300`} title="Leave room"><LogOut className="h-4 w-4" /></button>
        <div title={status.text} className={`ml-1 flex h-8 w-8 items-center justify-center ${status.color}`}><StatusIcon className={`h-3.5 w-3.5 ${connectionStatus === 'reconnecting' || connectionStatus === 'connecting' ? 'animate-spin' : ''}`} /></div>
      </div>
    </header>
  );
};
