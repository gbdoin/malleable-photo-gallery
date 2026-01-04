# Malleable Gallery Builder

A proof-of-concept for **malleable software**: a client gallery portal that photographers can customize using natural language conversation.

## Quick Start

```bash
# Install dependencies
npm install

# Start the interactive demo
npm run dev

# Open in browser
open http://localhost:5173
```

## What You'll See

The demo page shows a gallery builder where you can:

1. **Enter natural language requests** in the text input
2. **See the AI's interpretation** before changes are applied
3. **Preview before/after** comparisons
4. **View version history** and restore previous states

### Try These Requests

```
"Make it masonry with 4 columns"
"Group by ceremony and reception"
"Apply luxury styling"
"Hide the download button"
"Use 2 columns"
"Sort newest first"
```

### What the Demo Shows

| Request | Result |
|---------|--------|
| "masonry" or "grid" | Changes layout type |
| "X columns" | Sets column count (2, 3, or 4) |
| "group by ceremony/reception/phase" | Groups photos by event phase |
| "luxury" or "editorial" or "classic" | Applies brand preset |
| "hide/show download" | Controls download button visibility |
| "heart" or "star" | Changes selection icon style |
| "newest/oldest first" | Changes sort order |

Unrecognized requests show as "UNMET" with an explanation.

---

## Project Structure

```
platform/
├── src/                    # App entry point
│   └── main.tsx           # React root
├── demo/                   # Demo page
│   └── BuilderDemo.tsx    # Full demo with all features
├── builder/               # AI Builder system
│   ├── intent/            # Natural language → Intent
│   ├── planner/           # Intent → Change plan
│   ├── applier/           # Apply changes + versioning
│   ├── logger/            # Modification tracking
│   ├── types.ts           # Core type definitions
│   └── config-types.ts    # Layout config schema
├── preview/               # Preview UI components
│   ├── Comparison.tsx     # Before/after views
│   ├── IntentPanel.tsx    # Intent confirmation
│   └── VersionHistory.tsx # Version timeline
├── renderer/              # NcUI component renderer
├── validator/             # Tree validation
├── executor/              # Code pack execution
└── docs/roadmap/          # Long-term roadmap
```

---

## Commands

```bash
# Development
npm run dev          # Start Vite dev server (http://localhost:5173)

# Testing
npm test             # Run tests in watch mode
npm run test:run     # Run tests once

# Type checking
npx tsc --noEmit     # Check types without building
```

---

## How It Works

### 1. Intent Extraction

User's natural language request → Structured `IntentV1` object

```typescript
// User says: "Make it masonry with 4 columns"

// System extracts:
{
  rawRequest: "Make it masonry with 4 columns",
  interpretation: "Change to masonry layout with 4 columns",
  category: "layout",
  expressibility: "CONFIG_EXPRESSIBLE",
  confidence: 0.95,
  parameters: {
    layoutType: "masonry",
    columns: 4
  }
}
```

### 2. Change Planning

Intent → Deterministic `ChangePlan` with operations

```typescript
{
  operations: [{
    type: "portal.updateLayoutConfig",
    payload: {
      layout: { type: "masonry", columns: 4 }
    }
  }],
  description: "Change to masonry layout; Set columns to 4"
}
```

### 3. Application + Versioning

Changes are applied and a new version is created:

```typescript
{
  id: "abc-123",
  timestamp: "2025-01-04T00:00:00Z",
  config: { /* new config */ },
  intent: { /* the intent that led here */ },
  parentId: "previous-version-id"
}
```

### 4. Logging

Every modification is logged for analytics and ML training:

```typescript
{
  rawInput: "Make it masonry with 4 columns",
  parsedIntent: { /* intent */ },
  configBefore: { /* old config */ },
  configAfter: { /* new config */ },
  wasApplied: true,
  confidenceScore: 0.95
}
```

---

## Configuration Schema

The gallery is configured via `LayoutConfigV1`:

