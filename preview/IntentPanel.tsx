/**
 * Intent Confirmation Panel
 *
 * Shows the extracted intent for user confirmation before applying changes.
 * Allows users to confirm, clarify, or reject the interpretation.
 */

import React from "react";
import type { IntentV1, ChangePlan } from "../builder/types.js";

export interface IntentPanelProps {
  /** The extracted intent */
  intent: IntentV1;
  /** The planned changes */
  plan?: ChangePlan;
  /** Called when user confirms */
  onConfirm: () => void;
  /** Called when user rejects */
  onReject: () => void;
  /** Called when user wants to clarify */
  onClarify?: (clarification: string) => void;
  /** Whether changes are being applied */
  isApplying?: boolean;
}

export function IntentPanel({
  intent,
  plan,
  onConfirm,
  onReject,
  onClarify,
  isApplying = false,
}: IntentPanelProps) {
  const [showClarify, setShowClarify] = React.useState(false);
  const [clarification, setClarification] = React.useState("");

  const isUnmet = intent.expressibility === "UNMET";
  const isLowConfidence = intent.confidence < 0.8;

  const handleClarifySubmit = () => {
    if (clarification.trim() && onClarify) {
      onClarify(clarification.trim());
      setClarification("");
      setShowClarify(false);
    }
  };

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerIcon}>
          {isUnmet ? "!" : isLowConfidence ? "?" : ""}
        </div>
        <div style={styles.headerText}>
          <h3 style={styles.title}>
            {isUnmet
              ? "Can't Do This Yet"
              : isLowConfidence
                ? "Let Me Make Sure I Understand"
                : "Here's What I Understood"}
          </h3>
        </div>
      </div>

      {/* Original request */}
      <div style={styles.section}>
        <div style={styles.label}>You said:</div>
        <div style={styles.quote}>"{intent.rawRequest}"</div>
      </div>

      {/* AI interpretation */}
      <div style={styles.section}>
        <div style={styles.label}>I understood this as:</div>
        <div style={styles.interpretation}>{intent.interpretation}</div>

        {/* Confidence indicator */}
        <div style={styles.confidenceRow}>
          <div style={styles.confidenceLabel}>Confidence:</div>
          <div style={styles.confidenceBar}>
            <div
              style={{
                ...styles.confidenceFill,
                width: `${intent.confidence * 100}%`,
                backgroundColor: getConfidenceColor(intent.confidence),
              }}
            />
          </div>
          <div style={styles.confidenceValue}>
            {Math.round(intent.confidence * 100)}%
          </div>
        </div>
      </div>

      {/* UNMET reason */}
      {isUnmet && intent.unmetReason && (
        <div style={styles.unmetSection}>
          <div style={styles.unmetIcon}>i</div>
          <div style={styles.unmetText}>
            <strong>Why I can't do this:</strong> {intent.unmetReason}
            <p style={styles.unmetHelp}>
              Try a different approach, or this feature may be added in a future
              update.
            </p>
          </div>
        </div>
      )}

      {/* Clarifying question */}
      {isLowConfidence && intent.clarifyingQuestion && (
        <div style={styles.clarifySection}>
          <div style={styles.clarifyIcon}>?</div>
          <div style={styles.clarifyText}>{intent.clarifyingQuestion}</div>
        </div>
      )}

      {/* Planned changes */}
      {plan && !isUnmet && (
        <div style={styles.section}>
          <div style={styles.label}>Changes I'll make:</div>
          <div style={styles.changesList}>
            {plan.description.split(";").map((change, i) => (
              <div key={i} style={styles.changeItem}>
                <span style={styles.changeCheck}>+</span>
                {change.trim()}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Parameters */}
      {!isUnmet && Object.keys(intent.parameters).length > 0 && (
        <div style={styles.section}>
          <div style={styles.label}>Specific settings:</div>
          <div style={styles.paramsList}>
            {Object.entries(intent.parameters).map(([key, value]) => (
              <div key={key} style={styles.paramItem}>
                <span style={styles.paramKey}>{formatParamKey(key)}:</span>
                <span style={styles.paramValue}>{String(value)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Clarification input */}
      {showClarify && onClarify && (
        <div style={styles.clarifyInput}>
          <textarea
            value={clarification}
            onChange={(e) => setClarification(e.target.value)}
            placeholder="Tell me more about what you want..."
            style={styles.textarea}
            rows={3}
          />
          <div style={styles.clarifyButtons}>
            <button
              onClick={() => setShowClarify(false)}
              style={styles.buttonSecondary}
            >
              Cancel
            </button>
            <button
              onClick={handleClarifySubmit}
              disabled={!clarification.trim()}
              style={{
                ...styles.buttonPrimary,
                opacity: clarification.trim() ? 1 : 0.5,
              }}
            >
              Update Request
            </button>
          </div>
        </div>
      )}

      {/* Actions */}
      {!showClarify && (
        <div style={styles.actions}>
          {isUnmet ? (
            <button onClick={onReject} style={styles.buttonPrimary}>
              Got It
            </button>
          ) : (
            <>
              <button onClick={onReject} style={styles.buttonSecondary}>
                Cancel
              </button>
              {onClarify && (
                <button
                  onClick={() => setShowClarify(true)}
                  style={styles.buttonSecondary}
                >
                  Let Me Clarify
                </button>
              )}
              <button
                onClick={onConfirm}
                disabled={isApplying}
                style={{
                  ...styles.buttonPrimary,
                  opacity: isApplying ? 0.7 : 1,
                }}
              >
                {isApplying ? "Applying..." : "Yes, Apply Changes"}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function getConfidenceColor(confidence: number): string {
  if (confidence >= 0.8) return "#22c55e";
  if (confidence >= 0.6) return "#eab308";
  return "#ef4444";
}

function formatParamKey(key: string): string {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (str) => str.toUpperCase())
    .trim();
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    fontFamily: "system-ui, sans-serif",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    overflow: "hidden",
    backgroundColor: "#fff",
    maxWidth: "480px",
  },
  header: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
    padding: "1rem 1.25rem",
    backgroundColor: "#f8fafc",
    borderBottom: "1px solid #e2e8f0",
  },
  headerIcon: {
    width: "32px",
    height: "32px",
    borderRadius: "50%",
    backgroundColor: "#0f172a",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "1.25rem",
  },
  headerText: {
    flex: 1,
  },
  title: {
    margin: 0,
    fontSize: "1rem",
    fontWeight: 600,
    color: "#1e293b",
  },
  section: {
    padding: "1rem 1.25rem",
    borderBottom: "1px solid #f1f5f9",
  },
  label: {
    fontSize: "0.75rem",
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: "0.05em",
    color: "#64748b",
    marginBottom: "0.5rem",
  },
  quote: {
    fontSize: "0.9375rem",
    color: "#475569",
    fontStyle: "italic",
    padding: "0.75rem",
    backgroundColor: "#f8fafc",
    borderRadius: "6px",
    borderLeft: "3px solid #94a3b8",
  },
  interpretation: {
    fontSize: "1rem",
    color: "#1e293b",
    lineHeight: 1.5,
  },
  confidenceRow: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
    marginTop: "0.75rem",
  },
  confidenceLabel: {
    fontSize: "0.75rem",
    color: "#64748b",
  },
  confidenceBar: {
    flex: 1,
    height: "6px",
    backgroundColor: "#e2e8f0",
    borderRadius: "3px",
    overflow: "hidden",
  },
  confidenceFill: {
    height: "100%",
    borderRadius: "3px",
    transition: "width 0.3s ease",
  },
  confidenceValue: {
    fontSize: "0.75rem",
    fontWeight: 600,
    color: "#475569",
    minWidth: "36px",
  },
  unmetSection: {
    display: "flex",
    gap: "0.75rem",
    padding: "1rem 1.25rem",
    backgroundColor: "#fef2f2",
    borderBottom: "1px solid #fecaca",
  },
  unmetIcon: {
    width: "24px",
    height: "24px",
    borderRadius: "50%",
    backgroundColor: "#ef4444",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "0.75rem",
    fontWeight: 700,
    flexShrink: 0,
  },
  unmetText: {
    fontSize: "0.875rem",
    color: "#991b1b",
    lineHeight: 1.5,
  },
  unmetHelp: {
    marginTop: "0.5rem",
    marginBottom: 0,
    color: "#b91c1c",
  },
  clarifySection: {
    display: "flex",
    gap: "0.75rem",
    padding: "1rem 1.25rem",
    backgroundColor: "#fefce8",
    borderBottom: "1px solid #fde047",
  },
  clarifyIcon: {
    width: "24px",
    height: "24px",
    borderRadius: "50%",
    backgroundColor: "#eab308",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "0.875rem",
    fontWeight: 700,
    flexShrink: 0,
  },
  clarifyText: {
    fontSize: "0.875rem",
    color: "#854d0e",
    lineHeight: 1.5,
  },
  changesList: {
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
  },
  changeItem: {
    display: "flex",
    alignItems: "center",
    gap: "0.5rem",
    fontSize: "0.875rem",
    color: "#1e293b",
  },
  changeCheck: {
    color: "#22c55e",
    fontWeight: 700,
  },
  paramsList: {
    display: "flex",
    flexWrap: "wrap",
    gap: "0.5rem",
  },
  paramItem: {
    display: "flex",
    alignItems: "center",
    gap: "0.25rem",
    padding: "0.25rem 0.5rem",
    backgroundColor: "#f1f5f9",
    borderRadius: "4px",
    fontSize: "0.8125rem",
  },
  paramKey: {
    color: "#64748b",
  },
  paramValue: {
    color: "#0f172a",
    fontWeight: 500,
  },
  clarifyInput: {
    padding: "1rem 1.25rem",
    borderTop: "1px solid #e2e8f0",
  },
  textarea: {
    width: "100%",
    padding: "0.75rem",
    border: "1px solid #e2e8f0",
    borderRadius: "6px",
    fontSize: "0.875rem",
    resize: "vertical",
    fontFamily: "inherit",
  },
  clarifyButtons: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "0.5rem",
    marginTop: "0.75rem",
  },
  actions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "0.5rem",
    padding: "1rem 1.25rem",
    backgroundColor: "#f8fafc",
    borderTop: "1px solid #e2e8f0",
  },
  buttonPrimary: {
    padding: "0.625rem 1.25rem",
    backgroundColor: "#0f172a",
    color: "#fff",
    border: "none",
    borderRadius: "6px",
    fontSize: "0.875rem",
    fontWeight: 500,
    cursor: "pointer",
  },
  buttonSecondary: {
    padding: "0.625rem 1.25rem",
    backgroundColor: "#fff",
    color: "#475569",
    border: "1px solid #e2e8f0",
    borderRadius: "6px",
    fontSize: "0.875rem",
    fontWeight: 500,
    cursor: "pointer",
  },
};
