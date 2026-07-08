// Carry proxy — the ONLY thing that holds your Anthropic key.
   const DISTILL_MODEL = "claude-haiku-4-5-20251001";
   const MAX_PROMPT_CHARS = 20000;
   const RATE_MAX = 20;
   const RATE_WINDOW_MS = 60_000;

   const hits = new Map();
   function rateLimited(ip){
     const now = Date.now();
     const arr = (hits.get(ip) || []).filter(t => now - t < RATE_WINDOW_MS);
     arr.push(now); hits.set(ip, arr);
     return arr.length > RATE_MAX;
   }

   export default async (req) => {
     if (req.method !== "POST") return new Response("POST only", { status: 405 });
     const secret = req.headers.get("x-carry-secret") || "";
     if (!process.env.CARRY_SECRET || secret !== process.env.CARRY_SECRET) {
       return Response.json({ error: "unauthorized" }, { status: 401 });
     }
     const ip = req.headers.get("x-nf-client-connection-ip") || req.headers.get("x-forwarded-for") || "unknown";
     if (rateLimited(ip)) return Response.json({ error: "rate limited" }, { status: 429 });

     let body;
     try { body = await req.json(); } catch { return Response.json({ error: "bad json" }, { status: 400 }); }
     const { task = "distill", prompt = "" } = body;

     if (!prompt || prompt.length > MAX_PROMPT_CHARS) {
       return Response.json({ error: "prompt missing or too large" }, { status: 400 });
     }

     try {
       const r = await fetch("https://api.anthropic.com/v1/messages", {
         method: "POST",
         headers: {
           "Content-Type": "application/json",
           "x-api-key": process.env.ANTHROPIC_API_KEY,
           "anthropic-version": "2023-06-01"
         },
         body: JSON.stringify({
           model: DISTILL_MODEL,
           max_tokens: task === "distill" ? 500 : 60,
           messages: [{ role: "user", content: prompt }]
         })
       });
       const d = await r.json();
       if (d.error) return Response.json({ error: d.error.message || "api error" }, { status: 502 });
       return Response.json({ text: (d.content || []).map(c => c.text || "").join("").trim() });
     } catch (e) {
       return Response.json({ error: String(e) }, { status: 500 });
     }
   };

   export const config = { path: "/api/carry" };
