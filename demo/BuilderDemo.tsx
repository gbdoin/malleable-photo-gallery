/**
 * Builder Demo Page
 *
 * Demonstrates the full malleable software flow:
 * 1. User makes natural language request
 * 2. System shows extracted intent for confirmation
 * 3. User confirms or clarifies
 * 4. System shows before/after preview
 * 5. User approves and changes are applied
 * 6. Version history allows restore
 */

import React, { useState, useCallback } from "react";
import { IntentPanel } from "../preview/IntentPanel.js";
import { Comparison } from "../preview/Comparison.js";
import { VersionHistory } from "../preview/VersionHistory.js";
import {
  processModification,
  createMockLLMClient,
  DEFAULT_LAYOUT_CONFIG,
  createInitialVersion,
  getVersionHistory,
  getCurrentVersion,
  restoreVersion,
  clearVersionStore,
  applyChangePlan,
  type LayoutConfigV1,
} from "../builder/index.js";
import type { IntentV1, ChangePlan, ConfigVersion } from "../builder/types.js";

type DemoState =
  | "idle"
  | "processing"
  | "confirming"
  | "previewing"
  | "applying"
  | "done"
  | "error";

interface DemoData {
  intent?: IntentV1;
  plan?: ChangePlan;
  configBefore?: LayoutConfigV1;
  configAfter?: LayoutConfigV1;
  error?: string;
}

const GALLERY_ID = "demo-gallery";
const SESSION_ID = "demo-session";

