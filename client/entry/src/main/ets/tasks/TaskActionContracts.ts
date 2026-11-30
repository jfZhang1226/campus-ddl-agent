import { TaskDetail } from '../domain/TaskContracts';
import { StorageResult } from '../data/storage/StorageTypes';

/** Shared read owner; task actions never obtain a direct CRUD write port. */
export interface TaskReadPort {
  get(taskId: string): Promise<StorageResult<TaskDetail>>;
}
