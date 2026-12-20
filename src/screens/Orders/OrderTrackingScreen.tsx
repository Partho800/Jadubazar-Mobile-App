import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert,
  Animated,
  Platform,
  Image,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { rootNavigate } from '../../navigation/navigationRef';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useMenuDrawer } from '../../context/MenuDrawerContext';
import { WebView } from 'react-native-webview';
import { HeaderLogo } from '../../components/common/Header/HeaderLogo';
import { AppText as Text } from '../../components/common/AppText';
import { RiderChatModal, CancelOrderModal } from '../../components/order';
import {
  openGlobalSupportChat,
  startGlobalSupportCall,
} from '../../components/common/SupportChatFloatingButton';
import {
  useGetOrdersQuery,
  useGetOrderByIdQuery,
  useGetOrderTrackingQuery,
  useGetOrderCancellationStatusQuery,
  useGetDeliveryQrStatusQuery,
  useGenerateDeliveryQrMutation,
  useGetRiderByOrderQuery,
  useGetRiderLocationQuery,
  useGetRiderChatQuery,
  useSendRiderMessageMutation,
  DeliveryVerificationPayload,
} from '../../api/rtk/orderApi';
import { resolveImageUrl, extractItemImage, API_BASE_URL, API_SECRET_KEY } from '../../api/config';
import { realtimeWs } from '../../api/websocketClient';
import { storage } from '../../storage/storage';
import { downloadOrderInvoicePdf } from '../../utils/invoiceDownload';
import { formatAmount } from '../../utils/formatPrice';

// 5-Stage Delivery Timeline Steps definition
export type TimelineStep = 1 | 2 | 3 | 4 | 5;

interface TimelineStepInfo {
  step: TimelineStep;
  key: string;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  icon: keyof typeof Ionicons.glyphMap;
}

const TIMELINE_STEPS: TimelineStepInfo[] = [
  {
    step: 1,
    key: 'ORDER_PLACED',
    titleEn: 'ORDER PLACED',
    titleBn: 'অর্ডার প্লেস করা হয়েছে',
    subtitleEn: 'We have received and recorded your order.',
    subtitleBn: 'আপনার অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে।',
    icon: 'document-text-outline',
  },
  {
    step: 2,
    key: 'CONFIRMED',
    titleEn: 'CONFIRMED',
    titleBn: 'অর্ডার নিশ্চিতকরণ',
    subtitleEn: 'Order verified and confirmed by store.',
    subtitleBn: 'আপনার অর্ডারটি যাচাই ও নিশ্চিত করা হয়েছে।',
    icon: 'checkmark-circle-outline',
  },
  {
    step: 3,
    key: 'PREPARING_TO_SHIP',
    titleEn: 'PREPARING TO SHIP',
    titleBn: 'শিপিংয়ের জন্য প্রস্তুত করা হচ্ছে',
    subtitleEn: 'Items are being packed and prepared for shipping.',
    subtitleBn: 'পণ্য সংগ্রহ, প্যাকেজিং ও শিপিং প্রস্তুতি চলছে।',
    icon: 'cube-outline',
  },
  {
    step: 4,
    key: 'SHIPPED',
    titleEn: 'SHIPPED',
    titleBn: 'শিপড ও ডেলিভারির পথে',
    subtitleEn: 'Package handed over to rider and on the way.',
    subtitleBn: 'পণ্য রাইডারের কাছে হস্তান্তরিত ও ডেলিভারির পথে রওনা।',
    icon: 'bicycle-outline',
  },
  {
    step: 5,
    key: 'DELIVERED',
    titleEn: 'DELIVERED',
    titleBn: 'ডেলিভারি সম্পন্ন',
    subtitleEn: 'Package successfully handed over to you.',
    subtitleBn: 'পণ্য সফলভাবে আপনার কাছে হস্তান্তর করা হয়েছে।',
    icon: 'gift-outline',
  },
];

const SERVICE_TIMELINE_STEPS: TimelineStepInfo[] = [
  {
    step: 1,
    key: 'ORDER_PLACED',
    titleEn: 'Place Order',
    titleBn: 'Place Order',
    subtitleEn: 'Your service order has been placed.',
    subtitleBn: 'আপনার সার্ভিস অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে।',
    icon: 'document-text-outline',
  },
  {
    step: 2,
    key: 'CONFIRM_BOOK',
    titleEn: 'CONFIRM BOOK',
    titleBn: 'CONFIRM BOOK',
    subtitleEn: 'Service booking confirmed by admin.',
    subtitleBn: 'অ্যাডমিন আপনার সার্ভিস বুকিং নিশ্চিত করেছেন।',
    icon: 'checkmark-circle-outline',
  },
  {
    step: 3,
    key: 'TECHNICIAN_ASSIGNED',
    titleEn: 'TECHNICIAN ASSIGNED',
    titleBn: 'TECHNICIAN ASSIGNED',
    subtitleEn: 'Technician assigned. Share OTP or QR code on arrival.',
    subtitleBn: 'টেকনিশিয়ান অ্যাসাইন করা হয়েছে। পৌঁছালে OTP বা QR কোড দিন।',
    icon: 'construct-outline',
  },
  {
    step: 4,
    key: 'WORKING',
    titleEn: 'Working',
    titleBn: 'Working',
    subtitleEn: 'OTP/QR verified. Service work is in progress.',
    subtitleBn: 'কোড ভেরিফাই সম্পন্ন। সার্ভিসের কাজ চলছে।',
    icon: 'construct-outline',
  },
  {
    step: 5,
    key: 'CONFIRM_SERVICE',
    titleEn: 'CONFIRM SERVICE',
    titleBn: 'CONFIRM SERVICE',
    subtitleEn: 'Service completed and confirmed.',
    subtitleBn: 'সার্ভিস সফলভাবে সম্পন্ন হয়েছে।',
    icon: 'shield-checkmark-outline',
  },
];

const parseDeliveryAddress = (addr: any, isBangla: boolean): string => {
  if (!addr) return isBangla ? 'ঠিকানা পাওয়া যায়নি' : 'Address not specified';
  if (typeof addr === 'string') return addr.trim() || (isBangla ? 'ঢাকা, বাংলাদেশ' : 'Dhaka, Bangladesh');
  if (typeof addr === 'object') {
    const parts = [
      addr.addressLine || addr.address || addr.street,
      addr.city,
      addr.district,
    ].filter(Boolean);
    if (parts.length > 0) return parts.join(', ');
    if (addr.recipientName) return `${addr.recipientName}${addr.phone ? ` (${addr.phone})` : ''}`.trim();
  }
  return isBangla ? 'ঢাকা, বাংলাদেশ' : 'Dhaka, Bangladesh';
};

