import { mdiFormatListBulleted } from '@mdi/js';

import { Icon } from './Icon';

type Props = {
  open: boolean;
  onToggle: () => void;
};

export function SidebarToggleButton({ open, onToggle }: Props) {
  return (
    <button
      type="button"
      className="map-control-button"
      onClick={onToggle}
      aria-pressed={open}
      aria-label="Ver lista de reportes"
      title="Ver lista de reportes"
    >
      <Icon path={mdiFormatListBulleted} size={20} color="#374151" />
    </button>
  );
}
