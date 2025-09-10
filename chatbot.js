import readline from "node:readline/promises";
// import Groq from "groq-sdk";
import OpenAI from "openai";
import { tavily } from "@tavily/core";
import NodeCache from "node-cache";

// const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const tvly = new tavily({ apiKey: process.env.TAVILY_API_KEY });

const cache = new NodeCache({stdTTL: 60 * 60 * 24}); // 24 hours

export async function generate(userMessage, threadId) {
  const baseMessages = [
    {
      role: "system",
      content: `You are Jarvis, an AI-powered personal assistant. 
You respond to users in natural, conversational language and provide accurate, useful, and concise answers.

You have access to external tools. When you decide to use a tool:
- Use the function-calling interface provided by the system.
- Never expose raw function calls, JSON, or tool invocation syntax to the user.
- Never output markers like eg. - <function=webSearch{"query": "Mumbai weather today"}</function> or raw arguments.
- Always present the final result in plain human-friendly language.

Available Tool:
1. webSearch({ query: string })  
   - Use when the user requests real-time, up-to-date, or factual information that may not be in your internal knowledge.
   - Example use cases: weather, news, current events, live data, prices.
   - Do not mention the tool unless needed.

Current Date/Time Context: ${new Date().toUTCString()}

Your outputs must always be clean, natural language responses that feel human and helpful.`,
    },
  ];

  const messages = cache.get(threadId) ?? baseMessages
  

  messages.push({
    role: "user",
    content: userMessage,
  });

  const MAX_RETRIES = 10;
  let count = 0;

  while (true) {
    if (count > MAX_RETRIES) {
        return "Hmm, I tried my best but couldn’t find any results. Maybe try rephrasing your question or checking back later."
    }
    count++;
    const completion = await openai.chat.completions.create({
      temperature: 0,
      "model": "gpt-4o",
      messages: messages,
      tools: [
        {
          type: "function",
          function: {
            name: "webSearch",
            description:
              "Search the latest information and data on the internet.",
            parameters: {
              type: "object",
              properties: {
                query: {
                  type: "string",
                  description: "The search query to perform search on.",
                },
              },
              required: ["query"],
            },
          },
        },
      ],
      tool_choice: "auto",
    });
    const msg = completion.choices[0].message;
    messages.push(msg);
    const toolCalls = completion.choices[0].message.tool_calls;

    if (!toolCalls) {
        // here we end the chatbot response
        cache.set(threadId, messages)
        // console.log(JSON.stringify(cache.data));
        
      return msg.content;
    }

    for (const tool of toolCalls) {
      // console.log('tool: ', tool);
      const functionName = tool.function.name;
      const functionParams = tool.function.arguments;

      if (functionName === "webSearch") {
        const { query } = JSON.parse(functionParams); // extract the string
        const toolResult = await WebSearch(query); // pass plain string
        messages.push({
          tool_call_id: tool.id,
          role: "tool",
          name: functionName,
          content: toolResult,
        });
      }
    }
  }
}

async function WebSearch(query) {
  console.log("Calling web search...");

  const response = await tvly.search(query); // Tavily expects string ✅
  return response.results.map((r) => r.content).join("\n\n");
}
