/**
 * Lightbox Component (Stub)
 *
 * Full-screen photo viewer. Stubbed for V1.
 */

import React from "react";

export interface LightboxProps {
  enabled: boolean;
}

export function Lightbox({ enabled }: LightboxProps) {
  // Stub: Lightbox is a modal that opens on photo click
  // The actual implementation would be complex with gestures, zoom, etc.
  // For V1, this is a placeholder that renders nothing visible.
  if (!enabled) {
    return null;
  }

  return (
    <div
      className="ncui-lightbox-stub"
      data-enabled={enabled}
      style={{ display: "none" }}
    />
  );
}
