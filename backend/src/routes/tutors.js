const express = require("express");
const { z } = require("zod");
const prisma = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

// GET /api/tutors?subjectId=3 - browse tutor profiles, optionally filtered by subject
router.get("/", async (req, res) => {
  const { subjectId } = req.query;

  const profiles = await prisma.tutorProfile.findMany({
    where: subjectId ? { subjectId: Number(subjectId) } : undefined,
    include: {
      user: { select: { id: true, name: true, bio: true } },
      subject: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const tutorIds = profiles.map((p) => p.userId);
  const reviews = await prisma.review.findMany({
    where: { session: { tutorId: { in: tutorIds } } },
    include: { session: { select: { tutorId: true } } },
  });

  const ratingByTutor = {};
  for (const r of reviews) {
    const tId = r.session.tutorId;
    if (!ratingByTutor[tId]) ratingByTutor[tId] = { sum: 0, count: 0 };
    ratingByTutor[tId].sum += r.rating;
    ratingByTutor[tId].count += 1;
  }

  const result = profiles.map((p) => {
    const agg = ratingByTutor[p.userId];
    return {
      id: p.id,
      description: p.description,
      subject: p.subject,
      tutor: p.user,
      averageRating: agg ? Number((agg.sum / agg.count).toFixed(1)) : null,
      reviewCount: agg ? agg.count : 0,
    };
  });

  res.json({ tutorProfiles: result });
});

const upsertSchema = z.object({
  subjectId: z.number().int().positive(),
  description: z.string().min(10).max(1000),
});

// POST /api/tutors - create or update the caller's tutor profile for a subject
router.post("/", requireAuth, async (req, res) => {
  const parsed = upsertSchema.safeParse({
    ...req.body,
    subjectId: Number(req.body.subjectId),
  });
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const { subjectId, description } = parsed.data;

  const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
  if (!subject) return res.status(404).json({ error: "Subject not found." });

  const profile = await prisma.tutorProfile.upsert({
    where: { userId_subjectId: { userId: req.userId, subjectId } },
    update: { description },
    create: { userId: req.userId, subjectId, description },
    include: { subject: true },
  });

  res.status(201).json({ tutorProfile: profile });
});

// GET /api/tutors/mine - the caller's own tutor profiles
router.get("/mine", requireAuth, async (req, res) => {
  const profiles = await prisma.tutorProfile.findMany({
    where: { userId: req.userId },
    include: { subject: true },
    orderBy: { createdAt: "desc" },
  });
  res.json({ tutorProfiles: profiles });
});

// DELETE /api/tutors/:id - remove one of the caller's tutor profiles
router.delete("/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const profile = await prisma.tutorProfile.findUnique({ where: { id } });
  if (!profile || profile.userId !== req.userId) {
    return res.status(404).json({ error: "Tutor profile not found." });
  }
  await prisma.tutorProfile.delete({ where: { id } });
  res.status(204).end();
});

module.exports = router;
