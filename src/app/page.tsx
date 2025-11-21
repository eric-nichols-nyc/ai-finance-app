import Link from "next/link";
import { Card } from "@/components/ui/card";
import {
  TrendingUp,
  Wallet,
  Target,
  CreditCard,
  MessageSquare,
  BarChart3,
} from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-900 dark:to-indigo-950">
      <div className="container mx-auto px-4 py-16">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-600 rounded-full mb-6">
            <TrendingUp className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
            AI Finance App
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto mb-8">
            Your intelligent personal finance companion powered by AI. Track
            spending, optimize budgets, and achieve your financial goals.
          </p>
          <Link
            href="/consultant"
            className="inline-flex items-center gap-2 px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full font-semibold transition-all shadow-lg hover:shadow-xl transform hover:scale-105"
          >
            <MessageSquare className="w-5 h-5" />
            Chat with WealthGuide
          </Link>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          <FeatureCard
            icon={<MessageSquare className="w-6 h-6" />}
            title="AI Financial Consultant"
            description="Chat with WealthGuide, your personal AI assistant that understands your finances and provides actionable insights."
            color="indigo"
          />
          <FeatureCard
            icon={<BarChart3 className="w-6 h-6" />}
            title="Smart Analytics"
            description="Get automatic spending categorization, trend analysis, and anomaly detection powered by AI."
            color="purple"
          />
          <FeatureCard
            icon={<Wallet className="w-6 h-6" />}
            title="Budget Tracking"
            description="Create and monitor budgets with real-time alerts and personalized recommendations."
            color="blue"
          />
          <FeatureCard
            icon={<CreditCard className="w-6 h-6" />}
            title="Credit Card Management"
            description="Track multiple cards, monitor utilization, and never miss a payment due date."
            color="pink"
          />
          <FeatureCard
            icon={<Target className="w-6 h-6" />}
            title="Financial Goals"
            description="Set savings goals, track progress, and get personalized strategies to achieve them faster."
            color="green"
          />
          <FeatureCard
            icon={<TrendingUp className="w-6 h-6" />}
            title="Cash Flow Projections"
            description="See future balance projections based on your recurring income and expenses."
            color="orange"
          />
        </div>

        {/* CTA Section */}
        <div className="mt-16 text-center">
          <Card className="max-w-3xl mx-auto p-8 bg-gradient-to-r from-indigo-600 to-purple-600 text-white border-0">
            <h2 className="text-3xl font-bold mb-4">
              Ready to take control of your finances?
            </h2>
            <p className="text-lg mb-6 opacity-90">
              Start chatting with WealthGuide now and get personalized insights
              about your money in seconds.
            </p>
            <Link
              href="/consultant"
              className="inline-flex items-center gap-2 px-8 py-4 bg-white text-indigo-600 rounded-full font-semibold hover:bg-gray-100 transition-all shadow-lg"
            >
              Get Started Free
            </Link>
          </Card>
        </div>

        {/* Setup Instructions */}
        <div className="mt-16 max-w-3xl mx-auto">
          <Card className="p-6">
            <h3 className="text-xl font-semibold mb-4">Quick Setup</h3>
            <ol className="space-y-3 text-sm text-gray-600 dark:text-gray-300">
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-400 rounded-full flex items-center justify-center font-semibold text-xs">
                  1
                </span>
                <span>
                  Add your <code className="bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">ANTHROPIC_API_KEY</code> to the <code className="bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">.env</code> file
                </span>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-400 rounded-full flex items-center justify-center font-semibold text-xs">
                  2
                </span>
                <span>
                  Run <code className="bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">docker-compose up -d</code> to start the database
                </span>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-400 rounded-full flex items-center justify-center font-semibold text-xs">
                  3
                </span>
                <span>
                  Run <code className="bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">npx prisma migrate dev</code> to set up the database schema
                </span>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-400 rounded-full flex items-center justify-center font-semibold text-xs">
                  4
                </span>
                <span>
                  Start chatting with WealthGuide to get financial insights!
                </span>
              </li>
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}

interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  color: string;
}

function FeatureCard({ icon, title, description, color }: FeatureCardProps) {
  const colorClasses = {
    indigo: "bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-400",
    purple: "bg-purple-100 dark:bg-purple-900 text-purple-600 dark:text-purple-400",
    blue: "bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400",
    pink: "bg-pink-100 dark:bg-pink-900 text-pink-600 dark:text-pink-400",
    green: "bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-400",
    orange: "bg-orange-100 dark:bg-orange-900 text-orange-600 dark:text-orange-400",
  };

  return (
    <Card className="p-6 hover:shadow-lg transition-shadow">
      <div
        className={`inline-flex items-center justify-center w-12 h-12 rounded-lg mb-4 ${
          colorClasses[color as keyof typeof colorClasses]
        }`}
      >
        {icon}
      </div>
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-gray-600 dark:text-gray-300 text-sm">{description}</p>
    </Card>
  );
}
