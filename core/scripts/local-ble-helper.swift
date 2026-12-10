import CoreBluetooth
import Foundation

// Local development CoreBluetooth helper for browsers without a Web Bluetooth chooser.
// Communicates via newline-delimited JSON on stdin/stdout.

private func normalizeUuid(_ uuid: CBUUID) -> String {
  let raw = uuid.uuidString.lowercased()
  if raw.count == 4 { return "0000\(raw)-0000-1000-8000-00805f9b34fb" }
  if raw.count == 8 { return "\(raw)-0000-1000-8000-00805f9b34fb" }
  return raw
}

private func stateName(_ state: CBManagerState) -> String {
  switch state {
  case .poweredOn: return "poweredOn"
  case .poweredOff: return "poweredOff"
  case .unauthorized: return "unauthorized"
  case .unsupported: return "unsupported"
  case .resetting: return "resetting"
  case .unknown: return "unknown"
  @unknown default: return "unknown"
  }
}

private let outputLock = NSLock()

private func emit(_ payload: [String: Any]) {
  guard let data = try? JSONSerialization.data(withJSONObject: payload, options: []),
        let line = String(data: data, encoding: .utf8) else { return }
  outputLock.lock()
  defer { outputLock.unlock() }
  if let bytes = (line + "\n").data(using: .utf8) {
    FileHandle.standardOutput.write(bytes)
  }
}

private func replyOk(_ id: Int, _ value: Any? = nil) {
  var msg: [String: Any] = ["id": id, "ok": true]
  if let value { msg["value"] = value }
  emit(msg)
}

private func replyErr(_ id: Int, _ error: String) {
  emit(["id": id, "ok": false, "error": error])
}

private struct DiscoveredRecord {
  let peripheral: CBPeripheral
  var name: String
  var rssi: Int?
  var macAddress: String?
  var manufacturerData: [UInt16: [Int]]
  var advertisedServices: Set<String>
  var lastEmit: TimeInterval
}

private final class ActiveConnection {
  let id: String
  let peripheral: CBPeripheral
  var connectId: Int?
  var connectTimeout: DispatchWorkItem?
  var pendingServiceCount = 0
  var characteristics: [String: CBCharacteristic] = [:]
  var pendingReads: [String: [Int]] = [:]
  var pendingWrites: [String: [Int]] = [:]
  var pendingSubscribes: [String: [Int]] = [:]
  var disconnectIds: [Int] = []

  init(id: String, peripheral: CBPeripheral) {
    self.id = id
    self.peripheral = peripheral
  }

  func cancelConnectTimeout() {
    connectTimeout?.cancel()
    connectTimeout = nil
  }

  func failAllPending(_ message: String) {
    cancelConnectTimeout()
    if let cid = connectId {
      connectId = nil
      replyErr(cid, message)
    }
    for (_, ids) in pendingReads { for id in ids { replyErr(id, message) } }
    pendingReads.removeAll()
    for (_, ids) in pendingWrites { for id in ids { replyErr(id, message) } }
    pendingWrites.removeAll()
    for (_, ids) in pendingSubscribes { for id in ids { replyErr(id, message) } }
    pendingSubscribes.removeAll()
  }
}

private final class BleBridge: NSObject, CBCentralManagerDelegate, CBPeripheralDelegate {
  let queue = DispatchQueue(label: "me.cuberoot.local-ble-bridge")
  private var central: CBCentralManager!
  private var readyWaiters: [() -> Void] = []
  private var scanning = false
  private var scanAcceptAll = false
  private var scanNamePrefixes: [String] = []
  private var scanServices: Set<String> = []
  private var discovered: [String: DiscoveredRecord] = [:]
  private var connections: [String: ActiveConnection] = [:]
  private var pendingReconnects: [String: (id: Int, peripheral: CBPeripheral)] = [:]

