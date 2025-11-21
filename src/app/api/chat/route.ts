import { streamText } from "ai";
import { anthropic } from "@ai-sdk/anthropic";
import { wealthGuideTools } from "@/lib/ai/tools";
import { WEALTH_GUIDE_SYSTEM_PROMPT } from "@/lib/ai/system-prompt";
import { prisma } from "@/lib/prisma";

export const runtime = "edge";
export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const { messages, userId, conversationId } = await req.json();

    if (!userId) {
      return new Response(JSON.stringify({ error: "User ID is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Validate API key
    if (!process.env.ANTHROPIC_API_KEY) {
      return new Response(
        JSON.stringify({
          error: "ANTHROPIC_API_KEY is not configured. Please add it to your .env file.",
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    // Get or create conversation
    let conversation;
    if (conversationId) {
      conversation = await prisma.conversation.findUnique({
        where: { id: conversationId },
      });
    }

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          userId,
          title: messages[0]?.content?.substring(0, 100) || "New conversation",
          preview: messages[0]?.content?.substring(0, 200) || "",
        },
      });
    }

    // Save user message
    const userMessage = messages[messages.length - 1];
    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: "user",
        content: userMessage.content,
      },
    });

    // Stream the AI response
    const result = streamText({
      model: anthropic("claude-3-5-sonnet-20241022"),
      system: WEALTH_GUIDE_SYSTEM_PROMPT,
      messages: messages.map((msg: any) => ({
        role: msg.role,
        content: msg.content,
      })),
      tools: wealthGuideTools,
      maxSteps: 5, // Allow multiple tool calls
      onFinish: async ({ text, toolCalls, toolResults }) => {
        // Save assistant message after streaming completes
        try {
          await prisma.message.create({
            data: {
              conversationId: conversation!.id,
              role: "assistant",
              content: text,
              toolCalls: toolCalls ? JSON.parse(JSON.stringify(toolCalls)) : null,
              toolResults: toolResults ? JSON.parse(JSON.stringify(toolResults)) : null,
            },
          });

          // Update conversation preview with latest message
          await prisma.conversation.update({
            where: { id: conversation!.id },
            data: {
              preview: text.substring(0, 200),
              updatedAt: new Date(),
            },
          });
        } catch (error) {
          console.error("Error saving message:", error);
        }
      },
    });

    return result.toDataStreamResponse({
      headers: {
        "X-Conversation-Id": conversation.id,
      },
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return new Response(
      JSON.stringify({
        error: "An error occurred while processing your request",
        details: error instanceof Error ? error.message : String(error),
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
