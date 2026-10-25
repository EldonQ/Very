import fs from "node:fs/promises";
import path from "node:path";
import { FileBlob, PresentationFile } from "@oai/artifact-tool";

const root = "E:/CHECO26/Meeting20260910";
const source = `${root}/revised/China_environment_NSDM_ERA5EX_full_slide15_revised.pptx`;
const buildDir = `${root}/build/extremes_species_revision`;
const candidate = `${buildDir}/candidate_extremes_species_revision.pptx`;
const previewDir = `${buildDir}/candidate_preview`;
const layoutDir = `${buildDir}/candidate_layout`;

const assets = {
  heat: `${root}/figures/fig13_heat_dimensions_china.png`,
  compound: `${root}/figures/fig14_compound_event_shift_china.png`,
};

const sources = {
  sourceLog: ["Meeting20260910/source_log.md"],
  variables: ["N-SDM/00_docs/variable_dictionary.csv", "Meeting20260910/scripts/analyze_and_plot.R"],
  environmentQc: ["N-SDM/00_docs/variable_dictionary.csv", "Visualization/environment_qc"],
  speciesCoverage: ["MeetingSpecies/tables/key_results.txt", "MeetingSpecies/figures/fig_spatial_coverage_100km.png"],
  speciesTime: ["MeetingSpecies/tables/temporal_composition.csv", "N-SDM/species_prep/docs/species_prep_decision.md"],
  speciesSurvival: ["MeetingSpecies/tables/species_sample_survival.csv", "MeetingSpecies/figures/fig_species_sample_survival.png"],
  speciesPrep: ["N-SDM/species_prep/docs/species_prep_decision.md", "N-SDM/species_prep/AntoineReSpecies.txt"],
  globalOccurrence: ["MeetingSpecies/RE Further communication on global distribution data.txt", "MeetingSpecies/species_summary_1990_2026.csv"],
  sdm: ["N-SDM/README.md", "N-SDM/species_prep/docs/species_prep_decision.md", "CHnsdm/N-SDM-2.0.2/README.md"],
  computing: ["CHnsdm/Reply_to_Antoine_Computing_Environment.md"],
  extremeAudit: ["ERA5-EX, https://doi.org/10.6084/m9.figshare.31812172", "Meeting20260910/extremes_full/era5ex_audit.md", "Meeting20260910/extremes_full/era5ex_inventory.csv"],
  extremeTrends: ["ERA5-EX, https://doi.org/10.6084/m9.figshare.31812172", "Meeting20260910/extremes_full/china_annual_means_34_indices.csv", "Meeting20260910/extremes_full/china_index_trends_summary.csv"],
  heat: ["ERA5-EX, https://doi.org/10.6084/m9.figshare.31812172", "Meeting20260910/extremes_full/heat_dimensions_annual.csv", "Meeting20260910/extremes_full/heat_dimensions_summary.csv", "Meeting20260910/scripts/plot_extreme_species_extension.R"],
  compound: ["ERA5-EX, https://doi.org/10.6084/m9.figshare.31812172", "Meeting20260910/extremes_full/compound_event_period_change.csv", "Meeting20260910/scripts/plot_extreme_species_extension.R"],
  dryHot: ["ERA5-EX dry-hot annual index, https://doi.org/10.6084/m9.figshare.31812172", "Meeting20260910/extremes_full/map_inputs/dry_hot_change.tif", "Meeting20260910/extremes_full/map_area_change_summary.csv", "Meeting20260910/scripts/analyze_era5ex_china.R"],
  rainfall: ["ERA5-EX RX1day annual index, https://doi.org/10.6084/m9.figshare.31812172", "Meeting20260910/extremes_full/map_inputs/RX1day_change.tif", "Meeting20260910/extremes_full/map_area_change_summary.csv", "Meeting20260910/scripts/analyze_era5ex_china.R"],
  questions: ["ERA5-EX, https://doi.org/10.6084/m9.figshare.31812172", "MeetingSpecies/tables/temporal_composition.csv", "MeetingSpecies/tables/species_sample_survival.csv", "Meeting20260910/extremes_full/china_index_trends_summary.csv"],
};

