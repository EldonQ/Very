import fs from "node:fs/promises";
import { FileBlob, PresentationFile } from "@oai/artifact-tool";

const source = "E:/CHECO26/Meeting20260910/revised/China_environment_NSDM_ERA5EX_extremes_species_merged_final.pptx";
const buildDir = "E:/CHECO26/Meeting20260910/build/student_talk_language_revision";
const candidate = `${buildDir}/candidate_student_talk_revised.pptx`;
const previewDir = `${buildDir}/candidate_preview`;
const layoutDir = `${buildDir}/candidate_layout`;

const textBySlide = {
  1: [
    "China environmental data, N-SDM\nand climate extremes",
    "Progress update and questions for discussion",
    "Discussion with Adde Antoine and Florian Altermatt, 10 September 2026",
  ],
  2: [
    "China environmental data library",
    "1,603",
    "aligned 1 km layers",
    "532 climate\n540 land use\n237 human pressure\n196 soil\n98 other layers",
    "The 1,603 layers are alternatives across variables, years and scenarios, not 1,603 independent predictors.",
  ],
  3: [
    "Climate data and projection years",
    "532",
    "climate layers",
    "28 present variables\n2030, 2055 and 2085\nBCC-CSM2-MR and ensemble mean\nSSP1-2.6, SSP2-4.5 and SSP5-8.5",
    "Before modelling, retain climate variables with distinct ecological meaning.",
  ],
  4: [
    "Land-use data and projection years",
    "540",
    "land-use layers",
    "2020 baseline\n2030, 2050 and 2100\nThree SSP pathways\nClass proportions and landscape metrics",
    "2030 is the only exact future-year match between climate and land use.",
  ],
  5: [
    "Human-pressure data through time",
    "237",
    "human-pressure layers",
    "footHII, 2001 to 2020\nLandScan, 2000 to 2024\nSMOD, 1975 to 2030\nFootprint, population and urbanization",
    "Proposed rule: match each occurrence to the same-year or nearest-earlier layer from each source.",
  ],
  6: [
    "Soil and terrain predictors",
    "200",
    "soil and topography layers",
    "196 soil layers\nSeven depths and profile summaries\nElevation, slope and aspect\nTerrain ruggedness",
    "Depth and profile variants need screening before modelling.",
  ],
  7: [
    "Vegetation, accessibility and sampling bias",
    "47",
    "vegetation and distance layers",
    "30 vegetation layers\n17 distance layers\nNDVI, 2020 to 2022\nDistance to water, streams, roads and cities",
    "Road and city distance may describe both ecology and observation effort.",
  ],
  8: [
    "River-network predictors",
    "47",
    "static hydrography layers",
    "Flow accumulation and stream order\nRiver segments and direction\nUpstream and downstream distance\nChannel elevation and slope",
    "Static network structure does not represent annual discharge or water temperature.",
  ],
  9: [
    "Time alignment across datasets",
    "2030",
    "shared climate and land-use year",
    "Occurrences, 1991 to 2026\nClimate baseline, 1991 to 2020\nClimate projections, 2030, 2055, 2085\nLand-use projections, 2030, 2050, 2100",
    "Start with 2030. Later projections require a documented time-matching rule.",
  ],
  10: [
    "Occurrence data: national coverage and fish case study",
    "ALL TAXA",
    "11.08M",
    "records\n44,583 species",
    "FISH SUBSET",
    "13,394",
    "records\n425 species",
  ],
  11: [
    "What the 1991 cutoff removes",
    "9.1%",
    "of fish records have no year",
    "11,718",
    "fish records remain after 1991",
    "Track both record loss and species loss before temporal matching.",
  ],
  12: [
    "Species remaining after the 1991 cutoff",
    "19,311 to 11,628",
    "all taxa, minimum 30 records",
    "92 to 78",
    "fish subset, minimum 30 records",
    "These counts remain provisional until the full cleaning workflow is complete.",
  ],
  13: [
    "Occurrence cleaning and time matching",
    "Cleaning before modelling",
    "Retain present records\nKeep years from 1991 onward\nRemove missing years\nRequire coordinate uncertainty of 5 km or less\nAudit coordinates and remove duplicates",
    "Log every filtering loss.",
    "Review two-decimal coordinates by source before applying a hard filter.",
    "Time matching in N-SDM",
    "Match to the previous time slice\nApply five-year temporal thinning\nSelect the future scenario",
    "Sensitivity runs: no time matching, cutoff at 2000, and thinning of 0 or 10 years",
  ],
  14: [
    "Antoine's global occurrence summary",
    "1.21M",
    "species rows",
    "1.010B retained entries\n2.856B source records\n1990 to 2026 summary\nAbout 100 GB for the full dataset",
    "Current names match 408 of 425 fish species. Reconcile GBIF keys, synonyms and cleaning rules before pooling records.",
  ],
  15: [
    "Questions supported by the China datasets",
    "Scientific questions",
    "Where are current suitable areas and biodiversity hotspots?\n\nWhich environmental drivers matter across species and regions?\n\nHow might ranges and community composition change under future scenarios?",
    "Main outputs: suitability, richness and turnover.",
    "Report uncertainty across species, scenarios and models.",
    "Model comparison",
    "Use N-SDM for multi-species modelling, temporal matching and future projections.\n\nCompare it with MaxEnt, GAM, random forest and boosted trees.",
    "Keep records, predictor groups, background points and spatial cross-validation consistent across models.",
  ],
  16: [
    "Local N-SDM setup",
    "Machine",
    "Intel Xeon w7-3455\n24 cores and 48 threads\n128 GB RAM\n2 TB NVMe and 8 TB HDD",
    "Windows 10 with WSL2 Ubuntu 24.04",
    "Working data run much faster inside the WSL ext4 file system than through /mnt/e.",
    "Deployment",
    "N-SDM v2.0.2\nR 4.3.x\nSlurm 23.11.4 on one node\n48 CPUs, RealMemory 60 GB",
    "The current setup uses one local workstation, with no external cluster.",
  ],
  17: [
    "Local N-SDM smoke test",
    "Observed",
    "3.1 GB input\nAbout one hour\n3 to 4 GB peak RAM\n234 GeoTIFF outputs\nNo failed Slurm jobs",
    "Every stage from pre_A to sce_D completed.",
    "Five methods and three species produced the final nested ensembles.",
    "What this test establishes",
    "The installation, scheduling and input-output workflow completed successfully.\n\nRuntime and memory for a national run remain unknown.",
    "Next benchmark: 5 to 10 species covering low and high record counts.",
  ],
  18: [
    "Why add climate extremes now",
    "Ready now",
    "1,603 aligned environmental layers organized into interpretable groups.\n\nOccurrence records cleaned and time-filtered from 1991 onward.\n\nN-SDM deployed locally, with the three-species smoke test completed.",
    "The data and computing workflow are ready for a focused analysis.",
    "The remaining decision is the biological question.",
    "Question for the next stage",
    "How have climate extremes changed across China since 1950?\n\nWhere is current exposure highest, and where did it increase fastest?\n\nDo annual extremes add information beyond long-term mean climate?",
    "ERA5-EX provides the annual exposure history needed to test these questions.",
  ],
  19: [
    "ERA5-EX annual extreme-climate indices",
    "34",
    "annual indices",
    "26 standard indices\n8 compound-event indices\n1950 to 2025, annual, 0.1°\n5.24 GiB",
    "Data checks: R95p and R99p end in 2024, 25 files omit units, and the percentile reference period is undocumented.",
  ],
  20: [
    "National trends in heat, dry-hot days and heavy rainfall",
    "Area-weighted China means. Blue curves show 11-year means; orange lines show linear trends.",
  ],
  21: [
    "Heat intensified in four different ways",
    "Thin curves show annual means; dark curves show 11-year means. Periods compared: 1951-1980 and 1996-2025.",
  ],
  22: [
    "Compound events shifted from cold to hot",
    "Area-weighted China means. Positive values indicate more event days in 1996-2025 than in 1951-1980.",
  ],
  23: [
    "Heat records are recent, rainfall records are older",
    "Left: annual dry-hot days, with 2022-2025 highlighted. Right: the year of each index's national maximum.",
  ],
  24: [
    "Dry-hot days reached a national record in 2024",
    "31.4 days",
    "China mean in 2024",
    "13.1 days in 1976\n2.4 times the 1976 level",
    "Dry-hot days: Tmax above its 90th percentile and rainfall below 1.5 mm. The 0-50 day scale is reused on the next slide.",
  ],
  25: [
    "Dry-hot exposure increased from 1976 to 2024",
    "+18.3 days",
    "2024 minus 1976, China mean",
    "13.1 / 15.7 / 23.6 / 31.4\nshared 0-50 day scale",
    "All four maps use the same colour scale, allowing direct comparison across years.",
  ],
  26: [
    "2024 was extreme across four heat-related measures",
    "+8 to +16",
    "days relative to the 1951-1980 mean",
    "+15.3 / +12.6 / +15.8 / +8.0\ndry-hot / TR / SU / wet-hot",
    "All panels use one diverging scale. Dry-hot anomalies were positive over 99.2% of mapped land.",
  ],
  27: [
    "Most grid cells set dry-hot records after 2000",
    "63.2%",
    "of area set a record in 2016 or later",
    "86.5% since 2000\nmean record year 2012",
    "Each cell's dry-hot maximum during 1950-2025. Constant cells are excluded; ties retain the earliest year.",
  ],
  28: [
    "Wettest-day records remain in earlier decades",
    "49.0 mm",
    "China mean in the 1964 record year",
    "1954: 47.2 / 1998: 46.7 mm\n2024: 46.6 mm, fifth highest",
    "The four maps share a 0-130 mm scale. Recent years rank high, but none exceeds the 1964 national maximum.",
  ],
  29: [
    "Current dry-hot exposure",
    "23.9 days",
    "annual mean, 1996 to 2025",
    "16.2 days in 1951 to 1980\n77.1% of area now exceeds 20 days",
    "Current exposure is highest across northern and eastern China, with local means reaching 39 days per year.",
  ],
  30: [
    "Dry-hot days increased across almost all mapped land",
    "+7.77 days",
    "1996-2025 minus 1951-1980",
    "+1.63 days per decade\np < 0.001",
    "Dry-hot days increased over 99.1% of mapped land, with the largest increases in northern and eastern China.",
  ],
  31: [
    "Wettest-day change has no single national direction",
    "−0.90 mm",
    "1996-2025 minus 1951-1980",
    "−0.23 mm per decade\np = 0.051",
    "Mapped area is almost evenly split: 47.7% increased and 52.3% decreased.",
  ],
  32: [
    "Questions for the species analysis",
    "What the climate analysis tells us",
    "Heat intensified through hotter peaks, warmer nights and longer warm spells.\n\nCompound events shifted toward dry-hot and warm day-and-night conditions.\n\nExtreme rainfall changed in opposite directions across regions.",
    "National means hide important spatial contrasts.",
    "Species analyses need local exposure histories.",
    "Decisions for discussion",
    "Do annual extremes explain distributions beyond long-term mean climate?\n\nWhich exposure dimension should we test first?\n\nShould the first analysis focus on range edges, community turnover or both?",
    "Proposed next step: match dated occurrences to local exposure in the same year and the previous 5 and 10 years.",
  ],
};

