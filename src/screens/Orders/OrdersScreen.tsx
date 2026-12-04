import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  Modal,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { rootNavigate, navigationRef } from '../../navigation/navigationRef';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useMenuDrawer } from '../../context/MenuDrawerContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText as Text } from '../../components/common/AppText';
import { useGetOrdersQuery, useLazyGetOrderInvoiceQuery } from '../../api/rtk/orderApi';
import { cartStore } from '../../store/cartStore';
import { API_BASE_URL, resolveImageUrl, extractItemImage } from '../../api/config';
import { realtimeWs } from '../../api/websocketClient';
import { downloadOrderInvoicePdf } from '../../utils/invoiceDownload';
import { CancelOrderModal } from '../../components/order';
import { formatAmount } from '../../utils/formatPrice';

export interface OrderProduct {
  id: string;
  name: string;
  nameBn: string;
  quantity: number;
  price: number;
  image: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  date: string;
  status: 'PROCESSING' | 'DELIVERED' | 'CANCELLED';
  rawStatus?: string;
  step?: number;
  canCancel?: boolean;
  isCancelPending?: boolean;
  cancellationStatus?: string;
  cancellationRequest?: any;
  statusTextEn: string;
  statusTextBn: string;
  items: OrderProduct[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  totalAmount: number;
  paymentMethod: string;
  paymentMethodBn: string;
  deliveryAddress: string;
  expectedDelivery?: string;
  isFinished?: boolean;
}

const parseDeliveryAddress = (addr: any): string => {
  if (!addr) return 'Dhaka, Bangladesh';
  if (typeof addr === 'string') return addr.trim() || 'Dhaka, Bangladesh';
  if (typeof addr === 'object') {
    const parts = [
      addr.addressLine || addr.address || addr.street,
      addr.city,
      addr.district,
    ].filter(Boolean);
    if (parts.length > 0) return parts.join(', ');
    if (addr.recipientName) return `${addr.recipientName}${addr.phone ? ` (${addr.phone})` : ''}`.trim();
  }
  return 'Dhaka, Bangladesh';
};

export const OrdersScreen: React.FC<any> = ({ navigation: propNav }) => {
  const { isDarkMode } = useTheme();
  const { isBangla, t } = useLanguage();
  const { openAccountSideDrawer } = useMenuDrawer();

  const nav = propNav || {
    canGoBack: () => (navigationRef.isReady() && navigationRef.canGoBack ? navigationRef.canGoBack() : false),
    goBack: () => {
      if (navigationRef.isReady() && navigationRef.canGoBack()) {
        navigationRef.goBack();
      } else {
        rootNavigate('HomeTab');
      }
    },
    navigate: (screen: string, params?: any) => rootNavigate(screen, params),
  };

  const { data: rtkOrders, isLoading: isOrdersLoading, refetch: refetchOrders } = useGetOrdersQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const [triggerGetInvoice, { isLoading: isInvoiceLoading }] = useLazyGetOrderInvoiceQuery();

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [activeTab, setActiveTab] = useState<'ALL' | 'PENDING' | 'COMPLETED' | 'CANCELLED'>('ALL');
  const [selectedTrackingOrder, setSelectedTrackingOrder] = useState<OrderRecord | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [selectedCancelOrder, setSelectedCancelOrder] = useState<OrderRecord | null>(null);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);

  useEffect(() => {
    if (propNav?.addListener) {
      const unsubscribe = propNav.addListener('focus', () => {
        try {
          refetchOrders?.();
        } catch (e) {}
      });
      return unsubscribe;
    }
  }, [propNav, refetchOrders]);

