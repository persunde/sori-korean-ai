import {
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const messageRoleEnum = pgEnum("message_role", [
  "user",
  "assistant",
  "system",
]);

export const chatModeEnum = pgEnum("chat_mode", [
  "conversation",
  "translation",
  "improve",
  "word_learning",
]);

export const partOfSpeechEnum = pgEnum("part_of_speech", [
  "noun",
  "verb",
  "adjective",
  "adverb",
  "particle",
  "other",
]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  supabaseId: text("supabase_id").notNull().unique(),
  email: text("email").notNull().unique(),
  displayName: text("display_name"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const chats = pgTable("chats", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  mode: chatModeEnum("mode").notNull(),
  level: integer("level").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  chatId: uuid("chat_id")
    .notNull()
    .references(() => chats.id, { onDelete: "cascade" }),
  role: messageRoleEnum("role").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const vocabulary = pgTable("vocabulary", {
  id: uuid("id").primaryKey().defaultRandom(),
  level: integer("level").notNull(),
  korean: text("korean").notNull(),
  english: text("english").notNull(),
  romanization: text("romanization").notNull(),
  exampleSentence: text("example_sentence"),
  partOfSpeech: partOfSpeechEnum("part_of_speech").notNull(),
});

export const grammarPoints = pgTable("grammar_points", {
  id: uuid("id").primaryKey().defaultRandom(),
  level: integer("level").notNull(),
  title: text("title").notNull(),
  explanation: text("explanation").notNull(),
  pattern: text("pattern").notNull(),
  examples: jsonb("examples").notNull().$type<string[]>(),
});
