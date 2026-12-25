import { exec } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";
import {
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const execAsync = promisify(exec);

interface S3Storage {
  client: S3Client;
  bucket: string;
  prefix: string;
}

export interface S3Backup {
  filename: string;
  size: number;
  lastModified: Date;
}

function getS3Storage(): S3Storage {
  const bucket = process.env.BACKUP_S3_BUCKET;
  const region = process.env.BACKUP_S3_REGION;

  if (!bucket || !region) {
    throw new Error("S3 non configurato: servono BACKUP_S3_BUCKET e BACKUP_S3_REGION");
  }

  const clientConfig: ConstructorParameters<typeof S3Client>[0] = { region };

  // Use explicit credentials if provided, otherwise fall back to default chain (IAM role, instance profile, etc.)
  const accessKeyId = process.env.BACKUP_S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.BACKUP_S3_SECRET_ACCESS_KEY;
  if (accessKeyId && secretAccessKey) {
    clientConfig.credentials = { accessKeyId, secretAccessKey };
  }

  // Support custom endpoint for S3-compatible storage (MinIO, DigitalOcean Spaces, etc.)
  if (process.env.BACKUP_S3_ENDPOINT) {
    clientConfig.endpoint = process.env.BACKUP_S3_ENDPOINT;
    clientConfig.forcePathStyle = true;
  }

  return {
    client: new S3Client(clientConfig),
    bucket,
    prefix: process.env.BACKUP_S3_PREFIX || "backups/database",
  };
}

export async function listS3Backups(): Promise<S3Backup[]> {
  const { client, bucket, prefix } = getS3Storage();
  const backups: S3Backup[] = [];
  let continuationToken: string | undefined;

  do {
    const page = await client.send(new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: `${prefix}/`,
      Delimiter: "/",
      ContinuationToken: continuationToken,
    }));

    for (const object of page.Contents ?? []) {
      if (!object.Key?.endsWith(".sql")) continue;
      backups.push({
        filename: path.posix.basename(object.Key),
        size: object.Size ?? 0,
        lastModified: object.LastModified ?? new Date(0),
      });
    }

    continuationToken = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (continuationToken);

  return backups;
}

export async function downloadS3Backup(filename: string): Promise<Uint8Array<ArrayBuffer>> {
  const { client, bucket, prefix } = getS3Storage();
  const response = await client.send(new GetObjectCommand({
    Bucket: bucket,
    Key: `${prefix}/${filename}`,
  }));

  if (!response.Body) {
    throw new Error(`Backup vuoto su S3: ${filename}`);
  }
  return new Uint8Array(await response.Body.transformToByteArray());
}

export async function uploadBackupToS3(filePath: string, filename: string): Promise<string> {
  const { client, bucket, prefix } = getS3Storage();
  const key = `${prefix}/${filename}`;

  const fileContent = fs.readFileSync(filePath);

  await client.send(new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: fileContent,
    ContentType: "application/sql",
  }));

  const s3Uri = `s3://${bucket}/${key}`;
  console.log(`✅ Backup caricato su S3: ${s3Uri}`);
  return s3Uri;
}

export async function performBackup() {
  try {
    // Generate backup filename with timestamp
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const filename = `backup-${timestamp}.sql`;
    
    // Ensure backups directory exists
    const backupsDir = path.join(process.cwd(), "backups", "database");
    if (!fs.existsSync(backupsDir)) {
      fs.mkdirSync(backupsDir, { recursive: true });
    }
    
    const backupPath = path.join(backupsDir, filename);

    // Get database URL from environment
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error("DATABASE_URL not configured");
    }

    // Remove query parameters that pg_dump doesn't support
    const cleanUrl = databaseUrl.split('?')[0];

    // Use pg_dump with connection string (format: plain SQL)
    // --clean adds DROP commands before CREATE to allow clean restore
    // --if-exists prevents errors if objects don't exist during DROP
    const command = `pg_dump "${cleanUrl}" -F p -b -v --clean --if-exists -f "${backupPath}"`;

    console.log(`Starting backup: ${filename}`);
    const { stderr } = await execAsync(command);
    
    // pg_dump writes verbose output to stderr, so we check if it failed
    // If the file exists and has size > 0, we assume success mostly
    if (!fs.existsSync(backupPath) || fs.statSync(backupPath).size === 0) {
        throw new Error(`Backup failed: File not created or empty. Stderr: ${stderr}`);
    }

    console.log(`Backup completed successfully: ${filename}`);

    // S3 is the only off-site copy: callers must surface s3Error, including when S3 is not configured
    let s3Uri: string | undefined;
    let s3Error: string | undefined;
    try {
      s3Uri = await uploadBackupToS3(backupPath, filename);
    } catch (error) {
      console.error("⚠️ Upload S3 fallito (il backup locale è stato creato):", error);
      s3Error = error instanceof Error ? error.message : String(error);
    }

    return { success: true, filename, path: backupPath, s3Uri, s3Error };

  } catch (error) {
    console.error("Backup failed:", error);
    throw error;
  }
}
