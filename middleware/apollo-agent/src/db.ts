import mysql, { Pool, RowDataPacket } from "mysql2/promise";
import { AgentConfig } from "./config";

export interface ApoloArticleRow extends RowDataPacket {
  KeyID: number;
  sku: string;
  rawName: string;
  price: number | string | null;
  stock: number | string | null;
  barcode: string | null;
  erpRubroCode: string | null;
  erpSubrubroCode: string | null;
  erpBrandCode: string | null;
  ADESACT: number | null;
  ANOVENTA: number | null;
}

const ARTICLES_QUERY = `
  SELECT
    KeyID,
    TRIM(ACOD) AS sku,
    ADES AS rawName,
    AVENTA AS price,
    AEXIS AS stock,
    TRIM(ABARRA) AS barcode,
    TRIM(ARUB) AS erpRubroCode,
    TRIM(ASUB) AS erpSubrubroCode,
    TRIM(AMAR) AS erpBrandCode,
    ADESACT,
    ANOVENTA
  FROM stock_articulo
  WHERE TRIM(ACOD) != ''
    AND TRIM(ADES) != ''
`;

export function createApoloPool(config: AgentConfig): Pool {
  return mysql.createPool({
    host: config.gescomDb.host,
    port: config.gescomDb.port,
    user: config.gescomDb.user,
    password: config.gescomDb.password,
    database: config.gescomDb.database,
    charset: "latin1",
    waitForConnections: true,
    connectionLimit: 2,
    queueLimit: 0,
    connectTimeout: 15_000,
  });
}

export async function fetchAllApoloArticles(pool: Pool): Promise<ApoloArticleRow[]> {
  const [rows] = await pool.query<ApoloArticleRow[]>(ARTICLES_QUERY);
  return rows;
}
