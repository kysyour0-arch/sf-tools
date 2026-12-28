import { createSfiPlayerModel, summarizeSfiPlayer } from './sf-intelligence-player'

declare global {
  interface Window {
    SFIntelligenceBridge?: {
      version: 1
      createPlayerModel: typeof createSfiPlayerModel
      summarizePlayer: typeof summarizeSfiPlayer
    }
  }
}

/**
 * Public, read-only bridge consumed by the S&F Intelligence host.
 * It deliberately does not expose Endpoint credentials or SFTools storage.
 */
if (typeof window !== 'undefined') {
  window.SFIntelligenceBridge = Object.freeze({
    version: 1 as const,
    createPlayerModel: createSfiPlayerModel,
    summarizePlayer: summarizeSfiPlayer
  })
}
