/**
 * PaginationBar Component (Stub)
 *
 * Load more button for pagination. Stubbed for V1.
 */

import React from "react";
import type { ActionRef } from "../types.js";
import { useRenderContext } from "./Page.js";

export interface PaginationBarProps {
  hasMore: boolean;
  actionLoadMore?: ActionRef;
}

export function PaginationBar({ hasMore, actionLoadMore }: PaginationBarProps) {
  const ctx = useRenderContext();

  if (!hasMore || !actionLoadMore) {
    return null;
  }

  const handleClick = () => {
    ctx.onAction(actionLoadMore);
  };

  return (
    <div
      className="ncui-pagination-bar"
      style={{
        display: "flex",
        justifyContent: "center",
        padding: "1rem",
      }}
    >
      <button
        className="ncui-load-more-btn"
        onClick={handleClick}
        style={{
          padding: "0.75rem 2rem",
          backgroundColor: "#f1f5f9",
          border: "1px solid #e2e8f0",
          borderRadius: "6px",
          cursor: "pointer",
          fontWeight: "500",
        }}
      >
        Load More
      </button>
    </div>
  );
}
