/**
 * Renderer Types
 *
 * Types used by the NcUI tree renderer components.
 * These are derived from the NcUI contract types.
 */

// Token reference type
export type TokenRef =
  | { token: string }
  | { literal: string | number };

// Download gate reasons
export type DownloadGateReason =
  | "none"
  | "unpaid"
  | "selection_incomplete"
  | "studio_disabled"
  | "link_restricted";

// Action reference types
export type ActionRef =
  | { type: "toggle_select"; selectionSetId: string; photoId: string }
  | { type: "set_rating"; selectionSetId: string; photoId: string; rating: 1 | 2 | 3 | 4 | 5 }
  | { type: "open_lightbox"; photoId: string }
  | { type: "download_all" }
  | { type: "download_selected"; selectionSetId: string }
  | { type: "load_more" };

// Photo variant
export interface PhotoVariant {
  url: string;
  width: number;
  height: number;
  mime: string;
}

// Photo metadata
export interface PhotoMeta {
  id: string;
  takenAt?: string;
  aspectRatio: number;
  variants: {
    thumb: PhotoVariant;
    web: PhotoVariant;
    full?: PhotoVariant;
  };
  metadata?: Record<string, string | number | boolean | null>;
}

// Theme tokens
export interface ThemeTokens {
  tokens: Record<string, string | number>;
}

// Layout config
export interface PhotoCollectionLayout {
  type: "grid" | "masonry";
  columns: 2 | 3 | 4 | "auto";
}

// NcUI Node types
export type NcNodeType =
  | "Page"
  | "Section"
  | "Stack"
  | "Row"
  | "Card"
  | "Divider"
  | "Spacer"
  | "Heading"
  | "Text"
  | "Badge"
  | "Button"
  | "IconButton"
  | "Notice"
  | "Progress"
  | "GalleryHeader"
  | "PhotoCollection"
  | "PhotoGroup"
  | "PaginationBar"
  | "Lightbox"
  | "DownloadBar";

// Base node interface
interface NcBaseNode<TType extends NcNodeType, TProps> {
  id?: string;
  type: TType;
  props: TProps;
  children?: NcNode[];
}

// Individual node types
export type PageNode = NcBaseNode<"Page", {
  maxWidth?: "sm" | "md" | "lg" | "xl";
  padding?: TokenRef;
}>;

export type SectionNode = NcBaseNode<"Section", {
  title?: string;
  subtitle?: string;
  padding?: TokenRef;
}>;

export type StackNode = NcBaseNode<"Stack", {
  gap?: TokenRef;
  align?: "start" | "center" | "end";
  width?: "full" | "auto";
}>;

export type RowNode = NcBaseNode<"Row", {
  gap?: TokenRef;
  align?: "start" | "center" | "end";
  justify?: "start" | "between" | "end";
  wrap?: boolean;
}>;

export type CardNode = NcBaseNode<"Card", {
  padding?: TokenRef;
  variant?: "surface" | "outline";
}>;

export type DividerNode = NcBaseNode<"Divider", Record<string, never>>;

export type SpacerNode = NcBaseNode<"Spacer", {
  size: TokenRef;
}>;

export type HeadingNode = NcBaseNode<"Heading", {
  level: 1 | 2 | 3;
  text: string;
}>;

export type TextNode = NcBaseNode<"Text", {
  text: string;
  tone?: "primary" | "muted" | "danger";
  size?: "sm" | "md" | "lg";
}>;

export type BadgeNode = NcBaseNode<"Badge", {
  text: string;
  tone?: "neutral" | "success" | "warning";
}>;

export type ButtonNode = NcBaseNode<"Button", {
  label: string;
  action: ActionRef;
  variant?: "primary" | "secondary" | "ghost";
  disabled?: boolean;
}>;

export type IconButtonNode = NcBaseNode<"IconButton", {
  icon: string;
  label?: string;
  action: ActionRef;
  disabled?: boolean;
}>;

export type NoticeNode = NcBaseNode<"Notice", {
  tone: "info" | "warning" | "danger";
  text: string;
}>;

export type ProgressNode = NcBaseNode<"Progress", {
  current: number;
  total?: number;
  label?: string;
}>;

export type GalleryHeaderNode = NcBaseNode<"GalleryHeader", {
  title: string;
  subtitle?: string;
  coverPhotoId?: string;
}>;

export type PhotoCollectionNode = NcBaseNode<"PhotoCollection", {
  layout: PhotoCollectionLayout;
  photoIds: string[];
  tile: {
    showCaption?: boolean;
    showSelection?: boolean;
  };
}>;

export type PhotoGroupNode = NcBaseNode<"PhotoGroup", {
  label: string;
}>;

export type PaginationBarNode = NcBaseNode<"PaginationBar", {
  hasMore: boolean;
  actionLoadMore?: ActionRef;
}>;

export type LightboxNode = NcBaseNode<"Lightbox", {
  enabled: boolean;
}>;

export type DownloadBarNode = NcBaseNode<"DownloadBar", {
  visible: boolean;
  canDownload: boolean;
  gateReason?: DownloadGateReason;
  primaryAction?: ActionRef;
}>;

// Union of all node types
export type NcNode =
  | PageNode
  | SectionNode
  | StackNode
  | RowNode
  | CardNode
  | DividerNode
  | SpacerNode
  | HeadingNode
  | TextNode
  | BadgeNode
  | ButtonNode
  | IconButtonNode
  | NoticeNode
  | ProgressNode
  | GalleryHeaderNode
  | PhotoCollectionNode
  | PhotoGroupNode
  | PaginationBarNode
  | LightboxNode
  | DownloadBarNode;

/**
 * Context passed to all renderer components.
 */
export interface RenderContext {
  /** Theme tokens for styling */
  theme: ThemeTokens;
  /** Photos available for rendering (id -> metadata) */
  photos: Map<string, PhotoMeta>;
  /** Handler for actions */
  onAction: (action: ActionRef) => void;
}

/**
 * Resolves a token reference to a CSS value.
 */
export function resolveToken(
  ref: TokenRef | undefined,
  tokens: Record<string, string | number>
): string | undefined {
  if (!ref) return undefined;

  if ("token" in ref) {
    const value = tokens[ref.token];
    return value !== undefined ? String(value) : undefined;
  }

  if ("literal" in ref) {
    return String(ref.literal);
  }

  return undefined;
}
