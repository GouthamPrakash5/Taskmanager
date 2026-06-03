import { Types } from 'mongoose';
import { workflowRepository } from '@modules/workflow/infrastructure/repositories/workflow.repository';
import { projectRepository } from '@modules/projects/infrastructure/repositories/project.repository';
import { WORKFLOW_STAGE_ORDER } from '@modules/workflow/domain/workflowStages';
import { IWorkflowStage } from '@modules/workflow/infrastructure/models/workflowStage.model';
import { accessControlService } from '@modules/rbac/application/services/accessControl.service';
import { AuthenticatedUser } from '@shared/types/common.types';
import { AuthorizationError, ConflictError, NotFoundError } from '@shared/errors/AppError';
import { WorkflowStageStatus } from '@shared/constants/enums';
import { Permissions } from '@shared/constants/permissions';

export class WorkflowService {
  private formatStage(stage: IWorkflowStage) {
    const meta = WORKFLOW_STAGE_ORDER.find((s) => s.stage === stage.stage);
    return {
      id: stage._id.toString(),
      projectId: stage.projectId.toString(),
      stage: stage.stage,
      label: meta?.label ?? stage.stage,
      order: stage.order,
      status: stage.status,
      assigneeIds: stage.assigneeIds.map((id) => id.toString()),
      startedAt: stage.startedAt,
      submittedAt: stage.submittedAt,
      completedAt: stage.completedAt,
      notes: stage.notes,
      attachments: stage.attachments,
      createdAt: stage.createdAt,
      updatedAt: stage.updatedAt,
    };
  }

  private async assertProjectAccess(projectId: string, organizationId: string, actor: AuthenticatedUser) {
    const project = await projectRepository.findById(projectId, organizationId);
    if (!project) throw new NotFoundError('Project');

    const isMember = await projectRepository.isMember(projectId, actor.id, organizationId);
    if (!accessControlService.hasPermission(actor, Permissions.WORKFLOW_READ) && !isMember) {
      throw new AuthorizationError();
    }
    return project;
  }

  async listByProject(projectId: string, organizationId: string, actor: AuthenticatedUser) {
    await this.assertProjectAccess(projectId, organizationId, actor);
    const stages = await workflowRepository.findStagesByProject(projectId, organizationId);
    return stages.map((s) => this.formatStage(s));
  }

  async getStage(id: string, organizationId: string, actor: AuthenticatedUser) {
    const stage = await workflowRepository.findStageById(id, organizationId);
    if (!stage) throw new NotFoundError('Workflow stage');

    await this.assertProjectAccess(stage.projectId.toString(), organizationId, actor);
    return this.formatStage(stage);
  }

