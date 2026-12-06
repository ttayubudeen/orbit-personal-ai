
import { neon } from "@neondatabase/serverless";

interface Env {
  DATABASE_URL: string;
  FRONTEND_URL: string;
}

function corsHeaders(origin: string, allowedOrigin: string) {
  const headers = new Headers({
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Vary": "Origin"
  });

  if (origin === allowedOrigin) {
    headers.set("Access-Control-Allow-Origin", origin);
  }

  return headers;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin, env.FRONTEND_URL);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    const url = new URL(request.url);
    if (url.pathname === "/") {
      return Response.json(
        {
          name: "ORBIT API",
          status: "running",
          backend: "Cloudflare Workers",
          database: "Neon PostgreSQL",
          endpoints: ["/health", "/db-check"]
        },
        { headers }
      );
    }

    if (url.pathname === "/health") {
      return Response.json(
        { status: "ok", service: "orbit-api" },
        { headers }
      );
    }

    if (url.pathname === "/db-check" && request.method === "GET") {
      try {
        const sql = neon(env.DATABASE_URL);
        const result = await sql`SELECT 1 AS connected`;

        return Response.json(
          { status: "ok", database: "connected", result },
          { headers }
        );
      } catch (error) {
        console.error("Database connection failed:", error);

        return Response.json(
          { status: "error", database: "unavailable" },
          { status: 503, headers }
        );
      }
    }

    return Response.json(
      { error: "Not found" },
      { status: 404, headers }
    );
  }
};
