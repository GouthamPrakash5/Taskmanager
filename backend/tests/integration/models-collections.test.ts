import { Types } from 'mongoose';
import { taskHistoryRepository } from '@modules/tasks/infrastructure/repositories/taskHistory.repository';
import { taskTimeLogRepository } from '@modules/tasks/infrastructure/repositories/taskTimeLog.repository';
import { offerLetterRepository } from '@modules/hr/infrastructure/repositories/offerLetter.repository';
import { employeeDocumentRepository } from '@modules/hr/infrastructure/repositories/document.repository';
import { TaskHistoryAction, OfferLetterStatus, DocumentType } from '@shared/constants/enums';

describe('Missing database collections (integration)', () => {
  const organizationId = new Types.ObjectId().toString();
  const taskId = new Types.ObjectId().toString();
  const userId = new Types.ObjectId().toString();

  it('persists and lists task history', async () => {
    await taskHistoryRepository.create({
      organizationId,
      taskId,
      actorId: userId,
      action: TaskHistoryAction.STATUS_CHANGED,
      field: 'status',
      oldValue: 'todo',
      newValue: 'in_progress',
    });

    const { items, total } = await taskHistoryRepository.findByTask(taskId, organizationId, { page: 1, limit: 10 });
    expect(total).toBe(1);
    expect(items[0].action).toBe(TaskHistoryAction.STATUS_CHANGED);
    expect(items[0].newValue).toBe('in_progress');
  });

  it('persists task time logs and sums hours', async () => {
    await taskTimeLogRepository.create({
      organizationId,
      taskId,
      userId,
      hours: 2,
      description: 'Implementation',
    });
    await taskTimeLogRepository.create({
      organizationId,
      taskId,
      userId,
      hours: 1.5,
    });

    const totalHours = await taskTimeLogRepository.sumHoursByTask(taskId, organizationId);
    expect(totalHours).toBe(3.5);

    const { total } = await taskTimeLogRepository.findByTask(taskId, organizationId, { page: 1, limit: 10 });
    expect(total).toBe(2);
  });

  it('persists offer letters', async () => {
    const letter = await offerLetterRepository.create({
      organizationId: new Types.ObjectId(organizationId),
      candidateName: 'Jane Doe',
      candidateEmail: 'jane@example.com',
      position: 'Developer',
      status: OfferLetterStatus.DRAFT,
    } as never);

    const found = await offerLetterRepository.findById(letter._id.toString(), organizationId);
    expect(found?.candidateEmail).toBe('jane@example.com');

    const { total } = await offerLetterRepository.findByOrganization({
      organizationId,
      page: 1,
      limit: 10,
      status: OfferLetterStatus.DRAFT,
    });
    expect(total).toBeGreaterThanOrEqual(1);
  });

  it('persists employee documents with soft delete', async () => {
    const doc = await employeeDocumentRepository.create({
      organizationId: new Types.ObjectId(organizationId),
      userId: new Types.ObjectId(userId),
      name: 'Contract.pdf',
      type: DocumentType.CONTRACT,
      s3Key: 'org/docs/contract.pdf',
      mimeType: 'application/pdf',
      size: 1024,
      uploadedBy: new Types.ObjectId(userId),
    } as never);

    const listed = await employeeDocumentRepository.findByUser({
      organizationId,
      userId,
      page: 1,
      limit: 10,
    });
    expect(listed.total).toBe(1);

    await employeeDocumentRepository.softDelete(doc._id.toString(), organizationId);

    const afterDelete = await employeeDocumentRepository.findByUser({
      organizationId,
      userId,
      page: 1,
      limit: 10,
    });
    expect(afterDelete.total).toBe(0);
  });
});
