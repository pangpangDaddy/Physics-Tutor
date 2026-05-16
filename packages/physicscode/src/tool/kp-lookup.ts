import { Schema } from "effect"
import KP_DATA from "../data/knowledge-points.json" with { type: "json" }

type KPEntry = {
  id: string
  title: string
  chapter_id: string
  chapter_title: string
  summary: string
  keywords: string[]
}

const INDEX: KPEntry[] = KP_DATA.chapters.flatMap((ch) =>
  ch.sections.map((s) => ({
    id: s.id,
    title: s.title,
    chapter_id: ch.id,
    chapter_title: ch.title,
    summary: s.summary,
    keywords: s.keywords,
  })),
)

export const KpLookupParams = Schema.Struct({
  query: Schema.String,
  limit: Schema.optional(Schema.Number),
})

export type KpLookupParamsT = Schema.Schema.Type<typeof KpLookupParams>
export type KpLookupResult = Omit<KPEntry, "keywords">

export function kpLookupCore(params: KpLookupParamsT): KpLookupResult[] {
  const q = params.query.trim().toLowerCase()
  const limit = params.limit ?? 5
  if (!q) return []
  const scored = INDEX.map((e) => {
    let score = 0
    if (e.keywords.some((k) => k.toLowerCase() === q)) score += 10
    if (e.keywords.some((k) => k.toLowerCase().includes(q))) score += 5
    if (e.title.toLowerCase().includes(q)) score += 4
    if (e.summary.toLowerCase().includes(q)) score += 1
    return { e, score }
  }).filter((x) => x.score > 0)
  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, limit).map(({ e }) => ({
    id: e.id,
    title: e.title,
    chapter_id: e.chapter_id,
    chapter_title: e.chapter_title,
    summary: e.summary,
  }))
}

export const kpLookupTool = {
  id: "physics.kp_lookup",
  description:
    "Search the high-school physics knowledge-point catalog (人教版). Use whenever a new concept comes up in the dialogue so the student gets a one-line refresher.",
  parameters: KpLookupParams,
  async execute(params: KpLookupParamsT) {
    const results = kpLookupCore(params)
    return {
      title: `查到 ${results.length} 个知识点`,
      output: results.length
        ? results.map((r) => `- **${r.title}** (${r.chapter_title})\n  ${r.summary}`).join("\n")
        : `未找到与「${params.query}」相关的高中物理知识点。`,
      metadata: { results },
    }
  },
}
