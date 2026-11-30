import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  /* Fija la raíz del proyecto aunque haya otro lockfile en una carpeta superior. */
  outputFileTracingRoot: path.join(__dirname),
};

export default nextConfig;
