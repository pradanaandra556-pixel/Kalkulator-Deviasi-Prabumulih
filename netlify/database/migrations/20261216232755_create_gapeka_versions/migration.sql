CREATE TABLE "gapeka_versions" (
	"id" serial PRIMARY KEY,
	"ver" bigint NOT NULL,
	"data" jsonb NOT NULL,
	"train_count" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