const scripts = {
  1: {
    en: "Thank you for meeting with me. I would like to start with the data we already have. I will first show the environmental layers and occurrence records. Then I will explain what we can study with these data, give a short update on the local model test, and spend more time on the extreme-climate dataset. I hope we can use the last part to discuss the most useful next step.",
    zh: "感谢您今天和我讨论。我想先从我们已经拥有的数据讲起。首先介绍环境图层和物种分布记录，然后说明这些数据可以支持哪些研究，再简要汇报本机模型测试，最后重点讨论极端气候数据。我希望最后一部分能够帮助我们一起确定最有价值的下一步工作。",
    src: sources.sourceLog,
  },
  2: {
    en: "Let me begin with the environmental library. We currently have 1,603 aligned layers at one-kilometre resolution. This number includes different years, scenarios, climate models and moving-window summaries. So I do not plan to put all layers into one analysis. I think we should first choose a small set of variables with clear meaning, and then keep their time and scenario versions together.",
    zh: "先看环境数据库。目前共有 1,603 个已经对齐的 1 km 图层，其中包括不同年份、情景、气候模型和移动窗口汇总。因此，我不准备把所有图层一次性放入分析。更合理的做法是先选择少量生态意义明确的原始变量，再把它们对应的时间和情景版本作为一组管理。",
    src: sources.variables,
  },
  3: {
    en: "The climate group contains 28 present-day variables, together with future layers for 2030, 2055 and 2085. We have three SSP pathways, one named climate model and an ensemble mean. This gives us a clear route from current conditions to future scenarios. Before modelling, we still need to check correlation and keep only variables that represent different climate mechanisms.",
    zh: "气候组包含 28 个现状变量，以及 2030、2055 和 2085 年的未来图层。数据覆盖三条 SSP 路径、一个指定气候模型和集合平均，因此可以从当前条件自然延伸到未来情景。在建模前仍需检查相关性，并只保留代表不同气候机制的变量。",
    src: sources.environmentQc,
  },
  4: {
    en: "Land use has a 2020 baseline and projections for 2030, 2050 and 2100. The layers include class proportions and landscape structure under three SSP pathways. The important point here is time matching. Climate and land use share the year 2030 exactly. For later periods, we need to agree on a nearest-year or interpolation rule before we look at any result.",
    zh: "土地利用数据包括 2020 年基线，以及 2030、2050 和 2100 年预测，内容包括类别比例和景观结构，并覆盖三条 SSP 路径。这里最重要的是时间匹配。气候和土地利用只有 2030 年完全一致；对于更晚的时期，我们需要在查看结果之前先确定最近年份或插值规则。",
    src: sources.environmentQc,
  },
  5: {
    en: "Human pressure changes through time, but each source uses a different time range. We have human footprint, population and urbanization layers. For every occurrence record, we need to use a layer from the same year or from the nearest earlier year. I also want to keep a clear table showing which year was used for each source, because this choice can affect the result.",
    zh: "人为压力会随时间变化，而且不同数据源使用不同的时间范围。我们目前有人类足迹、人口和城市化图层。对于每条物种记录，需要使用同年或最近的前期图层。我还希望保留一张清楚的年份匹配表，因为具体使用哪个年份可能影响结果。",
    src: [...sources.environmentQc, "N-SDM/species_prep/docs/species_prep_decision.md"],
  },
  6: {
    en: "The soil group contains 196 layers across seven depths and several profile summaries. Terrain adds elevation, slope, aspect and ruggedness. Many of these layers describe similar information. I suggest choosing a few representative soil depths and a small set of terrain variables. This will make the model easier to interpret and reduce strong correlation among predictors.",
    zh: "土壤组有 196 个图层，包括七个深度和多个剖面汇总；地形部分包括高程、坡度、坡向和起伏度。很多图层表达的信息相近。我建议选择少量代表性土层和地形变量，这样既便于解释，也能减少预测变量之间的强相关。",
    src: sources.environmentQc,
  },
  7: {
    en: "The vegetation layers describe biomass, canopy structure and NDVI. The distance layers measure proximity to water, streams, roads and urban areas. These variables can describe habitat condition and accessibility. They may also capture part of the sampling pattern, because records are often closer to roads or cities. We should therefore separate ecological predictors from variables used to describe sampling bias.",
    zh: "植被图层描述生物量、冠层结构和 NDVI；距离图层表示到水体、河流、道路和城市的距离。这些变量可以反映生境状况和可达性，也可能部分反映采样格局，因为记录往往更靠近道路或城市。因此，需要区分生态预测变量和用于描述采样偏差的变量。",
    src: sources.environmentQc,
  },
  8: {
    en: "These 47 hydrographic layers describe the river network itself, such as flow accumulation, stream order, direction and channel slope. They are useful static descriptors, but they are not annual flow data. If we later want to study changing discharge or water temperature, we will need separate time-varying datasets. I would not infer those processes from the current static layers.",
    zh: "这 47 个水文图层描述河网本身，例如汇流量、河流等级、流向和河道坡度。它们是有用的静态描述变量，但并不是逐年流量数据。如果后续要研究流量或水温变化，需要另外补充随时间变化的数据，而不能从这些静态图层中直接推断。",
    src: sources.environmentQc,
  },
  9: {
    en: "This slide puts the time ranges together. The occurrence records mainly cover 1991 onward. Present climate uses 1991 to 2020, while future climate and land use use different target years. The cleanest first joint projection is 2030 because both datasets have that exact year. Later projections are possible, but the time-matching rule needs to be fixed in advance.",
    zh: "这一页把不同数据的时间范围放在一起。物种记录主要覆盖 1991 年以后，现状气候使用 1991 至 2020 年，而未来气候和土地利用采用不同目标年份。第一轮联合预测最适合使用 2030 年，因为两类数据都有这个准确年份。更晚时期也可以分析，但需要提前确定时间匹配规则。",
    src: sources.variables,
  },
  10: {
    en: "We have two occurrence datasets with different roles. The all-taxa dataset contains 11.08 million records for 44,583 species, so it gives us broad national coverage. The fish dataset is much smaller, with 13,394 records for 425 species, but it gives us a focused case where we can examine data quality and ecological meaning in more detail.",
    zh: "我们有两份用途不同的物种分布数据。全类群数据包含 1,108 万条记录和 44,583 个物种，适合提供全国尺度的广泛覆盖。鱼类数据较小，包含 13,394 条记录和 425 个物种，但它适合作为聚焦案例，更细致地检查数据质量和生态意义。",
    src: sources.speciesCoverage,
  },
  11: {
    en: "Time information is a key filter. We use 1991 as the main cutoff so that the records match the present climate period. In the fish dataset, 9.1 percent of records have no year. After removing missing years and records before 1991, 11,718 records remain. I think we should always report how many records and species are lost at this step.",
    zh: "时间信息是一个关键筛选条件。我们以 1991 年作为主要截断点，使物种记录与现状气候时期相匹配。鱼类数据中有 9.1% 的记录缺少年份；去掉缺失年份和 1991 年以前的记录后，剩余 11,718 条。我认为这一步应同时报告损失的记录数和物种数。",
    src: sources.speciesTime,
  },
  12: {
    en: "The time filter also changes the number of species that have enough records. With a minimum of 30 records, the all-taxa pool falls from 19,311 to 11,628 species. The fish pool falls from 92 to 78 species. These are still useful numbers, but they show that cleaning and time matching can change the final study set quite a lot.",
    zh: "时间筛选也会改变具有足够记录的物种数量。当每个物种至少需要 30 条记录时，全类群从 19,311 个减少到 11,628 个，鱼类从 92 个减少到 78 个。这些数量仍然可用，但说明清洗和时间匹配会明显改变最终研究对象。",
    src: sources.speciesSurvival,
  },
  13: {
    en: "I would keep data cleaning separate from model-time matching. First, we retain present records, apply the year and coordinate rules, audit doubtful coordinates and remove duplicates. After that, the modelling workflow can match records to earlier environmental layers and thin records through time. I would still review the two-decimal coordinate rule by data source, because it may remove valid records unevenly.",
    zh: "我建议把数据清洗和模型时间匹配分开。首先保留现生记录，应用年份和坐标规则，检查可疑坐标并去重；之后再由建模流程匹配前期环境图层并进行时间抽稀。两位小数坐标规则仍应按数据来源检查，因为它可能不均匀地删除有效记录。",
    src: sources.speciesPrep,
  },
  14: {
    en: "This is the global summary that you shared with us. It contains about 1.21 million species rows and more than one billion retained occurrence entries. An exact name match finds 408 of our 425 fish names. I think this dataset is very useful for checking taxonomy and understanding wider ranges. Before combining records, we should compare GBIF keys, synonyms and cleaning rules.",
    zh: "这是您分享给我们的全球数据汇总，其中约有 121 万个物种行和超过 10 亿条保留记录。按当前名称精确匹配，我们的 425 个鱼类名称中有 408 个匹配。我认为这份数据很适合用于分类核对和理解更广泛的分布范围。在合并记录之前，应比较 GBIF key、同物异名和清洗规则。",
    src: sources.globalOccurrence,
  },
  15: {
    en: "With the environmental and occurrence data shown so far, we can already do a useful SDM study for China. We can map current suitable areas, compare environmental drivers, and estimate future range and community changes. N-SDM can support many species and future scenarios. I would also compare it with other SDM methods using the same records, predictors, background points and spatial cross-validation. The differences among models are part of the result.",
    zh: "利用前面介绍的环境和物种数据，我们已经可以开展中国尺度的 SDM 研究。可以绘制当前适生区，比较环境驱动因素，并估计未来分布和群落变化。N-SDM 适合处理多物种和未来情景，同时也应使用相同记录、变量、背景点和空间交叉验证，与其他 SDM 方法比较。模型之间的差异本身也是结果的一部分。",
    src: sources.sdm,
  },
  16: {
    en: "I also want to give a short update on the local setup. N-SDM is running through WSL2 Ubuntu and a single-node Slurm system. The workstation has 24 physical cores, 128 gigabytes of memory and fast storage. One practical lesson is that the working files should stay inside the WSL file system. Reading the same files through the mounted Windows drive is much slower.",
    zh: "我还想简要汇报本机部署情况。N-SDM 通过 WSL2 Ubuntu 和单节点 Slurm 运行，工作站有 24 个物理核心、128 GB 内存和高速存储。一个实际经验是运行文件应放在 WSL 文件系统内部，因为通过挂载的 Windows 磁盘读取同样的文件会慢很多。",
    src: sources.computing,
  },
  17: {
    en: "The official three-species example completed every stage in about one hour. Peak memory was only three to four gigabytes, and the run produced 234 GeoTIFF files without a Slurm failure. This confirms that the installation and workflow are working. It does not yet tell us the cost of a national run. The next benchmark should use five to ten species with different sample sizes.",
    zh: "官方三物种示例在大约一小时内完成全部阶段，峰值内存只有 3 至 4 GB，生成 234 个 GeoTIFF 文件，而且没有 Slurm 作业失败。这说明安装和工作流能够正常运行，但还不能估计全国尺度任务的成本。下一步基准测试应使用 5 至 10 个记录量不同的物种。",
    src: sources.computing,
  },
  18: {
    en: "Now I would like to spend more time on the extreme-climate data. We have the complete annual collection, with 34 indices from 1950 onward on a 0.1-degree global grid. Twenty-six indices describe standard temperature, rainfall and wet or dry conditions. Eight describe compound events. Two rainfall indices stop in 2024, and many files do not store units, so metadata checks are an important first step.",
    zh: "下面我想更详细地讨论极端气候数据。我们已经拥有完整的年度数据集，包括 34 个指标，时间从 1950 年开始，全球分辨率为 0.1°。其中 26 个指标描述常规温度、降水及干湿极端，8 个描述复合事件。两个降水指标只到 2024 年，而且很多文件没有保存单位，因此元数据检查是第一步。",
    src: sources.extremeAudit,
  },
  19: {
    en: "These three lines give a first national view. The hottest-day temperature increased by 0.17 degrees per decade. Dry-hot event days increased by 1.63 days per decade. Both trends are clear. The wettest-day index has a small negative national trend, but its p value is 0.051. So I would not call that a clear national decrease. The map later shows why the national mean is not enough.",
    zh: "这三条曲线先给出全国尺度的概览。年最高温每十年上升 0.17 摄氏度，干热事件日每十年增加 1.63 天，两条趋势都很明确。单日最大降水的全国趋势略为下降，但 p 值是 0.051，因此不能称为明确的全国下降。后面的地图会说明为什么只看全国均值不够。",
    src: sources.extremeTrends,
  },
  20: {
    en: "Here I separate heat into four dimensions. The hottest day became about 0.78 degrees warmer in the recent period. Warm nights increased by 8.11 percentage points. Warm-spell duration increased by 11.47 days, and tropical nights increased by 4.60 days. The four measures do not describe the same process. This matters for species because short heat peaks, warm nights and long heat periods may produce different responses.",
    zh: "这里把高温拆分为四个维度。与早期时段相比，近期年最高温升高约 0.78 摄氏度，暖夜增加 8.11 个百分点，暖期持续时间增加 11.47 天，热带夜增加 4.60 天。这四个指标并不描述同一种过程。对于物种而言，短时高温峰值、暖夜和持续高温可能产生不同响应。",
    src: sources.heat,
  },
  21: {
    en: "The compound indices show a very clear shift. Dry-hot days and warm-day-and-night events increased by about 7.7 days between the two periods. Wet-hot events also increased. In contrast, dry-cold and cold-day-and-night events decreased. This gives us a more useful biological question than a single temperature trend: do species respond mainly to heat alone, or to heat combined with dry or wet conditions?",
    zh: "复合事件指标显示出非常清楚的转变。两个时期相比，干热事件和昼夜同时偏暖事件都增加约 7.7 天，湿热事件也增加；相反，干冷和昼夜同时偏冷事件减少。这比单一温度趋势提出了更有生物学意义的问题：物种主要响应高温本身，还是响应高温与干旱或湿润条件的组合？",
    src: sources.compound,
  },
  22: {
    en: "This map shows where the dry-hot increase occurred. The national mean rose by 7.77 days when we compare 1996 to 2025 with 1951 to 1980. Almost all mapped land area increased, but the size of the increase varies a lot. For a species analysis, this spatial pattern is more useful than one national number because different populations experienced very different changes.",
    zh: "这张地图显示干热增加发生在哪里。比较 1996 至 2025 年和 1951 至 1980 年，全国平均增加 7.77 天。几乎所有制图陆地区域都出现增加，但增幅差异很大。对于物种分析，这种空间格局比单一全国数值更有用，因为不同种群经历的变化程度并不相同。",
    src: sources.dryHot,
  },
  23: {
    en: "The rainfall result is different. The national mean changes very little, but the map is split between increasing and decreasing areas. About 47.7 percent of the mapped area increased, while 52.3 percent decreased. This means a national average can hide opposite regional pressures. We should therefore link species records to local extreme rainfall, not to one value for the whole country.",
    zh: "降水结果不同。全国均值变化很小，但地图上增加和减少区域同时存在。约 47.7% 的制图区域增加，52.3% 减少。这说明全国平均值会掩盖方向相反的区域压力。因此，物种记录应匹配当地极端降水，而不是使用一个全国数值。",
    src: sources.rainfall,
  },
  24: {
    en: "Based on these results, I see three practical questions. First, do annual extremes explain species distributions better than long-term mean climate alone? Second, which part matters most: intensity, duration, heavy rain, or a compound event? Third, do range edges and community change occur where extreme exposure changed fastest? We can compare the same year with the previous five and ten years. I would like to hear which question you think is strongest for our first analysis.",
    zh: "根据这些结果，我认为可以提出三个实际问题。第一，逐年极端事件能否在长期平均气候之外进一步解释物种分布？第二，真正重要的是强度、持续时间、强降水，还是复合事件？第三，物种分布边缘和群落变化是否集中在极端暴露变化最快的区域？可以比较同年、前五年和前十年的暴露窗口。我想听听您认为哪一个问题最适合作为第一轮分析。",
    src: sources.questions,
  },
};

