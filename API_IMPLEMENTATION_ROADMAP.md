# JaduBazar — End-to-End API Implementation Roadmap

> **Target Codebase:** JaduBazar Customer App (React Native / Expo SDK 57 / React 19)  
> **API & State Architecture:** Redux Toolkit & RTK Query (`src/api/rtk/`)  
> **Backend Base URL:** `https://jaduerp.aamardokan.online/api/ecommerce`  
> **Guiding Principle:** **Zero UI Breakage**, non-blocking incremental rollout, preserving all native animations, layouts, and backward compatibility.

---

## Roadmap Overview & Execution Timeline

```
[Phase 1: Client Auth & Session] ──► [Phase 2: Saved Addresses]
                                             │
      ┌──────────────────────────────────────┴──────────────────────────────────────┐
      ▼                                      ▼                                      ▼
[Phase 3: Retail Vertical]          [Phase 4: Pharmacy Vertical]          [Phase 5: Food Delivery]
      │                                      │                                      │
      └──────────────────────────────────────┼──────────────────────────────────────┘
                                             ▼
                               [Phase 6: Grocery & Services]
                                             │
                                             ▼
                               [Phase 7: Universal Search & Offers]
                                             │
                                             ▼
                               [Phase 8: Cart Validation & Checkout]
                                             │
                                             ▼
                               [Phase 9: Order History, Tracking & Rider Chat]
```

---

## Phase 1: Client Authentication, Authorization & Session Management
> **Priority:** 🔴 P0 — Critical Foundation  
> **Focus:** Full user lifecycle, token persistence, Redux auth slice hydration, and Bearer token propagation.

### 1.1 Scope & Affected Components
- [LoginScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Auth/Login/LoginScreen.tsx) — Email/Phone + password form, Google Sign-in bridge.
- [RegisterScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Auth/Register/RegisterScreen.tsx) — Customer registration with name, email/phone, password.
- [ForgotPasswordScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Auth/ForgotPassword/ForgotPasswordScreen.tsx) — Password recovery OTP & new password reset.
- [MenuDrawerModal.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/common/Header/MenuDrawerModal.tsx) — Dynamic user greeting, profile thumbnail, and live Logout trigger.
- [ProfileScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Profile/ProfileScreen.tsx) (Settings Tab) — "Change Password" modal & account profile editor.
- [UserContext.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/context/UserContext.tsx) & [authSlice.ts](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/store/slices/authSlice.ts) — Two-way token sync and auto-injection into `baseApi.ts`.

### 1.2 Target API Hooks & Endpoints
| Action | Endpoint | RTK Hook |
|---|---|---|
| User Login | `POST /auth/login` | `useLoginMutation()` |
| User Register | `POST /auth/registration` | `useRegisterMutation()` |
| Current Session Check | `GET /auth/me` | `useGetMeQuery()`, `useLazyGetMeQuery()` |
| User Logout | `POST /auth/logout` | `useLogoutMutation()` |
| Change Password | `POST /auth/change-password` | `useChangePasswordMutation()` |
| Request Reset OTP | `POST /auth/forgetpassword` | `useForgotPasswordMutation()` |
| Confirm Password Reset | `POST /auth/resetpassword` | `useResetPasswordMutation()` |

### 1.3 Implementation Steps
1. **Connect Login Screen:** Wire `useLoginMutation()` into `LoginScreen.tsx`, handle `{ emailOrPhone, password }`, store JWT in `AsyncStorage`, dispatch `setCredentials()` to Redux.
2. **Connect Registration:** Wire `useRegisterMutation()` into `RegisterScreen.tsx`, auto-login upon successful creation.
3. **Connect Password Recovery:** Wire `useForgotPasswordMutation()` & `useResetPasswordMutation()` in `ForgotPasswordScreen.tsx`.
4. **Wire Logout:** Trigger `useLogoutMutation()` from `MenuDrawerModal.tsx` and `ProfileScreen.tsx` (clears storage, purges Redux cache, resets `authSlice`).
5. **Wire Profile Security:** Connect `useChangePasswordMutation()` in the Settings tab of `ProfileScreen.tsx`.

