import crypto from "crypto";

const DEFAULT_CLOUDINARY_FOLDER = "higiene-uruguay/products";
const CLOUDINARY_TIMEOUT_MS = 10_000;

interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  folder: string;
}

function getCloudinaryConfig(): CloudinaryConfig {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() || "";
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim() || "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() || "";
  const folder = process.env.CLOUDINARY_UPLOAD_FOLDER?.trim() || DEFAULT_CLOUDINARY_FOLDER;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary no está configurado en las variables de entorno");
  }

  return { cloudName, apiKey, apiSecret, folder };
}

function signCloudinaryParams(params: Record<string, string | number>, apiSecret: string): string {
  const sortedQuery = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== "")
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  return crypto.createHash("sha256").update(`${sortedQuery}${apiSecret}`).digest("hex");
}

export interface SignedUploadPayload {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
  uploadUrl: string;
}

export function createCloudinaryUploadSignature(customSubfolder?: string): SignedUploadPayload {
  const config = getCloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const safeSubfolder = customSubfolder?.replace(/[^a-zA-Z0-9/_-]/g, "").replace(/^\/+|\/+$/g, "");
  const folder = safeSubfolder ? `${config.folder}/${safeSubfolder}` : config.folder;

  const signature = signCloudinaryParams({ folder, timestamp }, config.apiSecret);

  return {
    cloudName: config.cloudName,
    apiKey: config.apiKey,
    timestamp,
    folder,
    signature,
    uploadUrl: `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`,
  };
}

export async function deleteCloudinaryAsset(publicId: string): Promise<boolean> {
  const cleanId = publicId.trim();
  if (!cleanId) return false;

  const config = getCloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryParams({ public_id: cleanId, timestamp }, config.apiSecret);

  const body = new URLSearchParams({
    public_id: cleanId,
    timestamp: String(timestamp),
    api_key: config.apiKey,
    signature,
  });

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${config.cloudName}/image/destroy`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      signal: AbortSignal.timeout(CLOUDINARY_TIMEOUT_MS),
    },
  );

  if (!response.ok) {
    throw new Error(`Cloudinary destroy respondió con estado ${response.status}`);
  }

  const data = (await response.json()) as { result?: string };
  return data.result === "ok" || data.result === "not found";
}
