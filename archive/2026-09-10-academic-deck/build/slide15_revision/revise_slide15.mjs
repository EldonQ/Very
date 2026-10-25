import fs from "node:fs/promises";
import { FileBlob, PresentationFile } from "@oai/artifact-tool";

const ROOT = "E:/CHECO26/Meeting20260910";
const SOURCE = `${ROOT}/revised/China_environment_NSDM_ERA5EX_full.pptx`;
const BUILD = `${ROOT}/build/slide15_revision`;
const CANDIDATE = `${BUILD}/candidate_slide15_revised.pptx`;

const replacements = [
  ["sh/547mhg3m", "A China-focused analysis", "SDM applications with our China datasets"],
  ["sh/k3y5ov21", "Main question", "Scientific questions"],
  [
    "sh/76p4jqls",
    "Where do climate exposure and suitable areas change across China?\n\nFirst scenario: climate and land use in 2030\n\nCompare well-sampled taxonomic groups",
    "Where are current suitable areas and biodiversity hotspots?\n\nWhich environmental drivers matter most across species and regions?\n\nHow will ranges and community composition change under future scenarios?",
  ],
  ["sh/65gnqlk7", "Start with adequate records.", "Outputs: suitability, richness and turnover."],
  [
    "sh/t87ml0ji",
    "Report change together with model spread and gaps in coverage.",
    "Range shifts and uncertainty across species, scenarios and models.",
  ],
  ["sh/s7y5sv2x", "Later extension", "Model options"],
  [
    "sh/na5476l8",
    "Add annual histories of heat, drought and heavy rainfall.\n\nTest single events against compound events.",
    "Use N-SDM for scalable multi-species modelling, temporal matching and future projections.\n\nCompare with MaxEnt, GAM, random forest and boosted trees.",
  ],
  [
    "sh/m9c3e1kn",
    "Add extreme-event variables after the baseline N-SDM workflow is stable.",
    "Use the same records, predictor groups, background points and spatial cross-validation for every model.",
  ],
];

const notes = [
  "English",
  "The environmental layers and cleaned occurrence records shown earlier already support a China-wide SDM programme. First, we can map current suitable areas and biodiversity hotspots. Second, we can test which environmental themes explain distributions and whether the main drivers differ among species and regions. Third, the future climate and land-use layers allow us to estimate range contraction, expansion, shifts in richness and community turnover, and to identify species or regions with high projected loss. N-SDM is suitable for reproducible modelling across many species, temporal matching and future projections. It should not be the only benchmark. We can compare its results with independent MaxEnt, GAM, random forest and boosted-tree models using the same records, predictor groups, background points and spatial cross-validation. Agreement and disagreement among models should be reported as part of the result.",
  "",
  "中文",
  "前面展示的中国环境变量和清洗后的物种分布记录，已经能够直接支持全国尺度的 SDM 研究。第一，可以绘制当前适生区和生物多样性热点。第二，可以检验不同环境主题对物种分布的解释作用，并比较主要驱动因子在物种和区域之间是否不同。第三，结合未来气候与土地利用数据，可以估计适生区收缩、扩张、物种丰富度变化和群落周转，并识别预测损失较大的物种或区域。N-SDM 适合开展多物种可重复建模、时间匹配和未来情景预测，但不应只依赖一种建模框架。我们可以使用相同的物种记录、变量组、背景点和空间交叉验证，将 N-SDM 结果与独立运行的 MaxEnt、GAM、随机森林和提升树模型进行比较。模型之间的一致与分歧都应作为研究结果的一部分进行报告。",
  "",
  "[Sources]",
  "- N-SDM/README.md",
  "- N-SDM/species_prep/docs/species_prep_decision.md",
  "- CHnsdm/N-SDM-2.0.2/README.md",
  "- Meeting20260910/research_brief.md",
].join("\n");

function parseInspect(ndjson) {
  return String(ndjson || "").trim().split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));
}

async function writeBlob(filePath, blob) {
  await fs.writeFile(filePath, new Uint8Array(await blob.arrayBuffer()));
}

await fs.mkdir(BUILD, { recursive: true });
const presentation = await PresentationFile.importPptx(await FileBlob.load(SOURCE));
if (presentation.slides.count !== 22) throw new Error(`Expected 22 slides, found ${presentation.slides.count}`);

const before = parseInspect((await presentation.inspect({
  kind: "slide,textbox,notes",
  maxChars: 300000,
})).ndjson);
const slide15 = before.find((record) => record.kind === "slide" && record.slide === 15);
if (!slide15 || slide15.id !== "sl/vaxsvy10") throw new Error("Slide 15 anchor does not match the inspected source");

for (const [id, oldText, newText] of replacements) {
  const record = before.find((item) => item.id === id && item.slide === 15);
  if (!record || record.text !== oldText) throw new Error(`Source text mismatch for ${id}`);
  const shape = presentation.resolve(id);
  shape.text = newText;
}

const px = (pt) => pt * 96 / 72;
const setTextStyle = (id, { size, color, bold = false }) => {
  presentation.resolve(id).text.style = {
    typeface: "Calibri",
    fontSize: px(size),
    color,
    bold,
    alignment: "left",
    verticalAlignment: "top",
    autoFit: "none",
  };
};

setTextStyle("sh/547mhg3m", { size: 41, color: "#173E63", bold: true });
setTextStyle("sh/k3y5ov21", { size: 27, color: "#2F628F", bold: true });
setTextStyle("sh/76p4jqls", { size: 19, color: "#173E63" });
setTextStyle("sh/65gnqlk7", { size: 18, color: "#536575" });
setTextStyle("sh/t87ml0ji", { size: 18, color: "#536575" });
setTextStyle("sh/s7y5sv2x", { size: 27, color: "#2F628F", bold: true });
setTextStyle("sh/na5476l8", { size: 19, color: "#17232E" });
setTextStyle("sh/m9c3e1kn", { size: 18, color: "#536575" });

presentation.resolve("nt/vaxsvy10").setText(notes);
presentation.resolve("nt/vaxsvy10").setVisible(true);

const editedSlide = presentation.resolve("sl/vaxsvy10");
await writeBlob(`${BUILD}/after_slide15.png`, await editedSlide.export({ format: "png", scale: 2 }));
const layout = await editedSlide.export({ format: "layout" });
await fs.writeFile(`${BUILD}/after_slide15.layout.json`, await layout.text());

await (await PresentationFile.exportPptx(presentation)).save(CANDIDATE);
const after = await presentation.inspect({
  target: { id: "sl/vaxsvy10", beforeLines: 0, afterLines: 12 },
  kind: "slide,textbox,notes",
  maxChars: 12000,
});
await fs.writeFile(`${BUILD}/after_slide15.inspect.ndjson`, after.ndjson);
console.log(CANDIDATE);
