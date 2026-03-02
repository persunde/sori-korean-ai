CREATE TABLE "word_group_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"word_group_id" uuid NOT NULL,
	"vocabulary_id" uuid,
	"korean" text,
	"english" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "word_groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "word_progress" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"vocabulary_id" uuid,
	"word_group_item_id" uuid,
	"correct_count" integer DEFAULT 0 NOT NULL,
	"wrong_count" integer DEFAULT 0 NOT NULL,
	"skip_count" integer DEFAULT 0 NOT NULL,
	"last_seen" timestamp,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "word_progress_user_id_vocabulary_id_unique" UNIQUE("user_id","vocabulary_id"),
	CONSTRAINT "word_progress_user_id_word_group_item_id_unique" UNIQUE("user_id","word_group_item_id"),
	CONSTRAINT "vocabulary_or_item_required" CHECK ("word_progress"."vocabulary_id" IS NOT NULL OR "word_progress"."word_group_item_id" IS NOT NULL)
);
--> statement-breakpoint
ALTER TABLE "word_group_items" ADD CONSTRAINT "word_group_items_word_group_id_word_groups_id_fk" FOREIGN KEY ("word_group_id") REFERENCES "public"."word_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "word_group_items" ADD CONSTRAINT "word_group_items_vocabulary_id_vocabulary_id_fk" FOREIGN KEY ("vocabulary_id") REFERENCES "public"."vocabulary"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "word_groups" ADD CONSTRAINT "word_groups_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "word_progress" ADD CONSTRAINT "word_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "word_progress" ADD CONSTRAINT "word_progress_vocabulary_id_vocabulary_id_fk" FOREIGN KEY ("vocabulary_id") REFERENCES "public"."vocabulary"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "word_progress" ADD CONSTRAINT "word_progress_word_group_item_id_word_group_items_id_fk" FOREIGN KEY ("word_group_item_id") REFERENCES "public"."word_group_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "public"."chats" ALTER COLUMN "mode" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."chat_mode";--> statement-breakpoint
CREATE TYPE "public"."chat_mode" AS ENUM('conversation', 'translation', 'improve');--> statement-breakpoint
ALTER TABLE "public"."chats" ALTER COLUMN "mode" SET DATA TYPE "public"."chat_mode" USING "mode"::"public"."chat_mode";