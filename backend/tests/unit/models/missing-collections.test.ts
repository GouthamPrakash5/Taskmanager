import { TaskHistoryModel } from '@modules/tasks/infrastructure/models/taskHistory.model';
import { TaskTimeLogModel } from '@modules/tasks/infrastructure/models/taskTimeLog.model';
import { OfferLetterModel } from '@modules/hr/infrastructure/models/offerLetter.model';
import { EmployeeDocumentModel } from '@modules/hr/infrastructure/models/document.model';
import { TaskHistoryAction, OfferLetterStatus, DocumentType } from '@shared/constants/enums';

describe('Missing collection schemas', () => {
  it('TaskHistory defines immutable audit fields', () => {
    expect(TaskHistoryModel.schema.paths.organizationId).toBeDefined();
    expect(TaskHistoryModel.schema.paths.taskId).toBeDefined();
    expect(TaskHistoryModel.schema.paths.action.options.enum).toEqual(expect.arrayContaining(Object.values(TaskHistoryAction)));
    expect(TaskHistoryModel.schema.options.timestamps).toEqual({ createdAt: true, updatedAt: false });
  });

  it('TaskTimeLog defines hours and loggedAt', () => {
    expect(TaskTimeLogModel.schema.paths.hours).toBeDefined();
    expect(TaskTimeLogModel.schema.paths.loggedAt).toBeDefined();
    expect(TaskTimeLogModel.schema.options.timestamps).toEqual({ createdAt: true, updatedAt: false });
  });

  it('OfferLetter defines status enum', () => {
    expect(OfferLetterModel.schema.paths.status.options.enum).toEqual(expect.arrayContaining(Object.values(OfferLetterStatus)));
    expect(OfferLetterModel.schema.paths.candidateEmail).toBeDefined();
  });

  it('EmployeeDocument defines type enum and soft delete', () => {
    expect(EmployeeDocumentModel.schema.paths.type.options.enum).toEqual(expect.arrayContaining(Object.values(DocumentType)));
    expect(EmployeeDocumentModel.schema.paths.deletedAt).toBeDefined();
    expect(EmployeeDocumentModel.schema.paths.isArchived).toBeDefined();
  });
});
