import { z } from "zod";
import { tool } from "ai";
import { TransactionService } from "@/lib/services/transaction-service";
import { BudgetService } from "@/lib/services/budget-service";
import { AccountService } from "@/lib/services/account-service";
import { AnalysisService } from "@/lib/services/analysis-service";
import { startOfMonth, endOfMonth, startOfWeek, endOfWeek, subMonths, subDays } from "date-fns";

/**
 * Define all tools available to the WealthGuide AI consultant
 */

export const getTransactionsTool = tool({
  description: "Get transactions with flexible filtering by date range, category, account, amount, or search term",
  parameters: z.object({
    userId: z.string(),
    startDate: z.string().optional().describe("ISO date string for start date"),
    endDate: z.string().optional().describe("ISO date string for end date"),
    categoryId: z.string().optional(),
    accountId: z.string().optional(),
    minAmount: z.number().optional(),
    maxAmount: z.number().optional(),
    search: z.string().optional().describe("Search in description or merchant name"),
  }),
  execute: async (params) => {
    const transactions = await TransactionService.getTransactions({
      ...params,
      startDate: params.startDate ? new Date(params.startDate) : undefined,
      endDate: params.endDate ? new Date(params.endDate) : undefined,
    });
    return {
      count: transactions.length,
      transactions: transactions.map((t) => ({
        id: t.id,
        amount: Number(t.amount),
        description: t.description,
        date: t.date,
        category: t.category?.name || "Uncategorized",
        account: t.account.name,
        merchantName: t.merchantName,
      })),
    };
  },
});

export const getSpendingByCategoryTool = tool({
  description: "Get spending breakdown by category for a specified period",
  parameters: z.object({
    userId: z.string(),
    period: z
      .enum(["this_week", "this_month", "last_month", "last_3_months", "this_year"])
      .default("this_month"),
  }),
  execute: async ({ userId, period }) => {
    const { startDate, endDate } = getPeriodDates(period);
    const spending = await TransactionService.getSpendingByCategory(userId, startDate, endDate);
    return {
      period,
      categories: spending,
      totalSpending: spending.reduce((sum, cat) => sum + cat.total, 0),
    };
  },
});

export const getSpendingTrendsTool = tool({
  description: "Get month-by-month spending trends",
  parameters: z.object({
    userId: z.string(),
    months: z.number().min(1).max(12).default(6).describe("Number of months to analyze"),
  }),
  execute: async ({ userId, months }) => {
    return await TransactionService.getSpendingTrends(userId, months);
  },
});

export const getFinancialSnapshotTool = tool({
  description: "Get a comprehensive financial snapshot including net worth, income, expenses, savings rate, and budget health",
  parameters: z.object({
    userId: z.string(),
  }),
  execute: async ({ userId }) => {
    return await AnalysisService.getFinancialSnapshot(userId);
  },
});

export const compareSpendingTool = tool({
  description: "Compare spending between current and previous period (week or month)",
  parameters: z.object({
    userId: z.string(),
    period: z.enum(["week", "month"]).default("month"),
  }),
  execute: async ({ userId, period }) => {
    return await AnalysisService.compareSpending(userId, period);
  },
});

export const getAccountsTool = tool({
  description: "Get all user accounts with balances and credit card details",
  parameters: z.object({
    userId: z.string(),
  }),
  execute: async ({ userId }) => {
    const accounts = await AccountService.getAccountSummaries(userId);
    return {
      accounts,
      totalAccounts: accounts.length,
    };
  },
});

export const getNetWorthTool = tool({
  description: "Calculate total net worth across all accounts",
  parameters: z.object({
    userId: z.string(),
  }),
  execute: async ({ userId }) => {
    const netWorth = await AccountService.getNetWorth(userId);
    return { netWorth };
  },
});

export const getCashFlowProjectionTool = tool({
  description: "Project cash flow for an account for the next N days based on recurring charges",
  parameters: z.object({
    userId: z.string(),
    accountId: z.string(),
    days: z.number().min(1).max(90).default(30),
  }),
  execute: async ({ userId, accountId, days }) => {
    return await AccountService.projectCashFlow(userId, accountId, days);
  },
});

export const getBudgetStatusTool = tool({
  description: "Get status of all active budgets including spent amounts and remaining budget",
  parameters: z.object({
    userId: z.string(),
  }),
  execute: async ({ userId }) => {
    return await BudgetService.getBudgetStatus(userId);
  },
});

export const getBudgetAlertsTool = tool({
  description: "Check for budgets that are over 80% used or exceeded",
  parameters: z.object({
    userId: z.string(),
  }),
  execute: async ({ userId }) => {
    return await BudgetService.checkBudgetAlerts(userId);
  },
});

