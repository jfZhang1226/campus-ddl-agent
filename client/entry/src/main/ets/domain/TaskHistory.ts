import { ChecklistItem, Notice, Task } from './StorageModels';
import { UserSubmissionSnapshot } from './CommitModels';

/** Historical values are copies of committed evidence, never current task pointers. */
export class TaskChangeHistory {
  operationId: string = '';
  proposalId: string = '';
  recordType: string = '';
  committedRevision: number = 0;
  confirmedAt: string = '';
  before: Task | null = null;
  after: Task | null = null;
  // null means the legacy protocol did not capture this evidence; [] means captured empty.
  materialsBefore: ChecklistItem[] | null = null;
  materialsAfter: ChecklistItem[] | null = null;
  notices: Notice[] = [];
  submission: UserSubmissionSnapshot | null = null;
}

export class TaskHistory {
  constructor(public taskId: string, public revision: number, public changes: TaskChangeHistory[]) {}
}
