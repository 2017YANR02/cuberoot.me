import { useLayoutEffect, useState, type ComponentProps } from 'react';
import { LiveSmartCubeAnchor, type LiveSmartCubeAnchorSnapshot } from '@cuberoot/shared/smart-cube/anchor';
import LiveCubeState from '@cuberoot/timer-ui/LiveCubeState';
import { solveMobileSmartCubeAnchor } from './fixup';

type Props = Omit<ComponentProps<typeof LiveCubeState>, 'moves' | 'algAnchored' | 'liveSource'> & {
  id: string;
  anchors: Map<string, LiveSmartCubeAnchor>;
};

export function TrainingPreview({ id, anchors, ...props }: Props) {
  const [snapshot, setSnapshot] = useState<LiveSmartCubeAnchorSnapshot>({ moves: [], algAnchored: false });
  const [anchor] = useState(() => new LiveSmartCubeAnchor({ solve: solveMobileSmartCubeAnchor, onChange: setSnapshot }));
  useLayoutEffect(() => {
    anchors.set(id, anchor);
    anchor.setConnection(id);
    return () => { anchors.delete(id); anchor.setConnection(null); };
  }, [anchor, anchors, id]);
  useLayoutEffect(() => { anchor.observeFacelets(props.facelets); }, [anchor, props.facelets]);
  return <LiveCubeState {...props} {...snapshot} liveSource={anchor} />;
}
