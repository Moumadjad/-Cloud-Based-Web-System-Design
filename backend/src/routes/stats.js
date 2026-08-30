const express = require("express");
const prisma = require("../db");

const router = express.Router();

// GET /api/stats - public aggregate platform stats for the landing page
router.get("/", async (req, res) => {
  const [userCount, tutorProfileCount, completedSessions, subjects] = await Promise.all([
    prisma.user.count(),
    prisma.tutorProfile.count(),
    prisma.sessionRequest.count({ where: { status: "COMPLETED" } }),
    prisma.subject.findMany({
      include: { _count: { select: { tutorProfiles: true } } },
    }),
  ]);

  res.json({
    userCount,
    tutorProfileCount,
    completedSessions,
    subjects: subjects.map((s) => ({ id: s.id, name: s.name, tutorCount: s._count.tutorProfiles })),
  });
});

module.exports = router;
