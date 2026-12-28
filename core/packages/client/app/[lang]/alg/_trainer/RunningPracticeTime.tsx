'use client';

import { useEffect, useState } from 'react';

// Only the running readout subscribes to frames. The parent owns start/stop
// timestamps and records the final time independently of the display cadence.
export default function RunningPracticeTime({ read }: { read: () => string }) {
  const [text, setText] = useState(read);
  useEffect(() => {
    let frame = requestAnimationFrame(tick);
    function tick() {
      setText(read());
      frame = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(frame);
  }, [read]);
  return <>{text}</>;
}
