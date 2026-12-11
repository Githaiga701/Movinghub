import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@movinghub/core", "@movinghub/i18n"],
  redirects: async () => [{ source: "/", destination: "/en", permanent: false }],
};
export default config;
