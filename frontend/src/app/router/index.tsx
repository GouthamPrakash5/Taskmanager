import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '@/shared/components/layout/AppLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { RegisterPage } from '@/features/auth/pages/RegisterPage';
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage';
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { ProjectsPage } from '@/features/projects/pages/ProjectsPage';
import { ProjectDetailPage } from '@/features/projects/pages/ProjectDetailPage';
import { TasksPage } from '@/features/tasks/pages/TasksPage';
import { TaskCreatePage } from '@/features/tasks/pages/TaskCreatePage';
import { TaskDetailPage } from '@/features/tasks/pages/TaskDetailPage';
import { TicketsPage } from '@/features/tickets/pages/TicketsPage';
import { TicketCreatePage } from '@/features/tickets/pages/TicketCreatePage';
import { TicketDetailPage } from '@/features/tickets/pages/TicketDetailPage';
import { HrPage } from '@/features/hr/pages/HrPage';
import { NotificationsPage } from '@/features/notifications/pages/NotificationsPage';
import { ChatPage } from '@/features/chat/pages/ChatPage';
import { UsersPage } from '@/features/users/pages/UsersPage';
import { UserCreatePage } from '@/features/users/pages/UserCreatePage';
import { UserDetailPage } from '@/features/users/pages/UserDetailPage';
import { RolesPage } from '@/features/users/pages/RolesPage';
import { ROUTES } from '@/shared/constants/routes';

export const router = createBrowserRouter([
  {
    path: ROUTES.LOGIN,
    element: <LoginPage />,
  },
  {
    path: ROUTES.REGISTER,
    element: <RegisterPage />,
  },
  {
    path: ROUTES.FORGOT_PASSWORD,
    element: <ForgotPasswordPage />,
  },
  {
    path: ROUTES.RESET_PASSWORD,
    element: <ResetPasswordPage />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Navigate to={ROUTES.DASHBOARD} replace /> },
          { path: ROUTES.DASHBOARD, element: <DashboardPage /> },
          { path: ROUTES.PROJECTS, element: <ProjectsPage /> },
          { path: `${ROUTES.PROJECTS}/:id`, element: <ProjectDetailPage /> },
          { path: ROUTES.TASKS, element: <TasksPage /> },
          { path: ROUTES.TASKS_NEW, element: <TaskCreatePage /> },
          { path: `${ROUTES.TASKS}/:id`, element: <TaskDetailPage /> },
          { path: ROUTES.TICKETS, element: <TicketsPage /> },
          { path: ROUTES.TICKETS_NEW, element: <TicketCreatePage /> },
          { path: `${ROUTES.TICKETS}/:id`, element: <TicketDetailPage /> },
          { path: ROUTES.HR, element: <HrPage /> },
          { path: ROUTES.USERS, element: <UsersPage /> },
          { path: `${ROUTES.USERS}/new`, element: <UserCreatePage /> },
          { path: `${ROUTES.USERS}/:id`, element: <UserDetailPage /> },
          { path: ROUTES.ROLES, element: <RolesPage /> },
          { path: ROUTES.CHAT, element: <ChatPage /> },
          { path: ROUTES.NOTIFICATIONS, element: <NotificationsPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to={ROUTES.DASHBOARD} replace /> },
]);
