import { Schema, model, Document, Types } from 'mongoose';
import { softDeletePlugin } from '@infrastructure/database/plugins/softDelete.plugin';
import { TicketCategory, TicketStatus, TaskPriority } from '@shared/constants/enums';

export interface ITicketSla {
  responseDueAt: Date | null;
  resolutionDueAt: Date | null;
  respondedAt: Date | null;
  resolvedAt: Date | null;
  breached: boolean;
}

export interface ITicketSatisfaction {
  rating: number | null;
  feedback: string;
  ratedAt: Date | null;
}

export interface ITicket extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  ticketNumber: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TaskPriority;
  projectId: Types.ObjectId;
  reporterId: Types.ObjectId;
  assigneeId: Types.ObjectId | null;
  status: TicketStatus;
  sla: ITicketSla;
  satisfaction: ITicketSatisfaction;
  tags: string[];
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ticketSchema = new Schema<ITicket>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    ticketNumber: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    category: { type: String, enum: Object.values(TicketCategory), default: TicketCategory.SUPPORT },
    priority: { type: String, enum: Object.values(TaskPriority), default: TaskPriority.MEDIUM },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    reporterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assigneeId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    status: { type: String, enum: Object.values(TicketStatus), default: TicketStatus.NEW, index: true },
    sla: {
      responseDueAt: { type: Date, default: null },
      resolutionDueAt: { type: Date, default: null },
      respondedAt: { type: Date, default: null },
      resolvedAt: { type: Date, default: null },
      breached: { type: Boolean, default: false },
    },
    satisfaction: {
      rating: { type: Number, default: null },
      feedback: { type: String, default: '' },
      ratedAt: { type: Date, default: null },
    },
    tags: [{ type: String }],
  },
  { timestamps: true },
);

ticketSchema.plugin(softDeletePlugin);

ticketSchema.index({ organizationId: 1, ticketNumber: 1 }, { unique: true });
ticketSchema.index({ organizationId: 1, projectId: 1, status: 1 });

export const TicketModel = model<ITicket>('Ticket', ticketSchema);
