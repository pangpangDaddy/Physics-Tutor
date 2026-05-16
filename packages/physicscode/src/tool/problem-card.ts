import { Schema } from "effect"

export const ProblemCardParams = Schema.Struct({
  problem: Schema.String,
  given: Schema.Array(Schema.String),
  find: Schema.Array(Schema.String),
  hints: Schema.optional(Schema.Array(Schema.String)),
  solution_outline: Schema.optional(Schema.String),
})
export type ProblemCardParamsT = Schema.Schema.Type<typeof ProblemCardParams>

export type ProblemCardResult = {
  markdown: string
  metadata: {
    given_count: number
    find_count: number
    hint_count: number
    has_solution: boolean
  }
}

export function problemCardCore(p: ProblemCardParamsT): ProblemCardResult {
  const lines: string[] = []
  lines.push(`## 题目`, p.problem, ``)
  lines.push(`### 已知`)
  for (const g of p.given) lines.push(`- ${g}`)
  lines.push(``, `### 求`)
  for (const f of p.find) lines.push(`- ${f}`)
  if (p.hints && p.hints.length > 0) {
    lines.push(``, `### 提示阶梯`)
    p.hints.forEach((h, i) => lines.push(`- **L${i + 1}** ${h}`))
  }
  if (p.solution_outline) {
    lines.push(``, `### 解答思路`, p.solution_outline)
  }
  return {
    markdown: lines.join("\n"),
    metadata: {
      given_count: p.given.length,
      find_count: p.find.length,
      hint_count: p.hints?.length ?? 0,
      has_solution: !!p.solution_outline,
    },
  }
}

export const problemCardTool = {
  id: "physics.problem_card",
  description:
    "Render a structured problem card with given / find / hint-ladder / (optional) solution. Use at the start of each new problem to anchor the dialogue.",
  parameters: ProblemCardParams,
  async execute(params: ProblemCardParamsT) {
    const r = problemCardCore(params)
    return { title: "题目卡片", output: r.markdown, metadata: r.metadata }
  },
}
