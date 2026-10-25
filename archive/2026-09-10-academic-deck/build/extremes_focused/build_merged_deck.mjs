import fs from "node:fs/promises";
import path from "node:path";
import { FileBlob, PresentationFile } from "@oai/artifact-tool";

const root = "E:/CHECO26/Meeting20260910";
const source = `${root}/revised/China_environment_NSDM_ERA5EX_extremes_species_revised_final.pptx`;
const buildDir = `${root}/build/extremes_focused`;
const previewDir = `${buildDir}/preview_merged`;
const layoutDir = `${buildDir}/layout_merged`;
const outPptx = `${root}/revised/China_environment_NSDM_ERA5EX_extremes_species_merged_final.pptx`;

const fig = (name) => `${root}/figures/${name}.png`;
const images = {
  ranking: fig("fig16_extreme_year_ranking_china"),
  hero2024: fig("fig17_dryhot_2024_china"),
  fourYears: fig("fig18_dryhot_four_years_china"),
  anomaly2024: fig("fig19_2024_anomaly_four_indices_china"),
  recordYears: fig("fig20_dryhot_record_years_china"),
  rxFourYears: fig("fig21_rx1day_four_years_china"),
  exposure: fig("fig15_dryhot_exposure_china"),
};

const S = {
  sourceLog: "Meeting20260910/source_log.md",
  varDict: "N-SDM/00_docs/variable_dictionary.csv",
  analyzePlot: "Meeting20260910/scripts/analyze_and_plot.R",
  envQc: "Visualization/environment_qc",
  speciesPrep: "N-SDM/species_prep/docs/species_prep_decision.md",
  keyResults: "MeetingSpecies/tables/key_results.txt",
  spatialCov: "MeetingSpecies/figures/fig_spatial_coverage_100km.png",
  temporalComp: "MeetingSpecies/tables/temporal_composition.csv",
  survival: "MeetingSpecies/tables/species_sample_survival.csv",
  survivalFig: "MeetingSpecies/figures/fig_species_sample_survival.png",
  antoineRe: "N-SDM/species_prep/AntoineReSpecies.txt",
  antoineMail: "MeetingSpecies/RE Further communication on global distribution data.txt",
  speciesSummary: "MeetingSpecies/species_summary_1990_2026.csv",
  nsdmReadme: "N-SDM/README.md",
  chnsdmReadme: "CHnsdm/N-SDM-2.0.2/README.md",
  computing: "CHnsdm/Reply_to_Antoine_Computing_Environment.md",
  era5ex: "ERA5-EX, https://doi.org/10.6084/m9.figshare.31812172",
  audit: "Meeting20260910/extremes_full/era5ex_audit.md",
  inventory: "Meeting20260910/extremes_full/era5ex_inventory.csv",
  trends: "Meeting20260910/extremes_full/china_index_trends_summary.csv",
  annual: "Meeting20260910/extremes_full/china_annual_means_34_indices.csv",
  heat: "Meeting20260910/extremes_full/heat_dimensions_summary.csv",
  compound: "Meeting20260910/extremes_full/compound_event_period_change.csv",
  area: "Meeting20260910/extremes_full/map_area_change_summary.csv",
  zscores: "Meeting20260910/extremes_full/china_annual_z_scores.csv",
  mapStats: "Meeting20260910/extremes_full/extreme_year_map_stats.csv",
  recYears: "Meeting20260910/extremes_full/record_years_fig16.csv",
  exposureTif: "Meeting20260910/extremes_full/map_inputs/dry_hot_recent_mean.tif",
  dryHotTif: "Meeting20260910/extremes_full/map_inputs/dry_hot_change.tif",
  rx1Tif: "Meeting20260910/extremes_full/map_inputs/RX1day_change.tif",
  analyze: "Meeting20260910/scripts/analyze_era5ex_china.R",
  exposureScript: "Meeting20260910/scripts/plot_dryhot_exposure.R",
  extension: "Meeting20260910/scripts/plot_extreme_species_extension.R",
  mapsScript: "Meeting20260910/scripts/plot_extreme_year_maps.R",
  rankScript: "Meeting20260910/scripts/rank_extreme_years.R",
};

// ---- slide texts for the inserted extremes section -------------------------
// Two-column template box order: [title, Lheader, Lbody, Lfoot1, Lfoot2, Rheader, Rbody, Rfoot]
const transitionText = [
  "From assembled data to climate extremes",
  "Completed in the first part",
  "1,603 aligned 1 km environmental layers, screened into interpretable variable groups.\n\nOccurrence records cleaned and time-filtered to 1991 onward.\n\nN-SDM deployed locally and the three-species smoke test passed.",
  "Environment, occurrences and computing are ready.",
  "The first part of this deck ends here.",
  "The question we add now",
  "How have climate extremes changed across China since 1950?\n\nWhere are extremes strongest today, and where did they intensify fastest?\n\nCan annual extremes explain species distributions beyond long-term mean climate?",
  "We address these with the complete ERA5-EX collection, 1950 to 2025.",
];

const closingText = [
  "What the extremes mean for species work",
  "What the extremes show",
  "Heat intensified in every dimension: peaks, warm nights and long warm spells.\n\nCompound events shifted toward dry-hot and warm day-and-night.\n\nExtreme rainfall split into opposite regional signals.",
  "National means hide the spatial contrast.",
  "Local exposure, not one number, drives species responses.",
  "The testable question",
  "Do annual extremes explain distributions beyond long-term mean climate?\n\nWhich dimension matters most: intensity, duration or compound events?\n\nAre range edges and turnover strongest where exposure changed fastest?",
  "Next step: match dated occurrences to local extreme-exposure windows.",
];

// Chart template box order: [title, footnote]
const rankingText = [
  "Which years were the most extreme?",
  "Left: dry-hot days per year, 2022-2025 in dark red. Right: year of each index's 76-year maximum.",
];

// Map template box order: [title, big number, sub number, trend, footnote]
const hero2024Text = [
  "2024: the record year, on the map",
  "31.4 days",
  "dry-hot days in 2024, China mean",
  "13.1 days in 1976\n2.4x the 1976 level",
  "Dry-hot days (Tmax above its 90th pct, rain below 1.5 mm) in 2024. Scale 0-50 days, reused next slide.",
];

const fourYearsText = [
  "One map, four years: 1976 to 2024",
  "+18.3 days",
  "2024 minus 1976, China mean",
  "13.1 / 15.7 / 23.6 / 31.4\nshared 0-50 day scale",
  "Dry-hot days in four years on one shared 0-50 day scale, so the panels compare directly.",
];

const anomaly2024Text = [
  "2024 was extreme on four measures",
  "+8 to +16",
  "days, 2024 minus 1951-1980 mean",
  "+15.3 / +12.6 / +15.8 / +8.0\ndays: dry-hot, TR, SU, wet-hot",
  "2024 minus 1951-1980 on one diverging scale; positive over 99.2% of area for dry-hot.",
];

