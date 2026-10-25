import fs from "node:fs/promises";
import path from "node:path";
import { FileBlob, PresentationFile } from "@oai/artifact-tool";

const ROOT = "E:/CHECO26/Meeting20260910";
const SOURCE = `${ROOT}/revised/China_environment_NSDM_extremes_revised.pptx`;
const TMP = `${ROOT}/build/full_extremes`;
const CANDIDATE = `${TMP}/candidate_full_extremes.pptx`;
const PREVIEW = `${TMP}/preview`;
const LAYOUT = `${TMP}/layout`;

const assets = {
  inventory: `${ROOT}/figures/fig09_era5ex_inventory_full.png`,
  trends: `${ROOT}/figures/fig10_china_extreme_trends.png`,
  dryHotMap: `${ROOT}/figures/fig11_dry_hot_change_china.png`,
  rx1dayMap: `${ROOT}/figures/fig12_rx1day_change_china.png`,
};

const sourceLabel = (source) => source.replace(/E:\/CHECO26\//gi, "");

const notes = (en, zh, sources) => [
  "English",
  en,
  "",
  "中文",
  zh,
  "",
  "[Sources]",
  ...sources.map((source) => `- ${sourceLabel(source)}`),
].join("\n");

const specs = {
  18: {
    texts: [
      "ERA5-EX full collection",
      "34",
      "annual indices\nof climate extremes",
      "26 standard indices\n8 compound-event indices\n1950 to 2025, annual, 0.1°\n5.24 GiB",
      "R95p and R99p end in 2024. Twenty-five files omit a units attribute.",
    ],
    sizes: [41, 58, 22, 21, 18],
    bold: [0, 1],
    image: assets.inventory,
    layout: "standard",
    note: notes(
      "We now have the complete ERA5-EX collection rather than the earlier ten-year example. The annual-index files occupy 5.24 gigabytes and contain 34 indices on a nominal 0.1-degree global grid. Twenty-six describe standard temperature, precipitation or wet-dry extremes, and eight describe compound events. Thirty-two files extend through 2025. R95p and R99p stop in 2024. Twenty-five files omit a units attribute, so units and grid metadata need normalization before stacking variables.",
      "我们现在已有完整的 ERA5-EX 数据，而不再只是早期的十年样例。年度指标文件约 5.24 GB，包含 34 个全球 0.1° 指标，其中 26 个描述常规温度、降水或干湿极端，8 个描述复合事件。32 个文件覆盖到 2025 年，R95p 和 R99p 只到 2024 年。另有 25 个文件缺少单位属性，因此在叠加变量前需要统一单位和网格元数据。",
      [
        "ERA5-EX, https://doi.org/10.6084/m9.figshare.31812172",
        "Meeting20260910/extremes_full/era5ex_audit.md",
        "Meeting20260910/extremes_full/era5ex_inventory.csv",
      ]
    ),
  },
  19: {
    texts: [
      "Three China-wide trends from 1950 to 2025",
      "Area-weighted national means. Blue shows the 11-year mean and orange shows the linear trend.",
    ],
    sizes: [41, 19],
    bold: [0],
    image: assets.trends,
    layout: "trend",
    note: notes(
      "These three indicators represent heat intensity, heavy rainfall and a compound hot-dry event. Across China, annual hottest-day temperature increased by 0.17 degrees Celsius per decade, and dry-hot event days increased by 1.63 days per decade. Both trends have p values below 0.001. The wettest-day index changed by minus 0.23 millimetres per decade with p equal to 0.051, so the national linear trend does not meet the 0.05 threshold. The annual means use fractional boundary coverage and cell-area weights.",
      "这三个指标分别代表高温强度、强降水和干热复合事件。中国区域年最高温每十年上升 0.17 摄氏度，干热事件每十年增加 1.63 天，两者的 p 值均小于 0.001。单日最大降水每十年变化为负 0.23 mm，p 值为 0.051，因此全国线性趋势未达到 0.05 显著性阈值。所有全国均值均采用边界覆盖比例和栅格面积加权。",
      [
        "ERA5-EX, https://doi.org/10.6084/m9.figshare.31812172",
        "Meeting20260910/extremes_full/china_annual_means_34_indices.csv",
        "Meeting20260910/scripts/analyze_era5ex_china.R",
      ]
    ),
  },
  20: {
    texts: [
      "Dry-hot event days increased nationally",
      "+7.77 days",
      "1996 to 2025 minus 1951 to 1980",
      "+1.63 days per decade\np < 0.001",
      "99.1% of mapped China land area increased. The magnitude varies among regions.",
    ],
    sizes: [41, 36, 18, 22, 18],
    bold: [0, 1],
    image: assets.dryHotMap,
    layout: "map",
    note: notes(
      "This map compares two thirty-year periods. The area-weighted China mean for 1996 to 2025 is 7.77 dry-hot days higher than the mean for 1951 to 1980. The full annual series increases by 1.63 days per decade with p below 0.001. Red indicates an increase and blue indicates a decrease. An increase occurs across 99.1 percent of the mapped China land area, although the magnitude varies among regions.",
      "这张图比较两个三十年时段。1996 至 2025 年的中国面积加权均值比 1951 至 1980 年高 7.77 个干热事件日。完整年度序列每十年增加 1.63 天，p 值小于 0.001。红色表示增加，蓝色表示减少。中国陆地区域中有 99.1% 的制图面积出现增加，但不同地区的增幅存在差异。",
      [
        "ERA5-EX dry-hot annual index, https://doi.org/10.6084/m9.figshare.31812172",
        "Meeting20260910/extremes_full/map_inputs/dry_hot_change.tif",
        "Meeting20260910/extremes_full/map_area_change_summary.csv",
        "Meeting20260910/scripts/analyze_era5ex_china.R",
      ]
    ),
  },
  21: {
    texts: [
      "Wettest-day changes differ by region",
      "−0.90 mm",
      "1996 to 2025 minus 1951 to 1980",
      "−0.23 mm per decade\np = 0.051",
      "47.7% of mapped area increased and 52.3% decreased. The national mean hides this contrast.",
    ],
    sizes: [41, 36, 18, 22, 18],
    bold: [0, 1],
    image: assets.rx1dayMap,
    layout: "map",
    note: notes(
      "For annual maximum one-day precipitation, the area-weighted national difference between the two periods is minus 0.90 millimetres. The linear trend is minus 0.23 millimetres per decade with p equal to 0.051, so we should not describe a clear China-wide decrease at the 0.05 level. Across the mapped land area, 47.7 percent increased and 52.3 percent decreased. The spatial contrast is more informative than the national mean.",
      "对于年最大单日降水，两个时段的中国面积加权差值为负 0.90 mm。线性趋势为每十年负 0.23 mm，p 值为 0.051，因此不能在 0.05 水平上表述为明确的全国下降。制图陆地区域中有 47.7% 增加、52.3% 减少，空间对比比单一全国均值更有信息。",
      [
        "ERA5-EX RX1day annual index, https://doi.org/10.6084/m9.figshare.31812172",
        "Meeting20260910/extremes_full/map_inputs/RX1day_change.tif",
        "Meeting20260910/extremes_full/map_area_change_summary.csv",
        "Meeting20260910/scripts/analyze_era5ex_china.R",
      ]
    ),
  },
  22: {
    texts: [
      "Using ERA5-EX in the China analysis",
      "Historical exposure",
      "Link occurrence records from 1991 onward to annual indices or to the preceding five-year mean.\n\nKeep event frequency and intensity as separate variables.",
      "Compare one-, five- and ten-year windows.",
      "Use only climate years available before each occurrence.",
      "Model strategy",
      "Do not enter all 34 indices together.\n\nChoose one or two indicators per mechanism, then screen correlation and spatial coverage.",
      "First test: TXx, RX1day and dry-hot days alongside the baseline environmental set.",
    ],
    sizes: [41, 27, 21, 19, 19, 27, 21, 19],
    bold: [0, 1, 5],
    layout: "twoColumn",
    note: notes(
      "ERA5-EX can now move from a descriptive example to a model input. For each occurrence, we can summarize extremes in the same year or over a preceding window. I suggest comparing one, five and ten years. We should not feed all 34 indices into N-SDM. Instead, we can preselect indicators for heat, heavy rain, wet-dry persistence and compound events, screen correlation, and compare the result with the baseline model. A practical first test uses TXx, RX1day and dry-hot days because they represent three distinct mechanisms and have complete coverage through 2025.",
      "ERA5-EX 现在可以从描述性案例转为模型输入。对于每条物种记录，可以汇总同年极端指标，也可以使用之前若干年的窗口，我建议比较一年、五年和十年。不能把 34 个指标全部直接放入 N-SDM，而应围绕高温、强降水、干湿持续性和复合事件预选变量，再筛查相关性，并与基线模型比较。第一轮可测试 TXx、RX1day 和干热事件日，因为它们代表三种不同机制，而且都完整覆盖到 2025 年。",
      [
        "ERA5-EX, https://doi.org/10.6084/m9.figshare.31812172",
        "Meeting20260910/extremes_full/era5ex_china_analysis.md",
        "Meeting20260910/extremes_full/china_index_trends_summary.csv",
      ]
    ),
  },
};

function parseInspect(ndjson) {
  return String(ndjson || "").trim().split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));
}

