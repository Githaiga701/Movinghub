import type { Storage } from "./storage";

export const fakeStorage: Storage = {
  uploadUrl: async (path) => ({ path, token: "test-token" }),
  viewUrl: async (path) => `https://storage.test/${path}`,
};
