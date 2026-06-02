import * as vscode from "vscode";

interface ChatCompletionRequest {
  model: string;
  messages: { role: string; content: string }[];
  temperature?: number;
}

interface ChatCompletionResponse {
  choices: { message: { content: string } }[];
}

export async function generateCommitMessage(
  diff: string,
  context: string,
  apiKey: string,
  baseUrl: string,
  model: string
): Promise<string> {
  const systemPrompt =
    "You are a helpful assistant that generates concise, conventional git commit messages. " +
    "Analyze the provided git diff and generate an appropriate commit message. " +
    "The commit message should follow conventional commits format (e.g., feat: add new feature, fix: resolve bug). " +
    "Keep the subject line under 72 characters. Provide only the commit message without explanations.";

  let userPrompt = `Generate a commit message for the following staged changes:\n\n\`\`\`diff\n${diff}\n\`\`\``;

  if (context) {
    userPrompt = `Consider the following commit guidelines:\n\n${context}\n\n---\n\n${userPrompt}`;
  }

  const url = `${baseUrl.replace(/\/+$/, "")}/chat/completions`;

  const body: ChatCompletionRequest = {
    model,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.3,
  };

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API request failed (${response.status}): ${errorText}`);
  }

  const data = (await response.json()) as ChatCompletionResponse;
  const message = data.choices?.[0]?.message?.content?.trim();

  if (!message) {
    throw new Error("API returned empty response");
  }

  return message;
}