function makeNotes({ en, zh, src }) {
  return [
    "English",
    en,
    "",
    "中文",
    zh,
    "",
    "[Sources]",
    ...src.map((item) => `- ${item}`),
  ].join("\n");
}

function parseInspect(ndjson) {
  return String(ndjson || "").trim().split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));
}

async function writeBlob(filePath, blob) {
  await fs.writeFile(filePath, new Uint8Array(await blob.arrayBuffer()));
}

function styleText(shape, { size, color, bold = false }) {
  shape.text.style = {
    typeface: "Times New Roman",
    fontSize: size * 96 / 72,
    color,
    bold,
    alignment: "left",
    verticalAlignment: "top",
    autoFit: "none",
  };
}

async function replaceImage(presentation, slide, imageRecord, imagePath, position) {
  presentation.resolve(imageRecord.id).delete();
  const bytes = new Uint8Array(await fs.readFile(imagePath));
  return slide.images.add({
    blob: bytes,
    contentType: "image/png",
    alt: path.basename(imagePath),
    fit: "contain",
    position,
  });
}

await fs.mkdir(buildDir, { recursive: true });
await fs.mkdir(previewDir, { recursive: true });
await fs.mkdir(layoutDir, { recursive: true });

const presentation = await PresentationFile.importPptx(await FileBlob.load(source));
if (presentation.slides.count !== 22) throw new Error(`Expected 22 source slides, found ${presentation.slides.count}`);