export function BuilderDemo() {
  const [state, setState] = useState<DemoState>("idle");
  const [data, setData] = useState<DemoData>({});
  const [request, setRequest] = useState("");
  const [currentConfig, setCurrentConfig] =
    useState<LayoutConfigV1>(DEFAULT_LAYOUT_CONFIG);
  const [versions, setVersions] = useState<ConfigVersion[]>([]);
  const [currentVersionId, setCurrentVersionId] = useState<string>("");

  // Initialize on first render
  React.useEffect(() => {
    clearVersionStore();
    const initial = createInitialVersion(GALLERY_ID, DEFAULT_LAYOUT_CONFIG);
    setVersions([initial]);
    setCurrentVersionId(initial.id);
  }, []);

  const extractorConfig = {
    client: createMockLLMClient(),
    modelId: "mock-claude",
    confidenceThreshold: 0.8,
  };

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!request.trim()) return;

      setState("processing");
      setData({});

      try {
        const result = await processModification({
          request: request.trim(),
          currentConfig,
          galleryId: GALLERY_ID,
          sessionId: SESSION_ID,
          extractorConfig,
          workflowStage: "preview",
          autoApply: false, // Always preview first
        });

        if (result.clarifyingQuestion) {
          setData({
            intent: result.intent,
            error: result.clarifyingQuestion,
          });
          setState("confirming");
          return;
        }

        if (!result.success || result.intent.expressibility === "UNMET") {
          setData({
            intent: result.intent,
            error: result.error || result.intent.unmetReason,
          });
          setState("confirming");
          return;
        }

        // Have a valid plan - show for confirmation
        setData({
          intent: result.intent,
          plan: result.plan,
          configBefore: currentConfig,
        });
        setState("confirming");
      } catch (err) {
        setData({ error: String(err) });
        setState("error");
      }
    },
    [request, currentConfig, extractorConfig]
  );

  const handleConfirm = useCallback(async () => {
    if (!data.plan) return;

    setState("previewing");

    // Apply the plan
    const applyResult = applyChangePlan(data.plan, currentConfig, GALLERY_ID);

    if (!applyResult.success || !applyResult.newVersion) {
      setData((prev) => ({ ...prev, error: applyResult.error }));
      setState("error");
      return;
    }

    const newConfig = applyResult.newVersion.config;
    setData((prev) => ({
      ...prev,
      configAfter: newConfig,
    }));

    // Update state
    setCurrentConfig(newConfig);
    setVersions(getVersionHistory(GALLERY_ID));
    setCurrentVersionId(applyResult.newVersion.id);
    setState("done");
    setRequest("");
  }, [data.plan, currentConfig]);

  const handleReject = useCallback(() => {
    setState("idle");
    setData({});
  }, []);

  const handleClarify = useCallback(
    async (clarification: string) => {
      // Re-process with clarification appended
      const newRequest = `${request}. ${clarification}`;
      setRequest(newRequest);
      setState("processing");

      try {
        const result = await processModification({
          request: newRequest,
          currentConfig,
          galleryId: GALLERY_ID,
          sessionId: SESSION_ID,
          extractorConfig,
          workflowStage: "preview",
          autoApply: false,
        });

        if (!result.success) {
          setData({
            intent: result.intent,
            error: result.error,
          });
          setState("confirming");
          return;
        }

        setData({
          intent: result.intent,
          plan: result.plan,
          configBefore: currentConfig,
        });
        setState("confirming");
      } catch (err) {
        setData({ error: String(err) });
        setState("error");
      }
    },
    [request, currentConfig, extractorConfig]
  );

  const handleRestore = useCallback((version: ConfigVersion) => {
    setState("applying");

    const result = restoreVersion(GALLERY_ID, version.id);

    if (result.success && result.newVersion) {
      setCurrentConfig(result.newVersion.config);
      setVersions(getVersionHistory(GALLERY_ID));
      setCurrentVersionId(result.newVersion.id);
    }

    setState("idle");
    setData({});
  }, []);

  const handleReset = useCallback(() => {
    setState("idle");
    setData({});
  }, []);

  // Simple gallery preview renderer
  const renderGalleryPreview = (config: LayoutConfigV1) => (
    <div style={previewStyles.gallery}>
      <div style={previewStyles.galleryHeader}>
        <div style={previewStyles.galleryTitle}>Sample Gallery</div>
        {config.header?.showSubtitle && (
          <div style={previewStyles.gallerySubtitle}>Wedding Photos</div>
        )}
      </div>

      {config.grouping?.key && (
        <div style={previewStyles.groupLabel}>
          Grouped by: {config.grouping.key}
        </div>
      )}

      <div
        style={{
          ...previewStyles.photoGrid,
          gridTemplateColumns: `repeat(${config.layout.columns === "auto" ? 3 : config.layout.columns}, 1fr)`,
        }}
      >
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            style={{
              ...previewStyles.photoCard,
              ...(config.layout.type === "masonry" && i % 2 === 0
                ? previewStyles.photoCardTall
                : {}),
            }}
          >
            <div style={previewStyles.photoPlaceholder}>
              {config.selectionUI?.style === "heart" && (
                <span style={previewStyles.selectionIcon}>♥</span>
              )}
              {config.selectionUI?.style === "star" && (
                <span style={previewStyles.selectionIcon}>★</span>
              )}
              {config.selectionUI?.style === "check" && (
                <span style={previewStyles.selectionIcon}>✓</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {config.downloadCTA?.position !== "hidden" && (
        <div
          style={{
            ...previewStyles.downloadBar,
            ...(config.downloadCTA?.position === "top"
              ? { order: -1, marginBottom: "1rem", marginTop: 0 }
              : {}),
          }}
        >
          Download Selected (0)
        </div>
      )}
    </div>
  );

  return (
    <div style={styles.container}>
      <div style={styles.main}>
        {/* Header */}
        <header style={styles.header}>
          <h1 style={styles.title}>Malleable Gallery Builder</h1>
          <p style={styles.subtitle}>
            Customize your gallery using natural language
          </p>
        </header>

        {/* Current gallery preview */}
        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>Current Gallery</h2>
          <div style={styles.currentPreview}>
            {renderGalleryPreview(currentConfig)}
          </div>
        </section>

        {/* Request input */}
        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>Make a Change</h2>
          <form onSubmit={handleSubmit} style={styles.form}>
            <input
              type="text"
              value={request}
              onChange={(e) => setRequest(e.target.value)}
              placeholder='Try: "Make it masonry with 4 columns" or "Group by ceremony and reception"'
              style={styles.input}
              disabled={state !== "idle" && state !== "done"}
            />
            <button
              type="submit"
              disabled={
                !request.trim() || (state !== "idle" && state !== "done")
              }
              style={{
                ...styles.submitButton,
                opacity:
                  request.trim() && (state === "idle" || state === "done")
                    ? 1
                    : 0.5,
              }}
            >
              {state === "processing" ? "Processing..." : "Apply Change"}
            </button>
          </form>

          {/* Example requests */}
          <div style={styles.examples}>
            <span style={styles.examplesLabel}>Try:</span>
            {[
              "Make it masonry",
              "Use 4 columns",
              "Group by ceremony and reception",
              "Apply luxury styling",
              "Hide the download button",
            ].map((example) => (
              <button
                key={example}
                onClick={() => setRequest(example)}
                style={styles.exampleButton}
                disabled={state !== "idle" && state !== "done"}
              >
                {example}
              </button>
            ))}
          </div>
        </section>

        {/* Intent confirmation */}
        {state === "confirming" && data.intent && (
          <section style={styles.section}>
            <IntentPanel
              intent={data.intent}
              plan={data.plan}
              onConfirm={handleConfirm}
              onReject={handleReject}
              onClarify={handleClarify}
            />
          </section>
        )}

        {/* Comparison view */}
        {(state === "previewing" || state === "done") &&
          data.configBefore &&
          data.configAfter && (
            <section style={styles.section}>
              <Comparison
                configBefore={data.configBefore}
                configAfter={data.configAfter}
                renderPreview={renderGalleryPreview}
                changeDescription={data.intent?.interpretation}
              />

              {state === "done" && (
                <div style={styles.doneActions}>
                  <button onClick={handleReset} style={styles.doneButton}>
                    Make Another Change
                  </button>
                </div>
              )}
            </section>
          )}

        {/* Error state */}
        {state === "error" && (
          <section style={styles.section}>
            <div style={styles.error}>
              <div style={styles.errorIcon}>!</div>
              <div style={styles.errorText}>
                <strong>Something went wrong</strong>
                <p>{data.error || "Unknown error"}</p>
              </div>
              <button onClick={handleReset} style={styles.errorButton}>
                Try Again
              </button>
            </div>
          </section>
        )}
      </div>

      {/* Sidebar - Version History */}
      <aside style={styles.sidebar}>
        <VersionHistory
          versions={versions}
          currentVersionId={currentVersionId}
          onRestore={handleRestore}
          isRestoring={state === "applying"}
        />
      </aside>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: "flex",
    minHeight: "100vh",
    fontFamily: "system-ui, sans-serif",
    backgroundColor: "#f8fafc",
  },
  main: {
    flex: 1,
    padding: "2rem",
    maxWidth: "800px",
  },
  sidebar: {
    width: "420px",
    borderLeft: "1px solid #e2e8f0",
    backgroundColor: "#fff",
    padding: "1.5rem",
    overflowY: "auto",
  },
  header: {
    marginBottom: "2rem",
  },
  title: {
    margin: "0 0 0.5rem",
    fontSize: "1.75rem",
    fontWeight: 700,
    color: "#0f172a",
  },
  subtitle: {
    margin: 0,
    fontSize: "1rem",
    color: "#64748b",
  },
  section: {
    marginBottom: "2rem",
  },
  sectionTitle: {
    margin: "0 0 1rem",
    fontSize: "1rem",
    fontWeight: 600,
    color: "#475569",
  },
  currentPreview: {
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
    overflow: "hidden",
    backgroundColor: "#fff",
  },
  form: {
    display: "flex",
    gap: "0.75rem",
  },
  input: {
    flex: 1,
    padding: "0.75rem 1rem",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
    fontSize: "0.9375rem",
    outline: "none",
  },
  submitButton: {
    padding: "0.75rem 1.5rem",
    backgroundColor: "#0f172a",
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    fontSize: "0.9375rem",
    fontWeight: 500,
    cursor: "pointer",
    whiteSpace: "nowrap",
  },
  examples: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "0.5rem",
    marginTop: "0.75rem",
  },
  examplesLabel: {
    fontSize: "0.8125rem",
    color: "#64748b",
  },
  exampleButton: {
    padding: "0.375rem 0.75rem",
    backgroundColor: "#f1f5f9",
    color: "#475569",
    border: "none",
    borderRadius: "4px",
    fontSize: "0.8125rem",
    cursor: "pointer",
  },
  doneActions: {
    display: "flex",
    justifyContent: "center",
    marginTop: "1.5rem",
  },
  doneButton: {
    padding: "0.75rem 1.5rem",
    backgroundColor: "#0f172a",
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    fontSize: "0.9375rem",
    fontWeight: 500,
    cursor: "pointer",
  },
  error: {
    display: "flex",
    alignItems: "flex-start",
    gap: "1rem",
    padding: "1.5rem",
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
    borderRadius: "8px",
  },
  errorIcon: {
    width: "32px",
    height: "32px",
    borderRadius: "50%",
    backgroundColor: "#ef4444",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 700,
    flexShrink: 0,
  },
  errorText: {
    flex: 1,
    color: "#991b1b",
  },
  errorButton: {
    padding: "0.5rem 1rem",
    backgroundColor: "#fff",
    color: "#991b1b",
    border: "1px solid #fecaca",
    borderRadius: "6px",
    fontSize: "0.875rem",
    cursor: "pointer",
    flexShrink: 0,
  },
};

