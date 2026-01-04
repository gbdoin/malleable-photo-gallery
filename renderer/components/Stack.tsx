/**
 * Stack Component
 *
 * Vertical layout with configurable gap and alignment.
 */

import React from "react";
import type { TokenRef } from "../types.js";
import { resolveToken } from "../types.js";
import { useRenderContext } from "./Page.js";

export interface StackProps {
  gap?: TokenRef;
  align?: "start" | "center" | "end";
  width?: "full" | "auto";
  children?: React.ReactNode;
}

const ALIGN_MAP: Record<string, string> = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
};

export function Stack({ gap, align = "start", width = "full", children }: StackProps) {
  const ctx = useRenderContext();
  const gapValue = gap ? resolveToken(gap, ctx.theme.tokens) : undefined;

  const style: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    alignItems: ALIGN_MAP[align] ?? "flex-start",
    gap: gapValue ?? "1rem",
    width: width === "full" ? "100%" : "auto",
  };

  return (
    <div className="ncui-stack" style={style}>
      {children}
    </div>
  );
}
