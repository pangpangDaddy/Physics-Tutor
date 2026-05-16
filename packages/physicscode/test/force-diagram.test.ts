import { describe, test, expect } from "bun:test"
import { forceDiagramCore } from "../src/tool/force-diagram"

describe("forceDiagramCore", () => {
  test("emits valid <svg> root with viewBox", () => {
    const svg = forceDiagramCore({
      objects: [{ id: "block", label: "m", x: 0, y: 0 }],
      forces: [
        { from: "block", label: "G", angle: 270, magnitude: 1 },
        { from: "block", label: "N", angle: 90, magnitude: 1 },
      ],
    })
    expect(svg).toMatch(/^<svg /)
    expect(svg).toContain("viewBox")
    expect(svg).toContain("</svg>")
  })

  test("renders all force labels", () => {
    const svg = forceDiagramCore({
      objects: [{ id: "block", label: "m", x: 0, y: 0 }],
      forces: [
        { from: "block", label: "G", angle: 270, magnitude: 1 },
        { from: "block", label: "f", angle: 180, magnitude: 0.6 },
      ],
    })
    expect(svg).toContain(">G<")
    expect(svg).toContain(">f<")
  })

  test("clamps magnitude to >=0.1 to avoid invisible arrows", () => {
    const svg = forceDiagramCore({
      objects: [{ id: "block", label: "m", x: 0, y: 0 }],
      forces: [{ from: "block", label: "x", angle: 0, magnitude: 0.001 }],
    })
    expect(svg).toMatch(/<line[^>]*x2="[^"]*"/)
  })

  test("throws on force pointing from unknown object", () => {
    expect(() =>
      forceDiagramCore({
        objects: [{ id: "block", label: "m", x: 0, y: 0 }],
        forces: [{ from: "ghost", label: "G", angle: 0, magnitude: 1 }],
      }),
    ).toThrow(/ghost/)
  })

  test("renders incline background when requested", () => {
    const svg = forceDiagramCore({
      objects: [{ id: "block", label: "m", x: 0, y: 0 }],
      forces: [{ from: "block", label: "G", angle: 270, magnitude: 1 }],
      background: "incline",
    })
    expect(svg).toMatch(/<polygon[^>]*class="incline"/)
  })
})
