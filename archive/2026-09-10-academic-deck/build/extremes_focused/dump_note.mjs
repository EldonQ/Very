import { FileBlob, PresentationFile } from "@oai/artifact-tool";

const src = "E:/CHECO26/Meeting20260910/revised/China_environment_NSDM_ERA5EX_extremes_species_merged_final.pptx";
const want = (process.argv[2] || "1,12").split(",").map(Number);
const pres = await PresentationFile.importPptx(await FileBlob.load(src));
const rows = (await pres.inspect({ kind: "notes", maxChars: 900000 }))
  .ndjson.trim().split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
for (const n of want) {
  const r = rows.find((x) => x.slide === n);
  console.log(`===== slide ${n} =====`);
  console.log(String(r?.text || "").slice(0, 700));
  console.log("");
}
