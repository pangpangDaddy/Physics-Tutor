export { kpLookupCore, kpLookupTool, KpLookupParams } from "./tool/kp-lookup"
export type { KpLookupParamsT, KpLookupResult } from "./tool/kp-lookup"

export { unitCheckCore, unitCheckTool, UnitCheckParams } from "./tool/unit-check"
export type { UnitCheckParamsT, UnitCheckResult } from "./tool/unit-check"

export { forceDiagramCore, forceDiagramTool, ForceDiagramParams } from "./tool/force-diagram"
export type { ForceDiagramParamsT } from "./tool/force-diagram"

export { problemCardCore, problemCardTool, ProblemCardParams } from "./tool/problem-card"
export type { ProblemCardParamsT, ProblemCardResult } from "./tool/problem-card"

import PHYSICS_TUTOR_PROMPT from "./agent/physics-tutor.txt" with { type: "text" }
export { PHYSICS_TUTOR_PROMPT }
