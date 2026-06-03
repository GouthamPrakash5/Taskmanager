import { UpdateQuery } from 'mongoose';
import { WorkflowStageModel, IWorkflowStage } from '../models/workflowStage.model';
import { WorkflowApprovalModel, IWorkflowApproval } from '../models/workflowApproval.model';

export class WorkflowRepository {
  async findStagesByProject(projectId: string, organizationId: string): Promise<IWorkflowStage[]> {
    return WorkflowStageModel.find({ projectId, organizationId }).sort({ order: 1 }).exec();
  }

  async findStageById(id: string, organizationId: string): Promise<IWorkflowStage | null> {
    return WorkflowStageModel.findOne({ _id: id, organizationId }).exec();
  }

  async createStages(stages: Partial<IWorkflowStage>[]): Promise<IWorkflowStage[]> {
    return WorkflowStageModel.insertMany(stages) as unknown as IWorkflowStage[];
  }

  async countStages(projectId: string, organizationId: string): Promise<number> {
    return WorkflowStageModel.countDocuments({ projectId, organizationId });
  }

  async updateStage(id: string, organizationId: string, data: UpdateQuery<IWorkflowStage>): Promise<IWorkflowStage | null> {
    return WorkflowStageModel.findOneAndUpdate({ _id: id, organizationId }, data, { new: true }).exec();
  }

  async createApproval(data: Partial<IWorkflowApproval>): Promise<IWorkflowApproval> {
    return WorkflowApprovalModel.create(data);
  }

  async findApprovals(stageId: string, organizationId: string): Promise<IWorkflowApproval[]> {
    return WorkflowApprovalModel.find({ stageId, organizationId })
      .populate('approverId', 'firstName lastName email')
      .sort({ createdAt: -1 })
      .exec();
  }
}

export const workflowRepository = new WorkflowRepository();
