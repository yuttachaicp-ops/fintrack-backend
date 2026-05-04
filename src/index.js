require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const webhookRouter = require("./routes/webhook");
const transactionRouter = require("./routes/transaction");
const goalRouter = require("./routes/goal");
const dashboardRouter = require("./routes/dashboard");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan("combined"));

// LINE webhook needs raw body for signature verification
app.use("/webhook", express.raw({ type: "application/json" }));
app.use(express.json());

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Routes
app.use("/webhook", webhookRouter);
app.use("/transactions", transactionRouter);
app.use("/goal", goalRouter);
app.use("/dashboard", dashboardRouter);

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 FinTrack API running on port ${PORT}`);
});

module.exports = app;
