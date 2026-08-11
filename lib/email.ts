import nodemailer from "nodemailer";
import { getBranding } from "./branding/config";
import path from "path";
import { getWelcomeSetupEmailTemplate } from "./email-templates/welcome-setup";
import { getPasswordResetLinkEmailTemplate } from "./email-templates/password-reset-link";
import { getBackupEmailTemplate } from "./email-templates/backup";
import { getLeaveRequestAdminEmailTemplate } from "./email-templates/leave-request-admin";
import { getMissingTimesheetReminderEmailTemplate } from "./email-templates/missing-timesheet-reminder";
import { getLeaveRequestStatusEmailTemplate } from "./email-templates/leave-request-status";

/**
 * Resolve a branding asset path to a file on disk so it can be attached to the
 * message. Remote logo URLs are skipped: attachments must be local files, and
 * many mail clients block remotely linked images anyway.
 */
function localBrandingAsset(assetPath: string): string | null {
  if (!assetPath.startsWith("/")) return null;

  const publicDir = path.join(process.cwd(), "public");
  const resolved = path.join(publicDir, assetPath);

  // Guard against a configured path escaping the public directory.
  return resolved.startsWith(publicDir) ? resolved : null;
}

/**
 * Logo CID attachments for branded emails.
 *
 * Recomputed per send so branding changes apply without a restart. `logo` is
 * the standard mark, `logo-white` the silhouette used on colored headers.
 */
export function getEmailLogoAttachments() {
  const { logos } = getBranding();

  return [
    { filename: "logo.png", path: localBrandingAsset(logos.email), cid: "logo" },
    { filename: "logo-white.png", path: localBrandingAsset(logos.emailOnColor), cid: "logo-white" },
  ].filter((attachment): attachment is { filename: string; path: string; cid: string } =>
    attachment.path !== null
  );
}

// Configurazione transporter Gmail
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || "smtp.gmail.com",
  port: 587,
  secure: false, // true per port 465, false per altri
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD, // App Password di Gmail
  },
});

/**
 * `From:` header for outgoing mail. The display name defaults to the product
 * name from the branding configuration, so a rebranded deployment does not have
 * to set EMAIL_FROM_NAME separately.
 */
function getFromAddress(): string {
  const senderEmail = process.env.EMAIL_FROM || process.env.EMAIL_USER;
  const senderName = getBranding().email.fromName;
  return senderEmail ? `"${senderName}" <${senderEmail}>` : senderName;
}

// Verifica connessione (opzionale, utile per debug)
export async function verifyEmailConnection() {
  try {
    await transporter.verify();
    console.log("✅ Server email pronto per l'invio");
    return true;
  } catch (error) {
    console.error("❌ Errore connessione email:", error);
    return false;
  }
}

