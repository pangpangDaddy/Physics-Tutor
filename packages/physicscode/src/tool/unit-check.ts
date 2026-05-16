import { Schema } from "effect"

// SI base dimensions: [M, L, T, I, Θ, N, J]
// (mass, length, time, current, temperature, amount, luminous intensity)
type Dim = [number, number, number, number, number, number, number]

const ZERO = (): Dim => [0, 0, 0, 0, 0, 0, 0]

const BASE: Record<string, Dim> = {
  kg: [1, 0, 0, 0, 0, 0, 0],
  g: [1, 0, 0, 0, 0, 0, 0],
  m: [0, 1, 0, 0, 0, 0, 0],
  cm: [0, 1, 0, 0, 0, 0, 0],
  km: [0, 1, 0, 0, 0, 0, 0],
  s: [0, 0, 1, 0, 0, 0, 0],
  A: [0, 0, 0, 1, 0, 0, 0],
  K: [0, 0, 0, 0, 1, 0, 0],
  mol: [0, 0, 0, 0, 0, 1, 0],
  cd: [0, 0, 0, 0, 0, 0, 1],
  "1": ZERO(),
  rad: ZERO(),
}

// Derived units expressed as base products. Add unit-friendly aliases as needed.
const DERIVED: Record<string, string> = {
  N: "kg*m/s^2",
  J: "kg*m^2/s^2",
  W: "kg*m^2/s^3",
  Pa: "kg/(m*s^2)",
  C: "A*s",
  V: "kg*m^2/(A*s^3)",
  Ω: "kg*m^2/(A^2*s^3)",
  Ohm: "kg*m^2/(A^2*s^3)",
  F: "A^2*s^4/(kg*m^2)",
  T: "kg/(A*s^2)",
  Hz: "1/s",
}

function add(a: Dim, b: Dim, sign = 1): Dim {
  return [
    a[0] + sign * b[0],
    a[1] + sign * b[1],
    a[2] + sign * b[2],
    a[3] + sign * b[3],
    a[4] + sign * b[4],
    a[5] + sign * b[5],
    a[6] + sign * b[6],
  ]
}

function scale(a: Dim, k: number): Dim {
  return [a[0] * k, a[1] * k, a[2] * k, a[3] * k, a[4] * k, a[5] * k, a[6] * k]
}

function eq(a: Dim, b: Dim): boolean {
  for (let i = 0; i < 7; i++) if (a[i] !== b[i]) return false
  return true
}

function tokenize(s: string): string[] {
  const out: string[] = []
  let i = 0
  while (i < s.length) {
    const c = s[i]!
    if (/\s/.test(c)) {
      i++
      continue
    }
    if (c === "*" || c === "/" || c === "^" || c === "(" || c === ")") {
      out.push(c)
      i++
      continue
    }
    // signed integer (only meaningful right after "^")
    if (c === "-" && i + 1 < s.length && /\d/.test(s[i + 1]!)) {
      let j = i + 1
      while (j < s.length && /\d/.test(s[j]!)) j++
      out.push(s.slice(i, j))
      i = j
      continue
    }
    if (/\d/.test(c)) {
      let j = i
      while (j < s.length && /\d/.test(s[j]!)) j++
      out.push(s.slice(i, j))
      i = j
      continue
    }
    if (/[A-Za-zΩ]/.test(c)) {
      let j = i
      while (j < s.length && /[A-Za-zΩ]/.test(s[j]!)) j++
      out.push(s.slice(i, j))
      i = j
      continue
    }
    throw new Error(`unexpected char "${c}" at ${i}`)
  }
  return out
}

function parse(input: string): Dim {
  const tokens = tokenize(input)
  let i = 0
  const peek = () => tokens[i]
  const eat = (t: string) => {
    if (tokens[i] !== t) throw new Error(`expected ${t} at pos ${i}`)
    i++
  }

  function parseExpr(): Dim {
    let lhs = parseTerm()
    while (peek() === "*" || peek() === "/") {
      const op = peek()!
      i++
      const rhs = parseTerm()
      lhs = op === "*" ? add(lhs, rhs) : add(lhs, rhs, -1)
    }
    return lhs
  }
  function parseTerm(): Dim {
    let base = parseFactor()
    if (peek() === "^") {
      i++
      const n = peek()
      if (!n || !/^-?\d+$/.test(n)) throw new Error("expected integer after ^")
      i++
      base = scale(base, parseInt(n, 10))
    }
    return base
  }
  function parseFactor(): Dim {
    const t = peek()
    if (!t) throw new Error("unexpected end of input")
    if (t === "(") {
      i++
      const inner = parseExpr()
      eat(")")
      return inner
    }
    i++
    if (BASE[t]) return [...BASE[t]] as Dim
    if (DERIVED[t]) return parse(DERIVED[t])
    throw new Error(`unknown unit: ${t}`)
  }

  const out = parseExpr()
  if (i !== tokens.length) throw new Error(`trailing tokens at ${i}`)
  return out
}

function formatDim(d: Dim): string {
  const names = ["kg", "m", "s", "A", "K", "mol", "cd"] as const
  const parts = d
    .map((x, i) => ({ name: names[i], pow: x }))
    .filter((p) => p.pow !== 0)
    .map((p) => (p.pow === 1 ? p.name : `${p.name}^${p.pow}`))
  return parts.length ? parts.join("·") : "1"
}

export const UnitCheckParams = Schema.Struct({
  terms: Schema.Array(
    Schema.Struct({
      unit: Schema.String,
      value: Schema.optional(Schema.Number),
    }),
  ),
})
export type UnitCheckParamsT = Schema.Schema.Type<typeof UnitCheckParams>

export type UnitCheckResult = {
  ok: boolean
  dimensions: string
  suggestion?: string
}

export function unitCheckCore(params: UnitCheckParamsT): UnitCheckResult {
  const dims: Dim[] = []
  for (const t of params.terms) {
    try {
      dims.push(parse(t.unit))
    } catch (err) {
      return {
        ok: false,
        dimensions: "unknown",
        suggestion: `无法识别单位「${t.unit}」：${(err as Error).message}`,
      }
    }
  }
  if (dims.length === 0) return { ok: true, dimensions: "1" }
  const first = dims[0]!
  const allEqual = dims.every((d) => eq(d, first))
  return {
    ok: allEqual,
    dimensions: formatDim(first),
    suggestion: allEqual
      ? undefined
      : `各项量纲不一致：${dims.map(formatDim).join(" vs ")}。检查公式：是否漏乘了某个量？`,
  }
}

export const unitCheckTool = {
  id: "physics.unit_check",
  description:
    "Check SI dimensional consistency across one or more physics expressions. Call whenever the student writes an equation or adds two quantities with different units (e.g. m/s + N).",
  parameters: UnitCheckParams,
  async execute(params: UnitCheckParamsT) {
    const r = unitCheckCore(params)
    return {
      title: r.ok ? "单位一致" : "单位不一致",
      output: r.ok ? `量纲：${r.dimensions}` : `量纲不一致 (${r.dimensions})。${r.suggestion ?? ""}`,
      metadata: r,
    }
  },
}
