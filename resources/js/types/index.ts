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
}

export const STATES: readonly HaruiconState[] = ['idle', 'active', 'loading', 'success', 'error'];

export const STATE_NOTES: Record<HaruiconState, string> = {
  idle: 'At rest',
  active: 'Plays its gesture once',
  loading: 'Loops until it changes',
  success: 'Pops the dot, then settles',
  error: 'Shakes once',
};
