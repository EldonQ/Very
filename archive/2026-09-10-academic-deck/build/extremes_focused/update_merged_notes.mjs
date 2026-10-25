import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { FileBlob, PresentationFile } from "@oai/artifact-tool";

const buildDir = "E:/CHECO26/Meeting20260910/build/extremes_focused";
const buildPath = `${buildDir}/build_merged_deck.mjs`;
const tmpModPath = `${buildDir}/_notes_module.tmp.mjs`;
const mergedPath = "E:/CHECO26/Meeting20260910/revised/China_environment_NSDM_ERA5EX_extremes_species_merged_final.pptx";
const backupPath = `${buildDir}/backup_merged_before_notes3.pptx`;

if (!fs.existsSync(backupPath)) fs.copyFileSync(mergedPath, backupPath);

const buildSrc = fs.readFileSync(buildPath, "utf8");
const sStart = buildSrc.indexOf("const S = {");
const sEnd = buildSrc.indexOf("\n};", sStart);
const nStart = buildSrc.indexOf("const notes = {");
const nEnd = buildSrc.indexOf("function makeNotes");
if (sStart < 0 || sEnd < 0 || nStart < 0 || nEnd < 0 || nEnd < nStart) throw new Error("S or notes block not found");
const sBlock = buildSrc.slice(sStart, sEnd + 3);
const notesBlock = buildSrc.slice(nStart, buildSrc.lastIndexOf("};", nEnd) + 2);
fs.writeFileSync(tmpModPath, `${sBlock}\n${notesBlock}\nexport { notes };\n`);

const { notes } = await import(pathToFileURL(tmpModPath).href);

function makeNotes({ en, zh, src }) {
  return ["English", en, "", "中文", zh, "", "[Sources]", ...src.map((item) => `- ${item}`)].join("\n");
}

const presentation = await PresentationFile.importPptx(await FileBlob.load(mergedPath));
if (presentation.slides.count !== 32) throw new Error(`Expected 32 slides, found ${presentation.slides.count}`);

for (let i = 0; i < 32; i += 1) {
  const slide = presentation.slides.getItem(i);
  const entry = notes[i + 1];
  if (!entry) throw new Error(`no notes entry for slide ${i + 1}`);
  slide.speakerNotes.textFrame.setText(makeNotes(entry));
  slide.speakerNotes.setVisible(true);
}

await (await PresentationFile.exportPptx(presentation)).save(mergedPath);
fs.unlinkSync(tmpModPath);
console.log("notes updated in place on", path.basename(mergedPath));
