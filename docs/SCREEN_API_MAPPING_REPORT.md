# JaduBazar — Complete Master Screen & Component API Mapping Report

> **Target Codebase:** JaduBazar Customer App  
> **API Layer:** Redux Toolkit Query (`baseApi`) & Typed Hooks (`useAppSelector`, `useAppDispatch`)  
> **Backend Base URL:** `https://jaduerp.aamardokan.online/api/ecommerce`  
> **Coverage:** 100% Complete Audit — All 15 Screens, 5 Storefront Verticals & 6 Global Modals  

---

## 1. Exhaustive Architecture Hierarchy

```
App Navigation Tree (MainNavigator & BottomTabNavigator)
├── 1. SplashScreen (src/screens/Splash/SplashScreen.tsx)
├── 2. Auth Flow (src/screens/Auth/)
│   ├── LoginScreen (src/screens/Auth/Login/LoginScreen.tsx)
│   ├── RegisterScreen (src/screens/Auth/Register/RegisterScreen.tsx)
│   ├── ForgotPasswordScreen (src/screens/Auth/ForgotPassword/ForgotPasswordScreen.tsx)
│   └── useGoogleSignIn Hook (src/screens/Auth/useGoogleSignIn.ts)
├── 3. HomeScreen Hub (src/screens/Home/HomeScreen.tsx)
│   ├── Retail E-Commerce Page (src/components/Ecommerce/EcommercePage.tsx) [12 Sub-sections]
│   ├── Food Delivery Page (src/components/FoodDelivery/FoodDeliveryPage.tsx) [11 Sub-sections]
│   ├── Pharmacy Page (src/components/Pharmacy/PharmacyPage.tsx) [6 Sub-sections]
│   ├── Grocery Page (src/components/Grocery/GroceryPage.tsx)
│   └── Services Page (src/components/Services/ServicesPage.tsx)
├── 4. CategoryScreen (src/screens/Category/CategoryScreen.tsx)
├── 5. SearchScreen (src/screens/Search/SearchScreen.tsx)
├── 6. OffersScreen (src/screens/Offers/OffersScreen.tsx)
├── 7. WishlistScreen (src/screens/Wishlist/WishlistScreen.tsx)
├── 8. CartScreen (src/screens/Cart/CartScreen.tsx)
├── 9. CheckoutScreen (src/screens/Checkout/CheckoutScreen.tsx)
├── 10. OrderSuccessScreen (src/screens/Checkout/OrderSuccessScreen.tsx)
├── 11. OrdersScreen (src/screens/Orders/OrdersScreen.tsx)
├── 12. OrderTrackingScreen (src/screens/Orders/OrderTrackingScreen.tsx)
├── 13. ProfileScreen (src/screens/Profile/ProfileScreen.tsx) [5 Internal Views]
├── 14. NotificationsScreen (src/screens/Notifications/NotificationsScreen.tsx)
└── Global Modals & Interactive Overlays
    ├── ProductDetailView (src/components/product/ProductDetailView.tsx)
    ├── ServiceDetailView (src/components/Services/ServiceDetailView.tsx)
    ├── CategoryBottomSheetModal (src/components/Category/CategoryBottomSheetModal.tsx)
    ├── PrescriptionUploadModal (src/components/Pharmacy/PrescriptionUploadModal.tsx)
    ├── RiderChatModal (src/components/order/RiderChatModal.tsx)
    └── MenuDrawerModal (src/components/common/Header/MenuDrawerModal.tsx)
```

---

## 2. Complete Screen-by-Screen Mapping Matrix

### Flow A: Customer Authentication & Onboarding
| # | Screen Name | File Path | Current Status | Target API Endpoints | Target Redux RTK Hook | Implementation Action |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **SplashScreen** | [src/screens/Splash/SplashScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Splash/SplashScreen.tsx) | App startup branding | `/connection` | `useCheckConnectionQuery()` | Verifies live backend ERP health on initial load. |
| **2** | **LoginScreen** | [src/screens/Auth/Login/LoginScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Auth/Login/LoginScreen.tsx) | Legacy `authService.login` | `POST /auth/login` | `useLoginMutation()` | Submits `{ emailOrPhone, password }`, stores JWT in storage, dispatches `setCredentials` to Redux. |
| **3** | **RegisterScreen** | [src/screens/Auth/Register/RegisterScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Auth/Register/RegisterScreen.tsx) | Legacy `authService.register` | `POST /auth/registration` | `useRegisterMutation()` | Submits `{ name, email, phone, password }`, auto-authenticates into Redux session. |
| **4** | **ForgotPasswordScreen** | [src/screens/Auth/ForgotPassword/ForgotPasswordScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Auth/ForgotPassword/ForgotPasswordScreen.tsx) | Legacy `authService.forgotPassword` | `POST /auth/forgetpassword`, `POST /auth/resetpassword` | `useForgotPasswordMutation()`, `useResetPasswordMutation()` | Submits email/phone to trigger password reset OTP/email. |

