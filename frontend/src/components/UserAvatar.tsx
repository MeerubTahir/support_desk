import { Avatar } from "antd";

const PALETTE = ["#4F46E5", "#0EA5E9", "#059669", "#D97706", "#DB2777", "#7C3AED"];

function colorFor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

interface Props {
  name: string;
  size?: number;
}

export function UserAvatar({ name, size = 28 }: Props) {
  return (
    <Avatar
      size={size}
      style={{ backgroundColor: colorFor(name), flexShrink: 0, fontWeight: 600 }}
    >
      {initials(name)}
    </Avatar>
  );
}
