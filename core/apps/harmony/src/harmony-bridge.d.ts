interface CubeRootHarmonyBridge {
  exportPdfChunk(data: string, offset: number, size: number, filename: string): Promise<string>;
  writeClipboardText(text: string): Promise<string>;
  exportFile(text: string, filename: string): Promise<string>;
  bleConnect(deviceId: string, connectionId: string): Promise<string>;
  bleDisconnect(deviceId: string, connectionId: string): Promise<string>;
  bleGetServices(deviceId: string): Promise<string>;
  bleGetMtu(deviceId: string): Promise<string>;
  bleInitialize(): Promise<string>;
  bleRead(deviceId: string, service: string, characteristic: string): Promise<string>;
  bleStartScan(id: string, prefixes: string, services: string): Promise<string>;
  bleStopScan(id: string): Promise<string>;
  bleRequestDevice(names: string, serviceFilter: string, excludedIds: string): Promise<string>;
  bleSubscribe(deviceId: string, service: string, characteristic: string): Promise<string>;
  bleUnsubscribe(deviceId: string, service: string, characteristic: string): Promise<string>;
  bleWrite(deviceId: string, service: string, characteristic: string, value: string): Promise<string>;
  exitApp(): Promise<string>;
  printDocument(title: string): Promise<string>;
  getNetworkStatus(): Promise<string>;
  checkStoreUpdate(): Promise<string>;
  wechatLogin(appId: string, state: string): Promise<string>;
  openExternal(url: string): Promise<string>;
  timerRecords(patch: string): Promise<string>;
  secureGet(key: string): Promise<string>;
  secureRemove(key: string): Promise<string>;
  secureSet(key: string, value: string): Promise<string>;
  setBackHandlerReady(ready: string): Promise<string>;
  setMutedPreview(active: string): Promise<string>;
  setKeepScreenOn(enabled: string): Promise<string>;
  syncCodeInput(payload: string): Promise<string>;
  syncSystemAppearance(payload: string): Promise<string>;
  triggerHaptic(kind: string): Promise<string>;
  pushStart(): Promise<string>;
  pushStatus(): Promise<string>;
  pushStop(): Promise<string>;
  readTimerFileChunk(offset: number): Promise<string>;
  takeNotificationOpen(): Promise<string>;
  takeLaunchUrls(): Promise<string>;
}

interface Window {
  cubeRootHarmony?: CubeRootHarmonyBridge;
}
