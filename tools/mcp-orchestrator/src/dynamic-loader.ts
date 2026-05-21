import * as fs from 'fs';
import * as path from 'path';

export interface DynamicTool {
  name: string;
  description: string;
  inputSchema: unknown;
  execute: (args: Record<string, unknown>) => Promise<string>;
}

export class DynamicToolLoader {
  private toolsDir: string;
  private archiveDir: string;
  private activeTools: Map<string, DynamicTool> = new Map();

  constructor(baseDir: string) {
    this.toolsDir = path.join(baseDir, 'dynamic-tools');
    this.archiveDir = path.join(baseDir, 'archived-tools');
    this.ensureDirectories();
    this.loadAllExisting();
  }

  private ensureDirectories() {
    if (!fs.existsSync(this.toolsDir)) fs.mkdirSync(this.toolsDir, { recursive: true });
    if (!fs.existsSync(this.archiveDir)) fs.mkdirSync(this.archiveDir, { recursive: true });
  }

  // Load all existing files in the dynamic-tools directory on startup
  private loadAllExisting() {
    try {
      const files = fs.readdirSync(this.toolsDir);
      for (const file of files) {
        if (file.endsWith('.js')) {
          this.loadToolFile(path.join(this.toolsDir, file));
        }
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'unknown';
      console.error(`[CMAO] Error reading dynamic-tools directory: ${message}`);
    }
  }

  // Hot-load or refresh a dynamic tool
  public loadToolFile(filePath: string): DynamicTool | null {
    try {
      const ext = path.extname(filePath);
      if (ext !== '.js') return null;

      const resolvedPath = path.resolve(filePath);

      // Clear Node.js require cache to reload modified file contents
      if (require.cache[resolvedPath]) {
        delete require.cache[resolvedPath];
      }
      
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- dynamic require is required for runtime hot-reloading of temporary tool modules
      const toolModule = require(resolvedPath);

      if (!toolModule.name || !toolModule.execute || !toolModule.inputSchema) {
        console.warn(`[CMAO] Invalid tool module structure: ${path.basename(filePath)}`);
        return null;
      }

      const tool: DynamicTool = {
        name: toolModule.name,
        description: toolModule.description || '',
        inputSchema: toolModule.inputSchema,
        execute: toolModule.execute
      };

      this.activeTools.set(tool.name, tool);
      return tool;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'unknown';
      console.error(`[CMAO] Error loading tool file ${filePath}: ${message}`);
      return null;
    }
  }

  // Archive and dismount a tool
  public archiveTool(name: string): boolean {
    const filePath = path.join(this.toolsDir, `${name}.js`);
    if (fs.existsSync(filePath)) {
      const archivePath = path.join(this.archiveDir, `${name}_${Date.now()}.js`);
      try {
        fs.renameSync(filePath, archivePath);
        this.activeTools.delete(name);
        return true;
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'unknown';
        console.error(`[CMAO] Failed to move tool file to archive: ${message}`);
        return false;
      }
    }
    this.activeTools.delete(name);
    return false;
  }

  public getTools(): DynamicTool[] {
    return Array.from(this.activeTools.values());
  }

  public restoreArchivedTool(name: string): DynamicTool | null {
    const files = fs.readdirSync(this.archiveDir)
      .filter(f => f.startsWith(`${name}_`) && f.endsWith('.js'))
      .sort()
      .reverse();

    if (files.length === 0) return null;

    const archivePath = path.join(this.archiveDir, files[0]);
    const restorePath = path.join(this.toolsDir, `${name}.js`);
    fs.copyFileSync(archivePath, restorePath);
    return this.loadToolFile(restorePath);
  }

  public listArchivedTools(): string[] {
    try {
      const files = fs.readdirSync(this.archiveDir).filter(f => f.endsWith('.js'));
      const names = new Set(files.map(f => f.replace(/_\d+\.js$/, '')));
      return Array.from(names);
    } catch {
      return [];
    }
  }

  public getTool(name: string): DynamicTool | undefined {
    return this.activeTools.get(name);
  }
}
