import { Router, type IRouter, type Request, type Response } from "express";
import { db, userPreferencesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

const SchedulePreferencesSchema = z.object({
  scheduleStartDate: z.string().nullable().optional(),
  scheduleEndDate: z.string().nullable().optional(),
  spacingDays: z.number().int().min(1).nullable().optional(),
  weightByDifficulty: z.boolean().nullable().optional(),
});

const UpsertPreferencesBody = z.object({
  preferences: SchedulePreferencesSchema,
});

router.get("/preferences", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const userId: string = req.user.id;
  const rows = await db
    .select()
    .from(userPreferencesTable)
    .where(eq(userPreferencesTable.userId, userId));

  const prefs = rows[0]?.preferences ?? {};
  res.json({ preferences: prefs });
});

router.put("/preferences", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const parsed = UpsertPreferencesBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const userId: string = req.user.id;
  const prefsJson = sql`${JSON.stringify(parsed.data.preferences)}::jsonb`;

  await db
    .insert(userPreferencesTable)
    .values({ userId, preferences: prefsJson })
    .onConflictDoUpdate({
      target: [userPreferencesTable.userId],
      set: { preferences: prefsJson, updatedAt: new Date() },
    });

  res.json({ preferences: parsed.data.preferences });
});

export default router;
