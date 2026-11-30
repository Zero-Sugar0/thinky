CREATE TABLE "agent_activity" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"kind" text NOT NULL,
	"status" text NOT NULL,
	"source" text DEFAULT 'agent' NOT NULL,
	"toolkit" text,
	"title" text NOT NULL,
	"detail" text DEFAULT '' NOT NULL,
	"external_log_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "agent_activity" ADD CONSTRAINT "agent_activity_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agent_activity_user_created_idx" ON "agent_activity" USING btree ("user_id","created_at");