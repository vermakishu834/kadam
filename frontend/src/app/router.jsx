import { createBrowserRouter } from 'react-router';
import Home from '../pages/home/Home.jsx';
import Shell from './Shell.jsx';
import Crash from '../pages/notfound/Crash.jsx';

const page = (path, load) => ({
  path,
  HydrateFallback: () => null,
  lazy: async () => ({ Component: (await load()).default }),
});

// Lab pages exist only while developing; the production build drops them.
const labs = import.meta.env.DEV
  ? [
      page('/lab/model', () => import('../pages/labs/ModelLab.jsx')),
      page('/lab/ar', () => import('../pages/labs/ArLab.jsx')),
      page('/lab/products', () => import('../pages/labs/ProductLab.jsx')),
      page('/lab/motion', () => import('../pages/labs/MotionLab.jsx')),
      page('/design-lab/system', () => import('../pages/labs/SystemLab.jsx')),
      page('/design-lab', () => import('../pages/labs/DesignLab.jsx')),
      page('/brand-lab/logo', () => import('../pages/labs/LogoLab.jsx')),
      page('/brand-lab', () => import('../pages/labs/BrandLab.jsx')),
    ]
  : [];

// Outside the shell: this page must be empty and transparent.
const bare = import.meta.env.DEV
  ? [page('/lab/render', () => import('../pages/labs/RenderLab.jsx')), page('/lab/look', () => import('../pages/labs/LookLab.jsx'))]
  : [];

export const router = createBrowserRouter([
  { element: <Shell />, errorElement: <Crash />, HydrateFallback: () => null, children: [{ path: '/', element: <Home /> }, page('/shop', () => import('../pages/shop/Shop.jsx')), page('/product/:slug', () => import('../pages/product/Product.jsx')), page('/customize/:slug?', () => import('../pages/customize/Customize.jsx')), page('/lookbook', () => import('../pages/lookbook/Lookbook.jsx')), page('/brand', () => import('../pages/brand/Brand.jsx')), page('/size-guide', () => import('../pages/size/SizeGuide.jsx')), page('/bag', () => import('../pages/bag/Bag.jsx')), page('/checkout', () => import('../pages/checkout/Checkout.jsx')), page('/orders', () => import('../pages/orders/Orders.jsx')), page('/orders/:orderNo', () => import('../pages/orders/Order.jsx')), page('/login', () => import('../pages/account/Login.jsx')), page('/signup', () => import('../pages/account/Signup.jsx')), page('/d/:shareId', () => import('../pages/share/Share.jsx')), page('/admin', () => import('../pages/admin/Dashboard.jsx')), page('/admin/products', () => import('../pages/admin/Products.jsx')), page('/admin/products/:slug', () => import('../pages/admin/ProductEdit.jsx')), page('/admin/orders', () => import('../pages/admin/Orders.jsx')), page('/admin/orders/:orderNo', () => import('../pages/admin/OrderDetail.jsx')), page('/admin/users', () => import('../pages/admin/Users.jsx')), page('/admin/audit', () => import('../pages/admin/Audit.jsx')), ...labs, page('*', () => import('../pages/notfound/NotFound.jsx'))] },
  ...bare,
]);
