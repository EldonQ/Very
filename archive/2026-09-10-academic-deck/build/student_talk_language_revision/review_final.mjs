import fs from "node:fs/promises";
import { FileBlob, PresentationFile } from "@oai/artifact-tool";

const finalPath = "E:/CHECO26/Meeting20260910/revised/China_environment_NSDM_ERA5EX_extremes_species_student_talk_revised.pptx";
const outDir = "E:/CHECO26/Meeting20260910/build/student_talk_language_revision/final_review";
await fs.mkdir(outDir, { recursive: true });

const presentation = await PresentationFile.importPptx(await FileBlob.load(finalPath));
if (presentation.slides.count !== 32) throw new Error(`Expected 32 slides, found ${presentation.slides.count}`);

for (let index = 0; index < 32; index += 1) {
  const slide = presentation.slides.getItem(index);
  const stem = `slide-${String(index + 1).padStart(2, "0")}`;
  const preview = await slide.export({ format: "png", scale: 1.5 });
  await fs.writeFile(`${outDir}/${stem}.png`, new Uint8Array(await preview.arrayBuffer()));
}
const montage = await presentation.export({ format: "png", montage: true, scale: 0.55 });
await fs.writeFile(`${outDir}/montage.png`, new Uint8Array(await montage.arrayBuffer()));
const inspect = await presentation.inspect({ kind: "slide,textbox,image,notes,layout", maxChars: 900000 });
await fs.writeFile(`${outDir}/final.inspect.ndjson`, inspect.ndjson);
console.log(JSON.stringify({ slides: presentation.slides.count, rendered: 32 }));
