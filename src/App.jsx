import { createHashRouter, RouterProvider, useLocation } from "react-router-dom";
import {
  About, Cart, Checkout, Collection, Home, Layout, NotFound, Orders, Product, Saved, ScrollOnNavigation, Support,
} from "./brand/Storefront";

function StorefrontRoute() {
  const { pathname } = useLocation();
  return <LayoutWithScroll path={pathname} />;
}

function LayoutWithScroll({ path }) {
  return <><ScrollOnNavigation path={path} /><Layout /></>;
}

const router = createHashRouter([
  {
    path: "/",
    element: <StorefrontRoute />,
    children: [
      { index: true, element: <Home /> },
      { path: "collection", element: <Collection /> },
      { path: "product/:id", element: <Product /> },
      { path: "saved", element: <Saved /> },
      { path: "cart", element: <Cart /> },
      { path: "checkout", element: <Checkout /> },
      { path: "orders", element: <Orders /> },
      { path: "about", element: <About /> },
      { path: "support", element: <Support /> },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
