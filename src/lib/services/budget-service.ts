import { prisma } from "@/lib/prisma";
import { startOfMonth, endOfMonth, startOfWeek, endOfWeek } from "date-fns";

export interface BudgetStatus {
  budget: {
    id: string;
    name: string;
    amount: number;
    period: string;
    categoryName?: string;
  };
  spent: number;
  remaining: number;
  percentageUsed: number;
  isOverBudget: boolean;
}

export class BudgetService {
  /**
   * Get all active budgets with spending status
   */
  static async getBudgetStatus(userId: string): Promise<BudgetStatus[]> {
    const budgets = await prisma.budget.findMany({
      where: {
        userId,
        isActive: true,
      },
      include: {
        category: true,
      },
    });

    const statuses: BudgetStatus[] = [];

    for (const budget of budgets) {
      const { startDate, endDate } = this.getPeriodDates(budget.period, budget.startDate);

      // Calculate spent amount
      const transactions = await prisma.transaction.findMany({
        where: {
          userId,
          date: {
            gte: startDate,
            lte: endDate,
          },
          amount: { lt: 0 }, // Only expenses
          ...(budget.categoryId && { categoryId: budget.categoryId }),
        },
      });

      const spent = transactions.reduce(
        (sum, t) => sum + Math.abs(Number(t.amount)),
        0
      );

      const budgetAmount = Number(budget.amount);
      const remaining = budgetAmount - spent;
      const percentageUsed = budgetAmount > 0 ? (spent / budgetAmount) * 100 : 0;

      statuses.push({
        budget: {
          id: budget.id,
          name: budget.name,
          amount: budgetAmount,
          period: budget.period,
          categoryName: budget.category?.name,
        },
        spent,
        remaining,
        percentageUsed,
        isOverBudget: spent > budgetAmount,
      });
    }

    return statuses.sort((a, b) => b.percentageUsed - a.percentageUsed);
  }

  /**
   * Create a new budget
   */
  static async createBudget(data: {
    userId: string;
    name: string;
    amount: number;
    period: string;
    categoryId?: string;
  }) {
    return prisma.budget.create({
      data: {
        ...data,
        startDate: new Date(),
        spent: 0,
      },
      include: {
        category: true,
      },
    });
  }

  /**
   * Update budget spending (called periodically)
   */
  static async updateBudgetSpending(budgetId: string) {
    const budget = await prisma.budget.findUnique({
      where: { id: budgetId },
    });

    if (!budget) return null;

    const { startDate, endDate } = this.getPeriodDates(budget.period, budget.startDate);

    const transactions = await prisma.transaction.findMany({
      where: {
        userId: budget.userId,
        date: {
          gte: startDate,
          lte: endDate,
        },
        amount: { lt: 0 },
        ...(budget.categoryId && { categoryId: budget.categoryId }),
      },
    });

    const spent = transactions.reduce(
      (sum, t) => sum + Math.abs(Number(t.amount)),
      0
    );

    return prisma.budget.update({
      where: { id: budgetId },
      data: { spent },
    });
  }

  /**
   * Check for budget alerts (over 80% or over budget)
   */
  static async checkBudgetAlerts(userId: string) {
    const statuses = await this.getBudgetStatus(userId);

    return statuses.filter(
      (status) => status.percentageUsed > 80 || status.isOverBudget
    );
  }

  /**
   * Get budget recommendations based on spending patterns
   */
  static async getBudgetRecommendations(userId: string) {
    // Get categories without budgets
    const categoriesWithoutBudgets = await prisma.category.findMany({
      where: {
        userId,
        budgets: {
          none: {
            isActive: true,
          },
        },
      },
    });

    const recommendations = [];

    for (const category of categoriesWithoutBudgets) {
      // Calculate average monthly spending for this category
      const threeMonthsAgo = new Date();
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

      const transactions = await prisma.transaction.findMany({
        where: {
          userId,
          categoryId: category.id,
          date: { gte: threeMonthsAgo },
          amount: { lt: 0 },
        },
      });

      if (transactions.length > 0) {
        const totalSpent = transactions.reduce(
          (sum, t) => sum + Math.abs(Number(t.amount)),
          0
        );
        const avgMonthlySpending = totalSpent / 3;

        recommendations.push({
          categoryId: category.id,
          categoryName: category.name,
          suggestedAmount: Math.ceil(avgMonthlySpending * 1.1), // 10% buffer
          reasoning: `Based on 3-month average of $${avgMonthlySpending.toFixed(2)}`,
        });
      }
    }

    return recommendations;
  }

  /**
   * Helper to get period start/end dates
   */
  private static getPeriodDates(period: string, budgetStartDate: Date) {
    const now = new Date();

    switch (period) {
      case "weekly":
        return {
          startDate: startOfWeek(now),
          endDate: endOfWeek(now),
        };
      case "monthly":
        return {
          startDate: startOfMonth(now),
          endDate: endOfMonth(now),
        };
      case "yearly":
        return {
          startDate: new Date(now.getFullYear(), 0, 1),
          endDate: new Date(now.getFullYear(), 11, 31),
        };
      default:
        return {
          startDate: budgetStartDate,
          endDate: now,
        };
    }
  }
}
