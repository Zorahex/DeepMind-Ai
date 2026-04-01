import { CreateWebWorkerMLCEngine } from '@mlc-ai/web-llm';
import { pipeline, env } from '@xenova/transformers';

// Configure transformers to not look for local models and strictly use remote via CDN for browser
env.allowLocalModels = false;
env.useBrowserCache = true;

const EMBEDDING_MODEL = 'Xenova/all-MiniLM-L6-v2';
const CHAT_MODEL = 'Llama-3.2-1B-Instruct-q4f16_1-MLC'; 

class AIService {
  constructor() {
    this.extractor = null;
    this.chatEngine = null;
    this.isInitializingChat = false;
    this.isInitializingExtractor = false;
  }

  async initExtractor(progressCallback) {
    if (this.extractor) return;
    if (this.isInitializingExtractor) return;
    this.isInitializingExtractor = true;

    try {
      this.extractor = await pipeline('feature-extraction', EMBEDDING_MODEL, {
        progress_callback: (info) => {
          if (progressCallback) progressCallback(info);
        }
      });
    } catch (e) {
      console.error("Failed to load embedding model:", e);
    }
    this.isInitializingExtractor = false;
  }

  async getEmbedding(text) {
    if (!this.extractor) await this.initExtractor();
    const result = await this.extractor(text, { pooling: 'mean', normalize: true });
    return result.data;
  }

  async initChatEngine(progressCallback) {
    if (this.chatEngine) return;
    if (this.isInitializingChat) return;
    this.isInitializingChat = true;

    try {
      this.chatEngine = await CreateWebWorkerMLCEngine(
        new Worker(
          new URL('./worker.js', import.meta.url),
          { type: 'module' }
        ),
        CHAT_MODEL,
        {
          initProgressCallback: (progress) => {
            if (progressCallback) progressCallback(progress);
          },
          context_window_size: 1536
        }
      );
    } catch (e) {
      console.error("Failed to init chat engine:", e);
    }
    this.isInitializingChat = false;
  }

  cosineSimilarity(vecA, vecB) {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
    }
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  async findSimilarFacts(query, allFacts, topK = 3) {
    if (allFacts.length === 0) return [];
    
    let queryEmbedding;
    if (Array.isArray(query) || query instanceof Float32Array) {
        queryEmbedding = query;
    } else {
        queryEmbedding = await this.getEmbedding(query);
    }

    const scoredFacts = allFacts.map(fact => {
      const similarity = this.cosineSimilarity(queryEmbedding, fact.embedding);
      return { ...fact, similarity };
    });

    scoredFacts.sort((a, b) => b.similarity - a.similarity);
    // Threshold of 0.3 for minimal similarity
    return scoredFacts.filter(fact => fact.similarity > 0.3).slice(0, topK);
  }

  async chatWithContext(messages, progressCallback) {
     if (!this.chatEngine) throw new Error("Chat engine not initialized");
     
     const reply = await this.chatEngine.chat.completions.create({
         messages,
         stream: true
     });

     let fullMessage = "";
     for await (const chunk of reply) {
       if (chunk.choices[0]?.delta.content) {
          fullMessage += chunk.choices[0].delta.content;
          if (progressCallback) progressCallback(fullMessage);
       }
     }
     return fullMessage;
  }

  async interrupt() {
    if (this.chatEngine) {
      await this.chatEngine.interruptGenerate();
    }
  }
}

export const aiService = new AIService();
