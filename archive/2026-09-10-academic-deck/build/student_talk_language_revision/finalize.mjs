import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const skillDir = "C:/Users/LQ/.codex/plugins/cache/openai-primary-runtime/presentations/26.905.11957/skills/presentations";
const workspaceDir = "E:/CHECO26/Meeting20260910";
const sourcePath = `${workspaceDir}/revised/China_environment_NSDM_ERA5EX_extremes_species_merged_final.pptx`;
const candidatePath = `${workspaceDir}/build/student_talk_language_revision/candidate_student_talk_revised.pptx`;
const finalPath = `${workspaceDir}/revised/China_environment_NSDM_ERA5EX_extremes_species_student_talk_revised.pptx`;
const stagingDir = `${workspaceDir}/build/student_talk_language_revision/finalizer`;

const { finalizePresentation } = await import(pathToFileURL(
  path.join(skillDir, "container_tools/artifact_tool_utils.mjs"),
).href);

await fs.mkdir(stagingDir, { recursive: true });
const result = await finalizePresentation({
  workspaceDir,
  candidatePath,
  finalPath,
  pythonExecutable: "C:/Users/LQ/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe",
  integrityValidatorPath: path.join(skillDir, "container_tools/inspect_presentation_package_integrity.py"),
  layoutValidatorPath: path.join(skillDir, "container_tools/inspect_presentation_layout_geometry.py"),
  layoutArgs: [
    "--expected-slide-size-emu", "12192000,6858000",
    "--validate-bullet-geometry",
    "--validate-heading-fit",
  ],
  explicitTotalSlideCount: 32,
  requiredNativeTableOwnerSlides: [],
  requiredNativeChartOwnerSlides: [],
  sourceTemplatePath: sourcePath,
  requiredTemplateReferenceSlides: Array.from({ length: 32 }, (_, index) => index + 1),
  minimumTemplateCoverageRatio: 1,
  fontPolicy: {
    basis: "reference",
    families: ["Times New Roman"],
    scriptFonts: { ea: "SimSun" },
    referencePath: sourcePath,
    referenceSha256: "9131508faed8941c4549f5348a00b81008eef5cd9ff07e21dadc1115934cd5ab",
  },
  verifyArtifactToolImport: true,
  receiptPath: `${stagingDir}/validation.json`,
});

console.log(JSON.stringify(result, null, 2));