### 1.4 Acceptance & Test Criteria
- [ ] User can log in with valid credentials and receive JWT token.
- [ ] Bearer token is automatically attached to subsequent outgoing HTTP requests via `baseApi.ts`.
- [ ] `useGetMeQuery()` successfully populates customer name, email, and phone across the app.
- [ ] Logging out purges credentials from `AsyncStorage` and resets user state to Guest.

---

## Phase 2: Customer Address Book & Location Management
> **Priority:** 🔴 P0 — Essential for Checkout & Logistics  
> **Focus:** Full Address CRUD with default address selection.

### 2.1 Scope & Affected Components
- [ProfileScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Profile/ProfileScreen.tsx) (Addresses Tab) — Address book list, Add Address modal, Edit Address, Delete, and Set Default.
- [CheckoutScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Checkout/CheckoutScreen.tsx) — Live delivery address dropdown, auto-selecting the customer's default address.

### 2.2 Target API Hooks & Endpoints
| Action | Endpoint | RTK Hook |
|---|---|---|
| Fetch Saved Addresses | `GET /client/addresses` | `useGetAddressesQuery()` |
| Add New Address | `POST /client/addresses` | `useAddAddressMutation()` |
| Update Address | `PATCH /client/addresses/:id` | `useUpdateAddressMutation()` |
| Delete Address | `DELETE /client/addresses/:id` | `useDeleteAddressMutation()` |
| Set Default Address | `POST /client/addresses/:id/default` | `useSetDefaultAddressMutation()` |

### 2.3 Implementation Steps
1. **Profile Addresses Tab:** Replace `addressService.getAddresses()` with `useGetAddressesQuery()`.
2. **Mutations:** Wire `useAddAddressMutation()`, `useUpdateAddressMutation()`, `useDeleteAddressMutation()`, and `useSetDefaultAddressMutation()`. Tags (`providesTags: ['Addresses']`) will automatically re-fetch the list on modification.
3. **Checkout Screen:** Replace local hardcoded address inputs with a dropdown backed by `useGetAddressesQuery()`. Pre-select the address marked `isDefault: true`.

### 2.4 Acceptance & Test Criteria
- [ ] User can view list of saved addresses in Profile.
- [ ] Adding/editing an address updates the UI immediately via tag invalidation.
- [ ] Setting an address as default highlights it in both Profile and Checkout.

---

## Phase 3: Retail E-Commerce Vertical & Catalog Browsing
> **Priority:** 🟠 P1 — Core Product Storefront  
> **Focus:** Retail home feed, categories, product grids, and full product modal.

### 3.1 Scope & Affected Components
- [EcommercePage.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/EcommercePage.tsx) — Main Retail storefront container.
- Retail Sub-Sections:
  - [EcommerceHero.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/EcommerceHero.tsx)
  - [FlashDeals.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/FlashDeals.tsx)
  - [ShopByCategory.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/ShopByCategory.tsx)
  - [TrendyFashion.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/TrendyFashion.tsx)
  - [GadgetsAccessories.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/GadgetsAccessories.tsx)
  - [BeautyHealth.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/BeautyHealth.tsx)
  - [BestSellers.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/BestSellers.tsx)
- [ProductDetailView.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/product/ProductDetailView.tsx) — Single product details modal overlay.
- [CategoryScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Category/CategoryScreen.tsx) — Retail category filtering, sorting, and pagination.
- [CategoryBottomSheetModal.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Category/CategoryBottomSheetModal.tsx) — Header category drawer.

### 3.2 Target API Hooks & Endpoints
| Action | Endpoint | RTK Hook |
|---|---|---|
| Master Retail Home Feed | `GET /retail/home` | `useGetRetailHomeQuery()` |
| Retail Category Listing | `GET /retail/categories` | `useGetRetailCategoriesQuery()` |
| Product Grid & Filters | `GET /retail/products` | `useGetRetailProductsQuery(filters)` |
| Product Detail by Slug | `GET /retail/products/:slug` | `useGetRetailProductDetailQuery(slug)` |
| Brand Directory | `GET /retail/brands` | `useGetRetailBrandsQuery()` |
| Megamenu Hierarchy | `GET /retail/megamenu` | `useGetRetailMegamenuQuery()` |