const recordYearsText = [
  "Where each cell set its dry-hot record",
  "63.2%",
  "of area set its record in 2016 or later",
  "86.5% since 2000\nmean record year 2012",
  "Year of each cell's own dry-hot maximum in 1950-2025; constant cells excluded. Bars: area share.",
];

const rxFourYearsText = [
  "The wettest day: records of the past",
  "49.0 mm",
  "RX1day China mean, record year 1964",
  "1954: 47.2 / 1998: 46.7 mm\n2024: 46.6 mm, fifth highest",
  "RX1day in the same four years on a shared 0-130 mm scale. Recent years rank high, not first.",
];

const exposureText = [
  "Where dry-hot extremes concentrate today",
  "23.9 days",
  "mean dry-hot days per year, 1996 to 2025",
  "16.2 days in 1951 to 1980\n77.1% of area now exceeds 20 days",
  "Absolute exposure, not change: where species experience dry-hot stress today. Hotspots reach 39 days per year.",
];

const extremeDataBoxes = [
  "Extreme-climate data: the ERA5-EX collection",
  "34",
  "annual indices",
  "26 standard indices\n8 compound-event indices\n1950 to 2025, annual, 0.1°\n5.24 GiB",
  "R95p and R99p end in 2024. Twenty-five files omit a units attribute. The percentile reference period is not documented.",
];

