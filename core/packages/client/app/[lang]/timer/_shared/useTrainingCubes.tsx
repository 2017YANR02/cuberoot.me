import { createContext, type ReactNode, useContext, useCallback, useLayoutEffect, useRef, useState } from 'react';
import {
  createTrainingCubeLink, pickerOptions, requestBluetoothDevice, useBluetoothCube,
  type BluetoothCubeHandle,
} from '@/lib/bluetooth';
import { trainingCubeStatusLabel, type TrainingCubeStatus } from '../_lib/training-cube-status';
import '@cuberoot/timer-ui/training-cubes';
import { tr } from '@/i18n/tr';

type CubeOptions = NonNullable<Parameters<typeof useBluetoothCube>[0]>;
export const FIRST_TRAINING_CUBE = 'cube-1';

function createScope() {
  return {
    links: new Map<string, ReturnType<typeof createTrainingCubeLink>>(),
    known: new Map<string, { deviceId: string; deviceName: string }>(),
    ids: ['cube-2'], next: 3,
  };
}
const CubeScope = createContext<ReturnType<typeof createScope> | null>(null);

export function TrainingCubeScope({ children }: { children: ReactNode }) {
  const [scope] = useState(createScope);
  useLayoutEffect(() => () => {
    for (const link of scope.links.values()) link.disconnect();
  }, [scope]);
  return <CubeScope.Provider value={scope}>{children}</CubeScope.Provider>;
}

function CubeConnection({ id, options, report }: {
  id: string;
  options: CubeOptions;
  report(id: string, handle: BluetoothCubeHandle | null): void;
}) {
  const scope = useContext(CubeScope);
  const [trainingLink] = useState(() => {
    if (!scope) return;
    const link = scope.links.get(id) ?? createTrainingCubeLink();
    scope.links.set(id, link);
    return link;
  });
  const handle = useBluetoothCube({ ...options, trainingLink });
  const latest = useRef(handle);
  latest.current = handle;
  // Notify the parent only when its render snapshot needs to change.
  useLayoutEffect(() => {
    report(id, latest.current);
  }, [id, report, handle.status, handle.facelets, handle.lastMove, handle.lastMoveMetadata,
    handle.solved, handle.hijacked, handle.advertisementDiagnostic]);
  useLayoutEffect(() => () => report(id, null), [id, report]);
  return null;
}

