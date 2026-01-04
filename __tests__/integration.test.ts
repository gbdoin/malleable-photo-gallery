/**
 * Integration Test: Wedding-50 Fixture
 *
 * Tests the full pipeline: code pack execution → validation → rendering.
 */

import { describe, it, expect, beforeAll } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

import { initValidator, validateNcuiTree, validateSemantics } from "../validator/index.js";
import { execute } from "../executor/index.js";
import { renderNcuiTree, defaultTheme } from "../renderer/index.js";
import type { NcNode, PhotoMeta, ActionRef } from "../renderer/types.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load the wedding-50 fixture
const FIXTURE_PATH = join(
  __dirname,
  "../../malleable-v1-scaffold/code-pack-scaffold/tests/fixtures/wedding-50.meta.json"
);

interface Fixture {
  gallery: {
    id: string;
    title: string;
    subtitle?: string;
    createdAt: string;
    coverPhotoId?: string;
    metadata?: Record<string, string | number | boolean | null>;
  };
  photosPage: PhotoMeta[];
}

describe("Integration: Wedding-50 Fixture", () => {
  let fixture: Fixture;

  beforeAll(async () => {
    // Initialize the schema validator
    await initValidator();

    // Load the fixture
    const fixtureText = readFileSync(FIXTURE_PATH, "utf-8");
    fixture = JSON.parse(fixtureText) as Fixture;
  });

  it("loads the wedding-50 fixture correctly", () => {
    expect(fixture.gallery.title).toBe("Sample Wedding");
    expect(fixture.gallery.subtitle).toBe("Ana & Marc");
    expect(fixture.photosPage).toHaveLength(50);

    // Verify photo structure
    const firstPhoto = fixture.photosPage[0];
    expect(firstPhoto.id).toBe("p1");
    expect(firstPhoto.aspectRatio).toBe(1.5);
    expect(firstPhoto.variants.thumb.url).toBeDefined();
    expect(firstPhoto.variants.web.url).toBeDefined();
  });

  it("groups photos by event_phase (ceremony/reception)", () => {
    const ceremonyPhotos = fixture.photosPage.filter(
      (p) => p.metadata?.event_phase === "ceremony"
    );
    const receptionPhotos = fixture.photosPage.filter(
      (p) => p.metadata?.event_phase === "reception"
    );

    expect(ceremonyPhotos.length).toBeGreaterThan(0);
    expect(receptionPhotos.length).toBeGreaterThan(0);
    expect(ceremonyPhotos.length + receptionPhotos.length).toBe(50);
  });

  describe("Code Pack Simulation", () => {
    // Simulate the code pack output for testing
    // This mimics what the actual code pack would produce
    function simulateCodePack(fixture: Fixture): NcNode {
      // Group photos by event_phase
      const groups: Map<string, string[]> = new Map();
      for (const photo of fixture.photosPage) {
        const phase = (photo.metadata?.event_phase as string) || "Other";
        if (!groups.has(phase)) {
          groups.set(phase, []);
        }
        groups.get(phase)!.push(photo.id);
      }

      // Build group nodes
      const groupNodes: NcNode[] = [];
      for (const [label, photoIds] of groups) {
        groupNodes.push({
          type: "PhotoGroup",
          props: { label: label.charAt(0).toUpperCase() + label.slice(1) },
          children: [
            {
              type: "PhotoCollection",
              props: {
                layout: { type: "grid", columns: 3 },
                photoIds,
                tile: { showCaption: false, showSelection: true },
              },
            },
          ],
        });
      }

      // Build the full tree
      return {
        type: "Page",
        props: { maxWidth: "xl", padding: { token: "space.6" } },
        children: [
          {
            type: "Section",
            props: {},
            children: [
              {
                type: "Stack",
                props: { gap: { token: "space.4" } },
                children: [
                  {
                    type: "GalleryHeader",
                    props: {
                      title: fixture.gallery.title,
                      subtitle: fixture.gallery.subtitle,
                      coverPhotoId: fixture.gallery.coverPhotoId,
                    },
                  },
                  {
                    type: "DownloadBar",
                    props: {
                      visible: true,
                      canDownload: true,
                      gateReason: "none",
                      primaryAction: { type: "download_all" } as ActionRef,
                    },
                  },
                  ...groupNodes,
                ],
              },
              { type: "Lightbox", props: { enabled: true } },
              {
                type: "PaginationBar",
                props: { hasMore: false },
              },
            ],
          },
        ],
      };
    }

    it("executes code pack simulation within timeout", async () => {
      const result = await execute(
        () => simulateCodePack(fixture),
        fixture,
        { timeoutMs: 500 }
      );

      expect(result.success).toBe(true);
      expect(result.output).toBeDefined();
      expect(result.output!.type).toBe("Page");
      expect(result.durationMs).toBeLessThan(500);
    });

    it("produces a valid NcUI tree", async () => {
      const tree = simulateCodePack(fixture);
      const validPhotoIds = new Set(fixture.photosPage.map((p) => p.id));

      const result = validateNcuiTree(tree, { validPhotoIds });

      expect(result.valid).toBe(true);
      expect(result.schemaErrors).toHaveLength(0);
      expect(result.semanticErrors).toHaveLength(0);
    });

    it("tree has correct structure", () => {
      const tree = simulateCodePack(fixture);

      // Root is Page
      expect(tree.type).toBe("Page");
      if (tree.type === "Page") {
        expect(tree.props.maxWidth).toBe("xl");
      }

      // Has Section child
      expect(tree.children).toHaveLength(1);
      expect(tree.children![0].type).toBe("Section");

      // Section has Stack, Lightbox, PaginationBar
      const section = tree.children![0];
      expect(section.children).toHaveLength(3);
      expect(section.children![0].type).toBe("Stack");
      expect(section.children![1].type).toBe("Lightbox");
      expect(section.children![2].type).toBe("PaginationBar");

      // Stack has header, download bar, and groups
      const stack = section.children![0];
      expect(stack.children!.length).toBeGreaterThanOrEqual(3);
      expect(stack.children![0].type).toBe("GalleryHeader");
      expect(stack.children![1].type).toBe("DownloadBar");
    });

    it("groups photos correctly", () => {
      const tree = simulateCodePack(fixture);
      const stack = tree.children![0].children![0];

      // Find PhotoGroup nodes
      const photoGroups = stack.children!.filter(
        (n) => n.type === "PhotoGroup"
      );

      expect(photoGroups.length).toBe(2); // ceremony and reception

      // Check total photos across groups
      let totalPhotos = 0;
      for (const group of photoGroups) {
        const collection = group.children![0];
        expect(collection.type).toBe("PhotoCollection");
        if (collection.type === "PhotoCollection") {
          totalPhotos += collection.props.photoIds.length;
        }
      }

      expect(totalPhotos).toBe(50);
    });
  });

  describe("Rendering", () => {
    function simulateCodePack(fixture: Fixture): NcNode {
      const groups: Map<string, string[]> = new Map();
      for (const photo of fixture.photosPage) {
        const phase = (photo.metadata?.event_phase as string) || "Other";
        if (!groups.has(phase)) {
          groups.set(phase, []);
        }
        groups.get(phase)!.push(photo.id);
      }

      const groupNodes: NcNode[] = [];
      for (const [label, photoIds] of groups) {
        groupNodes.push({
          type: "PhotoGroup",
          props: { label: label.charAt(0).toUpperCase() + label.slice(1) },
          children: [
            {
              type: "PhotoCollection",
              props: {
                layout: { type: "grid", columns: 3 },
                photoIds,
                tile: { showCaption: false, showSelection: true },
              },
            },
          ],
        });
      }

      return {
        type: "Page",
        props: { maxWidth: "xl", padding: { token: "space.6" } },
        children: [
          {
            type: "Section",
            props: {},
            children: [
              {
                type: "Stack",
                props: { gap: { token: "space.4" } },
                children: [
                  {
                    type: "GalleryHeader",
                    props: {
                      title: fixture.gallery.title,
                      subtitle: fixture.gallery.subtitle,
                    },
                  },
                  ...groupNodes,
                ],
              },
            ],
          },
        ],
      };
    }

    it("renders tree to React elements", () => {
      const tree = simulateCodePack(fixture);

      const element = renderNcuiTree({
        tree,
        theme: defaultTheme,
        photos: fixture.photosPage,
        onAction: () => {},
      });

      expect(element).toBeDefined();
      expect(React.isValidElement(element)).toBe(true);
    });

    it("renders to HTML", () => {
      const tree = simulateCodePack(fixture);

      const element = renderNcuiTree({
        tree,
        theme: defaultTheme,
        photos: fixture.photosPage,
        onAction: () => {},
      });

      const html = renderToStaticMarkup(element);

      // Check key elements are present
      expect(html).toContain("ncui-page");
      expect(html).toContain("ncui-section");
      expect(html).toContain("ncui-gallery-header");
      expect(html).toContain("ncui-photo-collection");
      expect(html).toContain("ncui-photo-tile");

      // Check content is rendered
      expect(html).toContain("Sample Wedding");
      expect(html).toContain("Ana &amp; Marc"); // HTML escaped

      // Check photos are rendered
      expect(html).toContain("example.com/t.jpg"); // Photo URLs

      // Check groups are rendered
      expect(html).toContain("ncui-photo-group");
    });

    it("renders 50 photo tiles", () => {
      const tree = simulateCodePack(fixture);

      const element = renderNcuiTree({
        tree,
        theme: defaultTheme,
        photos: fixture.photosPage,
        onAction: () => {},
      });

      const html = renderToStaticMarkup(element);

      // Count photo tiles
      const tileMatches = html.match(/ncui-photo-tile/g);
      expect(tileMatches).toHaveLength(50);
    });

    it("actions are callable", () => {
      const tree = simulateCodePack(fixture);
      const actions: ActionRef[] = [];

      const element = renderNcuiTree({
        tree,
        theme: defaultTheme,
        photos: fixture.photosPage,
        onAction: (action) => actions.push(action),
      });

      // Verify element created successfully
      expect(element).toBeDefined();
    });
  });

  describe("Full Pipeline", () => {
    it("fixture → execute → validate → render works end-to-end", async () => {
      // 1. Simulate code pack execution
      function simulateCodePack(): NcNode {
        const groups: Map<string, string[]> = new Map();
        for (const photo of fixture.photosPage) {
          const phase = (photo.metadata?.event_phase as string) || "Other";
          if (!groups.has(phase)) {
            groups.set(phase, []);
          }
          groups.get(phase)!.push(photo.id);
        }

        const groupNodes: NcNode[] = [];
        for (const [label, photoIds] of groups) {
          groupNodes.push({
            type: "PhotoGroup",
            props: { label },
            children: [
              {
                type: "PhotoCollection",
                props: {
                  layout: { type: "masonry", columns: 4 },
                  photoIds,
                  tile: { showSelection: true },
                },
              },
            ],
          });
        }

        return {
          type: "Page",
          props: { maxWidth: "xl" },
          children: [
            {
              type: "Section",
              props: { title: fixture.gallery.title },
              children: groupNodes,
            },
          ],
        };
      }

      // Execute with timeout
      const execResult = await execute(simulateCodePack, undefined, {
        timeoutMs: 500,
      });
      expect(execResult.success).toBe(true);
      const tree = execResult.output!;

      // Validate
      const validPhotoIds = new Set(fixture.photosPage.map((p) => p.id));
      const validationResult = validateNcuiTree(tree, { validPhotoIds });
      expect(validationResult.valid).toBe(true);

      // Render
      const element = renderNcuiTree({
        tree,
        theme: defaultTheme,
        photos: fixture.photosPage,
        onAction: () => {},
      });

      const html = renderToStaticMarkup(element);
      expect(html.length).toBeGreaterThan(1000); // Non-trivial output
      expect(html).toContain("masonry"); // Layout type
    });
  });
});