// ---- speaker notes, all 32 slides ------------------------------------------
const notes = {
  1: {
    en: "Title slide. Title: Environmental data, N-SDM and climate extremes in China. Subtitle: current data, local deployment and research options. Footer line: discussion with Adde Antoine and Florian Altermatt, 10 September 2026. Structure of the deck: slides 2-9 cover the environmental library and its time coverage; slides 10-17 cover occurrence data, cleaning and the local N-SDM deployment; slides 18-32 cover the ERA5-EX climate-extreme collection, national trends and extreme-year maps. How to read: the subtitle sets the scope; parts one and two are status reporting, part three is new analysis. The closing slide converts the extremes results into testable questions for the species work.",
    zh: "标题页。标题：中国的环境数据、N-SDM 与气候极端。副标题：当前数据、本地部署与研究选项。页脚行：与 Adde Antoine、Florian Altermatt 的讨论，2026 年 9 月 10 日。全片结构：第 2-9 页为环境库及其时间覆盖；第 10-17 页为物种记录、清洗与本地 N-SDM 部署；第 18-32 页为 ERA5-EX 气候极端数据集、全国趋势与极端年份地图。读法：副标题界定范围；第一、二部分是进展汇报，第三部分是新分析。收尾页把极端气候结果转化为物种工作中可检验的问题。",
    src: [S.sourceLog],
  },
  2: {
    en: "Layout: left, a horizontal bar chart of aligned 1 km layer counts per variable group; right, the total with the group breakdown. Bar values: climate 532, land use/cover 540, human pressure 237, soil 196, plus 98 further layers across hydrography, vegetation, distance and topography; total 1,603 aligned 1 km layers. How to read: bar length counts layers, not distinct variables; counts are inflated because each parent variable appears once per year, scenario, model and moving-window version. The footnote states the consequence: screen source variables first and treat years, scenarios and moving windows as alternatives. Takeaway: the library is broad but redundant by construction, so model input should be a screened set of parent variables with their time and scenario versions grouped.",
    zh: "版式：左侧为按变量组分组的对齐 1 km 图层数横向条形图；右侧为总数与分组明细。条形数值：气候 532、土地利用/覆被 540、人为压力 237、土壤 196，另有水文、植被、距离、地形共 98 层；合计 1,603 层对齐 1 km 图层。读法：条长统计的是图层数而非独立变量数；计数被放大，因为每个母变量按年份、情景、模型和移动窗口版本各出现一次。脚注给出结论：先筛选源变量，把年份、情景和移动窗口视为备选。要点：库宽但冗余是结构性的，模型输入应是筛选后的母变量集合，其时间和情景版本归组管理。",
    src: [S.varDict, S.analyzePlot],
  },
  3: {
    en: "Layout: left, one representative climate layer shown as an illustrative map (coverage and resolution only, not a result); right, the composition of the 532 climate layers. Composition: 28 present-day variables; future slices at 2030, 2055 and 2085; three SSP pathways (SSP1-2.6, SSP2-4.5, SSP5-8.5); one named model, BCC-CSM2-MR, plus an ensemble mean. How to read: the map's colour ramp runs from the dry northwest to the wet southeast and serves only to show grain and extent; all quantitative content is in the right column. Takeaway: present variables define current suitability, and three years times three SSPs define the projection space. Caveat: the 28 present variables should be correlation-screened so that only distinct climate mechanisms enter the model.",
    zh: "版式：左侧为一个代表性气候图层的示意地图（仅示覆盖与分辨率，不是结果）；右侧为 532 个气候图层的构成。构成：28 个现状变量；2030、2055、2085 三个未来切片；三条 SSP 路径（SSP1-2.6、SSP2-4.5、SSP5-8.5）；一个具名模型 BCC-CSM2-MR 加一个集合平均。读法：地图色标从干旱西北到湿润东南，只用于展示粒度与范围；全部定量内容在右列。要点：现状变量定义当前适生性，三个年份乘三条 SSP 定义预测空间。保留意见：28 个现状变量应做相关性筛选，只让代表不同气候机制的变量进模型。",
    src: [S.varDict, S.envQc],
  },
  4: {
    en: "Layout: left, the 2020 land-cover baseline as an illustrative map; right, the composition of the 540 land-use layers: the 2020 baseline plus projections at 2030, 2050 and 2100, carrying class proportions and landscape metrics under three SSP pathways. How to read: as on the climate slide, the map shows resolution and pattern rather than results; the operative constraint is in the footnote: 2030 is the only exact year shared with the climate projections. Takeaway: the first joint climate-and-land-use projection (2030) needs no time adjustment; for 2055 and 2085 against 2050 and 2100 a documented nearest-year or interpolation rule is required before any interpretation.",
    zh: "版式：左侧为 2020 年土地覆被基线的示意地图；右侧为 540 个土地利用图层的构成：2020 基线加 2030、2050、2100 的预测，包含三条 SSP 路径下的类别比例与景观格局指标。读法：与气候页相同，地图展示分辨率与格局而非结果；起作用的约束在脚注：2030 是与气候预测唯一精确共享的年份。要点：第一轮气候与土地利用联合预测（2030）无需时间调整；2055、2085 对上 2050、2100 时，必须先有一条写下来的最近年份或插值规则才能解释结果。",
    src: [S.varDict, S.envQc],
  },
  5: {
    en: "Layout: left, a human-footprint intensity map on a warm ramp, high across the east and south and near zero over the Tibetan Plateau; right, the composition of the 237 human-pressure layers from three sources: footHII 2001-2020, LandScan 2000-2024, SMOD 1975-2030, i.e. footprint, population and urbanisation. How to read: the spatial gradient indicates where occurrence records and human pressure coincide; the footnote states the matching rule: each occurrence is matched to the closest previous layer available for its own dataset. Takeaway: pressure variables are multi-source and multi-year, so the year used per source must be logged for reproducibility.",
    zh: "版式：左侧为人类足迹强度地图，暖色标，东部和南部高、青藏高原接近零；右侧为 237 个人为压力图层的构成，来自三个源：footHII 2001-2020、LandScan 2000-2024、SMOD 1975-2030，即足迹、人口与城市化。读法：空间梯度指示物种记录与人为压力重叠的位置；脚注给出匹配规则：每条记录匹配其自身数据源可得的最近前期图层。要点：压力变量多源多年，因此每个源所用的年份必须记录在案以保证可复现。",
    src: [S.varDict, S.envQc, S.speciesPrep],
  },
  6: {
    en: "Layout: two small maps side by side, one soil property and one terrain variable, placed together to visualise within-group redundancy; right, the composition: 196 soil layers across seven depths plus profile summaries, and terrain as elevation, slope, aspect and ruggedness, 200 soil-and-topography layers in total. How to read: compare the spatial patterns of the two maps; their similarity is the argument. The footnote states the decision rule: choose interpretable representatives from correlated depth and profile variants. Takeaway: depth and profile variants are strongly correlated, so a reduced representative set keeps models interpretable.",
    zh: "版式：两幅小地图并排，一幅土壤属性、一幅地形变量，放在一起以可视化组内冗余；右侧为构成：196 个土壤图层覆盖七个深度加剖面汇总，地形为高程、坡度、坡向与起伏度，合计 200 个土壤与地形图层。读法：比较两幅地图的空间格局，二者的相似性就是论证本身。脚注给出决定规则：从相互相关的深度与剖面变体中挑选可解释的代表。要点：深度与剖面变体强相关，缩减为代表集合才能保持模型可解释。",
    src: [S.varDict, S.envQc],
  },
  7: {
    en: "Layout: two maps, vegetation in green (NDVI and biomass) and a distance layer in orange; right, the composition: 30 vegetation layers plus 17 distance layers, NDVI for 2020-2022 and distances to water, streams, roads and cities. How to read: on the distance map the concentric rings around water bodies and cities are the informative feature; the footnote notes that these variables capture land cover, access and sampling context. Takeaway: distance to roads and distance to cities encode both habitat access and sampling bias, so each must be assigned explicitly either as an ecological predictor or as a bias descriptor.",
    zh: "版式：两幅地图，植被为绿色（NDVI 与生物量），距离图层为橙色；右侧为构成：30 个植被图层加 17 个距离图层，NDVI 为 2020-2022 年，距离包括到水体、河流、道路与城市。读法：距离图上围绕水体与城市的同心环带是有信息的特征；脚注说明这些变量刻画土地覆被、可达性与采样背景。要点：到道路与到城市的距离同时编码生境可达性与采样偏差，因此必须逐个明确指定它是生态预测变量还是偏差描述变量。",
    src: [S.varDict, S.envQc],
  },
  8: {
    en: "Layout: one pale map plus a right column; the pale appearance is intentional. Content: 47 static hydrography layers, flow accumulation, stream order, river segments and direction, upstream and downstream distance, channel elevation and slope. How to read: a static network descriptor is near zero over most cells and lights up only along channels, so the thin bright lines are the river network; low colour intensity is not missing data. The footnote states the limit: these layers describe network structure; annual flow and water temperature require separate time-varying data and must not be inferred from these layers.",
    zh: "版式：一幅偏淡的地图加右列；偏淡是刻意的。内容：47 个静态水文图层，汇流累积、河流等级、河段与流向、上下游距离、河道高程与坡度。读法：静态网络描述变量在大多数格点接近零、只沿河道发亮，因此细而亮的线就是河网；颜色淡不是缺数据。脚注给出限制：这些图层描述网络结构；逐年流量与水温需要另外的随时间变化数据，不能由这些图层推断。",
    src: [S.varDict, S.envQc],
  },
  9: {
    en: "Layout: a timeline with one row per dataset; read by vertical overlap, not bar by bar. Rows top to bottom: climate projections as dots at 2030, 2055 and 2085; land-use projections as dots at 2030, 2050 and 2100; ERA5-EX exposure history as a bar spanning 1950-2025; occurrence training window as a bar 1991-2026; climate baseline as a bar 1991-2020. A dashed vertical line at 2030 is labelled the only exact climate-LULC match. Right column: 2030 as the shared climate and land-use year, with the per-dataset ranges. Takeaway: 2030 is the cleanest first joint scenario; later joint projections require a documented matching rule, as the footnote states.",
    zh: "版式：时间轴，每个数据集一行；按竖直重叠读，不是逐条读。自上而下：气候预测为 2030、2055、2085 三个点；土地利用预测为 2030、2050、2100 三个点；ERA5-EX 暴露历史为横跨 1950-2025 的长条；物种记录训练窗口为 1991-2026 的条；气候基准为 1991-2020 的条。2030 处的竖直虚线标注为唯一精确的气候与土地利用匹配年。右列：2030 为气候与土地利用共享年份，并列出各数据集范围。要点：2030 是最干净的第一轮联合情景；更晚的联合预测需要一条写下来的匹配规则，脚注已注明。",
    src: [S.varDict, S.analyzePlot],
  },
  10: {
    en: "Layout: two maps side by side plus two number blocks. Left map: all-taxa record density in dark blue, concentrated in the east and south; right map: the freshwater-fish subset as sparse points. Numbers: all taxa 11.08 million records and 44,583 species; fish subset 13,394 records and 425 species. How to read: the density contrast between the two maps is the message, national coverage versus a small quality-controlled subset. Takeaway: the all-taxa set supports richness and turnover analyses at national scale; the fish subset is small enough for record-by-record ecological and quality checks.",
    zh: "版式：两幅地图并排加两组数字。左图：全类群记录密度，深蓝色，集中在东部与南部；右图：淡水鱼子集的稀疏点。数字：全类群 1,108 万条记录、44,583 个物种；鱼类子集 13,394 条、425 个物种。读法：两图之间的密度对比就是信息，全国覆盖对照一个小而质量可控的子集。要点：全类群集合支撑全国尺度的丰富度与更替分析；鱼类子集小到可以逐条做生态与质量检查。",
    src: [S.keyResults, S.spatialCov],
  },
  11: {
    en: "Layout: two stacked bars splitting fish records into retained and lost fractions, with a grey cap marking records that carry no year; right column gives 9.1 percent of fish records without a year and 11,718 records remaining after the 1991 filter. How to read: compare the grey cap and the pre-1991 slice between the two bars; the legend order is missing year, pre-1991, 1991-1999, 2000-2026. The footnote states the reporting rule: report losses by record and by species before temporal matching. Takeaway: the year filter removes a large, quantified share of records, and the species list changes with it, as the next slide shows.",
    zh: "版式：两根堆叠柱，把鱼类记录拆为保留与损失两部分，顶部灰色盖子标出无年份记录；右列给出 9.1% 的鱼类记录无年份、1991 筛选后剩 11,718 条。读法：比较两根柱的灰色盖子与 1991 年前那一截；图例顺序为缺年份、1991 年前、1991-1999、2000-2026。脚注给出报告规则：时间匹配之前按记录数与物种数报告损失。要点：年份筛选去掉了大量且已量化的记录份额，物种清单随之改变，下一页展示。",
    src: [S.temporalComp, S.speciesPrep],
  },
  12: {
    en: "Layout: two line-chart panels, all taxa on the left and freshwater fishes on the right; each panel draws three curves: all records, year >= 1991, and year >= 2000. Axes: x is the minimum records per species at 10, 30, 50 and 100; y is the number of species meeting the threshold. Right column: at the 30-record threshold all taxa fall from 19,311 to 11,628 species and the fish subset from 92 to 78; the footnote notes that final counts require the complete cleaning workflow. How to read: curves fall steeply at low thresholds and flatten later; the informative quantity is the vertical gap between the all-records curve and the filtered curves at the chosen threshold. Takeaway: the time filter alone removes about 40 percent of modelable all-taxa species, so cleaning and time matching define the study set.",
    zh: "版式：两个折线面板，左为全类群、右为淡水鱼；每个面板画三条曲线：全部记录、year >= 1991、year >= 2000。坐标轴：横轴为每物种最少记录数，取 10、30、50、100；纵轴为满足阈值的物种数。右列：30 条阈值下全类群从 19,311 降到 11,628 个物种，鱼类子集从 92 降到 78；脚注注明最终计数需完整清洗流程。读法：曲线在低阈值陡降、其后变平；有信息量的是所选阈值处全部记录曲线与筛选后曲线之间的竖直间距。要点：仅时间筛选就去掉约 40% 的可建模全类群物种，因此清洗与时间匹配定义了研究集合。",
    src: [S.survival, S.survivalFig],
  },
  13: {
    en: "Layout: text-only, two columns. Left column, cleaning before modelling: keep PRESENT records, year from 1991, remove missing year, coordinate uncertainty at most 5 km, then coordinate audit and deduplication; two footnotes: record every filtering loss, and review two-decimal coordinates by source before using a hard filter. Right column, time matching in N-SDM: match to the previous time slice, apply five-year temporal thinning, select the future scenario, with sensitivity runs of no time matching, year from 2000, and thinning of 0 or 10 years. How to read: the two columns are sequential pipeline stages kept separate so that each loss is attributable to exactly one stage; the sensitivity runs quantify the effect of the matching choices.",
    zh: "版式：纯文字，两栏。左栏，建模前清洗：保留 PRESENT 记录、年份自 1991 起、删除缺年份、坐标不确定度至多 5 km，然后坐标审查与去重；两条脚注：记录每一笔筛选损失；两位小数坐标在用作硬筛选前按源审查。右栏，N-SDM 内时间匹配：匹配到前期时间切片、应用五年时间抽稀、选定未来情景，敏感性运行包括不做时间匹配、年份自 2000 起、抽稀 0 或 10 年。读法：两栏是顺序的流程阶段且保持分离，使每笔损失可归因于唯一阶段；敏感性运行量化匹配选择的影响。",
    src: [S.speciesPrep, S.antoineRe],
  },
  14: {
    en: "Layout: left, a bar chart of retained entries per taxon group from Antoine's global summary; right, a block showing the retained global extent plus the scale numbers: 1.21 million species rows, 1.010 billion retained entries out of 2.856 billion source records, a 1990-2026 summary window, and about 100 GB for the full dataset. Footnote: 408 of 425 current fish names match; reconcile GBIF keys and synonyms before pooling. How to read: the bars show which taxon groups dominate the global dataset and therefore where taxonomic reconciliation effort should concentrate; the name-match figure is the operational link to our fish subset. Takeaway: use the global set as context for taxonomy and ranges; do not pool records before comparing keys, synonyms and cleaning rules.",
    zh: "版式：左侧为 Antoine 全球汇总中各分类组保留记录数的条形图；右侧为展示保留全球范围的色块加量级数字：121 万物种行、28.56 亿源记录中保留 10.10 亿条、1990-2026 汇总窗口、全量约 100 GB。脚注：425 个当前鱼类名称中 408 个匹配；合并前先核对 GBIF key 与同物异名。读法：条形显示哪些分类组主导全球数据集，从而指示分类核对精力应集中于何处；名称匹配数是与我们鱼类子集的操作性连接。要点：全球集用作分类与分布范围背景；比较 key、同物异名与清洗规则之前不合并记录。",
    src: [S.antoineMail, S.speciesSummary],
  },
  15: {
    en: "Layout: text-only, two columns. Left, scientific questions: where are current suitable areas and biodiversity hotspots; which environmental drivers matter most across species and regions; how will ranges and community composition change under future scenarios; outputs listed as suitability, richness and turnover, plus range shifts and uncertainty across species, scenarios and models. Right, model options: N-SDM for scalable multi-species modelling with temporal matching and future projections, compared with MaxEnt, GAM, random forest and boosted trees under identical records, predictor groups, background points and spatial cross-validation. How to read: the left column defines questions and expected outputs; the right column defines the benchmark design that makes model differences interpretable. Takeaway: between-model differences are reported as part of the result.",
    zh: "版式：纯文字，两栏。左栏，科学问题：当前适生区与生物多样性热点在哪里；哪些环境驱动在物种与区域间最重要；未来情景下分布与群落组成如何变化；产出列为适生性、丰富度与更替，外加跨物种、情景与模型的分布位移与不确定性。右栏，模型选项：N-SDM 用于可扩展多物种建模、时间匹配与未来预测，与 MaxEnt、GAM、随机森林、提升树在相同记录、变量组、背景点与空间交叉验证下比较。读法：左栏定义问题与预期产出；右栏定义使模型差异可解释的基准设计。要点：模型间差异作为结果的一部分报告。",
    src: [S.nsdmReadme, S.speciesPrep, S.chnsdmReadme],
  },
  16: {
    en: "Layout: text-only, two columns. Left, machine: Intel Xeon w7-3455, 24 cores and 48 threads, 128 GB RAM, 2 TB NVMe plus 8 TB HDD, Windows 10 with WSL2 Ubuntu 24.04; footnote: store working data in WSL ext4, access through /mnt/e is much slower. Right, deployment: N-SDM v2.0.2, R 4.3.x, Slurm 23.11.4 on one node with 48 CPUs and RealMemory 60 GB; footnote: no external cluster is available. How to read: the left column is hardware capacity, the right column the configured software stack; together they state that computing is not a blocker and that all runs are single-node.",
    zh: "版式：纯文字，两栏。左栏，机器：Intel Xeon w7-3455，24 核 48 线程，128 GB 内存，2 TB NVMe 加 8 TB HDD，Windows 10 加 WSL2 Ubuntu 24.04；脚注：工作数据存于 WSL ext4，经 /mnt/e 访问慢得多。右栏，部署：N-SDM v2.0.2、R 4.3.x、单节点 Slurm 23.11.4，48 CPU、RealMemory 60 GB；脚注：无外部集群。读法：左栏是硬件容量，右栏是配置好的软件栈；二者合起来说明算力不是阻碍，且所有运行均为单节点。",
    src: [S.computing],
  },
  17: {
    en: "Layout: text-only, two columns. Left, observed: 3.1 GB input, about one hour runtime, 3 to 4 GB peak RAM, 234 GeoTIFF outputs, no failed Slurm jobs, every stage from pre_A to sce_D completed, and five methods across three species forming the final nested ensembles. Right, what the test confirms: deployment, scheduling and input-output operations completed successfully; national runtime and memory remain untested; next test 5 to 10 species spanning low and high record counts. How to read: the left column is empirical evidence, the right column separates what the test proves from what it does not; the slide closes part one and defines the next benchmark.",
    zh: "版式：纯文字，两栏。左栏，观测：3.1 GB 输入、约一小时运行、峰值内存 3 到 4 GB、234 个 GeoTIFF 输出、无失败 Slurm 作业、pre_A 到 sce_D 各阶段全部完成、五种方法在三个物种上形成最终嵌套集成。右栏，测试确认了什么：部署、调度与输入输出操作成功完成；全国尺度运行时间与内存仍未测试；下一个测试为 5 到 10 个记录量高低不同的物种。读法：左栏是经验证据，右栏区分测试证明了什么与没证明什么；本页收束第一部分并定义下一个基准。",
    src: [S.computing],
  },
  18: {
    en: "Layout: two-column transition slide. Left, completed in the first part: 1,603 aligned 1 km environmental layers screened into interpretable variable groups; occurrence records cleaned and time-filtered to 1991 onward; N-SDM deployed locally with the three-species smoke test passed; footnotes: environment, occurrences and computing are ready, and the first part of the deck ends here. Right, the question added now: how have climate extremes changed across China since 1950; where are extremes strongest today and where did they intensify fastest; can annual extremes explain species distributions beyond long-term mean climate; footnote: addressed with the complete ERA5-EX collection, 1950 to 2025. How to read: the left column is the proven basis, the right column the new scope; the slide marks the boundary between status reporting and new analysis.",
    zh: "版式：两栏过渡页。左栏，第一部分已完成：1,603 层对齐 1 km 环境图层筛选为可解释变量组；物种记录清洗并时间筛选至 1991 年以后；N-SDM 本地部署且三物种冒烟测试通过；脚注：环境、记录与算力已就绪，全片第一部分到此结束。右栏，现在新增的问题：1950 年以来中国气候极端如何变化；今天极端最强与增强最快之处在哪里；逐年极端能否在长期平均气候之外解释物种分布；脚注：以完整的 ERA5-EX 数据集（1950-2025）回应。读法：左栏是已证实的基础，右栏是新增范围；本页标记进展汇报与新分析之间的边界。",
    src: [S.sourceLog],
  },
  19: {
    en: "Layout: left, a bar chart counting the 34 ERA5-EX indices per family (temperature duration 2, wet and dry spells 5, temperature intensity 5, precipitation intensity 6, temperature frequency 8, compound events 8 in orange); right, the totals: 34 annual indices, 26 standard and 8 compound, 1950-2025, annual, 0.1 degree, 5.24 GiB. The footnote lists three data caveats: R95p and R99p end in 2024; twenty-five files omit a units attribute; the percentile reference period is not documented. How to read: the bar chart shows that compound events are a first-class component of the collection; the footnote caveats constrain which indices support which claims, since units were reconstructed from index definitions and TX90p is later excluded from record-year statements.",
    zh: "版式：左侧为按族统计 34 个 ERA5-EX 指标数的条形图（温度持续 2、干湿过程 5、温度强度 5、降水强度 6、温度频率 8、复合事件 8 为橙色）；右侧为总量：34 个年度指标，26 常规加 8 复合，1950-2025、年度、0.1 度、5.24 GiB。脚注列出三条数据保留意见：R95p 与 R99p 止于 2024；25 个文件缺单位属性；百分位参考期未见文档。读法：条形图表明复合事件是该数据集的一等组成部分；脚注保留意见限定哪些指标支撑哪些结论，因为单位系按指标定义重建，且 TX90p 后续被排除在纪录年陈述之外。",
    src: [S.era5ex, S.audit, S.inventory],
  },
  20: {
    en: "Layout: three panels, each an area-weighted China mean of one index over 1950-2025 (76 years); the subtitle states that blue is the 11-year mean and orange the linear trend, with thin lines the annual values. Panels: TXx +0.17 degrees C per decade (p < 0.001); RX1day -0.23 mm per decade (p = 0.051); dry-hot days +1.63 days per decade (p < 0.001). How to read: compare slope and scatter across panels; a trend is reportable only when significant, so RX1day is stated as no clear national trend and not as a decrease. Note the upward bend of the dry-hot curve after about 1990. Takeaway: national means are only the first layer; local patterns differ, as the following maps show.",
    zh: "版式：三个面板，各为一个指标在 1950-2025（76 年）的面积加权全国均值；副标题说明蓝色为 11 年均值、橙色为线性趋势，细线为逐年值。面板：TXx 每十年 +0.17 摄氏度（p < 0.001）；RX1day 每十年 -0.23 毫米（p = 0.051）；干热日每十年 +1.63 天（p < 0.001）。读法：跨面板比较斜率与散度；趋势仅在显著时可报告，因此 RX1day 表述为全国趋势不明确，而非下降。注意干热曲线约 1990 年后的向上弯曲。要点：全国均值只是第一层；地方格局不同，后续地图展示。",
    src: [S.era5ex, S.annual, S.trends, S.analyze],
  },
  21: {
    en: "Layout: four panels, one per heat dimension, each showing annual means as thin lines and 11-year means as dark lines for two periods, 1951-1980 and 1996-2025; the vertical shift between the two period means is the effect size. Values: hottest day +0.78 degrees C (+0.17 per decade); TN90p +8.11 percentage points (+1.67 per decade); WSDI +11.47 days (+2.38 per decade); TR +4.60 days (+0.92 per decade). How to read: read the vertical displacement of the dark 11-year means between the two periods, not the year-to-year wiggle. Takeaway: the four dimensions are distinct biological stresses (a peak, night-time recovery, spell duration), which is the argument for keeping several heat indices in species models rather than one mean-temperature variable.",
    zh: "版式：四个面板，每个高温维度一个，各以细线示年均值、深色线示 11 年均值，时段为 1951-1980 与 1996-2025；两个时段均值之间的竖直位移即效应量。数值：最热日 +0.78 摄氏度（每十年 +0.17）；TN90p +8.11 个百分点（每十年 +1.67）；WSDI +11.47 天（每十年 +2.38）；TR +4.60 天（每十年 +0.92）。读法：读深色 11 年均值在两个时段之间的竖直位移，而非逐年波动。要点：四个维度是不同的生物学压力（峰值、夜间恢复、过程持续），这正是物种模型中保留多个高温指标而非单一平均温度变量的理由。",
    src: [S.era5ex, S.heat, S.extension],
  },
  22: {
    en: "Layout: one horizontal bar chart of period differences in event days (1996-2025 minus 1951-1980), one bar per compound type; positive bars point right (more event days recently), negative bars point left. Values: dry-hot +7.77, warm day-and-night +7.66, wet-hot +3.15, warm and heavy rain +0.38, cold and heavy rain -0.24, wet-cold -1.93, cold day-and-night -3.88, dry-cold -6.06 days. How to read: the sign pattern is the result; heat-related combinations gain event days while cold combinations lose them. Takeaway: warming arrives in combination with dry or wet conditions, and dry-hot is the compound variable mapped year by year in the following slides.",
    zh: "版式：一张横向条形图，展示事件天数的时段差（1996-2025 减 1951-1980），每种复合类型一根条；正条向右（近期事件日更多），负条向左。数值：干热 +7.77、昼夜同暖 +7.66、湿热 +3.15、暖配强降水 +0.38、冷配强降水 -0.24、湿冷 -1.93、昼夜同冷 -3.88、干冷 -6.06 天。读法：符号格局即结果；与热相关的组合增加事件日，冷的组合减少。要点：变暖以与干或湿条件组合的形式到来；干热正是后续逐年份制图的复合变量。",
    src: [S.era5ex, S.compound, S.extension],
  },
  23: {
    en: "Layout: left, a bar chart of the annual China mean of dry-hot days for all 76 years with 2022-2025 highlighted in dark red as the four highest bars; right, a dot plot with one row per index, each dot placed at the year of that index's 76-year national maximum and coloured by family. How to read: on the right panel the colour split is the result; heat and compound indices set their records in 2010, 2022 or 2024, while rainfall indices set theirs in 1954, 1956, 1964 or 1998. Caveat: TX90p is excluded from the right panel because its 2025 national mean jumps implausibly from 25.0 to 75.5 percent. Takeaway: heat extremes are setting records now; rainfall intensity extremes are not.",
    zh: "版式：左侧为 76 年逐年全国干热日均值的柱状图，2022-2025 以深红标出为最高的四根；右侧为点图，每个指标一行，点置于该指标 76 年全国最大值出现的年份并按族着色。读法：右面板的颜色分界即结果；高温与复合指标的纪录年落在 2010、2022 或 2024，降水指标的纪录年落在 1954、1956、1964 或 1998。保留意见：TX90p 被排除在右面板之外，因其 2025 年全国均值从 25.0% 不可信地跳至 75.5%。要点：高温极端正在刷新纪录；降水强度极端没有。",
    src: [S.zscores, S.recYears, S.rankScript, S.mapsScript],
  },
  24: {
    en: "Layout: one China map of dry-hot days per 0.1-degree cell in 2024 on a warm 0-50 day scale, with the South China Sea inset; right column: China mean 31.4 days, 13.1 days in 1976, a factor of 2.4. The footnote defines the index (Tmax above its 90th percentile with rain below 1.5 mm) and states that the scale is reused on the next slide. How to read: darker cells mean more dry-hot days; the darkest cells lie on the North China Plain, Inner Mongolia and the northeast (95th percentile 43 days, maximum cell 58), while the Tibetan Plateau and the humid south stay low. Takeaway: the fixed scale enables direct year-to-year comparison without rescaling artefacts.",
    zh: "版式：一幅中国地图，展示 2024 年每 0.1 度格点的干热日数，暖色标 0-50 天，含南海插图；右列：全国均值 31.4 天、1976 年 13.1 天、倍数 2.4。脚注定义该指标（最高温高于其 90 分位且降水低于 1.5 mm）并说明色标在下一页沿用。读法：色越深干热日越多；最深色块位于华北平原、内蒙古与东北（95 分位 43 天、最高格点 58 天），青藏高原与湿润南方偏低。要点：固定色标使年份间可直接比较，无重缩放伪影。",
    src: [S.mapStats, S.mapsScript, S.era5ex],
  },
  25: {
    en: "Layout: four small multiples of the same dry-hot map for 1976, 1992, 2008 and 2024, all reading one shared 0-50 day colour bar; right column: China means 13.1 / 15.7 / 23.6 / 31.4 days and the difference +18.3 days (2024 minus 1976). How to read: because the scale is shared and never rescaled, panel-to-panel brightening is real change in the data; panel titles carry the means. Sequence: the north and east brighten first, and by 2024 the dry-hot belt covers most of eastern China. Takeaway: one shared scale is the device that makes a single year and several years directly comparable on maps.",
    zh: "版式：同一张干热地图在 1976、1992、2008、2024 四个年份的四幅小倍数图，全部读同一根 0-50 天色标；右列：全国均值 13.1 / 15.7 / 23.6 / 31.4 天，差值 +18.3 天（2024 减 1976）。读法：色标共享且从不重缩放，面板间的变亮是数据的真实变化；面板标题给出均值。序列：北方与东部先变亮，到 2024 年干热带覆盖中国东部大部分。要点：共用一个色标是让单一年份与多个年份在地图上可直接比较的装置。",
    src: [S.mapStats, S.mapsScript, S.era5ex],
  },
  26: {
    en: "Layout: a 2x2 grid of anomaly maps, 2024 minus the 1951-1980 mean, for dry-hot days, tropical nights (TR), summer days (SU) and wet-hot days, on one diverging colour bar (blue negative, orange positive); right column: China-mean anomalies +15.3 / +12.6 / +15.8 / +8.0 days and the headline range +8 to +16 days. Footnote: positive anomaly over 99.2 percent of mapped area for dry-hot (90.6 percent wet-hot, 72.5 percent SU, 61.4 percent TR). How to read: the shared diverging scale makes the four panels directly comparable, and the area shares quantify how national each signal is. Takeaway: in 2024 record heat coincided with record dry-hot stress over almost the whole country, while night-time and summer-day signals are strong but more regional.",
    zh: "版式：2x2 距平地图网格，2024 减 1951-1980 均值，变量为干热日、热带夜（TR）、夏季日（SU）、湿热日，共用一根发散色标（蓝负橙正）；右列：全国均值距平 +15.3 / +12.6 / +15.8 / +8.0 天，标题区间 +8 到 +16 天。脚注：干热距平为正的制图面积占 99.2%（湿热 90.6%、SU 72.5%、TR 61.4%）。读法：共享发散色标使四面板可直接比较，面积占比量化每个信号的全国程度。要点：2024 年创纪录高温与创纪录干热压力在几乎全国同时出现，夜间与夏季日信号强但更区域化。",
    src: [S.mapStats, S.mapsScript, S.era5ex],
  },
  27: {
    en: "Layout: one China map colouring each 0.1-degree cell by the year of its own dry-hot maximum over 1950-2025 on a time ramp (1950 pale, 2025 dark), with a histogram of area share per record year below; right column: 63.2 percent of mapped area set its record in 2016 or later, 86.5 percent in 2000 or later, area-weighted mean record year 2012. Footnote: constant cells excluded. How to read: a dark country means recent cell-level records, and the histogram's end-of-series pile-up is the quantitative version of the map. Method notes: cells without year-to-year variation are excluded and ties keep the earliest year, making the map conservative. Takeaway: for most of China the worst local dry-hot year lies inside the last decade, within the dated-occurrence window.",
    zh: "版式：一幅中国地图，按每个 0.1 度格点自身在 1950-2025 间干热最大值的年份着色，时间色标（1950 浅、2025 深），下方为各纪录年面积份额直方图；右列：63.2% 制图面积在 2016 年或之后创纪录，86.5% 在 2000 年或之后，面积加权平均纪录年 2012。脚注：排除恒定格点。读法：全国偏深意味着格点纪录偏新，直方图末端堆积是地图的定量版本。方法说明：无年际变化的格点被排除、并列年份保留最早，故该图保守。要点：对中国大部分地区，当地最差干热年落在最近十年内，处于带年份记录的窗口中。",
    src: [S.mapStats, S.mapsScript, S.era5ex],
  },
  28: {
    en: "Layout: four small multiples of the RX1day (wettest day) map for the same four years on a shared 0-130 mm blue scale; right column: record 49.0 mm in 1964, then 1954 at 47.2, 1998 at 46.7, and 2024 at 46.6 mm, fifth highest of 76 years. How to read: the layout is identical to the dry-hot four-year slide, so the contrast lies in the ranking rather than the design; the wettest-day records belong to the mid-20th century and 2024 is high but not first. Takeaway: this is the counterexample that keeps the deck objective; heat extremes set records now, rainfall intensity extremes do not at the national mean.",
    zh: "版式：RX1day（最湿日）地图在同样四个年份的四幅小倍数图，共用 0-130 mm 蓝色色标；右列：纪录为 1964 年 49.0 mm，其后 1954 年 47.2、1998 年 46.7、2024 年 46.6 mm，为 76 年中第五高。读法：版式与干热四年页完全相同，因此对比在于排名而非设计；最湿日纪录属于 20 世纪中期，2024 年高但非第一。要点：这是让全片保持客观的反例；高温极端正在刷新纪录，降水强度极端在全国均值上没有。",
    src: [S.mapStats, S.mapsScript, S.era5ex],
  },
  29: {
    en: "Layout: one China map of mean dry-hot days per year over 1996-2025 on a warm ramp; right column: national mean 23.9 days per year, 16.2 days in 1951-1980, 77.1 percent of area above 20 days; footnote: hotspots reach 39 days per year. How to read: this is a level map, not a change map; dark cells are high current exposure; the North China Plain, Inner Mongolia and the northeast exceed 30 days while the Tibetan Plateau and the far south stay low. Takeaway: current exposure is what a species experiences now; the slide sits between the extreme-year maps and the change maps by design.",
    zh: "版式：一幅中国地图，展示 1996-2025 年平均每年干热日数，暖色标；右列：全国均值每年 23.9 天、1951-1980 为 16.2 天、77.1% 面积超过 20 天；脚注：热点达每年 39 天。读法：这是水平地图而非变化地图；深色为当前高暴露；华北平原、内蒙古与东北超过 30 天，青藏高原与最南方偏低。要点：当前暴露是物种此刻承受的量；本页按设计置于极端年份地图与变化地图之间。",
    src: [S.era5ex, S.exposureTif, S.exposureScript],
  },
  30: {
    en: "Layout: one China map of the dry-hot period difference (1996-2025 minus 1951-1980) on a warm ramp where darker means a larger increase; right column: national mean change +7.77 days, trend +1.63 days per decade at p < 0.001; footnote: 99.1 percent of mapped land increased and the magnitude varies among regions. How to read: darker cells are faster increase; the strongest increases lie in the north and east, overlapping today's high-exposure belt shown on the previous slide. Takeaway: the overlap of high current exposure and fast recent increase marks populations facing both a high baseline stress and a steep recent change.",
    zh: "版式：一幅中国地图，展示干热时段差（1996-2025 减 1951-1980），暖色标越深增幅越大；右列：全国均值变化 +7.77 天、趋势每十年 +1.63 天（p < 0.001）；脚注：99.1% 制图陆地增加且幅度存在区域差异。读法：色越深增加越快；最强增幅位于北方与东部，与上一页所示当前高暴露带重叠。要点：高当前暴露与快速近期增加的重叠，标记出同时面对高基线压力与陡峭近期变化的种群。",
    src: [S.era5ex, S.dryHotTif, S.area, S.analyze],
  },
  31: {
    en: "Layout: one China map of the RX1day period difference on a diverging blue-orange ramp (blue increase, orange decrease); right column: national mean change -0.90 mm, trend -0.23 mm per decade at p = 0.051, i.e. not significant; footnote: 47.7 percent of mapped area increased and 52.3 percent decreased. How to read: the mosaic of both colours is the result; opposite regional signals cancel in the national mean, so the map rather than the national number carries the information. Takeaway: species records must be matched to local extreme rainfall rather than to one national value.",
    zh: "版式：一幅中国地图，展示 RX1day 时段差，蓝橙发散色标（蓝增橙减）；右列：全国均值变化 -0.90 mm、趋势每十年 -0.23 mm（p = 0.051，即不显著）；脚注：47.7% 制图面积增加、52.3% 减少。读法：两色交织的马赛克即结果；方向相反的区域信号在全国均值中抵消，因此承载信息的是地图而非全国数字。要点：物种记录必须匹配当地极端降水，而非一个全国数值。",
    src: [S.era5ex, S.rx1Tif, S.area, S.analyze],
  },
  32: {
    en: "Layout: two-column closing slide. Left, what the extremes show: heat intensified in every dimension (peaks, warm nights, long warm spells); compound events shifted toward dry-hot and warm day-and-night; extreme rainfall split into opposite regional signals; footnotes: national means hide the spatial contrast, and local exposure rather than one number drives species responses. Right, the testable question: do annual extremes explain distributions beyond long-term mean climate; which dimension matters most, intensity, duration or compound events; are range edges and turnover strongest where exposure changed fastest; next step: match dated occurrences to local extreme-exposure windows. How to read: the left column restates the evidence, the right column converts it into testable hypotheses and the immediate next analysis step.",
    zh: "版式：两栏收尾页。左栏，极端气候显示了什么：高温在每个维度增强（峰值、暖夜、长暖期）；复合事件向干热与昼夜同暖转变；极端降水分裂为方向相反的区域信号；脚注：全国均值掩盖空间对比，驱动物种响应的是局地暴露而非单一数字。右栏，可检验的问题：逐年极端能否在长期平均气候之外解释分布；哪个维度最重要，强度、持续还是复合事件；分布边缘与更替是否最强于暴露变化最快处；下一步：把带年份记录匹配到局地极端暴露窗口。读法：左栏重述证据，右栏将其转化为可检验假设与紧接着的分析步骤。",
    src: [S.era5ex, S.trends, S.compound, S.area],
  },
};

