/**
 * Notice Component
 *
 * Displays info, warning, or error messages.
 */

import React from "react";

export interface NoticeProps {
  tone: "info" | "warning" | "danger";
  text: string;
}

const TONE_STYLES: Record<string, React.CSSProperties> = {
  info: {
    backgroundColor: "#e0f2fe",
    borderColor: "#0284c7",
    color: "#0c4a6e",
  },
  warning: {
    backgroundColor: "#fef3c7",
    borderColor: "#d97706",
    color: "#78350f",
  },
  danger: {
    backgroundColor: "#fee2e2",
    borderColor: "#dc2626",
    color: "#7f1d1d",
  },
};

export function Notice({ tone, text }: NoticeProps) {
  const toneStyle = TONE_STYLES[tone] ?? TONE_STYLES.info;

  const style: React.CSSProperties = {
    padding: "1rem",
    borderRadius: "8px",
    borderLeft: `4px solid ${toneStyle.borderColor}`,
    ...toneStyle,
  };

  return (
    <div className={`ncui-notice ncui-notice-${tone}`} style={style}>
      {text}
    </div>
  );
}
