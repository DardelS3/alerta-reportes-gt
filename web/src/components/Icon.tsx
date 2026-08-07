type Props = {
  path: string;
  size?: number;
  color?: string;
};

export function Icon({ path, size = 20, color = 'currentColor' }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color}
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}
