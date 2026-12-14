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

export const STATES: readonly HaruiconState[] = ['idle', 'active', 'loading', 'success', 'error'];

export const STATE_NOTES: Record<HaruiconState, string> = {
  idle: 'At rest',
  active: 'Plays its gesture once',
  loading: 'Loops until it changes',
  success: 'Turns green and settles',
  error: 'Turns red and shakes once',
};

export type ArtworkStatus = 'draft' | 'approved' | 'needs-work';

/** One icon as /studio gets it: every status, with the artwork checker's results. d and dot are null when the file has an error. */
export interface ArtworkIcon extends Omit<IconData, 'd' | 'dot' | 'loop' | 'origin'> {
  loop?: string | null;
  origin?: [number, number] | null;
  d: string | null;
  dot: [number, number] | null;
  tags: string[];
  status: ArtworkStatus;
  note: string | null;
  errors: string[];
  warnings: string[];
}

export interface ArtworkStyle {
  grid: number;
  stroke: number;
  dotRadius: number;
  knockout: number;
  accent: string;
  live: { min: number; max: number };
}