  useEffect(() => {
    const rawList = Array.isArray(rtkOrders)
      ? rtkOrders
      : Array.isArray((rtkOrders as any)?.orders)
      ? (rtkOrders as any).orders
      : Array.isArray((rtkOrders as any)?.data)
      ? (rtkOrders as any).data
      : [];

    if (rawList && rawList.length > 0) {
      const mapped: OrderRecord[] = rawList.map((o: any) => {
        const rawStatus = String(o.status || o.rawStatus || '').toUpperCase().trim();
        const deliveryStatus = String(o.deliveryStatus || '').toUpperCase().trim();
        const cancelStatus = String(o.cancellationStatus || o.cancellationRequest?.status || '').toUpperCase().trim();
        const isCancelPending =
          Boolean(o.cancellationRequest?.requested) ||
          cancelStatus === 'PENDING' ||
          cancelStatus === 'PENDING_APPROVAL';

        // Step determination:
        // Step 1: PENDING, ORDER_PLACED, PLACED, NEW, DRAFT, SUBMITTED
        // Step 2: CONFIRMED, ACCEPTED, PROCESSING
        // Step 3: PREPARING, PREPARING_TO_SHIP, PACKED
        // Step 4: SHIPPED, OUT_FOR_DELIVERY, ON_THE_WAY
        // Step 5: DELIVERED
        let step = 1;
        if (['DELIVERED', 'COMPLETED', 'FINISHED'].includes(rawStatus) || deliveryStatus === 'DELIVERED') {
          step = 5;
        } else if (
          ['SHIPPED', 'OUT_FOR_DELIVERY', 'ON_THE_WAY', 'IN_TRANSIT', 'DISPATCHED'].includes(rawStatus) ||
          ['PICKED_UP', 'ON_WAY'].includes(deliveryStatus)
        ) {
          step = 4;
        } else if (['PREPARING', 'PREPARING_TO_SHIP', 'PACKED', 'READY', 'COOKING'].includes(rawStatus)) {
          step = 3;
        } else if (
          ['CONFIRMED', 'ACCEPTED', 'PROCESSING', 'APPROVED'].includes(rawStatus) ||
          ['ASSIGNED'].includes(deliveryStatus)
        ) {
          step = 2;
        } else if (rawStatus === 'CANCELLED') {
          step = 0;
        } else {
          step = 1;
        }

        // Strictly check if order is in the initial "Order Placed" status
        const isStrictlyOrderPlaced =
          (rawStatus === 'ORDER_PLACED' ||
            rawStatus === 'ORDER PLACED' ||
            rawStatus === 'PLACED' ||
            rawStatus === 'PENDING' ||
            rawStatus === 'DRAFT' ||
            rawStatus === 'NEW' ||
            rawStatus === 'RECEIVED' ||
            rawStatus === 'SUBMITTED') &&
          !rawStatus.includes('CONFIRM') &&
          !rawStatus.includes('ACCEPT') &&
          !rawStatus.includes('PROCESS') &&
          !rawStatus.includes('PREPAR') &&
          !rawStatus.includes('PACK') &&
          !rawStatus.includes('READY') &&
          !rawStatus.includes('SHIP') &&
          !rawStatus.includes('DELIVER') &&
          !rawStatus.includes('CANCEL') &&
          !deliveryStatus.includes('ASSIGN') &&
          !deliveryStatus.includes('PICK') &&
          !deliveryStatus.includes('DELIVER') &&
          step === 1;

        // Customer can ONLY cancel while order is strictly in "Order Placed" status (before admin confirmation)!
        // As soon as status changes to anything else (or backend says canDirectCancel === false), cancel button will not appear!
        const canCancel = isStrictlyOrderPlaced && !isCancelPending && o.canDirectCancel !== false;
        const isFinished = step === 5 || rawStatus === 'DELIVERED' || rawStatus === 'CANCELLED' || rawStatus === 'COMPLETED' || rawStatus === 'FINISHED';

        let statusTextEn = 'Processing';
        let statusTextBn = 'প্রক্রিয়াধীন রয়েছে';

        if (step === 5 || rawStatus === 'DELIVERED' || rawStatus === 'COMPLETED' || rawStatus === 'FINISHED') {
          statusTextEn = 'Delivered';
          statusTextBn = 'ডেলিভারি সম্পন্ন';
        } else if (rawStatus === 'CANCELLED') {
          statusTextEn = 'Cancelled';
          statusTextBn = 'বাতিল করা হয়েছে';
        } else if (isCancelPending) {
          statusTextEn = 'Cancel Pending Approval';
          statusTextBn = 'বাতিলের অনুরোধ বিবেচনাধীন';
        } else if (step === 2 || rawStatus === 'CONFIRMED') {
          statusTextEn = 'Confirmed';
          statusTextBn = 'অর্ডার নিশ্চিত করা হয়েছে';
        } else if (step === 3) {
          statusTextEn = 'Preparing';
          statusTextBn = 'শিপিংয়ের জন্য প্রস্তুত';
        } else if (step === 4) {
          statusTextEn = 'On the way';
          statusTextBn = 'ডেলিভারির পথে';
        } else if (step === 1) {
          statusTextEn = 'Order Placed';
          statusTextBn = 'অর্ডার জমা হয়েছে';
        }

        return {
          id: o.id || o._id || String(Math.random()),
          orderNumber: o.saleNumber || o.orderNumber || o.orderId || String(o.id || '').slice(-6).toUpperCase() || 'JB-1001',
          date: o.date || (o.createdAt ? new Date(o.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Today'),
          status: (step === 5 ? 'DELIVERED' : rawStatus === 'CANCELLED' ? 'CANCELLED' : 'PROCESSING') as any,
          rawStatus: o.status,
          step,
          canCancel,
          isCancelPending,
          cancellationStatus: o.cancellationStatus || (isCancelPending ? 'PENDING_APPROVAL' : undefined),
          cancellationRequest: o.cancellationRequest,
          isFinished,
          statusTextEn,
          statusTextBn,
          items: Array.isArray(o.items || o.products || o.orderItems) && (o.items || o.products || o.orderItems).length > 0
            ? (o.items || o.products || o.orderItems).map((i: any) => ({
                id: i.id || i.productId || i._id || String(Math.random()),
                name: i.name || i.title || i.productName || (isBangla ? 'পণ্য' : 'Product'),
                nameBn: i.nameBn || i.name || i.title || (isBangla ? 'পণ্য' : 'Product'),
                quantity: Number(i.quantity || i.qty || 1),
                price: i.unitPrice !== undefined ? Number(i.unitPrice) : Number(i.price || 0),
                image: extractItemImage(i, o),
              }))
            : [
                {
                  id: o.id || 'item-pkg',
                  name: `${o.orderType || 'Package'} (${o.itemCount || 1} Item)`,
                  nameBn: `অর্ডার প্যাকেজ (${o.itemCount || 1}টি পণ্য)`,
                  quantity: o.itemCount || 1,
                  price: o.subTotal || o.grandTotal || 0,
                  image: extractItemImage(o),
                },
              ],
          subtotal: o.subTotal || o.subtotal || o.total || 0,
          deliveryFee: o.deliveryCharge !== undefined ? o.deliveryCharge : (o.deliveryFee || 45),
          discount: o.discount || 0,
          totalAmount: o.grandTotal || o.totalAmount || o.total || 0,
          paymentMethod: o.paymentMethod || 'Cash on Delivery',
          paymentMethodBn: o.paymentMethod === 'bkash' ? 'বিকাশ' : o.paymentMethod === 'nagad' ? 'নগদ' : (o.paymentMethod || 'ক্যাশ অন ডেলিভারি'),
          deliveryAddress: parseDeliveryAddress(o.deliveryAddress),
          expectedDelivery: o.expectedDelivery || (isBangla ? 'আজকে ৪৫ মিনিটের মধ্যে' : 'Today within 45 mins'),
          _rawGroupKey:
            o.orderGroupId ||
            o.parentOrderId ||
            o.checkoutId ||
            o.clientOrderId ||
            o.transactionId ||
            o.orderId ||
            '',
          _saleBase: String(o.saleNumber || o.orderNumber || '').replace(/-[0-9A-Za-z]{1,2}$/, ''),
          _createdAtMs:
            o.createdAt || o.updatedAt || o.orderDate
              ? new Date(o.createdAt || o.updatedAt || o.orderDate).getTime()
              : 0,
        };
      });

      // Unify multi-category split sub-orders placed in the same checkout into 1 order card
      const unified: OrderRecord[] = [];
      for (const ord of mapped as Array<
        OrderRecord & { _rawGroupKey?: string; _saleBase?: string; _createdAtMs?: number }
      >) {
        const match = unified.find((existing: any) => {
          if (ord._rawGroupKey && existing._rawGroupKey && ord._rawGroupKey === existing._rawGroupKey) {
            return true;
          }
          if (
            ord._saleBase &&
            existing._saleBase &&
            ord._saleBase.length >= 4 &&
            ord._saleBase === existing._saleBase &&
            ord.date === existing.date
          ) {
            return true;
          }
          if (
            ord._createdAtMs &&
            existing._createdAtMs &&
            Math.abs(ord._createdAtMs - existing._createdAtMs) <= 60000 &&
            ord.deliveryAddress.trim().toLowerCase() === existing.deliveryAddress.trim().toLowerCase()
          ) {
            return true;
          }
          return false;
        });

        if (match) {
          match.items = [...match.items, ...ord.items];
          match.subtotal = Number(match.subtotal || 0) + Number(ord.subtotal || 0);
          match.discount = Number(match.discount || 0) + Number(ord.discount || 0);
          match.totalAmount = Number(match.totalAmount || 0) + Number(ord.totalAmount || 0);
          if (ord.canCancel) match.canCancel = true;
        } else {
          unified.push(ord);
        }
      }
      setOrders(unified);
    } else {
      setOrders([]);
    }
  }, [rtkOrders, isBangla]);

  const pendingCount = useMemo(() => {
    return orders.filter((o) => !o.isFinished).length;
  }, [orders]);

  const completedCount = useMemo(() => {
    return orders.filter((o) => o.status === 'DELIVERED').length;
  }, [orders]);

  const cancelledCount = useMemo(() => {
    return orders.filter((o) => o.status === 'CANCELLED').length;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (activeTab === 'PENDING') {
      return orders.filter((o) => !o.isFinished);
    }
    if (activeTab === 'COMPLETED') {
      return orders.filter((o) => o.status === 'DELIVERED');
    }
    if (activeTab === 'CANCELLED') {
      return orders.filter((o) => o.status === 'CANCELLED');
    }
    return orders;
  }, [orders, activeTab]);

  const handleReorder = (order: OrderRecord) => {
    let anyAdded = false;
    order.items.forEach((item) => {
      const added = cartStore.addItem({
        id: item.id,
        name: item.name,
        price: item.price,
        image: item.image,
      });
      if (added) anyAdded = true;
    });

    if (!anyAdded) return;

    Alert.alert(
      isBangla ? 'কার্টে যোগ করা হয়েছে!' : 'Added to Cart!',
      isBangla
        ? `অর্ডার #${order.orderNumber} এর পণ্যগুলো কার্টে যোগ করা হয়েছে।`
        : `Items from Order #${order.orderNumber} added to your cart.`
    );
  };

  const handleViewInvoice = async (order: OrderRecord) => {
    const targetId = order.orderNumber || order.id;
    try {
      const res: any = await triggerGetInvoice({ orderId: targetId, format: 'json' }).unwrap();
      if (res?.invoice) {
        setSelectedInvoice(res.invoice);
        setIsInvoiceModalOpen(true);
        return;
      }
    } catch (e) {
      console.warn('Failed to load JSON invoice, showing details alert:', e);
    }

    Alert.alert(
      isBangla ? `ইনভয়েস #${targetId}` : `Invoice #${targetId}`,
      isBangla
        ? `তারিখ: ${order.date}\nমোট পরিমাণ: ৳${formatAmount(order.totalAmount)}\nপেমেন্ট পদ্ধতি: ${order.paymentMethodBn}\nঠিকানা: ${order.deliveryAddress}`
        : `Date: ${order.date}\nTotal Amount: ৳${formatAmount(order.totalAmount)}\nPayment Method: ${order.paymentMethod}\nAddress: ${order.deliveryAddress}`,
      [{ text: isBangla ? 'ঠিক আছে' : 'OK' }]
    );
  };

  const handleOpenCancelModal = (order: OrderRecord) => {
    setSelectedCancelOrder(order);
    setIsCancelModalOpen(true);
  };

  const handleOpenOrderDetails = (order: OrderRecord) => {
    try {
      rootNavigate('OrderTrackingTab', {
        orderId: order.id,
        orderNumber: order.orderNumber,
        status: order.rawStatus || order.status,
        estimatedDelivery: order.expectedDelivery || (isBangla ? '৪৫ মিনিট' : '45 Minutes'),
      });
    } catch (e) {
      setSelectedTrackingOrder(order);
    }
  };

  const handleCancelSuccess = (result: any) => {
    const isDirectCancelled =
      result?.status === 'CANCELLED' || result?.action === 'DIRECT_CANCEL';

    setOrders((prev) =>
      prev.map((o) =>
        o.id === result.orderId || o.orderNumber === result.orderId
          ? isDirectCancelled
            ? {
                ...o,
                isCancelPending: false,
                canCancel: false,
                isFinished: true,
                status: 'CANCELLED',
                statusTextEn: 'Cancelled',
                statusTextBn: 'বাতিল করা হয়েছে',
              }
            : {
                ...o,
                canCancel: false,
              }
          : o
      )
    );
    refetchOrders?.();
  };

  return (
    <View
      className={`flex-1 ${
        isDarkMode ? 'bg-slate-950' : 'bg-[#F8FAFC]'
      }`}
    >
      <SafeAreaView edges={['top']} style={{ backgroundColor: isDarkMode ? '#020617' : '#F8FAFC' }} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* TOP SUB-HEADER BAR WITH BACK BUTTON (Flat & Borderless) */}
        <View
          className={`mx-4 mt-3 px-4 py-3 rounded-2xl flex-row items-center justify-between ${
            isDarkMode ? 'bg-slate-900' : 'bg-white'
          }`}
        >
          <View className="flex-row items-center gap-3 flex-1 pr-2">
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => {
                if (nav.canGoBack()) {
                  nav.goBack();
                } else {
                  nav.navigate('HomeTab');
                }
              }}
              className={`w-9 h-9 rounded-full items-center justify-center ${
                isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
              }`}
            >
              <Ionicons
                name="arrow-back"
                size={20}
                color={isDarkMode ? '#F8FAFC' : '#1E293B'}
              />
            </TouchableOpacity>

            <View>
              <View className="flex-row items-center gap-2">
                <Text
                  className={`text-xl font-black ${
                    isDarkMode ? 'text-slate-50' : 'text-slate-900'
                  }`}
                >
                  {isBangla ? 'আমার অর্ডারসমূহ' : 'My Orders'}
                </Text>
                <View className="px-2.5 py-0.5 rounded-full bg-amber-500/15">
                  <Text className="text-xs font-black text-amber-500">
                    {orders.length} {isBangla ? 'টি' : 'Total'}
                  </Text>
                </View>
              </View>
              <Text
                className={`text-xs font-medium ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {isBangla ? 'আপনার অর্ডার ও ট্র্যাকিং হিস্ট্রি' : 'Track and review your orders'}
              </Text>
            </View>
          </View>
        </View>
        {/* 3 TABS: ALL | PENDING | COMPLETED */}
        <View className="px-4 pt-3 pb-1">
          <View
            style={{
              flexDirection: 'row',
              padding: 4,
              borderRadius: 16,
              backgroundColor: isDarkMode ? '#0F172A' : '#E2E8F0',
            }}
          >
            {([
              {
                key: 'ALL' as const,
                labelEn: 'All',
                labelBn: 'সব',
                count: orders.length,
              },
              {
                key: 'PENDING' as const,
                labelEn: 'Pending',
                labelBn: 'পেন্ডিং',
                count: pendingCount,
              },
              {
                key: 'COMPLETED' as const,
                labelEn: 'Completed',
                labelBn: 'সম্পন্ন',
                count: completedCount,
              },
              {
                key: 'CANCELLED' as const,
                labelEn: 'Cancelled',
                labelBn: 'বাতিল',
                count: cancelledCount,
              },
            ] as const).map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  activeOpacity={0.7}
                  onPress={() => setActiveTab(tab.key)}
                  style={{
                    flex: 1,
                    paddingVertical: 9,
                    paddingHorizontal: 4,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'row',
                    gap: 4,
                    backgroundColor: isActive
                      ? isDarkMode
                        ? '#334155'
                        : '#FFFFFF'
                      : 'transparent',
                    shadowColor: '#000000',
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: isActive ? 0.12 : 0,
                    shadowRadius: 3,
                    elevation: isActive ? 3 : 0,
                  }}
                >
                  <Text
                    numberOfLines={1}
                    style={{
                      fontSize: 11,
                      fontWeight: '800',
                      letterSpacing: 0.2,
                      color: isActive
                        ? isDarkMode
                          ? '#FFFFFF'
                          : tab.key === 'CANCELLED'
                          ? '#E11D48'
                          : '#2563EB'
                        : isDarkMode
                        ? '#94A3B8'
                        : '#64748B',
                    }}
                  >
                    {isBangla ? tab.labelBn : tab.labelEn}
                  </Text>
                  <View
                    style={{
                      paddingHorizontal: 5,
                      paddingVertical: 1.5,
                      borderRadius: 9999,
                      backgroundColor: isActive
                        ? isDarkMode
                          ? '#475569'
                          : '#EFF6FF'
                        : isDarkMode
                        ? '#0F172A'
                        : '#E2E8F0',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: '900',
                        color: isActive
                          ? isDarkMode
                            ? '#F1F5F9'
                            : '#2563EB'
                          : isDarkMode
                          ? '#94A3B8'
                          : '#64748B',
                      }}
                    >
                      {tab.count}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* ORDERS LIST */}
        <View className="px-4 pt-2 gap-4">
          {filteredOrders.length === 0 ? (
            <View
              className={`p-8 rounded-3xl items-center justify-center mt-4 ${
                isDarkMode ? 'bg-slate-900' : 'bg-white'
              }`}
            >
              <View className="w-16 h-16 rounded-full bg-amber-500/10 items-center justify-center mb-3">
                <Ionicons name="cube-outline" size={32} color="#F59E0B" />
              </View>
              <Text
                className={`text-base font-extrabold text-center ${
                  isDarkMode ? 'text-slate-200' : 'text-slate-800'
                }`}
              >
                {activeTab === 'PENDING'
                  ? isBangla
                    ? 'কোনো পেন্ডিং অর্ডার নেই'
                    : 'No pending orders'
                  : activeTab === 'COMPLETED'
                  ? isBangla
                    ? 'কোনো সম্পন্ন অর্ডার নেই'
                    : 'No completed orders'
                  : activeTab === 'CANCELLED'
                  ? isBangla
                    ? 'কোনো বাতিল অর্ডার নেই'
                    : 'No cancelled orders'
                  : isBangla
                  ? 'কোনো অর্ডার পাওয়া যায়নি'
                  : 'No orders found'}
              </Text>
              <Text
                className={`text-xs font-medium text-center mt-1 leading-relaxed max-w-[260px] ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {isBangla
                  ? 'আপনার কোনো অর্ডার হিস্ট্রি নেই। নতুন কেনাকাটা করতে ব্রাউজ করুন।'
                  : 'You do not have any orders yet. Start exploring and placing orders!'}
              </Text>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => nav.navigate('HomeTab')}
                className="mt-4 px-6 py-2.5 rounded-full bg-amber-500 active:bg-amber-600 shadow-sm shadow-amber-500/30"
              >
                <Text className="text-xs font-black text-slate-900">
                  {isBangla ? 'কেনাকাটা শুরু করুন' : 'Start Shopping'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            filteredOrders.map((order) => {
              const isProcessing = !order.isFinished;

              const totalQty = order.items.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);
              const firstProductImage = order.items.find((it) => Boolean(it.image))?.image || '';
              const statusAccentColor = order.isCancelPending
                ? '#F59E0B'
                : order.status === 'CANCELLED'
                ? '#EF4444'
                : isProcessing
                ? '#3B82F6'
                : '#10B981';

              return (
                <View
                  key={order.id}
                  className={`rounded-3xl overflow-hidden ${
                    isDarkMode ? 'bg-slate-900' : 'bg-white'
                  }`}
                >
                  {/* ORDER CARD HEADER (Responsive 2-Row Layout) */}
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => handleOpenOrderDetails(order)}
                    className={`px-3.5 py-3 ${
                      isDarkMode ? 'bg-slate-800/60' : 'bg-slate-50/80'
                    }`}
                  >
                    {/* Top Row: Order ID (left) + Status Pill & Chevron (right) */}
                    <View className="flex-row items-center justify-between gap-2">
                      <Text
                        numberOfLines={1}
                        ellipsizeMode="middle"
                        className={`text-[13px] font-black tracking-tight flex-1 min-w-0 ${
                          isDarkMode ? 'text-slate-100' : 'text-slate-900'
                        }`}
                      >
                        #{order.orderNumber}
                      </Text>

                      <View className="flex-row items-center gap-1 shrink-0">
                        <View
                          className={`px-2.5 py-1 rounded-full flex-row items-center gap-1 ${
                            order.isCancelPending
                              ? isDarkMode
                                ? 'bg-amber-950/90'
                                : 'bg-amber-50'
                              : order.status === 'CANCELLED'
                              ? isDarkMode
                                ? 'bg-rose-950/80'
                                : 'bg-rose-50'
                              : isProcessing
                              ? isDarkMode
                                ? 'bg-blue-950/80'
                                : 'bg-blue-50'
                              : isDarkMode
                              ? 'bg-emerald-950/80'
                              : 'bg-emerald-50'
                          }`}
                        >
                          <Ionicons
                            name={
                              order.isCancelPending
                                ? 'hourglass-outline'
                                : order.status === 'CANCELLED'
                                ? 'close-circle'
                                : isProcessing
                                ? 'sync'
                                : 'checkmark-circle'
                            }
                            size={11}
                            color={statusAccentColor}
                          />
                          <Text
                            numberOfLines={1}
                            className={`text-[10.5px] font-black ${
                              order.isCancelPending
                                ? isDarkMode
                                  ? 'text-amber-400'
                                  : 'text-amber-700'
                                : order.status === 'CANCELLED'
                                ? isDarkMode
                                  ? 'text-rose-400'
                                  : 'text-rose-700'
                                : isProcessing
                                ? isDarkMode
                                  ? 'text-blue-400'
                                  : 'text-blue-700'
                                : isDarkMode
                                ? 'text-emerald-400'
                                : 'text-emerald-700'
                            }`}
                          >
                            {isBangla ? order.statusTextBn : order.statusTextEn}
                          </Text>
                        </View>
                        <Ionicons
                          name="chevron-forward"
                          size={14}
                          color={isDarkMode ? '#64748B' : '#94A3B8'}
                        />
                      </View>
                    </View>

                    {/* Second Row: Thumbnail Image (left) + Items & Date (right) */}
                    <View className="flex-row items-center gap-3 mt-2.5">
                      <View
                        className={`w-11 h-11 rounded-xl items-center justify-center overflow-hidden shrink-0 ${
                          isDarkMode ? 'bg-slate-800' : 'bg-slate-200/70'
                        }`}
                      >
                        {Boolean(firstProductImage) ? (
                          <Image
                            source={{ uri: firstProductImage }}
                            style={{ width: '100%', height: '100%' }}
                            resizeMode="cover"
                          />
                        ) : (
                          <Ionicons name="bag-handle-outline" size={18} color="#F59E0B" />
                        )}
                      </View>

                      <View className="flex-1 min-w-0">
                        <View className="flex-row items-center flex-wrap gap-2">
                          <View
                            className={`px-2 py-0.5 rounded-md ${
                              isDarkMode ? 'bg-slate-700/80' : 'bg-slate-200/80'
                            }`}
                          >
                            <Text
                              className={`text-[10.5px] font-extrabold ${
                                isDarkMode ? 'text-slate-200' : 'text-slate-700'
                              }`}
                            >
                              {totalQty} {isBangla ? 'টি পণ্য' : totalQty > 1 ? 'items' : 'item'}
                            </Text>
                          </View>

                          <View className="flex-row items-center gap-1">
                            <Ionicons
                              name="calendar-outline"
                              size={11}
                              color={isDarkMode ? '#94A3B8' : '#64748B'}
                            />
                            <Text
                              numberOfLines={1}
                              className={`text-[11px] font-semibold ${
                                isDarkMode ? 'text-slate-400' : 'text-slate-500'
                              }`}
                            >
                              {order.date}
                            </Text>
                          </View>
                        </View>

                        {order.items[0]?.name ? (
                          <Text
                            numberOfLines={1}
                            className={`text-xs font-bold mt-1 ${
                              isDarkMode ? 'text-slate-300' : 'text-slate-700'
                            }`}
                          >
                            {isBangla && order.items[0].nameBn ? order.items[0].nameBn : order.items[0].name}
                            {order.items.length > 1
                              ? ` +${order.items.length - 1} ${isBangla ? 'আরো' : 'more'}`
                              : ''}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  </TouchableOpacity>

                  {/* ORDER BODY */}
                  <View className="p-3.5 gap-3">
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => handleOpenOrderDetails(order)}
                      className="gap-2.5"
                    >
                      {/* COMPACT PRODUCT ITEMS LIST */}
                      <View
                        className={`rounded-2xl border px-3 py-1 ${
                          isDarkMode
                            ? 'bg-slate-900/60 border-slate-700/70'
                            : 'bg-slate-50/70 border-slate-100'
                        }`}
                      >
                        {order.items.map((prod, idx) => (
                          <View
                            key={prod.id}
                            className={`flex-row items-center py-2.5 ${
                              idx !== order.items.length - 1
                                ? `border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-200/70'}`
                                : ''
                            }`}
                          >
                            {/* Compact Thumbnail + Qty Badge */}
                            <View className="relative">
                              {Boolean(prod.image) ? (
                                <Image
                                  source={{ uri: prod.image }}
                                  style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: '#FFFFFF' }}
                                  resizeMode="cover"
                                />
                              ) : (
                                <View
                                  className={`w-[52px] h-[52px] rounded-xl items-center justify-center border ${
                                    isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <Ionicons name="cart-outline" size={22} color={isDarkMode ? '#94A3B8' : '#64748B'} />
                                </View>
                              )}
                              <View className="absolute -bottom-1 -right-1 bg-amber-500 rounded-md px-1.5 py-0.5 items-center justify-center">
                                <Text className="text-[9px] font-black text-slate-950">
                                  x{prod.quantity}
                                </Text>
                              </View>
                            </View>

                            {/* Title & Unit Price */}
                            <View className="flex-1 ml-3 mr-2">
                              <Text
                                numberOfLines={2}
                                className={`text-xs font-bold leading-snug ${
                                  isDarkMode ? 'text-slate-100' : 'text-slate-800'
                                }`}
                              >
                                {isBangla ? prod.nameBn : prod.name}
                              </Text>
                              <Text
                                className={`text-[11px] font-semibold mt-0.5 ${
                                  isDarkMode ? 'text-slate-400' : 'text-slate-500'
                                }`}
                              >
                                ৳{formatAmount(prod.price)} × {prod.quantity}
                              </Text>
                            </View>

                            {/* Line total */}
                            <Text
                              className={`text-xs font-black ${
                                isDarkMode ? 'text-slate-100' : 'text-slate-900'
                              }`}
                            >
                              ৳{formatAmount(prod.price * prod.quantity)}
                            </Text>
                          </View>
                        ))}
                      </View>

                      {/* COMPACT ADDRESS, PAYMENT & GRAND TOTAL STRIP */}
                      <View
                        className={`px-3 py-2.5 rounded-2xl border ${
                          isDarkMode ? 'bg-slate-900/50 border-slate-700/60' : 'bg-slate-50 border-slate-100'
                        }`}
                      >
                        <View className="flex-row items-center gap-1.5 pb-2 border-b border-slate-200/50 dark:border-slate-800">
                          <Ionicons name="location-outline" size={14} color="#F59E0B" />
                          <Text
                            numberOfLines={1}
                            className={`text-xs flex-1 font-medium ${
                              isDarkMode ? 'text-slate-300' : 'text-slate-600'
                            }`}
                          >
                            {typeof order.deliveryAddress === 'string'
                              ? order.deliveryAddress
                              : parseDeliveryAddress(order.deliveryAddress)}
                          </Text>
                        </View>

                        <View className="flex-row items-center justify-between pt-2">
                          <View className="flex-row items-center gap-1.5">
                            <Ionicons
                              name="wallet-outline"
                              size={13}
                              color={isDarkMode ? '#94A3B8' : '#64748B'}
                            />
                            <Text
                              className={`text-[11px] font-bold ${
                                isDarkMode ? 'text-slate-300' : 'text-slate-600'
                              }`}
                            >
                              {isBangla ? order.paymentMethodBn : order.paymentMethod}
                            </Text>
                          </View>
                          <View className="flex-row items-baseline gap-1">
                            <Text
                              className={`text-[11px] font-semibold ${
                                isDarkMode ? 'text-slate-400' : 'text-slate-500'
                              }`}
                            >
                              {isBangla ? 'মোট বিল:' : 'Total:'}
                            </Text>
                            <Text className="text-sm font-black text-amber-500">
                              ৳{formatAmount(order.totalAmount)}
                            </Text>
                          </View>
                        </View>
                      </View>
                    </TouchableOpacity>

                    {/* CARD FOOTER ACTION BUTTONS */}
                    <View className="flex-row items-center gap-2 pt-0.5">
                      {isProcessing ? (
                        <>
                          <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() => handleOpenOrderDetails(order)}
                            className="flex-1 bg-amber-500 py-3 rounded-2xl flex-row items-center justify-center gap-2 shadow-sm"
                          >
                            <Ionicons name="navigate" size={15} color="#0F172A" />
                            <Text className="text-xs font-black text-slate-900">
                              {isBangla ? 'অর্ডার ট্র্যাক করুন' : 'Track Live Order'}
                            </Text>
                          </TouchableOpacity>

                          {order.isCancelPending ? (
                            <View
                              className={`px-3 py-3 rounded-2xl border items-center justify-center flex-row gap-1.5 ${
                                isDarkMode ? 'bg-amber-950/40 border-amber-800/60' : 'bg-amber-50 border-amber-200'
                              }`}
                            >
                              <Ionicons name="hourglass-outline" size={14} color="#F59E0B" />
                              <Text
                                className={`text-xs font-bold ${
                                  isDarkMode ? 'text-amber-400' : 'text-amber-700'
                                }`}
                              >
                                {isBangla ? 'বাতিল বিবেচনাধীন' : 'Cancel Pending'}
                              </Text>
                            </View>
                          ) : order.canCancel ? (
                            <TouchableOpacity
                              activeOpacity={0.8}
                              onPress={() => handleOpenCancelModal(order)}
                              className={`px-4 py-3 rounded-2xl items-center justify-center ${
                                isDarkMode ? 'bg-slate-800' : 'bg-rose-50'
                              }`}
                            >
                              <Text
                                className={`text-xs font-bold ${
                                  isDarkMode ? 'text-rose-400' : 'text-rose-600'
                                }`}
                              >
                                {isBangla ? 'বাতিল' : 'Cancel'}
                              </Text>
                            </TouchableOpacity>
                          ) : null}
                        </>
                      ) : (
                        <>
                          <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() => handleReorder(order)}
                            className="flex-1 bg-amber-500 py-2.5 px-3 rounded-2xl flex-row items-center justify-center gap-1.5"
                          >
                            <Ionicons name="refresh" size={15} color="#0F172A" />
                            <Text className="text-xs font-black text-slate-900">
                              {isBangla ? 'পুনরায় অর্ডার' : 'Re-order'}
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() => handleOpenOrderDetails(order)}
                            className={`px-3 py-2.5 rounded-2xl flex-row items-center gap-1 ${
                              isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
                            }`}
                          >
                            <Ionicons
                              name="eye-outline"
                              size={14}
                              color={isDarkMode ? '#94A3B8' : '#475569'}
                            />
                            <Text
                              className={`text-xs font-bold ${
                                isDarkMode ? 'text-slate-200' : 'text-slate-700'
                              }`}
                            >
                              {isBangla ? 'বিস্তারিত' : 'Details'}
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() => handleViewInvoice(order)}
                            className={`px-3 py-2.5 rounded-2xl flex-row items-center gap-1 ${
                              isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
                            }`}
                          >
                            <Ionicons
                              name="receipt-outline"
                              size={14}
                              color={isDarkMode ? '#94A3B8' : '#475569'}
                            />
                            <Text
                              className={`text-xs font-bold ${
                                isDarkMode ? 'text-slate-200' : 'text-slate-700'
                              }`}
                            >
                              {isBangla ? 'মেমো' : 'Memo'}
                            </Text>
                          </TouchableOpacity>

                          {/* Direct PDF Invoice Download Button */}
                          <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() => {
                              downloadOrderInvoicePdf(order.orderNumber || order.id, isBangla, {
                                orderNumber: order.orderNumber || order.id,
                                date: order.date,
                                deliveryAddress: order.deliveryAddress,
                                items: (order.items || []).map((it: any) => ({
                                  name: isBangla ? it.nameBn || it.name : it.name,
                                  quantity: it.quantity,
                                  price: it.price,
                                  total: it.price * it.quantity,
                                })),
                                pricing: {
                                  subTotal: order.subtotal,
                                  deliveryCharge: order.deliveryFee,
                                  discount: order.discount,
                                  grandTotal: order.totalAmount,
                                },
                                payment: {
                                  method: order.paymentMethodBn || order.paymentMethod,
                                  status: order.status === 'DELIVERED' ? 'PAID' : 'PENDING',
                                },
                              });
                            }}
                            className={`px-2.5 py-2.5 rounded-2xl flex-row items-center justify-center ${
                              isDarkMode ? 'bg-amber-500/15' : 'bg-amber-50'
                            }`}
                            accessibilityLabel={isBangla ? 'PDF ইনভয়েস ডাউনলোড' : 'Download PDF Invoice'}
                          >
                            <Ionicons name="document-text" size={14} color="#F59E0B" />
                            <Ionicons name="arrow-down-circle" size={12} color="#F59E0B" style={{ marginLeft: 2 }} />
                          </TouchableOpacity>
                        </>
                      )}
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* TRACKING MODAL */}
      {selectedTrackingOrder && (
        <Modal
          visible={!!selectedTrackingOrder}
          transparent
          animationType="slide"
          onRequestClose={() => setSelectedTrackingOrder(null)}
        >
          <View className="flex-1 bg-black/60 justify-end">
            <View
              className={`rounded-t-[32px] p-6 border-t shadow-2xl ${
                isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              <View className="flex-row items-center justify-between mb-4">
                <View>
                  <Text
                    className={`text-lg font-black ${
                      isDarkMode ? 'text-slate-50' : 'text-slate-900'
                    }`}
                  >
                    {isBangla ? 'লাইভ অর্ডার ট্র্যাকিং' : 'Live Order Tracking'}
                  </Text>
                  <Text className="text-xs font-bold text-amber-500">
                    Order #{selectedTrackingOrder.orderNumber}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => setSelectedTrackingOrder(null)}
                  className={`w-8 h-8 rounded-full items-center justify-center ${
                    isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
                  }`}
                >
                  <Ionicons
                    name="close"
                    size={20}
                    color={isDarkMode ? '#94A3B8' : '#475569'}
                  />
                </TouchableOpacity>
              </View>

              {/* TRACKING TIMELINE */}
              <View className="gap-5 my-3 px-2">
                {[
                  {
                    step: 1,
                    titleEn: 'Order Confirmed',
                    titleBn: 'অর্ডার কনফার্ম করা হয়েছে',
                    descEn: 'We have received your order.',
                    descBn: 'আপনার অর্ডারটি গ্রহণ করা হয়েছে।',
                    completed: true,
                  },
                  {
                    step: 2,
                    titleEn: 'Packed & Ready',
                    titleBn: 'প্যাকেজিং সম্পন্ন',
                    descEn: 'Your item is safely packed in store.',
                    descBn: 'পণ্য নিরাপদে প্যাকেজিং শেষ হয়েছে।',
                    completed: true,
                  },
                  {
                    step: 3,
                    titleEn: 'Out for Delivery',
                    titleBn: 'ডেলিভারিম্যান রাস্তায় রয়েছে',
                    descEn: 'Delivery agent Md. Karim is on the way.',
                    descBn: 'ডেলিভারিম্যান মোঃ করিম আপনার ঠিকানায় আসছে।',
                    completed: true,
                    active: true,
                  },
                  {
                    step: 4,
                    titleEn: 'Delivered',
                    titleBn: 'ডেলিভারি সম্পন্ন',
                    descEn: 'Reaching your address shortly.',
                    descBn: 'শীঘ্রই আপনার ঠিকানায় পৌঁছাবে।',
                    completed: false,
                  },
                ].map((item, idx) => (
                  <View key={idx} className="flex-row gap-4 items-start relative">
                    <View className="items-center">
                      <View
                        className={`w-8 h-8 rounded-full items-center justify-center ${
                          item.completed
                            ? 'bg-amber-500'
                            : isDarkMode
                            ? 'bg-slate-800 border border-slate-700'
                            : 'bg-slate-200'
                        }`}
                      >
                        <Ionicons
                          name={item.completed ? 'checkmark' : 'time-outline'}
                          size={16}
                          color={item.completed ? '#0F172A' : '#94A3B8'}
                        />
                      </View>
                      {idx < 3 && (
                        <View
                          className={`w-0.5 h-8 mt-1 ${
                            item.completed ? 'bg-amber-500' : isDarkMode ? 'bg-slate-800' : 'bg-slate-200'
                          }`}
                        />
                      )}
                    </View>

                    <View className="flex-1">
                      <Text
                        className={`text-sm font-black ${
                          item.active
                            ? 'text-amber-500'
                            : isDarkMode
                            ? 'text-slate-100'
                            : 'text-slate-900'
                        }`}
                      >
                        {isBangla ? item.titleBn : item.titleEn}
                      </Text>
                      <Text
                        className={`text-xs mt-0.5 ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        {isBangla ? item.descBn : item.descEn}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>

              <TouchableOpacity
                onPress={() => setSelectedTrackingOrder(null)}
                className="w-full bg-amber-500 py-3.5 rounded-2xl items-center mt-4"
              >
                <Text className="text-sm font-black text-slate-900">
                  {isBangla ? 'বন্ধ করুন' : 'Close Tracking'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* CASH MEMO & INVOICE MODAL */}
      <Modal
        visible={isInvoiceModalOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsInvoiceModalOpen(false)}
      >
        <View className="flex-1 bg-black/60 justify-end sm:justify-center p-0 sm:p-4">
          <View
            className={`w-full max-h-[88vh] rounded-t-[32px] sm:rounded-3xl p-6 ${
              isDarkMode ? 'bg-slate-900 border border-slate-800' : 'bg-white'
            }`}
          >
            {/* Header */}
            <View className="flex-row items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <View className="flex-row items-center gap-2.5">
                <View className="w-10 h-10 rounded-2xl bg-emerald-500/15 items-center justify-center">
                  <Ionicons name="receipt" size={22} color="#10B981" />
                </View>
                <View>
                  <Text className={`text-base font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                    {isBangla ? 'অফিসিয়াল ক্যাশ মেমো' : 'Official Cash Memo'}
                  </Text>
                  <Text className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    #{selectedInvoice?.invoiceNumber || 'INV-001'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={() => setIsInvoiceModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 items-center justify-center"
              >
                <Ionicons name="close" size={18} color={isDarkMode ? '#F8FAFC' : '#0F172A'} />
              </TouchableOpacity>
            </View>

            {/* Scrollable Body */}
            <ScrollView showsVerticalScrollIndicator={false} className="my-3">
              {/* Warehouse & Customer Info */}
              <View className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 mb-3">
                <View className="flex-row justify-between mb-1">
                  <Text className="text-[11px] font-bold text-slate-400">
                    {isBangla ? 'গ্রাহকের নাম:' : 'Customer:'}
                  </Text>
                  <Text className={`text-xs font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                    {selectedInvoice?.customer?.name || 'Customer'}
                  </Text>
                </View>
                <View className="flex-row justify-between mb-1">
                  <Text className="text-[11px] font-bold text-slate-400">
                    {isBangla ? 'মোবাইল:' : 'Phone:'}
                  </Text>
                  <Text className={`text-xs font-mono ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                    {selectedInvoice?.customer?.phone || ''}
                  </Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-[11px] font-bold text-slate-400">
                    {isBangla ? 'তারিখ:' : 'Date:'}
                  </Text>
                  <Text className={`text-xs font-mono ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                    {selectedInvoice?.orderDate ? new Date(selectedInvoice.orderDate).toLocaleString() : ''}
                  </Text>
                </View>
              </View>

              {/* Items Table */}
              <Text className={`text-xs font-black uppercase mb-2 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                {isBangla ? 'অর্ডারকৃত পণ্যসমূহ' : 'Ordered Items'}
              </Text>
              <View className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden mb-3">
                {selectedInvoice?.items?.map((item: any, idx: number) => (
                  <View
                    key={idx}
                    className={`p-3 flex-row items-center justify-between ${
                      idx > 0 ? 'border-t border-slate-100 dark:border-slate-800/80' : ''
                    }`}
                  >
                    <View className="flex-1 mr-2">
                      <Text className={`text-xs font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>
                        {item.name}
                      </Text>
                      <Text className="text-[10px] text-slate-400">
                        {item.quantity} x ৳{formatAmount(item.unitPrice)}
                      </Text>
                    </View>
                    <Text className={`text-xs font-black font-mono ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                      ৳{formatAmount(item.amount)}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Pricing Summary */}
              <View className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 mb-3 gap-1.5">
                <View className="flex-row justify-between">
                  <Text className="text-xs text-slate-400">{isBangla ? 'সাব-টোটাল' : 'Subtotal'}</Text>
                  <Text className={`text-xs font-mono font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                    ৳{formatAmount(selectedInvoice?.pricing?.subTotal || 0)}
                  </Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-xs text-slate-400">{isBangla ? 'ডেলিভারি চার্জ' : 'Delivery Fee'}</Text>
                  <Text className={`text-xs font-mono font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                    ৳{formatAmount(selectedInvoice?.pricing?.deliveryCharge || 0)}
                  </Text>
                </View>
                <View className="h-[1px] bg-slate-200 dark:bg-slate-800 my-1" />
                <View className="flex-row justify-between">
                  <Text className={`text-sm font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                    {isBangla ? 'সর্বমোট' : 'Grand Total'}
                  </Text>
                  <Text className="text-base font-black font-mono text-emerald-600 dark:text-emerald-400">
                    ৳{formatAmount(selectedInvoice?.pricing?.grandTotal || 0)}
                  </Text>
                </View>
              </View>

              {/* Payment Status Pill */}
              <View className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex-row items-center justify-between">
                <View className="flex-row items-center gap-1.5">
                  <Ionicons name="shield-checkmark" size={16} color="#10B981" />
                  <Text className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    {isBangla ? 'পেমেন্ট স্ট্যাটাস:' : 'Payment Status:'} {selectedInvoice?.payment?.status || 'PAID'}
                  </Text>
                </View>
                {selectedInvoice?.payment?.method && (
                  <Text className="text-[11px] font-mono font-bold uppercase text-slate-400">
                    {selectedInvoice.payment.method}
                  </Text>
                )}
              </View>
            </ScrollView>

            {/* Download Invoice Button */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                const targetId = selectedInvoice?.orderNumber || selectedInvoice?.id || selectedInvoice?._id;
                if (targetId) {
                  downloadOrderInvoicePdf(targetId, isBangla, selectedInvoice);
                }
              }}
              className="w-full py-3.5 rounded-2xl bg-amber-500 active:bg-amber-600 flex-row items-center justify-center gap-2 mt-3 shadow-md"
            >
              <Ionicons name="cloud-download-outline" size={18} color="#0F172A" />
              <Text className="text-xs font-black text-slate-900 uppercase tracking-wider">
                Download Invoice
              </Text>
            </TouchableOpacity>

            {/* Bottom Close Button */}
            <TouchableOpacity
              onPress={() => setIsInvoiceModalOpen(false)}
              className={`w-full py-3 rounded-2xl items-center justify-center mt-2 ${
                isDarkMode ? 'bg-slate-800 active:bg-slate-700' : 'bg-slate-200 active:bg-slate-300'
              }`}
            >
              <Text className={`text-xs font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider`}>
                {isBangla ? 'বন্ধ করুন' : 'CLOSE'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* CANCEL ORDER MODAL WITH REASONS & NOTE (Only for Step 1 unconfirmed orders) */}
      <CancelOrderModal
        visible={isCancelModalOpen}
        order={selectedCancelOrder}
        onClose={() => {
          setIsCancelModalOpen(false);
          setSelectedCancelOrder(null);
        }}
        onSuccess={handleCancelSuccess}
      />
    </View>
  );
};