  override init() {
    super.init()
    self.central = CBCentralManager(
      delegate: self,
      queue: queue,
      options: [CBCentralManagerOptionShowPowerAlertKey: false]
    )
  }

  private func waitUntilKnownState(_ body: @escaping () -> Void) {
    if central.state != .unknown && central.state != .resetting {
      body()
      return
    }
    readyWaiters.append(body)
  }

  private func lookupMacAddress(_ peripheral: CBPeripheral) -> String? {
    autoreleasepool {
      let selector = NSSelectorFromString("retrieveAddressForPeripheral:")
      guard central.state == .poweredOn,
            central.responds(to: selector),
            let result = central.perform(selector, with: peripheral)?.takeUnretainedValue() as? Data,
            result.count == 6 else {
        return nil
      }
      let bytes = [UInt8](result)
      if bytes.allSatisfy({ $0 == 0 }) || bytes.allSatisfy({ $0 == 255 }) { return nil }
      return bytes.map { String(format: "%02x", $0) }.joined(separator: ":")
    }
  }

  private func matchesScanFilter(name: String, services: Set<String>) -> Bool {
    if scanAcceptAll {
      return !name.isEmpty
    }
    let lower = name.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
    if !lower.isEmpty && scanNamePrefixes.contains(where: { lower.hasPrefix($0) }) {
      return true
    }
    if !scanServices.isEmpty && !scanServices.isDisjoint(with: services) {
      return true
    }
    return false
  }

  func handleCommand(_ json: [String: Any]) {
    guard let id = json["id"] as? Int, let op = json["op"] as? String else { return }
    queue.async { [weak self] in
      self?.dispatchCommand(id: id, op: op, json: json)
    }
  }

  func shutdown() {
    queue.sync {
      if scanning {
        central.stopScan()
        scanning = false
      }
      for (_, conn) in connections {
        central.cancelPeripheralConnection(conn.peripheral)
      }
      connections.removeAll()
    }
  }