const previewStyles: Record<string, React.CSSProperties> = {
  gallery: {
    padding: "1.5rem",
  },
  galleryHeader: {
    marginBottom: "1rem",
  },
  galleryTitle: {
    fontSize: "1.25rem",
    fontWeight: 600,
    color: "#0f172a",
  },
  gallerySubtitle: {
    fontSize: "0.875rem",
    color: "#64748b",
  },
  groupLabel: {
    fontSize: "0.75rem",
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: "0.05em",
    color: "#64748b",
    marginBottom: "0.75rem",
    padding: "0.5rem 0",
    borderBottom: "1px solid #e2e8f0",
  },
  photoGrid: {
    display: "grid",
    gap: "0.75rem",
  },
  photoCard: {
    aspectRatio: "4/3",
    borderRadius: "6px",
    overflow: "hidden",
  },
  photoCardTall: {
    aspectRatio: "3/4",
  },
  photoPlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: "#e2e8f0",
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "flex-end",
    padding: "0.5rem",
  },
  selectionIcon: {
    fontSize: "1rem",
    color: "#fff",
    textShadow: "0 1px 2px rgba(0,0,0,0.3)",
  },
  downloadBar: {
    marginTop: "1rem",
    padding: "0.75rem 1rem",
    backgroundColor: "#0f172a",
    color: "#fff",
    borderRadius: "6px",
    textAlign: "center",
    fontSize: "0.875rem",
    fontWeight: 500,
  },
};

export default BuilderDemo;
