/**
 * shell-system — public API.
 *
 * Internal helpers in `src/internal/` are NOT exported.
 */

export type {
  SerializedDockLayout,
  SerializedShellLayout,
  ModeConfig,
} from './types';

export { useLocalStorageLayout, useVersionedStorage } from './persistence';
export type {
  VersionedStorageOptions,
  VersionedStorageUpdater,
} from './persistence';

export { Shell, useShell, useMode } from './shell';
export type {
  ShellProps,
  ShellSizes,
  ShellCollapsed,
  ShellRegion,
  ShellResizableRegion,
  ShellRegionProps,
  ShellRegionElement,
  UseShellResult,
  UseModeResult,
} from './shell';

export { Panel, PanelAction, usePanelContextMenu } from './panel';
export type {
  PanelProps,
  PanelHeaderProps,
  PanelBodyProps,
  PanelTone,
  PanelActionProps,
  PanelContextMenuProps,
  PanelContextMenuState,
  PanelContextMenuStatus,
  PanelContextMenuDefaultProps,
} from './panel';

export { Toolbar } from './toolbar';
export type {
  ToolbarProps,
  ToolbarItemProps,
  ToolbarLabelProps,
  ToolbarOrientation,
  ToolbarTone,
  ToolbarSize,
} from './toolbar';

export { Splitter, SplitterHandle, useSplitter } from './splitter';
export type {
  SplitterProps,
  SplitterHandleProps,
  UseSplitterOptions,
  UseSplitterResult,
  SplitterAxis,
} from './splitter';

export {
  SplitSurface,
  useDefaultLayout,
  useGroupRef,
  useGroupCallbackRef,
  usePanelRef,
  usePanelCallbackRef,
  isCoarsePointer,
} from './split-surface';
export type {
  SplitSurfaceProps,
  SplitSurfacePaneProps,
  SplitSurfaceOrientation,
  Layout,
  LayoutStorage,
  PanelSize,
  GroupImperativeHandle,
  PanelImperativeHandle,
} from './split-surface';

export { DockSurface, addDockPanel, replaceDockPanel } from './dock-surface';
export type {
  AddDockPanelOptions,
  DockSurfaceProps,
  DockTool,
  DockPanelSpec,
  DockPanelDirection,
  DockviewApi,
  DockviewReadyEvent,
  DockviewTheme,
  IDockviewPanelProps,
  ReplaceDockPanelOptions,
  ReplaceDockPanelSpec,
} from './dock-surface';

export {
  createToolRegistry,
  composeRegistries,
  defineTool,
  defineConfiguration,
  ToolHost,
  AddToolMenu,
  makePanelSpecFromToolPick,
  useSavedToolConfigurations,
} from './tool-catalog';
export type {
  ToolConfiguration,
  ToolDescriptor,
  ToolCatalog,
  ToolRegistry,
  SavedConfigurationsStorage,
  ToolHostProps,
  AddToolMenuProps,
  ToolPick,
  MakePanelSpecFromToolPickInput,
  UseSavedToolConfigurationsOptions,
  UseSavedToolConfigurationsResult,
  ContextMenuCtx,
  ContextMenuItem,
} from './tool-catalog';

export {
  Gear,
  Kebab,
  ChevronDown,
  ChevronRight,
  Close,
  Plus,
  Refresh,
  DragHandle,
  Folder,
  Info,
  Play,
} from './icons';
export type { IconProps } from './icons';

export { useDisclosure, Reveal, ShellRegionToggle } from './disclosure';
export type {
  UseDisclosureOptions,
  UseDisclosureResult,
  UseDisclosureTriggerProps,
  UseDisclosureContentProps,
  RevealProps,
  RevealMountPolicy,
  ShellRegionToggleProps,
} from './disclosure';

export {
  useCommandRegistry,
  CommandContributor,
  createCommandRegistry,
  CommandRegistryProvider,
} from './commands';
export type {
  CommandDescriptor,
  CommandRegistry,
  CommandCatalog,
  RegisterCommandOptions,
  UseCommandRegistryResult,
  CommandContributorProps,
  CommandRegistryProviderProps,
} from './commands';

export { useKeybinding } from './keybindings';
export type { KeyMatch, UseKeybindingOptions } from './keybindings';

export { ActiveViewProvider, useActiveView } from './focus';
export type {
  ActiveViewContextValue,
  ActiveViewProviderProps,
  UseActiveViewResult,
} from './focus';

export { useToast, Toaster } from './toast';
export type {
  ToastDescriptor,
  ToastLevel,
  ToasterProps,
  PushToastInput,
  UseToastResult,
} from './toast';

export { useDialog, Dialog } from './dialog';
export type {
  UseDialogOptions,
  UseDialogResult,
  UseDialogTriggerProps,
  UseDialogProps,
  UseDialogBackdropProps,
  DialogProps,
} from './dialog';

export { useSheet, Sheet } from './sheet';
export type {
  UseSheetOptions,
  UseSheetResult,
  UseSheetTriggerProps,
  UseSheetProps,
  UseSheetBackdropProps,
  SheetProps,
  SheetPlacement,
} from './sheet';

export { useTooltip, Tooltip } from './tooltip';
export type {
  UseTooltipOptions,
  UseTooltipResult,
  UseTooltipTriggerProps,
  UseTooltipProps,
  TooltipProps,
  TooltipPlacement,
  ResolvedTooltipPlacement,
} from './tooltip';
