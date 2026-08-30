const express = require("express");
const { z } = require("zod");
const prisma = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const sessionInclude = {
  student: { select: { id: true, name: true } },
  tutor: { select: { id: true, name: true } },
  subject: true,
  review: true,
};

const createSchema = z.object({
  tutorId: z.number().int().positive(),
  subjectId: z.number().int().positive(),
  proposedTime: z.string().datetime(),
  message: z.string().max(1000).optional(),
});

// POST /api/sessions - a student requests a session with a tutor
router.post("/", requireAuth, async (req, res) => {
  const parsed = createSchema.safeParse({
    ...req.body,
    tutorId: Number(req.body.tutorId),
    subjectId: Number(req.body.subjectId),
  });
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const { tutorId, subjectId, proposedTime, message } = parsed.data;

  if (tutorId === req.userId) {
    return res.status(400).json({ error: "You cannot book a session with yourself." });
  }

  const tutorProfile = await prisma.tutorProfile.findUnique({
    where: { userId_subjectId: { userId: tutorId, subjectId } },
  });
  if (!tutorProfile) {
    return res.status(404).json({ error: "That tutor does not teach the selected subject." });
  }

  const session = await prisma.sessionRequest.create({
    data: {
      studentId: req.userId,
      tutorId,
      subjectId,
      proposedTime: new Date(proposedTime),
      message,
    },
    include: sessionInclude,
  });

  res.status(201).json({ session });
});

// GET /api/sessions/mine - all sessions where the caller is student or tutor
router.get("/mine", requireAuth, async (req, res) => {
  const [asStudent, asTutor] = await Promise.all([
    prisma.sessionRequest.findMany({
      where: { studentId: req.userId },
      include: sessionInclude,
      orderBy: { proposedTime: "desc" },
    }),
    prisma.sessionRequest.findMany({
      where: { tutorId: req.userId },
      include: sessionInclude,
      orderBy: { proposedTime: "desc" },
    }),
  ]);

  res.json({ asStudent, asTutor });
});

const VALID_TRANSITIONS = {
  PENDING: ["ACCEPTED", "DECLINED", "CANCELLED"],
  ACCEPTED: ["COMPLETED", "CANCELLED"],
  DECLINED: [],
  COMPLETED: [],
  CANCELLED: [],
};

const statusSchema = z.object({
  status: z.enum(["ACCEPTED", "DECLINED", "COMPLETED", "CANCELLED"]),
});

// PATCH /api/sessions/:id/status - transition a session's status
router.patch("/:id/status", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid status." });
  }
  const { status } = parsed.data;

  const session = await prisma.sessionRequest.findUnique({ where: { id } });
  if (!session) return res.status(404).json({ error: "Session not found." });

  const isStudent = session.studentId === req.userId;
  const isTutor = session.tutorId === req.userId;
  if (!isStudent && !isTutor) {
    return res.status(403).json({ error: "You are not part of this session." });
  }

  if (["ACCEPTED", "DECLINED"].includes(status) && !isTutor) {
    return res.status(403).json({ error: "Only the tutor can accept or decline a request." });
  }

  if (!VALID_TRANSITIONS[session.status].includes(status)) {
    return res.status(400).json({ error: `Cannot move a session from ${session.status} to ${status}.` });
  }

  const updated = await prisma.sessionRequest.update({
    where: { id },
    data: { status },
    include: sessionInclude,
  });

  res.json({ session: updated });
});

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

// POST /api/sessions/:id/review - the student rates a completed session
router.post("/:id/review", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const parsed = reviewSchema.safeParse({
    ...req.body,
    rating: Number(req.body.rating),
  });
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }

  const session = await prisma.sessionRequest.findUnique({
    where: { id },
    include: { review: true },
  });
  if (!session) return res.status(404).json({ error: "Session not found." });
  if (session.studentId !== req.userId) {
    return res.status(403).json({ error: "Only the student can leave a review." });
  }
  if (session.status !== "COMPLETED") {
    return res.status(400).json({ error: "Only completed sessions can be reviewed." });
  }
  if (session.review) {
    return res.status(409).json({ error: "This session already has a review." });
  }

  const review = await prisma.review.create({
    data: { sessionRequestId: id, rating: parsed.data.rating, comment: parsed.data.comment },
  });

  res.status(201).json({ review });
});

module.exports = router;
