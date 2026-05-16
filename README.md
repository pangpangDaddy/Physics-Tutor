# Physics-Tutor

> 高中物理苏格拉底式 AI 助教 · 基于 [opencode](https://github.com/anomalyco/opencode) agent 框架

**它是什么**：一个不直接给答案的高中物理 AI 老师。每道题先反问"研究对象是什么？参考系？涉及哪些原理？"，学生答错给提示阶梯（L1→L4），到 L4 才允许给完整解。自动调用受力图 / 单位检查 / 知识点检索 / 题目卡片四个工具。

## 快速开始

### 方式 A：在 opencode 里用（推荐）

需要预装 [opencode](https://github.com/anomalyco/opencode)，并配置任一 LLM provider（Anthropic / OpenAI / DashScope / 自托管 OpenAI-compatible 等）。

```bash
git clone git@github.com:pangpangDaddy/Physics-Tutor.git
cd Physics-Tutor
bun install                                  # 安装 packages/physicscode 依赖

# 启动 opencode TUI（自动加载 .opencode/agent/ + .opencode/plugin/）
opencode

# 在 agent picker 里选 @physics-tutor，开聊
```

或一次性问答：

```bash
opencode run --agent physics-tutor --model <provider>/<model> "我有道斜面题..."
```

### 方式 B：独立 CLI（无 opencode 依赖）

```bash
bun install
DASHSCOPE_API_KEY=sk-... bun run agent "我有道题：质量 2 kg 木块在 30 度光滑斜面上"
# 或：
ANTHROPIC_API_KEY=sk-ant-... bun run agent "..."
OPENAI_API_KEY=sk-... bun run agent "..."
```

### 试一下工具不接 LLM

```bash
bun run demo                                 # 跑 4 个工具 + prompt 加载
bun --cwd packages/physicscode test          # 26 unit tests
bun --cwd packages/physicscode typecheck
```

## 仓库结构

```
.opencode/
  agent/physics-tutor.md       # 苏格拉底式 system prompt（5 条硬规则 + L1–L4 提示阶梯）
  plugin/physics-tools.ts      # opencode 插件，把 4 个工具注册进 agent runtime
packages/physicscode/
  src/
    agent/physics-tutor.txt    # prompt 原文（供 standalone agent.ts 使用）
    tool/                      # 4 个纯函数工具
      kp-lookup.ts             #   - 知识点检索（人教版高中物理 40 KP）
      unit-check.ts            #   - SI 单位 / 量纲一致性检查
      force-diagram.ts         #   - JSON → SVG 受力图
      problem-card.ts          #   - 结构化题目卡片
    data/knowledge-points.json # 11 章 / 40 个高中物理知识点
  test/                        # 26 个单元测试
  script/
    demo.ts                    # 4 工具 + prompt 演示
    agent.ts                   # standalone 单文件 agent runner（不依赖 opencode）
docs/
  specs/                       # 设计文档（P1 MVP）
  plans/                       # 实现计划（含 P2-P4 骨架）
```

## 教学规则（硬约束）

1. **不直接给答案**——除非 `/answer` 或提示阶梯到 L4
2. **新题先问三件事**：研究对象 / 参考系 / 涉及定律
3. **L1–L4 提示阶梯**，不能跳级
4. 学生写出量纲不一致表达式 → 自动调 `physics_unit_check` 拦下
5. 结题反问总结 + 哪一步最易错

## 工具

| 工具 | 作用 |
|---|---|
| `physics_kp_lookup` | 高中物理知识点检索（人教版 40 KP） |
| `physics_unit_check` | SI 量纲一致性检查（自带解析器，支持 N/J/W/V/Ω 等衍生单位） |
| `physics_force_diagram` | JSON 描述 → SVG 受力图（支持斜面 / 地面背景） |
| `physics_problem_card` | 结构化题目卡片（含 L1–L4 提示阶梯） |

## 路线图

P1 MVP：当前版本（agent prompt + 4 工具 + 知识点数据）

P2 专业化：题目 OCR、错题本、知识点掌握度  
P3 游戏化：积分 / 连击榜 / 电子宠物养成  
P4 高阶：交互式仿真、家长老师面板、错题智能复习

详见 `docs/specs/2026-05-15-physicscode-design.md`。

## 致谢

构建于 [opencode](https://github.com/anomalyco/opencode) — Anomaly 的开源 AI 编码 agent 框架，MIT 协议。本仓库只包含教学 agent 与工具的源码，不打包任何 opencode 上游代码。

## License

MIT — 见 `LICENSE`。
