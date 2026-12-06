import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const folder = new URL("../rules/adguard-tracking/", import.meta.url);
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");

function main() {
  const source = readFileSync(new URL("source.txt", folder), "utf8");
  const metadata = JSON.parse(readFileSync(new URL("source.json", folder), "utf8"));
  if (hash(source) !== metadata.selectionSha256 || !/^[0-9a-f]{64}$/.test(metadata.sha256) ||
      !source.includes("! Version: " + metadata.version + "\n") ||
      !source.includes("! License: " + metadata.license + "\n")) {
    throw new Error("La selección de rastreadores de AdGuard no coincide con su origen fijado.");
  }
  const entries = source.trimEnd().split("\n").filter(line => !line.startsWith("!"));
  const domains = entries.map(line => {
    const match = line.match(/^\|\|([\w.-]+)\^$/);
    if (!match) throw new Error("Regla de rastreo ajena a la selección de dominios: " + line);
    return match[1];
  });
  if (!domains.length || domains.length > 30 || new Set(domains).size !== domains.length) {
    throw new Error("Tamaño de la selección de AdGuard inválido.");
  }
  const output = "export const additionalTrackers = " + JSON.stringify(domains.sort(), null, 2) + ";\n";
  const compiled = new URL("domains.js", folder);
  if (process.argv[2] === "--check") {
    if (readFileSync(compiled, "utf8") !== output) throw new Error("El filtro generado no coincide con la fuente.");
  } else {
    writeFileSync(compiled, output);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
