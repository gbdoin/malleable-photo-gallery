/**
 * DownloadBar Component
 *
 * Download CTA bar with gating logic.
 */

import React from "react";
import type { ActionRef, DownloadGateReason } from "../types.js";
import { useRenderContext } from "./Page.js";

export interface DownloadBarProps {
  visible: boolean;
  canDownload: boolean;
  gateReason?: DownloadGateReason;
  primaryAction?: ActionRef;
}

const GATE_MESSAGES: Record<string, string> = {
  unpaid: "Complete payment to download photos",
  selection_incomplete: "Select all required photos before downloading",
  studio_disabled: "Downloads are not available for this gallery",
  link_restricted: "This link does not have download access",
  none: "",
};

export function DownloadBar({
  visible,
  canDownload,
  gateReason,
  primaryAction,
}: DownloadBarProps) {
  const ctx = useRenderContext();

  if (!visible) {
    return null;
  }

  const handleClick = () => {
    if (primaryAction && canDownload) {
      ctx.onAction(primaryAction);
    }
  };

  const gateMessage = gateReason ? GATE_MESSAGES[gateReason] || "" : "";

  return (
    <div
      className="ncui-download-bar"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "1rem",
        backgroundColor: "#f8fafc",
        borderRadius: "8px",
        border: "1px solid #e2e8f0",
      }}
    >
      <div className="ncui-download-bar-info">
        {gateMessage && !canDownload && (
          <span style={{ color: "#64748b" }}>{gateMessage}</span>
        )}
        {canDownload && (
          <span style={{ color: "#334155" }}>Your photos are ready to download</span>
        )}
      </div>
      <button
        className="ncui-download-btn"
        onClick={handleClick}
        disabled={!canDownload}
        style={{
          padding: "0.75rem 1.5rem",
          backgroundColor: canDownload ? "#0f172a" : "#94a3b8",
          color: "white",
          border: "none",
          borderRadius: "6px",
          fontWeight: "500",
          cursor: canDownload ? "pointer" : "not-allowed",
        }}
      >
        Download All
      </button>
    </div>
  );
}