---

### Flow B: Master Storefront Hub & 5 Category Pages
| # | Screen / Page | File Path | Current Status | Target API Endpoints | Target Redux RTK Hook | Implementation Action |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| **5** | **HomeScreen** | [src/screens/Home/HomeScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Home/HomeScreen.tsx) | Category switcher hub | Coordinated by child pages | Coordinated by child pages | Switches active storefront between Retail, Food, Pharmacy, Grocery, and Services without remounting. |
| **5a** | **EcommercePage (Retail)** | [src/components/Ecommerce/EcommercePage.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/EcommercePage.tsx) | Legacy `retailService.getHome()` in `useEffect` | `GET /retail/home` | `useGetRetailHomeQuery()` | Distributes live hero banner, promo badges, flash deals, categories, gadgets, fashion, beauty, and best sellers. |
| **5b** | **FoodDeliveryPage (Food)** | [src/components/FoodDelivery/FoodDeliveryPage.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/FoodDelivery/FoodDeliveryPage.tsx) | Legacy `foodService.getFoodPageFeed()` | `GET /food/home`, `GET /food/restaurants`, `GET /food/dishes` | `useGetFoodPageFeedQuery()` | Distributes live hero promo, favourite cuisines, top rated kitchens, authentic kacchi, and burger platters. |
| **5c** | **PharmacyPage (Pharmacy)** | [src/components/Pharmacy/PharmacyPage.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Pharmacy/PharmacyPage.tsx) | Legacy `pharmacyService.getPharmacyPageFeed()` | `GET /pharmacy/home`, `GET /pharmacy/products`, `GET /pharmacy/groups` | `useGetPharmacyPageFeedQuery()` | Distributes live pharmacy hero, prescription banner, everyday medicines, baby care, and medical devices. |
| **5d** | **GroceryPage (Grocery)** | [src/components/Grocery/GroceryPage.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Grocery/GroceryPage.tsx) | Legacy service call | `GET /grocery/home`, `GET /grocery/products`, `GET /grocery/categories` | Injected into `baseApi` | Powers daily essentials, fresh produce, dairy, bakery, meat, and cleaning items. |
| **5e** | **ServicesPage (Services)** | [src/components/Services/ServicesPage.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Services/ServicesPage.tsx) | Legacy service call | `GET /services/services`, `GET /services/slots` | Injected into `baseApi` | Powers doorstep appliance repair, laundry, home cleaning, and booking timeslots. |

---

### Flow C: Exploration, Search & Catalog Browsing
| # | Screen Name | File Path | Current Status | Target API Endpoints | Target Redux RTK Hook | Implementation Action |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| **6** | **CategoryScreen** | [src/screens/Category/CategoryScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Category/CategoryScreen.tsx) | Legacy `retailService` + `foodService` | `GET /retail/products`, `GET /retail/categories`, `GET /food/dishes`, `GET /food/categories` | `useGetRetailProductsQuery()`, `useGetRetailCategoriesQuery()`, `useGetFoodDishesQuery()`, `useGetFoodCategoriesQuery()` | Category tabs, multi-vertical filter, sorting (*price, rating, newest*), and catalog grid. |
| **7** | **SearchScreen** | [src/screens/Search/SearchScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Search/SearchScreen.tsx) | Static in-memory mock array | `GET /retail/products?search=...`, `GET /food/dishes?search=...`, `GET /pharmacy/products?search=...` | `useGetRetailProductsQuery({ search })`, `useGetFoodDishesQuery({ search })`, `useGetPharmacyProductsQuery({ search })` | Dynamic multi-vertical search querying products across Retail, Food, and Pharmacy in real-time. |
| **8** | **OffersScreen** | [src/screens/Offers/OffersScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Offers/OffersScreen.tsx) | Static coupons array | `POST /coupons/validate` | `useValidateCouponMutation()` | Displays active promotional discount coupons with copy code and live test validation. |
| **9** | **WishlistScreen** | [src/screens/Wishlist/WishlistScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Wishlist/WishlistScreen.tsx) | Local observable `wishlistStore` | Bridged with `wishlistSlice` | `useAppSelector(selectWishlistItems)`, `useAppDispatch()` | Customer saved wishlist items with "Add to Cart" and "Add All to Cart" triggers. |

---