```typescript
interface LayoutConfigV1 {
  layout: {
    type: "grid" | "masonry";
    columns: 2 | 3 | 4 | "auto";
  };
  grouping?: {
    key: string;              // e.g., "event_phase"
    order?: string[];         // e.g., ["ceremony", "reception"]
  };
  sort?: {
    key: "takenAt" | "id";
    direction: "asc" | "desc";
  };
  header?: {
    showCover?: boolean;
    showSubtitle?: boolean;
  };
  downloadCTA?: {
    position?: "top" | "bottom" | "hidden";
  };
  selectionUI?: {
    style?: "heart" | "star" | "check";
  };
}
```

---

## API Reference

### High-Level API

```typescript
import { processModification } from "./builder";

const result = await processModification({
  request: "Make it masonry with 4 columns",
  currentConfig: myConfig,
  galleryId: "gallery-123",
  sessionId: "session-abc",
  extractorConfig: {
    client: myLLMClient,
    modelId: "claude-sonnet",
    confidenceThreshold: 0.8
  },
  workflowStage: "preview",
  autoApply: false  // Preview mode
});

// Result contains:
// - intent: The extracted intent
// - plan: The change plan (if expressible)
// - applyResult: The applied version (if autoApply=true)
// - log: The modification log entry
// - clarifyingQuestion: If confidence is low
```

### Version Management

```typescript
import {
  createInitialVersion,
  getVersionHistory,
  getCurrentVersion,
  restoreVersion
} from "./builder";

// Initialize
const initial = createInitialVersion("gallery-123", defaultConfig);

// Get history
const history = getVersionHistory("gallery-123");

// Get current
const current = getCurrentVersion("gallery-123");

// Restore to previous
const result = restoreVersion("gallery-123", "version-id");
```

### Statistics

```typescript
import { getStats, getUnmetLogs, exportForTraining } from "./builder";

// Get modification stats
const stats = getStats();
// { total: 100, applied: 80, unmet: 10, revertRate: 0.05, ... }

// Get UNMET requests (for roadmap)
const unmet = getUnmetLogs();

// Export for ML training
const trainingData = exportForTraining();
```

---

## Testing

### Run All Tests

```bash
npm test
```

### Test Structure

```
153 tests across 9 test files:

- intent.test.ts      (28 tests) - Intent extraction
- planner.test.ts     (23 tests) - Change planning
- applier.test.ts     (24 tests) - Config application
- logger.test.ts      (22 tests) - Modification logging
- e2e.test.ts         (12 tests) - Full pipeline
- preview.test.ts     (13 tests) - Preview UI flows
- validator.test.ts   (11 tests) - Tree validation
- integration.test.ts (11 tests) - End-to-end
- executor.test.ts    (9 tests)  - Code execution
```

---

## Current Limitations (V1)

| Limitation | Why | When Fixed |
|------------|-----|------------|
| Mock LLM | Testing without API costs | V2 |
| In-memory storage | No database yet | V2 |
| No auth | Demo only | V2 |
| Config-only changes | No code patching | V3 |
| No outcome tracking | Need real users | V2 |

---

## Next Steps (V2)

See `docs/roadmap/LONG_TERM_ROADMAP.md` for the full plan.

**V2 priorities:**
1. Real LLM integration (Claude API)
2. Database persistence (PostgreSQL)
3. Authentication (photographer accounts)
4. Outcome instrumentation (view/selection/download events)
5. Deploy to production
6. Beta photographers onboarding

---

## Architecture Decisions

### Why Intent as Structured Data?

Intent is captured as structured `IntentV1`, not free-form chat. This enables:
- Training data for intent extraction models
- Deterministic change planning
- Analytics on modification patterns
- UNMET tracking for roadmap discovery

### Why Config-Only in V1?

Code patching is high-risk. V1 proves the core loop:
- Natural language → Intent → Config change → Preview → Apply

Code patching comes in V3 when:
- Safety infrastructure is proven
- UNMET rate plateaus despite config expansion
- Patterns emerge that can't be config-expressed

### Why Log Everything?

Modification logs are the training data goldmine:
- Intent extraction fine-tuning
- Change planning optimization
- Failure diagnosis automation
- Outcome prediction models
- Template discovery

---

## Contributing

This is a proof-of-concept. The architecture is designed to scale to production with:
- Database-backed storage
- Real LLM integration
- Multi-tenant isolation
- Outcome tracking

See the roadmap for the full vision.
