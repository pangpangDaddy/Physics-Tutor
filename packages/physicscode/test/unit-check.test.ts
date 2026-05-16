import { describe, test, expect } from "bun:test"
import { unitCheckCore } from "../src/tool/unit-check"

describe("unitCheckCore", () => {
  test("flags adding m/s to N as inconsistent", () => {
    const out = unitCheckCore({ terms: [{ unit: "m/s" }, { unit: "N" }] })
    expect(out.ok).toBe(false)
    expect(out.suggestion).toBeDefined()
  })

  test("accepts adding N to N", () => {
    const out = unitCheckCore({ terms: [{ unit: "N" }, { unit: "N" }] })
    expect(out.ok).toBe(true)
  })

  test("expands N to kg*m/s^2", () => {
    const out = unitCheckCore({ terms: [{ unit: "N" }] })
    expect(out.dimensions).toBe("kg·m·s^-2")
  })

  test("accepts J and N*m equivalent", () => {
    const out = unitCheckCore({ terms: [{ unit: "J" }, { unit: "N*m" }] })
    expect(out.ok).toBe(true)
  })

  test("rejects mixing energy and force", () => {
    const out = unitCheckCore({ terms: [{ unit: "J" }, { unit: "N" }] })
    expect(out.ok).toBe(false)
  })

  test("accepts dimensionless plus dimensionless", () => {
    const out = unitCheckCore({ terms: [{ unit: "1" }, { unit: "1" }] })
    expect(out.ok).toBe(true)
  })

  test("rejects unknown unit", () => {
    const out = unitCheckCore({ terms: [{ unit: "blorp" }] })
    expect(out.ok).toBe(false)
    expect(out.suggestion).toContain("blorp")
  })

  test("handles negative exponent like m^-1", () => {
    const out = unitCheckCore({ terms: [{ unit: "m^-1" }, { unit: "1/m" }] })
    expect(out.ok).toBe(true)
  })
})
