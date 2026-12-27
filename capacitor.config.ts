import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'app.folioshell.reader',
  appName: 'FolioShell',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
}

export default config
