/**
 * Preview Comparison Component
 *
 * Shows before/after views of gallery configuration changes.
 * Supports side-by-side and toggle view modes.
 */

import React, { useState } from "react";
import type { LayoutConfigV1 } from "../builder/config-types.js";

export type ComparisonMode = "side-by-side" | "toggle" | "overlay";

export interface ComparisonProps {
  /** Config before the change */
  configBefore: LayoutConfigV1;
  /** Config after the change */
  configAfter: LayoutConfigV1;
  /** Render function for gallery preview */
  renderPreview: (config: LayoutConfigV1) => React.ReactNode;
  /** Initial comparison mode */
  initialMode?: ComparisonMode;
  /** Description of the change */
  changeDescription?: string;
}

export function Comparison({
  configBefore,
  configAfter,
  renderPreview,
  initialMode = "side-by-side",
  changeDescription,
}: ComparisonProps) {
  const [mode, setMode] = useState<ComparisonMode>(initialMode);
  const [showAfter, setShowAfter] = useState(true);

  return (
    <div className="ncui-comparison" style={styles.container}>
      {/* Header with mode toggle */}
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <h3 style={styles.title}>Preview Changes</h3>
          {changeDescription && (
            <p style={styles.description}>{changeDescription}</p>
          )}
        </div>
        <div style={styles.modeButtons}>
          <button
            onClick={() => setMode("side-by-side")}
            style={{
              ...styles.modeButton,
              ...(mode === "side-by-side" ? styles.modeButtonActive : {}),
            }}
          >
            Side by Side
          </button>
          <button
            onClick={() => setMode("toggle")}
            style={{
              ...styles.modeButton,
              ...(mode === "toggle" ? styles.modeButtonActive : {}),
            }}
          >
            Toggle
          </button>
          <button
            onClick={() => setMode("overlay")}
            style={{
              ...styles.modeButton,
              ...(mode === "overlay" ? styles.modeButtonActive : {}),
            }}
          >
            Overlay
          </button>
        </div>
      </div>

      {/* Comparison views */}
      {mode === "side-by-side" && (
        <SideBySideView
          configBefore={configBefore}
          configAfter={configAfter}
          renderPreview={renderPreview}
        />
      )}

      {mode === "toggle" && (
        <ToggleView
          configBefore={configBefore}
          configAfter={configAfter}
          renderPreview={renderPreview}
          showAfter={showAfter}
          onToggle={() => setShowAfter(!showAfter)}
        />
      )}

      {mode === "overlay" && (
        <OverlayView
          configBefore={configBefore}
          configAfter={configAfter}
          renderPreview={renderPreview}
        />
      )}

      {/* Config diff */}
      <ConfigDiff configBefore={configBefore} configAfter={configAfter} />
    </div>
  );
}

/**
 * Side-by-side comparison view.
 */
function SideBySideView({
  configBefore,
  configAfter,
  renderPreview,
}: {
  configBefore: LayoutConfigV1;
  configAfter: LayoutConfigV1;
  renderPreview: (config: LayoutConfigV1) => React.ReactNode;
}) {
  return (
    <div style={styles.sideBySide}>
      <div style={styles.panel}>
        <div style={styles.panelLabel}>Before</div>
        <div style={styles.panelContent}>{renderPreview(configBefore)}</div>
      </div>
      <div style={styles.divider} />
      <div style={styles.panel}>
        <div style={{ ...styles.panelLabel, ...styles.panelLabelAfter }}>
          After
        </div>
        <div style={styles.panelContent}>{renderPreview(configAfter)}</div>
      </div>
    </div>
  );
}

/**
 * Toggle view - switch between before/after.
 */
function ToggleView({
  configBefore,
  configAfter,
  renderPreview,
  showAfter,
  onToggle,
}: {
  configBefore: LayoutConfigV1;
  configAfter: LayoutConfigV1;
  renderPreview: (config: LayoutConfigV1) => React.ReactNode;
  showAfter: boolean;
  onToggle: () => void;
}) {
  return (
    <div style={styles.toggleContainer}>
      <div style={styles.toggleHeader}>
        <button onClick={onToggle} style={styles.toggleButton}>
          {showAfter ? "Showing: After" : "Showing: Before"}
          <span style={styles.toggleHint}> (click to toggle)</span>
        </button>
      </div>
      <div style={styles.toggleContent}>
        {renderPreview(showAfter ? configAfter : configBefore)}
      </div>
    </div>
  );
}

