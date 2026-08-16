export interface SyncSummary {
  fetched: number;
  classified: number;
  autoCreated: number;
  autoUpdated: number;
  needsReview: number;
  skippedDuplicates: number;
  errors: string[];
}