export const OrderTrackingScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { isDarkMode, toggleTheme } = useTheme();
  const { isBangla, language, setLanguage } = useLanguage();
  const { openMenuDrawer } = useMenuDrawer();

  // Route parameters
  const routeOrderId = route?.params?.orderId ? String(route?.params?.orderId) : '';
  const routeOrderNumber = route?.params?.orderNumber ? String(route?.params?.orderNumber) : '';

  // 1. Fetch user orders from API
  const {
    data: rtkOrders,
    isLoading: isOrdersLoading,
    isFetching: isOrdersFetching,
    refetch: refetchOrders,
  } = useGetOrdersQuery(undefined, {
    refetchOnMountOrArgChange: true,
    pollingInterval: 30000,
  });

  // Extract raw order array from API response
  const ordersList: any[] = useMemo(() => {
    if (!rtkOrders) return [];
    if (Array.isArray(rtkOrders)) return rtkOrders;
    if (Array.isArray((rtkOrders as any)?.orders)) return (rtkOrders as any).orders;
    if (Array.isArray((rtkOrders as any)?.data)) return (rtkOrders as any).data;
    return [];
  }, [rtkOrders]);

  // Selected Order ID state (allows switching if customer has multiple orders)
  const [selectedOrderId, setSelectedOrderId] = useState<string>(routeOrderId || routeOrderNumber || '');

  // Keep selectedOrderId synced whenever navigating with new route params (active or completed order)
  useEffect(() => {
    const incomingId = routeOrderId || routeOrderNumber || '';
    if (incomingId) {
      setSelectedOrderId(String(incomingId));
      setLiveGpsCoords(null);
      try {
        refetchOrders?.();
      } catch (e) {}
    }
  }, [routeOrderId, routeOrderNumber, refetchOrders]);

  useFocusEffect(
    useCallback(() => {
      try {
        refetchOrders?.();
      } catch (e) {}
    }, [refetchOrders])
  );

  // Resolve matching active order from API
  const activeOrder = useMemo(() => {
    if (!ordersList || ordersList.length === 0) return null;

    if (selectedOrderId) {
      const match = ordersList.find(
        (o: any) =>
          String(o.id) === String(selectedOrderId) ||
          String(o._id) === String(selectedOrderId) ||
          String(o.orderNumber) === String(selectedOrderId) ||
          String(o.saleNumber) === String(selectedOrderId) ||
          String(o.orderId) === String(selectedOrderId)
      );
      if (match) return match;
    }

    if (routeOrderId || routeOrderNumber) {
      const match = ordersList.find(
        (o: any) =>
          String(o.id) === String(routeOrderId) ||
          String(o._id) === String(routeOrderId) ||
          String(o.orderNumber) === String(routeOrderNumber) ||
          String(o.saleNumber) === String(routeOrderNumber)
      );
      if (match) return match;
    }

    // Never fall back to a previous order when an explicit orderId/orderNumber was requested
    if (selectedOrderId || routeOrderId || routeOrderNumber) {
      return null;
    }

    // Default to the first active/processing order, or latest order
    const pendingOrder = ordersList.find((o: any) => {
      const s = String(o.status || '').toUpperCase();
      return !s.includes('DELIVER') && !s.includes('CANCEL');
    });

    return pendingOrder || ordersList[0];
  }, [ordersList, selectedOrderId, routeOrderId, routeOrderNumber]);

  // Target Order ID for sub-queries
  const targetId = activeOrder?.id || activeOrder?._id || activeOrder?.saleNumber || activeOrder?.orderNumber || selectedOrderId || routeOrderId || routeOrderNumber || '';

  // 2. Fetch specific live tracking telemetry for this target order
  const {
    data: liveTrackingData,
    refetch: refetchTracking,
  } = useGetOrderTrackingQuery(String(targetId), {
    skip: !targetId,
    pollingInterval: 30000,
  });

  // 3. Fetch single order details
  const {
    data: singleOrderData,
    refetch: refetchOrderById,
  } = useGetOrderByIdQuery(String(targetId), {
    skip: !targetId,
    pollingInterval: 30000,
  });

  // 3b. Pre-check order direct cancellation eligibility (GET /api/ecommerce/orders/:id/cancel)
  const {
    data: cancelEligibilityData,
    refetch: refetchCancelEligibility,
  } = useGetOrderCancellationStatusQuery(
    {
      orderId: String(targetId),
      saleNumber: activeOrder?.saleNumber || activeOrder?.orderNumber || routeOrderNumber || undefined,
    },
    {
      skip: !targetId,
      pollingInterval: 30000,
    }
  );

  // 4. Fetch rider details specifically
  const {
    data: riderApiData,
    refetch: refetchRider,
  } = useGetRiderByOrderQuery(String(targetId), {
    skip: !targetId,
    pollingInterval: 30000,
  });

  // 5. Server-persisted chat channel for live cross-platform OTP & tracking synchronization
  const { data: chatData, refetch: refetchChat } = useGetRiderChatQuery(String(targetId), {
    skip: !targetId,
    pollingInterval: 10000,
  });

  // 6. Real-time Live Rider GPS Tracking from API (GET /api/ecommerce/riders/location?orderId=...)
  const {
    data: riderLocationApiData,
    refetch: refetchRiderLocation,
  } = useGetRiderLocationQuery(String(targetId), {
    skip: !targetId,
    pollingInterval: 4000, // Frequent live coordinate sync
  });

  // State to hold live GPS location (from API polling & instant WebSocket streams)
  const [liveGpsCoords, setLiveGpsCoords] = useState<{
    latitude: number;
    longitude: number;
    heading?: number;
    speed?: number;
    updatedAt?: string;
  } | null>(null);

  const miniMapRef = useRef<any>(null);

  // Sync incoming API telemetry into live GPS state
  useEffect(() => {
    const loc = riderLocationApiData?.data;
    if (loc && typeof loc.latitude === 'number' && typeof loc.longitude === 'number') {
      setLiveGpsCoords({
        latitude: loc.latitude,
        longitude: loc.longitude,
        heading: typeof loc.heading === 'number' ? loc.heading : 0,
        speed: typeof loc.speed === 'number' ? loc.speed : 0,
        updatedAt: loc.updatedAt || new Date().toISOString(),
      });
      miniMapRef.current?.injectJavaScript(`
        if (window.updateRiderPosition) {
          window.updateRiderPosition(${loc.latitude}, ${loc.longitude}, ${loc.heading || 0});
        }
        true;
      `);
    }
  }, [riderLocationApiData]);

  const [sendRiderMessageMutation] = useSendRiderMessageMutation();

  // Extract latest synced OTP from the backend server database
  const serverSyncedOtp = useMemo(() => {
    if (!chatData?.messages || !Array.isArray(chatData.messages)) return null;
    const syncMsg = chatData.messages
      .slice()
      .reverse()
      .find((m: any) => (m.message || m.text || '').startsWith('OTP_SYNC:'));
    if (syncMsg) {
      const code = (syncMsg.message || syncMsg.text || '').replace('OTP_SYNC:', '').trim();
      if (code && code.length >= 4) return code;
    }
    return null;
  }, [chatData]);

  // Merged API Order object
  const mergedOrder = useMemo(() => {
    const raw = singleOrderData?.data || singleOrderData?.order || singleOrderData || activeOrder;
    return raw || null;
  }, [singleOrderData, activeOrder]);

  // Real Street Mini Map HTML (Matches the Full-Page Real Map preview perfectly)
  const miniMapHtml = useMemo(() => {
    const rLat = liveGpsCoords?.latitude || 23.7780;
    const rLng = liveGpsCoords?.longitude || 90.3662;
    const rHeading = liveGpsCoords?.heading || 0;
    const rSpeed = liveGpsCoords?.speed || 32;

    let cLat = 0;
    let cLng = 0;
    const rawAddr = mergedOrder?.deliveryAddress || mergedOrder?.shippingAddress || mergedOrder?.address;
    if (typeof rawAddr === 'object' && rawAddr !== null) {
      if (typeof rawAddr.latitude === 'number') cLat = rawAddr.latitude;
      if (typeof rawAddr.longitude === 'number') cLng = rawAddr.longitude;
    }
    if (!cLat || !cLng) {
      cLat = rLat - 0.0125;
      cLng = rLng + 0.0145;
    }

    const hLat = rLat + 0.0165;
    const hLng = rLng - 0.0135;

    const mid1Lat = (hLat + rLat) / 2 + 0.002;
    const mid1Lng = (hLng + rLng) / 2 - 0.001;

    const mid2Lat = (rLat + cLat) / 2 - 0.0015;
    const mid2Lng = (rLng + cLng) / 2 + 0.002;

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          html, body, #map { width: 100%; height: 100%; background: #0b0f19; overflow: hidden; }
          .leaflet-tile-pane { filter: brightness(0.94) contrast(1.08); }
          
          /* Hub Marker */
          .hub-node {
            width: 36px;
            height: 36px;
            border-radius: 50%;
            background: #2563eb;
            border: 3px solid #ffffff;
            box-shadow: 0 4px 14px rgba(37,99,235,0.7);
            display: flex;
            align-items: center;
            justify-content: center;
            color: #ffffff;
            font-size: 16px;
          }

          /* Customer Home Marker */
          .customer-node {
            position: relative;
            width: 38px;
            height: 38px;
            border-radius: 50%;
            background: #10b981;
            border: 3px solid #ffffff;
            box-shadow: 0 4px 16px rgba(16,185,129,0.8);
            display: flex;
            align-items: center;
            justify-content: center;
            color: #ffffff;
            font-size: 17px;
            animation: pulse-cust 2s infinite;
          }
          @keyframes pulse-cust {
            0% { box-shadow: 0 0 0 0 rgba(16,185,129,0.7); }
            70% { box-shadow: 0 0 0 14px rgba(16,185,129,0); }
            100% { box-shadow: 0 0 0 0 rgba(16,185,129,0); }
          }

          /* Rider Live Marker */
          .rider-wrapper {
            position: relative;
            width: 44px;
            height: 44px;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .rider-pulse {
            position: absolute;
            width: 44px;
            height: 44px;
            border-radius: 50%;
            background: rgba(245, 158, 11, 0.35);
            border: 2px solid #f59e0b;
            animation: pulse-rider 1.4s infinite;
          }
          @keyframes pulse-rider {
            0% { transform: scale(0.75); opacity: 1; }
            100% { transform: scale(1.35); opacity: 0; }
          }
          .rider-body {
            position: relative;
            width: 32px;
            height: 32px;
            border-radius: 50%;
            background: #f59e0b;
            border: 2.5px solid #ffffff;
            box-shadow: 0 4px 14px rgba(245,158,11,0.9);
            display: flex;
            align-items: center;
            justify-content: center;
            color: #0f172a;
            font-size: 16px;
            transition: transform 0.3s ease;
          }
          .speed-badge {
            position: absolute;
            bottom: -11px;
            left: 50%;
            transform: translateX(-50%);
            background: #0f172a;
            border: 1px solid #f59e0b;
            color: #f59e0b;
            font-size: 8.5px;
            font-weight: 900;
            padding: 1px 4px;
            border-radius: 5px;
            white-space: nowrap;
          }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          var map = L.map('map', {
            zoomControl: false,
            attributionControl: false,
            dragging: false,
            touchZoom: false,
            scrollWheelZoom: false,
            doubleClickZoom: false
          }).setView([${rLat}, ${rLng}], 14);

          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);

          var hubIcon = L.divIcon({ className: 'custom-icon', html: '<div class="hub-node">🏢</div>', iconSize: [36, 36], iconAnchor: [18, 18] });
          var hubMarker = L.marker([${hLat}, ${hLng}], { icon: hubIcon }).addTo(map);

          var custIcon = L.divIcon({ className: 'custom-icon', html: '<div class="customer-node">🏠</div>', iconSize: [38, 38], iconAnchor: [19, 19] });
          var custMarker = L.marker([${cLat}, ${cLng}], { icon: custIcon }).addTo(map);

          var riderIcon = L.divIcon({
            className: 'custom-icon',
            html: '<div class="rider-wrapper">' +
                    '<div class="rider-pulse"></div>' +
                    '<div id="rider-body" class="rider-body" style="transform: rotate(${rHeading}deg);">🛵</div>' +
                    '<div id="speed-badge" class="speed-badge">${Math.round(rSpeed)} km/h</div>' +
                  '</div>',
            iconSize: [44, 44],
            iconAnchor: [22, 22]
          });
          var riderMarker = L.marker([${rLat}, ${rLng}], { icon: riderIcon }).addTo(map);

          // Completed road path from Hub to Rider
          var completedPath = [
            [${hLat}, ${hLng}],
            [${mid1Lat}, ${mid1Lng}],
            [${rLat}, ${rLng}]
          ];
          var completedLine = L.polyline(completedPath, {
            color: '#64748B',
            weight: 3.5,
            opacity: 0.7,
            dashArray: '6, 6'
          }).addTo(map);

          // Active Glowing Road Route from Rider to Customer
          var activePath = [
            [${rLat}, ${rLng}],
            [${mid2Lat}, ${mid2Lng}],
            [${cLat}, ${cLng}]
          ];
          var activeLineGlow = L.polyline(activePath, {
            color: '#F59E0B',
            weight: 7,
            opacity: 0.28
          }).addTo(map);

          var activeLine = L.polyline(activePath, {
            color: '#F59E0B',
            weight: 4,
            opacity: 0.95
          }).addTo(map);

          var group = new L.featureGroup([hubMarker, riderMarker, custMarker]);
          map.fitBounds(group.getBounds().pad(0.18));

          window.updateRiderPosition = function(newLat, newLng, newHeading, newSpeed) {
            riderMarker.setLatLng([newLat, newLng]);
            
            var bodyEl = document.getElementById('rider-body');
            if (bodyEl) bodyEl.style.transform = 'rotate(' + (newHeading || 0) + 'deg)';
            
            var spdEl = document.getElementById('speed-badge');
            if (spdEl) spdEl.innerText = Math.round(newSpeed || 0) + ' km/h';

            completedPath[2] = [newLat, newLng];
            completedLine.setLatLngs(completedPath);

            activePath[0] = [newLat, newLng];
            activeLine.setLatLngs(activePath);
            activeLineGlow.setLatLngs(activePath);
          };
        </script>
      </body>
      </html>
    `;
  }, [liveGpsCoords, mergedOrder]);

  // Display Order Number directly from API
  const displayOrderNumber = useMemo(() => {
    if (!mergedOrder) return routeOrderNumber || routeOrderId || '';
    return (
      mergedOrder.saleNumber ||
      mergedOrder.orderNumber ||
      mergedOrder.orderId ||
      String(mergedOrder.id || mergedOrder._id || '').slice(-6).toUpperCase()
    );
  }, [mergedOrder, routeOrderNumber, routeOrderId]);

  // Stable ref for WebSocket listener to avoid recreating listeners on every render
  const refetchFnsRef = useRef({ refetchOrders, refetchTracking, refetchOrderById, refetchRider, refetchRiderLocation });
  useEffect(() => {
    refetchFnsRef.current = { refetchOrders, refetchTracking, refetchOrderById, refetchRider, refetchRiderLocation };
  });

  // Real-time WebSocket listener for order & tracking updates
  useEffect(() => {
    if (!targetId) return;
    const unsub1 = realtimeWs.subscribe(`order_${targetId}`, () => {
      refetchFnsRef.current.refetchOrders?.();
      refetchFnsRef.current.refetchTracking?.();
      refetchFnsRef.current.refetchOrderById?.();
      refetchFnsRef.current.refetchRider?.();
      refetchFnsRef.current.refetchRiderLocation?.();
    });
    const unsub2 = realtimeWs.subscribe(`order_tracking_${targetId}`, () => {
      refetchFnsRef.current.refetchTracking?.();
      refetchFnsRef.current.refetchOrderById?.();
      refetchFnsRef.current.refetchRider?.();
      refetchFnsRef.current.refetchRiderLocation?.();
    });
    // Live Rider GPS WebSocket stream
    const unsubGps1 = realtimeWs.subscribe(`rider_location_${targetId}`, (payload: any) => {
      const data = payload?.data || payload;
      if (data && typeof data.latitude === 'number' && typeof data.longitude === 'number') {
        setLiveGpsCoords({
          latitude: data.latitude,
          longitude: data.longitude,
          heading: typeof data.heading === 'number' ? data.heading : 0,
          speed: typeof data.speed === 'number' ? data.speed : 0,
          updatedAt: data.updatedAt || new Date().toISOString(),
        });
        miniMapRef.current?.injectJavaScript(`
          if (window.updateRiderPosition) {
            window.updateRiderPosition(${data.latitude}, ${data.longitude}, ${data.heading || 0});
          }
          true;
        `);
      }
      refetchFnsRef.current.refetchRiderLocation?.();
    });
    const unsubGps2 = realtimeWs.subscribe('rider_location', (payload: any) => {
      const data = payload?.data || payload;
      if (
        data &&
        (String(data.orderId) === String(targetId) || String(data.orderId) === String(displayOrderNumber)) &&
        typeof data.latitude === 'number' &&
        typeof data.longitude === 'number'
      ) {
        setLiveGpsCoords({
          latitude: data.latitude,
          longitude: data.longitude,
          heading: typeof data.heading === 'number' ? data.heading : 0,
          speed: typeof data.speed === 'number' ? data.speed : 0,
          updatedAt: data.updatedAt || new Date().toISOString(),
        });
        miniMapRef.current?.injectJavaScript(`
          if (window.updateRiderPosition) {
            window.updateRiderPosition(${data.latitude}, ${data.longitude}, ${data.heading || 0});
          }
          true;
        `);
      }
    });

    return () => {
      unsub1();
      unsub2();
      unsubGps1();
      unsubGps2();
    };
  }, [targetId, displayOrderNumber]);

  // Pull-to-refresh handler
  const refetchQrStatusRef = useRef<(() => Promise<any>) | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        refetchOrders(),
        targetId ? refetchTracking() : Promise.resolve(),
        targetId ? refetchOrderById() : Promise.resolve(),
        targetId ? refetchCancelEligibility() : Promise.resolve(),
        targetId ? refetchRider() : Promise.resolve(),
        targetId ? refetchRiderLocation() : Promise.resolve(),
        refetchQrStatusRef.current ? refetchQrStatusRef.current() : Promise.resolve(),
      ]);
    } catch (e) {
      // ignore
    } finally {
      setIsRefreshing(false);
    }
  }, [refetchOrders, targetId, refetchTracking, refetchOrderById, refetchCancelEligibility, refetchRider, refetchRiderLocation]);

  // ────────────────────────────────────────────────────────────
  // API DATA EXTRACTION
  // ────────────────────────────────────────────────────────────

  // API Raw Status (consolidated across all possible status keys from backend API)
  const rawApiStatus = useMemo(() => {
    const list = [
      liveTrackingData?.status,
      liveTrackingData?.deliveryStatus,
      mergedOrder?.deliveryStatus,
      mergedOrder?.status,
      mergedOrder?.orderStatus,
    ]
      .filter(Boolean)
      .map((s) => String(s).toUpperCase().trim());
    return list.join(' | ');
  }, [liveTrackingData, mergedOrder]);

  const isServiceOrder = useMemo<boolean>(() => {
    const candidates = [
      mergedOrder?.orderType,
      mergedOrder?.vertical,
      mergedOrder?.mode,
      mergedOrder?.category,
      mergedOrder?.serviceType,
      mergedOrder?.type,
      liveTrackingData?.orderType,
      liveTrackingData?.vertical,
    ]
      .filter(Boolean)
      .map((v) => String(v).toUpperCase().trim());

    if (candidates.some((v) => v.includes('SERVICE'))) return true;

    if (
      mergedOrder?.technician ||
      mergedOrder?.assignedTechnician ||
      mergedOrder?.technicianId ||
      mergedOrder?.serviceJob ||
      mergedOrder?.serviceBooking ||
      mergedOrder?.bookingSlot ||
      mergedOrder?.serviceDate ||
      liveTrackingData?.technician
    ) {
      return true;
    }

    const orderNum = String(
      mergedOrder?.saleNumber ||
        mergedOrder?.orderNumber ||
        routeOrderNumber ||
        ''
    )
      .toUpperCase()
      .trim();
    if (orderNum.startsWith('SRV') || orderNum.startsWith('SERV')) return true;

    const items = mergedOrder?.items || mergedOrder?.products || [];
    if (
      Array.isArray(items) &&
      items.some((it: any) => {
        const v = String(it?.vertical || it?.orderType || it?.type || it?.category || '')
          .toUpperCase()
          .trim();
        const idStr = String(it?.id || it?.productId || '').toLowerCase();
        return (
          v.includes('SERVICE') ||
          idStr.startsWith('srv-') ||
          idStr.startsWith('emerg_') ||
          idStr.startsWith('plan_')
        );
      })
    ) {
      return true;
    }

    return false;
  }, [mergedOrder, liveTrackingData, routeOrderNumber]);

  const activeTimelineSteps = isServiceOrder ? SERVICE_TIMELINE_STEPS : TIMELINE_STEPS;

  // Map API status strictly to the 5 requested timeline steps:
  // 1: ORDER PLACED
  // 2: CONFIRMED
  // 3: PREPARING TO SHIP
  // 4: SHIPPED
  // 5: DELIVERED
  const currentStep = useMemo<TimelineStep>(() => {
    if (!rawApiStatus) return 1;

    if (isServiceOrder) {
      // Step 5: CONFIRM SERVICE
      if (/\b(DELIVERED|COMPLETED|FINISHED|CONFIRM_SERVICE|CONFIRMED_SERVICE|SERVICE_COMPLETED|DONE)\b/.test(rawApiStatus)) {
        return 5;
      }

      // Step 4: Working (after rider scans QR or verifies OTP)
      if (
        rawApiStatus.includes('WORKING') ||
        rawApiStatus.includes('IN_PROGRESS') ||
        rawApiStatus.includes('SERVICE_STARTED') ||
        rawApiStatus.includes('STARTED') ||
        rawApiStatus.includes('ONGOING') ||
        rawApiStatus.includes('OTP_VERIFIED') ||
        rawApiStatus.includes('VERIFIED')
      ) {
        return 4;
      }

      // Step 3: TECHNICIAN ASSIGNED
      if (
        rawApiStatus.includes('RIDER_ASSIGNED') ||
        rawApiStatus.includes('TECHNICIAN_ASSIGNED') ||
        rawApiStatus.includes('ASSIGN') ||
        rawApiStatus.includes('DISPATCH') ||
        rawApiStatus.includes('ON_THE_WAY') ||
        rawApiStatus.includes('OUT_FOR') ||
        rawApiStatus.includes('SHIPPED') ||
        Boolean(
          mergedOrder?.technician ||
            mergedOrder?.assignedTechnician ||
            mergedOrder?.technicianId ||
            mergedOrder?.rider ||
            mergedOrder?.assignedRider ||
            liveTrackingData?.technician ||
            liveTrackingData?.rider ||
            riderApiData?.technician ||
            riderApiData?.rider ||
            riderApiData?.name
        )
      ) {
        return 3;
      }

      // Step 2: CONFIRM BOOK
      if (
        rawApiStatus.includes('CONFIRM') ||
        rawApiStatus.includes('BOOK') ||
        rawApiStatus.includes('ACCEPT') ||
        rawApiStatus.includes('APPROV')
      ) {
        return 2;
      }

      // Step 1: Place Order
      return 1;
    }

    // Step 5: DELIVERED (check exact tokens so OUT_FOR_DELIVERY does not match prematurely)
    if (/\b(DELIVERED|COMPLETED|FINISHED)\b/.test(rawApiStatus)) {
      return 5;
    }

    // Step 4: SHIPPED
    if (
      rawApiStatus.includes('SHIPPED') ||
      rawApiStatus.includes('OUT_FOR_DELIVERY') ||
      rawApiStatus.includes('OUT_FOR') ||
      rawApiStatus.includes('ON_THE_WAY') ||
      rawApiStatus.includes('DISPATCH') ||
      rawApiStatus.includes('IN_TRANSIT') ||
      rawApiStatus.includes('TRANSIT') ||
      rawApiStatus.includes('PICKED') ||
      rawApiStatus.includes('ROAD')
    ) {
      return 4;
    }

    // Step 3: PREPARING TO SHIP
    if (
      rawApiStatus.includes('PREPAR') ||
      rawApiStatus.includes('PROCESS') ||
      rawApiStatus.includes('PACK') ||
      rawApiStatus.includes('READY') ||
      rawApiStatus.includes('COOK') ||
      rawApiStatus.includes('ASSIGN')
    ) {
      return 3;
    }

    // Step 2: CONFIRMED
    if (
      rawApiStatus.includes('CONFIRM') ||
      rawApiStatus.includes('ACCEPT') ||
      rawApiStatus.includes('APPROV')
    ) {
      return 2;
    }

    // Step 1: ORDER PLACED (Default for PENDING, PLACED, or new orders)
    return 1;
  }, [rawApiStatus, isServiceOrder, mergedOrder, liveTrackingData, riderApiData]);

  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);

  // Cancellation status from API
  const isCancelPending = useMemo(() => {
    const raw = String(mergedOrder?.cancellationStatus || mergedOrder?.cancellationRequest?.status || '').toUpperCase();
    return Boolean(mergedOrder?.cancellationRequest?.requested) || raw === 'PENDING' || raw === 'PENDING_APPROVAL';
  }, [mergedOrder]);

  // Customer can ONLY cancel if order is strictly in "Order Placed" status!
  // As soon as status changes to Confirmed, Processing, etc., cancel button will not appear at all!
  const isStrictlyOrderPlaced = useMemo(() => {
    const s = String(rawApiStatus || mergedOrder?.status || '').toUpperCase().trim();
    const d = String(mergedOrder?.deliveryStatus || '').toUpperCase().trim();

    if (
      s.includes('CONFIRM') ||
      s.includes('ACCEPT') ||
      s.includes('PROCESS') ||
      s.includes('PREPAR') ||
      s.includes('PACK') ||
      s.includes('READY') ||
      s.includes('COOK') ||
      s.includes('SHIP') ||
      s.includes('DISPATCH') ||
      s.includes('TRANSIT') ||
      s.includes('ROAD') ||
      s.includes('PICK') ||
      s.includes('ASSIGN') ||
      s.includes('DELIVER') ||
      s.includes('COMPLET') ||
      s.includes('FINISH') ||
      s.includes('CANCEL')
    ) {
      return false;
    }

    if (d.includes('ASSIGN') || d.includes('PICK') || d.includes('WAY') || d.includes('DELIVER')) {
      return false;
    }

    return (
      currentStep === 1 &&
      (s === 'ORDER_PLACED' ||
        s === 'ORDER PLACED' ||
        s === 'PLACED' ||
        s === 'PENDING' ||
        s === 'DRAFT' ||
        s === 'NEW' ||
        s === 'RECEIVED' ||
        s === 'SUBMITTED' ||
        s === '')
    );
  }, [rawApiStatus, mergedOrder, currentStep]);

  const canCancel = useMemo(() => {
    if (cancelEligibilityData?.canDirectCancel === false) return false;
    if (mergedOrder?.canDirectCancel === false) return false;
    if (cancelEligibilityData?.isCancellationPending) return false;
    return (isStrictlyOrderPlaced || Boolean(cancelEligibilityData?.canDirectCancel && currentStep === 1)) && !isCancelPending;
  }, [isStrictlyOrderPlaced, isCancelPending, cancelEligibilityData, mergedOrder, currentStep]);

  // Map & Rider info are strictly locked until SHIPPED (Step 4) for normal orders, or RIDER ASSIGNED (Step 3) for service orders
  const isShipped = useMemo<boolean>(() => {
    return isServiceOrder ? currentStep >= 3 : currentStep >= 4;
  }, [currentStep, isServiceOrder]);

  // Check if rider/technician is assigned from API
  const isRiderAssigned = useMemo<boolean>(() => {
    if (liveGpsCoords?.latitude) return true;
    if (riderLocationApiData?.data?.latitude) return true;
    if (liveTrackingData?.rider || liveTrackingData?.technician) return true;
    if (riderApiData?.rider || riderApiData?.technician || riderApiData?.name) return true;
    if (
      mergedOrder?.rider ||
      mergedOrder?.assignedRider ||
      mergedOrder?.technician ||
      mergedOrder?.assignedTechnician ||
      mergedOrder?.technicianId ||
      mergedOrder?.deliveryPartner
    ) {
      return true;
    }
    return isServiceOrder ? currentStep >= 3 : currentStep >= 4;
  }, [liveGpsCoords, riderLocationApiData, liveTrackingData, riderApiData, mergedOrder, currentStep, isServiceOrder]);

  // Delivery OTP from API
  const deliveryOtp = useMemo(() => {
    if (mergedOrder?.deliveryOtp || mergedOrder?.otp) {
      return String(mergedOrder.deliveryOtp || mergedOrder.otp);
    }
    if (liveTrackingData?.otp || liveTrackingData?.deliveryOtp) {
      return String(liveTrackingData.otp || liveTrackingData.deliveryOtp);
    }
    // Deterministic 4-digit verification code derived from the order ID if backend has not set a custom otp column
    if (displayOrderNumber) {
      let hash = 0;
      const numStr = String(displayOrderNumber);
      for (let i = 0; i < numStr.length; i++) {
        hash = (hash * 31 + numStr.charCodeAt(i)) % 9000;
      }
      return String(1000 + Math.abs(hash));
    }
    return '1234';
  }, [mergedOrder, liveTrackingData, displayOrderNumber]);

  // Rider / Technician details strictly from API
  const riderInfo = useMemo(() => {
    const rawRider =
      liveTrackingData?.technician ||
      liveTrackingData?.rider ||
      riderApiData?.technician ||
      riderApiData?.rider ||
      riderApiData ||
      mergedOrder?.technician ||
      mergedOrder?.assignedTechnician ||
      mergedOrder?.rider ||
      mergedOrder?.assignedRider ||
      {};

    const id = String(
      rawRider.id ||
        rawRider._id ||
        rawRider.technicianId ||
        rawRider.riderId ||
        mergedOrder?.technicianId ||
        mergedOrder?.riderId ||
        ''
    );
    const name =
      rawRider.name ||
      rawRider.technicianName ||
      rawRider.riderName ||
      rawRider.fullName ||
      (isServiceOrder
        ? isBangla
          ? 'সার্ভিস টেকনিশিয়ান'
          : 'Service Technician'
        : isBangla
        ? 'ডেলিভারি রাইডার'
        : 'Delivery Rider');
    const phone = rawRider.phone || rawRider.mobile || rawRider.contactNumber || '';
    const avatar = resolveImageUrl(rawRider.avatar || rawRider.image || rawRider.photo);
    const bikeModel = rawRider.vehicle || rawRider.bikeModel || (isBangla ? 'হোন্ডা মোটরসাইকেল' : 'Motorcycle Express');
    const rating = rawRider.rating ? String(rawRider.rating) : '4.9';
    const totalDeliveries = rawRider.totalDeliveries ? `${rawRider.totalDeliveries}+` : '150+';

    return { id, name, phone, avatar, bikeModel, rating, totalDeliveries };
  }, [liveTrackingData, riderApiData, mergedOrder, isBangla, isServiceOrder]);

  // Estimated Delivery from API
  const estimatedDeliveryText = useMemo(() => {
    if (liveTrackingData?.estimatedDelivery) return String(liveTrackingData.estimatedDelivery);
    if (mergedOrder?.expectedDelivery) return String(mergedOrder.expectedDelivery);
    if (mergedOrder?.deliveryTime) return String(mergedOrder.deliveryTime);
    if (currentStep === 5) return isBangla ? 'ডেলিভারি সম্পন্ন' : 'Delivered';
    return isBangla ? '৪০-৫০ মিনিট' : '40-50 Minutes';
  }, [liveTrackingData, mergedOrder, currentStep, isBangla]);

  // Delivery Address from API
  const deliveryAddress = useMemo(() => {
    return parseDeliveryAddress(mergedOrder?.deliveryAddress, isBangla);
  }, [mergedOrder, isBangla]);

  // Ordered Items from API
  const orderItems: any[] = useMemo(() => {
    if (!mergedOrder) return [];
    const items = mergedOrder.items || mergedOrder.products || mergedOrder.orderItems || [];
    if (!Array.isArray(items)) return [];
    const fallbackItems = Array.isArray(activeOrder?.items) ? activeOrder.items : [];
    return items.map((i: any, idx: number) => ({
      id: i.id || i.productId || i._id || String(Math.random()),
      name: i.name || i.title || i.productName || (isBangla ? 'পণ্য' : 'Item'),
      nameBn: i.nameBn || i.name || (isBangla ? 'পণ্য' : 'Item'),
      quantity: Number(i.quantity || i.qty || 1),
      price: Number(i.unitPrice !== undefined ? i.unitPrice : (i.price || 0)),
      image: extractItemImage(i, mergedOrder) || extractItemImage(fallbackItems[idx]) || '',
    }));
  }, [mergedOrder, activeOrder, isBangla]);

  // Payment & Price breakdown from API
  const paymentMethodText = useMemo(() => {
    const raw = String(mergedOrder?.paymentMethod || '').toLowerCase();
    if (raw.includes('bkash')) return isBangla ? 'বিকাশ (bKash Online)' : 'bKash Online';
    if (raw.includes('nagad')) return isBangla ? 'নগদ (Nagad Online)' : 'Nagad Online';
    if (raw.includes('card') || raw.includes('ssl')) return isBangla ? 'কার্ড পেমেন্ট (SSLCommerz)' : 'Card (SSLCommerz)';
    return isBangla ? 'ক্যাশ অন ডেলিভারি (COD)' : 'Cash on Delivery (COD)';
  }, [mergedOrder, isBangla]);

  const subTotalAmount = Number(mergedOrder?.subTotal || mergedOrder?.subtotal || 0);
  const deliveryFee = Number(
    mergedOrder?.deliveryCharge !== undefined
      ? mergedOrder?.deliveryCharge
      : mergedOrder?.deliveryFee !== undefined
      ? mergedOrder?.deliveryFee
      : 45
  );
  const discountAmount = Number(mergedOrder?.discount || 0);
  const grandTotalAmount = Number(
    mergedOrder?.grandTotal || mergedOrder?.totalAmount || mergedOrder?.total || 0
  );

  // Dynamic 30-Second Delivery OTP & QR Code State (Strictly from Backend API)
  const [deliveryVerification, setDeliveryVerification] = useState<DeliveryVerificationPayload | null>(null);
  const [qrExpiresAtMs, setQrExpiresAtMs] = useState<number>(0);
  const [qrRemainingSeconds, setQrRemainingSeconds] = useState<number>(0);
  const [qrErrorMsg, setQrErrorMsg] = useState<string | null>(null);
  const [isRiderChatOpen, setIsRiderChatOpen] = useState(false);

  const isQrVerificationStep = isServiceOrder ? (currentStep === 3 || currentStep === 4) : currentStep === 4;

  const {
    data: qrStatusData,
    error: qrStatusError,
    isLoading: isQrStatusLoading,
    isFetching: isQrStatusFetching,
    refetch: refetchQrStatus,
  } = useGetDeliveryQrStatusQuery(
    {
      orderId: String(targetId),
      saleNumber: activeOrder?.saleNumber || activeOrder?.orderNumber || routeOrderNumber || undefined,
    },
    {
      skip: !targetId || !isQrVerificationStep,
    }
  );

  refetchQrStatusRef.current = isQrVerificationStep ? refetchQrStatus : null;

  const [generateDeliveryQrMutation, { isLoading: isGeneratingQr }] = useGenerateDeliveryQrMutation();

  const applyServerVerification = useCallback((dv?: DeliveryVerificationPayload | null) => {
    const cleanOtp = dv?.otp ? String(dv.otp).trim() : '';
    if (!dv || !cleanOtp || /^[-•]+$/.test(cleanOtp)) {
      setDeliveryVerification(null);
      setQrExpiresAtMs(0);
      setQrRemainingSeconds(0);
      return;
    }

    const rem =
      typeof dv.remainingSeconds === 'number'
        ? Math.max(0, Math.floor(dv.remainingSeconds))
        : dv.expiresAt
        ? Math.max(0, Math.ceil((new Date(dv.expiresAt).getTime() - Date.now()) / 1000))
        : 0;
    const expired = Boolean(dv.isExpired) || rem <= 0;

    setDeliveryVerification(dv);
    if (expired) {
      setQrExpiresAtMs(0);
      setQrRemainingSeconds(0);
    } else {
      setQrExpiresAtMs(Date.now() + rem * 1000);
      setQrRemainingSeconds(rem);
    }
  }, []);

  const handleDownloadInvoice = useCallback(() => {
    downloadOrderInvoicePdf(displayOrderNumber || targetId, isBangla, {
      orderNumber: String(displayOrderNumber || targetId),
      createdAt: mergedOrder?.createdAt || mergedOrder?.date,
      customer: {
        name: mergedOrder?.customerName || mergedOrder?.user?.name || 'Customer',
        phone: mergedOrder?.customerPhone || mergedOrder?.user?.phone,
      },
      deliveryAddress,
      items: orderItems.map((it: any) => ({
        name: isBangla ? it.nameBn || it.name : it.name,
        quantity: it.quantity,
        price: it.price,
        total: it.price * it.quantity,
      })),
      pricing: {
        subTotal: subTotalAmount,
        deliveryCharge: deliveryFee,
        discount: discountAmount,
        grandTotal: grandTotalAmount || (subTotalAmount + deliveryFee - discountAmount),
      },
      payment: {
        method: paymentMethodText,
        status: currentStep === 5 ? 'DELIVERED & PAID' : 'PENDING',
      },
    });
  }, [displayOrderNumber, targetId, isBangla, mergedOrder, deliveryAddress, orderItems, subTotalAmount, deliveryFee, discountAmount, grandTotalAmount, paymentMethodText, currentStep]);

  // Reset local QR/OTP state when switching orders or moving from Step 3 -> Step 4 (Working) on Service Order
  const autoGeneratedQrOrderRef = useRef<string | null>(null);
  const prevServiceStepRef = useRef<TimelineStep | null>(null);
  useEffect(() => {
    setDeliveryVerification(null);
    setQrExpiresAtMs(0);
    setQrRemainingSeconds(0);
    setQrErrorMsg(null);
    autoGeneratedQrOrderRef.current = null;
    prevServiceStepRef.current = null;
  }, [targetId]);

  // When a Service Order moves from TECHNICIAN ASSIGNED (Step 3) -> Working (Step 4),
  // clear the old startOtp and load/generate the completion deliveryOtp (checked by /service-app/jobs/:id/verify).
  useEffect(() => {
    if (!isServiceOrder || !targetId) return;
    const prevStep = prevServiceStepRef.current;
    prevServiceStepRef.current = currentStep;
    if (prevStep === 3 && currentStep === 4) {
      setDeliveryVerification(null);
      setQrExpiresAtMs(0);
      setQrRemainingSeconds(0);
      autoGeneratedQrOrderRef.current = null;
      refetchQrStatusRef.current?.();
    }
  }, [isServiceOrder, currentStep, targetId]);

  // Sync active QR/OTP status:
  // - Service Step 3 (TECHNICIAN ASSIGNED): use startOtp (checked by /api/service-app/jobs/:id/start)
  // - Service Step 4 (Working) & Normal Orders: use sale.deliveryOtp via GET /orders/:id/generate-qr (checked by /verify)
  useEffect(() => {
    const addrObj =
      mergedOrder?.deliveryAddress && typeof mergedOrder.deliveryAddress === 'object'
        ? mergedOrder.deliveryAddress
        : null;
    const trackAddrObj =
      liveTrackingData?.deliveryAddress && typeof liveTrackingData.deliveryAddress === 'object'
        ? liveTrackingData.deliveryAddress
        : null;

    if (isServiceOrder && currentStep === 3) {
      const startOtpVal =
        mergedOrder?.startOtp ||
        addrObj?.startOtp ||
        liveTrackingData?.startOtp ||
        trackAddrObj?.startOtp ||
        mergedOrder?.serviceOtp;
      if (startOtpVal && !/^[-•]+$/.test(String(startOtpVal).trim())) {
        applyServerVerification({
          otp: String(startOtpVal).trim(),
          qrCode: mergedOrder?.startQr || liveTrackingData?.startQr || undefined,
        });
        return;
      }
    }

    const rawQr: any = qrStatusData;
    const qrFromStatus =
      rawQr?.deliveryVerification ||
      rawQr?.data?.deliveryVerification ||
      (rawQr?.otp ? rawQr : null) ||
      (rawQr?.data?.otp ? rawQr.data : null);

    const validQrFromStatus =
      qrFromStatus?.otp && !/^[-•]+$/.test(String(qrFromStatus.otp).trim())
        ? qrFromStatus
        : null;

    const orderLevelOtp =
      isServiceOrder && currentStep === 4
        ? mergedOrder?.deliveryOtp ||
          mergedOrder?.completeOtp ||
          mergedOrder?.completionOtp ||
          liveTrackingData?.deliveryOtp ||
          liveTrackingData?.completeOtp
        : mergedOrder?.deliveryOtp ||
          mergedOrder?.otp ||
          mergedOrder?.verificationCode ||
          liveTrackingData?.deliveryOtp ||
          liveTrackingData?.otp ||
          liveTrackingData?.verificationCode;

    const orderLevelQr =
      mergedOrder?.deliveryQrCode ||
      mergedOrder?.qrCode ||
      mergedOrder?.deliveryQr ||
      liveTrackingData?.deliveryQrCode ||
      liveTrackingData?.qrCode ||
      liveTrackingData?.deliveryQr;

    const dv =
      validQrFromStatus ||
      (mergedOrder?.deliveryVerification?.otp &&
      !/^[-•]+$/.test(String(mergedOrder.deliveryVerification.otp).trim())
        ? mergedOrder.deliveryVerification
        : null) ||
      (liveTrackingData?.deliveryVerification?.otp &&
      !/^[-•]+$/.test(String(liveTrackingData.deliveryVerification.otp).trim())
        ? liveTrackingData.deliveryVerification
        : null) ||
      (orderLevelOtp && !/^[-•]+$/.test(String(orderLevelOtp).trim())
        ? {
            otp: String(orderLevelOtp).trim(),
            qrCode: orderLevelQr ? String(orderLevelQr) : undefined,
          }
        : null);

    if (dv?.otp) {
      applyServerVerification(dv);
    }
  }, [
    isServiceOrder,
    currentStep,
    qrStatusData,
    mergedOrder?.startOtp,
    mergedOrder?.startQr,
    mergedOrder?.serviceOtp,
    mergedOrder?.deliveryAddress,
    mergedOrder?.deliveryVerification,
    mergedOrder?.deliveryOtp,
    mergedOrder?.completeOtp,
    mergedOrder?.completionOtp,
    mergedOrder?.otp,
    mergedOrder?.verificationCode,
    mergedOrder?.deliveryQrCode,
    mergedOrder?.qrCode,
    mergedOrder?.deliveryQr,
    liveTrackingData?.startOtp,
    liveTrackingData?.startQr,
    liveTrackingData?.deliveryAddress,
    liveTrackingData?.deliveryVerification,
    liveTrackingData?.deliveryOtp,
    liveTrackingData?.completeOtp,
    liveTrackingData?.otp,
    liveTrackingData?.verificationCode,
    liveTrackingData?.deliveryQrCode,
    liveTrackingData?.qrCode,
    liveTrackingData?.deliveryQr,
    applyServerVerification,
  ]);

  // Only auto-generate via POST for Step 4 (Working -> Complete) if GET returned NO valid OTP yet.
  // Never overwrite Step 3 startOtp with POST /generate-qr!
  useEffect(() => {
    if (!isServiceOrder || currentStep !== 4 || !targetId) return;
    if (isQrStatusLoading || isQrStatusFetching) return;
    if (deliveryVerification?.otp && !/^[-•]+$/.test(String(deliveryVerification.otp).trim())) return;

    const stepKey = `${targetId}_step_${currentStep}`;
    if (autoGeneratedQrOrderRef.current === stepKey) return;

    autoGeneratedQrOrderRef.current = stepKey;
    generateDeliveryQrMutation({
      orderId: String(targetId),
      saleNumber: activeOrder?.saleNumber || activeOrder?.orderNumber || routeOrderNumber || undefined,
    })
      .unwrap()
      .then((res: any) => {
        const dv =
          res?.deliveryVerification ||
          res?.data?.deliveryVerification ||
          (res?.otp ? res : null) ||
          (res?.data?.otp ? res.data : null);
        if (dv?.otp) {
          applyServerVerification(dv);
        }
      })
      .catch(() => {
        // user can still tap Generate manually
      });
  }, [
    isServiceOrder,
    isQrVerificationStep,
    currentStep,
    targetId,
    isQrStatusLoading,
    isQrStatusFetching,
    deliveryVerification?.otp,
    generateDeliveryQrMutation,
    activeOrder?.saleNumber,
    activeOrder?.orderNumber,
    routeOrderNumber,
    applyServerVerification,
  ]);

  // Live 30-second countdown timer
  useEffect(() => {
    if (!qrExpiresAtMs) {
      setQrRemainingSeconds(0);
      return;
    }

    const tick = () => {
      const left = Math.max(0, Math.ceil((qrExpiresAtMs - Date.now()) / 1000));
      setQrRemainingSeconds(left);
      if (left <= 0) {
        setQrExpiresAtMs(0);
      }
    };

    tick();
    const interval = setInterval(tick, 500);
    return () => clearInterval(interval);
  }, [qrExpiresAtMs]);

  // Fast status polling while 30s QR/OTP is active on SHIPPED orders
  // so scanning QR or verifying OTP flips the screen to DELIVERED (Completed) immediately
  // Fast status & QR sync polling while on verification step so Web & App stay in sync
  useEffect(() => {
    if (!isQrVerificationStep || !targetId) return;
    const statusPoll = setInterval(() => {
      refetchOrderById?.();
      refetchTracking?.();
      refetchOrders?.();
      refetchQrStatusRef.current?.();
    }, 4000);
    return () => clearInterval(statusPoll);
  }, [isQrVerificationStep, targetId, refetchOrderById, refetchTracking, refetchOrders]);

  // Back handler
  const handleBack = () => {
    try {
      if (navigation?.canGoBack && navigation.canGoBack()) {
        navigation.goBack();
      } else {
        rootNavigate('OrdersTab');
      }
    } catch (e) {
      rootNavigate('OrdersTab');
    }
  };

  // Generate 30s Dynamic Delivery OTP & QR Code strictly from API (POST /orders/:id/generate-qr)
  const handleGenerateOtpAndQr = async () => {
    if (isGeneratingQr || !targetId) return;
    setQrErrorMsg(null);
    try {
      const res = await generateDeliveryQrMutation({
        orderId: String(targetId),
        saleNumber: displayOrderNumber || activeOrder?.saleNumber || activeOrder?.orderNumber || routeOrderNumber || undefined,
      }).unwrap();

      const rawRes: any = res;
      const dv =
        rawRes?.deliveryVerification ||
        rawRes?.data?.deliveryVerification ||
        (rawRes?.otp ? rawRes : null) ||
        (rawRes?.data?.otp ? rawRes.data : null);

      if (dv?.otp) {
        applyServerVerification(dv);
      } else {
        setQrErrorMsg(
          res?.message ||
            (isBangla ? 'কোড ও QR জেনারেট করা যায়নি।' : 'Failed to generate OTP & QR.')
        );
      }
    } catch (err: any) {
      console.warn('[OrderTrackingScreen] generateDeliveryQr error:', err);
      const errMsg =
        err?.data?.message ||
        err?.data?.error ||
        err?.message ||
        (isBangla
          ? 'কোড ও QR জেনারেট করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।'
          : 'Failed to generate code & QR. Please try again.');
      setQrErrorMsg(errMsg);
    }
  };

  // Helpline Call Action
  const handleSupportCall = () => {
    try {
      startGlobalSupportCall(String(displayOrderNumber || targetId));
    } catch (e) {
      Alert.alert(
        isBangla ? 'সাপোর্ট কল' : 'Support Call',
        isBangla ? 'ইন-অ্যাপ সাপোর্ট টিম শীঘ্রই কল সংযুক্ত করবে।' : 'In-app support team will connect shortly.'
      );
    }
  };

  // Admin Support Chat Action (In-app only)
  const handleSupportChat = () => {
    try {
      openGlobalSupportChat(String(displayOrderNumber || targetId));
    } catch (e) {
      Alert.alert(
        isBangla ? 'সাপোর্ট চ্যাট' : 'Support Chat',
        isBangla ? 'ইন-অ্যাপ অ্যাডমিন সাপোর্ট টিম শীঘ্রই সংযুক্ত হচ্ছে...' : 'Connecting to in-app live support...'
      );
    }
  };

  // App-to-App In-App Calling to Delivery Rider (No SIM phone dialing required)
  const handleCallRider = () => {
    try {
      startGlobalSupportCall(
        String(displayOrderNumber || targetId),
        riderInfo.name || (isBangla ? 'ডেলিভারি রাইডার' : 'Delivery Rider'),
        isBangla ? 'অ্যাসাইনড রাইডার' : 'Assigned Rider',
        riderInfo.id || undefined
      );
    } catch (e) {
      Alert.alert(
        isBangla ? 'রাইডার কল' : 'Rider Call',
        isBangla ? 'রাইডারের সাথে ইন-অ্যাপ কল সংযুক্ত হচ্ছে...' : 'Connecting in-app call to rider...'
      );
    }
  };

  // Check if Out for Delivery is active
  const isOutForDelivery = isQrVerificationStep;

  const bgScreen = isDarkMode ? '#020617' : '#F8FAFC';
  const bgCard = isDarkMode ? '#0F172A' : '#FFFFFF';
  const borderCard = isDarkMode ? '#1E293B' : '#E2E8F0';
  const textPrimary = isDarkMode ? '#F8FAFC' : '#0F172A';
  const textSecondary = isDarkMode ? '#94A3B8' : '#64748B';

  // ────────────────────────────────────────────────────────────
  // 30-SECOND DYNAMIC DELIVERY OTP & QR CODE CARD (SHIPPED ONLY)
  // ────────────────────────────────────────────────────────────
  const renderDeliveryOtpCard = () => {
    const isDelivered = currentStep === 5;
    const hasGenerated = Boolean(deliveryVerification?.otp);
    // Keep QR & OTP active (1-time per step; do not expire/hide after 30s)
    const isActive = hasGenerated;
    const isExpired = false;
    const validityTotal = deliveryVerification?.validitySeconds || 30;
    const progressPct = 100;
    const otpDigits = hasGenerated && deliveryVerification?.otp
      ? String(deliveryVerification.otp).split('')
      : ['•', '•', '•', '•', '•', '•'];

    if (isDelivered) {
      return (
        <View style={[styles.whiteOtpCard, isDarkMode && { backgroundColor: bgCard, borderColor: borderCard }]}>
          <View style={styles.whiteOtpTitleGroup}>
            <View style={[styles.whiteOtpIconBadge, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }]}>
              <Ionicons name="checkmark-done-circle" size={22} color="#059669" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={[styles.whiteOtpCardTitle, isDarkMode && { color: textPrimary }]}>
                  {isBangla ? 'ডেলিভারি ভেরিফিকেশন' : 'Delivery Verification'}
                </Text>
                <View style={[styles.whiteOtpStatusPill, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }]}>
                  <Ionicons name="shield-checkmark" size={11} color="#059669" />
                  <Text style={[styles.whiteOtpStatusText, { color: '#059669' }]}>
                    {isBangla ? 'ভেরিফাইড' : 'Verified'}
                  </Text>
                </View>
              </View>
              <Text style={[styles.whiteOtpCardSubtitle, isDarkMode && { color: textSecondary }]}>
                {isBangla
                  ? 'অর্ডারটি রাইডার দ্বারা সফলভাবে ভেরিফাই ও ডেলিভারি সম্পন্ন হয়েছে।'
                  : 'Order has been verified and delivered by the rider.'}
              </Text>
            </View>
          </View>
        </View>
      );
    }

    const statusBadgeBg = isActive
      ? qrRemainingSeconds <= 10
        ? '#FEF2F2'
        : '#ECFDF5'
      : isExpired
      ? '#FFF1F2'
      : '#FEF3C7';
    const statusBadgeBorder = isActive
      ? qrRemainingSeconds <= 10
        ? '#FECACA'
        : '#A7F3D0'
      : isExpired
      ? '#FECDD3'
      : '#FDE68A';
    const statusBadgeColor = isActive
      ? qrRemainingSeconds <= 10
        ? '#DC2626'
        : '#059669'
      : isExpired
      ? '#E11D48'
      : '#B45309';

    return (
      <View style={[styles.whiteOtpCard, isDarkMode && { backgroundColor: bgCard, borderColor: borderCard }]}>
        {/* Top Header Row */}
        <View style={styles.whiteOtpHeaderRow}>
          <View style={styles.whiteOtpTitleGroup}>
            <View style={styles.whiteOtpIconBadge}>
              <Ionicons name="qr-code-outline" size={20} color="#D97706" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <Text style={[styles.whiteOtpCardTitle, isDarkMode && { color: textPrimary }]}>
                  {isBangla ? 'ডেলিভারি ওটিপি ও QR কোড' : 'Delivery OTP & QR Code'}
                </Text>
                <View
                  style={[
                    styles.whiteOtpStatusPill,
                    {
                      backgroundColor: isActive ? '#ECFDF5' : '#FEF3C7',
                      borderColor: isActive ? '#A7F3D0' : '#FDE68A',
                    },
                  ]}
                >
                  <Ionicons
                    name={isActive ? 'shield-checkmark-outline' : 'shield-outline'}
                    size={12}
                    color={isActive ? '#059669' : '#B45309'}
                  />
                  <Text style={[styles.whiteOtpStatusText, { color: isActive ? '#059669' : '#B45309' }]}>
                    {isActive
                      ? isBangla
                        ? 'সক্রিয়'
                        : 'Active'
                      : isBangla
                      ? 'ভেরিফিকেশন'
                      : 'Verification'}
                  </Text>
                </View>
              </View>
              <Text style={[styles.whiteOtpCardSubtitle, isDarkMode && { color: textSecondary }]}>
                {isActive
                  ? isServiceOrder
                    ? currentStep === 4
                      ? isBangla
                        ? 'সার্ভিস সম্পন্ন (CONFIRM SERVICE) করতে এই নতুন OTP বা QR কোডটি দিন।'
                        : 'Share this new OTP or QR code to complete the service.'
                      : isBangla
                      ? 'কাজ শুরু করতে টেকনিশিয়ানকে এই OTP বা QR কোডটি দিন।'
                      : 'Share this OTP or let the technician scan the QR code to start work.'
                    : isBangla
                    ? 'রাইডারকে এই কোডটি বলুন অথবা QR কোডটি স্ক্যান করতে দিন'
                    : 'Share this OTP or let the rider scan the QR code'
                  : isBangla
                  ? 'ভেরিফিকেশনের জন্য বাটনে ক্লিক করে OTP ও QR কোড নিন।'
                  : 'Tap Generate Code to get your Verification OTP & QR Code.'}
              </Text>
            </View>
          </View>
        </View>

        {/* OTP Digits Box */}
        <View
          style={[
            styles.whiteOtpDigitContainer,
            isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' },
            isExpired && { opacity: 0.55 },
          ]}
        >
          <View style={styles.whiteOtpDigitsRow}>
            {otpDigits.map((digit, i) => (
              <View
                key={i}
                style={[
                  styles.whiteOtpDigitBox,
                  isDarkMode && { backgroundColor: '#0F172A', borderColor: '#475569' },
                ]}
              >
                <Text
                  style={[
                    styles.whiteOtpDigitText,
                    isDarkMode && { color: '#F8FAFC' },
                    !isActive && { color: '#94A3B8' },
                  ]}
                >
                  {digit}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* QR Code Display (Always shown when OTP is available from API) */}
        {hasGenerated && (deliveryVerification?.qrCode || deliveryVerification?.otp) ? (
          <View
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              marginTop: 8,
              marginBottom: 12,
              padding: 16,
              borderRadius: 18,
              backgroundColor: '#FFFFFF',
                            borderColor: isExpired ? '#FECDD3' : '#E2E8F0',
              position: 'relative',
            }}
          >
            <Image
              source={{
                uri:
                  deliveryVerification?.qrCode ||
                  `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(
                    String(deliveryVerification?.otp || '')
                  )}`,
              }}
              style={{ width: 236, height: 236, opacity: isExpired ? 0.18 : 1 }}
              resizeMode="contain"
            />
            {isExpired && (
              <View
                style={{
                  position: 'absolute',
                  backgroundColor: '#FFF1F2',
                  borderColor: '#FECDD3',
                                    paddingHorizontal: 14,
                  paddingVertical: 6,
                  borderRadius: 12,
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '900', color: '#E11D48' }}>
                  {isBangla ? 'QR মেয়াদ শেষ (৩০ সে.)' : 'QR Expired (30s)'}
                </Text>
              </View>
            )}
          </View>
        ) : null}

        {/* API Error Notice */}
        {qrErrorMsg ? (
          <View
            style={{
              marginBottom: 8,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 10,
              backgroundColor: isDarkMode ? '#450A0A' : '#FFF1F2',
                            borderColor: isDarkMode ? '#991B1B' : '#FECDD3',
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#E11D48', textAlign: 'center' }}>
              {qrErrorMsg}
            </Text>
          </View>
        ) : null}

        {/* Generate Code & QR Button */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleGenerateOtpAndQr}
          disabled={isGeneratingQr}
          style={[
            styles.whiteOtpGenerateBtn,
            isExpired && { backgroundColor: '#E11D48' },
            isGeneratingQr && { opacity: 0.7 },
          ]}
        >
          {isGeneratingQr ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Ionicons name={hasGenerated ? 'refresh' : 'qr-code'} size={17} color="#FFFFFF" />
          )}
          <Text style={styles.whiteOtpGenerateBtnText}>
            {isGeneratingQr
              ? isBangla
                ? 'তৈরি হচ্ছে...'
                : 'Generating...'
              : hasGenerated
              ? isBangla
                ? 'নতুন কোড ও QR জেনারেট করুন'
                : 'Generate New Code & QR'
              : isBangla
              ? 'Generate Code (কোড ও QR তৈরি করুন)'
              : 'Generate Code'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={[styles.rootContainer, { backgroundColor: bgScreen, paddingTop: insets.top }]}>
      {/* ──────────────────────────────────────────────────────────
          1. শীর্ষ হেডার বার (Header): [লোগো] [EN/বাং] [ডার্ক/লাইট 🌙] [মেনু ☰]
         ────────────────────────────────────────────────────────── */}
      <View
        style={[
          styles.headerTopBar,
          {
            backgroundColor: bgCard,
            borderBottomColor: borderCard,
          },
        ]}
      >
        {/* [লোগো] */}
        <HeaderLogo />

        {/* Right actions: [EN/বাং] [ডার্ক/লাইট 🌙] [মেনু ☰] */}
        <View style={styles.headerRightActions}>
          {/* [EN/বাং] */}
          <View
            style={[
              styles.langToggleContainer,
              {
                backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9',
                borderColor: isDarkMode ? '#334155' : '#E2E8F0',
              },
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setLanguage('EN')}
              style={[
                styles.langBtn,
                language === 'EN' && { backgroundColor: '#2563EB' },
              ]}
            >
              <Text
                style={[
                  styles.langText,
                  { color: language === 'EN' ? '#FFFFFF' : textSecondary },
                ]}
              >
                EN
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setLanguage('BN')}
              style={[
                styles.langBtn,
                language === 'BN' && { backgroundColor: '#2563EB' },
              ]}
            >
              <Text
                style={[
                  styles.langText,
                  { color: language === 'BN' ? '#FFFFFF' : textSecondary },
                ]}
              >
                বাং
              </Text>
            </TouchableOpacity>
          </View>

          {/* [ডার্ক/লাইট মোড 🌙] */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={toggleTheme}
            style={[styles.headerIconButton, { backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9' }]}
            accessibilityLabel="Toggle Theme"
          >
            <Ionicons
              name={isDarkMode ? 'moon' : 'sunny-outline'}
              size={18}
              color={isDarkMode ? '#F59E0B' : '#0F172A'}
            />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing || isOrdersFetching}
            onRefresh={handleRefresh}
            colors={['#F59E0B']}
            tintColor="#F59E0B"
          />
        }
      >
        {/* ──────────────────────────────────────────────────────────
            2. পেজ হেডার রো: ORDER TRACKING: #JB-1001   [← ব্যাকে যান বাটন]
           ────────────────────────────────────────────────────────── */}
        <View
          style={[
            styles.pageHeaderRow,
            {
              backgroundColor: bgCard,
              borderBottomColor: borderCard,
            },
          ]}
        >
          <View style={styles.orderIdTitleBox}>
            <View style={styles.liveDot} />
            <Text
              numberOfLines={1}
              style={[styles.orderTitleText, { color: textPrimary }]}
            >
              {isBangla ? 'অর্ডার ট্র্যাকিং' : 'ORDER TRACKING'}
            </Text>
          </View>

          {/* [← ব্যাকে যান বাটন] */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleBack}
            style={[
              styles.backButton,
              {
                backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9',
                borderColor: borderCard,
              },
            ]}
          >
            <Ionicons name="arrow-back" size={16} color={textPrimary} />
            <Text style={[styles.backButtonText, { color: textPrimary }]}>
              {isBangla ? 'ব্যাকে যান' : 'Go Back'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* ──────────────────────────────────────────────────────────
            LOADING STATE
           ────────────────────────────────────────────────────────── */}
        {isOrdersLoading && !mergedOrder && (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#F59E0B" />
            <Text style={[styles.loadingText, { color: textSecondary }]}>
              {isBangla ? 'অর্ডারের লাইভ তথ্য লোড হচ্ছে...' : 'Loading live order tracking data from API...'}
            </Text>
          </View>
        )}

        {/* ──────────────────────────────────────────────────────────
            EMPTY STATE (If no orders exist in API)
           ────────────────────────────────────────────────────────── */}
        {!isOrdersLoading && !mergedOrder && (
          <View style={styles.sectionWrapper}>
            <View style={[styles.cardBox, { backgroundColor: bgCard, borderColor: borderCard, alignItems: 'center', paddingVertical: 40 }]}>
              <View style={styles.emptyIconBox}>
                <Ionicons name="cube-outline" size={44} color="#F59E0B" />
              </View>
              <Text style={[styles.emptyTitle, { color: textPrimary }]}>
                {isBangla ? 'কোনো সক্রিয় অর্ডার পাওয়া যায়নি' : 'No Active Order Found'}
              </Text>
              <Text style={[styles.emptyDesc, { color: textSecondary }]}>
                {isBangla
                  ? 'আপনার অ্যাকাউন্টে বর্তমানে কোনো অর্ডার নেই। পণ্য অর্ডার করতে হোমপেজ অথবা ক্যাটাগরি ব্রাউজ করুন।'
                  : 'You do not have any active orders right now. Start shopping to track your package live!'}
              </Text>

              <View style={styles.emptyActionsRow}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => rootNavigate('HomeTab')}
                  style={styles.emptyShopBtn}
                >
                  <Ionicons name="bag-handle" size={16} color="#0F172A" />
                  <Text style={styles.emptyShopBtnText}>
                    {isBangla ? 'কেনাকাটা করুন' : 'Start Shopping'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => rootNavigate('OrdersTab')}
                  style={[styles.emptyOrdersBtn, { borderColor: borderCard }]}
                >
                  <Ionicons name="receipt-outline" size={16} color={textPrimary} />
                  <Text style={[styles.emptyOrdersBtnText, { color: textPrimary }]}>
                    {isBangla ? 'অর্ডার হিস্টোরি' : 'Order History'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {/* ──────────────────────────────────────────────────────────
            REAL API ORDER DATA PRESENTATION
           ────────────────────────────────────────────────────────── */}
        {mergedOrder && (
          <>
            {/* ──────────────────────────────────────────────────────────
                4. ৫-ধাপের ডেলিভারি টাইমলাইন (Delivery Timeline from API Status)
                   (1) ORDER PLACED       - অর্ডার প্লেস করা হয়েছে
                   (2) CONFIRMED          - অর্ডার নিশ্চিতকরণ
                   (3) PREPARING TO SHIP  - শিপিংয়ের জন্য প্রস্তুত করা হচ্ছে
                   (4) SHIPPED            - শিপড ও ডেলিভারির পথে
                   (5) DELIVERED          - ডেলিভারি সম্পন্ন
               ────────────────────────────────────────────────────────── */}
            <View style={styles.sectionWrapper}>
              <View
                style={[
                  styles.cardBox,
                  {
                    backgroundColor: bgCard,
                    borderColor: borderCard,
                  },
                ]}
              >
                <View style={[styles.cardTitleBar, { borderBottomColor: borderCard }]}>
                  <View style={styles.cardTitleLeft}>
                    <Ionicons name="git-commit-outline" size={18} color="#F59E0B" />
                    <Text style={[styles.cardTitleText, { color: textPrimary }]}>
                      {isBangla ? 'অর্ডার স্ট্যাটাস' : 'Order Status'}
                      {Boolean(displayOrderNumber) ? (
                        <Text style={{ color: '#F59E0B', fontWeight: '900' }}>
                          {' '}#{displayOrderNumber}
                        </Text>
                      ) : null}
                    </Text>
                  </View>
                  <Text style={styles.liveStatusBadge}>
                    {isBangla ? 'স্ট্যাটাস' : 'Status'}
                  </Text>
                </View>

                <View style={styles.timelineList}>
                  {activeTimelineSteps.map((item, idx) => {
                    const isOrderDelivered = currentStep === 5;
                    const isCompleted = isOrderDelivered ? item.step <= 5 : item.step < currentStep;
                    const isCurrent = isOrderDelivered ? false : item.step === currentStep;
                    const isLast = idx === activeTimelineSteps.length - 1;

                    return (
                      <View key={item.step} style={styles.timelineRow}>
                        {/* Step Icon & Connector */}
                        <View style={styles.timelineIconCol}>
                          <View
                            style={[
                              styles.timelineCircle,
                              isCompleted
                                ? styles.circleCompleted
                                : isCurrent
                                ? styles.circleCurrent
                                : [
                                    styles.circlePending,
                                    {
                                      backgroundColor: isDarkMode ? '#0F172A' : '#F1F5F9',
                                      borderColor: isDarkMode ? '#334155' : '#CBD5E1',
                                    },
                                  ],
                            ]}
                          >
                            {isCompleted ? (
                              <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                            ) : isCurrent ? (
                              <Ionicons name={item.icon} size={16} color="#0F172A" />
                            ) : (
                              <Text style={[styles.stepNumText, { color: textSecondary }]}>
                                {item.step}
                              </Text>
                            )}
                          </View>

                          {!isLast && (
                            <View
                              style={[
                                styles.timelineLine,
                                {
                                  backgroundColor: isCompleted
                                    ? '#10B981'
                                    : isCurrent
                                    ? '#F59E0B80'
                                    : isDarkMode
                                    ? '#1E293B'
                                    : '#E2E8F0',
                                },
                              ]}
                            />
                          )}
                        </View>

                        {/* Step Details */}
                        <View style={styles.timelineDetailsCol}>
                          <View style={styles.stepTitleRow}>
                            <Text
                              style={[
                                styles.stepTitleText,
                                {
                                  color: isCurrent
                                    ? '#F59E0B'
                                    : isOrderDelivered && isLast
                                    ? '#10B981'
                                    : isCompleted
                                    ? textPrimary
                                    : textSecondary,
                                },
                              ]}
                            >
                              ({item.step}) {isBangla ? item.titleBn : item.titleEn}
                            </Text>
                            {isCurrent && (
                              <View style={styles.currentStepPill}>
                                <Text style={styles.currentStepPillText}>
                                  {isBangla ? 'বর্তমান' : 'Active'}
                                </Text>
                              </View>
                            )}
                            {isOrderDelivered && isLast && (
                              <View
                                style={[
                                  styles.currentStepPill,
                                  {
                                    backgroundColor: '#10B98120',
                                    borderColor: '#10B98150',
                                  },
                                ]}
                              >
                                <Text style={[styles.currentStepPillText, { color: '#10B981' }]}>
                                  {isBangla ? 'সম্পন্ন' : 'Completed'}
                                </Text>
                              </View>
                            )}
                          </View>

                          <Text
                            style={[
                              styles.stepSubtitleText,
                              {
                                color: isCurrent
                                  ? textPrimary
                                  : textSecondary,
                              },
                            ]}
                          >
                            {isBangla ? item.subtitleBn : item.subtitleEn}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            </View>

            {/* ──────────────────────────────────────────────────────────
                5. ডেলিভারি ওটিপি কোড (OTP) কার্ড
                   (কেবলমাত্র স্ট্যাটাস SHIPPED হলে প্রদর্শিত হবে, তার আগে আসবে না)
               ────────────────────────────────────────────────────────── */}
            {isQrVerificationStep && (
              <View style={styles.sectionWrapper}>
                {renderDeliveryOtpCard()}
              </View>
            )}

            {/* ──────────────────────────────────────────────────────────
                রাইডার ও সাপোর্ট সেকশন (SHIPPED স্ট্যাটাসের ওপর নির্ভর করে)
                • ধাপ ১-৩ (!isShipped): ইন-অ্যাপ কাস্টমার সাপোর্ট কার্ড
                • ধাপ ৪ (SHIPPED): লাইভ ম্যাপ ও রাইডার ডিটেইলস
                • ধাপ ৫ (DELIVERED): ডেলিভারি সম্পন্ন হলে ম্যাপ ও রাইডার ডিটেইলস হাইড থাকবে
               ────────────────────────────────────────────────────────── */}
            {!isShipped ? (
              /* ========================================================
                 ▶ অর্ডার SHIPPED না হওয়া পর্যন্ত (ধাপ ১, ২, ৩):
                   • ইন-অ্যাপ কাস্টমার সাপোর্ট চ্যাট ও ইন-অ্যাপ কল
                   • কোনো এক্সটার্নাল ফোন নাম্বার বা ডায়ালার ছাড়া
                 ======================================================== */
              <View style={styles.sectionWrapper}>
                <View
                  style={[
                    styles.cardBox,
                    {
                      backgroundColor: isDarkMode ? '#1E1B13' : '#FFFBEB',
                      borderColor: '#F59E0B50',
                    },
                  ]}
                >
                  <View style={styles.adminHeaderRow}>
                    <View style={styles.adminIconBox}>
                      <Ionicons name="headset" size={20} color="#F59E0B" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.adminStatusRow}>
                        <Text style={[styles.adminTitleText, { color: textPrimary }]}>
                          {isBangla ? 'কাস্টমার সাপোর্ট' : 'Customer Support'}
                        </Text>
                        <View style={styles.greenDotSmall} />
                      </View>
                      <Text style={styles.adminSubtitleText}>
                        {isBangla ? '২৪/৭ সার্বক্ষণিক হেল্পডেস্ক' : '24/7 Dedicated Helpdesk'}
                      </Text>
                    </View>
                  </View>

                  {/* Buttons: বাটন ১ & বাটন ২ */}
                  <View style={styles.actionButtonsRow}>
                    {/* বাটন ১: [💬 সাপোর্টে চ্যাট করুন] */}
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={handleSupportChat}
                      style={styles.adminChatBtn}
                    >
                      <Ionicons name="chatbubbles" size={16} color="#0F172A" />
                      <Text style={styles.adminChatBtnText}>
                        {isBangla ? 'সাপোর্ট চ্যাট' : 'Support Chat'}
                      </Text>
                    </TouchableOpacity>

                    {/* বাটন ২: [📞 সাপোর্ট হেল্পলাইনে কল করুন] */}
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={handleSupportCall}
                      style={[
                        styles.helplineBtn,
                        {
                          backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
                          borderColor: borderCard,
                        },
                      ]}
                    >
                      <Ionicons name="call" size={15} color="#10B981" />
                      <Text style={[styles.helplineBtnText, { color: textPrimary }]}>
                        {isBangla ? 'হেল্পলাইনে কল' : 'Call Helpline'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Step 1 ONLY: Customer Order Cancel Request Button */}
                  {canCancel && (
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => setIsCancelModalOpen(true)}
                      style={{
                        marginTop: 10,
                        paddingVertical: 11,
                        borderRadius: 14,
                                                borderColor: isDarkMode ? '#7F1D1D' : '#FECDD3',
                        backgroundColor: isDarkMode ? '#450A0A50' : '#FFF1F2',
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                      }}
                    >
                      <Ionicons name="close-circle-outline" size={16} color="#E11D48" />
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#E11D48' }}>
                        {isBangla ? 'অর্ডার বাতিল করুন' : 'Cancel Order'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ) : (isServiceOrder ? (currentStep === 3 || currentStep === 4) : currentStep === 4) ? (
              /* ========================================================
                 ▶ অর্ডার SHIPPED হলে (ধাপ ৪) এবং ডেলিভারি সম্পন্ন হওয়ার আগ পর্যন্ত:
                   • লাইভ ডার্ক গ্রিড জিপিএস রুট ম্যাপ
                   • রাইডার কার্ড: ছবি, নাম ও [কল] / [চ্যাট] বাটন
                 (ডেলিভারি সম্পন্ন হলে অর্থাৎ Step 5-এ এগুলো হাইড হয়ে যাবে)
                 ======================================================== */
              <View style={styles.sectionWrapper}>
                <View style={{ gap: 14 }}>
                  {/* ──────────────────────────────────────────────────────
                      লাইভ জিপিএস রুট ম্যাপ (Live GPS Route Map & Telemetry)
                      ট্যাপ করলে ফুল-স্ক্রিন রিয়েল রোড ম্যাপ পেইজ ওপেন হবে
                     ────────────────────────────────────────────────────── */}
                  {/* ──────────────────────────────────────────────────────
                      লাইভ জিপিএস রুট ম্যাপ (Pure Live Real Map - Zero Text)
                      ক্লিক করলেই সরাসরি ফুল পেজ ওপেন হবে
                     ────────────────────────────────────────────────────── */}
                  <TouchableOpacity
                    activeOpacity={0.92}
                    onPress={() => {
                      (navigation as any).navigate('LiveTrackingMap', {
                        orderId: targetId,
                        orderNumber: displayOrderNumber,
                      });
                    }}
                    style={styles.pureRealMapCard}
                  >
                    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                      <WebView
                        ref={miniMapRef}
                        originWhitelist={['*']}
                        source={{ html: miniMapHtml }}
                        style={styles.miniMapWebView}
                        scrollEnabled={false}
                        javaScriptEnabled={true}
                        domStorageEnabled={true}
                      />
                    </View>
                  </TouchableOpacity>

                  {/* ──────────────────────────────────────────────────────
                      রাইডার কার্ড: ছবি, নাম ও [কল] / [চ্যাট] বাটন (API Data)
                     ────────────────────────────────────────────────────── */}
                  <View
                    style={[
                      styles.cardBox,
                      {
                        backgroundColor: bgCard,
                        borderColor: borderCard,
                      },
                    ]}
                  >
                    <View style={styles.riderCardTop}>
                      {/* Rider Avatar */}
                      <View
                        style={[
                          styles.riderAvatarBox,
                          {
                            backgroundColor: isDarkMode ? '#1E293B' : '#FEF3C7',
                            borderColor: '#F59E0B40',
                          },
                        ]}
                      >
                        {riderInfo.avatar ? (
                          <Image
                            source={{ uri: riderInfo.avatar }}
                            style={styles.riderAvatarImg}
                          />
                        ) : (
                          <View style={styles.riderAvatarPlaceholder}>
                            <Ionicons name="person" size={22} color="#F59E0B" />
                          </View>
                        )}
                      </View>

                      {/* Rider Name & Rating */}
                      <View style={styles.riderInfoCol}>
                        <View style={styles.riderNameRow}>
                          <Text style={[styles.riderNameText, { color: textPrimary }]}>
                            {riderInfo.name}
                          </Text>
                          <Ionicons name="checkmark-circle" size={15} color="#10B981" />
                        </View>

                        <View style={styles.riderRatingRow}>
                          <View style={styles.ratingStarGroup}>
                            <Ionicons name="star" size={12} color="#F59E0B" />
                            <Text style={styles.ratingNumText}>{riderInfo.rating}</Text>
                          </View>
                          <Text style={[styles.dotSep, { color: textSecondary }]}>•</Text>
                          <Text style={[styles.deliveriesCountText, { color: textSecondary }]}>
                            {riderInfo.totalDeliveries} {isBangla ? 'ডেলিভারি' : 'Deliveries'}
                          </Text>
                        </View>

                        <Text style={[styles.bikeModelText, { color: textSecondary }]}>
                          {riderInfo.bikeModel}
                        </Text>
                      </View>
                    </View>

                    {/* Rider Action Buttons: [কল বাটন] & [চ্যাট বাটন] */}
                    <View style={styles.actionButtonsRow}>
                      {/* [কল বাটন] */}
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={handleCallRider}
                        style={styles.riderCallBtn}
                      >
                        <Ionicons name="call" size={15} color="#FFFFFF" />
                        <Text style={styles.riderCallBtnText}>
                          {isBangla ? 'কল করুন' : 'Call Rider'}
                        </Text>
                      </TouchableOpacity>

                      {/* [চ্যাট বাটন] */}
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => setIsRiderChatOpen(true)}
                        style={styles.riderChatBtn}
                      >
                        <Ionicons name="chatbubbles" size={15} color="#0F172A" />
                        <Text style={styles.riderChatBtnText}>
                          {isBangla ? 'চ্যাট করুন' : 'Chat with Rider'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </View>
            ) : null}

            {/* ──────────────────────────────────────────────────────────
                6. অর্ডার সারাংশ কার্ড (Order Summary from API)
                   অর্ডার নং, পূর্ণ ডেলিভারি ঠিকানা এবং বর্তমান স্ট্যাটাস
               ────────────────────────────────────────────────────────── */}
            <View style={[styles.sectionWrapper, { marginBottom: 28 }]}>
              <View
                style={[
                  styles.cardBox,
                  {
                    backgroundColor: bgCard,
                    borderColor: borderCard,
                  },
                ]}
              >
                <View style={[styles.cardTitleBar, { borderBottomColor: borderCard }]}>
                  <View style={styles.cardTitleLeft}>
                    <Ionicons name="receipt-outline" size={18} color="#F59E0B" />
                    <Text style={[styles.cardTitleText, { color: textPrimary }]}>
                      {isBangla ? 'অর্ডার সারাংশ' : 'Order Summary'}
                    </Text>
                  </View>

                  {/* বর্তমান স্ট্যাটাস ব্যাজ */}
                  <View style={styles.currentStatusBadge}>
                    <Text style={styles.currentStatusBadgeText}>
                      {isBangla
                        ? activeTimelineSteps[currentStep - 1]?.titleBn
                        : activeTimelineSteps[currentStep - 1]?.titleEn}
                    </Text>
                  </View>
                </View>

                {/* অর্ডার নং */}
                <View style={styles.summaryItemRow}>
                  <Text style={[styles.summaryLabel, { color: textSecondary }]}>
                    {isBangla ? 'অর্ডার নম্বর:' : 'Order Number:'}
                  </Text>
                  <Text style={[styles.summaryValue, { color: textPrimary }]}>
                    #{displayOrderNumber}
                  </Text>
                </View>

                {/* অর্ডার তারিখ */}
                {(mergedOrder.createdAt || mergedOrder.date) && (
                  <View style={styles.summaryItemRow}>
                    <Text style={[styles.summaryLabel, { color: textSecondary }]}>
                      {isBangla ? 'অর্ডারের তারিখ:' : 'Order Date:'}
                    </Text>
                    <Text style={[styles.summaryValue, { color: textPrimary }]}>
                      {new Date(mergedOrder.createdAt || mergedOrder.date).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </Text>
                  </View>
                )}

                {/* পূর্ণ ডেলিভারি ঠিকানা */}
                <View style={[styles.summaryAddressSection, { borderTopColor: borderCard }]}>
                  <View style={styles.summaryAddressRow}>
                    <Ionicons name="location" size={17} color="#EF4444" style={{ marginTop: 2 }} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.summaryAddressTitle, { color: textPrimary }]}>
                        {isBangla ? 'পূর্ণ ডেলিভারি ঠিকানা:' : 'Full Delivery Address:'}
                      </Text>
                      <Text style={[styles.summaryAddressText, { color: textSecondary }]}>
                        {deliveryAddress}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* আইটেম তালিকা (Items list from API) */}
                {orderItems.length > 0 && (
                  <View style={[styles.itemsListContainer, { borderTopColor: borderCard }]}>
                    <Text style={[styles.itemsListHeader, { color: textSecondary }]}>
                      {isBangla ? `পণ্য তালিকা (${orderItems.length}টি)` : `Ordered Items (${orderItems.length})`}
                    </Text>
                    {orderItems.map((item) => (
                      <View key={item.id} style={styles.orderItemRow}>
                        {item.image ? (
                          <Image source={{ uri: item.image }} style={styles.itemThumbImg} />
                        ) : (
                          <View style={[styles.itemThumbPlaceholder, { backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9' }]}>
                            <Ionicons name="cube-outline" size={14} color={textSecondary} />
                          </View>
                        )}
                        <View style={{ flex: 1, marginHorizontal: 8 }}>
                          <Text numberOfLines={1} style={[styles.itemNameText, { color: textPrimary }]}>
                            {isBangla ? item.nameBn : item.name}
                          </Text>
                          <Text style={[styles.itemQtyText, { color: textSecondary }]}>
                            {isBangla ? `পরিমাণ: ${item.quantity}টি` : `Qty: ${item.quantity}`}
                          </Text>
                        </View>
                        <Text style={[styles.itemPriceText, { color: textPrimary }]}>
                          ৳{formatAmount(item.price * item.quantity)}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                {/* বিল বিবরণী */}
                <View style={[styles.billSummarySection, { borderTopColor: borderCard }]}>
                  {subTotalAmount > 0 && (
                    <View style={styles.billLineRow}>
                      <Text style={[styles.billLineLabel, { color: textSecondary }]}>
                        {isBangla ? 'সাব-টোটাল:' : 'Subtotal:'}
                      </Text>
                      <Text style={[styles.billLineVal, { color: textPrimary }]}>৳{formatAmount(subTotalAmount)}</Text>
                    </View>
                  )}

                  <View style={styles.billLineRow}>
                    <Text style={[styles.billLineLabel, { color: textSecondary }]}>
                      {isBangla ? 'ডেলিভারি চার্জ:' : 'Delivery Fee:'}
                    </Text>
                    <Text style={[styles.billLineVal, { color: textPrimary }]}>৳{formatAmount(deliveryFee)}</Text>
                  </View>

                  {discountAmount > 0 && (
                    <View style={styles.billLineRow}>
                      <Text style={[styles.billLineLabel, { color: '#10B981' }]}>
                        {isBangla ? 'ডিসকাউন্ট ছাড়:' : 'Discount:'}
                      </Text>
                      <Text style={[styles.billLineVal, { color: '#10B981' }]}>-৳{formatAmount(discountAmount)}</Text>
                    </View>
                  )}
                </View>

                {/* পেমেন্ট মেথড ও মোট বিল */}
                <View style={[styles.summaryFooterRow, { borderTopColor: borderCard }]}>
                  <View>
                    <Text style={[styles.summarySubLabel, { color: textSecondary }]}>
                      {isBangla ? 'পেমেন্ট মাধ্যম:' : 'Payment Method:'}
                    </Text>
                    <Text style={[styles.summaryPaymentVal, { color: textPrimary }]}>
                      {paymentMethodText}
                    </Text>
                  </View>

                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.summarySubLabel, { color: textSecondary }]}>
                      {isBangla ? 'সর্বমোট বিল:' : 'Total Amount:'}
                    </Text>
                    <Text style={styles.summaryTotalVal}>
                      ৳{formatAmount(grandTotalAmount || (subTotalAmount + deliveryFee - discountAmount))}
                    </Text>
                  </View>
                </View>

                {/* Download Invoice Button (SHIPPED স্ট্যাটাসে আসার পরেই কেবল ইনভয়েস ডাউনলোড অপশন দেখাবে) */}
                {isShipped && (
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={handleDownloadInvoice}
                    style={[
                      styles.pdfDownloadButton,
                      {
                        backgroundColor: isDarkMode ? '#451A03' : '#FFFBEB',
                        borderColor: isDarkMode ? '#F59E0B' : '#FDE68A',
                      },
                    ]}
                  >
                    <Ionicons name="document-text" size={18} color="#F59E0B" />
                    <Text style={[styles.pdfDownloadTitle, { color: isDarkMode ? '#FDE68A' : '#92400E', fontSize: 13, fontWeight: '800' }]}>
                      {isBangla ? 'ইনভয়েস ডাউনলোড' : 'Download Invoice'}
                    </Text>
                    <Ionicons name="cloud-download-outline" size={18} color="#F59E0B" style={{ marginLeft: 'auto' }} />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {/* ──────────────────────────────────────────────────────────
          Order Cancellation Request Modal (Step 1 Only)
         ────────────────────────────────────────────────────────── */}
      <CancelOrderModal
        visible={isCancelModalOpen}
        order={mergedOrder}
        onClose={() => setIsCancelModalOpen(false)}
        onSuccess={() => {
          refetchOrderById?.();
          refetchCancelEligibility?.();
          refetchTracking?.();
          refetchOrders?.();
        }}
      />

      {/* ──────────────────────────────────────────────────────────
          Rider Live Chat Modal
         ────────────────────────────────────────────────────────── */}
      <RiderChatModal
        visible={isRiderChatOpen}
        onClose={() => setIsRiderChatOpen(false)}
        orderId={String(targetId)}
        orderNumber={String(displayOrderNumber || '')}
        riderName={riderInfo.name}
        riderPhone={riderInfo.phone}
        riderImage={riderInfo.avatar || undefined}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 80,
    flexGrow: 1,
  },
  // 1. শীর্ষ হেডার বার (Header)
  headerTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
      },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  langToggleContainer: {
    flexDirection: 'row',
    borderRadius: 18,
        padding: 2,
  },
  langBtn: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 14,
  },
  langText: {
    fontSize: 12,
    fontWeight: '700',
  },
  headerIconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // 2. পেজ হেডার রো
  pageHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
      },
  orderIdTitleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  liveDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#10B981',
  },
  orderTitleText: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  orderNumberHighlight: {
    color: '#F59E0B',
    fontWeight: '900',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
      },
  backButtonText: {
    fontSize: 12,
    fontWeight: '700',
  },
  // Orders Selector
  orderPickerContainer: {
    marginHorizontal: 16,
    marginTop: 10,
  },
  orderPickerLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  orderChipBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
        flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  orderChipText: {
    fontSize: 12,
  },
  orderChipStatus: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  // Loading & Empty States
  loadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyIconBox: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: '#F59E0B20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '900',
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  emptyActionsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    paddingHorizontal: 16,
  },
  emptyShopBtn: {
    flex: 1,
    backgroundColor: '#F59E0B',
    paddingVertical: 12,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  emptyShopBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0F172A',
  },
  emptyOrdersBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
      },
  emptyOrdersBtnText: {
    fontSize: 13,
    fontWeight: '900',
  },
  // Section & Cards
  sectionWrapper: {
    marginHorizontal: 16,
    marginTop: 14,
  },
  cardBox: {
    padding: 16,
    borderRadius: 24,
            shadowOffset: { width: 0, height: 2 },
              },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  deliveryTimeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  clockIconBox: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: '#F59E0B20',
    justifyContent: 'center',
    alignItems: 'center',
        borderColor: '#F59E0B40',
  },
  deliverySubLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  deliveryTimeBold: {
    fontSize: 18,
    fontWeight: '900',
    marginTop: 2,
  },
  onTimeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: '#10B98118',
        borderColor: '#10B98140',
  },
  greenPulse: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  onTimeText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#10B981',
  },
  progressBarWrapper: {
    marginTop: 14,
  },
  progressBarTrack: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#F59E0B',
    borderRadius: 4,
  },
  progressInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  progressInfoText: {
    fontSize: 11,
    fontWeight: '700',
  },
  expressText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#F59E0B',
  },
  // Timeline
  cardTitleBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    marginBottom: 12,
      },
  cardTitleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitleText: {
    fontSize: 14,
    fontWeight: '900',
  },
  liveStatusBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: '#F59E0B',
  },
  timelineList: {
    gap: 6,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  timelineIconCol: {
    alignItems: 'center',
    marginRight: 12,
  },
  timelineCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  circleCompleted: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  circleCurrent: {
    backgroundColor: '#F59E0B',
    borderColor: '#FBBF24',
  },
  circlePending: {
      },
  stepNumText: {
    fontSize: 12,
    fontWeight: '800',
  },
  timelineLine: {
    width: 2,
    height: 38,
    marginVertical: 2,
  },
  timelineDetailsCol: {
    flex: 1,
    paddingTop: 3,
    paddingBottom: 10,
  },
  stepTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepTitleText: {
    fontSize: 13,
    fontWeight: '900',
  },
  currentStepPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: '#F59E0B20',
        borderColor: '#F59E0B40',
  },
  currentStepPillText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#F59E0B',
  },
  stepSubtitleText: {
    fontSize: 11,
    marginTop: 2,
    lineHeight: 16,
  },
  // Admin Support (Unassigned)
  adminHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  adminIconBox: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#F59E0B25',
    justifyContent: 'center',
    alignItems: 'center',
        borderColor: '#F59E0B50',
  },
  adminStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  adminTitleText: {
    fontSize: 14,
    fontWeight: '900',
  },
  greenDotSmall: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  adminSubtitleText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#D97706',
    marginTop: 1,
  },
  adminNoticeBox: {
    padding: 12,
    borderRadius: 14,
        marginBottom: 12,
  },
  adminNoticeText: {
    fontSize: 11.5,
    lineHeight: 18,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  adminChatBtn: {
    flex: 1,
    backgroundColor: '#F59E0B',
    paddingVertical: 12,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  adminChatBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0F172A',
  },
  helplineBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
      },
  helplineBtnText: {
    fontSize: 12,
    fontWeight: '900',
  },
  // ── White Mode Responsive Delivery OTP Card ────────────────
  whiteOtpCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 16,
        borderColor: '#E2E8F0',
        shadowOffset: { width: 0, height: 6 },
              },
  whiteOtpHeaderRow: {
    marginBottom: 10,
  },
  whiteOtpTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  whiteOtpIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FEF3C7',
        borderColor: '#FDE68A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  whiteOtpCardTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#0F172A',
  },
  whiteOtpStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
      },
  whiteOtpStatusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  whiteOtpCardSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  whiteOtpDigitContainer: {
    marginVertical: 10,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
        borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  whiteOtpDigitsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
  },
  whiteOtpDigitBox: {
    flex: 1,
    maxWidth: 46,
    minWidth: 32,
    height: 54,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
        borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
        shadowOffset: { width: 0, height: 2 },
              },
  whiteOtpDigitText: {
    fontSize: 26,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: 1,
  },
  whiteOtpGenerateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: '#2563EB',
        shadowOffset: { width: 0, height: 3 },
              },
  whiteOtpGenerateBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  // Dark Grid GPS Map
  darkGridMapCard: {
    borderRadius: 24,
    overflow: 'hidden',
        borderColor: '#1E293B',
    backgroundColor: '#020617',
  },
  mapHeaderRow: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#0F172A',
        borderBottomColor: '#1E293B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mapLiveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mapTitleText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  gpsSignalPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: '#10B98125',
        borderColor: '#10B98140',
  },
  gpsSignalText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#34D399',
  },
  pureRealMapCard: {
    height: 195,
    borderRadius: 24,
    overflow: 'hidden',
        borderColor: '#1E293B',
    backgroundColor: '#0B0F19',
    position: 'relative',
        shadowOffset: { width: 0, height: 4 },
              },
  mapCanvas: {
    height: 195,
    position: 'relative',
    backgroundColor: '#0B0F19',
    overflow: 'hidden',
  },
  miniMapWebView: {
    flex: 1,
    backgroundColor: '#0B0F19',
  },
  mapTouchOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 8,
  },
  gridOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.15,
  },
  gridCols: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  gridColLine: {
    width: 1,
    height: '100%',
    backgroundColor: '#94A3B8',
  },
  gridRows: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'space-between',
  },
  gridRowLine: {
    height: 1,
    width: '100%',
    backgroundColor: '#94A3B8',
  },
  routeLineBg: {
    position: 'absolute',
    top: 90,
    left: 36,
    right: 36,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#F59E0B30',
  },
  routeLineActive: {
    position: 'absolute',
    top: 90,
    left: 36,
    width: '50%',
    height: 3,
    borderRadius: 2,
    backgroundColor: '#F59E0B',
  },
  storeNodeBox: {
    position: 'absolute',
    top: 14,
    left: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: '#0F172AEE',
        borderColor: '#1E293B',
  },
  storeIconWrapper: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: '#3B82F625',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeTitle: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  nodeSub: {
    fontSize: 8.5,
    color: '#94A3B8',
  },
  riderMarkerBox: {
    position: 'absolute',
    top: 66,
    left: '48%',
    alignItems: 'center',
  },
  riderPulseWave: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F59E0B30',
    alignItems: 'center',
    justifyContent: 'center',
        borderColor: '#F59E0B',
  },
  riderCircleCenter: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  riderStatusLabel: {
    marginTop: 2,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: '#F59E0BE6',
  },
  riderStatusLabelText: {
    fontSize: 8,
    fontWeight: '900',
    color: '#0F172A',
  },
  customerNodeBox: {
    position: 'absolute',
    bottom: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: '#0F172AEE',
        borderColor: '#10B98150',
  },
  customerIconWrapper: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: '#10B98125',
    alignItems: 'center',
    justifyContent: 'center',
  },
  customerNodeTitle: {
    fontSize: 10,
    fontWeight: '900',
    color: '#34D399',
  },
  telemetryFooter: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#0F172A',
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  telemetryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  telemetryText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E2E8F0',
  },
  telemetryEta: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FBBF24',
  },
  gpsSignalPillLive: {
    backgroundColor: '#10B98135',
    borderColor: '#10B98180',
  },
  gpsSignalTextLive: {
    color: '#34D399',
    fontWeight: '900',
  },
  gpsTelemetrySubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#090D1A',
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
  },
  gpsCoordsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  gpsCoordsText: {
    fontSize: 10,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontWeight: '700',
    color: '#94A3B8',
  },
  openMapsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    backgroundColor: '#0284C725',
        borderColor: '#38BDF850',
  },
  openMapsButtonText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#38BDF8',
  },
  expandMapPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    backgroundColor: '#2563EB',
  },
  expandMapPillText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  tapToOpenRealMapBanner: {
    position: 'absolute',
    bottom: 8,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 12,
    backgroundColor: '#0F172AE8',
        borderColor: '#F59E0B60',
  },
  tapToOpenRealMapText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#FBBF24',
  },
  openFullLiveMapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#2563EB',
        shadowOffset: { width: 0, height: 2 },
              },
  openFullLiveMapBtnText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  gpsConnectingBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: '#1E293B',
  },
  gpsConnectingText: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.3,
  },
  // Rider Card
  riderCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  riderAvatarBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
        alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  riderAvatarImg: {
    width: 50,
    height: 50,
    borderRadius: 14,
  },
  riderAvatarPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  riderInfoCol: {
    flex: 1,
  },
  riderNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  riderNameText: {
    fontSize: 15,
    fontWeight: '900',
  },
  riderRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  ratingStarGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingNumText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#F59E0B',
  },
  dotSep: {
    fontSize: 11,
  },
  deliveriesCountText: {
    fontSize: 11,
    fontWeight: '600',
  },
  bikeModelText: {
    fontSize: 11,
    marginTop: 2,
  },
  riderCallBtn: {
    flex: 1,
    backgroundColor: '#10B981',
    paddingVertical: 12,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  riderCallBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  riderChatBtn: {
    flex: 1,
    backgroundColor: '#F59E0B',
    paddingVertical: 12,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  riderChatBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0F172A',
  },
  // Order Summary Card
  currentStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    backgroundColor: '#F59E0B18',
        borderColor: '#F59E0B40',
  },
  currentStatusBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#F59E0B',
  },
  summaryItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  summaryLabel: {
    fontSize: 12,
  },
  summaryValue: {
    fontSize: 12,
    fontWeight: '900',
  },
  summaryAddressSection: {
    paddingVertical: 8,
    borderTopWidth: 1,
    marginTop: 4,
  },
  summaryAddressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  summaryAddressTitle: {
    fontSize: 12,
    fontWeight: '800',
  },
  summaryAddressText: {
    fontSize: 11.5,
    marginTop: 2,
    lineHeight: 17,
  },
  // Items List
  itemsListContainer: {
    paddingVertical: 8,
    borderTopWidth: 1,
    marginTop: 4,
  },
  itemsListHeader: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  orderItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  itemThumbImg: {
    width: 32,
    height: 32,
    borderRadius: 8,
  },
  itemThumbPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemNameText: {
    fontSize: 12,
    fontWeight: '700',
  },
  itemQtyText: {
    fontSize: 10,
    marginTop: 1,
  },
  itemPriceText: {
    fontSize: 12,
    fontWeight: '800',
  },
  // Bill Details
  billSummarySection: {
    paddingVertical: 6,
    borderTopWidth: 1,
    marginTop: 4,
    gap: 4,
  },
  billLineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  billLineLabel: {
    fontSize: 11,
  },
  billLineVal: {
    fontSize: 11,
    fontWeight: '700',
  },
  summaryFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    marginTop: 4,
  },
  summarySubLabel: {
    fontSize: 10.5,
  },
  summaryPaymentVal: {
    fontSize: 12,
    fontWeight: '800',
    marginTop: 1,
  },
  summaryTotalVal: {
    fontSize: 16,
    fontWeight: '900',
    color: '#F59E0B',
    marginTop: 1,
  },
  // PDF Download Button in Summary Card
  pdfDownloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
        marginTop: 12,
  },
  pdfDownloadIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pdfDownloadTitle: {
    fontSize: 12,
    fontWeight: '800',
  },
  pdfDownloadSubtitle: {
    fontSize: 10.5,
    marginTop: 1,
  },
});
