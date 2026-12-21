'use client';

/**
 * MembershipBadge — CubeRoot 会员标记(小药丸)。
 * 用在选手名旁 / 个人页 / 致谢墙等处标识会员;lifetime 显示「永久会员」。
 */
import { MembershipBadge as Badge } from '@cuberoot/app-ui/account-forms';
import { useT } from '@/hooks/useT';

interface Props {
  lifetime?: boolean;
  size?: number;
  className?: string;
}

export default function MembershipBadge(props: Props) {
  const t = useT();
  return <Badge {...props} t={t} />;
}
