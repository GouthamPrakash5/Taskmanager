import { UpdateQuery } from 'mongoose';
import { DepartmentModel, IDepartment } from '../models/department.model';

export interface DepartmentListQuery {
  organizationId: string;
  page: number;
  limit: number;
  search?: string;
  isActive?: boolean;
}

export class DepartmentRepository {
  async create(data: Partial<IDepartment>): Promise<IDepartment> {
    return DepartmentModel.create(data);
  }

  async findById(id: string, organizationId: string): Promise<IDepartment | null> {
    return DepartmentModel.findOne({ _id: id, organizationId }).populate('headId', 'firstName lastName email').exec();
  }

  async findByOrganization(query: DepartmentListQuery): Promise<{ items: IDepartment[]; total: number }> {
    const filter: Record<string, unknown> = { organizationId: query.organizationId };
    if (query.isActive !== undefined) filter.isActive = query.isActive;
    if (query.search) {
      filter.$or = [
        { name: { $regex: query.search, $options: 'i' } },
        { code: { $regex: query.search, $options: 'i' } },
      ];
    }

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      DepartmentModel.find(filter)
        .populate('headId', 'firstName lastName email')
        .sort({ name: 1 })
        .skip(skip)
        .limit(query.limit)
        .exec(),
      DepartmentModel.countDocuments(filter),
    ]);

    return { items, total };
  }

  async findAll(organizationId: string): Promise<IDepartment[]> {
    return DepartmentModel.find({ organizationId, isActive: true }).sort({ name: 1 }).exec();
  }

  async updateById(id: string, organizationId: string, data: UpdateQuery<IDepartment>): Promise<IDepartment | null> {
    return DepartmentModel.findOneAndUpdate({ _id: id, organizationId }, data, { new: true })
      .populate('headId', 'firstName lastName email')
      .exec();
  }

  async softDelete(id: string, organizationId: string): Promise<IDepartment | null> {
    return DepartmentModel.findOneAndUpdate(
      { _id: id, organizationId },
      { deletedAt: new Date(), isActive: false },
      { new: true },
    ).exec();
  }

  async existsByName(organizationId: string, name: string, excludeId?: string): Promise<boolean> {
    const filter: Record<string, unknown> = { organizationId, name: { $regex: new RegExp(`^${name}$`, 'i') } };
    if (excludeId) filter._id = { $ne: excludeId };
    return (await DepartmentModel.countDocuments(filter)) > 0;
  }

  async existsByCode(organizationId: string, code: string, excludeId?: string): Promise<boolean> {
    const filter: Record<string, unknown> = { organizationId, code: code.toUpperCase() };
    if (excludeId) filter._id = { $ne: excludeId };
    return (await DepartmentModel.countDocuments(filter)) > 0;
  }
}

export const departmentRepository = new DepartmentRepository();
