import { pgTable, serial, varchar, timestamp, text } from "drizzle-orm/pg-core";

export const followUps = pgTable("follow_ups", {
  id: serial("id").primaryKey(),
  patientId: varchar("patient_id", { length: 255 }).notNull(),
  patientName: varchar("patient_name", { length: 255 }).notNull(),
  doctorId: varchar("doctor_id", { length: 255 }).notNull(),
  examId: varchar("exam_id", { length: 255 }),
  scheduledDate: timestamp("scheduled_date").notNull(),
  status: varchar("status", { length: 50 }).default('scheduled').notNull(),
  severity: varchar("severity", { length: 50 }).notNull(),
  calendarEventId: varchar("calendar_event_id", { length: 255 }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: varchar("id", { length: 255 }).primaryKey(),
  role: varchar("role", { length: 50 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
});
