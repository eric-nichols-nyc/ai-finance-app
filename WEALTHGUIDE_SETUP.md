# WealthGuide AI Financial Consultant - Setup Guide

This guide will help you set up and use the WealthGuide AI financial consultant feature in your AI Finance App.

## Overview

WealthGuide is an AI-powered personal finance consultant built with:
- **Next.js 14** (App Router)
- **Anthropic Claude** (via Vercel AI SDK)
- **PostgreSQL + Prisma ORM**
- **TypeScript**
- **Tailwind CSS + shadcn/ui**

## Features

### 🤖 AI Consultant Capabilities
- Natural language conversation about finances
- Transaction analysis and categorization
- Budget tracking and recommendations
- Spending trend analysis
- Credit card utilization monitoring
- Cash flow projections
- Anomaly detection
- Financial goal tracking

### 🛠️ Tools Available to AI
The AI consultant has access to 17 different tools to analyze your financial data:
- `getTransactions` - Query transactions with filtering
- `getSpendingByCategory` - Category breakdowns
- `getSpendingTrends` - Historical trends
- `getFinancialSnapshot` - Comprehensive overview
- `compareSpending` - Period comparisons
- `getAccounts` - Account summaries
- `getNetWorth` - Net worth calculation
- `getCashFlowProjection` - Future balance predictions
- `getBudgetStatus` - Budget tracking
- `getBudgetAlerts` - Over-budget warnings
- `getBudgetRecommendations` - Smart budget suggestions
- `getCategoryInsights` - Deep dive into categories
- `getRecurringTransactions` - Subscription tracking
- `detectAnomalies` - Unusual spending detection
- `getCreditCardUtilization` - Credit health
- `analyzeGoalProgress` - Goal tracking
- `getSpendingPatterns` - Behavioral analysis

## Setup Instructions

### 1. Environment Variables

Add your Anthropic API key to the `.env` file:

```bash
# .env
ANTHROPIC_API_KEY="your-api-key-here"
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/finance"
```

Get your API key from: https://console.anthropic.com/

### 2. Database Setup

Start the PostgreSQL database:

```bash
docker-compose up -d
```

Run database migrations:

```bash
npx prisma migrate dev
```

This will create all necessary tables:
- Users
- Accounts (checking, savings, credit cards)
- Transactions
- Categories & Tags
- Budgets & Goals
- Conversations & Messages
- Recurring Charges
- Notification Preferences

### 3. Install Dependencies

```bash
npm install
```

### 4. Run the Development Server

```bash
npm run dev
```

Visit http://localhost:3000 to see the app.

## Using WealthGuide

### Accessing the Chat

1. Click "Chat with WealthGuide" on the homepage
2. Or navigate directly to `/consultant`

### Example Questions

Try asking WealthGuide questions like:

**Financial Overview:**
- "What's my financial snapshot this month?"
- "Show me my net worth"
- "What's my savings rate?"

**Spending Analysis:**
- "Why was my spending higher this week?"
- "How much did I spend on dining this month?"
- "Show me my spending trends over the last 6 months"
- "What are my biggest spending categories?"

**Budget Management:**
- "Show me my budget status"
- "Am I on track with my budgets?"
- "Help me create a budget for groceries"
- "What budget recommendations do you have?"

**Transaction Queries:**
- "Show me all transactions over $100 this month"
- "Find my Starbucks purchases"
- "What are my recurring subscriptions?"
- "Show me any unusual transactions"

**Credit Cards:**
- "What's my credit card utilization?"
- "How much do I owe on my credit cards?"
- "When is my next credit card payment due?"

**Goals & Planning:**
- "I want to save $10,000 - how long will it take?"
- "Show me my progress towards my goals"
- "Help me plan my budget for next month"
- "Project my checking account balance for the next 30 days"

## Database Schema

### Core Models

**User**
- Financial profile (income, pay schedule)
- Relations to all financial data

**Account**
- Bank accounts and credit cards
- Balances, credit limits, due dates

**Transaction**
- Individual transactions
- AI categorization and confidence
- Anomaly flagging

**Category & Tag**
- Flexible organization
- Budget associations

**Budget**
- Period-based budgeting
- Automatic spending tracking

**Goal**
- Savings and debt payoff goals
- Progress tracking

**Conversation & Message**
- Chat history persistence
- Tool call logging

## Architecture

### Frontend
- `/src/app/consultant/page.tsx` - Chat page
- `/src/components/chat/` - Chat UI components
- Uses Vercel AI SDK's `useChat` hook for streaming

### Backend
- `/src/app/api/chat/route.ts` - Main chat endpoint
- `/src/app/api/conversations/route.ts` - Conversation history

