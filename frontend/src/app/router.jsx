import { createBrowserRouter } from 'react-router';
import Foundation from '../pages/Foundation.jsx';

const page = (path, load) => ({
  path,
  HydrateFallback: () => null,
  lazy: async () => ({ Component: (await load()).default }),
});

// Lab pages exist only while developing; the production build drops them.
const labs = import.meta.env.DEV
  ? [
      page('/lab/model', () => import('../pages/labs/ModelLab.jsx')),
      page('/lab/render', () => import('../pages/labs/RenderLab.jsx')),
      page('/design-lab/system', () => import('../pages/labs/SystemLab.jsx')),
      page('/design-lab', () => import('../pages/labs/DesignLab.jsx')),
      page('/brand-lab/logo', () => import('../pages/labs/LogoLab.jsx')),
      page('/brand-lab', () => import('../pages/labs/BrandLab.jsx')),
    ]
  : [];

export const router = createBrowserRouter([{ path: '/', element: <Foundation /> }, ...labs]);
