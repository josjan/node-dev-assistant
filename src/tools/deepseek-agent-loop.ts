import OpenAI from 'openai';
import type { ToolDefinition } from '../types.js';
import { TOOL_DEFINITIONS } from './definitions.js';
import { deepseekClient } from '../llm/deepseek-client.js';
import config from '../config.js';
import { executeTool } from './executor.js';

const MAX_ITERATIONS = 10;

function toOpenAITools(tools: ToolDefinition[]): OpenAI.Chat.ChatCompletionTool[] {
  return tools.map((t) => ({
    type: 'function' as const,
    function: {
      name: t.name,
      description: t.description,
      parameters: t.input_schema,
    },
  }));
}

export async function runWithToolsDeepSeek(
  prompt: string,
  systemPrompt: string,
  tools: ToolDefinition[]
): Promise<string> {
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    ...(systemPrompt ? [{ role: 'system' as const, content: systemPrompt }] : []),
    { role: 'user' as const, content: prompt },
  ];
  const openaiTools = toOpenAITools(tools ?? TOOL_DEFINITIONS);

  for (let iteration = 0; iteration < MAX_ITERATIONS; iteration++) {
    console.log(`\nPensando... (iteración ${iteration + 1})`);

    const response = await deepseekClient.chat.completions.create({
      model: config.deepseekModel,
      messages,
      tools: openaiTools,
      tool_choice: 'auto',
    });

    const choice = response.choices[0];
    if (!choice) break;

    const { finish_reason, message } = choice;
    messages.push(message);

    if (finish_reason === 'stop') {
      console.log('Respuesta final generada:\n');
      return message.content ?? '';
    }

    if (finish_reason === 'tool_calls' && message.tool_calls?.length) {
      const results = await Promise.all(
        message.tool_calls.map(async (call) => {
          const args = JSON.parse(call.function.arguments) as Record<string, unknown>;
          console.log(`Ejecutando tool: ${call.function.name} (${call.function.arguments})`);
          const output = await executeTool(call.function.name, args);
          console.log(`Herramienta completada: ${call.function.name}`);
          return { id: call.id, name: call.function.name, output };
        })
      );

      for (const result of results) {
        messages.push({
          role: 'tool' as const,
          tool_call_id: result.id,
          content: result.output,
        });
      }
      continue;
    }

    console.warn(`Stop reason inesperado: ${finish_reason ?? 'desconocido'}`);
    return message.content ?? `Sesión terminada: ${finish_reason ?? 'razón desconocida'}`;
  }

  console.warn(`Límite de ${MAX_ITERATIONS} iteraciones alcanzado`);
  return `Lo siento, no pude completar la tarea en ${MAX_ITERATIONS} iteraciones. Intenta una pregunta más específica.`;
}