  async init(projectId: string, organizationId: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.PROJECTS_UPDATE)) {
      throw new AuthorizationError();
    }

    await this.assertProjectAccess(projectId, organizationId, actor);

    const existing = await workflowRepository.countStages(projectId, organizationId);
    if (existing > 0) throw new ConflictError('Workflow already initialized for this project');

    const stages = await workflowRepository.createStages(
      WORKFLOW_STAGE_ORDER.map((def) => ({
        organizationId: organizationId as unknown as Types.ObjectId,
        projectId: projectId as unknown as Types.ObjectId,
        stage: def.stage,
        order: def.order,
        status: def.order === 1 ? WorkflowStageStatus.NOT_STARTED : WorkflowStageStatus.NOT_STARTED,
        assigneeIds: [],
      })),
    );

    return stages.map((s) => this.formatStage(s));
  }

  async start(id: string, organizationId: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.WORKFLOW_SUBMIT)) {
      throw new AuthorizationError();
    }

    const stage = await workflowRepository.findStageById(id, organizationId);
    if (!stage) throw new NotFoundError('Workflow stage');

    const updated = await workflowRepository.updateStage(id, organizationId, {
      status: WorkflowStageStatus.IN_PROGRESS,
      startedAt: new Date(),
    });

    return this.formatStage(updated!);
  }

  async submit(id: string, organizationId: string, notes: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.WORKFLOW_SUBMIT)) {
      throw new AuthorizationError();
    }

    const stage = await workflowRepository.findStageById(id, organizationId);
    if (!stage) throw new NotFoundError('Workflow stage');

    const updated = await workflowRepository.updateStage(id, organizationId, {
      status: WorkflowStageStatus.SUBMITTED,
      submittedAt: new Date(),
      notes: notes || stage.notes,
    });

    return this.formatStage(updated!);
  }

  async approve(id: string, organizationId: string, comments: string, actor: AuthenticatedUser, client = false) {
    const perm = client ? Permissions.WORKFLOW_APPROVE_CLIENT : Permissions.WORKFLOW_APPROVE;
    if (!accessControlService.hasPermission(actor, perm)) {
      throw new AuthorizationError();
    }

    const stage = await workflowRepository.findStageById(id, organizationId);
    if (!stage) throw new NotFoundError('Workflow stage');

    const updated = await workflowRepository.updateStage(id, organizationId, {
      status: WorkflowStageStatus.APPROVED,
      completedAt: new Date(),
    });

    await workflowRepository.createApproval({
      organizationId: organizationId as unknown as Types.ObjectId,
      projectId: stage.projectId,
      stageId: stage._id,
      approverId: actor.id as unknown as Types.ObjectId,
      approverRole: client ? 'client' : 'internal',
      action: 'approved',
      comments,
    });

    const next = await workflowRepository.findStagesByProject(stage.projectId.toString(), organizationId);
    const nextStage = next.find((s) => s.order === stage.order + 1);
    if (nextStage && nextStage.status === WorkflowStageStatus.NOT_STARTED) {
      await workflowRepository.updateStage(nextStage._id.toString(), organizationId, {
        status: WorkflowStageStatus.IN_PROGRESS,
        startedAt: new Date(),
      });
    }

    return this.formatStage(updated!);
  }

  async reject(id: string, organizationId: string, comments: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.WORKFLOW_APPROVE)) {
      throw new AuthorizationError();
    }

    const stage = await workflowRepository.findStageById(id, organizationId);
    if (!stage) throw new NotFoundError('Workflow stage');

    const updated = await workflowRepository.updateStage(id, organizationId, {
      status: WorkflowStageStatus.REJECTED,
    });

    await workflowRepository.createApproval({
      organizationId: organizationId as unknown as Types.ObjectId,
      projectId: stage.projectId,
      stageId: stage._id,
      approverId: actor.id as unknown as Types.ObjectId,
      approverRole: 'internal',
      action: 'rejected',
      comments,
    });

    return this.formatStage(updated!);
  }

  async rework(id: string, organizationId: string, comments: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.WORKFLOW_APPROVE)) {
      throw new AuthorizationError();
    }

    const stage = await workflowRepository.findStageById(id, organizationId);
    if (!stage) throw new NotFoundError('Workflow stage');

    const updated = await workflowRepository.updateStage(id, organizationId, {
      status: WorkflowStageStatus.IN_PROGRESS,
      submittedAt: null,
    });

    await workflowRepository.createApproval({
      organizationId: organizationId as unknown as Types.ObjectId,
      projectId: stage.projectId,
      stageId: stage._id,
      approverId: actor.id as unknown as Types.ObjectId,
      approverRole: 'internal',
      action: 'rework',
      comments,
    });

    return this.formatStage(updated!);
  }

  async listApprovals(id: string, organizationId: string, actor: AuthenticatedUser) {
    const stage = await workflowRepository.findStageById(id, organizationId);
    if (!stage) throw new NotFoundError('Workflow stage');

    await this.assertProjectAccess(stage.projectId.toString(), organizationId, actor);

    const approvals = await workflowRepository.findApprovals(id, organizationId);
    return approvals.map((a) => ({
      id: a._id.toString(),
      action: a.action,
      comments: a.comments,
      approverRole: a.approverRole,
      approver: a.approverId,
      createdAt: a.createdAt,
    }));
  }
}

export const workflowService = new WorkflowService();
