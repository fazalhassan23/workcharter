import './zod-config.js';
import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { createQueryClient } from './api/query-client.js';
import { App } from './App.js';
import './index.css';

const root = document.getElementById('root');
if (!root) {
  throw new Error('index.html is missing the #root element');
}

const queryClient = createQueryClient();
// a data router, which can hold back a move to another page; the routes are in App
const router = createBrowserRouter([{ path: '*', element: <App /> }]);

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
