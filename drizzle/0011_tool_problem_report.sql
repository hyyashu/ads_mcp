CREATE TABLE "tool_problem_report" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"tenant_id" text NOT NULL,
	"user_id" text NOT NULL,
	"tool" text,
	"request_id" text,
	"category" text NOT NULL,
	"problem" text NOT NULL,
	"expected" text,
	"call_outcome" text,
	"call_error_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "tool_problem_report" ADD CONSTRAINT "tool_problem_report_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tool_problem_tenant_time_idx" ON "tool_problem_report" USING btree ("tenant_id","created_at");