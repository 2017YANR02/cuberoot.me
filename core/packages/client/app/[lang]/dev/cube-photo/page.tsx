import { CubePhotoTool } from '@/components/cube-photo/CubePhotoTool';
import DevTopbar from '../_shared/DevTopbar';

export default function DevCubePhotoPage() {
  return <div className="dev-photo-page"><CubePhotoTool topbar={<DevTopbar />} /></div>;
}
