import { contextBridge } from 'electron'

// Minimal bridge for P0. Storage, keychain and printToPDF calls are added per phase.
contextBridge.exposeInMainWorld('terminus', {
  platform: process.platform,
  versions: {
    electron: process.versions['electron'],
    chrome: process.versions['chrome'],
  },
})