/**
 * Overlay view with slider.
 */
function OverlayView({
  configBefore,
  configAfter,
  renderPreview,
}: {
  configBefore: LayoutConfigV1;
  configAfter: LayoutConfigV1;
  renderPreview: (config: LayoutConfigV1) => React.ReactNode;
}) {
  const [sliderPosition, setSliderPosition] = useState(50);

  return (
    <div style={styles.overlayContainer}>
      <div style={styles.overlayWrapper}>
        {/* Before layer (full width, behind) */}
        <div style={styles.overlayLayer}>{renderPreview(configBefore)}</div>

        {/* After layer (clipped by slider) */}
        <div
          style={{
            ...styles.overlayLayer,
            ...styles.overlayLayerAfter,
            clipPath: `inset(0 ${100 - sliderPosition}% 0 0)`,
          }}
        >
          {renderPreview(configAfter)}
        </div>

        {/* Slider line */}
        <div
          style={{
            ...styles.sliderLine,
            left: `${sliderPosition}%`,
          }}
        >
          <div style={styles.sliderHandle} />
        </div>
      </div>

      {/* Slider control */}
      <div style={styles.sliderControl}>
        <span>Before</span>
        <input
          type="range"
          min="0"
          max="100"
          value={sliderPosition}
          onChange={(e) => setSliderPosition(Number(e.target.value))}
          style={styles.slider}
        />
        <span>After</span>
      </div>
    </div>
  );
}

/**
 * Shows what changed between configs.
 */
