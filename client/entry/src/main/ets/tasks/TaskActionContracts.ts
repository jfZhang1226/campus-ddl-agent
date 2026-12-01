import { TaskDetail } from '../domain/TaskContracts';
import { StorageResult } from '../data/storage/StorageTypes';
import { CommitProposal } from '../domain/CommitModels';

/** A reserved create ID is not a formal task and must never be looked up during recovery. */
export function pendingExistingTaskId(proposal: CommitProposal | null): string {
  if (proposal === null || proposal.changes.length === 0 || proposal.changes[0].action !== 'update') return '';
  return proposal.changes[0].taskId;
}

/** Shared read owner; task actions never obtain a direct CRUD write port. */
export interface TaskReadPort {
  get(taskId: string): Promise<StorageResult<TaskDetail>>;
}
