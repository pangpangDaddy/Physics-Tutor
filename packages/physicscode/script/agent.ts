/**
 * PhysicsCode standalone agent runner.
 *
 * Wires the physics-tutor system prompt + the 4 physics tools into the Vercel
 * AI SDK (v6) `generateText` tool-calling loop. Supports DashScope (qwen),
 * Anthropic (claude), and OpenAI providers — auto-picks based on env vars.
 *
 * Usage:
 *   bun run script/agent.ts "我有一道斜面题，质量 2kg 的木块在 30 度斜面上..."
 *
 *   # interactive (one round per stdin line)
 *   bun run script/agent.ts
 *
 *   # force a specific provider
 *   PHYSICS_PROVIDER=dashscope bun run script/agent.ts "..."
 *
 * Env (set ONE):
 *   DASHSCOPE_API_KEY  -> qwen3-max (recommended for 中文)
 *   ANTHROPIC_API_KEY  -> claude-sonnet-4-5
 *   OPENAI_API_KEY     -> gpt-4o
 */
import { generateText, stepCountIs, tool, jsonSchema } from "ai"
import { createAlibaba } from "@ai-sdk/alibaba"
import { createAnthropic } from "@ai-sdk/anthropic"
import { createOpenAI } from "@ai-sdk/openai"

import {
  PHYSICS_TUTOR_PROMPT,
  kpLookupCore,
  unitCheckCore,
  forceDiagramCore,
  problemCardCore,
} from "../src"

// ---------- provider selection ----------

function pickModel() {
  const forced = process.env.PHYSICS_PROVIDER?.toLowerCase()
  const has = {
    dashscope: !!process.env.DASHSCOPE_API_KEY,
    anthropic: !!process.env.ANTHROPIC_API_KEY,
    openai: !!process.env.OPENAI_API_KEY,
  }
  const order = forced
    ? [forced as keyof typeof has]
    : (["dashscope", "anthropic", "openai"] as const)

  const override = process.env.PHYSICS_MODEL
  for (const p of order) {
    if (!has[p]) continue
    if (p === "dashscope") {
      const baseURL =
        process.env.DASHSCOPE_BASE_URL ??
        "https://dashscope.aliyuncs.com/compatible-mode/v1"
      const alibaba = createAlibaba({
        apiKey: process.env.DASHSCOPE_API_KEY!,
        baseURL,
      })
      const id = override ?? "qwen3.6-plus"
      return { name: `${id} @ ${baseURL}`, model: alibaba(id) }
    }
    if (p === "anthropic") {
      const anthropic = createAnthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })
      const id = override ?? "claude-sonnet-4-5"
      return { name: `${id} (Anthropic)`, model: anthropic(id) }
    }
    if (p === "openai") {
      const openai = createOpenAI({ apiKey: process.env.OPENAI_API_KEY! })
      const id = override ?? "gpt-4o"
      return { name: `${id} (OpenAI)`, model: openai(id) }
    }
  }
  console.error(
    [
      "✗ 没有检测到任何 LLM API key。请设置以下之一后重试：",
      "    export DASHSCOPE_API_KEY=sk-...   # qwen3-max，中文物理推荐",
      "    export ANTHROPIC_API_KEY=sk-ant-...",
      "    export OPENAI_API_KEY=sk-...",
    ].join("\n"),
  )
  process.exit(1)
}

// ---------- tools wired into ai SDK ----------

