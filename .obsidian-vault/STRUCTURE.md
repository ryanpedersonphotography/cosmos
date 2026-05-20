---
last-synced: 2026-05-20T09:47:25.405Z
---

# Cosmos workspace — directory structure

```
phase-6-tool-ecosystem/
├── AGENTS.md
├── apps/
│   └── world-builder-edition/
│       ├── eslint.config.mjs
│       ├── index.html
│       ├── playwright/
│       │   └── smoke.spec.ts
│       ├── playwright.smoke.config.ts
│       ├── project.json
│       ├── public/
│       │   └── favicon.ico
│       ├── src/
│       │   ├── app/
│       │   ├── assets/
│       │   ├── main.tsx
│       │   └── styles.css
│       ├── tsconfig.app.json
│       ├── tsconfig.json
│       ├── tsconfig.spec.json
│       └── vite.config.mts
├── eslint.config.js
├── libs/
│   ├── tool/
│   │   ├── markdown-preview/
│   │   │   ├── eslint.config.mjs
│   │   │   ├── project.json
│   │   │   ├── README.md
│   │   │   ├── src/
│   │   │   ├── tsconfig.json
│   │   │   ├── tsconfig.lib.json
│   │   │   ├── tsconfig.spec.json
│   │   │   └── vite.config.mts
│   │   ├── node-map/
│   │   │   ├── eslint.config.mjs
│   │   │   ├── project.json
│   │   │   ├── README.md
│   │   │   ├── src/
│   │   │   ├── tsconfig.json
│   │   │   ├── tsconfig.lib.json
│   │   │   ├── tsconfig.spec.json
│   │   │   └── vite.config.mts
│   │   └── notes-scratchpad/
│   │       ├── eslint.config.mjs
│   │       ├── project.json
│   │       ├── README.md
│   │       ├── src/
│   │       ├── tsconfig.json
│   │       ├── tsconfig.lib.json
│   │       ├── tsconfig.spec.json
│   │       └── vite.config.mts
│   └── ui/
│       └── shell-system/
│           ├── package.json
│           ├── project.json
│           ├── src/
│           ├── tokens/
│           ├── tsconfig.json
│           └── tsconfig.lib.json
├── nx.json
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── test-results/
├── tmp/
│   └── libs/
│       └── ui/
│           └── shell-system/
├── tsconfig.base.json
├── tsconfig.json
└── vitest.workspace.ts
```

_(Depth limited to 4 levels. Hidden directories, node_modules, and dist excluded.)_