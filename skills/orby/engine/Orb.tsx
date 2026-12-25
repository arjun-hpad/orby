"use client";

import { useEffect, useRef } from "react";
import { createOrb, type Orb as Handle, type OrbRecipe, type OrbState } from "./orb-engine";

export const ORBS = {/*@@RECIPES@@*/} satisfies Record<string, OrbRecipe>;

export interface OrbProps {
  name: keyof typeof ORBS;
  /** 0 to 1 when the amount done is known. Leave it out while it is not. */
  progress?: number | null;
  state?: OrbState;
  /** 0 to 1, a live level such as a voice. */
  level?: number;
  size?: number;
  /** What a screen reader hears. */
  label?: string;
  className?: string;
}

export function Orb({ name, progress = null, state = "waiting", level = 0, size, label, className }: OrbProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const orb = useRef<Handle | null>(null);
  const recipe = ORBS[name];
  const px = size ?? recipe.size;

  useEffect(() => {
    if (!canvas.current) return;
    const made = createOrb(canvas.current, recipe, { size: px, label, state });
    orb.current = made;
    return () => { made.destroy(); orb.current = null; };
    // what is read here is only what it is placed with; every change is handed on below, without a new orb
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    orb.current?.set({ recipe, progress, state, level, size: px, label });
  }, [recipe, progress, state, level, px, label]);

  return <canvas ref={canvas} className={className} style={{ width: px, height: px, flex: "none" }} />;
}
