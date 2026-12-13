import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingExcludes: {
    "*": [
      "cv-service/**",
      ".next/cache/**",
      ".vscode/**",
      "env_data",
      "**/*.tsbuildinfo",
    ],
  },
};

export default nextConfig;
