# @opencode-ai/physicscode

P1 MVP module for **PhysicsCode** — a high-school physics Socratic tutor built on the
opencode agent framework.

## What's in here

- `src/agent/physics-tutor.txt` — primary agent system prompt (Socratic, hint-ladder L1–L4)
- `src/tool/kp-lookup.ts` — knowledge-point search (人教版 high-school physics)
- `src/tool/unit-check.ts` — SI dimensional consistency check
- `src/tool/force-diagram.ts` — JSON → SVG force-diagram renderer
- `src/tool/problem-card.ts` — structured problem-card renderer
- `src/data/knowledge-points.json` — ~40 high-school KP entries

## Status

Additive, fork-ready. The actual destructive fork actions (package rename,
desktop UI rewrite, upstream cleanup) are tracked separately. See
`docs/superpowers/plans/2026-05-15-physicscode-p1-mvp.md`.

## Wiring into opencode (in the fork)

Register the agent prompt as a primary agent in `packages/physicscode-core/src/agent/agent.ts`,
import the four tool descriptors and add them to the tool registry.
See `src/index.ts` for the export surface.

### Example agent registration

Inside the fork's renamed `packages/physicscode-core/src/agent/agent.ts`, the
hard-coded `PROMPT_EXPLORE` / `PROMPT_SCOUT` imports are removed and replaced with:

```ts
import { PHYSICS_TUTOR_PROMPT } from "@opencode-ai/physicscode"

const NATIVE_AGENTS: Info[] = [
  {
    name: "physics-tutor",
    mode: "primary",
    native: true,
    prompt: PHYSICS_TUTOR_PROMPT,
    permission: defaults,
    options: {},
  },
]
```

### Example tool registration

Inside the renamed tool registry (`packages/physicscode-core/src/tool/registry.ts`):

```ts
import {
  kpLookupTool,
  unitCheckTool,
  forceDiagramTool,
  problemCardTool,
} from "@opencode-ai/physicscode"

// Wrap each into Tool.define() — the descriptors above already match
// opencode's Tool.Def shape (id, description, parameters, execute).
```

### Tests

```bash
cd packages/physicscode
bun test       # 26 tests, ~100ms
bun typecheck  # tsgo --noEmit
```

