import fs from "node:fs/promises";
import path from "node:path";
import { FileBlob, PresentationFile } from "@oai/artifact-tool";

const ROOT = "E:/CHECO26/Meeting20260910";
const SOURCE = `${ROOT}/China_river_fish_climate_hydrology.pptx`;
const TMP = `${ROOT}/build/revision`;
const CANDIDATE = `${TMP}/candidate.pptx`;
const PREVIEW = `${TMP}/preview`;
const LAYOUT = `${TMP}/layout`;

const assets = {
  inventory: `${ROOT}/figures/fig01_environment_inventory.png`,
  temporalAlignment: `${ROOT}/figures/fig02_temporal_alignment.png`,
  global: `${ROOT}/figures/fig03_global_occurrence_connection.png`,
  extremeCoverage: `${ROOT}/figures/fig08_extreme_data_coverage.png`,
  chinaExtreme: `${ROOT}/figures/fig09_china_dry_hot_shift.png`,
  climate: "E:/CHECO26/Visualization/checo26_final_qc/individual/bioclim/glo_bioclim_cnclim1km_present_bio01.png",
  lulc: "E:/CHECO26/Visualization/checo26_final_qc/individual/lulc/glo_lulc_glu1km_2020_forest_prop.png",
  human: "E:/CHECO26/Visualization/checo26_final_qc/individual/anthro/glo_anthro_foothii_2020_hii.png",
  soil: `${ROOT}/figures/fig06_soil_topography_pair.png`,
  vegetation: `${ROOT}/figures/fig07_vegetation_distance_pair.png`,
  hydro: "E:/CHECO26/Visualization/checo26_final_qc/individual/hydro/glo_hydro_h90m_accumulation.png",
  spatialSpecies: "E:/CHECO26/MeetingSpecies/figures/fig_spatial_coverage_100km.png",
  temporalSpecies: "E:/CHECO26/MeetingSpecies/figures/fig_temporal_composition.png",
  survivalSpecies: "E:/CHECO26/MeetingSpecies/figures/fig_species_sample_survival.png",
};

