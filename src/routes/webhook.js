const express = require("express");
const line = require("@line/bot-sdk");
const { PrismaClient } = require("@prisma/client");
const { parseMessage } = require("../services/messageParser");
const { getDashboardData } = require("../services/dashboard");

const router = express.Router();
const prisma = new PrismaClient();

const lineConfig = {
  channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN,
  channelSecret: process.env.LINE_CHANNEL_SECRET,
};

const client = new line.messagingApi.MessagingApiClient({
  channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN,
});

// Webhook signature middleware
const validateSignature = (req, res, next) => {
  const signature = req.headers["x-line-signature"];
  const body = req.body;

  if (!line.validateSignature(body, lineConfig.channelSecret, signature)) {
    return res.status(401).json({ error: "Invalid signature" });
  }

  req.parsedBody = JSON.parse(body.toString());
  next();
};

router.post("/", validateSignature, async (req, res) => {
  const { events } = req.parsedBody;

  try {
    await Promise.all(events.map(handleEvent));
    res.json({ success: true });
  } catch (error) {
    console.error("Webhook error:", error);
    res.status(500).json({ error: "Webhook processing failed" });
  }
});

async function handleEvent(event) {
  if (event.type !== "message" || event.message.type !== "text") return;

  const text = event.message.text.trim();
  const userId = event.source.userId;
  const replyToken = event.replyToken;

  // Handle commands
  if (text === "/สรุป" || text === "/summary") {
    return sendSummary(replyToken, userId);
  }

  if (text === "/ช่วยเหลือ" || text === "/help") {
    return sendHelp(replyToken);
  }

  // Parse income/expense
  const parsed = parseMessage(text);
  if (!parsed) {
    return client.replyMessage({
      replyToken,
      messages: [
        {
          type: "text",
          text: '❓ ไม่เข้าใจรูปแบบ\n\nตัวอย่าง:\n💰 รายรับ: "รับ 500 ค่าขนส่ง"\n💸 รายจ่าย: "จ่าย 200 ค่าข้าว"\n\nพิมพ์ /ช่วยเหลือ เพื่อดูคำสั่งทั้งหมด',
        },
      ],
    });
  }

  // Save to database
  const transaction = await prisma.transaction.create({
    data: {
      type: parsed.type,
      amount: parsed.amount,
      category: parsed.category,
      note: parsed.note,
      lineUserId: userId,
    },
  });

  // Get today's summary
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const todayTransactions = await prisma.transaction.findMany({
    where: { createdAt: { gte: today, lt: tomorrow } },
  });

  const todayIncome = todayTransactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);
  const todayExpense = todayTransactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const emoji = parsed.type === "income" ? "💰" : "💸";
  const typeText = parsed.type === "income" ? "รายรับ" : "รายจ่าย";

  const replyText =
    `${emoji} บันทึกแล้ว!\n` +
    `━━━━━━━━━━━━━━\n` +
    `ประเภท: ${typeText}\n` +
    `จำนวน: ${parsed.amount.toLocaleString()} บาท\n` +
    `หมวด: ${parsed.category}\n` +
    (parsed.note ? `โน้ต: ${parsed.note}\n` : "") +
    `━━━━━━━━━━━━━━\n` +
    `📊 สรุปวันนี้\n` +
    `รายรับ: ${todayIncome.toLocaleString()} บาท\n` +
    `รายจ่าย: ${todayExpense.toLocaleString()} บาท\n` +
    `คงเหลือ: ${(todayIncome - todayExpense).toLocaleString()} บาท`;

  return client.replyMessage({
    replyToken,
    messages: [{ type: "text", text: replyText }],
  });
}

async function sendSummary(replyToken, userId) {
  const data = await getDashboardData();

  const status = data.net_balance >= 0 ? "✅ ปกติ" : "⚠️ ต่ำกว่าเป้า";
  const text =
    `📊 สรุปการเงินวันนี้\n` +
    `━━━━━━━━━━━━━━\n` +
    `💰 รายรับ: ${data.today_income.toLocaleString()} บาท\n` +
    `💸 รายจ่าย: ${data.today_expense.toLocaleString()} บาท\n` +
    `💵 คงเหลือ: ${data.net_balance.toLocaleString()} บาท\n` +
    `━━━━━━━━━━━━━━\n` +
    `🎯 เป้าหมาย\n` +
    `ต้องหาวันนี้: ${data.required_today.toLocaleString()} บาท\n` +
    `เหลืออีก: ${data.days_left} วัน\n` +
    `สถานะ: ${status}`;

  return client.replyMessage({
    replyToken,
    messages: [{ type: "text", text }],
  });
}

async function sendHelp(replyToken) {
  const text =
    `🤖 FinTrack Bot คำสั่งทั้งหมด\n` +
    `━━━━━━━━━━━━━━\n` +
    `💰 บันทึกรายรับ:\n` +
    `"รับ [จำนวน] [หมายเหตุ]"\n` +
    `เช่น: รับ 500 ค่าขนส่ง\n\n` +
    `💸 บันทึกรายจ่าย:\n` +
    `"จ่าย [จำนวน] [หมายเหตุ]"\n` +
    `เช่น: จ่าย 200 ค่าข้าว\n\n` +
    `📊 คำสั่งอื่น:\n` +
    `/สรุป - ดูสรุปวันนี้\n` +
    `/ช่วยเหลือ - แสดงคำสั่ง`;

  return client.replyMessage({
    replyToken,
    messages: [{ type: "text", text }],
  });
}

module.exports = router;
