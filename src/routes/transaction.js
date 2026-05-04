const express = require("express");
const { PrismaClient } = require("@prisma/client");
const router = express.Router();
const prisma = new PrismaClient();

router.get("/", async (req, res) => {
  try {
    const { limit = 50, type } = req.query;
    const where = {};
    if (type) where.type = type;
    const transactions = await prisma.transaction.findMany({
      where, orderBy: { createdAt: "desc" }, take: parseInt(limit),
    });
    res.json(transactions);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

router.post("/", async (req, res) => {
  try {
    const { type, amount, category, note } = req.body;
    if (!type || !amount || !category) return res.status(400).json({ error: "Missing fields" });
    const transaction = await prisma.transaction.create({
      data: { type, amount: parseFloat(amount), category, note },
    });
    res.status(201).json(transaction);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

router.delete("/:id", async (req, res) => {
  try {
    await prisma.transaction.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

module.exports = router;
