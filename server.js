import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;
const API_TARGET = process.env.API_TARGET || "http://localhost:8000";

// Proxy /api and /media to the Django backend
app.use(
  "/api",
  createProxyMiddleware({ target: API_TARGET, changeOrigin: true }),
);
app.use(
  "/media",
  createProxyMiddleware({ target: API_TARGET, changeOrigin: true }),
);

// Serve static files from the Vite build
app.use(express.static(path.join(__dirname, "dist")));

// SPA fallback — all other routes serve index.html
app.get("/{*splat}", (_req, res) => {
  res.sendFile(path.join(__dirname, "dist", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Proxying /api and /media to ${API_TARGET}`);
});
