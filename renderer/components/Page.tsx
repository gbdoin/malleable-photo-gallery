/**
 * Page Component
 *
 * Root container for the NcUI tree.
 * Sets max width and padding for the page content.
 */

import React, { createContext, useContext } from "react";
import type { RenderContext, TokenRef } from "../types.js";
import { resolveToken } from "../types.js";

// Context for passing render context to children
export const RenderCtx = createContext<RenderContext | null>(null);

export function useRenderContext(): RenderContext {
  const ctx = useContext(RenderCtx);
  if (!ctx) {
    throw new Error("useRenderContext must be used within a Page component");
  }
  return ctx;
}

export interface PageProps {
  maxWidth?: "sm" | "md" | "lg" | "xl";
  padding?: TokenRef;
  children?: React.ReactNode;
}

const MAX_WIDTH_MAP: Record<string, string> = {
  sm: "640px",
  md: "768px",
  lg: "1024px",
  xl: "1280px",
};

export function Page({ maxWidth = "lg", padding, children }: PageProps) {
  const ctx = useContext(RenderCtx);
  const paddingValue = padding
    ? resolveToken(padding, ctx?.theme.tokens ?? {})
    : undefined;

  const style: React.CSSProperties = {
    maxWidth: MAX_WIDTH_MAP[maxWidth] ?? MAX_WIDTH_MAP.lg,
    margin: "0 auto",
    padding: paddingValue ?? "1rem",
  };

  return (
    <div className="ncui-page" style={style}>
      {children}
    </div>
  );
}