const originalTrend = presentation.slides.getItem(18);
const heatSlide = originalTrend.duplicate();
const compoundSlide = originalTrend.duplicate();
heatSlide.moveTo(20);
compoundSlide.moveTo(20);
if (presentation.slides.count !== 24) throw new Error(`Expected 24 slides after insertion, found ${presentation.slides.count}`);

let snapshot = parseInspect((await presentation.inspect({
  kind: "slide,textbox,image,notes",
  maxChars: 500000,
})).ndjson);

const slide19Text = snapshot.filter((record) => record.slide === 19 && record.kind === "textbox");
if (slide19Text.length !== 2) throw new Error(`Slide 19 expected 2 text boxes, found ${slide19Text.length}`);
presentation.resolve(slide19Text[1].id).position = { left: 72, top: 634, width: 1136, height: 44 };

const figureSlides = {
  20: {
    title: "Heat extremes increased across four dimensions",
    caption: "Thin lines: annual means. Dark lines: 11-year means. Periods: 1951-1980 and 1996-2025.",
    image: assets.heat,
  },
  21: {
    title: "Compound extremes shifted toward heat",
    caption: "Area-weighted national means. Positive values indicate more event days in 1996-2025 than in 1951-1980.",
    image: assets.compound,
  },
};

for (const [numberText, spec] of Object.entries(figureSlides)) {
  const slideNo = Number(numberText);
  const slide = presentation.slides.getItem(slideNo - 1);
  const records = snapshot.filter((record) => record.slide === slideNo);
  const textRecords = records.filter((record) => record.kind === "textbox");
  const imageRecord = records.find((record) => record.kind === "image");
  if (textRecords.length !== 2 || !imageRecord) {
    throw new Error(`Slide ${slideNo} did not preserve the expected trend-slide structure`);
  }
  const title = presentation.resolve(textRecords[0].id);
  const caption = presentation.resolve(textRecords[1].id);
  title.text = spec.title;
  caption.text = spec.caption;
  title.position = { left: 72, top: 42, width: 1136, height: 76 };
  caption.position = { left: 72, top: 650, width: 1136, height: 46 };
  styleText(title, { size: 41, color: "#173B5F", bold: true });
  styleText(caption, { size: 18, color: "#4B5B68" });
  await replaceImage(presentation, slide, imageRecord, spec.image, {
    left: 20, top: 122, width: 1240, height: 520,
  });
}

