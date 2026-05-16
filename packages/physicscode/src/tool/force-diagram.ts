import { Schema } from "effect"

export const ForceDiagramParams = Schema.Struct({
  objects: Schema.Array(
    Schema.Struct({
      id: Schema.String,
      label: Schema.String,
      x: Schema.Number,
      y: Schema.Number,
    }),
  ),
  forces: Schema.Array(
    Schema.Struct({
      from: Schema.String,
      label: Schema.String,
      angle: Schema.Number,
      magnitude: Schema.Number,
      style: Schema.optional(Schema.Literals(["solid", "dashed"])),
    }),
  ),
  background: Schema.optional(Schema.Literals(["incline", "ground", "none"])),
})
export type ForceDiagramParamsT = Schema.Schema.Type<typeof ForceDiagramParams>

const CANVAS = 400
const CENTER = CANVAS / 2
const ARROW_UNIT = 80 // pixels per magnitude=1

export function forceDiagramCore(p: ForceDiagramParamsT): string {
  const byId = new Map(p.objects.map((o) => [o.id, o]))
  for (const f of p.forces) {
    if (!byId.has(f.from)) throw new Error(`force from unknown object: ${f.from}`)
  }

  const bg = renderBackground(p.background)
  const objs = p.objects
    .map(
      (o) =>
        `<g class="obj"><rect x="${CENTER + o.x - 24}" y="${CENTER - o.y - 24}" width="48" height="48" fill="#e3e8ee" stroke="#445" stroke-width="2"/><text x="${CENTER + o.x}" y="${CENTER - o.y + 6}" text-anchor="middle" font-size="16">${escape(o.label)}</text></g>`,
    )
    .join("")

  const arrows = p.forces
    .map((f) => {
      const obj = byId.get(f.from)!
      const ox = CENTER + obj.x
      const oy = CENTER - obj.y
      const rad = (f.angle * Math.PI) / 180
      const mag = Math.max(f.magnitude, 0.1)
      const len = mag * ARROW_UNIT
      const x2 = ox + Math.cos(rad) * len
      const y2 = oy - Math.sin(rad) * len
      const dash = f.style === "dashed" ? ` stroke-dasharray="4,4"` : ""
      const lx = ox + Math.cos(rad) * (len + 14)
      const ly = oy - Math.sin(rad) * (len + 14)
      return [
        `<line class="force" x1="${ox.toFixed(1)}" y1="${oy.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#c0392b" stroke-width="2"${dash} marker-end="url(#arrow)"/>`,
        `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" font-size="14" fill="#c0392b" text-anchor="middle">${escape(f.label)}</text>`,
      ].join("")
    })
    .join("")

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CANVAS} ${CANVAS}" width="${CANVAS}" height="${CANVAS}">`,
    `<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#c0392b"/></marker></defs>`,
    bg,
    objs,
    arrows,
    `</svg>`,
  ].join("")
}

function renderBackground(kind: ForceDiagramParamsT["background"]): string {
  if (kind === "incline") {
    return `<polygon class="incline" points="40,${CANVAS - 40} ${CANVAS - 40},${CANVAS - 40} ${CANVAS - 40},120" fill="#f4f1e8" stroke="#8a7" stroke-width="2"/>`
  }
  if (kind === "ground") {
    return `<line class="ground" x1="20" y1="${CANVAS - 60}" x2="${CANVAS - 20}" y2="${CANVAS - 60}" stroke="#557" stroke-width="2"/>`
  }
  return ""
}

const ESC: Record<string, string> = {
  "<": "&lt;",
  ">": "&gt;",
  "&": "&amp;",
  '"': "&quot;",
  "'": "&#39;",
}

function escape(s: string): string {
  return s.replace(/[<>&"']/g, (c) => ESC[c]!)
}

export const forceDiagramTool = {
  id: "physics.force_diagram",
  description:
    "Render a force / free-body diagram as inline SVG. ALWAYS use this instead of ASCII when multiple forces act on a body. Angle is in degrees (0=right, 90=up).",
  parameters: ForceDiagramParams,
  async execute(params: ForceDiagramParamsT) {
    const svg = forceDiagramCore(params)
    return {
      title: `受力图（${params.forces.length} 个力）`,
      output: svg,
      metadata: { svg, force_count: params.forces.length },
    }
  },
}
