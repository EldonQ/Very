# 构建链 / How the deck was generated

这份目录保存的是**生成过程**，不是生成结果。结果在上一层：`../China_environment_NSDM_ERA5EX_extremes_species_merged_final.pptx`。

理解这些脚本只需要一件事：**每一轮都是「打开上一版 pptx → 改若干页 → 另存一版」**，
不是从数据一次性渲染出来。所以链上每一环的输入都是上一环的输出，图件与表格只在特定轮次被注入。

---

## 每轮的固定动作

| 后缀 | 做什么 |
|---|---|
| `build_*.mjs` / `revise_*.mjs` | 导入上一版 deck，改页、换图、重排，写出 candidate pptx |
| `finalize_*.mjs` | 校验 candidate 并晋升为正式文件，输出 `validation_final.json` 回执 |
| `review_*.mjs` | 重新导入正式文件，断言页数，逐页导出 PNG 供目视复核 |
| `verify_*.mjs` | 只读校验：页数、文本框内容、往返一致性 |
| `inspect_*.mjs` / `dump_*.mjs` | 把源 deck 的形状与文本 dump 成 ndjson / 纯文本，供改写前比对 |

`build_*` 与 `finalize_*` 必须成对执行；只跑前者得到的是 candidate，不是交付件。

---

## 轮次

按脚本内声明的 `source` → `outPptx` 整理，日期为文件时间。

| 轮次 | 日期 | 脚本 | 输入 → 输出 |
|---|---|---|---|
| 首建 | 09-01 | `build_deck.mjs` | `template-starter.pptx` → `revised/…final.pptx` |
| 补极端值 | 09-06 | `full_extremes/build_full_extremes.mjs` + `finalize_full_extremes.mjs` | 前一版 → 增补极端值页 |
| 单页重排 | 09-07 | `slide15_revision/revise_slide15.mjs` + `finalize_slide15_revision.mjs` | 前一版 → `…_full_slide15_revised.pptx` |
| 物种段落改写 | 09-07 | `extremes_species_revision/build_revision.mjs` + `finalize_revision.mjs` | `…_full_slide15_revised.pptx` → `…_extremes_species_revised_final.pptx` |
| 聚焦极端值 | 09-08 | `extremes_focused/build_extremes_focused.mjs` | `…_extremes_species_revised_final.pptx` → `…_extremes_focused.pptx` |
| 口语化改写 | 09-09 | `student_talk_language_revision/revise_ppt.mjs` + `finalize.mjs` | 合并稿 → `…_student_talk_revised.pptx`（32 页变体） |
| **合并定稿** | 09-09 | **`extremes_focused/build_merged_deck.mjs`** | `…_extremes_species_revised_final.pptx` → **`…_merged_final.pptx`（即归档的这一版）** |
| 讲稿备注 | 09-09 | `extremes_focused/notes_v24.mjs` + `apply_notes_v24.mjs` | 定稿 → 写入逐页备注（与 pptx 的修改时间同为 20:03） |

最后一轮 `build_merged_deck.mjs` 是这份归档的直接来源：它注入 `figures/fig15`–`fig21`
七张图，并写出 `layout_merged/` 与 `preview_merged/`。

---

## 记录性文件

| 文件 | 内容 |
|---|---|
| `template-audit.txt` | 对源模板 deck 的字体、留白、层级审计结论 |
| `template-frame-map.json` | 模板各页形状与占位的映射 |
| `deviation-log.txt` | 相对模板的每一处偏离及其理由（逐页记录） |
| `template-starter.pptx` | 首建时使用的模板文件 |
| `qa/template-*-check.{json,txt}` | 模板保真度的自动检查回执 |
| `final-layout/slide-NN.layout.json` | 首建的逐页版式计划 |
| `extremes_focused/layout/`、`layout_merged/` | 最终一轮的逐页版式计划（32 张） |
| `extremes_focused/*.inspect.ndjson` | 改写前后的文本快照，用于比对文案改动 |
| `extremes_focused/montage*.png` | 逐页缩略图拼版，目视复核用 |

---

## 已知缺口（如实记录）

- **中间版本的 pptx 没有保存**。每轮的产物（`…_extremes_focused.pptx`、`…_student_talk_revised.pptx` 等）
  已被后续轮次覆盖或移走，只留下脚本。因此这份归档**不能一条命令重建**，它是完整的过程记录，不是 CI 可复现的构建。
- 两个 40 MB 级的中间备份（`backup_merged_before_notes3.pptx`、`backup_v24_before_notes.pptx`）
  与 `node_modules`、逐页渲染 PNG 未纳入归档。
- `cetd_paper.pdf`、`cetd_article.html` 是第三方论文的本地副本，属他人版权，未归档。
- `source_era5ex/` 是指向原始数据集（约 `E:\1950-2025年全球极端气候数据集`）的软链接，未归档。
- **图件每个只留一份**（有 PDF 留 PDF，共 23 个）。首建脚本 `build_deck.mjs` 读的是
  `figures/fig01`–`fig05` 的 **PNG**，这几个 PNG 已按上述规则删除，所以它无法直接重跑；
  `build_merged_deck.mjs` 用的 `fig15`–`fig21` 只有 PNG，仍在。需要恢复时从
  `E:\CHECO26\Meeting20260910\figures\` 取回即可。
- 脚本内为**绝对路径**（`E:/CHECO26/Meeting20260910/...`），换机器需改 `root` 常量。
  依赖 `@oai/artifact-tool` 与 `presentations` skill 的 `finalizePresentation`，两者均不在本仓库内。