// Funzione generica per inviare notifiche
export async function sendNotificationEmail(
  to: string,
  subject: string,
  htmlContent: string,
  textContent: string
) {
  const mailOptions = {
    from: getFromAddress(),
    to,
    subject,
    html: htmlContent,
    text: textContent,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log("✅ Email notifica inviata:", info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("❌ Errore invio email notifica:", error);
    throw error;
  }
}

// Template email per nuovo account - Link setup password
export async function sendWelcomeSetupEmail(
  to: string,
  username: string,
  setupUrl: string
) {
  const { html, text } = getWelcomeSetupEmailTemplate(username, setupUrl, to);

  const mailOptions = {
    from: getFromAddress(),
    to,
    subject: `🎉 Benvenuto su ${getBranding().appName} - Configura il tuo account`,
    html,
    text,
    attachments: [...getEmailLogoAttachments()],
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log("✅ Email benvenuto con setup link inviata:", info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("❌ Errore invio email benvenuto:", error);
    throw error;
  }
}

// Template email per reset password con link
export async function sendPasswordResetLinkEmail(
  to: string,
  username: string,
  resetUrl: string,
  validityDuration: string = "1 ora"
) {
  const { html, text } = getPasswordResetLinkEmailTemplate(
    username,
    resetUrl,
    validityDuration
  );

  const mailOptions = {
    from: getFromAddress(),
    to,
    subject: `🔐 Reimposta la tua password - ${getBranding().appName}`,
    html,
    text,
    attachments: [...getEmailLogoAttachments()],
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log("✅ Email reset password link inviata:", info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("❌ Errore invio email reset link:", error);
    throw error;
  }
}

// Invia email di backup
export async function sendBackupEmail(
  to: string,
  success: boolean,
  filename?: string,
  filePath?: string,
  errorMessage?: string
) {
  const subject = success
    ? `✅ Backup Database Completato: ${filename}`
    : `❌ Errore Backup Database`;

  const { html } = getBackupEmailTemplate(success, filename, errorMessage);

  const mailOptions: nodemailer.SendMailOptions = {
    from: getFromAddress(),
    to,
    subject,
    html,
    attachments: [...getEmailLogoAttachments()],
  };

  if (success && filePath && filename) {
    mailOptions.attachments!.push({
      filename: filename,
      path: filePath,
    });
  }

  try {
    await transporter.sendMail(mailOptions);
    console.log(`📧 Email backup inviata a ${to}`);
    return true;
  } catch (error) {
    console.error("❌ Errore invio email backup:", error);
    return false;
  }
}

// Notifica agli admin per una nuova richiesta di ferie/permesso
export async function sendLeaveRequestAdminNotification(params: {
  adminEmail: string;
  adminName: string;
  employeeName: string;
  employeeEmail: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  startTime?: string;
  endTime?: string;
  reason?: string;
}) {
  const dashboardUrl = `${process.env.NEXTAUTH_URL ?? ""}/dashboard/requests`;

  const { html, text } = getLeaveRequestAdminEmailTemplate({
    ...params,
    dashboardUrl,
  });

  const LEAVE_TYPE_LABELS: Record<string, string> = {
    VACATION: "Ferie",
    SICKNESS: "Malattia",
    PERMESSO: "Permesso",
  };
  const typeLabel = LEAVE_TYPE_LABELS[params.leaveType] ?? params.leaveType;

  const mailOptions = {
    from: getFromAddress(),
    to: params.adminEmail,
    replyTo: params.employeeEmail,
    subject: `📋 Nuova richiesta di ${typeLabel} da ${params.employeeName}`,
    html,
    text,
    attachments: [...getEmailLogoAttachments()],
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ Email richiesta ferie inviata ad admin ${params.adminEmail}:`, info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`❌ Errore invio email richiesta ferie ad admin ${params.adminEmail}:`, error);
    // Non propaghiamo l'errore per non bloccare la creazione della richiesta
    return { success: false };
  }
}

// Notifica all'utente per cambio stato richiesta ferie/permesso
export async function sendLeaveRequestStatusEmail(params: {
  employeeEmail: string;
  employeeName: string;
  action: "APPROVED" | "REJECTED" | "MODIFIED";
  leaveType: string;
  startDate: string;
  endDate: string;
  startTime?: string;
  endTime?: string;
  adminNotes?: string;
}) {
  const dashboardUrl = `${process.env.NEXTAUTH_URL ?? ""}/dashboard/requests`;

  const { html, text } = getLeaveRequestStatusEmailTemplate({
    ...params,
    dashboardUrl,
  });

  const LEAVE_TYPE_LABELS: Record<string, string> = {
    VACATION: "Ferie",
    SICKNESS: "Malattia",
    PERMESSO: "Permesso",
  };
  const typeLabel = LEAVE_TYPE_LABELS[params.leaveType] ?? params.leaveType;

  const STATUS_LABELS: Record<string, string> = {
    APPROVED: "approvata ✅",
    REJECTED: "rifiutata ❌",
    MODIFIED: "modificata ✏️",
  };
  const statusLabel = STATUS_LABELS[params.action] ?? params.action;

  const mailOptions = {
    from: getFromAddress(),
    to: params.employeeEmail,
    subject: `${typeLabel}: richiesta ${statusLabel} — ${getBranding().appName}`,
    html,
    text,
    attachments: [...getEmailLogoAttachments()],
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ Email stato richiesta inviata a ${params.employeeEmail}:`, info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`❌ Errore invio email stato richiesta a ${params.employeeEmail}:`, error);
    return { success: false };
  }
}

// Template email per promemoria timesheet mancante
export async function sendMissingTimesheetReminderEmail(
  to: string,
  username: string,
  editableDatesFormatted: string,
  adminRequiredDatesFormatted: string
) {
  if (!editableDatesFormatted.trim() && !adminRequiredDatesFormatted.trim()) {
    console.warn(`⚠️ Skip promemoria timesheet a ${to}: nessuna data da segnalare`);
    return { success: false };
  }

  const dashboardUrl = `${process.env.NEXTAUTH_URL ?? ""}/dashboard`;
  const { html, text } = getMissingTimesheetReminderEmailTemplate(
    username,
    editableDatesFormatted,
    adminRequiredDatesFormatted,
    dashboardUrl
  );

  const mailOptions = {
    from: getFromAddress(),
    to,
    subject: "⚠️ Promemoria: Ore mancanti nel calendario",
    html,
    text,
    attachments: [...getEmailLogoAttachments()],
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log("✅ Email promemoria timesheet inviata:", info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("❌ Errore invio email promemoria timesheet:", error);
    return { success: false };
  }
}