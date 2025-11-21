import { TransactionService } from "./transaction-service";
import { BudgetService } from "./budget-service";
import { AccountService } from "./account-service";
import { prisma } from "@/lib/prisma";
import { startOfMonth, endOfMonth, subMonths, startOfWeek, endOfWeek } from "date-fns";

export interface FinancialSnapshot {
  netWorth: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  savingsRate: number;
  budgetHealth: {
    onTrack: number;
    warning: number;
    overBudget: number;
  };
  topSpendingCategories: Array<{
    category: string;
    amount: number;
    percentage: number;
  }>;
  recentAnomalies: any[];
}

export interface SpendingComparison {
  currentPeriod: {
    total: number;
    average: number;
    transactions: number;
  };
  previousPeriod: {
    total: number;
    average: number;
    transactions: number;
  };
  change: {
    amount: number;
    percentage: number;
    isIncrease: boolean;
  };
}

export class AnalysisService {
  /**
   * Get a comprehensive financial snapshot
   */
  static async getFinancialSnapshot(userId: string): Promise<FinancialSnapshot> {
    const now = new Date();
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);

    // Get net worth
    const netWorth = await AccountService.getNetWorth(userId);

    // Get this month's stats
    const stats = await TransactionService.getStats(userId, monthStart, monthEnd);

    // Get budget health
    const budgets = await BudgetService.getBudgetStatus(userId);
    const budgetHealth = {
      onTrack: budgets.filter((b) => b.percentageUsed <= 80 && !b.isOverBudget).length,
      warning: budgets.filter((b) => b.percentageUsed > 80 && !b.isOverBudget).length,
      overBudget: budgets.filter((b) => b.isOverBudget).length,
    };

    // Get top spending categories
    const spendingByCategory = await TransactionService.getSpendingByCategory(
      userId,
      monthStart,
      monthEnd
    );
    const topSpendingCategories = spendingByCategory.slice(0, 5).map((cat) => ({
      category: cat.categoryName,
      amount: cat.total,
      percentage: cat.percentage,
    }));

    // Get recent anomalies
    const recentAnomalies = await TransactionService.detectAnomalies(userId);

    // Calculate savings rate
    const savingsRate =
      stats.income > 0 ? ((stats.income - stats.expenses) / stats.income) * 100 : 0;

