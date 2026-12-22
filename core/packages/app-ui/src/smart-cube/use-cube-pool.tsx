import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { InstalledAppHost, InstalledAppSmartCube as Cube, InstalledAppSmartCubeOptions as Options } from '../platform';

const FIRST = 'cube-1';
type Slot = { id: string; cube: Cube };

// Each slot owns its transport, reconnect generation and protocol session. Keep
// these mounted outside the popover, including while a different cube is timing.
function ExtraCube({ id, host, options, report }: {
  id: string; host: InstalledAppHost; options: Options;
  report(id: string, cube: Cube | null): void;
}) {
  const cube = host.useSmartCube(options);
  const latest = useRef(cube);
  latest.current = cube;
  const devices = JSON.stringify(cube.availableDevices);
  useLayoutEffect(() => {
    report(id, latest.current);
  }, [id, report, cube.phase, cube.deviceName, cube.model, cube.facelets, cube.lastMove, cube.solved,
    cube.status?.battery, cube.status?.protocol, cube.scanning, devices, cube.macPrompt, cube.error, !!cube.quaternion]);
  useLayoutEffect(() => () => report(id, null), [id, report]);
  return null;
}

export function useCubePool(host: InstalledAppHost, options: (id: string) => Options) {
  const first = host.useSmartCube(options(FIRST));
  const registry = useRef(new Map<string, Cube>());
  registry.current.set(FIRST, first);
  const [ids, setIds] = useState<string[]>([]);
  const next = useRef(2);
  const [selected, select] = useState(FIRST);
  const [adding, setAdding] = useState<string | null>(null);
  const [revision, refresh] = useState(0);
  const report = useCallback((id: string, cube: Cube | null) => {
    if (cube) registry.current.set(id, cube);
    else registry.current.delete(id);
    refresh(n => n + 1);
  }, []);
  const slots: Slot[] = [{ id: FIRST, cube: first }];
  for (const id of ids) {
    const cube = registry.current.get(id);
    if (cube) slots.push({ id, cube });
  }
  const connected = slots.filter(slot => slot.cube.phase === 'connected');
  const pending = slots.find(slot => slot.id === adding);
  const panel = pending ?? connected.find(slot => slot.id === selected) ?? connected[0] ?? slots[0];
  useLayoutEffect(() => {
    if (pending?.cube.phase === 'connected') setAdding(null);
  }, [pending?.cube.phase]);
  function add() {
    if (adding) return;
    const id = 'cube-' + next.current++;
    select(id);
    setAdding(id);
    setIds(previous => [...previous, id]);
  }
  function remove(id: string) {
    if (id !== FIRST) setIds(previous => previous.filter(key => key !== id));
    setAdding(current => current === id ? null : current);
  }
  async function disconnectAll() {
    await Promise.all([...registry.current.values()].map(cube => cube.disconnect()));
    setIds([]);
    select(FIRST);
    setAdding(null);
  }
  return { registry, revision, first, slots, connected, panel, adding, add, select, remove, disconnectAll,
    links: ids.map(id => <ExtraCube key={id} id={id} host={host} options={options(id)} report={report} />) };
}