export const getBudgetRecommendationsTool = tool({
  description: "Get budget recommendations based on historical spending patterns",
  parameters: z.object({
    userId: z.string(),
  }),
  execute: async ({ userId }) => {
    return await BudgetService.getBudgetRecommendations(userId);
  },
});

export const getCategoryInsightsTool = tool({
  description: "Get detailed insights about a specific spending category",
  parameters: z.object({
    userId: z.string(),
    categoryId: z.string(),
  }),
  execute: async ({ userId, categoryId }) => {
    return await AnalysisService.getCategoryInsights(userId, categoryId);
  },
});

export const getRecurringTransactionsTool = tool({
  description: "Get all recurring transactions (subscriptions, bills)",
  parameters: z.object({
    userId: z.string(),
  }),
  execute: async ({ userId }) => {
    const recurring = await TransactionService.getRecurringTransactions(userId);
    return {
      count: recurring.length,
      transactions: recurring.map((t) => ({
        description: t.description,
        amount: Number(t.amount),
        category: t.category?.name,
        account: t.account.name,
      })),
      totalMonthly: recurring.reduce((sum, t) => sum + Math.abs(Number(t.amount)), 0),
    };
  },
});

export const detectAnomaliesTool = tool({
  description: "Detect unusual or anomalous transactions that are significantly larger than normal",
  parameters: z.object({
    userId: z.string(),
  }),
  execute: async ({ userId }) => {
    const anomalies = await TransactionService.detectAnomalies(userId);
    return {
      count: anomalies.length,
      transactions: anomalies.map((t) => ({
        description: t.description,
        amount: Number(t.amount),
        date: t.date,
        category: t.category?.name,
        account: t.account.name,
      })),
    };
  },
});

export const getCreditCardUtilizationTool = tool({
  description: "Get credit card utilization percentages and available credit",
  parameters: z.object({
    userId: z.string(),
  }),
  execute: async ({ userId }) => {
    return await AccountService.getCreditCardUtilization(userId);
  },
});

export const analyzeGoalProgressTool = tool({
  description: "Analyze progress towards financial goals and calculate monthly requirements",
  parameters: z.object({
    userId: z.string(),
  }),
  execute: async ({ userId }) => {
    return await AnalysisService.analyzeGoalProgress(userId);
  },
});

export const getSpendingPatternsTool = tool({
  description: "Analyze spending patterns by day of week",
  parameters: z.object({
    userId: z.string(),
  }),
  execute: async ({ userId }) => {
    return await AnalysisService.getSpendingPatterns(userId);
  },
});

/**
 * Helper function to get date ranges for common periods
 */
function getPeriodDates(period: string): { startDate: Date; endDate: Date } {
  const now = new Date();

  switch (period) {
    case "this_week":
      return {
        startDate: startOfWeek(now),
        endDate: endOfWeek(now),
      };
    case "this_month":
      return {
        startDate: startOfMonth(now),
        endDate: endOfMonth(now),
      };
    case "last_month": {
      const lastMonth = subMonths(now, 1);
      return {
        startDate: startOfMonth(lastMonth),
        endDate: endOfMonth(lastMonth),
      };
    }
    case "last_3_months":
      return {
        startDate: subMonths(now, 3),
        endDate: now,
      };
    case "this_year":
      return {
        startDate: new Date(now.getFullYear(), 0, 1),
        endDate: now,
      };
    default:
      return {
        startDate: startOfMonth(now),
        endDate: endOfMonth(now),
      };
  }
}

/**
 * Export all tools as an object
 */
export const wealthGuideTools = {
  getTransactions: getTransactionsTool,
  getSpendingByCategory: getSpendingByCategoryTool,
  getSpendingTrends: getSpendingTrendsTool,
  getFinancialSnapshot: getFinancialSnapshotTool,
  compareSpending: compareSpendingTool,
  getAccounts: getAccountsTool,
  getNetWorth: getNetWorthTool,
  getCashFlowProjection: getCashFlowProjectionTool,
  getBudgetStatus: getBudgetStatusTool,
  getBudgetAlerts: getBudgetAlertsTool,
  getBudgetRecommendations: getBudgetRecommendationsTool,
  getCategoryInsights: getCategoryInsightsTool,
  getRecurringTransactions: getRecurringTransactionsTool,
  detectAnomalies: detectAnomaliesTool,
  getCreditCardUtilization: getCreditCardUtilizationTool,
  analyzeGoalProgress: analyzeGoalProgressTool,
  getSpendingPatterns: getSpendingPatternsTool,
};
