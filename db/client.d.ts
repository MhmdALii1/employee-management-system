export type Param = string | number | null;

export interface Connection {
  all<Row = any>(sql: string, params?: Param[]): Promise<Row[]>;
  get<Row = any>(sql: string, params?: Param[]): Promise<Row | undefined>;
  run(sql: string, params?: Param[]): Promise<{ lastId: number; changes: number }>;
  exec(sql: string): Promise<void>;
  close(): Promise<void>;
}

export const DATABASE_FILE: string;
export function connect(file?: string): Connection;
