import tailwind from "@tailwindcss/vite";
import { defineConfig } from "vite";
export default defineConfig({
  plugins: [tailwind()],
  server: {
    proxy: {
      "/api": { target: "http://127.0.0.1:8787", changeOrigin: true },
      "/identitytoolkit.googleapis.com": {
        target: "http://127.0.0.1:9099",
        changeOrigin: true,
      },
    },
  },
});