const tools = {
  "physics.kp_lookup": tool({
    description:
      "Search the high-school physics knowledge-point catalog (人教版). Call when a new concept appears so the student gets a one-line refresher.",
    inputSchema: jsonSchema<{ query: string; limit?: number }>({
      type: "object",
      properties: {
        query: { type: "string", description: "Search keyword, e.g. '牛顿第二定律' or 'F=ma'" },
        limit: { type: "number", description: "Max results, default 5" },
      },
      required: ["query"],
    }),
    execute: async (args) => kpLookupCore(args),
  }),

  "physics.unit_check": tool({
    description:
      "Check SI dimensional consistency across one or more physics expressions. Call whenever the student adds two quantities with different units (e.g. m/s + N).",
    inputSchema: jsonSchema<{ terms: { unit: string; value?: number }[] }>({
      type: "object",
      properties: {
        terms: {
          type: "array",
          items: {
            type: "object",
            properties: {
              unit: { type: "string", description: "SI unit string, e.g. 'm/s', 'N*m', 'kg*m^2/s^2'" },
              value: { type: "number" },
            },
            required: ["unit"],
          },
        },
      },
      required: ["terms"],
    }),
    execute: async (args) => unitCheckCore(args),
  }),

  "physics.force_diagram": tool({
    description:
      "Render a free-body diagram as inline SVG. ALWAYS use this instead of ASCII when multiple forces act on a body. Angle in degrees (0=right, 90=up).",
    inputSchema: jsonSchema<{
      objects: { id: string; label: string; x: number; y: number }[]
      forces: { from: string; label: string; angle: number; magnitude: number; style?: "solid" | "dashed" }[]
      background?: "incline" | "ground" | "none"
    }>({
      type: "object",
      properties: {
        objects: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              label: { type: "string" },
              x: { type: "number" },
              y: { type: "number" },
            },
            required: ["id", "label", "x", "y"],
          },
        },
        forces: {
          type: "array",
          items: {
            type: "object",
            properties: {
              from: { type: "string", description: "id of object the force acts on" },
              label: { type: "string", description: "force name like G, N, f, T, F" },
              angle: { type: "number", description: "degrees, 0=right 90=up" },
              magnitude: { type: "number", description: "relative length, 1 = unit length" },
              style: { type: "string", enum: ["solid", "dashed"] },
            },
            required: ["from", "label", "angle", "magnitude"],
          },
        },
        background: { type: "string", enum: ["incline", "ground", "none"] },
      },
      required: ["objects", "forces"],
    }),
    execute: async (args) => {
      const svg = forceDiagramCore(args)
      // Persist to a temp file so the user can open it from the terminal
      const path = `/tmp/physicscode-${Date.now()}.svg`
      await Bun.write(path, svg)
      return { svg_path: path, svg_length: svg.length, force_count: args.forces.length }
    },
  }),

  "physics.problem_card": tool({
    description:
      "Render a structured problem card with given / find / hint-ladder / (optional) solution. Use at the start of each new problem to anchor the dialogue.",
    inputSchema: jsonSchema<{
      problem: string
      given: string[]
      find: string[]
      hints?: string[]
      solution_outline?: string
    }>({
      type: "object",
      properties: {
        problem: { type: "string" },
        given: { type: "array", items: { type: "string" } },
        find: { type: "array", items: { type: "string" } },
        hints: { type: "array", items: { type: "string" } },
        solution_outline: { type: "string" },
      },
      required: ["problem", "given", "find"],
    }),
    execute: async (args) => problemCardCore(args),
  }),
}

// ---------- runner ----------

async function runOne(question: string, history: { role: "user" | "assistant"; content: string }[]) {
  const { name, model } = pickModel()
  console.log(`\n┌─── 你：${question}`)
  console.log(`│ (model: ${name})`)

  const result = await generateText({
    model,
    system: PHYSICS_TUTOR_PROMPT,
    messages: [...history, { role: "user", content: question }],
    tools,
    stopWhen: stepCountIs(8),
  })

  for (const step of result.steps) {
    if (step.text) console.log(`│\n│ 老师：${step.text}`)
    for (const tc of step.toolCalls ?? []) {
      const name = (tc as { toolName?: string }).toolName ?? "<unknown>"
      console.log(`│   ↪ 调用工具 ${name}`)
    }
    for (const tr of step.toolResults ?? []) {
      const name = (tr as { toolName?: string }).toolName ?? "<unknown>"
      const out = (tr as { output?: unknown }).output
      const preview = typeof out === "string" ? out.slice(0, 200) : JSON.stringify(out).slice(0, 200)
      console.log(`│     [${name}] → ${preview}${preview.length === 200 ? "…" : ""}`)
    }
  }
  console.log("└───")

  history.push({ role: "user", content: question })
  history.push({ role: "assistant", content: result.text })
}

async function main() {
  const argQ = process.argv.slice(2).join(" ").trim()
  const history: { role: "user" | "assistant"; content: string }[] = []

  if (argQ) {
    await runOne(argQ, history)
    return
  }

  console.log("PhysicsCode interactive · 输入问题回车，Ctrl-D 退出。\n")
  for await (const line of console as unknown as AsyncIterable<string>) {
    const q = line.trim()
    if (!q) continue
    if (q === "/quit" || q === "/exit") break
    try {
      await runOne(q, history)
    } catch (err) {
      console.error("LLM 调用失败：", (err as Error).message)
    }
  }
}

main().catch((err) => {
  console.error("✗ Agent crashed:", err)
  process.exit(1)
})