const sourceLabel = (source) => source
  .replace(/E:\/CHECO26\//gi, "")
  .replace(/checo26_final_qc/gi, "environment_qc");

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

const specs = [
  {
    texts: [
      "Environmental data, N-SDM\nand climate extremes in China",
      "Current data, local deployment and research options",
      "Discussion with Antoine, 10 September 2026",
    ],
    sizes: [54, 27, 20],
    note: notes(
      "Today I will begin with the environmental and occurrence data that we already have. I will then summarize one China-focused research direction, report the local N-SDM test, and finish with the extreme climate datasets that could extend the analysis.",
      "今天我会先介绍我们已有的环境和物种分布数据，然后用一页概括我们希望在中国开展的研究方向，再汇报 N-SDM 的本机测试，最后讨论能够扩展分析的极端气候数据。",
      ["Meeting20260910/source_log.md"]
    ),
  },
  {
    texts: ["Environmental data overview", "1,603", "aligned 1 km layers",
      "532 climate\n540 land use\n237 human pressure\n196 soil\n98 other layers",
      "Screen source variables first. Treat years, scenarios and moving windows as alternatives."],
    sizes: [41, 58, 26, 24, 22],
    image: assets.inventory,
    note: notes(
      "The environmental library contains 1,603 aligned layers at one kilometre resolution. The layer count is large because the library includes different years, scenarios, climate models and moving-window summaries. We should therefore screen ecological source variables first and keep their temporal or scenario variants together.",
      "环境数据库包含 1,603 个对齐的 1 km 图层。数量较大，是因为其中包括不同年份、情景、气候模型和移动窗口汇总。处理时应先筛选生态学原始变量，再把它们的时间或情景版本作为一组管理。",
      ["N-SDM/00_docs/variable_dictionary.csv", "Meeting20260910/scripts/analyze_and_plot.R"]
    ),
  },
  {
    texts: ["Climate variables", "532", "climate layers",
      "28 present variables\n2030, 2055 and 2085\nBCC-CSM2-MR and ensemble mean\nSSP1-2.6, SSP2-4.5 and SSP5-8.5",
      "These layers describe atmospheric climate and bioclimatic exposure."],
    sizes: [41, 58, 26, 21, 20],
    image: assets.climate,
    note: notes(
      "The climate component contains 28 present variables and future layers for 2030, 2055 and 2085. It covers three SSP pathways, one named global climate model and an ensemble mean. These variables support present and future climate exposure analyses.",
      "气候部分包含 28 个现状变量，以及 2030、2055 和 2085 年的未来图层。它覆盖三条 SSP 路径、一个指定全球气候模型和集合平均，可用于现状及未来气候暴露分析。",
      ["N-SDM/00_docs/variable_dictionary.csv", "Visualization/environment_qc"]
    ),
  },
  {
    texts: ["Land use and land cover", "540", "land use layers",
      "2020 baseline\n2030, 2050 and 2100\nThree SSP pathways\nClass proportions and landscape metrics",
      "2030 is the only exact year shared with the climate projections."],
    sizes: [41, 58, 26, 24, 22],
    image: assets.lulc,
    note: notes(
      "Land use has a 2020 baseline and projections for 2030, 2050 and 2100. The data include class proportions and landscape structure under three SSP pathways. The climate and land use projections share 2030 exactly. Later periods need a documented year-matching rule.",
      "土地利用包含 2020 年基线，以及 2030、2050 和 2100 年的预测，涵盖三条 SSP 路径下的类别比例和景观结构。气候与土地利用数据只有 2030 年完全一致，后续时期需要明确年份匹配规则。",
      ["N-SDM/00_docs/variable_dictionary.csv", "Visualization/environment_qc"]
    ),
  },
  {
    texts: ["Human pressure", "237", "human pressure layers",
      "footHII, 2001 to 2020\nLandScan, 2000 to 2024\nSMOD, 1975 to 2030\nFootprint, population and urbanization",
      "Match each occurrence to the closest previous layer available for that dataset."],
    sizes: [41, 58, 26, 23, 22],
    image: assets.human,
    note: notes(
      "Human pressure changes through time, and the three datasets begin in different years. N-SDM can match an occurrence to the closest previous time slice, but we should document the fallback year separately for each source.",
      "人为压力会随时间变化，而且三个数据集的起始年份不同。N-SDM 可以把物种记录匹配到最近的前期图层，但我们需要按数据来源分别记录实际使用的回退年份。",
      ["N-SDM/00_docs/variable_dictionary.csv", "N-SDM/species_prep/docs/species_prep_decision.md"]
    ),
  },
  {
    texts: ["Soil and terrain", "200", "soil and topography layers",
      "196 soil layers\nSeven depths and profile summaries\nElevation, slope and aspect\nTerrain ruggedness",
      "Choose interpretable representatives from correlated depth and profile variants."],
    sizes: [41, 58, 26, 24, 22],
    image: assets.soil,
    note: notes(
      "Soil contributes 196 layers across seven depths and profile summaries. Terrain adds elevation, slope, aspect and ruggedness. The depth layers and profile summaries are related, so the model should retain a small set of variables with clear ecological meaning.",
      "土壤数据有 196 层，包括七个深度和剖面汇总；地形包括高程、坡度、坡向和起伏度。不同深度及剖面汇总彼此相关，因此模型应保留少量生态意义清楚的代表变量。",
      ["N-SDM/00_docs/variable_dictionary.csv", "Visualization/environment_qc"]
    ),
  },
  {
    texts: ["Vegetation and distance", "47", "vegetation and distance layers",
      "30 vegetation layers\n17 distance layers\nNDVI, 2020 to 2022\nDistance to water, streams, roads and cities",
      "These variables capture land cover, access and sampling context."],
    sizes: [41, 58, 25, 23, 22],
    image: assets.vegetation,
    note: notes(
      "Vegetation layers describe biomass, canopy and NDVI. Distance variables measure proximity to water, streams, roads and urban areas. Together they can represent land cover, accessibility and part of the spatial sampling pattern.",
      "植被图层描述生物量、冠层和 NDVI；距离变量表示到水体、河流、道路和城市的距离。它们可以共同反映土地覆盖、可达性以及部分空间采样格局。",
      ["N-SDM/00_docs/variable_dictionary.csv", "Visualization/environment_qc"]
    ),
  },
  {
    texts: ["Hydrography", "47", "static hydrography layers",
      "Flow accumulation and stream order\nRiver segments and direction\nUpstream and downstream distance\nChannel elevation and slope",
      "These layers describe network structure. Annual flow and water temperature require separate data."],
    sizes: [41, 58, 26, 21, 20],
    image: assets.hydro,
    note: notes(
      "The 47 hydrographic layers describe river-network structure, including accumulation, stream order, direction and channel geometry. They are static. If a later study needs annual flow or water temperature, we will add those variables as separate datasets rather than infer them from these layers.",
      "47 个水文图层描述河网结构，包括汇流量、河流等级、方向和河道几何。它们是静态数据。如果后续研究需要逐年流量或水温，应把这些变量作为独立数据补充，而不是从现有静态图层中推断。",
      ["N-SDM/00_docs/variable_dictionary.csv", "Visualization/environment_qc"]
    ),
  },
  {
    texts: ["Time coverage across datasets", "2030", "shared climate and land use year",
      "Occurrences, 1991 to 2026\nClimate baseline, 1991 to 2020\nClimate projections, 2030, 2055, 2085\nLand use projections, 2030, 2050, 2100",
      "2030 provides the cleanest first joint scenario. Later years need a documented matching rule."],
    sizes: [41, 58, 24, 20, 20],
    image: assets.temporalAlignment,
    note: notes(
      "The datasets use different time windows. The cleanest first joint projection is 2030 because the climate and land use years match exactly. We can study later horizons, but the interpolation or nearest-year rule should be defined before model results are examined.",
      "各类数据的时间窗口不同。气候与土地利用年份在 2030 年完全一致，因此它最适合作为第一轮联合预测。后续时期也可以分析，但插值或最近年份规则应在查看模型结果之前确定。",
      ["N-SDM/00_docs/variable_dictionary.csv", "Meeting20260910/scripts/analyze_and_plot.R"]
    ),
  },
  {
    texts: ["Occurrence data coverage", "ALL TAXA", "11.08M",
      "records\n44,583 species", "China-wide benchmark", "FISH SUBSET", "13,394",
      "records\n425 species"],
    sizes: [41, 22, 52, 23, 22, 22, 48, 23],
    image: assets.spatialSpecies,
    note: notes(
      "We have two occurrence datasets with different roles. The all-taxa dataset contains 11.08 million records across 44,583 species and provides the broad China benchmark. The fish subset contains 13,394 records across 425 species and remains available as one focused taxonomic application.",
      "我们有两份用途不同的物种分布数据。全类群数据包含 1,108 万条记录和 44,583 个物种，可作为中国尺度的总体基准；鱼类子集包含 13,394 条记录和 425 个物种，可作为一个聚焦的分类群应用。",
      ["MeetingSpecies/tables/key_results.txt", "MeetingSpecies/figures/fig_spatial_coverage_100km.png"]
    ),
  },
  {
    texts: ["Time coverage in occurrence records", "9.1%",
      "of fish records have no year", "11,718", "fish records remain after 1991",
      "Report losses by record and species before temporal matching."],
    sizes: [41, 54, 24, 48, 24, 23],
    image: assets.temporalSpecies,
    note: notes(
      "The 1991 cutoff aligns the occurrence records with the 1991 to 2020 climate baseline. In the fish subset, 9.1 percent of records have no year, and 11,718 records remain after removing missing years and applying the cutoff. We should report the loss by both record and species.",
      "1991 年截断使物种记录与 1991 至 2020 年气候基线一致。鱼类子集中有 9.1% 的记录缺少年份，剔除缺失年份并应用截断后剩余 11,718 条。损失应同时按记录数和物种数报告。",
      ["MeetingSpecies/tables/temporal_composition.csv", "N-SDM/species_prep/docs/species_prep_decision.md"]
    ),
  },
  {
    texts: ["Species retained after the 1991 filter", "19,311 to 11,628",
      "all taxa, minimum 30 records", "92 to 78", "fish subset, minimum 30 records",
      "Final counts require the complete cleaning workflow."],
    sizes: [41, 39, 23, 44, 23, 23],
    image: assets.survivalSpecies,
    note: notes(
      "With a minimum of 30 records per species, the 1991 cutoff reduces the all-taxa pool from 19,311 to 11,628 species. The fish subset falls from 92 to 78 species. These counts describe the current audit and should be updated after every cleaning rule is applied together.",
      "在每个物种至少 30 条记录的条件下，1991 年截断使全类群物种从 19,311 个降到 11,628 个，鱼类子集从 92 个降到 78 个。这是当前审计结果，所有清洗规则联合运行后应再次更新。",
      ["MeetingSpecies/tables/species_sample_survival.csv", "MeetingSpecies/figures/fig_species_sample_survival.png"]
    ),
  },
  {
    texts: ["Species data preparation", "Cleaning before modelling",
      "PRESENT records\nYear from 1991\nRemove missing year\nCoordinate uncertainty at most 5 km\nCoordinate audit and deduplication",
      "Record every filtering loss.", "Review two-decimal coordinates by source before using a hard filter.",
      "Time matching in N-SDM", "Match to the previous time slice\nApply five-year temporal thinning\nSelect the future scenario",
      "Sensitivity runs: no time matching, year from 2000, thinning of 0 or 10 years"],
    sizes: [41, 25, 24, 22, 20, 25, 24, 20],
    note: notes(
      "Cleaning and model-time matching should remain separate. We first retain PRESENT records, apply the year and coordinate rules, audit coordinates and remove duplicates. N-SDM then handles the previous-time-slice match and temporal thinning. The two-decimal coordinate rule should remain under review because its losses differ by source and species.",
      "数据清洗与模型时间匹配应保持分开。首先保留 PRESENT 记录，应用年份和坐标规则，审计坐标并去重；随后由 N-SDM 完成前期时间片匹配和时间抽稀。两位小数坐标规则仍需按来源和物种检查，因为不同来源的损失并不相同。",
      ["N-SDM/species_prep/docs/species_prep_decision.md", "N-SDM/species_prep/AntoineReSpecies.txt"]
    ),
  },
  {
    texts: ["Antoine's global occurrence summary", "1.21M", "species rows",
      "1.010B retained entries\n2.856B source records\n1990 to 2026 summary\nAbout 100 GB for the full dataset",
      "408 of 425 current fish names match. Reconcile GBIF keys and synonyms before pooling."],
    sizes: [41, 58, 26, 23, 22],
    image: assets.global,
    note: notes(
      "Antoine's global summary contains about 1.21 million species rows and more than one billion retained occurrence entries. An exact current-name comparison matches 408 of our 425 fish names. The summary is useful for taxonomy checks and broader range context. We should reconcile GBIF keys, synonyms and cleaning definitions before combining occurrence records.",
      "Antoine 的全球汇总包含约 121 万个物种行和超过 10 亿条保留记录。按当前名称精确比较，我们的 425 个鱼类名称中有 408 个匹配。这份汇总适合用于分类核对和全球分布背景。在合并记录前，应统一 GBIF key、同物异名和清洗定义。",
      ["MeetingSpecies/RE Further communication on global distribution data.txt", "MeetingSpecies/species_summary_1990_2026.csv"]
    ),
  },
  {
    texts: ["A China-focused analysis", "Main question",
      "Where do climate exposure and suitable areas change across China?\n\nFirst scenario: climate and land use in 2030\n\nCompare well-sampled taxonomic groups",
      "Start with adequate records.", "Report change together with model spread and gaps in coverage.",
      "Later extension", "Add annual histories of heat, drought and heavy rainfall.\n\nTest single events against compound events.",
      "Add extreme-event variables after the baseline N-SDM workflow is stable."],
    sizes: [41, 27, 21, 20, 19, 27, 22, 20],
    note: notes(
      "Our own China study can begin with one clear question: where do climate exposure and environmentally suitable areas change, and how stable are those patterns across species groups and models? The first run can use the shared 2030 climate and land use scenario. After validating the baseline, we can add histories of single and compound extreme events.",
      "我们在中国可以先围绕一个清楚的问题展开：气候暴露和环境适生区在哪里发生变化，这些格局在不同物种类群和模型之间是否稳定。第一轮可使用 2030 年共同的气候与土地利用情景；基线验证后，再加入单一和复合极端事件历史。",
      ["Meeting20260910/research_brief.md", "Yang and Tang 2023, https://doi.org/10.1029/2022EF002994"]
    ),
  },
  {
    texts: ["Local N-SDM deployment", "Machine",
      "Intel Xeon w7-3455\n24 cores and 48 threads\n128 GB RAM\n2 TB NVMe and 8 TB HDD",
      "Windows 10 with WSL2 Ubuntu 24.04", "Store working data in WSL ext4. Access through /mnt/e is much slower.",
      "Deployment", "N-SDM v2.0.2\nR 4.3.x\nSlurm 23.11.4 on one node\n48 CPUs, RealMemory 60 GB",
      "No external cluster is available."],
    sizes: [41, 27, 25, 22, 20, 27, 24, 20],
    note: notes(
      "N-SDM is installed on the local Windows workstation through WSL2 Ubuntu and a single-node Slurm setup. The machine has 24 physical cores, 128 gigabytes of RAM and fast NVMe storage. The working files should remain inside the WSL ext4 filesystem because access through the mounted Windows drive is much slower.",
      "N-SDM 已通过 WSL2 Ubuntu 和单节点 Slurm 安装在本机 Windows 工作站上。机器有 24 个物理核心、128 GB 内存和高速 NVMe 存储。运行文件应放在 WSL 的 ext4 文件系统中，因为通过 Windows 挂载盘访问会慢很多。",
      ["CHnsdm/Reply_to_Antoine_Computing_Environment.md"]
    ),
  },
  {
    texts: ["N-SDM test run", "Observed",
      "3.1 GB input\nAbout one hour\n3 to 4 GB peak RAM\n234 GeoTIFF outputs\nNo failed Slurm jobs",
      "Every stage from pre_A to sce_D completed.", "Five methods and three species formed the final nested ensembles.",
      "What the test confirms", "Deployment, scheduling and input-output operations completed successfully.\n\nNational runtime and memory remain untested.",
      "Next test: 5 to 10 species spanning low and high record counts."],
    sizes: [41, 27, 25, 22, 20, 27, 24, 20],
    note: notes(
      "The official three-species example completed every pipeline stage in about one hour. Peak memory was three to four gigabytes, 234 GeoTIFF files were produced and no Slurm jobs failed. This confirms the installation and workflow. A larger benchmark is still required before estimating national-scale runtime or memory.",
      "官方三物种示例在约一小时内完成全部流程，峰值内存为 3 至 4 GB，生成了 234 个 GeoTIFF 文件，没有 Slurm 作业失败。这证明安装和工作流可以运行，但在估计全国尺度运行时间和内存之前，仍需更大的基准测试。",
      ["CHnsdm/Reply_to_Antoine_Computing_Environment.md"]
    ),
  },
  {
    texts: ["Extreme climate datasets", "34", "ERA5-EX annual indices",
      "ERA5-EX: 1950 to 2025 | 0.1°\nLocal subset: 1950 to 1959\n\nCETD ERA5: 1951 to 2022 | 0.5°\nCETD CMIP6: 1951 to 2100 | 1°",
      "CETD covers seven compound-event types. We reviewed its metadata and paper; the files have not been downloaded or tested."],
    sizes: [41, 58, 24, 19, 18],
    image: assets.extremeCoverage,
    note: notes(
      "ERA5-EX is designed to provide 34 annual indices from 1950 to 2025 at 0.1 degree, but the published Figshare item currently provides only the 1950 to 1959 example files that we already hold. CETD provides yearly characteristics for seven compound-event types. Its ERA5 product covers 1951 to 2022 at 0.5 degree, and six CMIP6 models extend from 1951 to 2100 at 1 degree. The CETD files have not yet been downloaded or tested locally.",
      "ERA5-EX 计划提供 1950 至 2025 年、0.1° 分辨率的 34 个年度指标，但当前 Figshare 条目只提供我们已经持有的 1950 至 1959 年示例文件。CETD 提供七类复合事件的年度特征，其中 ERA5 产品覆盖 1951 至 2022 年、分辨率 0.5°，六个 CMIP6 模型覆盖 1951 至 2100 年、分辨率 1°。CETD 文件目前尚未下载和本地测试。",
      ["ERA5-EX, https://doi.org/10.6084/m9.figshare.31812172", "CETD dataset, https://doi.org/10.6084/m9.figshare.27623715", "Yin et al. 2025, https://doi.org/10.1038/s41597-025-04530-x"]
    ),
  },
  {
    texts: ["China dry-hot example from ERA5-EX", "1950–1959", "local example only",
      "Two five-year periods\nAnnual dry-hot days\nArea-weighted China mean",
      "This figure demonstrates the workflow. A recent trend analysis requires the complete 1950 to 2025 series."],
    sizes: [41, 38, 23, 21, 19],
    image: assets.chinaExtreme,
    wideImage: true,
    note: notes(
      "This figure uses every year in the local 1950 to 1959 dry-hot NetCDF file. The map compares the 1955 to 1959 mean with the 1950 to 1954 mean, and the line shows the area-weighted China average for each year. It demonstrates spatial and temporal processing. The ten-year example is too short and too early to support a conclusion about recent climate change, so the complete series is required for the final analysis.",
      "这张图使用本地 dry-hot NetCDF 文件中 1950 至 1959 年的全部年份。地图比较 1955 至 1959 年均值与 1950 至 1954 年均值，折线表示中国区域面积加权的逐年平均。它用于演示空间和时间处理流程。十年样例时间太短且年代较早，不能支持近期气候变化结论，最终分析必须获取完整序列。",
      ["ERA5-EX, https://doi.org/10.6084/m9.figshare.31812172", "ERA5-EX Example 1950-1959/dry_hot_1950_1959.nc", "Meeting20260910/scripts/plot_extremes_revised.R"]
    ),
  },
];

function parseInspect(ndjson) {
  return String(ndjson || "").trim().split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));
}

