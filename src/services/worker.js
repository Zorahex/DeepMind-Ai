import { WebWorkerMLCEngineHandler } from '@mlc-ai/web-llm';

try {
  const handler = new WebWorkerMLCEngineHandler();
  self.onmessage = (msg) => {
    handler.onmessage(msg);
  };
} catch(e) {
  console.error("Worker generic error:", e);
}
