import { eq } from 'drizzle-orm';
import { db } from '../db';
import { grammarPoints } from '../db/schema';

export async function getGrammarByLevel(level: number) {
  return db.select().from(grammarPoints).where(eq(grammarPoints.level, level));
}