### 3.3 Implementation Steps
1. **EcommercePage:** Replace the manual `retailService.getHome()` in `useEffect` with `useGetRetailHomeQuery()`.
2. **Propagate Data:** Pass live data (banners, flash deals, categories, featured products) down to child components. Preserve existing skeleton loaders while `isLoading` is true.
3. **ProductDetailView:** Use `useGetRetailProductDetailQuery(slug)` when opening a product modal to fetch live specifications, images, variants, and stock.
4. **CategoryScreen:** Connect `useGetRetailCategoriesQuery()` and `useGetRetailProductsQuery()` to support live filtering by category, price, and sorting.

### 3.4 Acceptance & Test Criteria
- [ ] Retail banners, flash deals, and category chips load from live ERP feed.
- [ ] Clicking a product opens `ProductDetailView` with live specs and pricing.
- [ ] CategoryScreen reflects live products and updates on category selection.

---

## Phase 4: Pharmacy Vertical & Prescription Workflow
> **Priority:** 🟠 P1 — Healthcare & Medical Storefront  
> **Focus:** Medicine catalog, generic groups, OTC products, and prescription photo upload.

### 4.1 Scope & Affected Components
- [PharmacyPage.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Pharmacy/PharmacyPage.tsx) — Main Pharmacy storefront.
- Pharmacy Sub-Sections:
  - [PharmacyHero.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Pharmacy/PharmacyHero.tsx)
  - [PharmacyPrescriptionBanner.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Pharmacy/PharmacyPrescriptionBanner.tsx)
  - [PharmacyProductSections.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Pharmacy/PharmacyProductSections.tsx)
  - [PharmacyShopByCategory.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Pharmacy/PharmacyShopByCategory.tsx)
- [PrescriptionUploadModal.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Pharmacy/PrescriptionUploadModal.tsx) — Prescription camera/gallery upload form.

### 4.2 Target API Hooks & Endpoints
| Action | Endpoint | RTK Hook |
|---|---|---|
| Pharmacy Combined Feed | Aggregated feed | `useGetPharmacyPageFeedQuery()` |
| Pharmacy Home Highlights | `GET /pharmacy/home` | `useGetPharmacyHomeQuery()` |
| Medicine & OTC Products | `GET /pharmacy/products` | `useGetPharmacyProductsQuery(params)` |
| Drug Groups & Categories | `GET /pharmacy/groups` | `useGetPharmacyGroupsQuery()` |
| Generics Directory | `GET /pharmacy/generics` | `useGetPharmacyGenericsQuery()` |
| Submit Prescription | `POST /pharmacy/prescriptions` | `useSubmitPrescriptionMutation()` |

### 4.3 Implementation Steps
1. **PharmacyPage Feed:** Replace `pharmacyService.getPharmacyPageFeed()` with `useGetPharmacyPageFeedQuery()`.
2. **Sections Distribution:** Distribute medicines, everyday wellness, baby care, and healthcare devices to sub-components.
3. **Prescription Upload Modal:** Connect `useSubmitPrescriptionMutation()` with patient details and prescription image upload.

### 4.4 Acceptance & Test Criteria
- [ ] Pharmacy medicines and product sections render live data.
- [ ] Prescription upload submits successfully and displays confirmation modal.

---

## Phase 5: Food Delivery Vertical
> **Priority:** 🟡 P2 — Restaurant & Cuisine Storefront  
> **Focus:** Restaurant listings, popular kitchens, cuisines, and dish menus.

### 5.1 Scope & Affected Components
- [FoodDeliveryPage.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/FoodDelivery/FoodDeliveryPage.tsx) — Main Food Delivery storefront.
- Food Sub-Sections:
  - [FoodHero.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/FoodDelivery/FoodHero.tsx)
  - [FoodPopularKitchens.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/FoodDelivery/FoodPopularKitchens.tsx)
  - [FoodFavouriteCuisines.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/FoodDelivery/FoodFavouriteCuisines.tsx)
  - [FoodAuthenticKacchi.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/FoodDelivery/FoodAuthenticKacchi.tsx)
  - [FoodFastFoodBurgers.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/FoodDelivery/FoodFastFoodBurgers.tsx)
  - [FoodHeavyDiscountCombos.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/FoodDelivery/FoodHeavyDiscountCombos.tsx)

