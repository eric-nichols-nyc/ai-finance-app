import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting seed...");

  // Clean existing data
  console.log("🧹 Cleaning existing data...");
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.budget.deleteMany();
  await prisma.goal.deleteMany();
  await prisma.recurringCharge.deleteMany();
  await prisma.category.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.note.deleteMany();
  await prisma.notificationPreference.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();

  // Create demo user
  console.log("👤 Creating demo user...");
  const user = await prisma.user.create({
    data: {
      id: "demo-user",
      email: "demo@example.com",
      name: "Alex Johnson",
      monthlyIncome: 6500,
      paySchedule: "biweekly",
      nextPayDate: new Date("2025-12-05"),
      emergencyFundGoal: 15000,
    },
  });

  // Create categories
  console.log("📁 Creating categories...");
  const categories = await Promise.all([
    prisma.category.create({
      data: {
        userId: user.id,
        name: "Groceries",
        color: "#10b981",
        icon: "🛒",
        type: "expense",
        monthlyBudget: 500,
      },
    }),
    prisma.category.create({
      data: {
        userId: user.id,
        name: "Dining Out",
        color: "#f59e0b",
        icon: "🍽️",
        type: "expense",
        monthlyBudget: 300,
      },
    }),
    prisma.category.create({
      data: {
        userId: user.id,
        name: "Transportation",
        color: "#3b82f6",
        icon: "🚗",
        type: "expense",
        monthlyBudget: 250,
      },
    }),
    prisma.category.create({
      data: {
        userId: user.id,
        name: "Entertainment",
        color: "#ec4899",
        icon: "🎬",
        type: "expense",
        monthlyBudget: 200,
      },
    }),
    prisma.category.create({
      data: {
        userId: user.id,
        name: "Shopping",
        color: "#8b5cf6",
        icon: "🛍️",
        type: "expense",
        monthlyBudget: 400,
      },
    }),
    prisma.category.create({
      data: {
        userId: user.id,
        name: "Utilities",
        color: "#06b6d4",
        icon: "⚡",
        type: "expense",
      },
    }),
    prisma.category.create({
      data: {
        userId: user.id,
        name: "Healthcare",
        color: "#ef4444",
        icon: "🏥",
        type: "expense",
      },
    }),
    prisma.category.create({
      data: {
        userId: user.id,
        name: "Subscriptions",
        color: "#6366f1",
        icon: "📱",
        type: "expense",
        monthlyBudget: 150,
      },
    }),
    prisma.category.create({
      data: {
        userId: user.id,
        name: "Income",
        color: "#22c55e",
        icon: "💰",
        type: "income",
      },
    }),
    prisma.category.create({
      data: {
        userId: user.id,
        name: "Coffee & Cafes",
        color: "#92400e",
        icon: "☕",
        type: "expense",
        monthlyBudget: 100,
      },
    }),
  ]);

  const [
    groceries,
    dining,
    transportation,
    entertainment,
    shopping,
    utilities,
    healthcare,
    subscriptions,
    income,
    coffee,
  ] = categories;

  // Create tags
  console.log("🏷️  Creating tags...");
  const workTag = await prisma.tag.create({
    data: { userId: user.id, name: "Work-related", color: "#3b82f6" },
  });
  const essentialTag = await prisma.tag.create({
    data: { userId: user.id, name: "Essential", color: "#ef4444" },
  });

  // Create accounts
  console.log("💳 Creating accounts...");
  const checkingAccount = await prisma.account.create({
    data: {
      userId: user.id,
      name: "Chase Checking",
      type: "checking",
      institution: "Chase",
      lastFourDigits: "4829",
      currentBalance: 3450.75,
      availableBalance: 3450.75,
      color: "#3b82f6",
    },
  });

  const savingsAccount = await prisma.account.create({
    data: {
      userId: user.id,
      name: "Chase Savings",
      type: "savings",
      institution: "Chase",
      lastFourDigits: "8392",
      currentBalance: 8750.0,
      availableBalance: 8750.0,
      color: "#10b981",
    },
  });

  const creditCard1 = await prisma.account.create({
    data: {
      userId: user.id,
      name: "Chase Sapphire Reserve",
      type: "credit_card",
      institution: "Chase",
      lastFourDigits: "5621",
      currentBalance: 1285.43,
      availableBalance: 8714.57,
      creditLimit: 10000,
      apr: 19.99,
      dueDate: 15,
      statementDate: 20,
      minimumPayment: 35,
      rewardRate: 3.0,
      color: "#6366f1",
    },
  });

  const creditCard2 = await prisma.account.create({
    data: {
      userId: user.id,
      name: "American Express Blue",
      type: "credit_card",
      institution: "American Express",
      lastFourDigits: "3004",
      currentBalance: 456.89,
      availableBalance: 4543.11,
      creditLimit: 5000,
      apr: 21.49,
      dueDate: 25,
      statementDate: 28,
      minimumPayment: 25,
      rewardRate: 1.5,
      color: "#0ea5e9",
    },
  });

  // Create transactions (last 3 months)
  console.log("💸 Creating transactions...");
  const today = new Date();
  const transactions = [];

  // Helper function to create date in the past
  const daysAgo = (days: number) => {
    const date = new Date(today);
    date.setDate(date.getDate() - days);
    return date;
  };

  // Income transactions (biweekly payroll)
  transactions.push(
    {
      userId: user.id,
      accountId: checkingAccount.id,
      amount: 2500,
      description: "Payroll Deposit - Tech Corp",
      date: daysAgo(7),
      categoryId: income.id,
      merchantName: "Tech Corp",
      aiProcessed: true,
      aiConfidence: 0.99,
    },
    {
      userId: user.id,
      accountId: checkingAccount.id,
      amount: 2500,
      description: "Payroll Deposit - Tech Corp",
      date: daysAgo(21),
      categoryId: income.id,
      merchantName: "Tech Corp",
      aiProcessed: true,
      aiConfidence: 0.99,
    },
    {
      userId: user.id,
      accountId: checkingAccount.id,
      amount: 2500,
      description: "Payroll Deposit - Tech Corp",
      date: daysAgo(35),
      categoryId: income.id,
      merchantName: "Tech Corp",
      aiProcessed: true,
      aiConfidence: 0.99,
    }
  );

  // Groceries
  transactions.push(
    {
      userId: user.id,
      accountId: creditCard1.id,
      amount: -142.35,
      description: "Whole Foods Market",
      date: daysAgo(2),
      categoryId: groceries.id,
      merchantName: "Whole Foods",
      aiProcessed: true,
      aiConfidence: 0.95,
    },
    {
      userId: user.id,
      accountId: creditCard1.id,
      amount: -87.63,
      description: "Trader Joe's",
      date: daysAgo(5),
      categoryId: groceries.id,
      merchantName: "Trader Joe's",
      aiProcessed: true,
      aiConfidence: 0.97,
    },
    {
      userId: user.id,
      accountId: checkingAccount.id,
      amount: -156.92,
      description: "Whole Foods Market",
      date: daysAgo(9),
      categoryId: groceries.id,
      merchantName: "Whole Foods",
    },
    {
      userId: user.id,
      accountId: creditCard1.id,
      amount: -94.27,
      description: "Safeway",
      date: daysAgo(12),
      categoryId: groceries.id,
      merchantName: "Safeway",
    },
    {
      userId: user.id,
      accountId: creditCard1.id,
      amount: -118.45,
      description: "Whole Foods Market",
      date: daysAgo(16),
      categoryId: groceries.id,
      merchantName: "Whole Foods",
    }
  );

  // Dining out
  transactions.push(
    {
      userId: user.id,
      accountId: creditCard1.id,
      amount: -85.5,
      description: "The Italian Restaurant",
      date: daysAgo(1),
      categoryId: dining.id,
      merchantName: "The Italian Restaurant",
    },
    {
      userId: user.id,
      accountId: creditCard1.id,
      amount: -42.75,
      description: "Chipotle Mexican Grill",
      date: daysAgo(3),
      categoryId: dining.id,
      merchantName: "Chipotle",
    },
    {
      userId: user.id,
      accountId: creditCard2.id,
      amount: -156.89,
      description: "Steakhouse Prime",
      date: daysAgo(6),
      categoryId: dining.id,
      merchantName: "Steakhouse Prime",
      isAnomaly: true, // This is unusually high
    },
    {
      userId: user.id,
      accountId: creditCard1.id,
      amount: -28.5,
      description: "Panera Bread",
      date: daysAgo(8),
      categoryId: dining.id,
      merchantName: "Panera Bread",
    },
    {
      userId: user.id,
      accountId: creditCard1.id,
      amount: -67.25,
      description: "Sushi Palace",
      date: daysAgo(10),
      categoryId: dining.id,
      merchantName: "Sushi Palace",
    }
  );

  // Coffee
  transactions.push(
    {
      userId: user.id,
      accountId: creditCard1.id,
      amount: -5.75,
      description: "Starbucks",
      date: daysAgo(1),
      categoryId: coffee.id,
      merchantName: "Starbucks",
      isRecurring: true,
    },
    {
      userId: user.id,
      accountId: creditCard1.id,
      amount: -6.25,
      description: "Starbucks",
      date: daysAgo(2),
      categoryId: coffee.id,
      merchantName: "Starbucks",
      isRecurring: true,
    },
    {
      userId: user.id,
      accountId: creditCard1.id,
      amount: -5.5,
      description: "Local Coffee Shop",
      date: daysAgo(4),
      categoryId: coffee.id,
      merchantName: "Local Coffee Shop",
    },
    {
      userId: user.id,
      accountId: creditCard1.id,
      amount: -5.75,
      description: "Starbucks",
      date: daysAgo(5),
      categoryId: coffee.id,
      merchantName: "Starbucks",
      isRecurring: true,
    }
  );

  // Transportation
  transactions.push(
    {
      userId: user.id,
      accountId: creditCard2.id,
      amount: -65.0,
      description: "Shell Gas Station",
      date: daysAgo(3),
      categoryId: transportation.id,
      merchantName: "Shell",
    },
    {
      userId: user.id,
      accountId: creditCard1.id,
      amount: -23.5,
      description: "Uber",
      date: daysAgo(4),
      categoryId: transportation.id,
      merchantName: "Uber",
    },
    {
      userId: user.id,
      accountId: creditCard1.id,
      amount: -18.75,
      description: "Uber",
      date: daysAgo(7),
      categoryId: transportation.id,
      merchantName: "Uber",
    },
    {
      userId: user.id,
      accountId: creditCard2.id,
      amount: -72.0,
      description: "Shell Gas Station",
      date: daysAgo(14),
      categoryId: transportation.id,
      merchantName: "Shell",
    }
  );

  // Entertainment
  transactions.push(
    {
      userId: user.id,
      accountId: creditCard1.id,
      amount: -45.0,
      description: "AMC Theatres",
      date: daysAgo(6),
      categoryId: entertainment.id,
      merchantName: "AMC Theatres",
    },
    {
      userId: user.id,
      accountId: creditCard2.id,
      amount: -89.99,
      description: "Concert Tickets - Live Nation",
      date: daysAgo(15),
      categoryId: entertainment.id,
      merchantName: "Live Nation",
    }
  );

  // Shopping
  transactions.push(
    {
      userId: user.id,
      accountId: creditCard1.id,
      amount: -156.47,
      description: "Amazon.com",
      date: daysAgo(4),
      categoryId: shopping.id,
      merchantName: "Amazon",
    },
    {
      userId: user.id,
      accountId: creditCard2.id,
      amount: -89.99,
      description: "Target",
      date: daysAgo(8),
      categoryId: shopping.id,
      merchantName: "Target",
    },
    {
      userId: user.id,
      accountId: creditCard1.id,
      amount: -234.95,
      description: "Nike Store",
      date: daysAgo(12),
      categoryId: shopping.id,
      merchantName: "Nike",
    }
  );

  // Subscriptions
  transactions.push(
    {
      userId: user.id,
      accountId: creditCard1.id,
      amount: -14.99,
      description: "Netflix Subscription",
      date: daysAgo(5),
      categoryId: subscriptions.id,
      merchantName: "Netflix",
      isRecurring: true,
    },
    {
      userId: user.id,
      accountId: creditCard1.id,
      amount: -10.99,
      description: "Spotify Premium",
      date: daysAgo(7),
      categoryId: subscriptions.id,
      merchantName: "Spotify",
      isRecurring: true,
    },
    {
      userId: user.id,
      accountId: creditCard2.id,
      amount: -9.99,
      description: "ChatGPT Plus",
      date: daysAgo(3),
      categoryId: subscriptions.id,
      merchantName: "OpenAI",
      isRecurring: true,
    },
    {
      userId: user.id,
      accountId: creditCard1.id,
      amount: -19.99,
      description: "GitHub Copilot",
      date: daysAgo(10),
      categoryId: subscriptions.id,
      merchantName: "GitHub",
      isRecurring: true,
    }
  );

  // Utilities
  transactions.push(
    {
      userId: user.id,
      accountId: checkingAccount.id,
      amount: -125.67,
      description: "PG&E - Electric Bill",
      date: daysAgo(8),
      categoryId: utilities.id,
      merchantName: "PG&E",
      isRecurring: true,
    },
    {
      userId: user.id,
      accountId: checkingAccount.id,
      amount: -89.99,
      description: "Comcast Internet",
      date: daysAgo(12),
      categoryId: utilities.id,
      merchantName: "Comcast",
      isRecurring: true,
    }
  );

  // Healthcare
  transactions.push(
    {
      userId: user.id,
      accountId: creditCard2.id,
      amount: -35.0,
      description: "CVS Pharmacy",
      date: daysAgo(11),
      categoryId: healthcare.id,
      merchantName: "CVS",
    }
  );

  await prisma.transaction.createMany({ data: transactions });

  // Create budgets
  console.log("📊 Creating budgets...");
  await prisma.budget.createMany({
    data: [
      {
        userId: user.id,
        categoryId: groceries.id,
        name: "Monthly Groceries Budget",
        amount: 500,
        period: "monthly",
        startDate: new Date(today.getFullYear(), today.getMonth(), 1),
        spent: 599.62, // Slightly over budget
      },
      {
        userId: user.id,
        categoryId: dining.id,
        name: "Dining Out Budget",
        amount: 300,
        period: "monthly",
        startDate: new Date(today.getFullYear(), today.getMonth(), 1),
        spent: 380.89, // Over budget
      },
      {
        userId: user.id,
        categoryId: coffee.id,
        name: "Coffee Budget",
        amount: 100,
        period: "monthly",
        startDate: new Date(today.getFullYear(), today.getMonth(), 1),
        spent: 23.25,
      },
      {
        userId: user.id,
        categoryId: entertainment.id,
        name: "Entertainment Budget",
        amount: 200,
        period: "monthly",
        startDate: new Date(today.getFullYear(), today.getMonth(), 1),
        spent: 134.99,
      },
    ],
  });

  // Create goals
  console.log("🎯 Creating goals...");
  await prisma.goal.createMany({
    data: [
      {
        userId: user.id,
        name: "Emergency Fund",
        description: "Build 6-month emergency fund",
        targetAmount: 15000,
        currentAmount: 8750,
        targetDate: new Date("2026-06-30"),
        type: "emergency_fund",
        priority: 2,
      },
      {
        userId: user.id,
        name: "Vacation Fund",
        description: "Save for Europe trip",
        targetAmount: 5000,
        currentAmount: 1200,
        targetDate: new Date("2025-08-01"),
        type: "savings",
        priority: 1,
      },
      {
        userId: user.id,
        name: "Pay Off Credit Card",
        description: "Eliminate credit card debt",
        targetAmount: 1742.32,
        currentAmount: 0,
        targetDate: new Date("2025-03-31"),
        type: "debt_payoff",
        priority: 2,
      },
    ],
  });

  // Create recurring charges
  console.log("🔄 Creating recurring charges...");
  await prisma.recurringCharge.createMany({
    data: [
      {
        userId: user.id,
        accountId: creditCard1.id,
        name: "Netflix",
        amount: -14.99,
        frequency: "monthly",
        nextDate: new Date(today.getFullYear(), today.getMonth() + 1, 5),
      },
      {
        userId: user.id,
        accountId: creditCard1.id,
        name: "Spotify",
        amount: -10.99,
        frequency: "monthly",
        nextDate: new Date(today.getFullYear(), today.getMonth() + 1, 7),
      },
      {
        userId: user.id,
        accountId: checkingAccount.id,
        name: "PG&E Electric",
        amount: -125.0,
        frequency: "monthly",
        nextDate: new Date(today.getFullYear(), today.getMonth() + 1, 8),
      },
      {
        userId: user.id,
        accountId: checkingAccount.id,
        name: "Comcast Internet",
        amount: -89.99,
        frequency: "monthly",
        nextDate: new Date(today.getFullYear(), today.getMonth() + 1, 12),
      },
      {
        userId: user.id,
        accountId: checkingAccount.id,
        name: "Payroll",
        amount: 2500,
        frequency: "biweekly",
        nextDate: new Date("2025-12-05"),
      },
    ],
  });

  // Create notification preferences
  console.log("🔔 Creating notification preferences...");
  await prisma.notificationPreference.createMany({
    data: [
      {
        userId: user.id,
        type: "budget_alert",
        enabled: true,
        threshold: 80,
      },
      {
        userId: user.id,
        type: "large_transaction",
        enabled: true,
        threshold: 100,
      },
      {
        userId: user.id,
        type: "low_balance",
        enabled: true,
        threshold: 500,
      },
    ],
  });

  console.log("✅ Seed completed successfully!");
  console.log("\n📊 Summary:");
  console.log(`   👤 User: ${user.email}`);
  console.log(`   💳 Accounts: 4 (2 bank, 2 credit cards)`);
  console.log(`   📁 Categories: ${categories.length}`);
  console.log(`   💸 Transactions: ${transactions.length}`);
  console.log(`   📊 Budgets: 4`);
  console.log(`   🎯 Goals: 3`);
  console.log(`   🔄 Recurring Charges: 5`);
  console.log("\n🚀 You can now use user ID: demo-user");
  console.log("   Visit: http://localhost:3000/consultant");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
