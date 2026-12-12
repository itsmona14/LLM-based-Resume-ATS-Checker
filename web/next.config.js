import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: path.join(__dirname, "../"),
  // Keep pdf-parse and mammoth as native Node.js modules (not webpack-bundled)
  // This avoids pdf-parse's internal test-file read failing at build time
  serverExternalPackages: ["pdf-parse", "mammoth"],
};

export default nextConfig;
