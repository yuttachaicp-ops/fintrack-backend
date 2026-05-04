const express = require("express");
const { getDashboardData } = require("../services/dashboard");
const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const data = await getDashboardData();
    res.json(data);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

module.exports = router;
