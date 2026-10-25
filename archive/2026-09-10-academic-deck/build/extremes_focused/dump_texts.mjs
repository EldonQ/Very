import fs from "node:fs";

const p = "E:/CHECO26/Meeting20260910/revised/China_environment_NSDM_ERA5EX_extremes_species_merged_final.pptx.inspect.ndjson";
const rows = fs.readFileSync(p, "utf8").trim().split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
for (let n = 1; n <= 32; n += 1) {
  const boxes = rows.filter((r) => r.slide === n && r.kind === "textbox");
  console.log(`===== slide ${n} (${boxes.length} boxes) =====`);
  for (const b of boxes) {
    console.log("  | " + String(b.text || "").replace(/\s+/g, " ").slice(0, 260));
  }
}
