const express = require("express");
const { PrismaClient } = require("@prisma/client");
const router = express.Router();
const prisma = new PrismaClient();

router.get("/", async (req, res) => {
  try {
    const goal = await prisma.goal.findFirst({ orderBy: { createdAt: "desc" } });
    res.json(goal || {});
  } catch (error) { res.status(500).json({ error: error.message }); }
});

router.post("/", async (req, res) => {
  try {
    const { totalTarget, dailyCost, deadline } = req.body;
    if (!totalTarget || !dailyCost || !deadline) return res.status(400).json({ error: "Missing fields" });
    const goal = await prisma.goal.create({
      data: { totalTarget: parseFloat(totalTarget), dailyCost: parseFloat(dailyCost), deadline: new Date(deadline) },
    });
    res.status(201).json(goal);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

module.exports = router;
