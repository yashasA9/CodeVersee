import React, { useMemo, useState } from 'react';
import { Plus, LogIn, Loader2, AlertCircle, Eye, EyeOff, LockKeyhole } from 'lucide-react';

interface RoomLobbyProps {
  initialRoomId?: string;
  error: string | null;
  isLoading: boolean;
  onCreateRoom: (username: string, password: string) => void;
  onJoinRoom: (roomId: string, username: string, password: string) => void;
  onClearError: () => void;
  onBackToIde: () => void;
}

export const RoomLobby: React.FC<RoomLobbyProps> = ({
  initialRoomId = '',
  error,
  isLoading,
  onCreateRoom,
  onJoinRoom,
  onClearError,
  onBackToIde,
}) => {
  const [username, setUsername] = useState(() => localStorage.getItem('codeverse-collab-username') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [roomId, setRoomId] = useState(initialRoomId);
  const [mode, setMode] = useState<'choose' | 'create' | 'join'>(initialRoomId ? 'join' : 'choose');
  const rememberedIdentity = useMemo(() => {
    try {
      const sessions = JSON.parse(localStorage.getItem('codeverse-room-sessions') || '{}') as Record<string, { username?: string }>;
      return sessions[roomId.trim().toUpperCase()]?.username || '';
    } catch { return ''; }
  }, [roomId]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    onCreateRoom(username.trim(), password);
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const detectedUsername = rememberedIdentity || username.trim();
    if (!detectedUsername || !roomId.trim() || (!password && !rememberedIdentity)) return;
    onJoinRoom(roomId.trim().toUpperCase(), detectedUsername, password);
  };

  return (
    <div className="collaboration-workbench min-h-screen bg-[#0b0b0d] text-zinc-100 flex flex-col">
      <header className="h-11 border-b border-[#252528] flex items-center justify-between px-4 bg-[#101012]">
        <span className="text-[11px] font-semibold tracking-wide text-zinc-300">Collaboration</span>
        <button
          onClick={onBackToIde}
          className="text-xs text-zinc-400 hover:text-white transition-colors"
        >
          ← Back to IDE
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          {error && (
            <div className="mb-4 flex items-start gap-2 bg-red-950/40 border border-red-800/50 rounded-lg p-3 text-sm text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1">{error}</div>
              <button onClick={onClearError} className="text-red-400 hover:text-red-200 text-xs">
                Dismiss
              </button>
            </div>
          )}

          {mode === 'choose' && (
            <div className="space-y-4">
              <div className="text-center mb-8">
                <h1 className="text-2xl font-semibold tracking-tight text-white mb-2">Real-time collaboration</h1>
                <p className="text-sm text-zinc-400">
                  Share your current project, invite others with a Room ID, and edit files together in real time.
                </p>
              </div>

              <button
                onClick={() => setMode('create')}
                className="w-full flex items-center gap-3 border border-blue-500 bg-blue-600 hover:bg-blue-500 p-4 text-white font-semibold transition-colors"
              >
                <Plus className="w-5 h-5" />
                Create Room
              </button>

              <button
                onClick={() => setMode('join')}
                className="w-full flex items-center gap-3 p-4 bg-[#17171a] hover:bg-[#1e1e22] border border-[#303034] text-zinc-200 font-semibold transition-colors"
              >
                <LogIn className="w-5 h-5 text-blue-400" />
                Join Room
              </button>
            </div>
          )}

          {mode === 'create' && (
            <form onSubmit={handleCreate} className="space-y-4 bg-[#18181b] border border-zinc-800 rounded-xl p-6">
              <h2 className="text-lg font-semibold text-white">Create a Room</h2>
              <p className="text-xs text-zinc-400">You will become the host and receive a unique Room ID.</p>

              <div>
                <label className="text-xs text-zinc-400 font-medium">Your Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your display name"
                  maxLength={24}
                  required
                  className="mt-1.5 w-full bg-zinc-900 border border-zinc-700 focus:border-indigo-500 rounded-lg px-3 py-2.5 text-sm text-zinc-200 outline-none"
                />
              </div>

              <PasswordField value={password} show={showPassword} onChange={setPassword} onToggle={() => setShowPassword((value) => !value)} required />

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setMode('choose')}
                  className="flex-1 py-2.5 text-sm text-zinc-400 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isLoading || !username.trim() || !password}
                  className="flex-1 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-500 rounded-lg flex items-center justify-center gap-2 transition-colors"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  Create & Join
                </button>
              </div>
            </form>
          )}

          {mode === 'join' && (
            <form onSubmit={handleJoin} className="space-y-4 bg-[#18181b] border border-zinc-800 rounded-xl p-6">
              <h2 className="text-lg font-semibold text-white">Join a Room</h2>
              <p className="text-xs text-zinc-400">Enter the Room ID shared by the host.</p>

              <div>
                <label className="text-xs text-zinc-400 font-medium">Room ID</label>
                <input
                  type="text"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value.toUpperCase())}
                  placeholder="e.g. ABC12XYZ"
                  maxLength={12}
                  required
                  className="mt-1.5 w-full bg-zinc-900 border border-zinc-700 focus:border-indigo-500 rounded-lg px-3 py-2.5 text-sm text-zinc-200 font-mono tracking-widest uppercase outline-none"
                />
              </div>

              <PasswordField value={password} show={showPassword} onChange={setPassword} onToggle={() => setShowPassword((value) => !value)} required={!rememberedIdentity} />

              {rememberedIdentity && <div className="rounded-lg border border-emerald-800/50 bg-emerald-950/30 px-3 py-2 text-xs text-emerald-300">Saved login detected. You will reconnect automatically as <strong>{rememberedIdentity}</strong>; the password is not required.</div>}

              <div>
                <label className="text-xs text-zinc-400 font-medium">Your Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your display name"
                  maxLength={24}
                  required
                  className="mt-1.5 w-full bg-zinc-900 border border-zinc-700 focus:border-indigo-500 rounded-lg px-3 py-2.5 text-sm text-zinc-200 outline-none"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setMode('choose')}
                  className="flex-1 py-2.5 text-sm text-zinc-400 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isLoading || !(rememberedIdentity || username.trim()) || !roomId.trim() || (!password && !rememberedIdentity)}
                  className="flex-1 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-500 rounded-lg flex items-center justify-center gap-2 transition-colors"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
                  Join Room
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
};

const PasswordField: React.FC<{ value: string; show: boolean; onChange: (value: string) => void; onToggle: () => void; required?: boolean }> = ({ value, show, onChange, onToggle, required = false }) => (
  <div>
    <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-400"><LockKeyhole className="h-3.5 w-3.5" />Room Password</label>
    <div className="relative mt-1.5">
      <input type={show ? 'text' : 'password'} value={value} onChange={(event) => onChange(event.target.value)} placeholder="Enter the room password" autoComplete="current-password" required={required} className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 pr-10 text-sm text-zinc-200 outline-none focus:border-indigo-500" />
      <button type="button" onClick={onToggle} title={show ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-500 hover:text-zinc-200">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
    </div>
  </div>
);
