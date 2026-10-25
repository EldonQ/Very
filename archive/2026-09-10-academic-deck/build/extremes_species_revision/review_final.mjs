import fs from "node:fs/promises";
import { FileBlob, PresentationFile } from "@oai/artifact-tool";

const finalPath = "E:/CHECO26/Meeting20260910/revised/China_environment_NSDM_ERA5EX_extremes_species_revised_final.pptx";
const outDir = "E:/CHECO26/Meeting20260910/build/extremes_species_revision/final_review";
await fs.mkdir(outDir, { recursive: true });

const presentation = await PresentationFile.importPptx(await FileBlob.load(finalPath));
if (presentation.slides.count !== 24) throw new Error(`Expected 24 slides, found ${presentation.slides.count}`);

const inspect = await presentation.inspect({
  kind: "slide,textbox,image,notes,layout",
  maxChars: 650000,
});
await fs.writeFile(`${outDir}/final.inspect.ndjson`, inspect.ndjson);

const records = String(inspect.ndjson).trim().split(/\r?\n/).filter(Boolean).map(JSON.parse);
const extremeText = records
  .filter((item) => item.slide >= 18 && item.slide <= 24)
  .map((item) => item.text ?? item.title ?? "")
  .join("\n");
if (/N-SDM/i.test(extremeText)) throw new Error("Slides 18-24 still contain N-SDM text or notes");

for (let number = 18; number <= 24; number += 1) {
  const slide = presentation.slides.getItem(number - 1);
  const preview = await slide.export({ format: "png", scale: 1.5 });
  await fs.writeFile(`${outDir}/slide-${number}.png`, new Uint8Array(await preview.arrayBuffer()));
}

const montage = await presentation.export({ format: "png", montage: true, scale: 0.55 });
await fs.writeFile(`${outDir}/final_montage.png`, new Uint8Array(await montage.arrayBuffer()));

const notes = records.filter((item) => item.kind === "notes");
if (notes.length !== 24) throw new Error(`Expected 24 note records, found ${notes.length}`);
for (const note of notes) {
  for (const marker of ["English", "中文", "[Sources]"]) {
    if (!note.text.includes(marker)) throw new Error(`Slide ${note.slide} notes are missing ${marker}`);
  }
}

console.log(JSON.stringify({ slides: 24, notes: 24, extremeSectionHasNSDM: false }));
