import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { env } from "./env";
import chatsRoute from "./routes/chats";
import grammarRoute from "./routes/grammar";
import messagesRoute from "./routes/messages";
import streamRoute from "./routes/stream";
import vocabularyRoute from "./routes/vocabulary";

const app = new Hono();

app.use("*", logger());
app.use(
  "*",
  cors({
    origin: ["http://localhost:8081", "exp://localhost:8081"],
    allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
  })
);

app.get("/health", (c) => c.json({ status: "ok" }));

app.route("/chats", chatsRoute);
app.route("/chats", messagesRoute);
app.route("/stream", streamRoute);
app.route("/vocabulary", vocabularyRoute);
app.route("/grammar", grammarRoute);

app.onError((err, c) => {
  console.error(err);
  return c.json({ error: "Internal server error" }, 500);
});

serve({ fetch: app.fetch, port: env.PORT }, () => {
  console.log(`Backend running at http://localhost:${env.PORT}`);
});
