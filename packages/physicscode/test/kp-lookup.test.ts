import { describe, test, expect } from "bun:test"
import { kpLookupCore } from "../src/tool/kp-lookup"

describe("kpLookupCore", () => {
  test("returns matching KP for exact keyword", () => {
    const out = kpLookupCore({ query: "牛顿第二定律", limit: 3 })
    expect(out.length).toBeGreaterThan(0)
    expect(out[0]?.title).toContain("牛顿第二定律")
  })

  test("matches by partial title", () => {
    const out = kpLookupCore({ query: "位移" })
    expect(out.some((r) => r.id === "kp.displacement-vs-distance")).toBe(true)
  })

  test("respects limit", () => {
    const out = kpLookupCore({ query: "电", limit: 2 })
    expect(out.length).toBeLessThanOrEqual(2)
  })

  test("returns empty for nonsense query", () => {
    const out = kpLookupCore({ query: "zzz-not-a-real-physics-term-xyz" })
    expect(out).toEqual([])
  })

  test("ranks higher when keyword hits keywords array", () => {
    const out = kpLookupCore({ query: "F=ma" })
    expect(out[0]?.title).toContain("牛顿第二定律")
  })
})
