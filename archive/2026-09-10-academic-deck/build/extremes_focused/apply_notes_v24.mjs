import fs from "node:fs";
import { FileBlob, PresentationFile } from "@oai/artifact-tool";
import { notes } from "./notes_v24.mjs";

const target =
  "E:/CHECO26/Meeting20260910/revised/China_environment_NSDM_ERA5EX_extremes_species_merged_final.pptx";
const backup = "E:/CHECO26/Meeting20260910/build/extremes_focused/backup_v24_before_notes.pptx";

if (!fs.existsSync(backup)) {
  fs.copyFileSync(target, backup);
  console.log("backup written:", backup);
}

const presentation = await PresentationFile.importPptx(await FileBlob.load(target));
const count = presentation.slides.count;
console.log("slides:", count);

const keys = Object.keys(notes).map(Number).sort((a, b) => a - b);
if (keys.length !== count || keys[0] !== 1 || keys[keys.length - 1] !== count) {
  throw new Error(`notes cover ${keys.length} slides but deck has ${count}`);
}

for (let n = 1; n <= count; n += 1) {
  const entry = notes[n];
  const text = `CN: ${entry.cn}\n\nEN: ${entry.en}`;
  const slide = presentation.slides.getItem(n - 1);
  slide.speakerNotes.textFrame.setText(text);
  slide.speakerNotes.setVisible(true);
}

await (await PresentationFile.exportPptx(presentation)).save(target);
console.log("notes updated in place on", target);
