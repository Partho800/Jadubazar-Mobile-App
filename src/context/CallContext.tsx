import React, { createContext, useContext, useEffect } from 'react';
import {
  Modal,
  View,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from './UserContext';
import { useLanguage } from './LanguageContext';
import { callSocket } from '../services/callSocket';
import { registerIncomingCallHandler } from '../services/pushNotificationService';
import {
  useWebRTCCall,
  WebRTCCallState,
  ActiveCallInfo,
  StartCallParams,
} from '../hooks/useWebRTCCall';
import { AppText as Text } from '../components/common/AppText';

interface CallContextValue {
  callState: WebRTCCallState;
  activeCall: ActiveCallInfo | null;
  callDuration: number;
  isMuted: boolean;
  isSpeaker: boolean;
  errorMessage: string | null;
  startCall: (params: Omit<StartCallParams, 'callerId' | 'callerName' | 'callerPhone'>) => Promise<boolean>;
  acceptIncomingCall: () => Promise<void>;
  rejectIncomingCall: () => void;
  endCall: () => void;
  toggleMute: () => void;
  toggleSpeaker: () => void;
}

const CallContext = createContext<CallContextValue | null>(null);

export const useCall = (): CallContextValue => {
  const ctx = useContext(CallContext);
  if (!ctx) {
    throw new Error('useCall must be used within a CallProvider');
  }
  return ctx;
};

const formatDuration = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

export const CallProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoggedIn } = useUser();
  const { isBangla } = useLanguage();

  const webrtc = useWebRTCCall({
    id: user?.id,
    name: user?.name || user?.firstName || 'Customer',
    phone: user?.phone,
  });

  // Connect Socket.IO & join customer_<userId> room on app start / login
  useEffect(() => {
    if (isLoggedIn && user?.id) {
      callSocket.connect(String(user.id));
    } else {
      callSocket.disconnect();
    }

    return () => {
      callSocket.disconnect();
    };
  }, [isLoggedIn, user?.id]);

  // Trigger Global Incoming Call UI when user taps an incoming_call push notification
  useEffect(() => {
    const unsub = registerIncomingCallHandler(async (data) => {
      if (isLoggedIn && user?.id) {
        await callSocket.connect(String(user.id));
      }
      if (data?.callId) {
        webrtc.handleIncomingCallPayload({
          callId: String(data.callId),
          callerId: data.callerId ? String(data.callerId) : undefined,
          callerType: data.callerType ? String(data.callerType) : 'agent',
          callerName: data.callerName ? String(data.callerName) : undefined,
          channel: data.channel,
          orderId: data.orderId ? String(data.orderId) : null,
          isVideo: Boolean(data.isVideo),
        });
      }
    });
    return unsub;
  }, [isLoggedIn, user?.id, webrtc]);

  const startCallWithUser = async (
    params: Omit<StartCallParams, 'callerId' | 'callerName' | 'callerPhone'>
  ): Promise<boolean> => {
    return webrtc.startCall({
      ...params,
      callerId: String(user?.id || ''),
      callerName: user?.name || user?.firstName || 'Customer',
      callerPhone: user?.phone,
      isBangla: params.isBangla ?? isBangla,
    });
  };

  const acceptWithLang = async () => {
    await webrtc.acceptIncomingCall(isBangla);
  };

  const showModal =
    webrtc.callState === 'incoming' ||
    webrtc.callState === 'calling' ||
    webrtc.callState === 'ringing' ||
    webrtc.callState === 'connected' ||
    webrtc.callState === 'requesting_permission';

  const statusLabel = (() => {
    switch (webrtc.callState) {
      case 'requesting_permission':
        return isBangla ? 'অনুমতি নেওয়া হচ্ছে...' : 'Preparing audio...';
      case 'calling':
        return isBangla ? 'কল করা হচ্ছে...' : 'Calling...';
      case 'ringing':
        return isBangla ? 'রিং হচ্ছে...' : 'Ringing...';
      case 'incoming':
        return isBangla ? 'ইনকামিং ভয়েস কল' : 'Incoming Voice Call';
      case 'connected':
        return formatDuration(webrtc.callDuration);
      default:
        return '';
    }
  })();

  return (
    <CallContext.Provider
      value={{
        callState: webrtc.callState,
        activeCall: webrtc.activeCall,
        callDuration: webrtc.callDuration,
        isMuted: webrtc.isMuted,
        isSpeaker: webrtc.isSpeaker,
        errorMessage: webrtc.errorMessage,
        startCall: startCallWithUser,
        acceptIncomingCall: acceptWithLang,
        rejectIncomingCall: webrtc.rejectIncomingCall,
        endCall: webrtc.endCall,
        toggleMute: webrtc.toggleMute,
        toggleSpeaker: webrtc.toggleSpeaker,
      }}
    >
      {children}

      <Modal
        visible={showModal}
        animationType="slide"
        transparent={false}
        onRequestClose={() => {
          if (webrtc.callState === 'incoming') {
            webrtc.rejectIncomingCall();
          } else {
            webrtc.endCall();
          }
        }}
      >
        <View style={styles.container}>
          <StatusBar barStyle="light-content" />

          <View style={styles.topSection}>
            <View style={styles.badge}>
              <Ionicons name="shield-checkmark" size={14} color="#34D399" />
              <Text style={styles.badgeText}>
                {isBangla ? 'JaduBazar ভয়েস কল' : 'JaduBazar Voice Call'}
              </Text>
            </View>

            <View style={styles.avatarCircle}>
              <Ionicons
                name={webrtc.activeCall?.targetType === 'rider' ? 'bicycle' : 'headset'}
                size={46}
                color="#FFBE00"
              />
            </View>

            <Text style={styles.peerName}>
              {webrtc.activeCall?.peerName || 'JaduBazar Support'}
            </Text>
            <Text style={styles.peerRole}>
              {webrtc.activeCall?.peerRole || 'Customer Support'}
            </Text>
            <Text style={styles.statusText}>{statusLabel}</Text>
          </View>

          <View style={styles.bottomSection}>
            {webrtc.callState === 'incoming' ? (
              <View style={styles.incomingActions}>
                <TouchableOpacity
                  style={[styles.actionCircle, styles.rejectBtn]}
                  onPress={webrtc.rejectIncomingCall}
                >
                  <Ionicons name="call" size={28} color="#FFFFFF" style={{ transform: [{ rotate: '135deg' }] }} />
                  <Text style={styles.actionLabel}>
                    {isBangla ? 'কেটে দিন' : 'Decline'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionCircle, styles.acceptBtn]}
                  onPress={acceptWithLang}
                >
                  <Ionicons name="call" size={28} color="#FFFFFF" />
                  <Text style={styles.actionLabel}>
                    {isBangla ? 'রিসিভ করুন' : 'Accept'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.activeActions}>
                <TouchableOpacity
                  style={[styles.controlBtn, webrtc.isMuted && styles.controlBtnActive]}
                  onPress={webrtc.toggleMute}
                >
                  <Ionicons
                    name={webrtc.isMuted ? 'mic-off' : 'mic'}
                    size={24}
                    color="#FFFFFF"
                  />
                  <Text style={styles.controlLabel}>
                    {webrtc.isMuted ? (isBangla ? 'আনমিউট' : 'Unmute') : (isBangla ? 'মিউট' : 'Mute')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionCircle, styles.rejectBtn]}
                  onPress={webrtc.endCall}
                >
                  <Ionicons name="call" size={28} color="#FFFFFF" style={{ transform: [{ rotate: '135deg' }] }} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.controlBtn, webrtc.isSpeaker && styles.controlBtnActive]}
                  onPress={webrtc.toggleSpeaker}
                >
                  <Ionicons
                    name={webrtc.isSpeaker ? 'volume-high' : 'volume-medium'}
                    size={24}
                    color="#FFFFFF"
                  />
                  <Text style={styles.controlLabel}>
                    {isBangla ? 'স্পিকার' : 'Speaker'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </CallContext.Provider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    justifyContent: 'space-between',
    paddingVertical: 64,
    paddingHorizontal: 24,
  },
  topSection: {
    alignItems: 'center',
    marginTop: 24,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(52, 211, 153, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    marginBottom: 32,
  },
  badgeText: {
    color: '#34D399',
    fontSize: 12,
    fontWeight: '600',
  },
  avatarCircle: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: 'rgba(255, 190, 0, 0.14)',
    borderWidth: 2,
    borderColor: '#FFBE00',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  peerName: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  peerRole: {
    color: '#94A3B8',
    fontSize: 14,
    marginTop: 4,
    textAlign: 'center',
  },
  statusText: {
    color: '#FFBE00',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 14,
  },
  bottomSection: {
    marginBottom: 16,
  },
  incomingActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  activeActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  actionCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    justifyContent: 'center',
    alignItems: 'center',
  },
  acceptBtn: {
    backgroundColor: '#10B981',
  },
  rejectBtn: {
    backgroundColor: '#EF4444',
  },
  actionLabel: {
    color: '#E2E8F0',
    fontSize: 12,
    marginTop: 8,
    position: 'absolute',
    bottom: -24,
    width: 90,
    textAlign: 'center',
  },
  controlBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  controlBtnActive: {
    backgroundColor: 'rgba(255, 190, 0, 0.25)',
    borderWidth: 1,
    borderColor: '#FFBE00',
  },
  controlLabel: {
    color: '#CBD5E1',
    fontSize: 11,
    marginTop: 4,
  },
});
