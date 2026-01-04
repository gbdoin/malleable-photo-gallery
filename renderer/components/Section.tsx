/**
 * Section Component
 *
 * A content section with optional title and subtitle.
 */

import React from "react";
import type { TokenRef } from "../types.js";
import { resolveToken } from "../types.js";
import { useRenderContext } from "./Page.js";

export interface SectionProps {
  title?: string;
  subtitle?: string;
  padding?: TokenRef;
  children?: React.ReactNode;
}

export function Section({ title, subtitle, padding, children }: SectionProps) {
  const ctx = useRenderContext();
  const paddingValue = padding
    ? resolveToken(padding, ctx.theme.tokens)
    : undefined;

  const style: React.CSSProperties = {
    padding: paddingValue,
  };

  return (
    <section className="ncui-section" style={style}>
      {title && <h2 className="ncui-section-title">{title}</h2>}
      {subtitle && <p className="ncui-section-subtitle">{subtitle}</p>}
      {children}
    </section>
  );
}
