import type { KanbanColumnData } from './types';

interface Task {
  id: string;
  title: string;
  description?: string;
}

export const defaultColumns: KanbanColumnData<Task>[] = [
  {
    id: 'todo', title: 'To Do',
    items: [
      { id: '1', title: 'Research magic system', description: 'Define the rules of aether channeling' },
      { id: '2', title: 'Outline Act I', description: 'Three-act structure, 8 scenes' },
    ],
  },
  {
    id: 'in-progress', title: 'In Progress',
    items: [
      { id: '3', title: 'Draft Scene 1', description: 'The Arrival at Sky Harbor' },
    ],
  },
  {
    id: 'done', title: 'Done',
    items: [
      { id: '4', title: 'Character profiles', description: 'Elara, Kael, Maren' },
    ],
  },
];

export const emptyColumns: KanbanColumnData<Task>[] = [
  { id: 'todo', title: 'To Do', items: [] },
  { id: 'in-progress', title: 'In Progress', items: [] },
  { id: 'done', title: 'Done', items: [] },
];

export const manyColumns: KanbanColumnData<Task>[] = [
  { id: 'backlog', title: 'Backlog', items: Array.from({ length: 10 }, (_, i) => ({ id: `b${i}`, title: `Task ${i + 1}` })) },
  { id: 'todo', title: 'To Do', items: [{ id: 't1', title: 'Active task' }] },
  { id: 'in-progress', title: 'In Progress', items: [] },
  { id: 'review', title: 'Review', items: [{ id: 'r1', title: 'Reviewing' }] },
  { id: 'done', title: 'Done', items: [{ id: 'd1', title: 'Complete' }] },
];
