import fs from "node:fs/promises";
import { FileBlob, PresentationFile } from "@oai/artifact-tool";

const source = "E:/CHECO26/Meeting20260910/revised/China_environment_NSDM_ERA5EX_extremes_species_revised_final.pptx";
const p = await PresentationFile.importPptx(await FileBlob.load(source));
const recs = (await p.inspect({ kind: "slide,textbox,image,notes", maxChars: 900000 })).ndjson
  .trim().split(/\r?\n/).filter(Boolean).map(JSON.parse);
await fs.writeFile("E:/CHECO26/Meeting20260910/build/extremes_focused/source.inspect.ndjson",
  recs.map((r) => JSON.stringify(r)).join("\n"));
for (let s = 1; s <= p.slides.count; s += 1) {
  const tb = recs.filter((r) => r.slide === s && r.kind === "textbox");
  const im = recs.filter((r) => r.slide === s && r.kind === "image");
  const nt = recs.filter((r) => r.slide === s && r.kind === "notes");
  console.log(`--- slide ${s} | images:${im.length} | notes:${nt.length ? nt[0].text.length : 0} chars`);
  for (const b of tb) console.log(`   [${b.bbox ? b.bbox.map((v) => Math.round(v)).join(",") : ""}] ${JSON.stringify(String(b.text).slice(0, 110))}`);
}
const montage = await p.export({ format: "png", montage: true, scale: 0.8 });
await fs.writeFile("E:/CHECO26/Meeting20260910/build/extremes_focused/source_montage.png", new Uint8Array(await montage.arrayBuffer()));
console.log("wrote source_montage.png");
