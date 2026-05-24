import type { BeatColumn } from './types';

export const emptyColumns: BeatColumn[] = [
  { id: 'outline', title: 'Outline', items: [] },
  { id: 'drafting', title: 'Drafting', items: [] },
  { id: 'revision', title: 'Revision', items: [] },
  { id: 'done', title: 'Done', items: [] },
];

export const prePopulatedColumns: BeatColumn[] = [
  {
    id: 'outline', title: 'Outline',
    items: [
      { id: 'b1', title: 'Inciting incident', description: 'Elara discovers the map', scene: 'Scene 1', characters: ['Elara'], location: 'Library', status: 'outline', labels: ['act-1'] },
      { id: 'b2', title: 'Call to adventure', description: 'The guild summons Elara', scene: 'Scene 2', characters: ['Elara', 'Kael'], location: 'Guild Hall', status: 'outline', labels: ['act-1'] },
    ],
  },
  {
    id: 'drafting', title: 'Drafting',
    items: [
      { id: 'b3', title: 'First trial', description: 'Navigate the crystal caves', scene: 'Scene 5', characters: ['Elara', 'Maren'], location: 'Crystal Caves', status: 'drafting', labels: ['act-2'] },
    ],
  },
  {
    id: 'revision', title: 'Revision',
    items: [
      { id: 'b4', title: 'Betrayal reveal', description: 'Kael reveals his true allegiance', scene: 'Scene 8', characters: ['Kael'], location: 'Sky Harbor', status: 'revision', labels: ['act-2', 'twist'] },
    ],
  },
  {
    id: 'done', title: 'Done',
    items: [
      { id: 'b5', title: 'Prologue', description: 'World-building prologue', scene: 'Prologue', characters: [], location: 'The Reach', status: 'done', labels: ['act-1'] },
    ],
  },
];
