export type Percent = number

declare module 'claude-code' {
  interface PluginState {
    'timak-themes': { fill: Percent; preview: Percent; busy: boolean; tools: number }
  }
}