### Services
- `/src/lib/services/transaction-service.ts` - Transaction queries
- `/src/lib/services/budget-service.ts` - Budget management
- `/src/lib/services/account-service.ts` - Account operations
- `/src/lib/services/analysis-service.ts` - Financial insights

### AI Configuration
- `/src/lib/ai/tools.ts` - Tool definitions for Claude
- `/src/lib/ai/system-prompt.ts` - WealthGuide personality

## Customization

### Changing the AI Model

Edit `/src/app/api/chat/route.ts`:

```typescript
model: anthropic("claude-3-5-sonnet-20241022"), // Current
// or
model: anthropic("claude-3-opus-20240229"), // More powerful
model: anthropic("claude-3-haiku-20240307"), // Faster, cheaper
```

### Adding New Tools

1. Create a new tool in `/src/lib/ai/tools.ts`:

```typescript
export const myNewTool = tool({
  description: "What this tool does",
  parameters: z.object({
    userId: z.string(),
    // other params
  }),
  execute: async (params) => {
    // Implementation
    return result;
  },
});
```

2. Add it to the `wealthGuideTools` object

### Modifying the System Prompt

Edit `/src/lib/ai/system-prompt.ts` to change:
- Tone and personality
- Response formatting
- Rules and guidelines
- Safety constraints

## Sample Data

To test the app with sample data, you can:

1. Create a seed script in `/prisma/seed.ts`
2. Add sample transactions, accounts, budgets
3. Run: `npx prisma db seed`

Example seed data structure:

```typescript
await prisma.user.create({
  data: {
    email: "demo@example.com",
    name: "Demo User",
    monthlyIncome: 5000,
    accounts: {
      create: [
        {
          name: "Chase Checking",
          type: "checking",
          currentBalance: 2500,
          // ...
        }
      ]
    },
    transactions: {
      create: [
        {
          amount: -45.50,
          description: "Whole Foods",
          date: new Date(),
          // ...
        }
      ]
    }
  }
});
```

## API Reference

### POST /api/chat

**Request:**
```json
{
  "messages": [
    { "role": "user", "content": "What's my spending this month?" }
  ],
  "userId": "user-id",
  "conversationId": "optional-conversation-id"
}
```

**Response:**
Streaming text response with tool calls

**Headers:**
- `X-Conversation-Id` - ID of the conversation

### GET /api/conversations?userId=xxx

**Response:**
```json
{
  "conversations": [
    {
      "id": "conv-id",
      "title": "Budget discussion",
      "preview": "I can help you...",
      "messages": [...]
    }
  ]
}
```

## Production Deployment

### Environment Variables for Production

```bash
DATABASE_URL="your-production-database-url"
ANTHROPIC_API_KEY="your-production-api-key"
```

### Deployment Platforms

**Vercel (Recommended):**
```bash
npm install -g vercel
vercel
```

**Docker:**
```bash
docker build -t ai-finance-app .
docker run -p 3000:3000 ai-finance-app
```

### Database Migration

For production, use:
```bash
npx prisma migrate deploy
```

## Troubleshooting

### "ANTHROPIC_API_KEY is not configured"
- Add your API key to `.env`
- Restart the dev server

### "Environment variable not found: DATABASE_URL"
- Ensure `.env` file exists
- Check DATABASE_URL is correctly formatted

### Database connection errors
- Verify PostgreSQL is running: `docker ps`
- Check port 5432 is not in use
- Try: `docker-compose restart db`

### Chat not loading
- Check browser console for errors
- Verify API route is working: `curl http://localhost:3000/api/chat`
- Check Prisma Client is generated: `npx prisma generate`

## Performance Optimization

### Caching
Consider implementing Redis caching for:
- Financial snapshots
- Spending trends
- Budget statuses

### Database Indexing
The schema includes indexes on:
- `userId` for fast user queries
- `date` for transaction queries
- `categoryId` for category filtering

### Rate Limiting
For production, add rate limiting to the chat endpoint:
```typescript
import { ratelimit } from "@/lib/redis";
await ratelimit.limit(userId);
```

## Security Considerations

- Never expose API keys in frontend code
- Implement proper authentication before production
- Add row-level security for multi-tenant setup
- Sanitize user inputs
- Use environment variables for secrets
- Implement CORS appropriately

## Contributing

To add new features:

1. **New Service Method**: Add to appropriate service file
2. **New AI Tool**: Create in `tools.ts` and add to exports
3. **New UI Component**: Add to `/src/components`
4. **New API Route**: Add to `/src/app/api`

## License

MIT

## Support

For issues and questions:
- GitHub Issues: [Your repo URL]
- Documentation: This file
- Anthropic Docs: https://docs.anthropic.com

---

Built with ❤️ using Next.js and Claude
