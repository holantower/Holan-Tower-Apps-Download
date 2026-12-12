declare module 'better-sqlite3' {
  export interface RunResult {
    changes: number;
    lastInsertRowid: number | bigint;
  }

  export interface Statement {
    run(...params: Array<string | number | bigint | Buffer | null>): RunResult;
    get(...params: Array<string | number | bigint | Buffer | null>): Record<string, unknown> | undefined;
    all(...params: Array<string | number | bigint | Buffer | null>): Array<Record<string, unknown>>;
  }

  export default class Database {
    constructor(filename: string);
    exec(sql: string): this;
    prepare(sql: string): Statement;
  }
}
