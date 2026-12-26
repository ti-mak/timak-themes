export type Percent = number

/** The figures the Timak Sakura usage band shows. A limit is absent until a reply has reported it. */
export type Usage = { context: Percent; five?: Percent; fiveResetsAt?: string; week?: Percent; weekResetsAt?: string; usd?: number }

declare module 'claude-code' {
  interface PluginState {
    'timak-themes': { fill: Percent; preview: Percent; busy: boolean; tools: number; look: string; usage: Usage; pictured: string[]; standard: string; own: string; isPicking: boolean }
  }
}
