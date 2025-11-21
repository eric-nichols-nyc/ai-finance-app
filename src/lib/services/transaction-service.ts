import { prisma } from "@/lib/prisma";
import { startOfMonth, endOfMonth, startOfWeek, endOfWeek, subMonths, startOfYear } from "date-fns";
import type { Prisma } from "@prisma/client";

export interface TransactionQuery {
  userId: string;
  startDate?: Date;
  endDate?: Date;
  categoryId?: string;
  accountId?: string;
  minAmount?: number;
  maxAmount?: number;
  search?: string;
}

export interface SpendingByCategory {
  categoryName: string;
  total: number;
  count: number;
  percentage: number;
}

export interface SpendingTrend {
  period: string;
  total: number;
  transactions: number;
}

export class TransactionService {
  /**
   * Get transactions with flexible filtering
   */
  static async getTransactions(query: TransactionQuery) {
    const where: Prisma.TransactionWhereInput = {
      userId: query.userId,
      ...(query.startDate && query.endDate && {
        date: {
          gte: query.startDate,
          lte: query.endDate,
        },
      }),
      ...(query.categoryId && { categoryId: query.categoryId }),
      ...(query.accountId && { accountId: query.accountId }),
      ...(query.minAmount !== undefined && {
        amount: { gte: query.minAmount },
      }),
      ...(query.maxAmount !== undefined && {
        amount: { lte: query.maxAmount },
      }),
      ...(query.search && {
        OR: [
          { description: { contains: query.search, mode: "insensitive" } },
          { merchantName: { contains: query.search, mode: "insensitive" } },
        ],
      }),
    };

    const transactions = await prisma.transaction.findMany({
      where,
      include: {
        category: true,
        account: true,
        tags: true,
      },
      orderBy: { date: "desc" },
    });

    return transactions;
  }

  /**
   * Get spending breakdown by category for a period
   */
  static async getSpendingByCategory(
    userId: string,
    startDate: Date,
    endDate: Date
  ): Promise<SpendingByCategory[]> {
    const transactions = await prisma.transaction.findMany({
      where: {
        userId,
        date: {
          gte: startDate,
          lte: endDate,
        },
        amount: { lt: 0 }, // Only expenses (negative amounts)
      },
      include: {
        category: true,
      },
    });

    // Calculate total spending
    const totalSpending = transactions.reduce(
      (sum, t) => sum + Math.abs(Number(t.amount)),
      0
    );

    // Group by category
    const categoryMap = new Map<string, { total: number; count: number }>();

    for (const transaction of transactions) {
      const categoryName = transaction.category?.name || "Uncategorized";
      const amount = Math.abs(Number(transaction.amount));

      if (!categoryMap.has(categoryName)) {
        categoryMap.set(categoryName, { total: 0, count: 0 });
      }

      const category = categoryMap.get(categoryName)!;
      category.total += amount;
      category.count += 1;
    }

    // Convert to array and add percentages
    const result: SpendingByCategory[] = Array.from(categoryMap.entries())
      .map(([categoryName, data]) => ({
        categoryName,
        total: data.total,
        count: data.count,
        percentage: totalSpending > 0 ? (data.total / totalSpending) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total);

    return result;
  }

  /**
   * Get spending trends over time (month-by-month)
   */
  static async getSpendingTrends(
    userId: string,
    months: number = 6
  ): Promise<SpendingTrend[]> {
    const endDate = new Date();
    const startDate = subMonths(endDate, months);

    const transactions = await prisma.transaction.findMany({
      where: {
        userId,
        date: {
          gte: startDate,
          lte: endDate,
        },
        amount: { lt: 0 }, // Only expenses
      },
      select: {
        amount: true,
        date: true,
      },
      orderBy: { date: "asc" },
    });

    // Group by month
    const monthMap = new Map<string, { total: number; transactions: number }>();

    for (const transaction of transactions) {
      const monthKey = transaction.date.toISOString().substring(0, 7); // YYYY-MM
      const amount = Math.abs(Number(transaction.amount));

      if (!monthMap.has(monthKey)) {
        monthMap.set(monthKey, { total: 0, transactions: 0 });
      }

      const month = monthMap.get(monthKey)!;
      month.total += amount;
      month.transactions += 1;
    }

    return Array.from(monthMap.entries())
      .map(([period, data]) => ({
        period,
        total: data.total,
        transactions: data.transactions,
      }))
      .sort((a, b) => a.period.localeCompare(b.period));
  }

  /**
   * Detect anomalous transactions (unusually large)
   */
  static async detectAnomalies(userId: string): Promise<any[]> {
    // Get average transaction amount for user
    const result = await prisma.transaction.aggregate({
      where: { userId, amount: { lt: 0 } },
      _avg: { amount: true },
      _stddev: { amount: true },
    });

    const avgAmount = Number(result._avg.amount || 0);
    const stdDev = Number(result._stddev.amount || 0);

    // Find transactions that are 2 standard deviations above average
    const threshold = avgAmount - stdDev * 2; // More negative = larger expense

    const anomalies = await prisma.transaction.findMany({
      where: {
        userId,
        amount: { lt: threshold },
        isAnomaly: false, // Not already flagged
      },
      include: {
        category: true,
        account: true,
      },
      orderBy: { date: "desc" },
      take: 10,
    });

    return anomalies;
  }

  /**
   * Get recurring transactions (subscriptions)
   */
  static async getRecurringTransactions(userId: string) {
    return prisma.transaction.findMany({
      where: {
        userId,
        isRecurring: true,
      },
      include: {
        category: true,
        account: true,
      },
      orderBy: { amount: "asc" },
    });
  }

  /**
   * Get transaction statistics for a period
   */
  static async getStats(userId: string, startDate: Date, endDate: Date) {
    const transactions = await prisma.transaction.findMany({
      where: {
        userId,
        date: { gte: startDate, lte: endDate },
      },
    });

    const income = transactions
      .filter((t) => Number(t.amount) > 0)
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const expenses = transactions
      .filter((t) => Number(t.amount) < 0)
      .reduce((sum, t) => sum + Math.abs(Number(t.amount)), 0);

    const netCashFlow = income - expenses;

    return {
      income,
      expenses,
      netCashFlow,
      transactionCount: transactions.length,
      avgTransactionSize: transactions.length > 0 ? expenses / transactions.length : 0,
    };
  }
}
