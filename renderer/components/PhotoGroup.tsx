/**
 * PhotoGroup Component
 *
 * A labeled group of photos (contains PhotoCollection).
 */

import React from "react";

export interface PhotoGroupProps {
  label: string;
  children?: React.ReactNode;
}

export function PhotoGroup({ label, children }: PhotoGroupProps) {
  return (
    <div className="ncui-photo-group">
      <h3
        className="ncui-photo-group-label"
        style={{
          fontSize: "1.25rem",
          fontWeight: "500",
          marginBottom: "1rem",
          paddingBottom: "0.5rem",
          borderBottom: "1px solid #e5e7eb",
        }}
      >
        {label}
      </h3>
      {children}
    </div>
  );
}
