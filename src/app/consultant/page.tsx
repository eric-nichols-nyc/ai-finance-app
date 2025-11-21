import { WealthGuideChat } from "@/components/chat/wealth-guide-chat";
import { Card } from "@/components/ui/card";

export default function ConsultantPage() {
  // In a real app, you'd get this from authentication
  // For now, using a demo user ID
  const userId = "demo-user";

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <Card className="p-6 shadow-lg">
          <WealthGuideChat userId={userId} />
        </Card>
      </div>
    </div>
  );
}
