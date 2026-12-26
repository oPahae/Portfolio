import { cpSync, existsSync } from "node:fs";
if (!existsSync("public/monaco/vs/loader.js"))
  cpSync("node_modules/monaco-editor/min/vs", "public/monaco/vs", {
    recursive: true,
  });
export default {
  devIndicators: false,
  async redirects() {
    return ["/tel", "/badHardware"].map((source) => ({
      source,
      destination: "/",
      permanent: false,
    }));
  },
};
