import { Toolbar } from 'shell-system';
import {
  APPEARANCE_MODES,
  APPEARANCE_STYLES,
  APPEARANCE_THEMES,
  type Appearance,
  type AppearanceMode,
  type AppearanceOption,
  type AppearanceStyle,
  type AppearanceTheme,
} from './appearance';

interface AppearanceControlsProps {
  appearance: Appearance;
  onAppearanceChange: (appearance: Appearance) => void;
}

export function AppearanceControls({ appearance, onAppearanceChange }: AppearanceControlsProps) {
  return (
    <>
      <AppearanceSegment
        label="Theme"
        value={appearance.theme}
        options={APPEARANCE_THEMES}
        onChange={(theme) => {
          onAppearanceChange({ ...appearance, theme });
        }}
      />
      <Toolbar.Divider />
      <AppearanceSegment
        label="Style"
        value={appearance.style}
        options={APPEARANCE_STYLES}
        onChange={(style) => {
          onAppearanceChange({ ...appearance, style });
        }}
      />
      <Toolbar.Divider />
      <AppearanceSegment
        label="Mode"
        value={appearance.mode}
        options={APPEARANCE_MODES}
        onChange={(mode) => {
          onAppearanceChange({ ...appearance, mode });
        }}
      />
    </>
  );
}

interface AppearanceSegmentProps<T extends string> {
  label: string;
  value: T;
  options: readonly AppearanceOption<T>[];
  onChange: (value: T) => void;
}

function AppearanceSegment<T extends AppearanceTheme | AppearanceStyle | AppearanceMode>({
  label,
  value,
  options,
  onChange,
}: AppearanceSegmentProps<T>) {
  return (
    <>
      <Toolbar.Label>{label}</Toolbar.Label>
      {options.map((option) => (
        <Toolbar.Item
          key={option.id}
          active={value === option.id}
          onClick={() => {
            onChange(option.id);
          }}
          aria-label={`Set ${label.toLowerCase()} ${option.label.toLowerCase()}`}
        >
          {option.label}
        </Toolbar.Item>
      ))}
    </>
  );
}