    return {
      netWorth,
      monthlyIncome: stats.income,
      monthlyExpenses: stats.expenses,
      savingsRate,
      budgetHealth,
      topSpendingCategories,
      recentAnomalies: recentAnomalies.slice(0, 5),
    };
  }

  /**
   * Compare spending between two periods
   */
  static async compareSpending(
    userId: string,
    period: "week" | "month" = "month"
  ): Promise<SpendingComparison> {
    const now = new Date();

    let currentStart: Date;
    let currentEnd: Date;
    let previousStart: Date;
    let previousEnd: Date;

    if (period === "week") {
      currentStart = startOfWeek(now);
      currentEnd = endOfWeek(now);
      previousStart = startOfWeek(subMonths(now, 1));
      previousEnd = endOfWeek(subMonths(now, 1));
    } else {
      currentStart = startOfMonth(now);
      currentEnd = endOfMonth(now);
      previousStart = startOfMonth(subMonths(now, 1));
      previousEnd = endOfMonth(subMonths(now, 1));
    }

    const currentStats = await TransactionService.getStats(
      userId,
      currentStart,
      currentEnd
    );
    const previousStats = await TransactionService.getStats(
      userId,
      previousStart,
      previousEnd
    );

    const change = currentStats.expenses - previousStats.expenses;
    const percentageChange =
      previousStats.expenses > 0 ? (change / previousStats.expenses) * 100 : 0;

    return {
      currentPeriod: {
        total: currentStats.expenses,
        average: currentStats.avgTransactionSize,
        transactions: currentStats.transactionCount,
      },
      previousPeriod: {
        total: previousStats.expenses,
        average: previousStats.avgTransactionSize,
        transactions: previousStats.transactionCount,
      },
      change: {
        amount: change,
        percentage: percentageChange,
        isIncrease: change > 0,
      },
    };
  }

  /**
   * Get insights about a specific category
   */
  static async getCategoryInsights(userId: string, categoryId: string) {
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
    });

    if (!category) {
      throw new Error("Category not found");
    }

    const threeMonthsAgo = subMonths(new Date(), 3);

    // Get all transactions for this category
    const transactions = await prisma.transaction.findMany({
      where: {
        userId,
        categoryId,
        date: { gte: threeMonthsAgo },
      },
      orderBy: { date: "desc" },
    });

    const totalSpent = transactions
      .filter((t) => Number(t.amount) < 0)
      .reduce((sum, t) => sum + Math.abs(Number(t.amount)), 0);

    const avgMonthly = totalSpent / 3;

    // Find most common merchants
    const merchantCounts = new Map<string, { count: number; total: number }>();
    for (const transaction of transactions) {
      const merchant = transaction.merchantName || transaction.description;
      if (!merchantCounts.has(merchant)) {
        merchantCounts.set(merchant, { count: 0, total: 0 });
      }
      const data = merchantCounts.get(merchant)!;
      data.count += 1;
      data.total += Math.abs(Number(transaction.amount));
    }

    const topMerchants = Array.from(merchantCounts.entries())
      .map(([merchant, data]) => ({
        merchant,
        count: data.count,
        total: data.total,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    // Check if there's a budget for this category
    const budget = await prisma.budget.findFirst({
      where: {
        userId,
        categoryId,
        isActive: true,
      },
    });

    return {
      category: {
        id: category.id,
        name: category.name,
      },
      spending: {
        total: totalSpent,
        avgMonthly,
        transactionCount: transactions.length,
      },
      topMerchants,
      budget: budget
        ? {
            amount: Number(budget.amount),
            spent: Number(budget.spent),
            remaining: Number(budget.amount) - Number(budget.spent),
          }
        : null,
    };
  }

  /**
   * Analyze goal progress
   */
  static async analyzeGoalProgress(userId: string) {
    const goals = await prisma.goal.findMany({
      where: {
        userId,
        status: "active",
      },
      orderBy: { priority: "desc" },
    });

    return goals.map((goal) => {
      const target = Number(goal.targetAmount);
      const current = Number(goal.currentAmount);
      const remaining = target - current;
      const progress = target > 0 ? (current / target) * 100 : 0;

      // Calculate months to goal if target date exists
      let monthsToGoal = null;
      let monthlyRequired = null;

      if (goal.targetDate) {
        const now = new Date();
        const target = new Date(goal.targetDate);
        const diffTime = target.getTime() - now.getTime();
        const diffMonths = Math.ceil(diffTime / (1000 * 60 * 60 * 24 * 30));

        if (diffMonths > 0) {
          monthsToGoal = diffMonths;
          monthlyRequired = remaining / diffMonths;
        }
      }

      return {
        id: goal.id,
        name: goal.name,
        type: goal.type,
        priority: goal.priority,
        target,
        current,
        remaining,
        progress,
        targetDate: goal.targetDate,
        monthsToGoal,
        monthlyRequired,
        isOnTrack: monthlyRequired ? current >= monthlyRequired : null,
      };
    });
  }

  /**
   * Get spending by day of week analysis
   */
  static async getSpendingPatterns(userId: string) {
    const threeMonthsAgo = subMonths(new Date(), 3);

    const transactions = await prisma.transaction.findMany({
      where: {
        userId,
        date: { gte: threeMonthsAgo },
        amount: { lt: 0 },
      },
      select: {
        amount: true,
        date: true,
      },
    });

    // Group by day of week
    const dayOfWeekMap = new Map<number, { total: number; count: number }>();
    const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

    for (const transaction of transactions) {
      const day = transaction.date.getDay();
      if (!dayOfWeekMap.has(day)) {
        dayOfWeekMap.set(day, { total: 0, count: 0 });
      }
      const data = dayOfWeekMap.get(day)!;
      data.total += Math.abs(Number(transaction.amount));
      data.count += 1;
    }

    return Array.from(dayOfWeekMap.entries())
      .map(([day, data]) => ({
        day: dayNames[day],
        total: data.total,
        count: data.count,
        average: data.count > 0 ? data.total / data.count : 0,
      }))
      .sort((a, b) => a.day.localeCompare(b.day));
  }
}
