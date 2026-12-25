# 💾 Automated Backup System

Complete guide to the PostgreSQL backup and restore system in the Employee Hours Tracker.

## 📋 Overview

The application includes a built-in automated backup system that:
- **Schedules** regular PostgreSQL backups via cron
- **Uploads** timestamped SQL dumps to S3-compatible storage (a copy stays on the server)
- **Sends email alerts** only on failure (backups are never attached to emails)
- **Provides** manual backup/restore tools

---

## ✨ Features

- ⏰ **Automated Scheduling**: Cron-based backup execution
- ☁️ **S3 Storage**: Every backup is uploaded to the configured bucket (e.g. Hetzner Object Storage)
- 📧 **Failure Alerts**: Email if the backup or the S3 upload fails
- 📥 **Admin Panel**: Lists and downloads backups from both S3 and the server
- 🔄 **One-Click Restore**: Simple restore from backup file
- 📊 **Health Monitoring**: Check backup status via logs
- 🐳 **Docker Compatible**: Works seamlessly in containerized environments

---

## 🏗️ Architecture

### Components

1. **`instrumentation.ts`** - Next.js instrumentation file
   - Initializes cron scheduler on app start
   - Runs in server-side only (`node` runtime)

2. **`lib/db-backup.ts`** - Backup logic
   - `performBackup()` - Executes pg_dump, saves the file and uploads it to S3
   - `listS3Backups()` / `downloadS3Backup()` - Used by the admin panel

3. **`backups/database/`** - Storage directory
   - Timestamped SQL files (e.g., `backup-2026-02-12T19-45-51-280Z.sql`)
   - Auto-created if doesn't exist

4. **`node-cron`** - Cron scheduler
   - Lightweight task scheduler for Node.js
   - Runs backup job at configured intervals

---

## 🔧 Configuration

### Environment Variables

Set in `.env`:

```env
# Backup Cron Schedule (default: daily at 2 AM)
BACKUP_CRON_SCHEDULE="0 2 * * *"

# Database Connection (required)
DATABASE_URL="postgresql://user:password@host:5432/dbname"

# S3 storage (Hetzner Object Storage or any S3-compatible service)
BACKUP_S3_BUCKET="my-backup-bucket"
BACKUP_S3_REGION="eu-central"
BACKUP_S3_ENDPOINT="https://nbg1.your-objectstorage.com"
BACKUP_S3_ACCESS_KEY_ID="your_access_key"
BACKUP_S3_SECRET_ACCESS_KEY="your_secret_key"
BACKUP_S3_PREFIX="backups/database"

# Failure alerts (optional but recommended)
BACKUP_EMAIL_RECIPIENT="admin@yourcompany.com"
EMAIL_HOST="smtp.gmail.com"
EMAIL_PORT="587"
EMAIL_USER="your-email@gmail.com"
EMAIL_PASSWORD="your-app-password"
EMAIL_FROM="noreply@yourcompany.com"
```

### Cron Schedule Examples

| Schedule | Description |
|----------|-------------|
| `0 2 * * *` | Daily at 2:00 AM |
| `0 */6 * * *` | Every 6 hours |
| `0 2 * * 0` | Weekly on Sunday at 2:00 AM |
| `0 2 1 * *` | Monthly on the 1st at 2:00 AM |
| `0 2 * * 1-5` | Weekdays only at 2:00 AM |

**Syntax:** `minute hour day month day-of-week`

---

## 🚀 How It Works

### Automatic Backup Flow

```mermaid
graph TD
    A[App Starts] --> B[instrumentation.ts loaded]
    B --> C[Cron scheduler initialized]
    C --> D{Cron schedule reached?}
    D -->|Yes| E[performBackup called]
    E --> F{Backup successful?}
    F -->|Yes| G[Save SQL file]
    G --> H{Upload to S3 successful?}
    H -->|Yes| I[Done, no email]
    H -->|No| J[Send failure email]
    F -->|No| J
    D -->|No| D
```

