import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../lib/generated/prisma/client";
import { createSeedDatabase } from "../lib/data/seed";

const url = new URL(process.env.DATABASE_URL!);

const adapter = new PrismaMariaDb({
  host: url.hostname,
  port: Number(url.port || 3306),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  database: url.pathname.slice(1),
  ssl: true,
});

const prisma = new PrismaClient({ adapter });



async function main() 
{
    const db = createSeedDatabase();
    console.log(`Found ${db.employees.length} employees and ${db.timesheets.length} timesheets`);

    await prisma.department.createMany({
        data: db.departments.map((d) => ({ id: d.id, name: d.name, headId: d.headId })),
        skipDuplicates: true,
    });

    await prisma.employee.createMany({
        data: db.employees.map((e) => ({
         id: e.id,
         name: e.name,
         email: e.email,
         title: e.title,
         departmentId: e.departmentId,
        })),
        skipDuplicates: true,
    });

    await prisma.project.createMany({
    data: db.projects.map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      departmentId: p.departmentId,
      managerId: p.managerId,
    })),
    skipDuplicates: true,
  });

  await prisma.timesheet.createMany({
    data: db.timesheets.map((t) => ({
      id: t.id,
      employeeId: t.employeeId,
      weekStart: new Date(t.weekStart),
      status: t.status,
      submittedAt: t.submittedAt ? new Date(t.submittedAt) : null,
      employeeNote: t.employeeNote,
    })),
    skipDuplicates: true,
  });

  await prisma.projectReview.createMany({
    data: db.timesheets.flatMap((t) =>
      t.projectReviews.map((r) => ({
        timesheetId: t.id,
        projectId: r.projectId,
        status: r.status,
        reviewerId: r.reviewerId,
        note: r.note,
        decidedAt: r.decidedAt ? new Date(r.decidedAt) : null,
      })),
    ),
    skipDuplicates: true,
  });

  await prisma.timeEntry.createMany({
    data: db.entries.map((e) => ({
      id: e.id,
      employeeId: e.employeeId,
      projectId: e.projectId,
      date: new Date(e.date),
      minutes: e.minutes,
      taskLabel: e.taskLabel,
      note: e.note,
      origin: e.origin,
      source: e.source,
    })),
    skipDuplicates: true,
  });

  console.log("Done! Demo data copied into Azure MySQL.");
}


main()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());