import type { HaruiconState } from '@haruicon/react';

export type Plan = 'free' | 'early';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  plan: Plan;
}

/** Props that every page gets from HandleInertiaRequests. */
export interface SharedData {
  [key: string]: unknown;
  appName: string;
  auth: { user: AuthUser | null };
  flash: { status: string | null };
  errors: Record<string, string>;
}

/** One icon as the server sends it. Locked icons have no drawing. */
export interface IconData {
  name: string;
  group: string;
  hint: string;
  gesture: string;
  loop: string | null;
  earlyAccess: boolean;
  locked: boolean;
  origin: [number, number] | null;
  d: string | null;
  dot: [number, number] | null;
}

export type DrawableIcon = IconData & { d: string; dot: [number, number] };

export const STATES: readonly HaruiconState[] = ['idle', 'active', 'loading', 'success', 'error'];

export function isDrawable(icon: IconData): icon is DrawableIcon {
  return !icon.locked && icon.d !== null && icon.dot !== null;
}
