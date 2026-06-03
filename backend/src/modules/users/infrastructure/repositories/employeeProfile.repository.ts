import { UpdateQuery } from 'mongoose';
import { EmployeeProfileModel, IEmployeeProfile } from '../models/employeeProfile.model';

export class EmployeeProfileRepository {
  async create(data: Partial<IEmployeeProfile>): Promise<IEmployeeProfile> {
    return EmployeeProfileModel.create(data);
  }

  async findByUserId(userId: string, organizationId: string): Promise<IEmployeeProfile | null> {
    return EmployeeProfileModel.findOne({ userId, organizationId }).exec();
  }

  async findById(id: string, organizationId: string): Promise<IEmployeeProfile | null> {
    return EmployeeProfileModel.findOne({ _id: id, organizationId }).exec();
  }

  async updateByUserId(
    userId: string,
    organizationId: string,
    data: UpdateQuery<IEmployeeProfile>,
  ): Promise<IEmployeeProfile | null> {
    return EmployeeProfileModel.findOneAndUpdate({ userId, organizationId }, data, {
      new: true,
      upsert: false,
    }).exec();
  }

  async getNextEmployeeId(organizationId: string): Promise<string> {
    const last = await EmployeeProfileModel.findOne({ organizationId })
      .sort({ employeeId: -1 })
      .select('employeeId')
      .exec();

    if (!last?.employeeId) {
      return 'EMP-001';
    }

    const match = last.employeeId.match(/EMP-(\d+)/);
    const nextNum = match ? parseInt(match[1], 10) + 1 : 1;
    return `EMP-${String(nextNum).padStart(3, '0')}`;
  }
}

export const employeeProfileRepository = new EmployeeProfileRepository();
