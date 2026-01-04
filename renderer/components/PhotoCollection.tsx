/**
 * PhotoCollection Component
 *
 * Displays a grid or masonry layout of photos.
 */

import React from "react";
import type { ActionRef } from "../types.js";
import { useRenderContext } from "./Page.js";

export interface PhotoCollectionLayout {
  type: "grid" | "masonry";
  columns: 2 | 3 | 4 | "auto";
}

export interface PhotoCollectionProps {
  layout: PhotoCollectionLayout;
  photoIds: string[];
  tile: {
    showCaption?: boolean;
    showSelection?: boolean;
  };
}

export function PhotoCollection({ layout, photoIds, tile }: PhotoCollectionProps) {
  const ctx = useRenderContext();

  // Determine column count
  const columnCount = layout.columns === "auto" ? 3 : layout.columns;

  // Grid styles
  const gridStyle: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: `repeat(${columnCount}, 1fr)`,
    gap: "0.75rem",
  };

  // Masonry requires different approach - for MVP we'll use a simple column-based layout
  const masonryStyle: React.CSSProperties = {
    columnCount: columnCount,
    columnGap: "0.75rem",
  };

  const containerStyle = layout.type === "masonry" ? masonryStyle : gridStyle;

  return (
    <div
      className={`ncui-photo-collection ncui-photo-collection-${layout.type}`}
      style={containerStyle}
    >
      {photoIds.map((photoId) => {
        const photo = ctx.photos.get(photoId);
        if (!photo) {
          console.warn(`Photo not found: ${photoId}`);
          return null;
        }

        return (
          <PhotoTile
            key={photoId}
            photo={photo}
            showSelection={tile.showSelection}
            layoutType={layout.type}
            onAction={ctx.onAction}
          />
        );
      })}
    </div>
  );
}

interface PhotoTileProps {
  photo: {
    id: string;
    aspectRatio: number;
    variants: {
      thumb: { url: string; width: number; height: number };
      web: { url: string; width: number; height: number };
    };
  };
  showSelection?: boolean;
  layoutType: "grid" | "masonry";
  onAction: (action: ActionRef) => void;
}

function PhotoTile({ photo, showSelection, layoutType, onAction }: PhotoTileProps) {
  const handleClick = () => {
    onAction({ type: "open_lightbox", photoId: photo.id });
  };

  const handleSelect = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAction({
      type: "toggle_select",
      photoId: photo.id,
      selectionSetId: "favorites",
    });
  };

  // For grid layout, use fixed aspect ratio
  // For masonry, let the image determine height
  const tileStyle: React.CSSProperties =
    layoutType === "grid"
      ? {
          position: "relative",
          paddingTop: `${(1 / photo.aspectRatio) * 100}%`,
          overflow: "hidden",
          borderRadius: "4px",
          cursor: "pointer",
        }
      : {
          position: "relative",
          marginBottom: "0.75rem",
          breakInside: "avoid",
          borderRadius: "4px",
          overflow: "hidden",
          cursor: "pointer",
        };

  const imgStyle: React.CSSProperties =
    layoutType === "grid"
      ? {
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
        }
      : {
          width: "100%",
          display: "block",
        };

  return (
    <div
      className="ncui-photo-tile"
      style={tileStyle}
      onClick={handleClick}
      role="button"
      tabIndex={0}
    >
      <img
        src={photo.variants.thumb.url}
        alt=""
        loading="lazy"
        style={imgStyle}
      />
      {showSelection && (
        <button
          className="ncui-photo-select-btn"
          onClick={handleSelect}
          style={{
            position: "absolute",
            top: "8px",
            right: "8px",
            width: "32px",
            height: "32px",
            borderRadius: "50%",
            border: "2px solid white",
            backgroundColor: "rgba(0,0,0,0.3)",
            color: "white",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "16px",
          }}
          aria-label="Select photo"
        >
          ♡
        </button>
      )}
    </div>
  );
}
