import { createBrowserRouter } from 'react-router';
import Foundation from '../pages/Foundation.jsx';

// Lab pages exist only while developing; the production build drops them.
const labs = import.meta.env.DEV
  ? [
      {
        path: '/lab/model',
        HydrateFallback: () => null,
        lazy: async () => ({ Component: (await import('../pages/labs/ModelLab.jsx')).default }),
      },
    ]
  : [];

export const router = createBrowserRouter([{ path: '/', element: <Foundation /> }, ...labs]);
