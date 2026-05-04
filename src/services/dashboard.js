const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function getDashboardData() {
  const now = new Date();

  // Today range
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(todayStart);
  todayEnd.setDate(todayEnd.getDate() + 1);

  // Month range
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

  // 7 days range
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  // Fetch all data in parallel
  const [todayTxns, monthTxns, weekTxns, goal] = await Promise.all([
    prisma.transaction.findMany({ where: { createdAt: { gte: todayStart, lt: todayEnd } } }),
    prisma.transaction.findMany({ where: { createdAt: { gte: monthStart, lte: monthEnd } } }),
    prisma.transaction.findMany({ where: { createdAt: { gte: sevenDaysAgo } } }),
    prisma.goal.findFirst({ orderBy: { createdAt: "desc" } }),
  ]);

  // Today calculations
  const today_income = todayTxns.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const today_expense = todayTxns.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const net_balance = today_income - today_expense;

  // Monthly calculations
  const monthly_income = monthTxns.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const monthly_expense = monthTxns.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const monthly_profit = monthly_income - monthly_expense;

  // Goal calculations
  let required_today = 0;
  let remaining = 0;
  let days_left = 0;

  if (goal) {
    const deadline = new Date(goal.deadline);
    days_left = Math.max(1, Math.ceil((deadline - now) / (1000 * 60 * 60 * 24)));
    remaining = Math.max(0, goal.totalTarget - monthly_income);
    // Formula: (remaining + daily_cost × days_left) / days_left
    required_today = Math.ceil((remaining + goal.dailyCost * days_left) / days_left);
  }

  // Weekly data for charts (last 7 days)
  const weekly_data = [];
  for (let i = 6; i >= 0; i--) {
    const dayStart = new Date(now);
    dayStart.setDate(dayStart.getDate() - i);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);

    const dayTxns = weekTxns.filter((t) => {
      const d = new Date(t.createdAt);
      return d >= dayStart && d < dayEnd;
    });

    weekly_data.push({
      date: dayStart.toISOString().split("T")[0],
      income: dayTxns.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0),
      expense: dayTxns.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0),
    });
  }

  return {
    today_income,
    today_expense,
    net_balance,
    required_today,
    remaining,
    days_left,
    is_behind_target: today_income < required_today,
    weekly_data,
    monthly_summary: {
      income: monthly_income,
      expense: monthly_expense,
      profit: monthly_profit,
    },
    goal: goal
      ? {
          total_target: goal.totalTarget,
          daily_cost: goal.dailyCost,
          deadline: goal.deadline,
        }
      : null,
  };
}

module.exports = { getDashboardData };
