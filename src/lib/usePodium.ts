import { podium } from '../domain/regles';
import type { NoteGroupe } from './useNotesGroupe';

/** Place sur le podium de chaque resto testé dont la note est révélée pour moi. */
export function placesPodium(notes: Record<string, NoteGroupe> | null): Map<string, 1 | 2 | 3> {
  if (!notes) return new Map();
  return podium(Object.entries(notes).flatMap(([id, n]) => (n.note != null ? [{ id, note: n.note }] : [])));
}

