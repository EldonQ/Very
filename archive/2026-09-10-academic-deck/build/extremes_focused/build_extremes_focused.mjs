import fs from "node:fs/promises";
import path from "node:path";
import { FileBlob, PresentationFile } from "@oai/artifact-tool";

const root = "E:/CHECO26/Meeting20260910";
const source = `${root}/revised/China_environment_NSDM_ERA5EX_extremes_species_revised_final.pptx`;
const buildDir = `${root}/build/extremes_focused`;
const previewDir = `${buildDir}/preview`;
const layoutDir = `${buildDir}/layout`;
const outPptx = `${root}/revised/China_environment_NSDM_ERA5EX_extremes_focused.pptx`;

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

const sources = {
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
  sourceLog: "Meeting20260910/source_log.md",
  deck24: "Meeting20260910/revised/China_environment_NSDM_ERA5EX_slide_script_bilingual.md",
};

// Two-column template (original slide 24) box order:
// [title, Lheader, Lbody, Lfoot1, Lfoot2, Rheader, Rbody, Rfoot]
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

// Chart template (original slides 19-21) box order: [title, footnote]
const rankingText = [
  "Which years were the most extreme?",
  "Left: dry-hot days per year, 2022-2025 in dark red. Right: year of each index's 76-year maximum.",
];

// Map template (original slides 22-23) box order:
// [title, big number, sub number, trend, footnote]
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

const extremeDataTitle = "Extreme-climate data: the ERA5-EX collection";
const extremeDataBoxes = [
  extremeDataTitle,
  "34",
  "annual indices",
  "26 standard indices\n8 compound-event indices\n1950 to 2025, annual, 0.1°\n5.24 GiB",
  "R95p and R99p end in 2024. Twenty-five files omit a units attribute. The percentile reference period is not documented.",
];