function makeNotes({ en, zh, src }) {
  return ["English", en, "", "中文", zh, "", "[Sources]", ...src.map((item) => `- ${item}`)].join("\n");
}

function parseInspect(ndjson) {
  return String(ndjson || "").trim().split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));
}

async function writeBlob(filePath, blob) {
  await fs.writeFile(filePath, new Uint8Array(await blob.arrayBuffer()));
}

await fs.mkdir(previewDir, { recursive: true });
await fs.mkdir(layoutDir, { recursive: true });

const presentation = await PresentationFile.importPptx(await FileBlob.load(source));
if (presentation.slides.count !== 24) throw new Error(`Expected 24 source slides, found ${presentation.slides.count}`);

const originals = [];
for (let i = 0; i < 24; i += 1) originals.push(presentation.slides.getItem(i));

const transition = originals[23].duplicate();
const ranking = originals[19].duplicate();
const hero2024 = originals[21].duplicate();
const fourYears = originals[21].duplicate();
const anomaly2024 = originals[21].duplicate();
const recordYears = originals[21].duplicate();
const rxFourYears = originals[21].duplicate();
const exposure = originals[21].duplicate();
const closing = originals[23].duplicate();
if (presentation.slides.count !== 33) throw new Error(`Expected 33 slides after duplication, found ${presentation.slides.count}`);

