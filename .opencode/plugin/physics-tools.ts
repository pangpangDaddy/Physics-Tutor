/**
 * Physics-tutor tool plugin for opencode.
 *
 * Wires the four pure-function physics tools (from @opencode-ai/physicscode)
 * into opencode's plugin tool registry, so the `physics-tutor` agent defined
 * in .opencode/agent/physics-tutor.md can call them.
 *
 * Auto-discovered by opencode from .opencode/plugin/*.ts.
 */
import { type Plugin, tool } from "@opencode-ai/plugin"
import {
  kpLookupCore,
  unitCheckCore,
  forceDiagramCore,
  problemCardCore,
} from "../../packages/physicscode/src"

const z = tool.schema

export const PhysicsTutorPlugin: Plugin = async () => ({
  tool: {
    physics_kp_lookup: tool({
      description:
        "Search the high-school physics knowledge-point catalog (人教版). Call when a new concept appears so the student gets a one-line refresher.",
      args: {
        query: z.string().describe("Search keyword like '牛顿第二定律' or 'F=ma'"),
        limit: z.number().int().min(1).max(20).optional().describe("Max results, default 5"),
      },
      async execute(args) {
        const results = kpLookupCore(args)
        return {
          title: `查到 ${results.length} 个知识点`,
          output: results.length
            ? results.map((r) => `- **${r.title}** (${r.chapter_title})\n  ${r.summary}`).join("\n")
            : `未找到与「${args.query}」相关的高中物理知识点。`,
          metadata: { results },
        }
      },
    }),

    physics_unit_check: tool({
      description:
        "Check SI dimensional consistency across one or more physics expressions. Call whenever the student adds two quantities with different units (e.g. m/s + N).",
      args: {
        terms: z
          .array(
            z.object({
              unit: z.string().describe("SI unit string, e.g. 'm/s', 'N*m', 'kg*m^2/s^2'"),
              value: z.number().optional(),
            }),
          )
          .describe("Two or more terms to check for dimensional consistency"),
      },
      async execute(args) {
        const r = unitCheckCore(args)
        return {
          title: r.ok ? "单位一致" : "单位不一致",
          output: r.ok
            ? `量纲：${r.dimensions}`
            : `量纲不一致 (${r.dimensions})。${r.suggestion ?? ""}`,
          metadata: r,
        }
      },
    }),

    physics_force_diagram: tool({
      description:
        "Render a free-body diagram as inline SVG. ALWAYS use this instead of ASCII when multiple forces act on a body. Angle in degrees (0=right, 90=up). Returns an SVG written to disk so the user can open it.",
      args: {
        objects: z
          .array(
            z.object({
              id: z.string(),
              label: z.string(),
              x: z.number(),
              y: z.number(),
            }),
          )
          .describe("Bodies in the diagram"),
        forces: z
          .array(
            z.object({
              from: z.string().describe("id of the object the force acts on"),
              label: z.string().describe("force name like G, N, f, T, F"),
              angle: z.number().describe("degrees, 0=right 90=up"),
              magnitude: z.number().describe("relative length, 1 = unit length"),
              style: z.enum(["solid", "dashed"]).optional(),
            }),
          )
          .describe("Forces applied to bodies"),
        background: z.enum(["incline", "ground", "none"]).optional(),
      },
      async execute(args) {
        const svg = forceDiagramCore(args)
        const path = `/tmp/physicscode-${Date.now()}.svg`
        await Bun.write(path, svg)
        return {
          title: `受力图（${args.forces.length} 个力）`,
          output: `已生成受力图：${path}\n\n${svg.slice(0, 200)}…`,
          metadata: { svg_path: path, svg_length: svg.length, force_count: args.forces.length },
          attachments: [{ type: "file", mime: "image/svg+xml", url: `file://${path}` }],
        }
      },
    }),

    physics_problem_card: tool({
      description:
        "Render a structured problem card with given / find / hint-ladder / (optional) solution. Use at the start of each new problem to anchor the dialogue.",
      args: {
        problem: z.string(),
        given: z.array(z.string()),
        find: z.array(z.string()),
        hints: z.array(z.string()).optional(),
        solution_outline: z.string().optional(),
      },
      async execute(args) {
        const r = problemCardCore(args)
        return { title: "题目卡片", output: r.markdown, metadata: r.metadata }
      },
    }),
  },
})

export default PhysicsTutorPlugin
