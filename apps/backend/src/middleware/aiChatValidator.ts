import { safeValidateUIMessages } from 'ai';
import type { UIMessage } from 'ai';
import { createMiddleware } from 'hono/factory';
import { z } from 'zod';

export const FORMALITY_VALUES = ['formal', 'polite', 'casual', 'banmal'] as const;
export type FormalityLevel = (typeof FORMALITY_VALUES)[number];

const RequestSchema = z.object({
  chatId: z.string(),
  messages: z.array(z.record(z.unknown())),
  formality: z.enum(FORMALITY_VALUES).optional().default('polite'),
});

export const chatValidator = createMiddleware<{
  Variables: { chatId: string; messages: UIMessage[]; formality: FormalityLevel };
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

  c.set('chatId', parsed.data.chatId);
  c.set('messages', result.data);
  c.set('formality', parsed.data.formality);

  await next();
});
