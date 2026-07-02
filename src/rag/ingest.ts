import * as fs from 'fs/promises';
import * as path from 'path';
import config from '../config.js';
import { processDirectory } from './chunker.js';
import { generateEmbeddings } from './embeddings.js';
import { VectorStore } from './vector-store.js';

const PREVIEW_JSON = path.join(path.dirname(config.dbPath), 'chunks_preview.json');

// Pipeline de ingestión

export async function runIngest(docsPath: string = config.docsPath): Promise<void> {
  console.log(`Iniciando la ingestión de documentos...`);
  console.log(`Directorio: ${docsPath}`);
  console.log("");

  const chunks = await processDirectory(docsPath);
  if (chunks.length === 0) {
    console.log("No se encontraron documentos para procesar.");
  }
  console.log(`Total de chunks generados: ${chunks.length}`);
  console.log(`Generando embeddings: ${chunks.length}  chunks...`);
  const texts = chunks.map((chunk) => chunk.content);
  const embeddings = await generateEmbeddings(texts);
  const dimensions = embeddings[0]?.length ?? 0;
  console.log(`Embeddings generados con ${dimensions} dimensiones c/u.`);
  // Pipeline de ingestión - Parte 2
  const preview = chunks.map((chunk, i) => ({
    id: chunk.id,
    content: chunk.content.slice(0, 200) + (chunk.content.length > 200 ? '...' : ''),
    metadata: chunk.metadata,
    embeddingsPreview: (embeddings[i] ?? []).slice(0, 5), // Mostrar solo los primeros 10 valores del embedding
    embeddingDims: embeddings[i]?.length ?? 0,
  }));
  await fs.mkdir(path.dirname(PREVIEW_JSON), { recursive: true });
  await fs.writeFile(PREVIEW_JSON, JSON.stringify(preview, null, 2), 'utf-8');
  console.log(`\nGuardando en vector store SQLite: ${config.dbPath}`);
  const store = new VectorStore(config.dbPath);
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const embedding = embeddings[i];
    if(chunk && embedding) {
      store.insert(chunk, embedding);
    }
  }
  console.log(`Vector store guardado: ${store.size} chunks en ${config.dbPath}.`);
  console.log(`\nTotal: ${chunks.length} chunks procesados y guardados en vector store.`);
  console.log(`\nPreview: ${PREVIEW_JSON}.`);
  console.log(`\nIngestión completa, listo para la búsqueda semántica.`);
}
runIngest().catch((error: Error) => {
  console.error(`Error durante la ingestión:, ${error.message}`);
  process.exit(1);
});