import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const variables = loadEnv(mode, process.cwd(), "");
  if (mode === "production") {
    const apiUrl = variables.VITE_API_URL;
    if (!apiUrl) throw new Error("VITE_API_URL is required for production builds");
    let parsed: URL;
    try { parsed = new URL(apiUrl); } catch { throw new Error("VITE_API_URL must be a valid absolute URL"); }
    if (parsed.protocol !== "https:" || parsed.pathname !== "/" || parsed.search || parsed.hash) throw new Error("VITE_API_URL must be an HTTPS origin in production");
    if (variables.VITE_DEMO_MODE === "true") throw new Error("VITE_DEMO_MODE cannot be enabled for production builds");
  }
  return {
    server: { host: "::", port: 8080 },
    plugins: [react()],
    resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  };
});
