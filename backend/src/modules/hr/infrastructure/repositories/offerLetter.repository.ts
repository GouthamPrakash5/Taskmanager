import { UpdateQuery } from 'mongoose';
import { OfferLetterModel, IOfferLetter } from '../models/offerLetter.model';
import { OfferLetterStatus } from '@shared/constants/enums';

export interface OfferLetterListQuery {
  organizationId: string;
  page: number;
  limit: number;
  status?: OfferLetterStatus;
}

export class OfferLetterRepository {
  async create(data: Partial<IOfferLetter>): Promise<IOfferLetter> {
    return OfferLetterModel.create(data);
  }

  async findById(id: string, organizationId: string): Promise<IOfferLetter | null> {
    return OfferLetterModel.findOne({ _id: id, organizationId }).exec();
  }

  async findByOrganization(query: OfferLetterListQuery): Promise<{ items: IOfferLetter[]; total: number }> {
    const filter: Record<string, unknown> = { organizationId: query.organizationId };
    if (query.status) filter.status = query.status;

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      OfferLetterModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit).exec(),
      OfferLetterModel.countDocuments(filter),
    ]);
    return { items, total };
  }

  async updateById(id: string, organizationId: string, data: UpdateQuery<IOfferLetter>): Promise<IOfferLetter | null> {
    return OfferLetterModel.findOneAndUpdate({ _id: id, organizationId }, data, { new: true }).exec();
  }
}

export const offerLetterRepository = new OfferLetterRepository();