snapshot = parseInspect((await presentation.inspect({
  kind: "slide,textbox,image,notes",
  maxChars: 500000,
})).ndjson);

const slide24Records = snapshot.filter((record) => record.slide === 24 && record.kind === "textbox");
if (slide24Records.length !== 8) throw new Error(`Slide 24 expected 8 text boxes, found ${slide24Records.length}`);
const slide24Text = [
  "Questions linking extremes and species records",
  "Exposure design",
  "Use dated records from 1991 to 2025.\n\nCompare the same year with the previous 5- and 10-year windows.\n\nKeep heat, heavy rain, dry spells and compound events as separate mechanisms.",
  "Records from 2026 need an exposure window ending in 2025.",
  "Control for long-term mean climate and uneven sampling.",
  "Questions we can test",
  "Do extremes explain distributions beyond long-term mean climate?\n\nDo species respond more to intensity, duration or compound events?\n\nAre range edges and community turnover strongest where exposure changed fastest?",
  "Historical data support attribution and hindcasting. Future work needs matching extreme indices from scenario data.",
];
const slide24Sizes = [41, 27, 19, 18, 18, 27, 19, 18];
const slide24Colors = ["#173B5F", "#2D5D89", "#15212B", "#536575", "#536575", "#2D5D89", "#15212B", "#536575"];
const slide24Bold = new Set([0, 1, 5]);

