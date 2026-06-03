import { UpdateQuery } from 'mongoose';
import { EmployeeDocumentModel, IEmployeeDocument } from '../models/document.model';
import { DocumentType } from '@shared/constants/enums';

export interface DocumentListQuery {
  organizationId: string;
  userId: string;
  page: number;
  limit: number;
  includeArchived?: boolean;
  type?: DocumentType;
}

export class EmployeeDocumentRepository {
  async create(data: Partial<IEmployeeDocument>): Promise<IEmployeeDocument> {
    return EmployeeDocumentModel.create(data);
  }

  async findById(id: string, organizationId: string): Promise<IEmployeeDocument | null> {
    return EmployeeDocumentModel.findOne({ _id: id, organizationId }).exec();
  }

  async findByUser(query: DocumentListQuery): Promise<{ items: IEmployeeDocument[]; total: number }> {
    const filter: Record<string, unknown> = {
      organizationId: query.organizationId,
      userId: query.userId,
    };
    if (!query.includeArchived) filter.isArchived = false;
    if (query.type) filter.type = query.type;

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      EmployeeDocumentModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit).exec(),
      EmployeeDocumentModel.countDocuments(filter),
    ]);
    return { items, total };
  }

  async updateById(
    id: string,
    organizationId: string,
    data: UpdateQuery<IEmployeeDocument>,
  ): Promise<IEmployeeDocument | null> {
    return EmployeeDocumentModel.findOneAndUpdate({ _id: id, organizationId }, data, { new: true }).exec();
  }

  async softDelete(id: string, organizationId: string): Promise<IEmployeeDocument | null> {
    return EmployeeDocumentModel.findOneAndUpdate({ _id: id, organizationId }, { deletedAt: new Date() }, { new: true }).exec();
  }
}

export const employeeDocumentRepository = new EmployeeDocumentRepository();
