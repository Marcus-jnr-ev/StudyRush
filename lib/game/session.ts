export const ROOM_SESSION_KEYS = {
  tournamentId: 'studyrush:tournamentId',
  playerId: 'studyrush:playerId',
} as const;

export function persistRoomSession(tournamentId: string | null, playerId: string | null) {
  if (typeof window === 'undefined') return;

  if (tournamentId) {
    window.localStorage.setItem(ROOM_SESSION_KEYS.tournamentId, tournamentId);
  } else {
    window.localStorage.removeItem(ROOM_SESSION_KEYS.tournamentId);
  }

  if (playerId) {
    window.localStorage.setItem(ROOM_SESSION_KEYS.playerId, playerId);
  } else {
    window.localStorage.removeItem(ROOM_SESSION_KEYS.playerId);
  }
}

export function readRoomSession() {
  if (typeof window === 'undefined') {
    return { tournamentId: null as string | null, playerId: null as string | null };
  }

  return {
    tournamentId: window.localStorage.getItem(ROOM_SESSION_KEYS.tournamentId),
    playerId: window.localStorage.getItem(ROOM_SESSION_KEYS.playerId),
  };
}
