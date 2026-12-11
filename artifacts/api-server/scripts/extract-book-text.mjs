import { execFileSync } from "node:child_process";
import { readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const artifactDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const knowledgeDir = path.join(artifactDir, "knowledge");
const pdfFiles = (await readdir(knowledgeDir)).filter((name) =>
  name.toLowerCase().endsWith(".pdf"),
);

if (pdfFiles.length !== 1) {
  throw new Error(
    pdfFiles.length === 0
      ? "Upload one TSSM book PDF to artifacts/api-server/knowledge before extracting."
      : "Keep only one PDF in artifacts/api-server/knowledge before extracting.",
  );
}

const pdfPath = path.join(knowledgeDir, pdfFiles[0]);
const extracted = execFileSync(
  "pdftotext",
  ["-layout", "-nopgbrk", pdfPath, "-"],
  { encoding: "utf8", maxBuffer: 100 * 1024 * 1024 },
);
const cleaned = extracted
  .replace(/\r\n?/g, "\n")
  .split("\n")
  .filter((line) => !/^\s*(?:\d+|[ivxlcdm]+)\s*$/i.test(line))
  .join("\n")
  .replace(/\n{3,}/g, "\n\n")
  .trim();

await writeFile(path.join(knowledgeDir, "tssm-book.txt"), `${cleaned}\n`, "utf8");
console.info(`Book text extracted; ${cleaned.length} characters written.`);
