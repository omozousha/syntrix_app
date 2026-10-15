import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import fs from "fs";

const isProd = process.env.NODE_ENV === "production";
const PORT = 3000;

async function startServer() {
  const app = express();

  app.use(express.json());

  // Proxy to the external API to bypass CORS
  app.all("/api/proxy/*", async (req, res) => {
    const targetBase = "https://syntrix-backend.vercel.app/api/v1";
    const pathSuffix = req.params[0] || "";
    const queryString = new URLSearchParams(req.query as any).toString();
    const targetUrl = `${targetBase}/${pathSuffix}${queryString ? `?${queryString}` : ""}`;

    try {
      console.log(`[Proxy] ${req.method} ${targetUrl}`);
      
      const response = await fetch(targetUrl, {
        method: req.method,
        headers: {
          "Content-Type": "application/json",
          // Pass through authorization if present
          ...(req.headers.authorization ? { "Authorization": req.headers.authorization } : {}),
        },
        body: ["POST", "PUT", "PATCH"].includes(req.method) ? JSON.stringify(req.body) : undefined,
      });

      const data = await response.json();
      res.status(response.status).json(data);
    } catch (error: any) {
      console.error("[Proxy Error]", error);
      res.status(500).json({ error: "Failed to proxy request", details: error.message });
    }
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer();
