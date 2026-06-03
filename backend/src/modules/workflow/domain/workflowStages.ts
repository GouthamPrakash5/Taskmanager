import { WorkflowStage } from '@shared/constants/enums';

export const WORKFLOW_STAGE_ORDER: { stage: WorkflowStage; order: number; label: string }[] = [
  { stage: WorkflowStage.INTAKE, order: 1, label: 'Intake Approval' },
  { stage: WorkflowStage.UIUX_DESIGN, order: 2, label: 'UI/UX Design' },
  { stage: WorkflowStage.DESIGN_APPROVAL, order: 3, label: 'Design Approval' },
  { stage: WorkflowStage.DEVELOPMENT, order: 4, label: 'Development' },
  { stage: WorkflowStage.TESTING, order: 5, label: 'Testing' },
  { stage: WorkflowStage.FINAL_APPROVAL, order: 6, label: 'Final Approval' },
  { stage: WorkflowStage.RELEASE, order: 7, label: 'Release' },
];
