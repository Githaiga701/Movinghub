import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@movinghub/api", "@movinghub/core", "@movinghub/db", "@movinghub/i18n", "@movinghub/validators"],
  redirects: async () => [{ source: "/", destination: "/en", permanent: false }],
};
export default config;
