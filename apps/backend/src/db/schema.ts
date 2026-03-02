import {
  check,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const messageRoleEnum = pgEnum('message_role', ['user', 'assistant', 'system']);

export const chatModeEnum = pgEnum('chat_mode', [
  'conversation',
  'translation',
  'improve',
  // "word_learning",
]);

export const partOfSpeechEnum = pgEnum('part_of_speech', [
  'noun',
  'verb',
  'adjective',
  'adverb',
  'particle',
  'other',
]);

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  supabaseId: text('supabase_id').notNull().unique(),
  email: text('email').notNull().unique(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const chats = pgTable('chats', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  mode: chatModeEnum('mode').notNull(),
  level: integer('level').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const messages = pgTable('messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  chatId: uuid('chat_id')
    .notNull()
    .references(() => chats.id, { onDelete: 'cascade' }),
  role: messageRoleEnum('role').notNull(),
  content: text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const vocabulary = pgTable('vocabulary', {
  id: uuid('id').primaryKey().defaultRandom(),
  level: integer('level').notNull(),
  korean: text('korean').notNull(),
  english: text('english').notNull(),
  romanization: text('romanization'),
  exampleSentence: text('example_sentence'),
  partOfSpeech: partOfSpeechEnum('part_of_speech').notNull(),
});

export const grammarPoints = pgTable('grammar_points', {
  id: uuid('id').primaryKey().defaultRandom(),
  level: integer('level').notNull(),
  title: text('title').notNull(),
  explanation: text('explanation').notNull(),
  pattern: text('pattern').notNull(),
  examples: jsonb('examples').notNull().$type<string[]>(),
});

export const wordGroups = pgTable('word_groups', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const wordGroupItems = pgTable('word_group_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  wordGroupId: uuid('word_group_id')
    .notNull()
    .references(() => wordGroups.id, { onDelete: 'cascade' }),
  vocabularyId: uuid('vocabulary_id').references(() => vocabulary.id, {
    onDelete: 'cascade',
  }),
  korean: text('korean'),
  english: text('english'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const wordProgress = pgTable(
  'word_progress',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    vocabularyId: uuid('vocabulary_id').references(() => vocabulary.id, {
      onDelete: 'cascade',
    }),
    wordGroupItemId: uuid('word_group_item_id').references(() => wordGroupItems.id, {
      onDelete: 'cascade',
    }),
    correctCount: integer('correct_count').notNull().default(0),
    wrongCount: integer('wrong_count').notNull().default(0),
    skipCount: integer('skip_count').notNull().default(0),
    lastSeen: timestamp('last_seen'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    unique().on(t.userId, t.vocabularyId),
    unique().on(t.userId, t.wordGroupItemId),
    check(
      'vocabulary_or_item_required',
      sql`${t.vocabularyId} IS NOT NULL OR ${t.wordGroupItemId} IS NOT NULL`
    ),
  ]
);