async function inspectRecords() {
  return parseInspect((await presentation.inspect({ kind: "slide,textbox,image", maxChars: 500000 })).ndjson);
}

async function tagMarker(slide, marker) {
  const recs = await inspectRecords();
  const title = recs.filter((r) => r.slide === slide.slideNumber && r.kind === "textbox")[0];
  presentation.resolve(title.id).text = marker;
}

await tagMarker(transition, "@@T@@");
await tagMarker(ranking, "@@R@@");
await tagMarker(hero2024, "@@Y24@@");
await tagMarker(fourYears, "@@Y4@@");
await tagMarker(anomaly2024, "@@A4@@");
await tagMarker(recordYears, "@@REC@@");
await tagMarker(rxFourYears, "@@RX@@");
await tagMarker(exposure, "@@E@@");
await tagMarker(closing, "@@C@@");

// The original two-column closing slide is replaced by the new closing slide.
originals[23].delete();
if (presentation.slides.count !== 32) throw new Error(`Expected 32 slides after pruning, found ${presentation.slides.count}`);

async function markerIndex(marker) {
  const recs = await inspectRecords();
  const hit = recs.find((r) => r.kind === "textbox" && String(r.text || "").startsWith(marker));
  if (!hit) throw new Error(`Marker ${marker} not found`);
  return hit.slide;
}

