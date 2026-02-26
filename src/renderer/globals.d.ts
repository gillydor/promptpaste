// The preload scripts expose different APIs for each window via contextBridge.
// We declare promptPaste as `any` here so both renderers compile cleanly.
interface Window {
  promptPaste: any;
}
