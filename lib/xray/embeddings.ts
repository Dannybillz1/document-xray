/**
 * Tool-specific: main-thread wrapper around the embedding Web Worker.
 * Holds vectors in memory only — nothing is persisted anywhere.
 */

export type EmbedProgress = {
  /** 0-100 while the model downloads, then batch progress. */
  modelProgress?: number
  done?: number
  total?: number
}

type PendingRequest = {
  resolve: (vectors: number[][]) => void
  reject: (err: Error) => void
  onProgress?: (p: EmbedProgress) => void
}

export class EmbeddingEngine {
  private worker: Worker | null = null
  private nextRequestId = 1
  private pending = new Map<number, PendingRequest>()
  private modelProgressListeners = new Set<(pct: number) => void>()

  private getWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker(
        new URL('./embed.worker.ts', import.meta.url),
        { type: 'module' },
      )
      this.worker.onmessage = (event) => this.handleMessage(event.data)
    }
    return this.worker
  }

  private handleMessage(msg: {
    type: string
    requestId?: number
    vectors?: number[][]
    message?: string
    progress?: number
    done?: number
    total?: number
  }) {
    if (msg.type === 'model-progress' && typeof msg.progress === 'number') {
      for (const listener of this.modelProgressListeners) listener(msg.progress)
      return
    }
    if (msg.requestId === undefined) return
    const pending = this.pending.get(msg.requestId)
    if (!pending) return
    if (msg.type === 'embed-progress') {
      pending.onProgress?.({ done: msg.done, total: msg.total })
    } else if (msg.type === 'embed-result') {
      this.pending.delete(msg.requestId)
      pending.resolve(msg.vectors ?? [])
    } else if (msg.type === 'embed-error') {
      this.pending.delete(msg.requestId)
      pending.reject(new Error(msg.message ?? 'Embedding failed'))
    }
  }

  onModelProgress(listener: (pct: number) => void): () => void {
    this.modelProgressListeners.add(listener)
    return () => this.modelProgressListeners.delete(listener)
  }

  embed(
    texts: string[],
    onProgress?: (p: EmbedProgress) => void,
  ): Promise<number[][]> {
    const requestId = this.nextRequestId++
    return new Promise((resolve, reject) => {
      this.pending.set(requestId, { resolve, reject, onProgress })
      this.getWorker().postMessage({ type: 'embed', requestId, texts })
    })
  }

  /** Terminates the worker and drops all state (session purge). */
  dispose() {
    this.worker?.terminate()
    this.worker = null
    for (const [, pending] of this.pending) {
      pending.reject(new Error('Embedding engine disposed'))
    }
    this.pending.clear()
  }
}