### 5.2 Target API Hooks & Endpoints
| Action | Endpoint | RTK Hook |
|---|---|---|
| Master Food Feed | Aggregated feed | `useGetFoodPageFeedQuery()` |
| Food Home Highlights | `GET /food/home` | `useGetFoodHomeQuery()` |
| Kitchens & Restaurants | `GET /food/restaurants` | `useGetFoodRestaurantsQuery()` |
| Dishes & Platters Menu | `GET /food/dishes` | `useGetFoodDishesQuery(params)` |
| Food Cuisines & Categories | `GET /food/categories` | `useGetFoodCategoriesQuery()` |

### 5.3 Implementation Steps
1. **FoodDeliveryPage:** Replace `foodService.getFoodPageFeed()` with `useGetFoodPageFeedQuery()`.
2. **Propagate Data:** Feed restaurants, cuisines, and popular dishes to corresponding sub-sections.
3. **Cart Integration:** Ensure food items added to cart correctly preserve restaurant context and options.

### 5.4 Acceptance & Test Criteria
- [ ] Popular kitchens and food menus render live restaurant cards.
- [ ] Food dishes can be added to the cart seamlessly.

---

## Phase 6: Grocery & On-Demand Services Verticals
> **Priority:** 🟡 P2 — Groceries & Home Services  
> **Focus:** Daily grocery essentials and doorstep home service bookings.

### 6.1 Scope & Affected Components
- [GroceryPage.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Grocery/GroceryPage.tsx) — Grocery storefront.
- [ServicesPage.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Services/ServicesPage.tsx) — Services storefront.
- [ServiceDetailView.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Services/ServiceDetailView.tsx) — Service booking details modal.

### 6.2 Target API Endpoints
- Grocery: `GET /grocery/home`, `GET /grocery/products`, `GET /grocery/categories`
- Services: `GET /services/services`, `GET /services/slots`, `POST /services/book`

### 6.3 Implementation Steps
1. Inject Grocery and Services endpoints into `baseApi.ts` (`groceryApi.ts` and `servicesApi.ts`).
2. Replace static arrays in `GroceryPage.tsx` with live query hooks.
3. Replace mock listings in `ServicesPage.tsx` and connect `ServiceDetailView.tsx` slot booking.

---

## Phase 7: Multi-Vertical Universal Search & Promotional Offers
> **Priority:** 🟢 P3 — Product Discovery & Savings  
> **Focus:** Cross-vertical keyword search and coupon code validation.

### 7.1 Scope & Affected Components
- [SearchScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Search/SearchScreen.tsx) — Universal search input, recent searches, and multi-vertical results grid.
- [OffersScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Offers/OffersScreen.tsx) — Active coupons list with copy code and live validation.

### 7.2 Target API Hooks & Endpoints
| Action | Endpoint | RTK Hook |
|---|---|---|
| Search Retail Products | `GET /retail/products?search=...` | `useGetRetailProductsQuery({ search })` |
| Search Food Dishes | `GET /food/dishes?search=...` | `useGetFoodDishesQuery({ search })` |
| Search Pharmacy Medicines | `GET /pharmacy/products?search=...` | `useGetPharmacyProductsQuery({ search })` |
| Validate Promo Coupon | `POST /coupons/validate` | `useValidateCouponMutation()` |

### 7.3 Implementation Steps
1. **SearchScreen:** Implement debounced search input (300ms) querying across Retail, Food, and Pharmacy.
2. **OffersScreen:** Add coupon test validation button using `useValidateCouponMutation()`.

---

## Phase 8: Cart Validation, Checkout & Order Placement
> **Priority:** 🔴 P0 — Core Revenue Pipeline  
> **Focus:** Server-side price & stock verification, coupon application, and final order creation.

### 8.1 Scope & Affected Components
- [CartScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Cart/CartScreen.tsx) — Cart items, quantities, subtotal calculation, price validation.
- [CheckoutScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Checkout/CheckoutScreen.tsx) — Address selector, payment method, coupon input, and Place Order action.
- [OrderSuccessScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Checkout/OrderSuccessScreen.tsx) — Order confirmation and tracking redirect.

