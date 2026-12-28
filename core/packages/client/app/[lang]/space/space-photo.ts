export function saveSpaceFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Copy the finished WebGL frame before the browser discards its drawing
// buffer. No camera permission, server, persistent buffer or UI overlays.
export function spacePhoto(frame: HTMLCanvasElement, includeMapCredit = true) {
  const image = document.createElement('canvas');
  const { width, height } = frame;
  image.width = width;
  image.height = height;
  const c = image.getContext('2d');
  if (!c || !width || !height) throw new Error('No frame');
  c.drawImage(frame, 0, 0);
  if (includeMapCredit) {
    const size = Math.max(11, Math.round(height / 82));
    c.font = size+'px system-ui, sans-serif';
    c.textAlign = 'right';
    c.shadowColor = '#000';
    c.shadowBlur = size*.25;
    c.shadowOffsetY = 1;
    c.fillStyle = 'rgba(255,255,255,.87)';
    c.fillText('© OpenStreetMap contributors', width-size, height-size);
  }
  return new Promise<Blob>((resolve,reject) => {
    image.toBlob(data => data ? resolve(data) : reject(new Error('PNG encoding failed')), 'image/png');
  });
}
