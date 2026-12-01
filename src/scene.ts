import { daypart, normalize, type Daypart } from './time';

export interface Scene {
  daypart: Daypart;
  body: 'sun' | 'moon';
  /** Horizontal position along the sky, 0 (left) to 1 (right). */
  x: number;
  /** Height above the horizon, 0 to 1. */
  y: number;
  stars: boolean;
  windowLit: boolean;
}

/** Describes the sky for a 24-hour minute value (0-1439). */
export function scene(minutes24: number): Scene {
  const m = ((Math.round(minutes24) % 1440) + 1440) % 1440;
  const hours = m / 60;
  const sun = hours >= 6 && hours < 18;
  const along = sun ? (hours - 6) / 12 : (((hours - 18) % 24) + 24) % 24 / 12;
  const part = daypart(m);
  return {
    daypart: part,
    body: sun ? 'sun' : 'moon',
    x: along,
    y: Math.sin(along * Math.PI),
    stars: part === 'night' || (part === 'evening' && hours >= 19),
    windowLit: part === 'evening' || part === 'night' || (part === 'morning' && hours < 7),
  };
}

/**
 * A 12-hour clock has no am/pm, so free play assumes the child's day:
 * 6-11 is morning, 12-5 is afternoon.
 */
export function freeScene(minutes12: number): Scene {
  const t = normalize(minutes12);
  return scene(Math.floor(t / 60) >= 6 ? t : t + 720);
}

/** Same, but anchored to a known part of the day (stop is am or pm). */
export function sceneNear(minutes12: number, anchor24: number): Scene {
  const t = normalize(minutes12);
  return scene(anchor24 >= 720 ? t + 720 : t);
}