  private func dispatchCommand(id: Int, op: String, json: [String: Any]) {
    switch op {
    case "status":
      waitUntilKnownState { [weak self] in
        guard let self else { return }
        replyOk(id, ["state": stateName(self.central.state)])
      }

    case "scanStart":
      waitUntilKnownState { [weak self] in
        guard let self else { return }
        guard self.central.state == .poweredOn else {
          replyErr(id, "Bluetooth adapter is \(stateName(self.central.state))")
          return
        }
        if self.scanning {
          self.central.stopScan()
        }
        self.scanAcceptAll = (json["acceptAllDevices"] as? Bool) == true
        self.scanNamePrefixes = ((json["namePrefixes"] as? [String]) ?? [])
          .map { $0.trimmingCharacters(in: .whitespacesAndNewlines).lowercased() }
          .filter { !$0.isEmpty }
        self.scanServices = Set(((json["services"] as? [String]) ?? []).map { $0.lowercased() })
        self.scanning = true
        // Reset emit timestamps so only actively advertising peripherals appear in this scan.
        for deviceId in self.discovered.keys {
          self.discovered[deviceId]?.lastEmit = 0
        }
        self.central.scanForPeripherals(
          withServices: nil,
          options: [CBCentralManagerScanOptionAllowDuplicatesKey: true]
        )
        replyOk(id, ["scanning": true])
      }

    case "scanStop":
      if scanning {
        central.stopScan()
        scanning = false
      }
      replyOk(id, ["scanning": false])

    case "connect":
      guard let deviceId = json["deviceId"] as? String else {
        replyErr(id, "Missing deviceId")
        return
      }
      waitUntilKnownState { [weak self] in
        guard let self else { return }
        guard self.central.state == .poweredOn else {
          replyErr(id, "Bluetooth adapter is \(stateName(self.central.state))")
          return
        }
        let peripheral: CBPeripheral?
        if let record = self.discovered[deviceId] {
          peripheral = record.peripheral
        } else if let uuid = UUID(uuidString: deviceId) {
          peripheral = self.central.retrievePeripherals(withIdentifiers: [uuid]).first
        } else {
          peripheral = nil
        }
        guard let target = peripheral else {
          replyErr(id, "Bluetooth device not found")
          return
        }
        if self.scanning {
          self.central.stopScan()
          self.scanning = false
        }
        if let existing = self.connections[deviceId] {
          existing.failAllPending("Reconnecting Bluetooth device")
          if existing.peripheral.state != .disconnected {
            self.pendingReconnects[deviceId] = (id: id, peripheral: target)
            self.central.cancelPeripheralConnection(existing.peripheral)
            return
          }
          self.connections.removeValue(forKey: deviceId)
        }
        self.beginConnect(id: id, deviceId: deviceId, target: target)
      }

    case "disconnect":
      guard let deviceId = json["deviceId"] as? String else {
        replyErr(id, "Missing deviceId")
        return
      }
      if let queued = pendingReconnects.removeValue(forKey: deviceId) {
        replyErr(queued.id, "Bluetooth disconnected")
      }
      guard let conn = connections[deviceId] else {
        replyOk(id)
        return
      }
      conn.failAllPending("Bluetooth disconnected")
      conn.disconnectIds.append(id)
      central.cancelPeripheralConnection(conn.peripheral)
      // If peripheral was already disconnected, CoreBluetooth won't fire didDisconnect.
      if conn.peripheral.state == .disconnected {
        connections.removeValue(forKey: deviceId)
        for did in conn.disconnectIds { replyOk(did) }
        conn.disconnectIds.removeAll()
      }

    case "read":
      guard let deviceId = json["deviceId"] as? String,
            let service = (json["service"] as? String)?.lowercased(),
            let characteristic = (json["characteristic"] as? String)?.lowercased() else {
        replyErr(id, "Invalid read arguments")
        return
      }
      guard let conn = connections[deviceId] else {
        replyErr(id, "Bluetooth device not connected")
        return
      }
      let key = "\(service)/\(characteristic)"
      guard let ch = conn.characteristics[key] else {
        replyErr(id, "Bluetooth characteristic unavailable")
        return
      }
      conn.pendingReads[key, default: []].append(id)
      conn.peripheral.readValue(for: ch)

    case "write":
      guard let deviceId = json["deviceId"] as? String,
            let service = (json["service"] as? String)?.lowercased(),
            let characteristic = (json["characteristic"] as? String)?.lowercased(),
            let bytes = json["bytes"] as? [Int] else {
        replyErr(id, "Invalid write arguments")
        return
      }
      guard let conn = connections[deviceId] else {
        replyErr(id, "Bluetooth device not connected")
        return
      }
      let key = "\(service)/\(characteristic)"
      guard let ch = conn.characteristics[key] else {
        replyErr(id, "Bluetooth characteristic unavailable")
        return
      }
      let data = Data(bytes.map { UInt8(clamping: $0) })
      let withResponse = ch.properties.contains(.write)
      if withResponse {
        conn.pendingWrites[key, default: []].append(id)
        conn.peripheral.writeValue(data, for: ch, type: .withResponse)
      } else {
        conn.peripheral.writeValue(data, for: ch, type: .withoutResponse)
        replyOk(id)
      }

    case "subscribe", "unsubscribe":
      guard let deviceId = json["deviceId"] as? String,
            let service = (json["service"] as? String)?.lowercased(),
            let characteristic = (json["characteristic"] as? String)?.lowercased() else {
        replyErr(id, "Invalid subscription arguments")
        return
      }
      guard let conn = connections[deviceId] else {
        replyErr(id, "Bluetooth device not connected")
        return
      }
      let key = "\(service)/\(characteristic)"
      guard let ch = conn.characteristics[key] else {
        replyErr(id, "Bluetooth characteristic unavailable")
        return
      }
      let enable = (op == "subscribe")
      if ch.isNotifying == enable {
        replyOk(id)
        return
      }
      conn.pendingSubscribes[key, default: []].append(id)
      conn.peripheral.setNotifyValue(enable, for: ch)

    default:
      replyErr(id, "Unsupported operation: \(op)")
    }
  }

