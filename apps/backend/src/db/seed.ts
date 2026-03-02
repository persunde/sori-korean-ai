import { db } from './index';
import { vocabulary, grammarPoints } from './schema';
import * as fs from 'fs';
import * as path from 'path';

const LANGUAGE_INFO_DIR = path.join(__dirname, '../../language_info');

type JsonPos = 'noun' | 'verb' | 'adjective' | 'adverb' | 'expression';
type DbPos = 'noun' | 'verb' | 'adjective' | 'adverb' | 'particle' | 'other';

function mapPos(pos: JsonPos): DbPos {
  return pos === 'expression' ? 'other' : pos;
}

interface VocabWord {
  korean: string;
  english: string;
  pos: JsonPos;
}

interface VocabFile {
  chapters: Array<{ words: VocabWord[] }>;
}

interface GrammarPoint {
  form: string;
  meaning: string;
  examples: string[];
}

interface GrammarFile {
  chapters: Array<{ grammar_points: GrammarPoint[] }>;
}

async function seed() {
  const levelDirs = fs
    .readdirSync(LANGUAGE_INFO_DIR)
    .filter((d) => /^level\d+$/.test(d))
    .sort();

  for (const dirName of levelDirs) {
    const level = parseInt(dirName.replace('level', ''), 10);
    const dirPath = path.join(LANGUAGE_INFO_DIR, dirName);
    const files = fs.readdirSync(dirPath).sort();

    const vocabRows: (typeof vocabulary.$inferInsert)[] = [];
    const grammarRows: (typeof grammarPoints.$inferInsert)[] = [];

    for (const file of files) {
      const filePath = path.join(dirPath, file);
      const raw = fs.readFileSync(filePath, 'utf-8');

      if (file.endsWith('_vocabulary.json')) {
        const data: VocabFile = JSON.parse(raw);
        for (const chapter of data.chapters) {
          for (const word of chapter.words) {
            vocabRows.push({
              level,
              korean: word.korean,
              english: word.english,
              romanization: null,
              partOfSpeech: mapPos(word.pos),
            });
          }
        }
      } else if (file.endsWith('_grammar.json')) {
        const data: GrammarFile = JSON.parse(raw);
        for (const chapter of data.chapters) {
          for (const gp of chapter.grammar_points) {
            grammarRows.push({
              level,
              title: gp.form,
              explanation: gp.meaning,
              pattern: gp.form,
              examples: gp.examples,
            });
          }
        }
      }
    }

    if (vocabRows.length > 0) {
      console.log(`Seeding ${vocabRows.length} vocabulary words for level ${level}...`);
      await db.insert(vocabulary).values(vocabRows).onConflictDoNothing();
    }

    if (grammarRows.length > 0) {
      console.log(`Seeding ${grammarRows.length} grammar points for level ${level}...`);
      await db.insert(grammarPoints).values(grammarRows).onConflictDoNothing();
    }
  }

  console.log('Seed complete.');
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
