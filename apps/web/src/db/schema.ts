import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

export const reconciliationBatches = pgTable(
  'reconciliation_batches',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    runId: text('run_id').notNull().unique(),
    storeName: text('store_name').notNull(),
    auditPeriod: text('audit_period').notNull(),
    totalOrders: integer('total_orders').notNull().default(0),
    totalAnomalies: integer('total_anomalies').notNull().default(0),
    totalLossRp: integer('total_loss_rp').notNull().default(0),
    status: text('status').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_batches_created_at').on(table.createdAt),
    index('idx_batches_status').on(table.status),
  ]
);

export const anomalies = pgTable(
  'anomalies',
  {
    id: serial('id').primaryKey(),
    batchId: uuid('batch_id')
      .notNull()
      .references(() => reconciliationBatches.id, { onDelete: 'cascade' }),
    orderId: text('order_id').notNull(),
    trackingNumber: text('tracking_number'),
    type: text('type').notNull(),
    claimAmount: integer('claim_amount').notNull(),
    slaDeadline: text('sla_deadline').notNull(),
    urgency: text('urgency').notNull(),
    requiresPhysicalCheck: boolean('requires_physical_check').notNull().default(false),
    evidence: text('evidence').notNull(),
  },
  (table) => [
    index('idx_anomalies_batch_id').on(table.batchId),
    index('idx_anomalies_urgency').on(table.urgency),
  ]
);

export const approvalCheckpoints = pgTable(
  'approval_checkpoints',
  {
    approvalId: text('approval_id').primaryKey(),
    runId: text('run_id').notNull(),
    stepId: text('step_id').notNull(),
    proposedArgsJson: jsonb('proposed_args_json').notNull(),
    finalArgsJson: jsonb('final_args_json'),
    status: text('status').notNull(),
    actor: text('actor'),
    note: text('note'),
    decidedAt: timestamp('decided_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_checkpoints_run_id').on(table.runId),
    index('idx_checkpoints_status').on(table.status),
  ]
);

export const disputeCases = pgTable(
  'dispute_cases',
  {
    id: serial('id').primaryKey(),
    ticketId: text('ticket_id').notNull(),
    batchId: uuid('batch_id').references(() => reconciliationBatches.id, { onDelete: 'set null' }),
    orderId: text('order_id').notNull(),
    type: text('type').notNull(),
    claimAmount: integer('claim_amount').notNull(),
    physicalVerificationNote: text('physical_verification_note'),
    committedAt: timestamp('committed_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_disputes_ticket_id').on(table.ticketId),
    index('idx_disputes_committed_at').on(table.committedAt),
  ]
);

export const adjustmentJournals = pgTable(
  'adjustment_journals',
  {
    journalId: text('journal_id').primaryKey(),
    ticketId: text('ticket_id').notNull(),
    debitAccount: text('debit_account').notNull(),
    creditAccount: text('credit_account').notNull(),
    amountRp: integer('amount_rp').notNull(),
    postedBy: text('posted_by').notNull(),
    postedAt: timestamp('posted_at').defaultNow().notNull(),
  },
  (table) => [index('idx_journals_ticket_id').on(table.ticketId)]
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial('id').primaryKey(),
    runId: text('run_id').notNull(),
    seq: integer('seq').notNull(),
    eventType: text('event_type').notNull(),
    detailsJson: jsonb('details_json').notNull(),
    timestamp: timestamp('timestamp').defaultNow().notNull(),
  },
  (table) => [index('idx_audit_logs_run_id').on(table.runId)]
);

export const disputeTickets = pgTable(
  'dispute_tickets',
  {
    ticketId: text('ticket_id').primaryKey(),
    runId: text('run_id').notNull(),
    storeName: text('store_name').notNull(),
    auditPeriod: text('audit_period').notNull(),
    approver: text('approver').notNull(),
    totalClaimRp: integer('total_claim_rp').notNull().default(0),
    caseCount: integer('case_count').notNull().default(0),
    pdfFileName: text('pdf_file_name').notNull(),
    pdfBase64: text('pdf_base64').notNull(),
    chatDraft: text('chat_draft').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_dispute_tickets_created_at').on(table.createdAt)]
);
