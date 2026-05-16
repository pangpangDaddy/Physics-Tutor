import { describe, test, expect } from "bun:test"
import { problemCardCore } from "../src/tool/problem-card"

describe("problemCardCore", () => {
  test("renders problem with given and find sections", () => {
    const out = problemCardCore({
      problem: "一辆汽车以 10 m/s 匀速行驶 5 s",
      given: ["v = 10 m/s", "t = 5 s"],
      find: ["位移 x"],
    })
    expect(out.markdown).toContain("## 题目")
    expect(out.markdown).toContain("10 m/s")
    expect(out.markdown).toContain("位移 x")
  })

  test("omits solution section when not provided", () => {
    const out = problemCardCore({
      problem: "x",
      given: ["a"],
      find: ["b"],
    })
    expect(out.markdown).not.toContain("## 解答思路")
  })

  test("includes hint ladder when hints are passed", () => {
    const out = problemCardCore({
      problem: "x",
      given: ["a"],
      find: ["b"],
      hints: ["想一想用哪个守恒量", "动能定理 $W = \\Delta E_k$"],
    })
    expect(out.markdown).toContain("**L1**")
    expect(out.markdown).toContain("**L2**")
  })

  test("metadata mirrors inputs", () => {
    const out = problemCardCore({
      problem: "p",
      given: ["g1", "g2"],
      find: ["f1"],
    })
    expect(out.metadata.given_count).toBe(2)
    expect(out.metadata.find_count).toBe(1)
  })
})
