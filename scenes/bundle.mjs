import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";
await build({
  entryPoints: ["scenes/main.js", "scenes/worlds.js", "scenes/tide.js"],
  outdir: "dist/studio",
  bundle: true,
  format: "esm",
  splitting: true,
  minify: true,
  legalComments: "eof",
  target: "es2021",
  chunkNames: "shared-[name]",
  logLevel: "info",
});

const licenses = await Promise.all(
  ["three", "matter-js"].map(
    async (name) => name + "\n" + (await readFile("node_modules/" + name + "/LICENSE", "utf8"))
  )
);
await writeFile("dist/studio/LICENSES.txt", licenses.join("\n"));
