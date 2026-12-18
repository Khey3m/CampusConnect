import tailwind from "@tailwindcss/vite";
import { defineConfig } from "vite";
export default defineConfig({
  optimizeDeps: {
    include: [
      "leaflet",
      "react",
      "react-dom/client",
      "lucide-react",
      "react/jsx-dev-runtime",
    ],
  },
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