### 8.2 Target API Hooks & Endpoints
| Action | Endpoint | RTK Hook |
|---|---|---|
| Validate Cart Items & Stock | `POST /cart/validate` | `useValidateCartMutation()` |
| Apply & Validate Coupon | `POST /coupons/validate` | `useValidateCouponMutation()` |
| Create & Place Order | `POST /orders` | `useCreateOrderMutation()` |

### 8.3 Implementation Steps
1. **CartScreen:** Call `useValidateCartMutation()` when opening cart or proceeding to checkout to verify live prices and inventory.
2. **CheckoutScreen:** Wire `useValidateCouponMutation()` to apply discount to order summary.
3. **Place Order:** Wire `useCreateOrderMutation()` with `{ addressId, paymentMethod, items, couponCode }`, clear cart upon success, and navigate to `OrderSuccessScreen`.

---

## Phase 9: Order History, Live Order Tracking & Direct Rider Contact
> **Priority:** 🟢 P3 — Post-Purchase Experience  
> **Focus:** Live order status timeline, order cancellation, assigned rider info, and in-app rider chat.

### 9.1 Scope & Affected Components
- [OrdersScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Orders/OrdersScreen.tsx) — Orders list, status filters (Processing, Delivered, Cancelled), Re-order.
- [OrderTrackingScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Orders/OrderTrackingScreen.tsx) — Live 5-stage progress timeline, delivery countdown, assigned rider info.
- [RiderChatModal.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/order/RiderChatModal.tsx) — In-app messaging with delivery rider.
- [ProfileScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Profile/ProfileScreen.tsx) (Delivery Tab) — Active deliveries view.

### 9.2 Target API Hooks & Endpoints
| Action | Endpoint | RTK Hook |
|---|---|---|
| Fetch Customer Orders | `GET /orders` | `useGetOrdersQuery()` |
| Fetch Single Order Details | `GET /orders/:id` | `useGetOrderByIdQuery(id)` |
| Cancel Order | `POST /orders/:id/cancel` | `useCancelOrderMutation()` |
| Fetch Assigned Rider | `GET /orders/:id/rider` | `useGetRiderByOrderQuery(id)` |
| Send Rider Message | `POST /orders/:id/rider/chat` | `useSendRiderMessageMutation()` |
| Initiate Rider Call | `POST /orders/:id/rider/call` | `useCallRiderMutation()` |

### 9.3 Implementation Steps
1. **OrdersScreen:** Replace empty `useState([])` with `useGetOrdersQuery()`. Implement filter tabs and cancel action via `useCancelOrderMutation()`.
2. **OrderTrackingScreen:** Connect `useGetOrderByIdQuery(orderId)` and `useGetRiderByOrderQuery(orderId)` to render live status and rider details.
3. **RiderChatModal:** Wire `useSendRiderMessageMutation()` for in-app rider communication.

---

## Recommended Step-by-Step Rollout Checklist

| Phase | Milestone | Primary Files | Risk Level |
|:---:|---|---|:---:|
| **1** | Client Auth & Session Management | `LoginScreen`, `RegisterScreen`, `ForgotPasswordScreen`, `MenuDrawerModal` | Low |
| **2** | Customer Address Book | `ProfileScreen` (Addresses), `CheckoutScreen` (Address picker) | Low |
| **3** | Retail Storefront & Catalog | `EcommercePage` & sub-sections, `ProductDetailView`, `CategoryScreen` | Low |
| **4** | Pharmacy Vertical & Prescriptions | `PharmacyPage` & sub-sections, `PrescriptionUploadModal` | Low |
| **5** | Food Delivery Vertical | `FoodDeliveryPage` & sub-sections | Low |
| **6** | Grocery & On-Demand Services | `GroceryPage`, `ServicesPage`, `ServiceDetailView` | Low |
| **7** | Universal Search & Offers | `SearchScreen`, `OffersScreen` | Low |
| **8** | Cart Validation & Checkout | `CartScreen`, `CheckoutScreen`, `OrderSuccessScreen` | Medium |
| **9** | Order History & Live Tracking | `OrdersScreen`, `OrderTrackingScreen`, `RiderChatModal` | Low |
