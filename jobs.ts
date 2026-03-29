import { Router, type IRouter } from "express";
import { db, jobsTable, customersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateJobBody,
  UpdateJobBody,
  GetJobParams,
  DeleteJobParams,
  UpdateJobParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function mapJob(j: typeof jobsTable.$inferSelect) {
  return {
    id: j.id,
    customerName: j.customerName,
    address: j.address,
    phone: j.phone,
    notes: j.notes ?? undefined,
    serviceType: j.serviceType ?? undefined,
    date: j.date,
    time: j.time,
    status: j.status,
    createdAt: j.createdAt.toISOString(),
  };
}

// Auto-upsert customer by phone number.
// If a customer with the same phone exists, update their info.
// Otherwise create a new customer record.
async function upsertCustomer(data: {
  name: string;
  phone: string;
  email?: string;
  address: string;
  notes?: string;
}) {
  const [existing] = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.phone, data.phone));

  if (existing) {
    await db
      .update(customersTable)
      .set({
        name: data.name,
        address: data.address,
        email: data.email ?? existing.email,
        notes: data.notes !== undefined ? data.notes : existing.notes,
      })
      .where(eq(customersTable.id, existing.id));
  } else {
    await db.insert(customersTable).values({
      name: data.name,
      phone: data.phone,
      email: data.email ?? null,
      address: data.address,
      notes: data.notes ?? null,
    });
  }
}

router.get("/jobs", async (req, res) => {
  try {
    const jobs = await db.select().from(jobsTable).orderBy(jobsTable.date);
    res.json(jobs.map(mapJob));
  } catch (err) {
    req.log.error({ err }, "Error listing jobs");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/jobs", async (req, res) => {
  try {
    const body = CreateJobBody.parse(req.body);

    // Auto-save / update the customer record
    await upsertCustomer({
      name: body.customerName,
      phone: body.phone,
      email: (body as any).email,
      address: body.address,
      notes: body.notes,
    });

    const [job] = await db.insert(jobsTable).values({
      customerName: body.customerName,
      address: body.address,
      phone: body.phone,
      notes: body.notes ?? null,
      serviceType: body.serviceType ?? null,
      date: body.date,
      time: body.time,
      status: body.status,
    }).returning();

    res.status(201).json(mapJob(job));
  } catch (err) {
    req.log.error({ err }, "Error creating job");
    res.status(400).json({ error: "Invalid input" });
  }
});

router.get("/jobs/:id", async (req, res) => {
  try {
    const { id } = GetJobParams.parse({ id: Number(req.params.id) });
    const [job] = await db.select().from(jobsTable).where(eq(jobsTable.id, id));
    if (!job) {
      res.status(404).json({ error: "Job not found" });
      return;
    }
    res.json(mapJob(job));
  } catch (err) {
    req.log.error({ err }, "Error getting job");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/jobs/:id", async (req, res) => {
  try {
    const { id } = UpdateJobParams.parse({ id: Number(req.params.id) });
    const body = UpdateJobBody.parse(req.body);
    const updateData: Record<string, unknown> = {};
    if (body.customerName !== undefined) updateData.customerName = body.customerName;
    if (body.address !== undefined) updateData.address = body.address;
    if (body.phone !== undefined) updateData.phone = body.phone;
    if (body.notes !== undefined) updateData.notes = body.notes;
    if (body.serviceType !== undefined) updateData.serviceType = body.serviceType;
    if (body.date !== undefined) updateData.date = body.date;
    if (body.time !== undefined) updateData.time = body.time;
    if (body.status !== undefined) updateData.status = body.status;

    const [job] = await db.update(jobsTable)
      .set(updateData)
      .where(eq(jobsTable.id, id))
      .returning();
    if (!job) {
      res.status(404).json({ error: "Job not found" });
      return;
    }
    res.json(mapJob(job));
  } catch (err) {
    req.log.error({ err }, "Error updating job");
    res.status(400).json({ error: "Invalid input" });
  }
});

router.delete("/jobs/:id", async (req, res) => {
  try {
    const { id } = DeleteJobParams.parse({ id: Number(req.params.id) });
    await db.delete(jobsTable).where(eq(jobsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Error deleting job");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
