/**
 * Tool-specific: Web Worker that runs the sentence-transformer entirely
 * in-browser via transformers.js. No text ever reaches a server for embedding.
 */
import { pipeline, type FeatureExtractionPipeline } from '@huggingface/transformers'

const MODEL_ID = 'Xenova/all-MiniLM-L6-v2'

let extractorPromise: Promise<FeatureExtractionPipeline> | null = null

function getExtractor(): Promise<FeatureExtractionPipeline> {
  if (!extractorPromise) {
    extractorPromise = pipeline('feature-extraction', MODEL_ID, {
      dtype: 'q8',
      progress_callback: (progress) => {
        if (progress.status === 'progress' && 'progress' in progress) {
          self.postMessage({
            type: 'model-progress',
            progress: Math.round(progress.progress ?? 0),
          })
        }
      },
    })
  }
  return extractorPromise
}

type EmbedRequest = {
  type: 'embed'
  requestId: number
  texts: string[]
}

self.onmessage = async (event: MessageEvent<EmbedRequest>) => {
  const { type, requestId, texts } = event.data
  if (type !== 'embed') return
  try {
    const extractor = await getExtractor()
    const vectors: number[][] = []
    const BATCH_SIZE = 8
    for (let i = 0; i < texts.length; i += BATCH_SIZE) {
      const batch = texts.slice(i, i + BATCH_SIZE)
      const output = await extractor(batch, {
        pooling: 'mean',
        normalize: true,
      })
      const [rows, dims] = output.dims.length === 2 ? output.dims : [1, output.dims[0]]
      const flat = output.data as Float32Array
      for (let row = 0; row < rows; row++) {
        vectors.push(Array.from(flat.slice(row * dims, (row + 1) * dims)))
      }
      self.postMessage({
        type: 'embed-progress',
        requestId,
        done: Math.min(i + BATCH_SIZE, texts.length),
        total: texts.length,
      })
    }
    self.postMessage({ type: 'embed-result', requestId, vectors })
  } catch (err) {
    self.postMessage({
      type: 'embed-error',
      requestId,
      message: err instanceof Error ? err.message : 'Embedding failed',
    })
  }
}