function ConfigDiff({
  configBefore,
  configAfter,
}: {
  configBefore: LayoutConfigV1;
  configAfter: LayoutConfigV1;
}) {
  const changes: Array<{ field: string; before: string; after: string }> = [];

  // Layout changes
  if (configBefore.layout.type !== configAfter.layout.type) {
    changes.push({
      field: "Layout Type",
      before: configBefore.layout.type,
      after: configAfter.layout.type,
    });
  }
  if (configBefore.layout.columns !== configAfter.layout.columns) {
    changes.push({
      field: "Columns",
      before: String(configBefore.layout.columns),
      after: String(configAfter.layout.columns),
    });
  }

  // Grouping changes
  if (configBefore.grouping?.key !== configAfter.grouping?.key) {
    changes.push({
      field: "Group By",
      before: configBefore.grouping?.key ?? "none",
      after: configAfter.grouping?.key ?? "none",
    });
  }

  // Sort changes
  if (
    configBefore.sort?.key !== configAfter.sort?.key ||
    configBefore.sort?.direction !== configAfter.sort?.direction
  ) {
    changes.push({
      field: "Sort",
      before: configBefore.sort
        ? `${configBefore.sort.key} ${configBefore.sort.direction}`
        : "default",
      after: configAfter.sort
        ? `${configAfter.sort.key} ${configAfter.sort.direction}`
        : "default",
    });
  }

  // Header changes
  if (configBefore.header?.showCover !== configAfter.header?.showCover) {
    changes.push({
      field: "Cover Photo",
      before: configBefore.header?.showCover ? "visible" : "hidden",
      after: configAfter.header?.showCover ? "visible" : "hidden",
    });
  }

  // Selection UI changes
  if (configBefore.selectionUI?.style !== configAfter.selectionUI?.style) {
    changes.push({
      field: "Selection Style",
      before: configBefore.selectionUI?.style ?? "default",
      after: configAfter.selectionUI?.style ?? "default",
    });
  }

  // Download CTA changes
  if (configBefore.downloadCTA?.position !== configAfter.downloadCTA?.position) {
    changes.push({
      field: "Download Button",
      before: configBefore.downloadCTA?.position ?? "bottom",
      after: configAfter.downloadCTA?.position ?? "bottom",
    });
  }

  if (changes.length === 0) {
    return null;
  }

  return (
    <div style={styles.diffContainer}>
      <h4 style={styles.diffTitle}>What's Changing</h4>
      <table style={styles.diffTable}>
        <thead>
          <tr>
            <th style={styles.diffHeader}>Setting</th>
            <th style={styles.diffHeader}>Before</th>
            <th style={styles.diffHeader}>After</th>
          </tr>
        </thead>
        <tbody>
          {changes.map((change, i) => (
            <tr key={i}>
              <td style={styles.diffCell}>{change.field}</td>
              <td style={{ ...styles.diffCell, ...styles.diffBefore }}>
                {change.before}
              </td>
              <td style={{ ...styles.diffCell, ...styles.diffAfter }}>
                {change.after}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    fontFamily: "system-ui, sans-serif",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
    overflow: "hidden",
    backgroundColor: "#fff",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "1rem",
    borderBottom: "1px solid #e2e8f0",
    backgroundColor: "#f8fafc",
  },
  headerLeft: {
    flex: 1,
  },
  title: {
    margin: 0,
    fontSize: "1.125rem",
    fontWeight: 600,
    color: "#1e293b",
  },
  description: {
    margin: "0.25rem 0 0",
    fontSize: "0.875rem",
    color: "#64748b",
  },
  modeButtons: {
    display: "flex",
    gap: "0.5rem",
  },
  modeButton: {
    padding: "0.5rem 1rem",
    border: "1px solid #e2e8f0",
    borderRadius: "6px",
    backgroundColor: "#fff",
    cursor: "pointer",
    fontSize: "0.875rem",
    color: "#475569",
  },
  modeButtonActive: {
    backgroundColor: "#0f172a",
    borderColor: "#0f172a",
    color: "#fff",
  },
  sideBySide: {
    display: "flex",
    minHeight: "400px",
  },
  panel: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
  },
  panelLabel: {
    padding: "0.5rem 1rem",
    backgroundColor: "#f1f5f9",
    fontSize: "0.75rem",
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: "0.05em",
    color: "#64748b",
  },
  panelLabelAfter: {
    backgroundColor: "#ecfdf5",
    color: "#059669",
  },
  panelContent: {
    flex: 1,
    overflow: "auto",
    padding: "1rem",
  },
  divider: {
    width: "1px",
    backgroundColor: "#e2e8f0",
  },
  toggleContainer: {
    minHeight: "400px",
  },
  toggleHeader: {
    padding: "0.5rem 1rem",
    backgroundColor: "#f8fafc",
    borderBottom: "1px solid #e2e8f0",
  },
  toggleButton: {
    padding: "0.5rem 1rem",
    border: "1px solid #e2e8f0",
    borderRadius: "6px",
    backgroundColor: "#fff",
    cursor: "pointer",
    fontSize: "0.875rem",
    fontWeight: 500,
  },
  toggleHint: {
    color: "#94a3b8",
    fontWeight: 400,
  },
  toggleContent: {
    padding: "1rem",
  },
  overlayContainer: {
    minHeight: "400px",
  },
  overlayWrapper: {
    position: "relative",
    height: "400px",
    overflow: "hidden",
  },
  overlayLayer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    padding: "1rem",
    overflow: "auto",
  },
  overlayLayerAfter: {
    backgroundColor: "#fff",
  },
  sliderLine: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: "2px",
    backgroundColor: "#0f172a",
    transform: "translateX(-50%)",
  },
  sliderHandle: {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    width: "40px",
    height: "40px",
    borderRadius: "50%",
    backgroundColor: "#0f172a",
    border: "3px solid #fff",
    boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
  },
  sliderControl: {
    display: "flex",
    alignItems: "center",
    gap: "1rem",
    padding: "1rem",
    borderTop: "1px solid #e2e8f0",
    backgroundColor: "#f8fafc",
  },
  slider: {
    flex: 1,
  },
  diffContainer: {
    padding: "1rem",
    borderTop: "1px solid #e2e8f0",
    backgroundColor: "#f8fafc",
  },
  diffTitle: {
    margin: "0 0 0.75rem",
    fontSize: "0.875rem",
    fontWeight: 600,
    color: "#475569",
  },
  diffTable: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: "0.875rem",
  },
  diffHeader: {
    textAlign: "left",
    padding: "0.5rem",
    borderBottom: "1px solid #e2e8f0",
    color: "#64748b",
    fontWeight: 500,
  },
  diffCell: {
    padding: "0.5rem",
    borderBottom: "1px solid #e2e8f0",
  },
  diffBefore: {
    color: "#dc2626",
    textDecoration: "line-through",
  },
  diffAfter: {
    color: "#059669",
    fontWeight: 500,
  },
};
