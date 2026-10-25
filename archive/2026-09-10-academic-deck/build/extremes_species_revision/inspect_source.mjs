import fs from "node:fs/promises";
import { FileBlob, PresentationFile } from "@oai/artifact-tool";

const source = "E:/CHECO26/Meeting20260910/revised/China_environment_NSDM_ERA5EX_full_slide15_revised.pptx";
const outDir = "E:/CHECO26/Meeting20260910/build/extremes_species_revision/source_preview";
await fs.mkdir(outDir, { recursive: true });

const presentation = await PresentationFile.importPptx(await FileBlob.load(source));
const snapshot = await presentation.inspect({
  kind: "slide,textbox,image,chart,table,notes,layout",
  maxChars: 400000,
});
await fs.writeFile(`${outDir}/source.inspect.ndjson`, snapshot.ndjson);

for (let index = 0; index < presentation.slides.count; index += 1) {
  const slide = presentation.slides.getItem(index);
  const number = String(index + 1).padStart(2, "0");
  const preview = await slide.export({ format: "png", scale: 1.5 });
  await fs.writeFile(`${outDir}/slide-${number}.png`, new Uint8Array(await preview.arrayBuffer()));
  const layout = await slide.export({ format: "layout" });
  await fs.writeFile(`${outDir}/slide-${number}.layout.json`, await layout.text());
}

const montage = await presentation.export({ format: "png", montage: true, scale: 0.55 });
await fs.writeFile(`${outDir}/montage.png`, new Uint8Array(await montage.arrayBuffer()));
console.log(JSON.stringify({ slides: presentation.slides.count, outDir }));
