import { describe, it, expect, beforeAll } from "vitest";
import { validateNcuiTree, validateTree, validateSemantics, initValidator } from "../index.js";

describe("NcUI Tree Validator", () => {
  beforeAll(async () => {
    await initValidator();
  });

  describe("Schema Validation", () => {
    it("validates a minimal valid Page", () => {
      const tree = {
        type: "Page",
        props: { maxWidth: "lg" },
        children: [],
      };

      const result = validateTree(tree);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it("rejects unknown node type", () => {
      const tree = {
        type: "InvalidType",
        props: {},
        children: [],
      };

      const result = validateTree(tree);
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it("rejects invalid prop values", () => {
      const tree = {
        type: "Page",
        props: { maxWidth: "invalid" }, // Must be sm, md, lg, or xl
        children: [],
      };

      const result = validateTree(tree);
      expect(result.valid).toBe(false);
    });

    it("validates a complete gallery tree", () => {
      const tree = {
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
                      title: "Sample Wedding",
                      subtitle: "Ana & Marc",
                    },
                  },
                  {
                    type: "PhotoGroup",
                    props: { label: "Ceremony" },
                    children: [
                      {
                        type: "PhotoCollection",
                        props: {
                          layout: { type: "grid", columns: 3 },
                          photoIds: ["p1", "p2", "p3"],
                          tile: { showCaption: false, showSelection: true },
                        },
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      };

      const result = validateTree(tree);
      expect(result.valid).toBe(true);
    });
  });

  describe("Semantic Validation", () => {
    const validTree = {
      type: "Page",
      props: { maxWidth: "lg" },
      children: [
        {
          type: "PhotoGroup",
          props: { label: "Test" },
          children: [
            {
              type: "PhotoCollection",
              props: {
                layout: { type: "grid", columns: 3 },
                photoIds: ["p1", "p2"],
                tile: {},
              },
            },
          ],
        },
      ],
    };

    it("validates when all photo IDs exist", () => {
      const context = { validPhotoIds: new Set(["p1", "p2", "p3"]) };
      const result = validateSemantics(validTree, context);
      expect(result.valid).toBe(true);
    });

    it("rejects invalid photo IDs", () => {
      const context = { validPhotoIds: new Set(["p1"]) }; // p2 not valid
      const result = validateSemantics(validTree, context);
      expect(result.valid).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({ code: "INVALID_PHOTO_ID" })
      );
    });

    it("rejects PhotoGroup without PhotoCollection", () => {
      const tree = {
        type: "Page",
        props: {},
        children: [
          {
            type: "PhotoGroup",
            props: { label: "Empty" },
            children: [], // No PhotoCollection!
          },
        ],
      };

      const context = { validPhotoIds: new Set<string>() };
      const result = validateSemantics(tree, context);
      expect(result.valid).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({ code: "PHOTO_GROUP_MISSING_COLLECTION" })
      );
    });

    it("rejects deeply nested trees (> 12 levels)", () => {
      // Create tree with 15 levels of nesting
      let tree: Record<string, unknown> = {
        type: "Page",
        props: {},
        children: [],
      };

      let current = tree;
      for (let i = 0; i < 14; i++) {
        const child = {
          type: "Section",
          props: {},
          children: [],
        };
        (current.children as unknown[]).push(child);
        current = child;
      }

      const context = { validPhotoIds: new Set<string>() };
      const result = validateSemantics(tree, context);
      expect(result.valid).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({ code: "MAX_DEPTH_EXCEEDED" })
      );
    });

    it("rejects strings longer than 1000 chars", () => {
      const longString = "a".repeat(1001);
      const tree = {
        type: "Page",
        props: {},
        children: [
          {
            type: "GalleryHeader",
            props: { title: longString },
          },
        ],
      };

      const context = { validPhotoIds: new Set<string>() };
      const result = validateSemantics(tree, context);
      expect(result.valid).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({ code: "MAX_STRING_LENGTH_EXCEEDED" })
      );
    });
  });

  describe("Full Validation", () => {
    it("combines schema and semantic validation", () => {
      const validTree = {
        type: "Page",
        props: { maxWidth: "lg" },
        children: [
          {
            type: "PhotoGroup",
            props: { label: "Ceremony" },
            children: [
              {
                type: "PhotoCollection",
                props: {
                  layout: { type: "masonry", columns: 4 },
                  photoIds: ["p1", "p2"],
                  tile: { showCaption: false },
                },
              },
            ],
          },
        ],
      };

      const context = { validPhotoIds: new Set(["p1", "p2", "p3"]) };
      const result = validateNcuiTree(validTree, context);

      expect(result.valid).toBe(true);
      expect(result.schemaErrors).toHaveLength(0);
      expect(result.semanticErrors).toHaveLength(0);
    });

    it("returns schema errors first if schema fails", () => {
      const invalidTree = {
        type: "InvalidNode",
        props: {},
      };

      const context = { validPhotoIds: new Set<string>() };
      const result = validateNcuiTree(invalidTree, context);

      expect(result.valid).toBe(false);
      expect(result.schemaErrors.length).toBeGreaterThan(0);
      // Semantic validation should not run if schema fails
      expect(result.semanticErrors).toHaveLength(0);
    });
  });
});
