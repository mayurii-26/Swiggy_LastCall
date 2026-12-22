/**
 * activityLog.ts — in-memory MCP call log for the Demo Controls panel.
 * Every callTool() call appends an entry. The frontend polls GET /api/activity.
 */

export interface LogEntry {
  tool:     string;   // e.g. "food/search_restaurants"
  duration: number;   // ms
  success:  boolean;
  error?:   string;
  ts:       number;   // Date.now()
}

class ActivityLog {
  private entries: LogEntry[] = [];
  private readonly MAX = 200;

  push(entry: Omit<LogEntry, 'ts'>): void {
    this.entries.unshift({ ...entry, ts: Date.now() });
    if (this.entries.length > this.MAX) this.entries.pop();
  }

  get(limit = 50): LogEntry[] {
    return this.entries.slice(0, limit);
  }

  clear(): void {
    this.entries = [];
  }
}

export const activityLog = new ActivityLog();
