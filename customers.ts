import { Router, type IRouter } from "express";
import { db, customersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateCustomerBody,
  UpdateCustomerBody,
  GetCustomerParams,
  DeleteCustomerParams,
  UpdateCustomerParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function mapCustomer(c: typeof customersTable.$inferSelect) {
  return {
    id: c.id,
    name: c.name,
    phone: c.phone,
    email: c.email ?? undefined,
    address: c.address,
    notes: c.notes ?? undefined,
    createdAt: c.createdAt.toISOString(),
  };
}

router.get("/customers", async (req, res) => {
  try {
    const customers = await db.select().from(customersTable).orderBy(customersTable.createdAt);
    res.json(customers.map(mapCustomer));
  } catch (err) {
    req.log.error({ err }, "Error listing customers");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/customers", async (req, res) => {
  try {
    const body = CreateCustomerBody.parse(req.body);
    const [customer] = await db.insert(customersTable).values({
      name: body.name,
      phone: body.phone,
      email: (body as any).email ?? null,
      address: body.address,
      notes: body.notes ?? null,
    }).returning();
    res.status(201).json(mapCustomer(customer));
  } catch (err) {
    req.log.error({ err }, "Error creating customer");
    res.status(400).json({ error: "Invalid input" });
  }
});

router.get("/customers/:id", async (req, res) => {
  try {
    const { id } = GetCustomerParams.parse({ id: Number(req.params.id) });
    const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, id));
    if (!customer) {
      res.status(404).json({ error: "Customer not found" });
      return;
    }
    res.json(mapCustomer(customer));
  } catch (err) {
    req.log.error({ err }, "Error getting customer");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/customers/:id", async (req, res) => {
  try {
    const { id } = UpdateCustomerParams.parse({ id: Number(req.params.id) });
    const body = UpdateCustomerBody.parse(req.body);
    const [customer] = await db.update(customersTable)
      .set({
        name: body.name,
        phone: body.phone,
        email: (body as any).email ?? null,
        address: body.address,
        notes: body.notes ?? null,
      })
      .where(eq(customersTable.id, id))
      .returning();
    if (!customer) {
      res.status(404).json({ error: "Customer not found" });
      return;
    }
    res.json(mapCustomer(customer));
  } catch (err) {
    req.log.error({ err }, "Error updating customer");
    res.status(400).json({ error: "Invalid input" });
  }
});

router.delete("/customers/:id", async (req, res) => {
  try {
    const { id } = DeleteCustomerParams.parse({ id: Number(req.params.id) });
    await db.delete(customersTable).where(eq(customersTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Error deleting customer");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