/** Existing single-cube transport per slot; no fixed limit or dynamic hook calls. */
export function useTrainingCubes(optionsFor: (id: string) => CubeOptions) {
  const first = useBluetoothCube({ ...optionsFor(FIRST_TRAINING_CUBE), shareConnection: true });
  const shared = useContext(CubeScope);
  const [scope] = useState(() => shared ?? createScope());
  const [extraIds, setExtraIds] = useState(scope.ids);
  useLayoutEffect(() => { scope.ids = extraIds; }, [scope, extraIds]);
  const [extras, setExtras] = useState<Record<string, BluetoothCubeHandle>>({});
  // Controllers read this registry in layout effects; `handles` below is a
  // render snapshot and can lag a child connection's latest move by one render.
  const handlesRef = useRef(new Map<string, BluetoothCubeHandle>());
  const knownDevicesRef = useRef(scope.known);
  handlesRef.current.set(FIRST_TRAINING_CUBE, first);
  if (first.status.deviceId) knownDevicesRef.current.set(FIRST_TRAINING_CUBE,
    { deviceId: first.status.deviceId, deviceName: first.status.deviceName });
  const connectingRef = useRef<string | null>(null);
  const generationRef = useRef(0);
  useLayoutEffect(() => () => { generationRef.current++; }, []);
  const [connecting, setConnecting] = useState(false);
  const report = useCallback((id: string, handle: BluetoothCubeHandle | null) => {
    if (handle?.status.deviceId) knownDevicesRef.current.set(id,
      { deviceId: handle.status.deviceId, deviceName: handle.status.deviceName });
    if (!handle && !shared) knownDevicesRef.current.delete(id);
    if (handle) handlesRef.current.set(id, handle);
    else handlesRef.current.delete(id);
    setExtras(previous => {
      if (previous[id] === handle || (!handle && !previous[id])) return previous;
      const next = { ...previous };
      if (handle) next[id] = handle;
      else delete next[id];
      return next;
    });
  }, [shared]);
  const connectSlot = useCallback(async (id: string) => {
    if (connectingRef.current) return;
    if (!handlesRef.current.has(id)) return;
    const generation = ++generationRef.current;
    connectingRef.current = id;
    setConnecting(true);
    try {
      const device = await requestBluetoothDevice(nameOnly => pickerOptions(false, nameOnly));
      if (!device || generation !== generationRef.current) return;
      const knownId = [...knownDevicesRef.current].find(([, cube]) => cube.deviceId === device.id)?.[0];
      if (knownId && handlesRef.current.get(knownId)?.status.connected) {
        throw new Error(tr({ zh: '这颗智能魔方已在连接列表中', en: 'This smart cube is already in the connection list' }));
      }
      // Disconnected devices disappear from the UI. Choosing one again uses
      // its original transport slot so an interrupted solve can still resume.
      const targetId = knownId ?? id;
      const handle = handlesRef.current.get(targetId);
      if (!handle) return;
      connectingRef.current = targetId;
      await handle.connectDevice(device);
      if (generation !== generationRef.current) { handle.disconnect(); return; }
      const spareId = `cube-${scope.next++}`;
      setExtraIds(previous => previous.at(-1) === targetId ? [...previous, spareId] : previous);
    } finally {
      if (generation === generationRef.current) {
        connectingRef.current = null;
        setConnecting(false);
      }
    }
  }, [scope]);
  const connectNext = useCallback(async () => {
    // The spare component is mounted before the click, preserving the chooser gesture.
    const slot = [...handlesRef.current].find(([id, cube]) => id !== FIRST_TRAINING_CUBE
      && !cube.status.connected && !knownDevicesRef.current.has(id));
    if (slot) await connectSlot(slot[0]);
  }, [connectSlot]);
  const cancelConnect = useCallback(() => {
    generationRef.current++;
    if (connectingRef.current) handlesRef.current.get(connectingRef.current)?.disconnect();
    connectingRef.current = null;
    setConnecting(false);
  }, []);
  const disconnectExtras = useCallback(() => {
    cancelConnect();
    for (const [id, handle] of handlesRef.current) if (id !== FIRST_TRAINING_CUBE) handle.disconnect();
    scope.links.clear();
    scope.known.clear();
    setExtraIds([`cube-${scope.next++}`]);
  }, [cancelConnect, scope]);
  const handles = [{ id: FIRST_TRAINING_CUBE, cube: first }, ...extraIds.flatMap(id => extras[id]
    ? [{ id, cube: extras[id] }] : [])].map(entry => ({
      ...entry,
      deviceId: entry.cube.status.deviceId ?? knownDevicesRef.current.get(entry.id)?.deviceId,
      deviceName: entry.cube.status.deviceName || knownDevicesRef.current.get(entry.id)?.deviceName || '',
    }));
  return {
    first, handles, connectedHandles: handles.filter(({ cube }) => cube.status.connected),
    handlesRef, connecting, connectNext, connectSlot, cancelConnect, disconnectExtras,
    connections: extraIds.map(id => <CubeConnection key={id} id={id} options={optionsFor(id)} report={report} />),
  };
}

/** Both timer surfaces use the same connected list, battery readings and add action. */
export function trainingCubePanelProps(
  pool: ReturnType<typeof useTrainingCubes>,
  eligible: boolean,
  selectedConnectionId: string,
  onSelectConnection: (id: string) => void,
  displayStatus: (id: string, connected: boolean) => TrainingCubeStatus,
) {
  const listed = eligible && pool.connectedHandles.length > 0;
  return {
    closeOnDisconnect: false,
    connections: listed ? pool.connectedHandles.map(({ id, cube, deviceName }) => {
      const status = displayStatus(id, cube.status.connected);
      return { id, name: deviceName, battery: cube.status.battery, status, statusLabel: tr(trainingCubeStatusLabel(status)) };
    }) : undefined,
    selectedConnectionId, onSelectConnection,
    onConnectNext: listed ? pool.connectNext : undefined,
    connectingNext: pool.connecting,
  };
}
