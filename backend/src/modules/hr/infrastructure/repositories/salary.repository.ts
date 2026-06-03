import { SalaryComponentModel, ISalaryComponent } from '../models/salaryComponent.model';
import { SalarySlipModel, ISalarySlip } from '../models/salarySlip.model';

export class SalaryRepository {
  async upsertComponent(data: Partial<ISalaryComponent>): Promise<ISalaryComponent> {
    await SalaryComponentModel.updateMany(
      { organizationId: data.organizationId, userId: data.userId, isActive: true },
      { isActive: false },
    );

    return SalaryComponentModel.create(data);
  }

  async findActiveComponent(userId: string, organizationId: string): Promise<ISalaryComponent | null> {
    return SalaryComponentModel.findOne({ userId, organizationId, isActive: true })
      .populate('userId', 'firstName lastName email')
      .exec();
  }

  async findAllComponents(organizationId: string, page: number, limit: number): Promise<{ items: ISalaryComponent[]; total: number }> {
    const filter = { organizationId, isActive: true };
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      SalaryComponentModel.find(filter).populate('userId', 'firstName lastName email').skip(skip).limit(limit).exec(),
      SalaryComponentModel.countDocuments(filter),
    ]);
    return { items, total };
  }

  async createSlip(data: Partial<ISalarySlip>): Promise<ISalarySlip> {
    return SalarySlipModel.create(data);
  }

  async findSlipById(id: string, organizationId: string): Promise<ISalarySlip | null> {
    return SalarySlipModel.findOne({ _id: id, organizationId })
      .populate('userId', 'firstName lastName email')
      .exec();
  }

  async findSlipByUserMonth(userId: string, organizationId: string, month: number, year: number): Promise<ISalarySlip | null> {
    return SalarySlipModel.findOne({ userId, organizationId, month, year }).exec();
  }

  async findSlipsByUser(userId: string, organizationId: string, page: number, limit: number): Promise<{ items: ISalarySlip[]; total: number }> {
    const filter = { userId, organizationId };
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      SalarySlipModel.find(filter).sort({ year: -1, month: -1 }).skip(skip).limit(limit).exec(),
      SalarySlipModel.countDocuments(filter),
    ]);
    return { items, total };
  }

  async findAllSlips(organizationId: string, page: number, limit: number): Promise<{ items: ISalarySlip[]; total: number }> {
    const filter = { organizationId };
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      SalarySlipModel.find(filter).populate('userId', 'firstName lastName email').sort({ year: -1, month: -1 }).skip(skip).limit(limit).exec(),
      SalarySlipModel.countDocuments(filter),
    ]);
    return { items, total };
  }
}

export const salaryRepository = new SalaryRepository();
