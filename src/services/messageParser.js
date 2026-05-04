const INCOME_KEYWORDS = ["รับ", "ได้", "รายรับ", "income"];
const EXPENSE_KEYWORDS = ["จ่าย", "ซื้อ", "เสีย", "รายจ่าย", "expense"];

function detectCategory(type, text) {
  if (type === "income") {
    if (["ขนส่ง","ส่ง","delivery"].some(k => text.includes(k))) return "ขนส่ง";
    if (["freelance","งาน"].some(k => text.includes(k))) return "freelance";
    return "อื่นๆ";
  } else {
    if (["ข้าว","กิน","อาหาร"].some(k => text.includes(k))) return "อาหาร";
    if (["น้ำมัน","fuel"].some(k => text.includes(k))) return "เชื้อเพลิง";
    return "อื่นๆ";
  }
}

function parseMessage(text) {
  const isIncome = INCOME_KEYWORDS.some(kw => text.includes(kw));
  const isExpense = EXPENSE_KEYWORDS.some(kw => text.includes(kw));
  if (!isIncome && !isExpense) return null;
  const match = text.match(/(\d+(?:\.\d{1,2})?)/);
  if (!match) return null;
  const amount = parseFloat(match[1]);
  if (!amount || amount <= 0) return null;
  const type = isIncome ? "income" : "expense";
  const afterAmount = text.slice(text.indexOf(match[1]) + match[1].length).trim();
  return { type, amount, category: detectCategory(type, text), note: afterAmount || null };
}

module.exports = { parseMessage };