async function place(marker, desiredOneBased) {
  const maxArg = presentation.slides.count;
  for (let arg = 0; arg <= maxArg; arg += 1) {
    const current = await markerIndex(marker);
    if (current === desiredOneBased) return;
    presentation.slides.getItem(current - 1).moveTo(arg);
    if ((await markerIndex(marker)) === desiredOneBased) return;
  }
  throw new Error(`Could not place ${marker} at ${desiredOneBased}`);
}

await place("@@T@@", 18);
await place("@@R@@", 23);
await place("@@Y24@@", 24);
await place("@@Y4@@", 25);
await place("@@A4@@", 26);
await place("@@REC@@", 27);
await place("@@RX@@", 28);
await place("@@E@@", 29);
await place("@@C@@", 32);

const snapshot = await inspectRecords();
const order = [];
for (let n = 1; n <= presentation.slides.count; n += 1) {
  const first = snapshot.filter((x) => x.slide === n && x.kind === "textbox")[0];
  order.push(first ? first.text : "(none)");
}
console.log("slide order titles:", JSON.stringify(order, null, 1));

function setTexts(slideNo, expectedPrefixes, newTexts) {
  const boxes = snapshot.filter((r) => r.slide === slideNo && r.kind === "textbox");
  if (boxes.length !== newTexts.length) {
    throw new Error(`Slide ${slideNo}: expected ${newTexts.length} textboxes, found ${boxes.length}`);
  }
  boxes.forEach((box, i) => {
    if (expectedPrefixes[i] && !String(box.text || "").startsWith(expectedPrefixes[i])) {
      throw new Error(`Slide ${slideNo} box ${i}: unexpected current text ${JSON.stringify(box.text)}`);
    }
    presentation.resolve(box.id).text = newTexts[i];
  });
}