function parseInspect(ndjson) {
  return String(ndjson || "").trim().split(/\r?\n/).filter(Boolean).map(JSON.parse);
}

await fs.mkdir(buildDir, { recursive: true });
await fs.mkdir(previewDir, { recursive: true });
await fs.mkdir(layoutDir, { recursive: true });

const presentation = await PresentationFile.importPptx(await FileBlob.load(source));
if (presentation.slides.count !== 32) throw new Error(`Expected 32 slides, found ${presentation.slides.count}`);

const records = parseInspect((await presentation.inspect({ kind: "slide,textbox", maxChars: 500000 })).ndjson);
for (let slideNo = 1; slideNo <= 32; slideNo += 1) {
  const boxes = records.filter((r) => r.slide === slideNo && r.kind === "textbox");
  const replacement = textBySlide[slideNo];
  if (!replacement || boxes.length !== replacement.length) {
    throw new Error(`Slide ${slideNo}: ${boxes.length} text boxes, ${replacement?.length ?? 0} replacements`);
  }
  boxes.forEach((box, index) => {
    presentation.resolve(box.id).text = replacement[index];
  });
}

for (let index = 0; index < presentation.slides.count; index += 1) {
  const slide = presentation.slides.getItem(index);
  const stem = `slide-${String(index + 1).padStart(2, "0")}`;
  const preview = await slide.export({ format: "png", scale: 1.5 });
  await fs.writeFile(`${previewDir}/${stem}.png`, new Uint8Array(await preview.arrayBuffer()));
  const layout = await slide.export({ format: "layout" });
  await fs.writeFile(`${layoutDir}/${stem}.layout.json`, await layout.text());
}

const montage = await presentation.export({ format: "png", montage: true, scale: 0.55 });
await fs.writeFile(`${buildDir}/candidate_montage.png`, new Uint8Array(await montage.arrayBuffer()));
await (await PresentationFile.exportPptx(presentation)).save(candidate);
const inspect = await presentation.inspect({ kind: "slide,textbox,image,chart,table,notes,layout", maxChars: 900000 });
await fs.writeFile(`${buildDir}/candidate.inspect.ndjson`, inspect.ndjson);
console.log(candidate);
