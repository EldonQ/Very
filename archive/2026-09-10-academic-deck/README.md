# 2026-09-10 · 学术汇报 PPT 参考实例

本目录是 `skills/serif-academic-deck` 的**源实例归档**，用于资产保存与可追溯性。

不是技能本体，也不参与技能运行。技能只继承这份实例的**度量结果**（字号、锚点、
配色、栏宽），不继承其中任何内容、数据、图件或措辞。

---

## 文件

| 文件 | 大小 | 说明 |
|---|---:|---|
| `China_environment_NSDM_ERA5EX_extremes_species_merged_final.pptx` | 15.9 MB | 原始演示文稿，24 页，1280×720，可编辑 |
| `China_environment_NSDM_ERA5EX_extremes_species_merged_final.pdf` | 7.0 MB | 同内容 PDF 渲染，供 GitHub 页面直接预览（GitHub 不能预览 pptx） |
| `China_environment_NSDM_ERA5EX_extremes_species_merged_final_slide_script_bilingual.md` | 38 KB | 配套中英双语讲解稿，24 页逐页对应 |
| `MANIFEST.sha256` | — | 本目录全部文件的 SHA-256，含本 README，用于校验完整性 |

`.pptx` 与 `.md` 与源目录 `E:\CHECO26\Meeting20260910\revised\` 中的原件**字节一致**，
已用 SHA-256 逐文件比对确认（见 `MANIFEST.sha256`）。`.pdf` 为归档时新生成的渲染件。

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

## 用法

- 想**看效果**：打开 `.pdf`，或用 PowerPoint 打开 `.pptx`
- 想**改自己的一版**：直接改 `.pptx`，或读 `../../skills/serif-academic-deck/SKILL.md` 用构建库重做
- 想**讲这一版**：`slide_script_bilingual.md` 是逐页口播稿，英文为口语化讲法

---

## 许可与来源

本实例由仓库作者本人制作，随仓库以 MIT 许可归档。其中引用或处理的数据集、图件与
第三方素材，版权归各原始提供方，如需再利用请自行确认其许可条款。
