/**
 * Version History Component
 *
 * Displays the history of configuration changes for a gallery.
 * Allows users to view past versions and restore to any point.
 */

import React, { useState } from "react";
import type { ConfigVersion } from "../builder/types.js";

export interface VersionHistoryProps {
  /** List of versions (newest first) */
  versions: ConfigVersion[];
  /** Currently active version ID */
  currentVersionId: string;
  /** Called when user wants to preview a version */
  onPreview?: (version: ConfigVersion) => void;
  /** Called when user wants to restore to a version */
  onRestore: (version: ConfigVersion) => void;
  /** Whether a restore operation is in progress */
  isRestoring?: boolean;
}

export function VersionHistory({
  versions,
  currentVersionId,
  onPreview,
  onRestore,
  isRestoring = false,
}: VersionHistoryProps) {
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(
    null
  );
  const [expandedVersionId, setExpandedVersionId] = useState<string | null>(
    null
  );

  const handleVersionClick = (version: ConfigVersion) => {
    if (expandedVersionId === version.id) {
      setExpandedVersionId(null);
    } else {
      setExpandedVersionId(version.id);
      if (onPreview) {
        onPreview(version);
      }
    }
  };

  const handleRestore = (version: ConfigVersion) => {
    setSelectedVersionId(version.id);
    onRestore(version);
  };

  const formatTimestamp = (timestamp: string): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const getCategoryIcon = (category?: string): string => {
    switch (category) {
      case "layout":
        return "⊞";
      case "grouping":
        return "⋮⋮";
      case "sorting":
        return "↕";
      case "header":
        return "▬";
      case "download":
        return "↓";
      case "selection":
        return "♥";
      case "brand":
        return "✧";
      default:
        return "•";
    }
  };

  if (versions.length === 0) {
    return (
      <div style={styles.container}>
        <div style={styles.empty}>
          <div style={styles.emptyIcon}>◷</div>
          <p style={styles.emptyText}>No version history yet</p>
          <p style={styles.emptySubtext}>
            Changes you make will appear here
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>Version History</h3>
        <span style={styles.count}>{versions.length} versions</span>
      </div>

      <div style={styles.timeline}>
        {versions.map((version, index) => {
          const isCurrent = version.id === currentVersionId;
          const isExpanded = version.id === expandedVersionId;
          const isSelected = version.id === selectedVersionId;
          const isFirst = index === 0;

          return (
            <div key={version.id} style={styles.versionWrapper}>
              {/* Timeline connector */}
              <div style={styles.timelineTrack}>
                <div
                  style={{
                    ...styles.timelineDot,
                    ...(isCurrent ? styles.timelineDotCurrent : {}),
                  }}
                />
                {index < versions.length - 1 && (
                  <div style={styles.timelineLine} />
                )}
              </div>

              {/* Version card */}
              <div
                style={{
                  ...styles.versionCard,
                  ...(isCurrent ? styles.versionCardCurrent : {}),
                  ...(isExpanded ? styles.versionCardExpanded : {}),
                }}
                onClick={() => handleVersionClick(version)}
              >
                <div style={styles.versionHeader}>
                  <div style={styles.versionMeta}>
                    {version.intent && (
                      <span style={styles.categoryIcon}>
                        {getCategoryIcon(version.intent.category)}
                      </span>
                    )}
                    <span style={styles.versionTime}>
                      {formatTimestamp(version.timestamp)}
                    </span>
                    {isCurrent && (
                      <span style={styles.currentBadge}>Current</span>
                    )}
                    {isFirst && !isCurrent && (
                      <span style={styles.latestBadge}>Latest</span>
                    )}
                  </div>
                </div>

                <div style={styles.versionDescription}>
                  {version.description || version.intent?.interpretation || "Configuration change"}
                </div>

                {version.intent?.rawRequest && (
                  <div style={styles.originalRequest}>
                    "{version.intent.rawRequest}"
                  </div>
                )}

                {/* Expanded details */}
                {isExpanded && (
                  <div style={styles.expandedContent}>
                    {/* Config summary */}
                    <div style={styles.configSummary}>
                      <div style={styles.configLabel}>Configuration:</div>
                      <div style={styles.configItems}>
                        <ConfigItem
                          label="Layout"
                          value={`${version.config.layout.type}, ${version.config.layout.columns} columns`}
                        />
                        {version.config.grouping && (
                          <ConfigItem
                            label="Grouping"
                            value={version.config.grouping.key}
                          />
                        )}
                        {version.config.sort && (
                          <ConfigItem
                            label="Sort"
                            value={`${version.config.sort.key} ${version.config.sort.direction}`}
                          />
                        )}
                        {version.config.selectionUI?.style && (
                          <ConfigItem
                            label="Selection"
                            value={version.config.selectionUI.style}
                          />
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    {!isCurrent && (
                      <div style={styles.actions}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRestore(version);
                          }}
                          disabled={isRestoring}
                          style={{
                            ...styles.restoreButton,
                            ...(isRestoring && isSelected
                              ? styles.restoreButtonLoading
                              : {}),
                          }}
                        >
                          {isRestoring && isSelected
                            ? "Restoring..."
                            : "Restore This Version"}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ConfigItem({ label, value }: { label: string; value: string }) {
  return (
    <div style={styles.configItem}>
      <span style={styles.configItemLabel}>{label}:</span>
      <span style={styles.configItemValue}>{value}</span>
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
    maxWidth: "400px",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "1rem",
    borderBottom: "1px solid #e2e8f0",
    backgroundColor: "#f8fafc",
  },
  title: {
    margin: 0,
    fontSize: "1rem",
    fontWeight: 600,
    color: "#1e293b",
  },
  count: {
    fontSize: "0.75rem",
    color: "#64748b",
    padding: "0.25rem 0.5rem",
    backgroundColor: "#e2e8f0",
    borderRadius: "4px",
  },
  empty: {
    padding: "3rem 1.5rem",
    textAlign: "center",
  },
  emptyIcon: {
    fontSize: "2.5rem",
    color: "#cbd5e1",
    marginBottom: "1rem",
  },
  emptyText: {
    margin: "0 0 0.25rem",
    fontSize: "0.9375rem",
    color: "#475569",
    fontWeight: 500,
  },
  emptySubtext: {
    margin: 0,
    fontSize: "0.8125rem",
    color: "#94a3b8",
  },
  timeline: {
    padding: "1rem",
  },
  versionWrapper: {
    display: "flex",
    gap: "0.75rem",
  },
  timelineTrack: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    width: "20px",
    flexShrink: 0,
  },
  timelineDot: {
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    backgroundColor: "#cbd5e1",
    flexShrink: 0,
    marginTop: "6px",
  },
  timelineDotCurrent: {
    backgroundColor: "#0f172a",
    boxShadow: "0 0 0 3px rgba(15, 23, 42, 0.2)",
  },
  timelineLine: {
    width: "2px",
    flex: 1,
    backgroundColor: "#e2e8f0",
    minHeight: "20px",
  },
  versionCard: {
    flex: 1,
    padding: "0.75rem",
    marginBottom: "0.75rem",
    border: "1px solid #e2e8f0",
    borderRadius: "6px",
    cursor: "pointer",
    transition: "all 0.15s ease",
  },
  versionCardCurrent: {
    borderColor: "#0f172a",
    backgroundColor: "#f8fafc",
  },
  versionCardExpanded: {
    boxShadow: "0 2px 8px rgba(0, 0, 0, 0.08)",
  },
  versionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "0.375rem",
  },
  versionMeta: {
    display: "flex",
    alignItems: "center",
    gap: "0.5rem",
  },
  categoryIcon: {
    fontSize: "0.875rem",
    color: "#64748b",
  },
  versionTime: {
    fontSize: "0.75rem",
    color: "#64748b",
  },
  currentBadge: {
    fontSize: "0.625rem",
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: "0.05em",
    padding: "0.125rem 0.375rem",
    backgroundColor: "#0f172a",
    color: "#fff",
    borderRadius: "3px",
  },
  latestBadge: {
    fontSize: "0.625rem",
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: "0.05em",
    padding: "0.125rem 0.375rem",
    backgroundColor: "#ecfdf5",
    color: "#059669",
    borderRadius: "3px",
  },
  versionDescription: {
    fontSize: "0.875rem",
    color: "#1e293b",
    lineHeight: 1.4,
  },
  originalRequest: {
    fontSize: "0.75rem",
    color: "#64748b",
    fontStyle: "italic",
    marginTop: "0.25rem",
  },
  expandedContent: {
    marginTop: "0.75rem",
    paddingTop: "0.75rem",
    borderTop: "1px solid #e2e8f0",
  },
  configSummary: {
    marginBottom: "0.75rem",
  },
  configLabel: {
    fontSize: "0.6875rem",
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: "0.05em",
    color: "#64748b",
    marginBottom: "0.375rem",
  },
  configItems: {
    display: "flex",
    flexWrap: "wrap",
    gap: "0.375rem",
  },
  configItem: {
    display: "flex",
    alignItems: "center",
    gap: "0.25rem",
    padding: "0.25rem 0.5rem",
    backgroundColor: "#f1f5f9",
    borderRadius: "4px",
    fontSize: "0.75rem",
  },
  configItemLabel: {
    color: "#64748b",
  },
  configItemValue: {
    color: "#0f172a",
    fontWeight: 500,
  },
  actions: {
    display: "flex",
    justifyContent: "flex-end",
  },
  restoreButton: {
    padding: "0.5rem 1rem",
    backgroundColor: "#fff",
    color: "#475569",
    border: "1px solid #e2e8f0",
    borderRadius: "6px",
    fontSize: "0.8125rem",
    fontWeight: 500,
    cursor: "pointer",
    transition: "all 0.15s ease",
  },
  restoreButtonLoading: {
    opacity: 0.7,
    cursor: "not-allowed",
  },
};
