export type OrbState = "waiting" | "done" | "failed";
/** One part of an orb: its kind, and any of its numbers that are not the usual ones. */
export type OrbPart = { kind: string } & { [number: string]: string | number };
export interface OrbRecipe {
  /** The job in words, for a screen reader. */
  says: string;
  size: number;
  ground: string;
  colours: { deep: string; body: string; light: string; spark: string };
  tempo?: number;
  /** Milliseconds before it shows, so a quick job never flashes. */
  after?: number;
  /** Which piece of the material it is, 0 to 63. */
  seed?: number;
  body: OrbPart;
  /** One, or two: the second lies in the gaps of the first. */
  matter: OrbPart[];
  motion?: OrbPart[];
  pass?: OrbPart;
  measure?: OrbPart;
  light?: { day?: number; lamp?: number; glow?: number; glass?: number };
}
export interface OrbValues {
  /** 0 to 1 when the amount done is known, null while it is not. */
  progress?: number | null;
  state?: OrbState;
  /** 0 to 1, a live level such as a voice. */
  level?: number;
  size?: number;
  label?: string;
  recipe?: OrbRecipe;
}
export interface Orb {
  set(values: OrbValues): void;
  at(seconds: number, values?: Record<string, number>): boolean;
  destroy(): void;
}
export function createOrb(canvas: HTMLCanvasElement, recipe: OrbRecipe, options?: { size?: number; label?: string; after?: number; state?: OrbState }): Orb;