const pxFromPt = (pt) => pt * 96 / 72;

function setBox(shape, left, top, width, height) {
  shape.position = { left, top, width, height };
}

async function replaceImage(presentation, slide, imageRecord, filePath, position) {
  presentation.resolve(imageRecord.id).delete();
  const bytes = new Uint8Array(await fs.readFile(filePath));
  return slide.images.add({
    blob: bytes,
    contentType: "image/png",
    alt: path.basename(filePath),
    fit: "contain",
    position,
  });
}

async function writeBlob(filePath, blob) {
  await fs.writeFile(filePath, new Uint8Array(await blob.arrayBuffer()));
}

function applyLayout(spec, boxes, image) {
  setBox(boxes[0], 72, 42, 1136, 76);

  if (spec.layout === "standard") {
    setBox(boxes[1], 790, 145, 390, 82);
    setBox(boxes[2], 794, 230, 400, 58);
    setBox(boxes[3], 794, 295, 400, 205);
    setBox(boxes[4], 794, 545, 405, 105);
    image.position = { left: 55, top: 145, width: 700, height: 500 };
    return;
  }

  if (spec.layout === "trend") {
    setBox(boxes[1], 95, 595, 1090, 44);
    image.position = { left: 55, top: 145, width: 1170, height: 420 };
    return;
  }

  if (spec.layout === "map") {
    setBox(boxes[1], 920, 160, 300, 70);
    setBox(boxes[2], 924, 232, 290, 52);
    setBox(boxes[3], 920, 330, 300, 95);
    setBox(boxes[4], 920, 510, 300, 125);
    image.position = { left: 45, top: 145, width: 850, height: 505 };
    return;
  }

  if (spec.layout === "twoColumn") {
    setBox(boxes[1], 75, 155, 520, 48);
    setBox(boxes[2], 75, 220, 520, 250);
    setBox(boxes[3], 75, 500, 520, 42);
    setBox(boxes[4], 75, 570, 520, 75);
    setBox(boxes[5], 675, 155, 525, 48);
    setBox(boxes[6], 675, 220, 525, 260);
    setBox(boxes[7], 675, 550, 525, 85);
  }
}

