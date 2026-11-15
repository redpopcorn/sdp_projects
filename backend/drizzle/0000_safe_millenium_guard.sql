CREATE EXTENSION IF NOT EXISTS vector;
--> statement-breakpoint
CREATE TABLE "chat_messages" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"session_id" varchar(64) NOT NULL,
	"role" varchar(16) NOT NULL,
	"content" text NOT NULL,
	"retrieved_context_refs" jsonb DEFAULT '[]' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chat_sessions" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"student_id" varchar(64) NOT NULL,
	"title" varchar(255) DEFAULT 'Academic Advising' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "course_offerings" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"course_id" varchar(64) NOT NULL,
	"semester" varchar(32) NOT NULL,
	"capacity" integer DEFAULT 30 NOT NULL,
	"status" varchar(16) DEFAULT 'OPEN' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "courses" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"code" varchar(32) NOT NULL,
	"name" varchar(255) NOT NULL,
	"credits" integer NOT NULL,
	"department" varchar(64) NOT NULL,
	"description" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "courses_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "document_chunks" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"doc_type" varchar(32) NOT NULL,
	"course_code" varchar(32),
	"program_id" varchar(64),
	"title" varchar(255) NOT NULL,
	"content" text NOT NULL,
	"metadata" jsonb DEFAULT '{}' NOT NULL,
	"embedding" vector(1536),
	"indexed_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "enrollments" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"student_id" varchar(64) NOT NULL,
	"course_id" varchar(64) NOT NULL,
	"semester" varchar(32) NOT NULL,
	"status" varchar(32) NOT NULL,
	"grade" varchar(4),
	"credits_earned" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "prerequisites" (
	"id" serial PRIMARY KEY NOT NULL,
	"course_id" varchar(64) NOT NULL,
	"prerequisite_course_id" varchar(64) NOT NULL,
	"group_id" integer DEFAULT 1 NOT NULL,
	"min_grade" varchar(4) DEFAULT 'C' NOT NULL,
	"is_corequisite" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "program_requirement_courses" (
	"requirement_id" varchar(64) NOT NULL,
	"course_id" varchar(64) NOT NULL,
	CONSTRAINT "program_requirement_courses_requirement_id_course_id_pk" PRIMARY KEY("requirement_id","course_id")
);
--> statement-breakpoint
CREATE TABLE "program_requirements" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"program_id" varchar(64) NOT NULL,
	"category" varchar(64) NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" text,
	"required_credits" integer DEFAULT 0 NOT NULL,
	"min_courses" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "programs" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"code" varchar(32) NOT NULL,
	"name" varchar(255) NOT NULL,
	"catalog_year" varchar(16) NOT NULL,
	"total_credits_required" integer NOT NULL,
	"duration_semesters" integer DEFAULT 8 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "programs_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "students" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"email" varchar(255) NOT NULL,
	"name" varchar(255) NOT NULL,
	"program_id" varchar(64) NOT NULL,
	"enrollment_year" integer NOT NULL,
	"current_semester" varchar(32) NOT NULL,
	"academic_standing" varchar(32) DEFAULT 'GOOD_STANDING' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "students_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_session_id_chat_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."chat_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_sessions" ADD CONSTRAINT "chat_sessions_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_offerings" ADD CONSTRAINT "course_offerings_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prerequisites" ADD CONSTRAINT "prerequisites_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prerequisites" ADD CONSTRAINT "prerequisites_prerequisite_course_id_courses_id_fk" FOREIGN KEY ("prerequisite_course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_requirement_courses" ADD CONSTRAINT "program_requirement_courses_requirement_id_program_requirements_id_fk" FOREIGN KEY ("requirement_id") REFERENCES "public"."program_requirements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_requirement_courses" ADD CONSTRAINT "program_requirement_courses_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_requirements" ADD CONSTRAINT "program_requirements_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "students" ADD CONSTRAINT "students_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "chat_messages_session_idx" ON "chat_messages" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "chat_sessions_student_idx" ON "chat_sessions" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "offerings_course_idx" ON "course_offerings" USING btree ("course_id");--> statement-breakpoint
CREATE INDEX "offerings_semester_idx" ON "course_offerings" USING btree ("semester");--> statement-breakpoint
CREATE INDEX "courses_code_idx" ON "courses" USING btree ("code");--> statement-breakpoint
CREATE INDEX "courses_dept_idx" ON "courses" USING btree ("department");--> statement-breakpoint
CREATE INDEX "doc_chunks_type_idx" ON "document_chunks" USING btree ("doc_type");--> statement-breakpoint
CREATE INDEX "doc_chunks_code_idx" ON "document_chunks" USING btree ("course_code");--> statement-breakpoint
CREATE INDEX "enrollments_student_idx" ON "enrollments" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "enrollments_course_idx" ON "enrollments" USING btree ("course_id");--> statement-breakpoint
CREATE INDEX "prereqs_course_idx" ON "prerequisites" USING btree ("course_id");--> statement-breakpoint
CREATE INDEX "prereqs_target_idx" ON "prerequisites" USING btree ("prerequisite_course_id");--> statement-breakpoint
CREATE INDEX "prog_reqs_program_idx" ON "program_requirements" USING btree ("program_id");--> statement-breakpoint
CREATE INDEX "students_email_idx" ON "students" USING btree ("email");--> statement-breakpoint
CREATE INDEX "students_program_idx" ON "students" USING btree ("program_id");