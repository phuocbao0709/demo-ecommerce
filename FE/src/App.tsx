import { Route, Routes } from "react-router-dom";
import { AppLayout } from "@/shared/components/layout/AppLayout";
import { AuthLayout } from "@/modules/auth/components/AuthLayout";
import { ProtectedRoute } from "@/modules/auth/components/ProtectedRoute";
import { LoginPage } from "@/modules/auth/pages/LoginPage";
import { RegisterPage } from "@/modules/auth/pages/RegisterPage";
import { ForgotPasswordPage } from "@/modules/auth/pages/ForgotPasswordPage";
import { LogoutPage } from "@/modules/auth/pages/LogoutPage";
import { MePage } from "@/modules/auth/pages/MePage";
import { HomePage } from "@/modules/home/pages/HomePage";
import { CategoryPage } from "@/modules/category/pages/CategoryPage";
import { CartPage } from "@/modules/cart/pages/CartPage";
import { CheckoutSuccessPage } from "@/modules/cart/pages/CheckoutSuccessPage";
import { CheckoutCancelPage } from "@/modules/cart/pages/CheckoutCancelPage";
import { OrdersPage } from "@/modules/order/pages/OrdersPage";
import { OrderDetailPage } from "@/modules/order/pages/OrderDetailPage";
import { AdminProductsPage } from "@/modules/admin/pages/AdminProductsPage";
import { ProfilePage } from "@/modules/profile/pages/ProfilePage";
import { ProductDetailPage } from "@/modules/product/pages/ProductDetailPage";
import { FavoritesPage } from "@/modules/favorites/pages/FavoritesPage";
import { NotFoundPage } from "@/shared/pages/NotFoundPage";

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/categories" element={<CategoryPage />} />
      <Route path="/favorites" element={<FavoritesPage />} />
      <Route path="/products/:slug" element={<ProductDetailPage />} />
      <Route path="/cart" element={<CartPage />} />
      <Route path="/checkout/success" element={<CheckoutSuccessPage />} />
      <Route path="/checkout/cancel" element={<CheckoutCancelPage />} />
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminProductsPage />} />
      </Route>

      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<AuthLayout />}>
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      </Route>
      <Route path="/logout" element={<LogoutPage />} />

      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/me" element={<MePage />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/orders/:id" element={<OrderDetailPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