async function replaceImage(presentation, slide, imageRecord, filePath) {
  const current = presentation.resolve(imageRecord.id);
  current.delete();
  const bytes = new Uint8Array(await fs.readFile(filePath));
  const next = await slide.images.add({
    blob: bytes,
    contentType: "image/png",
    alt: path.basename(filePath),
    fit: "contain",
    position: { left: 60, top: 145, width: 700, height: 485 },
  });
  return next;
}

async function writeBlob(filePath, blob) {
  await fs.writeFile(filePath, new Uint8Array(await blob.arrayBuffer()));
}

const pxFromPt = (pt) => pt * 96 / 72;

function setBox(shape, left, top, width, height) {
  shape.position = { left, top, width, height };
}

function setStandardImageLayout(boxes, image) {
  setBox(boxes[0], 72, 42, 1136, 76);
  setBox(boxes[1], 790, 145, 390, 82);
  setBox(boxes[2], 794, 222, 400, 48);
  setBox(boxes[3], 794, 300, 400, 205);
  setBox(boxes[4], 794, 550, 405, 95);
  image.position = { left: 55, top: 140, width: 700, height: 500 };
}

function applyLayout(slideNo, boxes, image) {
  setBox(boxes[0], 72, 42, 1136, 76);

  if (slideNo === 1) {
    setBox(boxes[0], 72, 58, 1070, 170);
    setBox(boxes[1], 76, 350, 1030, 48);
    setBox(boxes[2], 76, 610, 650, 34);
    return;
  }

  if ([2, 3, 4, 5, 6, 7, 8, 9, 14, 18].includes(slideNo)) {
    setStandardImageLayout(boxes, image);
    if (slideNo === 18) {
      setBox(boxes[3], 794, 292, 405, 215);
      setBox(boxes[4], 794, 545, 405, 100);
      image.position = { left: 48, top: 160, width: 720, height: 410 };
    }
    return;
  }

  if (slideNo === 10) {
    setBox(boxes[1], 72, 155, 300, 34);
    setBox(boxes[2], 72, 205, 320, 75);
    setBox(boxes[3], 76, 278, 320, 72);
    setBox(boxes[4], 76, 368, 320, 42);
    setBox(boxes[5], 72, 455, 300, 34);
    setBox(boxes[6], 72, 505, 320, 68);
    setBox(boxes[7], 76, 572, 320, 70);
    image.position = { left: 405, top: 145, width: 825, height: 500 };
    return;
  }

  if (slideNo === 11) {
    setBox(boxes[1], 825, 165, 350, 75);
    setBox(boxes[2], 830, 240, 350, 80);
    setBox(boxes[3], 825, 350, 350, 70);
    setBox(boxes[4], 830, 420, 350, 78);
    setBox(boxes[5], 825, 535, 365, 105);
    image.position = { left: 55, top: 155, width: 730, height: 475 };
    return;
  }

  if (slideNo === 12) {
    setBox(boxes[1], 810, 165, 385, 88);
    setBox(boxes[2], 814, 255, 375, 70);
    setBox(boxes[3], 810, 355, 385, 75);
    setBox(boxes[4], 814, 430, 375, 72);
    setBox(boxes[5], 810, 545, 385, 95);
    image.position = { left: 55, top: 155, width: 720, height: 475 };
    return;
  }

  if (slideNo === 13) {
    setBox(boxes[1], 75, 155, 520, 48);
    setBox(boxes[2], 75, 220, 520, 270);
    setBox(boxes[3], 75, 505, 520, 42);
    setBox(boxes[4], 75, 560, 520, 92);
    setBox(boxes[5], 675, 155, 525, 48);
    setBox(boxes[6], 675, 220, 525, 175);
    setBox(boxes[7], 675, 495, 525, 130);
    return;
  }

  if (slideNo === 15) {
    setBox(boxes[1], 75, 155, 520, 48);
    setBox(boxes[2], 75, 220, 520, 260);
    setBox(boxes[3], 75, 515, 520, 42);
    setBox(boxes[4], 75, 575, 520, 70);
    setBox(boxes[5], 675, 155, 525, 48);
    setBox(boxes[6], 675, 220, 525, 230);
    setBox(boxes[7], 675, 535, 525, 90);
    return;
  }

  if ([16, 17].includes(slideNo)) {
    setBox(boxes[1], 75, 155, 520, 48);
    setBox(boxes[2], 75, 220, 520, 260);
    setBox(boxes[3], 75, 500, 520, 78);
    setBox(boxes[4], 75, 590, 520, 65);
    setBox(boxes[5], 675, 155, 525, 48);
    setBox(boxes[6], 675, 220, 525, 260);
    setBox(boxes[7], 675, 565, 525, 82);
    return;
  }

  if (slideNo === 19) {
    setBox(boxes[1], 920, 160, 300, 70);
    setBox(boxes[2], 924, 230, 290, 42);
    setBox(boxes[3], 920, 315, 300, 135);
    setBox(boxes[4], 920, 510, 300, 120);
    image.position = { left: 45, top: 155, width: 850, height: 470 };
  }
}

