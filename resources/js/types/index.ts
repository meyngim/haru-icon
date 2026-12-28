import type { HaruiconState } from '@haruicon/react';

/** Props that every page gets from HandleInertiaRequests. */
export interface SharedData {
  [key: string]: unknown;
  appName: string;
  errors: Record<string, string>;
}

/** One icon as the server sends it. */
export interface IconData {
  name: string;
  group: string;
  hint: string;
  gesture: string;
  loop: string | null;
  origin: [number, number] | null;
  d: string;
  dot: [number, number];
  /** Paths for the filled, duotone and glass styles. Null for pure line icons. */
  part?: string | null;
  track?: string | null;
  area?: string | null;
  inner?: string | null;
  cross?: string | null;
  /** Only on drafts shown for local review. */
  status?: 'draft' | 'needs-work' | 'approved';
}

/** Deleting icons, only on the developer's own machine. */
export interface IconTrash {
  /** Icons deleted so far, the last one first. Their status is the one they had. */
  deleted: IconData[];
  /** Names the site itself uses, so they can't be deleted. */
  locked: string[];
}

export const STATES: readonly HaruiconState[] = ['idle', 'active', 'loading', 'success', 'error'];

export const STATE_NOTES: Record<HaruiconState, string> = {
  idle: 'At rest',
  active: 'Plays its gesture once',
  loading: 'Loops until it changes',
  success: 'Turns green and settles',
  error: 'Turns red and shakes once',
};