setTexts(18, ["@@T@@"], transitionText);
setTexts(19, ["ERA5-EX full collection", "34", "annual indices", "26 standard indices", "R95p and R99p"], extremeDataBoxes);
setTexts(23, ["@@R@@", "Thin lines"], rankingText);
setTexts(24, ["@@Y24@@"], hero2024Text);
setTexts(25, ["@@Y4@@"], fourYearsText);
setTexts(26, ["@@A4@@"], anomaly2024Text);
setTexts(27, ["@@REC@@"], recordYearsText);
setTexts(28, ["@@RX@@"], rxFourYearsText);
setTexts(29, ["@@E@@"], exposureText);
setTexts(32, ["@@C@@"], closingText);

const swaps = [
  [23, images.ranking],
  [24, images.hero2024],
  [25, images.fourYears],
  [26, images.anomaly2024],
  [27, images.recordYears],
  [28, images.rxFourYears],
  [29, images.exposure],
];
for (const [slideNo, imagePath] of swaps) {
  const imageRecord = snapshot.find((r) => r.slide === slideNo && r.kind === "image");
  if (!imageRecord) throw new Error(`Slide ${slideNo} has no image record`);
  const oldImage = presentation.resolve(imageRecord.id);
  const frame = oldImage.position;
  oldImage.delete();
  const imageBytes = new Uint8Array(await fs.readFile(imagePath));
  presentation.slides.getItem(slideNo - 1).images.add({
    blob: imageBytes,
    contentType: "image/png",
    alt: path.basename(imagePath),
    fit: "contain",
    position: frame,
  });
}

for (let slideNo = 1; slideNo <= presentation.slides.count; slideNo += 1) {
  const slide = presentation.slides.getItem(slideNo - 1);
  slide.speakerNotes.textFrame.setText(makeNotes(notes[slideNo]));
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
await writeBlob(`${buildDir}/montage_merged.png`, montage);
await (await PresentationFile.exportPptx(presentation)).save(outPptx);

const finalInspect = await presentation.inspect({ kind: "slide,textbox,image,notes", maxChars: 900000 });
await fs.writeFile(`${buildDir}/final_merged.inspect.ndjson`, finalInspect.ndjson);
console.log("wrote", outPptx);
