import React from 'react';
import { PanelAction, Gear, Plus, Refresh } from '@cosmos/shell-system';

export const panelTones = ['default', 'muted', 'accent'] as const;

export const sampleActions = (
  <>
    <PanelAction icon={<Plus />} aria-label="Add" onClick={() => {}} data-testid="action-add" />
    <PanelAction icon={<Refresh />} aria-label="Refresh" onClick={() => {}} data-testid="action-refresh" />
    <PanelAction icon={<Gear />} aria-label="Settings" onClick={() => {}} data-testid="action-settings" />
  </>
);