### Step-by-Step Process

1. **App Initialization**
   - Next.js calls `instrumentation.ts` on server start
   - Cron job is registered with schedule from `BACKUP_CRON_SCHEDULE`

2. **Scheduled Execution**
   - At the configured time, cron triggers `performBackup()`

3. **pg_dump Execution**
   - Runs PostgreSQL dump command
   - Outputs to `backups/database/backup-[timestamp].sql`
   - Includes schema + data

4. **S3 Upload**
   - Uploads the dump to `s3://$BACKUP_S3_BUCKET/$BACKUP_S3_PREFIX/`
   - The local copy is kept even if the upload fails

5. **Failure Alert**
   - If the dump or the upload fails, or S3 is not configured, an email is sent to the admin
   - After a successful upload, old backups are deleted: see [Backup Retention](CONFIGURATION.md#backup-retention)

---

## 📂 File Structure

### Backup Storage

```
employee-app/
└── backups/
    └── database/
        ├── backup-2026-02-10T02-00-00-000Z.sql
        ├── backup-2026-02-11T02-00-00-000Z.sql
        └── backup-2026-02-12T02-00-00-000Z.sql
```

### Filename Format

**Pattern:** `backup-[ISO8601-timestamp].sql`

**Example:** `backup-2026-02-12T19-45-51-280Z.sql`

**Components:**
- `2026-02-12` - Date (YYYY-MM-DD)
- `T` - Time separator
- `19-45-51-280` - Time (HH-MM-SS-mmm)
- `Z` - UTC timezone

---

## 🛠️ Manual Operations

### Create Manual Backup

**Via Script:**
```bash
npm run backup:db
```

**Or directly:**
```bash
# Inside Docker container
docker compose exec app npm run backup:db

# On host with PostgreSQL client
PGPASSWORD=password pg_dump -h localhost -U username -d dbname > backup.sql
```

---

### Restore from Backup

⚠️ **WARNING:** This will **overwrite your entire database**. Make a backup first!

**Via Script:**
```bash
npm run restore:db backups/database/backup-2026-02-12T19-45-51-280Z.sql
```

**Manual Restore:**
```bash
# Inside Docker container
docker compose exec -i db psql -U username -d dbname < backup.sql

# From Docker host
cat backup.sql | docker compose exec -T db psql -U username -d dbname
```

**Steps:**
1. Stop the application: `npm run docker:down`
2. Start only the database: `docker compose up -d db`
3. Run restore command
4. Verify data: `docker compose exec db psql -U username -d dbname -c "SELECT COUNT(*) FROM \"User\""`
5. Restart app: `npm run docker:up`

---

### List Backups

```bash
ls -lh backups/database/
```

**Output:**
```
-rw-r--r-- 1 user user 1.2M Feb 10 02:00 backup-2026-02-10T02-00-00-000Z.sql
-rw-r--r-- 1 user user 1.3M Feb 11 02:00 backup-2026-02-11T02-00-00-000Z.sql
-rw-r--r-- 1 user user 1.4M Feb 12 02:00 backup-2026-02-12T02-00-00-000Z.sql
```

---

## 📧 Failure Alerts

No email is sent when a backup succeeds. If the dump or the S3 upload fails, `BACKUP_EMAIL_RECIPIENT`
(or `EMAIL_USER`) receives an email with the error and no attachment.

**Customization:** Edit templates in `lib/email-templates/backup.ts`

---

## 🐳 Docker Integration

### Volume Mapping

Ensure `docker-compose.yml` includes backup volume:

```yaml
services:
  app:
    volumes:
      - ./backups:/app/backups  # Persist backups on host
  
  db:
    volumes:
      - postgres-data:/var/lib/postgresql/data
      - ./backups:/backups  # Optional: for direct DB access
```

**Benefits:**
- Backups survive container restarts
- Accessible from host machine
- Easy to copy to remote storage

---

### Backup from Running Container

```bash
# Create backup inside container
docker compose exec app node -e "require('./lib/db-backup').createBackup()"

# Copy backup to host
docker compose cp app:/app/backups/database/backup-latest.sql ./local-backup.sql
```

---

## 📊 Monitoring & Health Checks

### Check Last Backup

```bash
# List most recent backup
ls -lt backups/database/ | head -n 2

# Show age of last backup
stat -c %y backups/database/$(ls -t backups/database/ | head -1)
```

---

### Application Logs

View backup execution logs:

```bash
# Via Docker
docker compose logs app | grep -i backup

# Output example:
# Running scheduled database backup...
# Starting backup: backup-2026-02-12T02-00-00-000Z.sql
# Backup completed successfully: backup-2026-02-12T02-00-00-000Z.sql
# ✅ Backup caricato su S3: s3://my-backup-bucket/backups/database/backup-2026-02-12T02-00-00-000Z.sql
```

---

### Health Endpoint

**Future Feature:** `/api/health/backup`

```json
{
  "lastBackup": "2026-02-12T02:00:00.000Z",
  "lastBackupSize": "1.4 MB",
  "backupCount": 30,
  "oldestBackup": "2026-01-13T02:00:00.000Z",
  "nextScheduled": "2026-02-13T02:00:00.000Z"
}
```

---

## 🔒 Security Best Practices

### 1. Protect Backup Files

```bash
# Set restrictive permissions
chmod 600 backups/database/*.sql

# Restrict directory access
chmod 700 backups/database/
```

---

### 2. Encrypt Backups (Optional)

```bash
# Encrypt backup
gpg --symmetric --cipher-algo AES256 backup.sql

# Decrypt for restore
gpg --decrypt backup.sql.gpg > backup.sql
```

---

### 3. Off-Site Storage

Built in: see the `BACKUP_S3_*` variables in [Configuration](#-configuration).

---

## 🚨 Disaster Recovery

### Recovery Scenarios

#### Scenario 1: Accidental Data Deletion

1. Identify when deletion occurred
2. Select backup from before incident
3. Restore backup to staging environment
4. Export only needed data
5. Import to production

---

#### Scenario 2: Database Corruption

1. Stop application immediately
2. Restore latest backup
3. Verify data integrity
4. Restart application
5. Monitor for issues

---

#### Scenario 3: Complete Server Failure

1. Deploy new server with Docker
2. Download the latest backup from the S3 bucket
3. Update `.env` with new database credentials
4. Restore backup
5. Start application

---

### Recovery Time Objective (RTO)

**Expected RTO:** ~15 minutes for full restore

**Factors:**
- Backup file size
- Database server performance
- Network speed (if remote restore)

---

## 🔧 Troubleshooting

### Backup Fails with "Permission Denied"

**Solution:**
```bash
# Fix directory permissions
chmod 755 backups/database/

# Fix ownership
chown -R $(whoami):$(whoami) backups/
```

---

### "pg_dump: command not found"

**Solution:**
Ensure PostgreSQL client tools are installed in the app container.

**Dockerfile:**
```dockerfile
RUN apk add --no-cache postgresql-client
```

---

### Email Not Sent

**Check:**
1. Email config in `.env`
2. SMTP credentials are correct
3. Application logs: `docker compose logs app | grep email`

---

### Backup Too Large

**Solutions:**
1. **Compress backups:**
   ```bash
   pg_dump ... | gzip > backup.sql.gz
   ```

2. **Exclude large tables:**
   ```bash
   pg_dump --exclude-table=logs ...
   ```

---

## 📚 Related Documentation

- **[Configuration](CONFIGURATION.md)** - Email and environment setup
- **[Deployment](DEPLOYMENT.md)** - Production deployment with backups
- **[API Reference](API_REFERENCE.md)** - System health endpoints

---

**Last Updated:** February 12, 2026  
**Version:** v0.7.0+
