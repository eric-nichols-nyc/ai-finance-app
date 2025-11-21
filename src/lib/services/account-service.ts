import { prisma } from "@/lib/prisma";
import { addDays } from "date-fns";

export interface AccountSummary {
  id: string;
  name: string;
  type: string;
  currentBalance: number;
  availableBalance?: number;
  institution?: string;

  // Credit card specific
  creditLimit?: number;
  creditUtilization?: number;
  dueDate?: number;
  nextPaymentDue?: Date;
  minimumPayment?: number;
}

export interface CashFlowProjection {
  date: Date;
  projectedBalance: number;
  scheduledIncome: number;
  scheduledExpenses: number;
  description: string;
}

export class AccountService {
  /**
   * Get all accounts with summary info
   */
  static async getAccountSummaries(userId: string): Promise<AccountSummary[]> {
    const accounts = await prisma.account.findMany({
      where: {
        userId,
        isActive: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return accounts.map((account) => {
      const summary: AccountSummary = {
        id: account.id,
        name: account.name,
        type: account.type,
        currentBalance: Number(account.currentBalance),
        availableBalance: account.availableBalance
          ? Number(account.availableBalance)
          : undefined,
        institution: account.institution || undefined,
      };

      // Add credit card specific fields
      if (account.type === "credit_card" && account.creditLimit) {
        const creditLimit = Number(account.creditLimit);
        const balance = Number(account.currentBalance);
        summary.creditLimit = creditLimit;
        summary.creditUtilization = creditLimit > 0 ? (balance / creditLimit) * 100 : 0;
        summary.dueDate = account.dueDate || undefined;
        summary.minimumPayment = account.minimumPayment
          ? Number(account.minimumPayment)
          : undefined;

        // Calculate next payment due date
        if (account.dueDate) {
          const now = new Date();
          const dueDate = new Date(
            now.getFullYear(),
            now.getMonth(),
            account.dueDate
          );
          if (dueDate < now) {
            dueDate.setMonth(dueDate.getMonth() + 1);
          }
          summary.nextPaymentDue = dueDate;
        }
      }

      return summary;
    });
  }

  /**
   * Get total net worth (all account balances)
   */
  static async getNetWorth(userId: string): Promise<number> {
    const accounts = await prisma.account.findMany({
      where: { userId, isActive: true },
      select: { currentBalance: true, type: true },
    });

    let netWorth = 0;

    for (const account of accounts) {
      const balance = Number(account.currentBalance);
      // Credit card balances are typically shown as positive but represent debt
      if (account.type === "credit_card") {
        netWorth -= balance; // Subtract debt
      } else {
        netWorth += balance; // Add assets
      }
    }

    return netWorth;
  }

  /**
   * Project cash flow for the next 30 days
   */
  static async projectCashFlow(
    userId: string,
    accountId: string,
    days: number = 30
  ): Promise<CashFlowProjection[]> {
    const account = await prisma.account.findUnique({
      where: { id: accountId },
    });

    if (!account) {
      throw new Error("Account not found");
    }

    // Get recurring charges
    const recurringCharges = await prisma.recurringCharge.findMany({
      where: {
        userId,
        isActive: true,
        ...(accountId && { accountId }),
      },
    });

    const projections: CashFlowProjection[] = [];
    let currentBalance = Number(account.currentBalance);
    const today = new Date();

    for (let i = 0; i <= days; i++) {
      const projectionDate = addDays(today, i);
      let dailyIncome = 0;
      let dailyExpenses = 0;
      const events: string[] = [];

      // Check for recurring charges due on this date
      for (const charge of recurringCharges) {
        if (this.isChargeScheduledForDate(charge, projectionDate)) {
          const amount = Number(charge.amount);
          if (amount > 0) {
            dailyIncome += amount;
            events.push(`${charge.name} (income)`);
          } else {
            dailyExpenses += Math.abs(amount);
            events.push(`${charge.name} (expense)`);
          }
        }
      }

      currentBalance += dailyIncome - dailyExpenses;

      projections.push({
        date: projectionDate,
        projectedBalance: currentBalance,
        scheduledIncome: dailyIncome,
        scheduledExpenses: dailyExpenses,
        description: events.length > 0 ? events.join(", ") : "No scheduled transactions",
      });
    }

    return projections;
  }

  /**
   * Get credit card utilization summary
   */
  static async getCreditCardUtilization(userId: string) {
    const creditCards = await prisma.account.findMany({
      where: {
        userId,
        type: "credit_card",
        isActive: true,
      },
    });

    const cards = creditCards.map((card) => {
      const balance = Number(card.currentBalance);
      const limit = Number(card.creditLimit || 0);
      const utilization = limit > 0 ? (balance / limit) * 100 : 0;

      return {
        id: card.id,
        name: card.name,
        balance,
        limit,
        utilization,
        available: limit - balance,
      };
    });

    const totalBalance = cards.reduce((sum, card) => sum + card.balance, 0);
    const totalLimit = cards.reduce((sum, card) => sum + card.limit, 0);
    const overallUtilization = totalLimit > 0 ? (totalBalance / totalLimit) * 100 : 0;

    return {
      cards,
      overall: {
        totalBalance,
        totalLimit,
        utilization: overallUtilization,
      },
    };
  }

  /**
   * Helper to check if a recurring charge is scheduled for a specific date
   */
  private static isChargeScheduledForDate(
    charge: { frequency: string; nextDate: Date },
    date: Date
  ): boolean {
    const chargeDate = new Date(charge.nextDate);

    switch (charge.frequency) {
      case "daily":
        return true;
      case "weekly":
        return date.getDay() === chargeDate.getDay();
      case "monthly":
        return date.getDate() === chargeDate.getDate();
      case "yearly":
        return (
          date.getDate() === chargeDate.getDate() &&
          date.getMonth() === chargeDate.getMonth()
        );
      default:
        return (
          date.getDate() === chargeDate.getDate() &&
          date.getMonth() === chargeDate.getMonth() &&
          date.getFullYear() === chargeDate.getFullYear()
        );
    }
  }
}