async function main() {
  await fs.mkdir(TMP, { recursive: true });
  await fs.mkdir(PREVIEW, { recursive: true });
  await fs.mkdir(LAYOUT, { recursive: true });

  const presentation = await PresentationFile.importPptx(await FileBlob.load(SOURCE));
  if (presentation.slides.count !== 19) throw new Error(`Expected 19 source slides, found ${presentation.slides.count}`);

  const old18 = presentation.slides.getItem(17);
  const old19 = presentation.slides.getItem(18);
  const slide18 = old18.duplicate();
  const slide19 = old19.duplicate();
  const slide20 = old19.duplicate();
  const slide21 = old19.duplicate();
  const slide22 = presentation.slides.getItem(14).duplicate();

  old19.delete();
  old18.delete();
  slide18.moveTo(18);
  slide19.moveTo(19);
  slide20.moveTo(20);
  slide21.moveTo(21);
  slide22.moveTo(22);

  if (presentation.slides.count !== 22) throw new Error(`Expected 22 slides, found ${presentation.slides.count}`);

  const snapshot = await presentation.inspect({ kind: "slide,textbox,image,notes", maxChars: 220000 });
  const records = parseInspect(snapshot.ndjson);

  for (let slideNo = 18; slideNo <= 22; slideNo += 1) {
    const spec = specs[slideNo];
    const slide = presentation.slides.getItem(slideNo - 1);
    const slideRecords = records.filter((record) => record.slide === slideNo);
    let textRecords = slideRecords.filter((record) => record.kind === "textbox");

    if (spec.layout === "trend") {
      if (textRecords.length !== 5) throw new Error(`Slide ${slideNo}: expected 5 template text boxes`);
      for (const record of textRecords.slice(2)) presentation.resolve(record.id).delete();
      textRecords = textRecords.slice(0, 2);
    }

    if (textRecords.length !== spec.texts.length) {
      throw new Error(`Slide ${slideNo}: ${textRecords.length} text boxes but ${spec.texts.length} values`);
    }

    const boxes = textRecords.map((record) => presentation.resolve(record.id));
    for (let i = 0; i < boxes.length; i += 1) {
      const shape = boxes[i];
      shape.text = spec.texts[i];
      shape.text.fontSize = pxFromPt(spec.sizes[i]);
      shape.text.autoFit = "none";
      if (spec.texts[i].length > 0) shape.text.getRange(0, spec.texts[i].length).bold = spec.bold.includes(i);
    }

    let image = null;
    if (spec.image) {
      const imageRecord = slideRecords.find((record) => record.kind === "image");
      if (!imageRecord) throw new Error(`Slide ${slideNo}: image slot missing`);
      image = await replaceImage(presentation, slide, imageRecord, spec.image, { left: 50, top: 145, width: 850, height: 500 });
    }

    applyLayout(spec, boxes, image);
    slide.speakerNotes.textFrame.setText(spec.note);
    slide.speakerNotes.setVisible(true);
  }

  for (let i = 0; i < presentation.slides.count; i += 1) {
    const slide = presentation.slides.getItem(i);
    const stem = `slide-${String(i + 1).padStart(2, "0")}`;
    await writeBlob(`${PREVIEW}/${stem}.png`, await presentation.export({ slide, format: "png", scale: 1.5 }));
    const layout = await slide.export({ format: "layout" });
    await fs.writeFile(`${LAYOUT}/${stem}.layout.json`, await layout.text());
  }

  await (await PresentationFile.exportPptx(presentation)).save(CANDIDATE);
  const inspect = await presentation.inspect({ kind: "slide,textbox,image,notes", maxChars: 220000 });
  await fs.writeFile(`${TMP}/candidate_full_extremes.inspect.ndjson`, inspect.ndjson);
  console.log(CANDIDATE);
}

await main();
