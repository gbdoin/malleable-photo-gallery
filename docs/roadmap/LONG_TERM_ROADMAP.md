# Malleable Software: Long-Term Development Roadmap

> **Vision**: Become the maintainer layer for living software—a control plane for safe, versioned, intent-driven change in production software.

---

## Strategic Foundation

### The Monopoly Mechanism

```
More tenants → More modification_events → Better AI Builder →
Fewer failures + More "one-click" customizations → More tenants
```

### Defensibility Moat

1. **Proprietary training signals** - Labeled change/outcome records no competitor can replicate
2. **Template network effects** - Best patterns become 1-click templates, then marketplaces
3. **Switching costs** - Business runs on customizations we maintain and migrate

### What We're NOT Building

- A "nicer wedding portal" (commodity)
- Generic AI chat (undifferentiated)
- Feature flags for developers (different market)

---

## V1 Status: COMPLETE ✅

**Deliverables:**
- NcUI Validator (schema + semantic)
- Core Renderer (8 components)
- Simple Executor with timeout
- Intent Extractor with mock LLM
- Change Planner (deterministic)
- Change Applier with versioning
- Modification Logger with ML export
- Preview components (Comparison, IntentPanel, VersionHistory)
- Demo page with full user flow
- 153 passing tests

**Key architecture decisions:**
- Intent as structured data (not chat logs)
- Config-only changes (no code patching yet)
- Full modification event capture
- UNMET request tracking

---

## V2: Production + Learning Loop

**Goal**: Ship to real users, attach outcomes to modifications

### 2.1 Production Infrastructure

| Component | Description | Priority |
|-----------|-------------|----------|
| Database persistence | SQLite → PostgreSQL for configs, versions, logs | P0 |
| Real LLM integration | Replace mock client with Claude API | P0 |
| Authentication | Photographer login, gallery ownership | P0 |
| Photo storage | Integration with existing photo pipeline | P0 |
| Deployment | Vercel/Railway with preview environments | P0 |

### 2.2 Outcome Instrumentation

**Critical for data moat:**

```typescript
interface ModificationOutcome {
  modificationId: string;

  // Runtime health (automated)
  pageLoadTime?: number;
  errorRate?: number;

  // Domain outcomes (track over time)
  clientViewCount?: number;
  selectionCount?: number;
  timeToFirstSelection?: number;
  downloadCount?: number;

  // Explicit feedback
  userSatisfaction?: 1 | 2 | 3 | 4 | 5;
  wasReverted?: boolean;
  revertedAfterMs?: number;
}
```

**Instrumentation points:**
- Gallery view events (client opened gallery)
- Selection events (client favorited photos)
- Download events (client downloaded)
- Photographer feedback (thumbs up/down after change)

### 2.3 First Real Users

**Beachhead criteria:**
- 10-20 photographers willing to test
- Acute pain with current gallery customization
- Tolerance for rough edges
- Willingness to give feedback

**Launch KPIs (90 days):**
- 100+ modification events
- <20% UNMET rate
- <10% revert rate
- Positive NPS from photographers

---

## V3: Expressiveness Expansion

**Goal**: Reduce UNMET rate by expanding what config can express

### 3.1 LayoutConfigV2

Based on UNMET logs, add:

```typescript
interface LayoutConfigV2 extends LayoutConfigV1 {
  // Likely UNMET patterns
  watermark?: WatermarkConfig;
  password?: PasswordConfig;
  expiration?: ExpirationConfig;
  customBranding?: BrandingConfig;

  // More layout options
  layout: {
    type: "grid" | "masonry" | "carousel" | "filmstrip";
    columns: 1 | 2 | 3 | 4 | 5 | 6 | "auto";
    gap: "none" | "small" | "medium" | "large";
    aspectRatio?: "original" | "square" | "4:3" | "16:9";
  };
}
```

### 3.2 Code Patching (Bucket B)

**When to introduce:**
- UNMET rate plateaus despite config expansion
- Patterns emerge that can't be config-expressed
- Safety infrastructure is proven

**Architecture:**
```
Intent → Check config-expressible → If no:
  → Generate code patch proposal
  → Validate patch (AST analysis, test execution)
  → Simulate in sandbox
  → User review with diff
  → Apply with enhanced rollback
```

**Constraints:**
- Only AI-editable zones in code pack
- Mandatory test execution before publish
- Automatic rollback on runtime errors
- Human review for structural changes

### 3.3 More NcUI Primitives

Expand from 8 to full 20 based on usage:
- Row, Card, Divider, Spacer
- Heading, Text, Badge
- Button, IconButton
- Progress, PaginationBar, Lightbox

---

## V4: Template Marketplace

**Goal**: Network effects through shared patterns

### 4.1 Template Library

```typescript
interface LibraryEntry {
  id: string;
  name: string;
  description: string;

  // The intent pattern
  intentPattern: Partial<IntentV1>;

  // The change pattern
  configDelta: Partial<LayoutConfigV2>;

  // Provenance
  sourceModificationId: string;
  sanitizedFrom: string; // tenant ID (anonymized)

  // Quality signals
  useCount: number;
  successRate: number;
  avgOutcomeScore?: number;
}
```

