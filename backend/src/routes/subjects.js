const express = require("express");
const prisma = require("../db");

const router = express.Router();

router.get("/", async (req, res) => {
  const subjects = await prisma.subject.findMany({ orderBy: { name: "asc" } });
  res.json({ subjects });
});

module.exports = router;
