import fs from "node:fs/promises";
import { FileBlob, PresentationFile } from "@oai/artifact-tool";

const source = "E:/CHECO26/Meeting20260910/revised/China_environment_NSDM_ERA5EX_full.pptx";
const output = "E:/CHECO26/Meeting20260910/build/slide15_revision/current.inspect.ndjson";

await fs.mkdir("E:/CHECO26/Meeting20260910/build/slide15_revision", { recursive: true });
const presentation = await PresentationFile.importPptx(await FileBlob.load(source));
const snapshot = await presentation.inspect({
  kind: "slide,textbox,shape,image,table,chart,notes,layout",
  maxChars: 300000,
});
await fs.writeFile(output, snapshot.ndjson);
console.log(JSON.stringify({ slides: presentation.slides.count, output }));
