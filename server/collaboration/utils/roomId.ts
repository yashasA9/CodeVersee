import { collaborationConfig } from '../../config';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomId(): string {
  let id = '';
  for (let i = 0; i < collaborationConfig.roomIdLength; i++) {
    id += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return id;
}
