import { UpdateQuery, Types } from 'mongoose';
import { IUser, UserModel } from '@modules/users/infrastructure/models/user.model';

const SENSITIVE_FIELDS =
  '+passwordHash +emailVerificationToken +emailVerificationExpires +passwordResetToken +passwordResetExpires';

export interface UserListQuery {
  organizationId: string;
  page: number;
  limit: number;
  search?: string;
  roleSlug?: string;
  departmentId?: string;
  teamId?: string;
  isActive?: boolean;
  managerId?: string;
}

export class UserRepository {
  async create(data: Partial<IUser>): Promise<IUser> {
    return UserModel.create(data);
  }

  async findById(id: string, organizationId?: string, includePassword = false): Promise<IUser | null> {
    const filter: Record<string, unknown> = { _id: id };
    if (organizationId) filter.organizationId = organizationId;

    const baseQuery = UserModel.findOne(filter)
      .populate('roleId', 'name slug permissions')
      .populate('departmentId', 'name code')
      .populate('teamId', 'name')
      .populate('managerId', 'firstName lastName email');

    if (includePassword) {
      return baseQuery.select(SENSITIVE_FIELDS).exec();
    }

    return baseQuery.exec();
  }

  async findByEmail(organizationId: string, email: string, includePassword = false): Promise<IUser | null> {
    let query = UserModel.findOne({ organizationId, email: email.toLowerCase() }).populate('roleId');
    if (includePassword) {
      return query.select(SENSITIVE_FIELDS).exec();
    }
    return query.exec();
  }

  async findByEmailGlobal(email: string, includePassword = false): Promise<IUser | null> {
    let query = UserModel.findOne({ email: email.toLowerCase(), isActive: true }).populate('roleId');
    if (includePassword) {
      return query.select(SENSITIVE_FIELDS).exec();
    }
    return query.exec();
  }

  async findByVerificationToken(tokenHash: string): Promise<IUser | null> {
    return UserModel.findOne({
      emailVerificationToken: tokenHash,
      emailVerificationExpires: { $gt: new Date() },
    })
      .select('+emailVerificationToken +emailVerificationExpires')
      .exec();
  }

  async findByResetToken(tokenHash: string): Promise<IUser | null> {
    return UserModel.findOne({
      passwordResetToken: tokenHash,
      passwordResetExpires: { $gt: new Date() },
    })
      .select('+passwordResetToken +passwordResetExpires +passwordHash')
      .exec();
  }

  async findByOrganization(query: UserListQuery): Promise<{ users: IUser[]; total: number }> {
    const filter: Record<string, unknown> = { organizationId: query.organizationId };

    if (query.roleSlug) filter.roleSlug = query.roleSlug;
    if (query.departmentId) filter.departmentId = query.departmentId;
    if (query.teamId) filter.teamId = query.teamId;
    if (query.isActive !== undefined) filter.isActive = query.isActive;
    if (query.managerId) filter.managerId = query.managerId;

    if (query.search) {
      filter.$or = [
        { firstName: { $regex: query.search, $options: 'i' } },
        { lastName: { $regex: query.search, $options: 'i' } },
        { email: { $regex: query.search, $options: 'i' } },
      ];
    }

    const skip = (query.page - 1) * query.limit;

    const [users, total] = await Promise.all([
      UserModel.find(filter)
        .populate('roleId', 'name slug')
        .populate('departmentId', 'name code')
        .populate('teamId', 'name')
        .populate('managerId', 'firstName lastName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .exec(),
      UserModel.countDocuments(filter),
    ]);

    return { users, total };
  }

  async updateById(id: string, organizationId: string, data: UpdateQuery<IUser>): Promise<IUser | null> {
    return UserModel.findOneAndUpdate({ _id: id, organizationId }, data, { new: true })
      .populate('roleId', 'name slug permissions')
      .populate('departmentId', 'name code')
      .populate('teamId', 'name')
      .populate('managerId', 'firstName lastName email')
      .exec();
  }

  async softDelete(id: string, organizationId: string): Promise<IUser | null> {
    return UserModel.findOneAndUpdate(
      { _id: id, organizationId },
      { deletedAt: new Date(), isActive: false },
      { new: true },
    ).exec();
  }

  async existsByEmail(organizationId: string, email: string, excludeId?: string): Promise<boolean> {
    const filter: Record<string, unknown> = { organizationId, email: email.toLowerCase() };
    if (excludeId) filter._id = { $ne: excludeId };
    return (await UserModel.countDocuments(filter)) > 0;
  }

  async countByTeam(teamId: string): Promise<number> {
    return UserModel.countDocuments({ teamId: new Types.ObjectId(teamId), isActive: true });
  }

  async countByDepartment(departmentId: string): Promise<number> {
    return UserModel.countDocuments({ departmentId: new Types.ObjectId(departmentId), isActive: true });
  }
}

export const userRepository = new UserRepository();

export type { IUser };