### Flow D: Shopping Cart, Checkout & Order Lifecycle
| # | Screen Name | File Path | Current Status | Target API Endpoints | Target Redux RTK Hook | Implementation Action |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| **10** | **CartScreen** | [src/screens/Cart/CartScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Cart/CartScreen.tsx) | Local observable `cartStore` | `POST /cart/validate` | `useAppSelector(selectCartItems)`, `useValidateCartMutation()` | Cart items state, item checkboxes, subtotal calculations, price validation. |
| **11** | **CheckoutScreen** | [src/screens/Checkout/CheckoutScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Checkout/CheckoutScreen.tsx) | OpenStreetMap GPS + manual fields | `GET /client/addresses`, `POST /coupons/validate`, `POST /orders` | `useGetAddressesQuery()`, `useValidateCouponMutation()`, `useAppSelector(selectCartItems)` | Dropdown address picker, real-time coupon validation, live stock verification, place order. |
| **12** | **OrderSuccessScreen** | [src/screens/Checkout/OrderSuccessScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Checkout/OrderSuccessScreen.tsx) | Displays order confirmation params | `GET /orders/:id` | `useGetOrderByIdQuery(orderId)` | Renders order ID, total paid, delivery estimate, with "Track Order" and "Continue Shopping" actions. |
| **13** | **OrdersScreen** | [src/screens/Orders/OrdersScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Orders/OrdersScreen.tsx) | Static empty array `[]` | `GET /orders`, `POST /orders/:id/cancel` | `useGetOrdersQuery()`, `useCancelOrderMutation()` | Live customer orders list, status filters (*Processing, Delivered, Cancelled*), Re-order action. |
| **14** | **OrderTrackingScreen** | [src/screens/Orders/OrderTrackingScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Orders/OrderTrackingScreen.tsx) | Hardcoded rider details & step `2` | `GET /orders/:id`, `GET /orders/:id/rider` | `useGetOrderByIdQuery(orderId)`, `useGetRiderByOrderQuery(orderId)` | Live order progress timeline (Confirmed -> Preparing -> Ready -> Out -> Delivered), assigned rider info, Call Rider, and in-app Chat. |

---

### Flow E: Customer Account & Profile
| # | Screen Name | File Path | Current Status | Target API Endpoints | Target Redux RTK Hook | Implementation Action |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| **15** | **ProfileScreen** | [src/screens/Profile/ProfileScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Profile/ProfileScreen.tsx) | Legacy `addressService` & local state | `GET /auth/me`, `GET /client/addresses`, `POST /client/addresses`, `PATCH /client/addresses/:id`, `DELETE /client/addresses/:id`, `POST /client/addresses/:id/default`, `POST /auth/change-password`, `GET /orders` | `useGetAddressesQuery()`, `useAddAddressMutation()`, `useUpdateAddressMutation()`, `useDeleteAddressMutation()`, `useSetDefaultAddressMutation()`, `useChangePasswordMutation()`, `useGetOrdersQuery()` | Powers: Dashboard stats (active orders, saved addresses count), Saved Addresses CRUD, Settings (profile editing, change password modal), Delivery Orders view, and Review logs. |
| **16** | **NotificationsScreen** | [src/screens/Notifications/NotificationsScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Notifications/NotificationsScreen.tsx) | Static empty array | Internal notifications state | Ready for order alerts and push tracking logs | Notification history for promo alerts, order status updates, and tracking logs. |

---

### Flow F: Global Modals & Interactive Overlays
| # | Modal / Overlay Name | File Path | Current Status | Target API Endpoints | Target Redux RTK Hook | Implementation Action |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| **M1** | **ProductDetailView** | [src/components/product/ProductDetailView.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/product/ProductDetailView.tsx) | Fed by `ProductContext` | `GET /retail/products/:slug` | `useGetRetailProductDetailQuery(slug)` | Full modal overlay showing sizes, color swatches, stock availability, and Add to Cart. |
| **M2** | **ServiceDetailView** | [src/components/Services/ServiceDetailView.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Services/ServiceDetailView.tsx) | Fed by `ServiceContext` | `GET /services/services` | Custom RTK query or baseApi | Service description, pricing, warranty, and booking slots modal. |
| **M3** | **CategoryBottomSheetModal** | [src/components/Category/CategoryBottomSheetModal.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Category/CategoryBottomSheetModal.tsx) | Hybrid static + API fetch | `GET /retail/categories`, `GET /food/categories` | `useGetRetailCategoriesQuery()`, `useGetFoodCategoriesQuery()` | Global category bottom sheet accessible from header. |
| **M4** | **PrescriptionUploadModal** | [src/components/Pharmacy/PrescriptionUploadModal.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Pharmacy/PrescriptionUploadModal.tsx) | Legacy `pharmacyService.submitPrescription()` | `POST /pharmacy/prescriptions` | `useSubmitPrescriptionMutation()` | Camera/gallery image picker, patient name, age, address, and prescription submission. |
| **M5** | **RiderChatModal** | [src/components/order/RiderChatModal.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/order/RiderChatModal.tsx) | UI modal | `GET /orders/:id/rider`, `POST /orders/:id/rider/chat` | `useGetRiderByOrderQuery(orderId)` | In-app live chat modal connecting customer directly to assigned delivery rider. |
| **M6** | **MenuDrawerModal** | [src/components/common/Header/MenuDrawerModal.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/common/Header/MenuDrawerModal.tsx) | Global drawer menu | `POST /auth/logout` | `useLogoutMutation()`, `useAppSelector(selectCurrentUser)` | Slide-out side menu showing customer profile, language switcher, dark mode toggle, and logout button. |
