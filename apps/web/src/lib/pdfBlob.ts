export interface StoredDisputeHistoryEntry {
  ticketId: string;
  storeName?: string;
  auditPeriod?: string;
  chatDraft?: string;
  pdfFileName: string;
  pdfBase64: string;
  pdfDownloadUrl: string | null;
  journalEntry: {
    journalId: string;
    totalDebit: number;
    totalCredit: number;
    postedBy?: string;
    lines: Array<{ account: string; debit: number; credit: number }>;
  } | null;
  committedCases: Array<{
    orderId: string;
    type: string;
    claimAmount: number;
    physicalVerificationNote?: string;
  }>;
  createdAt: string;
}

const STORAGE_KEY = 'rekonguard_history_v1';

export function saveHistoryEntry(entry: StoredDisputeHistoryEntry) {
  if (typeof window === 'undefined') return;
  try {
    const existing = loadHistoryEntries().filter((e) => e.ticketId !== entry.ticketId);
    const updated = [entry, ...existing].slice(0, 20);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadHistoryEntries(): StoredDisputeHistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function openOrDownloadPdf({
  pdfBase64,
  pdfFileName,
  fallbackUrl,
}: {
  pdfBase64?: string | null;
  pdfFileName?: string | null;
  fallbackUrl?: string | null;
}) {
  if (pdfBase64 && typeof window !== 'undefined') {
    const binary = window.atob(pdfBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = pdfFileName || 'Paket_Banding_RekonGuard.pdf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return;
  }

  if (fallbackUrl && typeof window !== 'undefined') {
    window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
  }
}
