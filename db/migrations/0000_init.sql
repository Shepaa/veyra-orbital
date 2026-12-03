CREATE TYPE "public"."cabin" AS ENUM('pod', 'cupola', 'observatory');--> statement-breakpoint
CREATE TYPE "public"."tier" AS ENUM('meridian', 'zenith', 'apogee');--> statement-breakpoint
CREATE TABLE "missions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"tier" "tier" NOT NULL,
	"launch_at" timestamp with time zone NOT NULL,
	"return_at" timestamp with time zone NOT NULL,
	"seats_total" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "missions_code_unique" UNIQUE("code"),
	CONSTRAINT "missions_seats_positive" CHECK ("missions"."seats_total" > 0),
	CONSTRAINT "missions_return_after_launch" CHECK ("missions"."return_at" > "missions"."launch_at")
);
--> statement-breakpoint
CREATE TABLE "reservations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference" text NOT NULL,
	"mission_id" uuid NOT NULL,
	"cabin" "cabin" NOT NULL,
	"guests" integer NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text NOT NULL,
	"country" text NOT NULL,
	"date_of_birth" date NOT NULL,
	"notes" text,
	"idempotency_key" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reservations_reference_unique" UNIQUE("reference"),
	CONSTRAINT "reservations_idempotencyKey_unique" UNIQUE("idempotency_key"),
	CONSTRAINT "reservations_guests_range" CHECK ("reservations"."guests" between 1 and 2)
);
--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_mission_id_missions_id_fk" FOREIGN KEY ("mission_id") REFERENCES "public"."missions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "missions_launch_at_idx" ON "missions" USING btree ("launch_at");--> statement-breakpoint
CREATE INDEX "reservations_mission_id_idx" ON "reservations" USING btree ("mission_id");