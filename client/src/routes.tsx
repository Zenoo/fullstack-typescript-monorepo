import React from 'react';
import { Navigate } from 'react-router';
import AdminLayout from './layouts/AdminLayout';
import DashboardLayout from './layouts/DashboardLayout/DashboardLayout';
import MainLayout from './layouts/MainLayout/MainLayout';

const HomeView = React.lazy(() => import('./views/HomeView'));
const AccountView = React.lazy(() => import('./views/account/AccountView/AccountView'));
const UserEditView = React.lazy(() => import('./views/admin/user/UserEditView'));
const UserListView = React.lazy(() => import('./views/admin/user/UserListView'));
const LoginView = React.lazy(() => import('./views/auth/LoginView'));
const NotFoundView = React.lazy(() => import('./views/errors/NotFoundView'));

const routes = [
  {
    path: 'app',
    element: <DashboardLayout />,
    children: [
      {
        path: 'home',
        element: <HomeView />,
      },
      {
        path: 'account',
        element: <AccountView />,
      },
      {
        path: 'admin',
        element: <AdminLayout />,
        children: [
          {
            path: 'user',
            children: [
              {
                path: 'list',
                element: <UserListView />,
              },
              {
                path: 'add',
                element: <UserEditView />,
              },
              {
                path: 'edit/:id',
                element: <UserEditView />,
              },
            ],
          },
        ],
      },
      {
        path: '*',
        element: <Navigate to="/404" />,
      },
    ],
  },
  {
    path: '/',
    element: <MainLayout />,
    children: [
      {
        path: 'login',
        element: <LoginView />,
      },
      {
        path: '404',
        element: <NotFoundView />,
      },
      {
        path: '/',
        element: <Navigate to="/login" />,
      },
      {
        path: '*',
        element: <Navigate to="/404" />,
      },
    ],
  },
];

export default routes;
