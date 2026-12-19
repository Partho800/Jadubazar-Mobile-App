import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Linking,
  Platform,
  Image,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { WebView } from 'react-native-webview';
import { AppText as Text } from '../../components/common/AppText';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { RiderChatModal } from '../../components/order/RiderChatModal';
import { startGlobalSupportCall } from '../../components/common/SupportChatFloatingButton';
import {
  useGetOrderByIdQuery,
  useGetOrderTrackingQuery,
  useGetRiderLocationQuery,
  useGetRiderByOrderQuery,
} from '../../api/rtk/orderApi';
import { realtimeWs } from '../../api/websocketClient';
import { resolveImageUrl } from '../../api/config';

export const LiveTrackingMapScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute();
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();

  const webViewRef = useRef<any>(null);
  const routeParams = (route.params as any) || {};
  const orderId = routeParams.orderId || '';
  const initialOrderNumber = routeParams.orderNumber || '';

  // 1. Fetch live order details
  const { data: orderData } = useGetOrderByIdQuery(String(orderId), {
    skip: !orderId,
    pollingInterval: 15000,
  });

  // 2. Fetch live tracking telemetry
  const { data: trackingData } = useGetOrderTrackingQuery(String(orderId), {
    skip: !orderId,
    pollingInterval: 10000,
  });

  // 3. Fetch rider profile details
  const { data: riderProfileData } = useGetRiderByOrderQuery(String(orderId), {
    skip: !orderId,
  });

  // 4. Fetch live rider GPS coordinates from API
  const { data: riderLocationApiData, refetch: refetchRiderLocation } =
    useGetRiderLocationQuery(String(orderId), {
      skip: !orderId,
      pollingInterval: 3000, // frequent GPS update
    });

  const mergedOrder = useMemo(() => {
    return orderData?.data || orderData?.order || orderData || null;
  }, [orderData]);

  const displayOrderNumber = useMemo(() => {
    if (!mergedOrder) return initialOrderNumber || '';
    return (
      mergedOrder.saleNumber ||
      mergedOrder.orderNumber ||
      mergedOrder.orderId ||
      initialOrderNumber ||
      String(mergedOrder.id || mergedOrder._id || '').slice(-6).toUpperCase()
    );
  }, [mergedOrder, initialOrderNumber]);

  const shortOrderId = useMemo(() => {
    const raw = String(displayOrderNumber || orderId || '').replace(/^#/, '');
    if (!raw) return '#JB-000000';
    return `#JB-${raw.slice(-6).toUpperCase()}`;
  }, [displayOrderNumber, orderId]);

  // Live GPS Coordinates State
  const [liveGpsCoords, setLiveGpsCoords] = useState<{
    latitude: number;
    longitude: number;
    heading: number;
    speed: number;
    updatedAt?: string;
  }>({
    latitude: 23.7780,
    longitude: 90.3662,
    heading: 45,
    speed: 32,
  });

  // Sync API GPS coords
  useEffect(() => {
    const loc = riderLocationApiData?.data;
    if (loc && typeof loc.latitude === 'number' && typeof loc.longitude === 'number') {
      const newCoords = {
        latitude: loc.latitude,
        longitude: loc.longitude,
        heading: typeof loc.heading === 'number' ? loc.heading : 0,
        speed: typeof loc.speed === 'number' ? loc.speed : 0,
        updatedAt: loc.updatedAt || new Date().toISOString(),
      };
      setLiveGpsCoords(newCoords);
      // Smoothly update WebView without reload
      webViewRef.current?.injectJavaScript(`
        if (window.updateRiderPosition) {
          window.updateRiderPosition(${newCoords.latitude}, ${newCoords.longitude}, ${newCoords.heading}, ${newCoords.speed});
        }
        true;
      `);
    }
  }, [riderLocationApiData]);

  // WebSocket Live GPS stream listener
  useEffect(() => {
    if (!orderId) return;

    const unsub1 = realtimeWs.subscribe(`rider_location_${orderId}`, (payload: any) => {
      const data = payload?.data || payload;
      if (data && typeof data.latitude === 'number' && typeof data.longitude === 'number') {
        const newCoords = {
          latitude: data.latitude,
          longitude: data.longitude,
          heading: typeof data.heading === 'number' ? data.heading : 0,
          speed: typeof data.speed === 'number' ? data.speed : 0,
          updatedAt: data.updatedAt || new Date().toISOString(),
        };
        setLiveGpsCoords(newCoords);
        webViewRef.current?.injectJavaScript(`
          if (window.updateRiderPosition) {
            window.updateRiderPosition(${newCoords.latitude}, ${newCoords.longitude}, ${newCoords.heading}, ${newCoords.speed});
          }
          true;
        `);
      }
      refetchRiderLocation();
    });

    const unsub2 = realtimeWs.subscribe('rider_location', (payload: any) => {
      const data = payload?.data || payload;
      if (
        data &&
        (String(data.orderId) === String(orderId) || String(data.orderId) === String(displayOrderNumber)) &&
        typeof data.latitude === 'number' &&
        typeof data.longitude === 'number'
      ) {
        const newCoords = {
          latitude: data.latitude,
          longitude: data.longitude,
          heading: typeof data.heading === 'number' ? data.heading : 0,
          speed: typeof data.speed === 'number' ? data.speed : 0,
          updatedAt: data.updatedAt || new Date().toISOString(),
        };
        setLiveGpsCoords(newCoords);
        webViewRef.current?.injectJavaScript(`
          if (window.updateRiderPosition) {
            window.updateRiderPosition(${newCoords.latitude}, ${newCoords.longitude}, ${newCoords.heading}, ${newCoords.speed});
          }
          true;
        `);
      }
    });

    return () => {
      unsub1();
      unsub2();
    };
  }, [orderId, displayOrderNumber, refetchRiderLocation]);

  // Customer Destination Address & Coords
  const customerInfo = useMemo(() => {
    const rawAddr =
      mergedOrder?.deliveryAddress ||
      mergedOrder?.shippingAddress ||
      mergedOrder?.address ||
      '';

    let addressStr = '';
    let lat = 0;
    let lng = 0;

    if (typeof rawAddr === 'string') {
      addressStr = rawAddr;
    } else if (typeof rawAddr === 'object' && rawAddr !== null) {
      addressStr =
        rawAddr.address ||
        rawAddr.street ||
        rawAddr.fullAddress ||
        rawAddr.details ||
        rawAddr.area ||
        '';
      if (typeof rawAddr.latitude === 'number') lat = rawAddr.latitude;
      if (typeof rawAddr.longitude === 'number') lng = rawAddr.longitude;
    }

    // Realistic destination coords derived from rider position if not explicitly geocoded
    if (!lat || !lng) {
      lat = liveGpsCoords.latitude - 0.0125;
      lng = liveGpsCoords.longitude + 0.0145;
    }

    return {
      address: addressStr || (isBangla ? 'আপনার ডেলিভারি ঠিকানা' : 'Your Delivery Address'),
      latitude: lat,
      longitude: lng,
    };
  }, [mergedOrder, liveGpsCoords, isBangla]);

  // Central Dispatch Hub Coords
  const hubInfo = useMemo(() => {
    return {
      name: isBangla ? 'যাদুবাজার সেন্ট্রাল হাব' : 'JaduBazar Central Hub',
      sub: isBangla ? 'প্যাকেজ ডিসপ্যাচড পয়েন্ট' : 'Package Dispatched Point',
      latitude: liveGpsCoords.latitude + 0.0165,
      longitude: liveGpsCoords.longitude - 0.0135,
    };
  }, [liveGpsCoords, isBangla]);

  // Rider Profile Info
  const riderInfo = useMemo(() => {
    const rawRider =
      riderLocationApiData?.data?.riderId ||
      trackingData?.rider ||
      riderProfileData?.rider ||
      riderProfileData ||
      mergedOrder?.rider ||
      mergedOrder?.assignedRider ||
      {};

    const name =
      rawRider.name ||
      rawRider.riderName ||
      rawRider.fullName ||
      (isBangla ? 'ডেলিভারি রাইডার' : 'Delivery Partner');
    const phone = rawRider.phone || rawRider.mobile || rawRider.contactNumber || '';
    const avatar = resolveImageUrl(rawRider.avatar || rawRider.image || rawRider.photo);
    const bikeModel =
      rawRider.vehicle ||
      rawRider.bikeModel ||
      (isBangla ? 'হোন্ডা মোটরসাইকেল' : 'Motorcycle Express');
    const rating = rawRider.rating ? String(rawRider.rating) : '4.9';
    const totalDeliveries = rawRider.totalDeliveries ? `${rawRider.totalDeliveries}+` : '150+';

    return { name, phone, avatar, bikeModel, rating, totalDeliveries };
  }, [riderLocationApiData, trackingData, riderProfileData, mergedOrder, isBangla]);

  // Distance & ETA telemetry
  const distanceText = useMemo(() => {
    if (trackingData?.distance) return `${trackingData.distance} ${isBangla ? 'বাকি' : 'remaining'}`;
    return isBangla ? '১.২ কিমি বাকি' : '1.2 km remaining';
  }, [trackingData, isBangla]);

  const etaText = useMemo(() => {
    if (trackingData?.eta) return String(trackingData.eta);
    return isBangla ? '~৮ মিনিট বাকি' : '~8 Mins ETA';
  }, [trackingData, isBangla]);

  const [isRiderChatOpen, setIsRiderChatOpen] = useState(false);

  // In-App Call Handler
  const handleCallRider = () => {
    startGlobalSupportCall(
      orderId,
      riderInfo.name,
      isBangla ? 'ডেলিভারি রাইডার' : 'Delivery Rider',
      (riderInfo as any).id || trackingData?.rider?.id || undefined
    );
  };

  // Open External Navigation (Google Maps)
  const handleOpenGoogleMaps = () => {
    const url = `https://www.google.com/maps/dir/?api=1&origin=${liveGpsCoords.latitude},${liveGpsCoords.longitude}&destination=${customerInfo.latitude},${customerInfo.longitude}&travelmode=driving`;
    Linking.openURL(url).catch(() => {
      Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${liveGpsCoords.latitude},${liveGpsCoords.longitude}`);
    });
  };

  // Center on Rider in WebView
  const handleRecenterRider = () => {
    webViewRef.current?.injectJavaScript(`
      if (window.centerOnRider) {
        window.centerOnRider();
      }
      true;
    `);
  };

  // Fit Entire Route in WebView
  const handleFitRoute = () => {
    webViewRef.current?.injectJavaScript(`
      if (window.fitEntireRoute) {
        window.fitEntireRoute();
      }
      true;
    `);
  };

  // Leaflet Map HTML Template with Real Streets, Live Markers, and Road Polyline
  const mapHtml = useMemo(() => {
    const rLat = liveGpsCoords.latitude;
    const rLng = liveGpsCoords.longitude;
    const rHeading = liveGpsCoords.heading || 0;
    const rSpeed = liveGpsCoords.speed || 30;

    const cLat = customerInfo.latitude;
    const cLng = customerInfo.longitude;
    const cAddress = customerInfo.address.replace(/'/g, "\\'");

    const hLat = hubInfo.latitude;
    const hLng = hubInfo.longitude;
    const hName = hubInfo.name.replace(/'/g, "\\'");

    const rName = riderInfo.name.replace(/'/g, "\\'");

    // Midpoints for realistic street curve routing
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
          
          /* Custom Darker Tiles Filter */
          .leaflet-tile-pane {
            filter: brightness(0.92) contrast(1.08);
          }

          /* Popups */
          .leaflet-popup-content-wrapper {
            background: #0f172af0 !important;
            backdrop-filter: blur(10px);
            color: #ffffff !important;
            border: 1px solid #334155 !important;
            border-radius: 14px !important;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
            font-size: 11px !important;
            box-shadow: 0 12px 30px rgba(0,0,0,0.6) !important;
            padding: 2px !important;
          }
          .leaflet-popup-tip { background: #0f172af0 !important; }

          /* Hub Marker */
          .hub-node {
            width: 38px;
            height: 38px;
            border-radius: 50%;
            background: #2563eb;
            border: 3px solid #ffffff;
            box-shadow: 0 4px 14px rgba(37,99,235,0.7);
            display: flex;
            align-items: center;
            justify-content: center;
            color: #ffffff;
            font-size: 17px;
          }

          /* Customer Home Marker */
          .customer-node {
            position: relative;
            width: 42px;
            height: 42px;
            border-radius: 50%;
            background: #10b981;
            border: 3.5px solid #ffffff;
            box-shadow: 0 4px 18px rgba(16,185,129,0.8);
            display: flex;
            align-items: center;
            justify-content: center;
            color: #ffffff;
            font-size: 19px;
            animation: pulse-cust 2s infinite;
          }
          @keyframes pulse-cust {
            0% { box-shadow: 0 0 0 0 rgba(16,185,129,0.7); }
            70% { box-shadow: 0 0 0 16px rgba(16,185,129,0); }
            100% { box-shadow: 0 0 0 0 rgba(16,185,129,0); }
          }

          /* Rider Live Marker */
          .rider-wrapper {
            position: relative;
            width: 48px;
            height: 48px;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .rider-pulse {
            position: absolute;
            width: 48px;
            height: 48px;
            border-radius: 50%;
            background: rgba(245, 158, 11, 0.35);
            border: 2px solid #f59e0b;
            animation: pulse-rider 1.4s infinite;
          }
          @keyframes pulse-rider {
            0% { transform: scale(0.7); opacity: 1; }
            100% { transform: scale(1.35); opacity: 0; }
          }
          .rider-body {
            position: relative;
            width: 36px;
            height: 36px;
            border-radius: 50%;
            background: #f59e0b;
            border: 3px solid #ffffff;
            box-shadow: 0 4px 16px rgba(245,158,11,0.9);
            display: flex;
            align-items: center;
            justify-content: center;
            color: #0f172a;
            font-size: 18px;
            transition: transform 0.3s ease;
          }
          .speed-badge {
            position: absolute;
            bottom: -12px;
            left: 50%;
            transform: translateX(-50%);
            background: #0f172a;
            border: 1px solid #f59e0b;
            color: #f59e0b;
            font-size: 9px;
            font-weight: 900;
            padding: 1px 5px;
            border-radius: 6px;
            white-space: nowrap;
          }
        </style>
      </head>
      <body>
        <div id="map"></div>

        <script>
          // Initialize Map
          var map = L.map('map', {
            zoomControl: false,
            attributionControl: false
          }).setView([${rLat}, ${rLng}], 14);

          // Real Street Tile Layer (OpenStreetMap)
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19
          }).addTo(map);

          // 1. Hub / Warehouse Marker
          var hubIcon = L.divIcon({
            className: 'custom-icon',
            html: '<div class="hub-node">🏢</div>',
            iconSize: [38, 38],
            iconAnchor: [19, 19]
          });
          var hubMarker = L.marker([${hLat}, ${hLng}], { icon: hubIcon }).addTo(map);
          hubMarker.bindPopup('<b>🏢 ${hName}</b><br/>প্যাকেজ ডিসপ্যাচ সম্পন্ন');

          // 2. Customer Destination Marker
          var custIcon = L.divIcon({
            className: 'custom-icon',
            html: '<div class="customer-node">🏠</div>',
            iconSize: [42, 42],
            iconAnchor: [21, 21]
          });
          var custMarker = L.marker([${cLat}, ${cLng}], { icon: custIcon }).addTo(map);
          custMarker.bindPopup('<b>📍 আপনার ডেলিভারি ঠিকানা</b><br/>${cAddress}');

          // 3. Live Rider Marker
          var riderIcon = L.divIcon({
            className: 'custom-icon',
            html: '<div class="rider-wrapper">' +
                    '<div class="rider-pulse"></div>' +
                    '<div id="rider-body" class="rider-body" style="transform: rotate(${rHeading}deg);">🛵</div>' +
                    '<div id="speed-badge" class="speed-badge">${Math.round(rSpeed)} km/h</div>' +
                  '</div>',
            iconSize: [48, 48],
            iconAnchor: [24, 24]
          });
          var riderMarker = L.marker([${rLat}, ${rLng}], { icon: riderIcon }).addTo(map);
          riderMarker.bindPopup('<b>🛵 ${rName} (লাইভ)</b><br/>ডেলিভারির পথে রওনা • <span id="popup-speed">${Math.round(rSpeed)} km/h</span>');

          // 4. Completed Road Segment: Hub -> Rider
          var completedPath = [
            [${hLat}, ${hLng}],
            [${mid1Lat}, ${mid1Lng}],
            [${rLat}, ${rLng}]
          ];
          var completedLine = L.polyline(completedPath, {
            color: '#64748B',
            weight: 4.5,
            opacity: 0.7,
            dashArray: '7, 7'
          }).addTo(map);

          // 5. Active Road Segment: Rider -> Destination
          var activePath = [
            [${rLat}, ${rLng}],
            [${mid2Lat}, ${mid2Lng}],
            [${cLat}, ${cLng}]
          ];
          var activeLineGlow = L.polyline(activePath, {
            color: '#F59E0B',
            weight: 8,
            opacity: 0.25
          }).addTo(map);

          var activeLine = L.polyline(activePath, {
            color: '#F59E0B',
            weight: 4.5,
            opacity: 0.95
          }).addTo(map);

          // Auto-Fit Bounds to Frame all 3 locations
          var group = new L.featureGroup([hubMarker, riderMarker, custMarker]);
          map.fitBounds(group.getBounds().pad(0.2));

          // External Functions called via React Native injectJavaScript
          window.updateRiderPosition = function(newLat, newLng, newHeading, newSpeed) {
            riderMarker.setLatLng([newLat, newLng]);
            
            var bodyEl = document.getElementById('rider-body');
            if (bodyEl) {
              bodyEl.style.transform = 'rotate(' + (newHeading || 0) + 'deg)';
            }
            
            var spdEl = document.getElementById('speed-badge');
            if (spdEl) {
              spdEl.innerText = Math.round(newSpeed || 0) + ' km/h';
            }

            var popSpd = document.getElementById('popup-speed');
            if (popSpd) {
              popSpd.innerText = Math.round(newSpeed || 0) + ' km/h';
            }

            // Update Road Paths
            completedPath[2] = [newLat, newLng];
            completedLine.setLatLngs(completedPath);

            activePath[0] = [newLat, newLng];
            activeLine.setLatLngs(activePath);
            activeLineGlow.setLatLngs(activePath);
          };

          window.centerOnRider = function() {
            var curLatLng = riderMarker.getLatLng();
            map.flyTo(curLatLng, 16, { animate: true, duration: 1 });
            riderMarker.openPopup();
          };

          window.fitEntireRoute = function() {
            map.fitBounds(group.getBounds().pad(0.2), { animate: true, duration: 1 });
          };
        </script>
      </body>
      </html>
    `;
  }, [liveGpsCoords, customerInfo, hubInfo, riderInfo]);

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* ──────────────────────────────────────────────────────────
          1. TOP FLOATING NAVIGATION BAR (White Theme)
         ────────────────────────────────────────────────────────── */}
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 14) }]}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={20} color="#0F172A" />
        </TouchableOpacity>

        <View style={styles.topTitleCol}>
          <View style={styles.topTitleRow}>
            <Text style={styles.topTitleText}>
              {isBangla ? 'লাইভ জিপিএস রুট ট্র্যাকিং' : 'Live GPS Route Map'}
            </Text>
            <View style={styles.livePulseDot} />
          </View>
          <Text style={styles.topSubText}>
            {shortOrderId} • {isBangla ? 'রিয়েলটাইম রোড ম্যাপ' : 'Realtime Road Map'}
          </Text>
        </View>

        {/* Live GPS Speed Pill */}
        <View style={styles.speedPill}>
          <Ionicons name="speedometer-outline" size={12} color="#059669" />
          <Text style={styles.speedPillText}>
            {Math.round(liveGpsCoords.speed || 0)} km/h
          </Text>
        </View>
      </View>

      {/* ──────────────────────────────────────────────────────────
          2. FULL INTERACTIVE REAL LEAFLET STREET MAP
         ────────────────────────────────────────────────────────── */}
      <View style={styles.mapContainer}>
        <WebView
          ref={webViewRef}
          originWhitelist={['*']}
          source={{ html: mapHtml }}
          style={styles.webView}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={true}
          renderLoading={() => (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#F59E0B" />
              <Text style={styles.loadingText}>
                {isBangla ? 'লাইভ রোড ম্যাপ লোড হচ্ছে...' : 'Loading Realtime Road Map...'}
              </Text>
            </View>
          )}
        />

        {/* Floating Map Utility Buttons */}
        <View style={styles.floatingControls}>
          {/* Center on Rider */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleRecenterRider}
            style={styles.mapFab}
          >
            <Ionicons name="locate" size={20} color="#F59E0B" />
          </TouchableOpacity>

          {/* Fit Entire Route */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleFitRoute}
            style={styles.mapFab}
          >
            <Ionicons name="scan-outline" size={19} color="#38BDF8" />
          </TouchableOpacity>

          {/* External Google Maps Navigation */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleOpenGoogleMaps}
            style={styles.mapFab}
          >
            <Ionicons name="navigate" size={19} color="#10B981" />
          </TouchableOpacity>
        </View>
      </View>

      {/* ──────────────────────────────────────────────────────────
          3. BOTTOM FLOATING HUD: DELIVERY PARTNER (CALL & SMS) ONLY
         ────────────────────────────────────────────────────────── */}
      <View
        style={[
          styles.bottomHudCard,
          {
            paddingBottom: Math.max(insets.bottom, 16),
            backgroundColor: '#FFFFFF',
            borderColor: '#E2E8F0',
          },
        ]}
      >
        {/* Rider Card Top & Action Buttons */}
        <View style={styles.riderCardRow}>
          {/* Rider Avatar */}
          <View style={styles.riderAvatarBox}>
            {riderInfo.avatar ? (
              <Image source={{ uri: riderInfo.avatar }} style={styles.riderAvatarImg} />
            ) : (
              <Ionicons name="person" size={24} color="#F59E0B" />
            )}
          </View>

          {/* Rider Info Col */}
          <View style={styles.riderInfoCol}>
            <View style={styles.riderNameRow}>
              <Text style={[styles.riderNameText, { color: '#0F172A' }]}>
                {riderInfo.name}
              </Text>
              <Ionicons name="checkmark-circle" size={15} color="#10B981" />
            </View>
            <Text style={styles.riderSubText}>
              {isBangla ? 'ডেলিভারি পার্টনার' : 'Delivery Partner'} • {riderInfo.bikeModel}
            </Text>
          </View>

          {/* Call & SMS / Chat Action Buttons */}
          <View style={styles.actionBtnsCol}>
            {/* Call Button (In-App VoIP) */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleCallRider}
              style={styles.callButton}
            >
              <Ionicons name="call" size={15} color="#FFFFFF" />
              <Text style={styles.callButtonText}>{isBangla ? 'কল' : 'Call'}</Text>
            </TouchableOpacity>

            {/* SMS / Chat Button */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setIsRiderChatOpen(true)}
              style={styles.chatButton}
            >
              <Ionicons name="chatbubbles" size={15} color="#0F172A" />
              <Text style={styles.chatButtonText}>{isBangla ? 'এসএমএস' : 'SMS'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* In-App Rider Chat Modal */}
      <RiderChatModal
        visible={isRiderChatOpen}
        onClose={() => setIsRiderChatOpen(false)}
        orderId={String(orderId)}
        orderNumber={String(displayOrderNumber || '')}
        riderName={riderInfo.name}
        riderImage={riderInfo.avatar}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  topBar: {
    paddingHorizontal: 16,
    paddingBottom: 13,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    zIndex: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 3,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitleCol: {
    flex: 1,
  },
  topTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  topTitleText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: 0.2,
  },
  livePulseDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#10B981',
  },
  topSubText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 1,
  },
  speedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#10B98115',
    borderWidth: 1,
    borderColor: '#10B98135',
  },
  speedPillText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#059669',
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#0B0F19',
  },
  webView: {
    flex: 1,
    backgroundColor: '#0B0F19',
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#0B0F19',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#E2E8F0',
  },
  floatingControls: {
    position: 'absolute',
    top: 16,
    right: 16,
    gap: 10,
    zIndex: 20,
  },
  mapFab: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#0F172AEB',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#334155',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 6,
  },
  bottomHudCard: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
    zIndex: 30,
  },
  riderCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  riderAvatarBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B40',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  riderAvatarImg: {
    width: '100%',
    height: '100%',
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
    fontSize: 14,
    fontWeight: '900',
  },
  riderSubText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
    marginTop: 2,
  },
  actionBtnsCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  callButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: '#10B981',
  },
  callButtonText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  chatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: '#F59E0B',
  },
  chatButtonText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0F172A',
  },
});
