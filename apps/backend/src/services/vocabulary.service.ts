import { eq } from 'drizzle-orm';
import { db } from '../db';
import { vocabulary } from '../db/schema';

export async function getVocabularyByLevel(level: number) {
  return db.select().from(vocabulary).where(eq(vocabulary.level, level));
}
