import React, { useEffect, useState, useCallback } from 'react';
import { RoomPage } from './components/collaboration/RoomPage';

function getRoute(): { view: 'lobby' | 'room'; roomId?: string } {
  const path = window.location.pathname;
  const roomMatch = path.match(/^\/collaborate\/room\/([A-Za-z0-9]+)$/);
  if (roomMatch) {
    return { view: 'room', roomId: roomMatch[1].toUpperCase() };
  }
  if (path === '/collaborate' || path.startsWith('/collaborate/')) {
    return { view: 'lobby' };
  }
  return { view: 'lobby' };
}

export default function CollaborationApp() {
  const [route, setRoute] = useState(getRoute);

  useEffect(() => {
    const onPopState = () => setRoute(getRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateToLobby = useCallback(() => {
    window.history.pushState(null, '', '/collaborate');
    setRoute({ view: 'lobby' });
  }, []);

  const navigateToIde = useCallback(() => {
    window.history.pushState(null, '', '/ide');
    window.location.reload();
  }, []);

  return (
    <RoomPage
      initialRoomId={route.roomId}
      onLeaveNavigate={navigateToLobby}
      onBackToIde={navigateToIde}
    />
  );
}

export function navigateToCollaborate(): void {
  window.history.pushState(null, '', '/collaborate');
  window.dispatchEvent(new PopStateEvent('popstate'));
}
