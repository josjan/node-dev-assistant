import OpenAI from 'openai';
import config from '../config.js';

export const deepseekClient = new OpenAI({
  apiKey: config.deepseekApiKey,
  baseURL: 'https://api.deepseek.com',
});

export async function askDeepSeek(prompt: string, systemPrompt?: string): Promise<string> {
  const response = await deepseekClient.chat.completions.create({
    model: config.deepseekModel,
    messages: [
      ...(systemPrompt ? [{ role: 'system' as const, content: systemPrompt }] : []),
      { role: 'user' as const, content: prompt },
    ],
  });
  const text = response.choices[0]?.message?.content;
  if (!text) {
    throw new Error('No se recibió respuesta de DeepSeek.');
  }
  return text;
}
