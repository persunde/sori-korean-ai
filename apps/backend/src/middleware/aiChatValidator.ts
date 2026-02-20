import { safeValidateUIMessages, UIMessage } from "ai";
import { createMiddleware } from "hono/factory";
import { z } from "zod";

const RequestSchema = z.object({
  chatId: z.string(),
  messages: z.array(z.record(z.unknown())),
});

export const chatValidator = createMiddleware<{
  Variables: { chatId: string; messages: UIMessage[] };
}>(async (c, next) => {
  const body = await c.req.json();

  // First validate the envelope with Zod
  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.flatten() }, 400);
  }

  // Then deep-validate the UIMessages with the SDK
  const result = await safeValidateUIMessages({
    messages: parsed.data.messages,
  });

  if (!result.success) {
    return c.json({ error: result.error.message }, 400);
  }

  c.set("chatId", parsed.data.chatId);
  c.set("messages", result.data);

  await next();
});