for (let index = 0; index < slide24Records.length; index += 1) {
  const shape = presentation.resolve(slide24Records[index].id);
  shape.text = slide24Text[index];
  styleText(shape, {
    size: slide24Sizes[index],
    color: slide24Colors[index],
    bold: slide24Bold.has(index),
  });
}

// Apply the requested Western typeface to every editable slide text box.
snapshot = parseInspect((await presentation.inspect({ kind: "textbox", maxChars: 300000 })).ndjson);
for (const record of snapshot.filter((item) => item.kind === "textbox")) {
  presentation.resolve(record.id).text.style = { typeface: "Times New Roman" };
}

// Replace notes on every slide with the conversational bilingual script.
for (let slideNo = 1; slideNo <= presentation.slides.count; slideNo += 1) {
  const slide = presentation.slides.getItem(slideNo - 1);
  slide.speakerNotes.textFrame.setText(makeNotes(scripts[slideNo]));
  slide.speakerNotes.setVisible(true);
}

for (let index = 0; index < presentation.slides.count; index += 1) {
  const slide = presentation.slides.getItem(index);
  const stem = `slide-${String(index + 1).padStart(2, "0")}`;
  await writeBlob(`${previewDir}/${stem}.png`, await slide.export({ format: "png", scale: 1.5 }));
  const layout = await slide.export({ format: "layout" });
  await fs.writeFile(`${layoutDir}/${stem}.layout.json`, await layout.text());
}

const montage = await presentation.export({ format: "png", montage: true, scale: 0.55 });
await writeBlob(`${buildDir}/candidate_montage.png`, montage);
await (await PresentationFile.exportPptx(presentation)).save(candidate);

const finalInspect = await presentation.inspect({
  kind: "slide,textbox,image,notes,layout",
  maxChars: 600000,
});
await fs.writeFile(`${buildDir}/candidate.inspect.ndjson`, finalInspect.ndjson);
console.log(candidate);