function shouldBold(slideNo, boxIndex) {
  if (boxIndex === 0) return true;
  if ([2, 3, 4, 5, 6, 7, 8, 9, 14, 18, 19].includes(slideNo)) return boxIndex === 1;
  if (slideNo === 10) return [1, 2, 5, 6].includes(boxIndex);
  if (slideNo === 11) return [1, 3, 5].includes(boxIndex);
  if (slideNo === 12) return [1, 3].includes(boxIndex);
  if ([13, 15, 16, 17].includes(slideNo)) return [1, 5].includes(boxIndex);
  return false;
}

async function main() {
  await fs.mkdir(TMP, { recursive: true });
  await fs.mkdir(PREVIEW, { recursive: true });
  await fs.mkdir(LAYOUT, { recursive: true });

  const presentation = await PresentationFile.importPptx(await FileBlob.load(SOURCE));
  const original = [...presentation.slides.items];

  for (const index of [22, 21, 20, 18]) original[index].delete();
  original[9].moveTo(18);
  original[16].moveTo(13);
  original[17].moveTo(14);

  if (presentation.slides.count !== specs.length) {
    throw new Error(`Expected ${specs.length} slides after reordering, found ${presentation.slides.count}`);
  }

  const snapshot = await presentation.inspect({ kind: "slide,textbox,image,notes", maxChars: 180000 });
  const records = parseInspect(snapshot.ndjson);

  for (let i = 0; i < specs.length; i += 1) {
    const slideNo = i + 1;
    const spec = specs[i];
    const slide = presentation.slides.getItem(i);
    const slideRecords = records.filter((record) => record.slide === slideNo);
    const textRecords = slideRecords.filter((record) => record.kind === "textbox");
    if (textRecords.length !== spec.texts.length) {
      throw new Error(`Slide ${slideNo}: ${textRecords.length} text boxes but ${spec.texts.length} text values`);
    }

    for (let j = 0; j < textRecords.length; j += 1) {
      const shape = presentation.resolve(textRecords[j].id);
      shape.text = spec.texts[j];
      shape.text.fontSize = pxFromPt(spec.sizes[j]);
      shape.text.autoFit = "none";
      if (spec.texts[j].length > 0) {
        shape.text.getRange(0, spec.texts[j].length).bold = shouldBold(slideNo, j);
      }
    }

    let insertedImage = null;
    if (spec.image) {
      const imageRecord = slideRecords.find((record) => record.kind === "image");
      if (!imageRecord) throw new Error(`Slide ${slideNo}: image slot missing`);
      insertedImage = await replaceImage(presentation, slide, imageRecord, spec.image);
    }

    const boxes = textRecords.map((record) => presentation.resolve(record.id));
    applyLayout(slideNo, boxes, insertedImage);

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
  const finalInspect = await presentation.inspect({ kind: "slide,textbox,image,notes", maxChars: 180000 });
  await fs.writeFile(`${TMP}/candidate.inspect.ndjson`, finalInspect.ndjson);
  console.log(CANDIDATE);
}

await main();
