# 2026-09-10 · 学术汇报 PPT 参考实例（含全部配套资产）

本目录是 `skills/serif-academic-deck` 的**源实例归档**，用于资产保存与可追溯性。

不是技能本体，也不参与技能运行。技能只继承这份实例的**度量结果**（字号、锚点、
配色、栏宽），不继承其中任何内容、数据、图件或措辞。

归档范围是「这份 PPT 是怎么来的」的完整链条：成品、生成脚本、图件、表格、
出图脚本、写作背景与构建记录。共 **161 个文件，约 43 MB**。

---

## 目录结构

```
2026-09-10-academic-deck/
├── China_…_merged_final.pptx          成品（可编辑）
├── China_…_merged_final.pdf           成品渲染（GitHub 可直接预览）
├── China_…_slide_script_bilingual.md  配套中英双语讲稿
├── MANIFEST.sha256                    除本清单外全部文件的 SHA-256
├── build/                             生成链：脚本 + 版式计划 + 构建记录
│   └── README.md                      ← 先读这个，讲清每轮输入输出
├── figures/                           图件资产（23 个：13 PDF + 10 PNG）
├── tables/                            写入 deck 的数据表（8 个 CSV）
├── scripts/                           出图的 R 脚本（10 个）
└── docs/                              写作背景与数据溯源
    ├── research_brief.md
    └── source_log.md
```

---

## 成品

| 文件 | 大小 | 说明 |
|---|---:|---|
| `China_environment_NSDM_ERA5EX_extremes_species_merged_final.pptx` | 15.9 MB | 24 页，1280×720，可编辑 |
| `China_environment_NSDM_ERA5EX_extremes_species_merged_final.pdf` | 7.0 MB | 同内容渲染件 |
| `China_environment_NSDM_ERA5EX_extremes_species_merged_final_slide_script_bilingual.md` | 38 KB | 逐页中英双语口播稿 |

`.pptx` 与 `.md` 与源目录 `E:\CHECO26\Meeting20260910\revised\` 中的原件**字节一致**，
已用 SHA-256 逐文件比对确认。`.pdf` 为归档时新生成的渲染件。

---

## 配套资产

### `build/` — 生成链（112 个文件，3.2 MB）

最终稿不是从数据一次渲染的，而是在上一版 pptx 上**逐轮编辑**出来的。`build/` 保存了
八轮修改的全部脚本、每轮的逐页版式计划、改写前后的文本快照与模板审计记录。

完整说明见 **[`build/README.md`](build/README.md)** —— 里面有轮次表、每轮的输入输出、
各脚本后缀（`build_` / `finalize_` / `review_` / `verify_`）的职责，以及已知缺口。

### `figures/` — 图件（23 个，17 MB）

**每张图只留一份**：有矢量版的留矢量版，没有的才留位图。

| 格式 | 数量 | 说明 |
|---|---:|---|
| PDF | 13 | 矢量，可无损再编辑；这批同时删掉了同名 PNG |
| PNG | 10 | 只有位图版的图，无 PDF 可留 |

编号 `fig01`–`fig21` 对应正文图序，另有 `cetd_fig1_official.png`（引自第三方论文，见「许可」）。
`fig15`–`fig21` 七张是最终一轮 `build_merged_deck.mjs` 直接注入的，它们只有 PNG。

原始四种格式（PNG / PDF / SVG / TIFF，共 56 个文件 52 MB）仍在
`E:\CHECO26\Meeting20260910\figures\`，需要 SVG 源或 600 dpi 印刷母版时从那里取回。

### `tables/` — 数据表（8 个 CSV）

`environment_inventory`、`temporal_alignment`、`feasibility_matrix`、`extreme_dataset_coverage`、
`antoine_global_summary`、`china_fish_global_name_overlap`、`environment_dataset_audit`、
`china_dry_hot_annual_mean_1950_1959`。deck 里出现的表格数字均取自这些文件。

### `scripts/` — 出图脚本（10 个 R）

`analyze_and_plot.R`（首版主脚本）、`analyze_era5ex_china.R`、`plot_extremes_revised.R`、
`plot_era5ex_inventory_full.R`、`plot_dryhot_exposure.R`、`plot_extreme_species_extension.R`、
`plot_extreme_year_maps.R`、`rank_extreme_years.R`、`audit_era5ex_full.R`、`tmp_query_years.R`。

### `docs/` — 写作背景

`research_brief.md`（选题与研究要点）、`source_log.md`（数据源清单）。两者都是正文来源行的依据。

---

## 这份实例为什么值得留

它是 `serif-academic-deck` 技能全部常数的测量来源：

- **单一字体** —— 全文 202 个文本 run 全部为 Times New Roman，零例外
- **字号闭环** —— 正文 18–28 pt、页标题 41 pt（23 次）、大数字 58 pt（10 次）、封面 54 pt（3 次）
- **固定锚点** —— 左边距 72 px（29 个形状）、标题 y=42（23 次）、栏标签 y=155（13 次）、正文 y=220（12 次）
- **一色多样** —— 藏蓝 `#173B5F` 作标题与关键数字，灰阶承担层级，无装饰

它也暴露了三个缺陷，技能里是**修正**而不是照搬：

1. 右侧数字栏 x 在 804–858 之间漂移，翻页时大数字对不齐
2. 出现 4 个近似的漂移色（`#173E63`／`#2F628F`／`#536575`／`#70808D`），灰阶不统一
3. 6 处文本越过 72 px 右边距，最远到 x=1247（应止于 1208）

这三点肉眼几乎看不出，但用坐标量就能量到 —— 这也是技能里为什么要用
`scripts/audit_deck.py` 而不是靠看渲染图判断的原因。

---

## 已知缺口

如实记录，避免让人以为这里能一条命令重建：

- **中间版本的 pptx 未保存。** 每轮产物被后续轮次覆盖，只留下脚本。这份归档是完整的过程记录，不是可复现构建。
- 两个 40 MB 级中间备份、`node_modules`、逐页渲染 PNG 未纳入。
- `source_era5ex/` 是指向原始气候数据集的软链接，未纳入。
- 第三方论文的本地副本（`cetd_paper.pdf`、`cetd_article.html`）属他人版权，未纳入。
- 生成脚本使用绝对路径与外部依赖（`@oai/artifact-tool`、`presentations` skill），换机不可直接运行。

---

## 用法

- 想**看效果**：打开 `.pdf`，或用 PowerPoint 打开 `.pptx`
- 想**讲这一版**：`slide_script_bilingual.md` 是逐页口播稿，英文为口语化讲法
- 想**重现版式**：读 [`../skills/serif-academic-deck/SKILL.md`](../../skills/serif-academic-deck/SKILL.md) 与其中的构建库
- 想**追生成过程**：从 [`build/README.md`](build/README.md) 的轮次表进入

---

## 许可与来源

本实例由仓库作者本人制作，随仓库以 MIT 许可归档。其中引用或处理的数据集、图件与
第三方素材，版权归各原始提供方；尤其 `figures/cetd_fig1_official.png` 引自他人论文，
仅作归档留存，不再分发使用，如需再利用请自行确认其许可条款。