  private func beginConnect(id: Int, deviceId: String, target: CBPeripheral) {
    let conn = ActiveConnection(id: deviceId, peripheral: target)
    conn.connectId = id
    target.delegate = self
    connections[deviceId] = conn
    let timeoutWork = DispatchWorkItem { [weak self, weak conn] in
      guard let self, let conn, self.connections[deviceId] === conn, conn.connectId != nil else { return }
      conn.failAllPending("Bluetooth connection timed out")
      self.central.cancelPeripheralConnection(conn.peripheral)
      if conn.peripheral.state == .disconnected {
        self.connections.removeValue(forKey: deviceId)
      }
    }
    conn.connectTimeout = timeoutWork
    queue.asyncAfter(deadline: .now() + 12.0, execute: timeoutWork)
    central.connect(target, options: nil)
  }

  private func emitDevice(deviceId: String, record: DiscoveredRecord) {
    let mfg: [[Any]] = record.manufacturerData.map { (cic, bytes) in [Int(cic), bytes] }
    var payload: [String: Any] = [
      "event": "device",
      "id": deviceId,
      "name": record.name,
      "manufacturerData": mfg,
      "services": Array(record.advertisedServices),
    ]
    if let rssi = record.rssi { payload["rssi"] = rssi }
    if let mac = record.macAddress { payload["macAddress"] = mac }
    emit(payload)
  }

  // MARK: - CBCentralManagerDelegate

  func centralManagerDidUpdateState(_ central: CBCentralManager) {
    emit(["event": "state", "state": stateName(central.state)])
    if central.state != .unknown && central.state != .resetting {
      let waiters = readyWaiters
      readyWaiters.removeAll()
      for waiter in waiters { waiter() }
    }
    if central.state == .poweredOff {
      scanning = false
      for (deviceId, conn) in connections {
        conn.failAllPending("Bluetooth powered off")
        emit(["event": "disconnected", "deviceId": deviceId])
      }
      connections.removeAll()
    }
  }

  func centralManager(
    _ central: CBCentralManager,
    didDiscover peripheral: CBPeripheral,
    advertisementData: [String: Any],
    rssi RSSI: NSNumber
  ) {
    let deviceId = peripheral.identifier.uuidString
    let advName = (advertisementData[CBAdvertisementDataLocalNameKey] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines)
    let periphName = peripheral.name?.trimmingCharacters(in: .whitespacesAndNewlines)
    let name = (advName?.isEmpty == false ? advName : nil)
      ?? (periphName?.isEmpty == false ? periphName : nil)
      ?? discovered[deviceId]?.name
      ?? ""

    var services = discovered[deviceId]?.advertisedServices ?? []
    if let uuids = advertisementData[CBAdvertisementDataServiceUUIDsKey] as? [CBUUID] {
      for u in uuids { services.insert(normalizeUuid(u)) }
    }
    if let overflow = advertisementData[CBAdvertisementDataOverflowServiceUUIDsKey] as? [CBUUID] {
      for u in overflow { services.insert(normalizeUuid(u)) }
    }

    var mfg = discovered[deviceId]?.manufacturerData ?? [:]
    var mfgChanged = false
    if let data = advertisementData[CBAdvertisementDataManufacturerDataKey] as? Data, data.count >= 2 {
      let cic = UInt16(data[0]) | (UInt16(data[1]) << 8)
      let payload = data.dropFirst(2).map { Int($0) }
      if mfg[cic] != payload {
        mfg[cic] = payload
        mfgChanged = true
      }
    }

    let rssiInt = RSSI.intValue
    let validRssi: Int? = (rssiInt == 127) ? discovered[deviceId]?.rssi : rssiInt
    let mac = discovered[deviceId]?.macAddress ?? lookupMacAddress(peripheral)
    let prev = discovered[deviceId]
    let now = Date().timeIntervalSince1970
    let meaningfulChange = prev == nil
      || prev?.name != name
      || prev?.macAddress != mac
      || mfgChanged
      || (now - (prev?.lastEmit ?? 0) >= 0.8)

    var record = DiscoveredRecord(
      peripheral: peripheral,
      name: name,
      rssi: validRssi,
      macAddress: mac,
      manufacturerData: mfg,
      advertisedServices: services,
      lastEmit: prev?.lastEmit ?? 0
    )
    if scanning && meaningfulChange && matchesScanFilter(name: name, services: services) {
      record.lastEmit = now
      discovered[deviceId] = record
      emitDevice(deviceId: deviceId, record: record)
    } else {
      discovered[deviceId] = record
    }
  }

