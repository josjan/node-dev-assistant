import { config as loadDotenv } from 'dotenv';
import { AppConfig } from './types.js';

loadDotenv();

function getRequiredEnvVar(name: string, defaultValue?: string): string 
  {
    const value = process.env[name] ?? defaultValue;
    if (!value) {
      throw new Error(`Variable de entorno requerida no encontrada: ${name}`);
    }
    return value;
  }

function validateProvider(provider: string): 'anthropic' | 'openai' | 'deepseek' {
  if (provider === 'anthropic' || provider === 'openai' || provider === 'deepseek') {
    return provider;
  }
  throw new Error(`MODEL_PROVIDER no válido: ${provider}. Debe ser 'anthropic', 'openai' o 'deepseek'.`);
}

const rawProvider = process.env["MODEL_PROVIDER"] ?? "anthropic";

export const config: AppConfig = {
  provider: validateProvider(rawProvider),
  anthropicApiKey: getRequiredEnvVar("ANTHROPIC_API_KEY", ""),
  openaiApiKey: getRequiredEnvVar("OPENAI_API_KEY", ""),
  deepseekApiKey: getRequiredEnvVar("DEEPSEEK_API_KEY", ""),
  anthropicModel: getRequiredEnvVar("ANTHROPIC_MODEL", "claude-sonnet-4-6"),
  openaiModel: getRequiredEnvVar("OPENAI_MODEL", "gpt-4o-mini"),
  deepseekModel: getRequiredEnvVar("DEEPSEEK_MODEL", "deepseek-chat"),
  openaiEmbeddingModel: getRequiredEnvVar("OPENAI_EMBEDDING_MODEL", "text-embedding-3-small"),
  docsPath: getRequiredEnvVar("DOCS_PATH", "./docs/sample-project"),
  dbPath: getRequiredEnvVar("DB_PATH", "./data/vectors.db"),
  ragTopK: parseInt(getRequiredEnvVar("RAG_TOP_K", "5"), 10),
};

export function validateConfig(config: AppConfig): void {
  if (config.provider === 'anthropic' && !config.anthropicApiKey) {
    throw new Error("ANTHROPIC_API_KEY está vacía. Agrégala a tu archivo .env.");
  }
  if (config.provider === 'openai' && !config.openaiApiKey) {
    throw new Error("OPENAI_API_KEY está vacía. Agrégala a tu archivo .env.");
  }
  if (config.provider === 'deepseek' && !config.deepseekApiKey) {
    throw new Error("DEEPSEEK_API_KEY está vacía. Agrégala a tu archivo .env.");
  }
}

export default config;