const notes = {
  1: {
    en: "Bridge slide: say in one sentence where the project stands, then state the new question. Completed in part one: 1,603 aligned 1 km environmental layers screened into interpretable variable groups; occurrence records cleaned and time-filtered to 1991 onward; N-SDM installed locally with the three-species smoke test passed. So data assembly and computing are no longer the constraint, which is what frees us to add a climate-extreme question. The question has three parts: how have extremes changed across China since 1950; where are extremes strongest today and where did they intensify fastest; and can year-to-year extremes explain species distributions beyond long-term mean climate. Tell the audience the evidence base up front: the complete ERA5-EX annual collection, 34 indices, 1950 to 2025, 0.1 degree. Then preview the structure of this part: the dataset, national trends, and then a series of maps that put individual extreme years on the map.",
    zh: "过渡页：先用一句话说明项目进展，再提出新问题。第一部分已完成：1603 层对齐的 1 km 环境图层并归入可解释的变量组；物种记录清洗并筛选到 1991 年以后；N-SDM 已在本机安装且三物种冒烟测试通过。因此数据整合与算力不再是限制，这让我们可以加入气候极端这一新问题。新问题分三部分：1950 年以来中国气候极端如何变化；今天极端最强、增强最快的区域在哪里；逐年极端能否在长期平均气候之外解释物种分布。先向听众交代证据基础：完整的 ERA5-EX 年度数据集，34 个指标，1950 到 2025 年，0.1°。然后预告本部分结构：先讲数据集与全国趋势，再用一系列地图把单个极端年份放到图上。",
    src: [sources.sourceLog, sources.deck24],
  },
  2: {
    en: "Introduce the dataset before any result, and state its limits openly. ERA5-EX is a global 0.1-degree annual collection from 1950 to 2025 with 34 indices: 26 standard temperature, rainfall and wet/dry indices, plus 8 compound-event indices that combine temperature and rainfall on the same day. Three caveats to say out loud: R95p and R99p stop in 2024; 25 files carry no units attribute, so units were reconstructed from the index definitions; and the percentile reference period behind TX90p, TN90p, WSDI, TX10p, TN10p and CSDI is not documented in the metadata. These caveats are the reason every number in this deck was re-checked against the raw annual series before it was placed on a slide, and the reason one index (TX90p) is later excluded from a record-year claim.",
    zh: "在讲任何结果之前先介绍数据，并明确说明其限制。ERA5-EX 是 1950 到 2025 年全球 0.1° 的年度数据集，共 34 个指标：26 个常规温度、降水与干湿指标，加 8 个把温度与降水在同一天组合的复合事件指标。要当面说明三点限制：R95p 与 R99p 只到 2024 年；25 个文件没有单位属性，单位依据指标定义重建；TX90p、TN90p、WSDI、TX10p、TN10p、CSDI 背后的百分位参考期在元数据中未记录。正因为这些限制，本 deck 中每个数字在上片之前都与原始年度序列重新核对过，也正因为如此，后面有一个指标（TX90p）被排除在纪录年结论之外。",
    src: [sources.era5ex, sources.audit, sources.inventory],
  },
  3: {
    en: "First result slide, national scale only. Three area-weighted China means over 76 years. The hottest day (TXx) rose 0.17 degrees C per decade. Dry-hot days rose 1.63 days per decade, the steepest of the three. The wettest day (RX1day) has a small negative slope but p equals 0.051, so present it as 'no clear national trend', never as a national decrease. Use the 11-year mean line to remove year-to-year noise, and point out that the dry-hot curve bends upward after about 1990. Close by saying the national mean is only the first layer: the maps that follow show that one national number can hide very different local realities.",
    zh: "第一张结果页，仅全国尺度。三条 76 年的面积加权全国均值曲线。年最高温（TXx）每十年上升 0.17 摄氏度；干热日每十年增加 1.63 天，是三者中最陡的；单日最大降水（RX1day）斜率略为负，但 p 等于 0.051，因此只能表述为“全国趋势不明确”，绝不能说成全国性下降。用 11 年均值线去掉年际噪声，并指出干热曲线约在 1990 年之后向上弯曲。结尾说明：全国均值只是第一层，后面的地图会显示一个全国数字可以掩盖多么不同的地方现实。",
    src: [sources.era5ex, sources.annual, sources.trends, sources.analyze],
  },
  4: {
    en: "Split heat into four dimensions between 1951-1980 and 1996-2025: intensity of the hottest day (+0.78 degrees C), warm nights TN90p (+8.11 percentage points), warm-spell duration WSDI (+11.47 days) and tropical nights TR (+4.60 days). Emphasise that these are different biological stresses: a single hot afternoon, nights without thermal recovery, and multi-week warm spells act on organisms in different ways and on different time scales. This is the argument for keeping several heat indices in the species models instead of collapsing everything into one mean-temperature variable.",
    zh: "把高温在 1951-1980 与 1996-2025 两个时段之间拆成四个维度：最热日强度（+0.78 摄氏度）、暖夜 TN90p（+8.11 个百分点）、暖期持续 WSDI（+11.47 天）、热带夜 TR（+4.60 天）。要强调这些是不同的生物学压力：一个炎热的下午、没有热恢复的夜晚、持续数周的高温过程，对生物的作用方式和时间尺度都不同。这正是物种模型中保留多个高温指标、而不是把一切压缩成一个平均温度变量的理由。",
    src: [sources.era5ex, sources.heat, sources.extension],
  },
  5: {
    en: "Compound events combine temperature and rainfall on the same day. Between the two periods, dry-hot days and warm-day-and-night events each gained about 7.7 days, wet-hot also increased, while the cold combinations (dry-cold, cold-day-and-night, wet-cold) decreased. The message for the audience: the climate is not simply warmer, it is warmer in combination with dry or wet conditions, and those combinations are the ones that drive mortality and recruitment failure in the field. This slide sets up the map section, because dry-hot is exactly the compound variable we now map year by year.",
    zh: "复合事件把温度与降水在同一天组合。两个时段相比，干热日与昼夜同暖事件各增加约 7.7 天，湿热也增加；而冷组合（干冷、昼夜同冷、湿冷）减少。要向听众传达的信息：气候不只是变暖，而是与干或湿条件组合着变暖，而这些组合正是野外导致死亡与更新失败的情形。这一页为地图部分做铺垫，因为干热正是接下来逐年制图的那个复合变量。",
    src: [sources.era5ex, sources.compound, sources.extension],
  },
  6: {
    en: "This slide answers 'which years were extreme' objectively, index by index, before any map is shown. Left panel: the annual China mean of dry-hot days for all 76 years; the four dark-red bars are 2022 to 2025 and they are the four highest bars in the whole series, so the recent record is not a single lucky year. Right panel: for each of 13 indices, the year of its 76-year national maximum. Read the colour split aloud: every heat and compound index sets its record in 2010, 2022 or 2024, i.e. in the recent period, while every rainfall index sets its record in 1954, 1956, 1964 or 1998, i.e. decades ago. So heat extremes are breaking records now; rainfall intensity extremes are not. One honest caveat to state: TX90p is left out of the right panel because its 2025 China mean jumps from 25.0 to 75.5 percent, which is not plausible, so we do not build any claim on it.",
    zh: "这一页在展示任何地图之前，逐指标客观回答“哪些年份最极端”。左图：76 年逐年全国干热日均值；四个深红柱是 2022 到 2025 年，它们是整条序列中最高的四根柱，说明近期纪录不是某一次的偶然。右图：13 个指标各自 76 年全国最大值出现的年份。把颜色分界讲出来：所有高温与复合指标的纪录年都落在 2010、2022 或 2024 年，即近期；而所有降水指标的纪录年落在 1954、1956、1964 或 1998 年，即几十年前。因此高温极端正在刷新纪录，降水强度极端则没有。要主动说明一个诚实的保留：TX90p 没有进入右图，因为它的 2025 年全国均值从 25.0% 跳到 75.5%，不可信，因此我们不基于它做任何结论。",
    src: [sources.zscores, sources.recYears, sources.rankScript, sources.mapsScript],
  },
  7: {
    en: "First single-year map: put exactly the year the previous slide flagged onto the map. This is dry-hot days per 0.1-degree cell in 2024. The China mean is 31.4 days, against 13.1 days in 1976, the lowest year of the series, a factor of 2.4. Describe the geography: the North China Plain, Inner Mongolia and the northeast carry the darkest cells, with the 95th percentile of the 2024 map at 43 days and the maximum cell at 58 days, while the Tibetan Plateau and the humid south stay much lower. Stress that the colour scale is fixed at 0 to 50 days and is deliberately reused on the next slide, so the audience's eye can compare years without any rescaling artefact.",
    zh: "第一张单年份地图：把上一页点名的那一年直接放到图上。这是 2024 年每 0.1° 格点的干热日数。全国均值 31.4 天，而序列最低的 1976 年为 13.1 天，相差 2.4 倍。描述地理格局：华北平原、内蒙古和东北是最深的色块，2024 年地图的 95 分位为 43 天、最大格点 58 天，而青藏高原和湿润的南方低得多。要强调色标固定为 0 到 50 天，并且下一页刻意沿用同一色标，因此听众的眼睛可以在没有任何重缩放伪影的情况下直接比较年份。",
    src: [sources.mapStats, sources.mapsScript, sources.era5ex],
  },
  8: {
    en: "The same variable, four years, one shared scale: 1976 (the record-low year), 1992, 2008 and 2024 (the record-high year), with China means of 13.1, 15.7, 23.6 and 31.4 days. The point of the small multiples is that no panel is rescaled, so the brightening from panel to panel is real change in the data, not a colour-bar artefact. Walk the audience from 1976 to 2024: the north and east brighten first, and by 2024 the dry-hot belt covers most of eastern China. This is the clearest way to show 'one specific year' and 'several years' on maps, which is what this part of the deck exists to do.",
    zh: "同一变量、四个年份、共用一个色标：1976（序列最低年）、1992、2008、2024（序列最高年），全国均值分别为 13.1、15.7、23.6、31.4 天。小倍数图的意义在于任何一幅都没有重新缩放，因此面板之间的变亮是数据的真实变化，而不是色标伪影。带着听众从 1976 走到 2024：北方和东部最先变亮，到 2024 年干热带已覆盖中国东部大部分地区。这是在地图上展示“某一个年份”和“某几个年份”最清楚的方式，也正是这部分片子存在的目的。",
    src: [sources.mapStats, sources.mapsScript, sources.era5ex],
  },
  9: {
    en: "2024 was not extreme in one variable only. This grid shows 2024 minus the 1951-1980 mean for four indices on one diverging scale: dry-hot +15.3 days, tropical nights +12.6 days, summer days +15.8 days and wet-hot +8.0 days. The share of mapped area with a positive anomaly is 99.2 percent for dry-hot, 90.6 percent for wet-hot, 72.5 percent for summer days and 61.4 percent for tropical nights. Say plainly what that means: in 2024 record heat coincided with record dry-hot stress over almost the entire country, while the night-time and summer-day signals are strong but more regional. This is the 'extreme condition' view of a single year, and it is the slide to use when someone asks whether 2024 was really exceptional.",
    zh: "2024 年并非只在一个变量上极端。这组图在同一个发散色标下展示 2024 年相对 1951-1980 均值的距平，共四个指标：干热 +15.3 天、热带夜 +12.6 天、夏季日 +15.8 天、湿热 +8.0 天。距平为正的制图面积占比：干热 99.2%、湿热 90.6%、夏季日 72.5%、热带夜 61.4%。直接说明含义：2024 年创纪录的高温与创纪录的干热压力在几乎全国范围同时出现，而夜间与夏季日信号虽强但更区域化。这是单一年份的“极端状态”视图，也是当有人问 2024 年是否真的异常时应当使用的一页。",
    src: [sources.mapStats, sources.mapsScript, sources.era5ex],
  },
  10: {
    en: "A different question from the national record: for every 0.1-degree cell, in which year was that cell's own dry-hot maximum set? 63.2 percent of the mapped area set its cell-level record in 2016 or later, 86.5 percent in 2000 or later, and the area-weighted mean record year is 2012. The histogram under the map shows record years piling up at the end of the series. Two method notes to give if asked: cells with no year-to-year variation are excluded, and where years tie the earliest year is kept, so the map is conservative rather than inflated. Interpretation for the audience: for most of China, the worst dry-hot year a local population has experienced lies inside the last decade, which is exactly the window our dated occurrence records cover.",
    zh: "与全国纪录不同的问题：对每个 0.1° 格点，它自己的干热最大值出现在哪一年？63.2% 的制图面积在 2016 年或之后创下格点纪录，86.5% 在 2000 年或之后，面积加权平均纪录年为 2012 年。地图下方的直方图显示纪录年堆积在序列末端。如被追问，给出两点方法说明：没有年际变化的格点被排除；年份并列时保留最早年份，因此这张图是保守而非夸大的。对听众的解释：对中国大部分地区而言，当地种群经历过的最差干热年就在最近十年内，而这恰好是我们带年份物种记录所覆盖的窗口。",
    src: [sources.mapStats, sources.mapsScript, sources.era5ex],
  },
  11: {
    en: "The honest counterpoint, and the slide that keeps the deck objective. Same four-year layout as the dry-hot slide, but for RX1day, the wettest day of each year. The national record is 1964 at 49.0 mm, followed by 1954 at 47.2 mm, 1998 at 46.7 mm and 2024 at 46.6 mm, fifth highest of 76 years. So unlike heat, the wettest-day records belong to the mid-20th century, and 2024 is high but not the record. Present this as the reason we never claim 'all extremes are increasing': heat extremes are setting records now, rainfall intensity extremes are not, at the national mean. The regional RX1day change map later in the deck shows why the national mean is not the whole story for rainfall.",
    zh: "诚实的反例页，也是让整份 deck 保持客观的一页。与干热页相同的四年份版式，但变量是 RX1day，即每年最湿的一天。全国纪录为 1964 年 49.0 mm，其后是 1954 年 47.2 mm、1998 年 46.7 mm、2024 年 46.6 mm（76 年中第五高）。因此与高温不同，最湿日纪录属于 20 世纪中期，2024 年虽高但不是纪录。把这页作为我们绝不说“所有极端都在增加”的理由：高温极端正在刷新纪录，而降水强度极端在全国均值上并没有。后面的 RX1day 区域变化地图会说明为什么全国均值不是降水的全部故事。",
    src: [sources.mapStats, sources.mapsScript, sources.era5ex],
  },
  12: {
    en: "Now the first map about level rather than change: where dry-hot extremes actually are today, as the 1996 to 2025 mean. The national mean is 23.9 days per year, but the map is far from uniform: the North China Plain, Inner Mongolia and the northeast exceed 30 days, while the Tibetan Plateau and the far south stay much lower; hotspots reach 39 days. This is the exposure a species experiences right now, which is why it belongs between the extreme-year maps and the change maps: first what a year looked like, then where the stress sits today, then how much it changed.",
    zh: "接下来第一张讲水平而非变化的地图：干热极端今天实际在哪里，即 1996 到 2025 年的平均。全国均值为每年 23.9 天，但空间上极不均匀：华北平原、内蒙古和东北超过 30 天，青藏高原和华南低得多，热点可达 39 天。这是物种当前实际承受的暴露，因此它应放在极端年份地图与变化地图之间：先看某一年是什么样，再看压力今天在哪里，最后看变化了多少。",
    src: [sources.era5ex, sources.exposureTif, sources.exposureScript],
  },
  13: {
    en: "The change map for the same variable. Comparing 1996 to 2025 with 1951 to 1980, dry-hot days rose 7.77 days on average and 99.1 percent of mapped land increased, so almost everywhere got more dry-hot days, but the increase is strongest in the north and east, exactly where today's exposure is already high. That overlap of high exposure and fast change is the ecologically interesting part: populations there face both a high baseline stress and a steep recent increase.",
    zh: "同一变量的变化地图。与 1951 到 1980 年相比，1996 到 2025 年干热日平均增加 7.77 天，99.1% 的制图陆地增加，即几乎各地都变多，但增幅最强在北方和东部，恰好是今天暴露本来就高的地区。高暴露与快速变化的重叠正是生态学上有意思的部分：那里的种群既面对高基线压力，又面对陡峭的近期增加。",
    src: [sources.era5ex, sources.dryHotTif, sources.area, sources.analyze],
  },
  14: {
    en: "Rainfall behaves differently, and this map is the evidence. The national mean barely moves, minus 0.90 mm with p equals 0.051, but the map splits: 47.7 percent of area increased and 52.3 percent decreased. Opposite regional pressures cancel in a national average, so species records must be matched to local extreme rainfall, not to one national value. Point at the regional pattern on the map rather than the national number when you present this slide.",
    zh: "降水表现不同，这张地图就是证据。全国均值几乎不变，为 −0.90 mm 且 p 等于 0.051，但地图分裂：47.7% 区域增加、52.3% 减少。方向相反的区域压力在全国平均中相互抵消，因此物种记录必须匹配当地极端降水，而不是一个全国数值。讲这页时指着地图上的区域格局讲，而不是讲全国数字。",
    src: [sources.era5ex, sources.rx1Tif, sources.area, sources.analyze],
  },
  15: {
    en: "Close by tying the extremes back to species work. Three findings to restate: heat intensified in every dimension (peaks, warm nights, long warm spells); compound events shifted toward dry-hot and warm day-and-night; and extreme rainfall split into opposite regional signals that cancel in a national mean. Then the testable question: do annual extremes explain distributions beyond long-term mean climate, which dimension matters most (intensity, duration or compound), and are range edges and turnover strongest where exposure changed fastest. The concrete next step is to match dated occurrences to local extreme-exposure windows, which the maps in this deck now make possible.",
    zh: "结尾把极端气候拉回物种工作。重申三个发现：高温在各维度增强（峰值、暖夜、长暖期）；复合事件向干热与昼夜同暖转变；极端降水分裂为方向相反的区域信号并在全国均值中抵消。然后提出可检验的问题：逐年极端能否在长期平均气候之外解释分布？哪个维度最重要（强度、持续或复合）？分布边缘与群落更替是否集中在暴露变化最快处？具体的下一步是把带年份的记录匹配到当地极端暴露窗口，而本 deck 的地图使这成为可能。",
    src: [sources.era5ex, sources.trends, sources.compound, sources.area],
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

// Drop the original slide 24 then the first 17 slides, leaving 18-23 plus the nine new slides.
originals[23].delete();
for (let i = 16; i >= 0; i -= 1) originals[i].delete();
if (presentation.slides.count !== 15) throw new Error(`Expected 15 slides after pruning, found ${presentation.slides.count}`);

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

await place("@@T@@", 1);
await place("@@R@@", 6);
await place("@@Y24@@", 7);
await place("@@Y4@@", 8);
await place("@@A4@@", 9);
await place("@@REC@@", 10);
await place("@@RX@@", 11);
await place("@@E@@", 12);
await place("@@C@@", 15);

let snapshot = await inspectRecords();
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

setTexts(1, ["@@T@@"], transitionText);
setTexts(2, ["ERA5-EX full collection", "34", "annual indices", "26 standard indices", "R95p and R99p"], extremeDataBoxes);
setTexts(6, ["@@R@@", "Thin lines"], rankingText);
setTexts(7, ["@@Y24@@"], hero2024Text);
setTexts(8, ["@@Y4@@"], fourYearsText);
setTexts(9, ["@@A4@@"], anomaly2024Text);
setTexts(10, ["@@REC@@"], recordYearsText);
setTexts(11, ["@@RX@@"], rxFourYearsText);
setTexts(12, ["@@E@@"], exposureText);
setTexts(15, ["@@C@@"], closingText);

// Swap images on the new slides, keeping each template's frame.
const swaps = [
  [6, images.ranking],
  [7, images.hero2024],
  [8, images.fourYears],
  [9, images.anomaly2024],
  [10, images.recordYears],
  [11, images.rxFourYears],
  [12, images.exposure],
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
await writeBlob(`${buildDir}/montage.png`, montage);
await (await PresentationFile.exportPptx(presentation)).save(outPptx);

const finalInspect = await presentation.inspect({ kind: "slide,textbox,image,notes", maxChars: 600000 });
await fs.writeFile(`${buildDir}/final.inspect.ndjson`, finalInspect.ndjson);
console.log("wrote", outPptx);
