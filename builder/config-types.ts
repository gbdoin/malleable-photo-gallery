/**
 * Layout Config Types
 *
 * TypeScript types matching the LayoutConfigV1 JSON Schema.
 * See: schemas/portal-pack/layout-config/1.0.0.json
 */

/**
 * Layout configuration for photo display.
 */
export interface LayoutConfigV1 {
  /** Photo grid/masonry layout settings (required) */
  layout: {
    type: "grid" | "masonry";
    columns: 2 | 3 | 4 | "auto";
  };

  /** Photo grouping settings */
  grouping?: {
    /** Metadata key to group by (e.g., "event_phase") */
    key: string;
    /** Explicit order of groups */
    order?: string[];
    /** Label for photos without the grouping key */
    unknownGroupLabel?: string;
  };

  /** Photo sorting settings */
  sort?: {
    key: "takenAt" | "id";
    direction: "asc" | "desc";
  };

  /** Selection UI customization */
  selectionUI?: {
    style?: "heart" | "star" | "check";
    label?: string;
    showCount?: boolean;
  };

  /** Header display settings */
  header?: {
    showCover?: boolean;
    showSubtitle?: boolean;
  };

  /** Download CTA settings */
  downloadCTA?: {
    position?: "top" | "bottom" | "hidden";
  };
}

/**
 * Default layout config for new galleries.
 */
export const DEFAULT_LAYOUT_CONFIG: LayoutConfigV1 = {
  layout: {
    type: "grid",
    columns: 3,
  },
  sort: {
    key: "takenAt",
    direction: "asc",
  },
  header: {
    showCover: true,
    showSubtitle: true,
  },
  downloadCTA: {
    position: "bottom",
  },
};

/**
 * Brand presets that apply multiple config changes at once.
 */
export const BRAND_PRESETS: Record<string, Partial<LayoutConfigV1>> = {
  luxury_minimal: {
    layout: { type: "masonry", columns: 3 },
    selectionUI: { style: "heart" },
    header: { showCover: true, showSubtitle: true },
  },
  editorial_bold: {
    layout: { type: "masonry", columns: 2 },
    selectionUI: { style: "star" },
    header: { showCover: true, showSubtitle: false },
  },
  classic: {
    layout: { type: "grid", columns: 4 },
    selectionUI: { style: "check" },
    header: { showCover: false, showSubtitle: true },
  },
};

/**
 * Deep merge two layout configs.
 * The update takes precedence over the base.
 */
export function mergeConfigs(
  base: LayoutConfigV1,
  update: Partial<LayoutConfigV1>
): LayoutConfigV1 {
  return {
    layout: update.layout ?? base.layout,
    grouping: update.grouping !== undefined
      ? update.grouping
      : base.grouping,
    sort: update.sort !== undefined
      ? update.sort
      : base.sort,
    selectionUI: base.selectionUI || update.selectionUI
      ? { ...base.selectionUI, ...update.selectionUI }
      : undefined,
    header: base.header || update.header
      ? { ...base.header, ...update.header }
      : undefined,
    downloadCTA: base.downloadCTA || update.downloadCTA
      ? { ...base.downloadCTA, ...update.downloadCTA }
      : undefined,
  };
}