### 4.2 Consent + Anonymization Pipeline

**Required before marketplace:**

```typescript
interface TemplateConsent {
  tenantId: string;
  consentType: "opt-in" | "opt-out";
  scope: "anonymous_patterns" | "named_templates" | "none";
  timestamp: string;
}

function sanitizeForLibrary(
  log: ModificationLog,
  consent: TemplateConsent
): LibraryEntry | null {
  // Remove PII
  // Anonymize business logic
  // Generalize specific values
  // Return null if consent doesn't allow
}
```

### 4.3 Marketplace Monetization

| Tier | What | Price |
|------|------|-------|
| Free | Basic templates, community-contributed | $0 |
| Verified | Tested templates with outcome data | Marketplace fee |
| Premium | Pro photographer templates, branded | Revenue share |

---

## V5: Platform (Malleability-as-a-Service)

**Goal**: Other SaaS companies embed our kernel

### 5.1 Kernel Extraction

Package the core as embeddable SDK:

```
@malleable/kernel
├── intent/          # Intent extraction
├── planner/         # Change planning
├── applier/         # Safe application
├── sandbox/         # Isolated execution
├── telemetry/       # Outcome tracking
└── library/         # Template patterns
```

### 5.2 Contract System

Allow third parties to define their own:
- Component contracts (like NcUI for their domain)
- Config schemas (like LayoutConfigV1)
- Intent vocabularies
- Safety constraints

### 5.3 Platform Revenue

| Model | Description |
|-------|-------------|
| Platform fee | Enterprise contracts for embedding |
| Usage-based | Per build/sim/preview/publish operation |
| Revenue share | On third-party templates |

---

## Data Moat Development

### Training Data Categories

| Category | Source | Use Case |
|----------|--------|----------|
| Intent extraction | modification_events.raw_input → parsed_intent | Fine-tune NL understanding |
| Change planning | intent → change_plan | Deterministic mapping |
| Failure diagnosis | build/sim failures → fixes | Auto-repair |
| Outcome prediction | modification + outcome | Suggest best changes |
| Template discovery | high-success modifications | 1-click patterns |

### Quality Gates for Training Data

```typescript
function isTrainableModification(log: ModificationLog): boolean {
  return (
    log.wasApplied &&
    !log.wasReverted &&
    log.confidenceScore >= 0.8 &&
    log.outcome?.userSatisfaction !== 1 && // Not explicitly bad
    hasConsent(log.tenantId, "anonymous_patterns")
  );
}
```

### Privacy Tiers

| Tier | What's Captured | Use |
|------|-----------------|-----|
| Operational | Full logs with PII | Debugging, support |
| Analytics | Anonymized patterns | Product decisions |
| Training | Sanitized, consented | Model improvement |
| Public | Aggregated stats only | Marketing, research |

---

## Business Model Staging

### Stage 1: Beachhead (V2)

**Target**: Photographers with gallery pain

| Revenue | Model |
|---------|-------|
| Base | $X/month subscription |
| Usage | Per modification credit |
| Premium | "AI Maintainer" tier (proactive fixes) |

**Validate**: Willingness to pay for malleability

### Stage 2: Marketplace (V4)

| Revenue | Model |
|---------|-------|
| Take rate | % on paid templates |
| Subscriptions | "Verified templates" tier |
| Outcome ranking | "Best conversion lift" premium |

**Validate**: Network effects compound

### Stage 3: Platform (V5)

| Revenue | Model |
|---------|-------|
| Platform fee | Enterprise embedding contracts |
| Usage | Operations billing |
| Revenue share | Third-party template marketplace |

**Validate**: Category creation

---

## Critical Path

```
V1 (DONE) → V2 (3 months) → V3 (6 months) → V4 (12 months) → V5 (24 months)
```

### V2 Must-Haves (Next)

1. [ ] PostgreSQL persistence for configs/versions/logs
2. [ ] Claude API integration (replace mock client)
3. [ ] Basic auth (photographer accounts)
4. [ ] Photo pipeline integration
5. [ ] Outcome instrumentation (view/selection/download events)
6. [ ] Deploy to production
7. [ ] 10 beta photographers onboarded
8. [ ] 90-day metrics dashboard

### V2 Success Criteria

- 100+ modification events with outcomes attached
- <20% UNMET rate
- <10% revert rate
- 3+ templates identified from high-success patterns
- Positive photographer feedback

---

## Risks and Mitigations

### Risk: AI Misinterprets at Scale

**Mitigation:**
- Mandatory user confirmation (already built)
- Confidence threshold with clarification (already built)
- Outcome tracking to detect bad patterns
- Human review queue for low-confidence

### Risk: UNMET Rate Stays High

**Mitigation:**
- Weekly UNMET log review
- Prioritize config expansion by frequency
- Code patching as escape hatch (V3)
- Template library fills gaps (V4)

### Risk: Data Moat Doesn't Compound

**Mitigation:**
- Instrument outcomes from day 1
- Build consent pipeline early
- Track training data quality metrics
- A/B test model improvements

### Risk: Platform Play Fails

**Mitigation:**
- Own the beachhead first (photographers)
- Prove the kernel works in one domain
- Extract only after 2+ successful verticals