  func centralManager(_ central: CBCentralManager, didConnect peripheral: CBPeripheral) {
    let deviceId = peripheral.identifier.uuidString
    guard connections[deviceId] != nil else { return }
    peripheral.discoverServices(nil)
  }

  func centralManager(_ central: CBCentralManager, didFailToConnect peripheral: CBPeripheral, error: Error?) {
    let deviceId = peripheral.identifier.uuidString
    guard let conn = connections.removeValue(forKey: deviceId) else { return }
    conn.failAllPending(error?.localizedDescription ?? "Failed to connect Bluetooth device")
  }

  func centralManager(_ central: CBCentralManager, didDisconnectPeripheral peripheral: CBPeripheral, error: Error?) {
    let deviceId = peripheral.identifier.uuidString
    guard let conn = connections.removeValue(forKey: deviceId) else {
      if let queued = pendingReconnects.removeValue(forKey: deviceId) {
        beginConnect(id: queued.id, deviceId: deviceId, target: queued.peripheral)
      }
      return
    }
    let intentional = !conn.disconnectIds.isEmpty
    for did in conn.disconnectIds { replyOk(did) }
    conn.disconnectIds.removeAll()
    conn.failAllPending(error?.localizedDescription ?? "Bluetooth disconnected")
    if let queued = pendingReconnects.removeValue(forKey: deviceId) {
      beginConnect(id: queued.id, deviceId: deviceId, target: queued.peripheral)
      return
    }
    if !intentional {
      emit(["event": "disconnected", "deviceId": deviceId])
    }
  }

  // MARK: - CBPeripheralDelegate

  func peripheral(_ peripheral: CBPeripheral, didDiscoverServices error: Error?) {
    let deviceId = peripheral.identifier.uuidString
    guard let conn = connections[deviceId] else { return }
    if let error {
      conn.failAllPending(error.localizedDescription)
      return
    }
    let services = peripheral.services ?? []
    if services.isEmpty {
      finishConnect(conn)
      return
    }
    conn.pendingServiceCount = services.count
    for service in services {
      peripheral.discoverCharacteristics(nil, for: service)
    }
  }

  func peripheral(_ peripheral: CBPeripheral, didDiscoverCharacteristicsFor service: CBService, error: Error?) {
    let deviceId = peripheral.identifier.uuidString
    guard let conn = connections[deviceId] else { return }
    let serviceUuid = normalizeUuid(service.uuid)
    if error == nil, let chars = service.characteristics {
      for ch in chars {
        let charUuid = normalizeUuid(ch.uuid)
        conn.characteristics["\(serviceUuid)/\(charUuid)"] = ch
      }
    }
    conn.pendingServiceCount -= 1
    if conn.pendingServiceCount <= 0 {
      finishConnect(conn)
    }
  }

