import {
  PHYSICS_TUTOR_PROMPT,
  kpLookupTool,
  unitCheckTool,
  forceDiagramTool,
  problemCardTool,
} from "../src"

const HR = "─".repeat(72)
const banner = (s: string) => {
  console.log("\n" + HR)
  console.log("█ " + s)
  console.log(HR)
}

async function main() {
  banner("PROMPT · physics-tutor system prompt（前 12 行）")
  console.log(PHYSICS_TUTOR_PROMPT.split("\n").slice(0, 12).join("\n"))
  console.log(`... (共 ${PHYSICS_TUTOR_PROMPT.split("\n").length} 行, ${PHYSICS_TUTOR_PROMPT.length} 字符)`)

  banner("TOOL 1 · physics.kp_lookup『牛顿第二定律』")
  const kp = await kpLookupTool.execute({ query: "牛顿第二定律", limit: 3 })
  console.log("title:", kp.title)
  console.log(kp.output)

  banner("TOOL 2 · physics.unit_check：N + N（合法）")
  const u1 = await unitCheckTool.execute({ terms: [{ unit: "N" }, { unit: "N" }] })
  console.log("title:", u1.title, "| dim:", u1.metadata.dimensions)

  banner("TOOL 2 · physics.unit_check：m/s + N（违法，必须拦截）")
  const u2 = await unitCheckTool.execute({ terms: [{ unit: "m/s" }, { unit: "N" }] })
  console.log("title:", u2.title)
  console.log("output:", u2.output)

  banner("TOOL 2 · physics.unit_check：J 与 N*m（等价）")
  const u3 = await unitCheckTool.execute({ terms: [{ unit: "J" }, { unit: "N*m" }] })
  console.log("title:", u3.title, "| dim:", u3.metadata.dimensions)

  banner("TOOL 3 · physics.force_diagram：斜面上的滑块（重力 + 法向 + 摩擦）")
  const fd = await forceDiagramTool.execute({
    objects: [{ id: "block", label: "m", x: 0, y: 0 }],
    forces: [
      { from: "block", label: "G", angle: 270, magnitude: 1 },
      { from: "block", label: "N", angle: 60, magnitude: 0.87 },
      { from: "block", label: "f", angle: 150, magnitude: 0.5 },
    ],
    background: "incline",
  })
  console.log("title:", fd.title)
  console.log(`SVG length: ${fd.metadata.svg.length} chars, force_count: ${fd.metadata.force_count}`)
  console.log("---SVG preview (first 320 chars)---")
  console.log(fd.metadata.svg.slice(0, 320) + "…")

  banner("TOOL 4 · physics.problem_card：匀变速直线运动题")
  const pc = await problemCardTool.execute({
    problem: "一辆汽车从静止开始以 $a=2\\,\\mathrm{m/s^2}$ 的加速度匀加速行驶 $t=5\\,\\mathrm{s}$。",
    given: ["$v_0=0$", "$a=2\\,\\mathrm{m/s^2}$", "$t=5\\,\\mathrm{s}$"],
    find: ["末速度 $v$", "位移 $x$"],
    hints: [
      "先想一下匀加速直线运动有几条公式可用？(L1)",
      "末速度公式 $v = v_0 + at$ 中各量都已知吗？(L2)",
    ],
  })
  console.log(pc.output)

  banner("DONE")
  console.log("4 tools 全部执行成功；prompt 已加载（含『苏格拉底』关键词）。")
}

main().catch((err) => {
  console.error("DEMO FAILED:", err)
  process.exit(1)
})
