import { ImapFlow, type FetchMessageObject } from "imapflow";
import { simpleParser } from "mailparser";
import { prisma } from "@/lib/prisma";
import { classifyEmail, classificationToStatus } from "@/lib/classifier";
import { findMatchingApplication } from "@/lib/matching";
import { EmailClassification, ApplicationStatus } from "@/generated/prisma/enums";
import type { SyncSummary } from "@/lib/types";

export type { SyncSummary };

export interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  mailbox: string;
  lookbackDays: number;
}

export function isEmailConfigured(): boolean {
  return Boolean(
    process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASSWORD
  );
}

export function getEmailConfig(): EmailConfig {
  if (!isEmailConfigured()) {
    throw new Error(
      "Email account is not configured. Set EMAIL_HOST, EMAIL_USER, and EMAIL_PASSWORD (see .env.example)."
    );
  }
  return {
    host: process.env.EMAIL_HOST!,
    port: Number(process.env.EMAIL_PORT ?? 993),
    secure: (process.env.EMAIL_TLS ?? "true") !== "false",
    user: process.env.EMAIL_USER!,
    password: process.env.EMAIL_PASSWORD!,
    mailbox: process.env.EMAIL_MAILBOX ?? "INBOX",
    lookbackDays: Number(process.env.EMAIL_SYNC_LOOKBACK_DAYS ?? 30),
  };
}

const AUTO_CREATE_CLASSIFICATIONS = new Set<EmailClassification>([
  EmailClassification.APPLICATION_CONFIRMATION,
]);

/**
 * Connects to the configured IMAP account, pulls new messages since the last
 * sync, classifies each one as job-search related, and either links it to an
 * existing application, auto-creates a new application, or flags it for
 * manual review in the inbox triage view.
 */
export async function syncEmails(): Promise<SyncSummary> {
  const config = getEmailConfig();
  const summary: SyncSummary = {
    fetched: 0,
    classified: 0,
    autoCreated: 0,
    autoUpdated: 0,
    needsReview: 0,
    skippedDuplicates: 0,
    errors: [],
  };

  const syncState = await prisma.syncState.findUnique({ where: { id: "singleton" } });
  const since = syncState?.lastSyncedAt
    ? new Date(syncState.lastSyncedAt.getTime() - 24 * 60 * 60 * 1000) // small overlap window
    : new Date(Date.now() - config.lookbackDays * 24 * 60 * 60 * 1000);

  const client = new ImapFlow({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: { user: config.user, pass: config.password },
    logger: false,
  });

  await client.connect();

  try {
    const lock = await client.getMailboxLock(config.mailbox);
    try {
      const uids = await client.search({ since }, { uid: true });
      const uidList = Array.isArray(uids) ? uids : [];

      for (const uid of uidList) {
        let message: FetchMessageObject | false | undefined;
        try {
          message = await client.fetchOne(
            String(uid),
            { envelope: true, source: true },
            { uid: true }
          );
        } catch (err) {
          summary.errors.push(`Failed to fetch UID ${uid}: ${(err as Error).message}`);
          continue;
        }
        if (!message || !message.source) continue;

        summary.fetched += 1;
        const messageId =
          message.envelope?.messageId ?? `uid-${uid}@${config.host}`;

        const existing = await prisma.emailMessage.findUnique({ where: { messageId } });
        if (existing) {
          summary.skippedDuplicates += 1;
          continue;
        }

        const parsed = await simpleParser(message.source);
        const fromAddress = parsed.from?.value?.[0]?.address ?? "unknown@unknown";
        const fromName = parsed.from?.value?.[0]?.name ?? null;
        const subject = parsed.subject ?? "(no subject)";
        const bodyText = (parsed.text ?? "").slice(0, 5000);
        const receivedAt = parsed.date ?? new Date();

        const result = classifyEmail({ subject, from: fromAddress, body: bodyText });
        summary.classified += 1;

        let applicationId: string | null = null;
        let reviewed = false;

        if (
          result.classification !== EmailClassification.UNKNOWN &&
          result.classification !== EmailClassification.OTHER &&
          result.classification !== EmailClassification.RECRUITER_OUTREACH
        ) {
          const match = await findMatchingApplication(
            result.matchedCompany,
            result.matchedRole
          );

          if (match) {
            applicationId = match.id;
            const nextStatus = classificationToStatus(result.classification);
            if (nextStatus && nextStatus !== match.status) {
              await prisma.application.update({
                where: { id: match.id },
                data: { status: nextStatus },
              });
              await prisma.statusEvent.create({
                data: {
                  applicationId: match.id,
                  status: nextStatus,
                  note: `Detected from email: "${subject}"`,
                  occurredAt: receivedAt,
                },
              });
              summary.autoUpdated += 1;
            }
            reviewed = true;
          } else if (
            AUTO_CREATE_CLASSIFICATIONS.has(result.classification) &&
            result.matchedCompany &&
            result.confidence >= 0.6
          ) {
            const created = await prisma.application.create({
              data: {
                company: result.matchedCompany,
                role: result.matchedRole ?? "Unknown role",
                status: ApplicationStatus.APPLIED,
                appliedAt: receivedAt,
              },
            });
            applicationId = created.id;
            await prisma.statusEvent.create({
              data: {
                applicationId: created.id,
                status: ApplicationStatus.APPLIED,
                note: `Auto-created from email: "${subject}"`,
                occurredAt: receivedAt,
              },
            });
            summary.autoCreated += 1;
            reviewed = true;
          } else {
            summary.needsReview += 1;
          }
        }

        await prisma.emailMessage.create({
          data: {
            messageId,
            fromAddress,
            fromName,
            subject,
            snippet: bodyText.slice(0, 280),
            receivedAt,
            classification: result.classification,
            confidence: result.confidence,
            matchedCompany: result.matchedCompany,
            matchedRole: result.matchedRole,
            applicationId,
            reviewed,
          },
        });
      }
    } finally {
      lock.release();
    }
  } finally {
    await client.logout().catch(() => client.close());
  }

  await prisma.syncState.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", lastSyncedAt: new Date() },
    update: { lastSyncedAt: new Date() },
  });

  return summary;
}
