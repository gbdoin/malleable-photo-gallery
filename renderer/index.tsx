/**
 * NcUI Tree Renderer
 *
 * Renders an NcUI tree to React components.
 */

import React from "react";
import type { NcNode, ActionRef, PhotoMeta, ThemeTokens, RenderContext } from "./types.js";
import { Page, RenderCtx } from "./components/Page.js";
import { Section } from "./components/Section.js";
import { Stack } from "./components/Stack.js";
import { GalleryHeader } from "./components/GalleryHeader.js";
import { PhotoCollection } from "./components/PhotoCollection.js";
import { PhotoGroup } from "./components/PhotoGroup.js";
import { DownloadBar } from "./components/DownloadBar.js";
import { Notice } from "./components/Notice.js";
import { Lightbox } from "./components/Lightbox.js";
import { PaginationBar } from "./components/PaginationBar.js";

export { RenderContext, RenderCtx };
export type { NcNode, ActionRef, PhotoMeta, ThemeTokens };

export interface RenderNcuiTreeOptions {
  /** The NcUI tree to render */
  tree: NcNode;
  /** Theme tokens for styling */
  theme: ThemeTokens;
  /** Photos available for rendering */
  photos: PhotoMeta[];
  /** Handler for actions */
  onAction?: (action: ActionRef) => void;
}

/**
 * Renders an NcUI tree to a React element.
 */
export function renderNcuiTree({
  tree,
  theme,
  photos,
  onAction = () => {},
}: RenderNcuiTreeOptions): React.ReactElement {
  // Build photo lookup map
  const photoMap = new Map<string, PhotoMeta>();
  for (const photo of photos) {
    photoMap.set(photo.id, photo);
  }

  const context: RenderContext = {
    theme,
    photos: photoMap,
    onAction,
  };

  return (
    <RenderCtx.Provider value={context}>
      {renderNode(tree)}
    </RenderCtx.Provider>
  );
}

/**
 * Renders a single NcUI node.
 */
function renderNode(node: NcNode): React.ReactElement {
  const children = renderChildren(node);

  switch (node.type) {
    case "Page":
      return (
        <Page
          maxWidth={node.props.maxWidth}
          padding={node.props.padding}
        >
          {children}
        </Page>
      );

    case "Section":
      return (
        <Section
          title={node.props.title}
          subtitle={node.props.subtitle}
          padding={node.props.padding}
        >
          {children}
        </Section>
      );

    case "Stack":
      return (
        <Stack
          gap={node.props.gap}
          align={node.props.align}
          width={node.props.width}
        >
          {children}
        </Stack>
      );

    case "GalleryHeader":
      return (
        <GalleryHeader
          title={node.props.title}
          subtitle={node.props.subtitle}
          coverPhotoId={node.props.coverPhotoId}
        />
      );

    case "PhotoCollection":
      return (
        <PhotoCollection
          layout={node.props.layout}
          photoIds={node.props.photoIds}
          tile={node.props.tile}
        />
      );

    case "PhotoGroup":
      return <PhotoGroup label={node.props.label}>{children}</PhotoGroup>;

    case "DownloadBar":
      return (
        <DownloadBar
          visible={node.props.visible}
          canDownload={node.props.canDownload}
          gateReason={node.props.gateReason}
          primaryAction={node.props.primaryAction}
        />
      );

    case "Notice":
      return <Notice tone={node.props.tone} text={node.props.text} />;

    case "Lightbox":
      return <Lightbox enabled={node.props.enabled} />;

    case "PaginationBar":
      return (
        <PaginationBar
          hasMore={node.props.hasMore}
          actionLoadMore={node.props.actionLoadMore}
        />
      );

    // Stub components for types we haven't implemented yet
    case "Row":
    case "Card":
    case "Divider":
    case "Spacer":
    case "Heading":
    case "Text":
    case "Badge":
    case "Button":
    case "IconButton":
    case "Progress":
      return (
        <div className={`ncui-stub ncui-${node.type.toLowerCase()}`}>
          {`[${node.type}]`}
          {children}
        </div>
      );

    default:
      console.warn(`Unknown node type: ${(node as { type: string }).type}`);
      return <div className="ncui-unknown">[Unknown: {(node as { type: string }).type}]</div>;
  }
}

/**
 * Renders children of a node.
 */
function renderChildren(node: NcNode): React.ReactNode {
  if (!("children" in node) || !node.children) {
    return null;
  }

  return node.children.map((child, index) => (
    <React.Fragment key={child.id ?? index}>{renderNode(child)}</React.Fragment>
  ));
}

/**
 * Default theme tokens for development/testing.
 */
export const defaultTheme: ThemeTokens = {
  tokens: {
    "space.1": "0.25rem",
    "space.2": "0.5rem",
    "space.3": "0.75rem",
    "space.4": "1rem",
    "space.5": "1.25rem",
    "space.6": "1.5rem",
    "space.8": "2rem",
    "space.10": "2.5rem",
    "space.12": "3rem",
  },
};
