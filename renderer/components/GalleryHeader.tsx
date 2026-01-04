/**
 * GalleryHeader Component
 *
 * Displays gallery title, subtitle, and optional cover photo.
 */

import React from "react";
import { useRenderContext } from "./Page.js";

export interface GalleryHeaderProps {
  title: string;
  subtitle?: string;
  coverPhotoId?: string;
}

export function GalleryHeader({ title, subtitle, coverPhotoId }: GalleryHeaderProps) {
  const ctx = useRenderContext();
  const coverPhoto = coverPhotoId ? ctx.photos.get(coverPhotoId) : undefined;

  return (
    <header className="ncui-gallery-header">
      {coverPhoto && (
        <div
          className="ncui-gallery-cover"
          style={{
            width: "100%",
            height: "300px",
            backgroundImage: `url(${coverPhoto.variants.web.url})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            borderRadius: "8px",
            marginBottom: "1.5rem",
          }}
        />
      )}
      <h1
        className="ncui-gallery-title"
        style={{
          fontSize: "2rem",
          fontWeight: "600",
          margin: 0,
          marginBottom: subtitle ? "0.5rem" : 0,
        }}
      >
        {title}
      </h1>
      {subtitle && (
        <p
          className="ncui-gallery-subtitle"
          style={{
            fontSize: "1.125rem",
            color: "#666",
            margin: 0,
          }}
        >
          {subtitle}
        </p>
      )}
    </header>
  );
}