  private func finishConnect(_ conn: ActiveConnection) {
    conn.cancelConnectTimeout()
    guard let cid = conn.connectId else { return }
    conn.connectId = nil
    let services: [[String: Any]] = (conn.peripheral.services ?? []).map { service in
      let sUuid = normalizeUuid(service.uuid)
      let chars: [[String: Any]] = (service.characteristics ?? []).map { ch in
        let props = ch.properties
        return [
          "uuid": normalizeUuid(ch.uuid),
          "properties": [
            "read": props.contains(.read),
            "write": props.contains(.write),
            "writeWithoutResponse": props.contains(.writeWithoutResponse),
            "notify": props.contains(.notify),
            "indicate": props.contains(.indicate),
          ],
        ]
      }
      return ["uuid": sUuid, "characteristics": chars]
    }
    var result: [String: Any] = ["services": services]
    if let mac = discovered[conn.id]?.macAddress ?? lookupMacAddress(conn.peripheral) {
      result["macAddress"] = mac
    }
    replyOk(cid, result)
  }

  func peripheral(_ peripheral: CBPeripheral, didUpdateValueFor characteristic: CBCharacteristic, error: Error?) {
    let deviceId = peripheral.identifier.uuidString
    guard let conn = connections[deviceId], let service = characteristic.service else { return }
    let sUuid = normalizeUuid(service.uuid)
    let cUuid = normalizeUuid(characteristic.uuid)
    let key = "\(sUuid)/\(cUuid)"

    if var reads = conn.pendingReads[key], !reads.isEmpty {
      let rid = reads.removeFirst()
      if reads.isEmpty { conn.pendingReads.removeValue(forKey: key) } else { conn.pendingReads[key] = reads }
      if let error {
        replyErr(rid, error.localizedDescription)
      } else {
        let bytes = (characteristic.value ?? Data()).map { Int($0) }
        replyOk(rid, bytes)
      }
      return
    }

    guard error == nil, let value = characteristic.value else { return }
    emit([
      "event": "value",
      "deviceId": deviceId,
      "service": sUuid,
      "characteristic": cUuid,
      "bytes": value.map { Int($0) },
    ])
  }

  func peripheral(_ peripheral: CBPeripheral, didWriteValueFor characteristic: CBCharacteristic, error: Error?) {
    let deviceId = peripheral.identifier.uuidString
    guard let conn = connections[deviceId], let service = characteristic.service else { return }
    let key = "\(normalizeUuid(service.uuid))/\(normalizeUuid(characteristic.uuid))"
    guard var writes = conn.pendingWrites[key], !writes.isEmpty else { return }
    let wid = writes.removeFirst()
    if writes.isEmpty { conn.pendingWrites.removeValue(forKey: key) } else { conn.pendingWrites[key] = writes }
    if let error {
      replyErr(wid, error.localizedDescription)
    } else {
      replyOk(wid)
    }
  }

  func peripheral(_ peripheral: CBPeripheral, didUpdateNotificationStateFor characteristic: CBCharacteristic, error: Error?) {
    let deviceId = peripheral.identifier.uuidString
    guard let conn = connections[deviceId], let service = characteristic.service else { return }
    let key = "\(normalizeUuid(service.uuid))/\(normalizeUuid(characteristic.uuid))"
    guard var subs = conn.pendingSubscribes[key], !subs.isEmpty else { return }
    let sid = subs.removeFirst()
    if subs.isEmpty { conn.pendingSubscribes.removeValue(forKey: key) } else { conn.pendingSubscribes[key] = subs }
    if let error {
      replyErr(sid, error.localizedDescription)
    } else {
      replyOk(sid)
    }
  }
}

private let bridge = BleBridge()

// Read JSON-line commands from stdin on a dedicated thread; exit cleanly on EOF.
DispatchQueue.global(qos: .userInitiated).async {
  while let line = readLine(strippingNewline: true) {
    guard !line.isEmpty,
          let data = line.data(using: .utf8),
          let obj = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] else {
      continue
    }
    bridge.handleCommand(obj)
  }
  bridge.shutdown()
  exit(0)
}

dispatchMain()
