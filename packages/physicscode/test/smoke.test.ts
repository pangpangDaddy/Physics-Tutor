import { describe, test, expect } from "bun:test"
import * as PhysicsCode from "../src"

describe("public API surface", () => {
  test("exposes all four tool cores", () => {
    expect(typeof PhysicsCode.kpLookupCore).toBe("function")
    expect(typeof PhysicsCode.unitCheckCore).toBe("function")
    expect(typeof PhysicsCode.forceDiagramCore).toBe("function")
    expect(typeof PhysicsCode.problemCardCore).toBe("function")
  })

  test("exposes tool descriptors with required fields", () => {
    const tools = [
      PhysicsCode.kpLookupTool,
      PhysicsCode.unitCheckTool,
      PhysicsCode.forceDiagramTool,
      PhysicsCode.problemCardTool,
    ]
    for (const tool of tools) {
      expect(tool.id).toMatch(/^physics\./)
      expect(typeof tool.description).toBe("string")
      expect(tool.parameters).toBeDefined()
      expect(typeof tool.execute).toBe("function")
    }
  })

  test("PHYSICS_TUTOR_PROMPT is a Socratic prompt", () => {
    expect(PhysicsCode.PHYSICS_TUTOR_PROMPT).toContain("苏格拉底")
    expect(PhysicsCode.PHYSICS_TUTOR_PROMPT.length).toBeGreaterThan(500)
  })

  test("kpLookupTool.execute returns title/output/metadata", async () => {
    const r = await PhysicsCode.kpLookupTool.execute({ query: "牛顿" })
    expect(r.title).toBeDefined()
    expect(r.output).toBeDefined()
    expect(r.metadata).toBeDefined()
  })
})
