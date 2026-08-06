import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRoom } from '../../hooks/useRoom';
import { useSocket } from '../../hooks/useSocket';
import { RoomLobby } from './RoomLobby';
import { RoomHeader } from './RoomHeader';
import { ParticipantList } from './ParticipantList';
import { CollaborativeEditor } from './CollaborativeEditor';
import { ChatPanel } from './ChatPanel';
import { InviteModal } from './InviteModal';
import { LeaveRoomDialog } from './LeaveRoomDialog';
import { TerminateRoomDialog } from './TerminateRoomDialog';
import { CollaborationFileExplorer } from './CollaborationFileExplorer';
import { collaborationLanguageForPath, type CollaborationFile } from '../../types/collaboration';
import { ResizeHandle } from '../layout/ResizeHandle';
import { usePersistentSize } from '../../hooks/usePersistentSize';
import { CollaborationWebPreview } from './CollaborationWebPreview';
import { CollaborationAiAssistant } from './CollaborationAiAssistant';
import { TerminalPanel } from '../terminal/TerminalPanel';
import { useTerminalStore } from '../../store/terminalStore';

interface RoomPageProps { initialRoomId?: string; onLeaveNavigate: () => void; onBackToIde: () => void }

export const RoomPage: React.FC<RoomPageProps> = ({ initialRoomId, onLeaveNavigate, onBackToIde }) => {
  const { socket } = useSocket();
  const room = useRoom(initialRoomId);
  const [isLoading, setIsLoading] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [showLeaveDialog, setShowLeaveDialog] = useState(false);
  const [showTerminateDialog, setShowTerminateDialog] = useState(false);
  const [isTerminating, setIsTerminating] = useState(false);
  const [localUsername, setLocalUsername] = useState('');
  const [activePath, setActivePath] = useState<string | null>(null);
  const [showWebPreview, setShowWebPreview] = useState(false);
  const [showAiAssistant, setShowAiAssistant] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const terminalOpen = useTerminalStore((state) => state.isOpen);
  const openTerminal = useTerminalStore((state) => state.open);
  const closeTerminal = useTerminalStore((state) => state.close);
  const [participantsWidth, setParticipantsWidth] = usePersistentSize('codeverse.collaborationParticipantsWidthV2', 176, 148, 280);
  const [filesWidth, setFilesWidth] = usePersistentSize('codeverse.collaborationFilesWidthV2', 220, 180, 340);
  const [chatWidth, setChatWidth] = usePersistentSize('codeverse.collaborationChatWidthV2', 280, 220, 420);
  const [previewWidth, setPreviewWidth] = usePersistentSize('codeverse.collaborationPreviewWidth', 480, 280, 720);

  useEffect(() => {
    if (!room.roomState) return;
    if (activePath && room.lastFileRename?.previousPath === activePath) {
      setActivePath(room.lastFileRename.path);
      return;
    }
    if (!activePath || !room.roomState.files.some((file) => file.path === activePath)) setActivePath(room.roomState.files[0]?.path ?? null);
  }, [room.roomState, room.lastFileRename, activePath]);

  const handleCreateRoom = useCallback(async (username: string, password: string) => {
    setIsLoading(true); setLocalUsername(username); room.clearError();
    let files: CollaborationFile[] = [];
    try { files = JSON.parse(sessionStorage.getItem('codeverse-collaboration-draft') || '{}').files || []; } catch { files = []; }
    const result = await room.createRoom(username, password, files);
    setIsLoading(false);
    if (result?.roomId) { sessionStorage.removeItem('codeverse-collaboration-draft'); window.history.replaceState(null, '', `/collaborate/room/${result.roomId}`); }
  }, [room.createRoom, room.clearError]);

  const handleJoinRoom = useCallback(async (roomId: string, username: string, password: string) => {
    setIsLoading(true); setLocalUsername(username); room.clearError(); const result=await room.joinRoom(roomId,username,password); setIsLoading(false);
    if(result?.roomId)window.history.replaceState(null,'',`/collaborate/room/${result.roomId}`);
  },[room.joinRoom,room.clearError]);

  const activeFile = useMemo(() => room.roomState?.files.find((file) => file.path === activePath) || null, [room.roomState?.files, activePath]);
  const username=localUsername||room.participants.find((participant)=>participant.socketId===socket.id)?.username||'Guest';
  if(!room.isInRoom||!room.roomState)return <RoomLobby initialRoomId={initialRoomId} error={room.error} isLoading={isLoading} onCreateRoom={handleCreateRoom} onJoinRoom={handleJoinRoom} onClearError={room.clearError} onBackToIde={onBackToIde}/>;
  const executable = activeFile ? ['python','javascript','c','cpp','java','go','rust'].includes(activeFile.language) : false;
  const self = room.participants.find((participant) => participant.socketId === socket.id);
  const isHost = Boolean(self?.isHost);
  const canEdit = Boolean(self && (self.isHost || self.access === 'edit'));
  const isWebFile = Boolean(activeFile && (activeFile.language === 'html' || activeFile.language === 'css'));
  const canRun = isWebFile || (canEdit && executable);
  const handleRun = () => {
    if (!activeFile) return;
    if (isWebFile) setShowWebPreview(true);
    else if (canEdit) room.runCode(activeFile.path);
  };
  const handleBackToIde = () => { room.leaveRoom(); onBackToIde(); };
  const handleTerminate = async () => {
    setIsTerminating(true);
    const terminated = await room.terminateRoom();
    setIsTerminating(false);
    if (terminated) {
      setShowTerminateDialog(false);
      onLeaveNavigate();
    }
  };

  return <div className="collaboration-workbench flex h-screen w-screen flex-col overflow-hidden bg-[#0b0b0d]">
    <RoomHeader roomId={room.roomState.roomId} username={username} activeFileName={activeFile?.path} canRun={canRun} connectionStatus={room.connectionStatus} isExecuting={room.isExecuting} onRun={handleRun} runLabel={isWebFile ? 'Preview' : 'Run'} onInvite={()=>setShowInvite(true)} onLeave={()=>setShowLeaveDialog(true)} isHost={isHost} hostConnected={room.roomState.hostConnected} hostUsername={room.roomState.hostUsername} onTerminate={()=>setShowTerminateDialog(true)} onBackToIde={handleBackToIde} onToggleTerminal={()=>terminalOpen?closeTerminal():openTerminal()} terminalOpen={terminalOpen} onToggleAi={()=>setShowAiAssistant((value)=>!value)} aiOpen={showAiAssistant} onToggleParticipants={()=>setShowParticipants((value)=>!value)} participantsOpen={showParticipants} onToggleChat={()=>setShowChat((value)=>!value)} chatOpen={showChat}/>
    {room.error && <div role="alert" className="flex items-center justify-between border-b border-red-900/60 bg-red-950/40 px-4 py-2 text-xs text-red-200"><span>{room.error}</span><button onClick={room.clearError} className="rounded px-2 py-1 text-red-300 hover:bg-red-900/50">Dismiss</button></div>}
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
    <div className="flex min-h-0 flex-1 overflow-hidden">
      {showParticipants && <><ParticipantList width={participantsWidth} participants={room.participants} members={room.roomState.members} count={room.participantCount} max={room.participantMax} currentSocketId={socket.id} canManage={isHost} onAccessChange={(memberId,access)=>void room.setMemberAccess(memberId,access)} onRemove={(memberId)=>{if(window.confirm('Remove this collaborator and revoke their saved room login?'))void room.removeMember(memberId);}}/>
      <ResizeHandle orientation="vertical" value={participantsWidth} min={148} max={280} onChange={setParticipantsWidth} label="Resize participants panel" /></>}
      <CollaborationFileExplorer
        width={filesWidth}
        canEdit={canEdit}
        files={room.roomState.files}
        activity={room.roomState.activity}
        activePath={activePath}
        onSelect={setActivePath}
        onCreate={async(path)=>{const normalizedPath=`/${path.replace(/^\/+/, '')}`;const file={path:normalizedPath,name:normalizedPath.split('/').pop()||normalizedPath,content:'',language:collaborationLanguageForPath(normalizedPath)};const created=await room.createFile(file);if(created)setActivePath(file.path);return created;}}
        onDelete={async(path)=>{const deleted=await room.deleteFile(path);if(deleted&&activePath===path)setActivePath(null);return deleted;}}
        onRename={async(path,newPath)=>{const normalizedPath=`/${newPath.replace(/^\/+/, '')}`;const renamed=await room.renameFile(path,normalizedPath);if(renamed&&activePath===path)setActivePath(renamed.path);return Boolean(renamed);}}
      />
      <ResizeHandle orientation="vertical" value={filesWidth} min={180} max={340} onChange={setFilesWidth} label="Resize shared files panel" />
      <div className="flex min-w-0 flex-1 overflow-hidden">
        {activeFile ? <CollaborativeEditor file={activeFile} code={activeFile.content} language={activeFile.language} output={room.roomState.output} remoteCursors={room.remoteCursors.filter((cursor)=>cursor.cursor.filePath===activeFile.path)} onCodeChange={(code)=>room.emitFileChange(activeFile.path,code)} onCursorChange={(cursor)=>room.emitCursorUpdate({...cursor,filePath:activeFile.path})} canEdit={canEdit}/> : <main className="flex flex-1 items-center justify-center text-sm text-zinc-500">Create or select a shared file.</main>}
        {showWebPreview && <><ResizeHandle orientation="vertical" value={previewWidth} min={280} max={720} onChange={setPreviewWidth} direction={-1} label="Resize collaboration web preview" /><CollaborationWebPreview files={room.roomState.files} activePath={activeFile?.path} width={previewWidth} onClose={()=>setShowWebPreview(false)}/></>}
      </div>
      {showChat && <><ResizeHandle orientation="vertical" value={chatWidth} min={220} max={420} onChange={setChatWidth} direction={-1} label="Resize collaboration chat panel" />
      <ChatPanel width={chatWidth} roomId={room.roomState.roomId} username={username} currentSocketId={socket.id} maxLength={room.roomState.limits.maxChatMessageLength} initialMessages={room.roomState.chatHistory}/></>}
    </div>
    {terminalOpen && <TerminalPanel workspaceFiles={room.roomState.files.map((file)=>({name:file.name,path:file.path,content:file.content}))} recordIdeEntries={false}/>} 
    </div>
    <InviteModal roomId={room.roomState.roomId} isOpen={showInvite} onClose={()=>setShowInvite(false)}/>
    <LeaveRoomDialog isOpen={showLeaveDialog} onConfirm={()=>{room.leaveRoom();setShowLeaveDialog(false);onLeaveNavigate();}} onCancel={()=>setShowLeaveDialog(false)}/>
    <TerminateRoomDialog isOpen={showTerminateDialog} roomId={room.roomState.roomId} isTerminating={isTerminating} onConfirm={handleTerminate} onCancel={()=>setShowTerminateDialog(false)}/>
    <CollaborationAiAssistant
      isOpen={showAiAssistant}
      onClose={()=>setShowAiAssistant(false)}
      files={room.roomState.files}
      activeFile={activeFile}
      canEdit={canEdit}
      onCreateFile={room.createFile}
      onUpdateFile={room.emitFileChange}
      onSelectFile={setActivePath}
    />
  </div>;
};
