import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  RTCPeerConnection,
  RTCSessionDescription,
  RTCIceCandidate,
  mediaDevices,
  MediaStream,
} from 'react-native-webrtc';
import InCallManager from 'react-native-incall-manager';
import {
  callSocket,
  CallChannel,
  CallIncomingPayload,
  CallTargetType,
} from '../services/callSocket';
import { API_SECRET_KEY, ICE_SERVERS_URL } from '../api/config';
import { storage } from '../storage/storage';
import { requestMicrophonePermission } from '../utils/permissionHelper';
import { displayIncomingCallNotification } from '../services/pushNotificationService';

export type WebRTCCallState =
  | 'idle'
  | 'requesting_permission'
  | 'permission_denied'
  | 'calling'
  | 'ringing'
  | 'incoming'
  | 'connected'
  | 'ended';

export interface ActiveCallInfo {
  callId: string;
  peerName: string;
  peerRole: string;
  targetId: string;
  targetType: CallTargetType;
  channel: CallChannel;
  orderId?: string | null;
  isVideo?: boolean;
  direction: 'outgoing' | 'incoming';
}

export interface StartCallParams {
  targetId: string;
  targetType: CallTargetType;
  channel: CallChannel;
  callerId: string;
  callerName: string;
  callerPhone?: string;
  peerName: string;
  peerRole: string;
  orderId?: string | null;
  saleNumber?: string | null;
  isVideo?: boolean;
  isBangla?: boolean;
}

const FALLBACK_ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

const CALL_TIMEOUT_MS = 45000;

export function useWebRTCCall(currentUser?: { id?: string; name?: string; phone?: string }) {
  const [callState, setCallState] = useState<WebRTCCallState>('idle');
  const [activeCall, setActiveCall] = useState<ActiveCallInfo | null>(null);
  const [callDuration, setCallDuration] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isSpeaker, setIsSpeaker] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const queuedCandidatesRef = useRef<any[]>([]);
  const pendingOfferRef = useRef<any>(null);
  const activeCallRef = useRef<ActiveCallInfo | null>(null);
  const callStateRef = useRef<WebRTCCallState>('idle');
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    activeCallRef.current = activeCall;
  }, [activeCall]);

  useEffect(() => {
    callStateRef.current = callState;
  }, [callState]);

  // Call duration timer
  useEffect(() => {
    if (callState !== 'connected') return;
    const interval = setInterval(() => {
      setCallDuration((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [callState]);

  const fetchIceServers = useCallback(async () => {
    if (!ICE_SERVERS_URL) return FALLBACK_ICE_SERVERS;
    try {
      const token = await storage.getItem('auth_token');
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (API_SECRET_KEY) headers['x-api-secret'] = API_SECRET_KEY;
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(ICE_SERVERS_URL, { headers });
      if (!res.ok) return FALLBACK_ICE_SERVERS;
      const json = await res.json();
      const servers = json?.iceServers || json?.data?.iceServers || json?.data;
      if (Array.isArray(servers) && servers.length > 0) {
        return servers;
      }
    } catch (err) {
      console.log('[WebRTC] ICE server fetch fallback:', err);
    }
    return FALLBACK_ICE_SERVERS;
  }, []);

  const clearCallTimeout = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const cleanupCall = useCallback(
    (nextState: WebRTCCallState = 'idle') => {
      clearCallTimeout();

      try {
        InCallManager.setMicrophoneMute(false);
        InCallManager.stopRingtone();
        InCallManager.stopRingback();
        InCallManager.stop();
      } catch (e) {
        // ignore
      }

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
        localStreamRef.current = null;
      }

      if (remoteStreamRef.current) {
        remoteStreamRef.current.getTracks().forEach((track) => track.stop());
        remoteStreamRef.current = null;
      }

      if (pcRef.current) {
        try {
          pcRef.current.close();
        } catch (e) {
          // ignore
        }
        pcRef.current = null;
      }

      queuedCandidatesRef.current = [];
      pendingOfferRef.current = null;
      setIsMuted(false);
      setIsSpeaker(false);
      setCallDuration(0);
      setCallState(nextState);
      if (nextState === 'idle') {
        setActiveCall(null);
      }
    },
    [clearCallTimeout]
  );

  const processQueuedCandidates = useCallback(async () => {
    const pc = pcRef.current;
    if (!pc || !pc.remoteDescription) return;
    while (queuedCandidatesRef.current.length > 0) {
      const candidate = queuedCandidatesRef.current.shift();
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.log('[WebRTC] Failed to add queued ICE candidate:', err);
      }
    }
  }, []);

  const createPeerConnection = useCallback(
    async (callInfo: ActiveCallInfo, stream: MediaStream) => {
      const iceServers = await fetchIceServers();
      const pc = new RTCPeerConnection({ iceServers });

      stream.getTracks().forEach((track) => {
        if (track.kind === 'audio') {
          track.enabled = true;
        }
        pc.addTrack(track, stream);
      });

      const pcAny = pc as any;

      pcAny.onicecandidate = (event: any) => {
        if (event?.candidate) {
          callSocket.emit('call:ice-candidate', {
            callId: callInfo.callId,
            candidate: event.candidate,
            targetId: callInfo.targetId,
            targetType: callInfo.targetType,
          });
        }
      };

      pcAny.ontrack = (event: any) => {
        if (event?.streams && event.streams[0]) {
          remoteStreamRef.current = event.streams[0];
        }
      };

      pcAny.onconnectionstatechange = () => {
        const state = pcAny.connectionState;
        if (state === 'connected') {
          clearCallTimeout();
          try {
            InCallManager.stopRingback();
          } catch (e) {}
          setCallState('connected');
        } else if (state === 'failed' || state === 'disconnected' || state === 'closed') {
          if (callStateRef.current === 'connected') {
            cleanupCall('idle');
          }
        }
      };

      pcRef.current = pc;
      return pc;
    },
    [cleanupCall, clearCallTimeout, fetchIceServers]
  );

  const acquireAudioStream = useCallback(async (isBangla: boolean = false) => {
    setCallState('requesting_permission');
    const granted = await requestMicrophonePermission(isBangla);
    if (!granted) {
      setCallState('permission_denied');
      setErrorMessage(
        isBangla ? 'মাইক্রোফোন পারমিশন দেওয়া হয়নি।' : 'Microphone permission denied.'
      );
      return null;
    }

    try {
      let stream;
      try {
        stream = await mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            googEchoCancellation: true,
            googNoiseSuppression: true,
            googAutoGainControl: true,
            googHighpassFilter: true,
          } as any,
          video: false,
        });
      } catch {
        stream = await mediaDevices.getUserMedia({
          audio: true,
          video: false,
        });
      }
      localStreamRef.current = stream;
      return stream;
    } catch (err) {
      console.log('[WebRTC] getUserMedia error:', err);
      setCallState('permission_denied');
      setErrorMessage(
        isBangla ? 'মাইক্রোফোন চালু করা যায়নি।' : 'Could not access microphone.'
      );
      return null;
    }
  }, []);

  // Outgoing Call (App -> Web / App -> Rider)
  const startCall = useCallback(
    async (params: StartCallParams): Promise<boolean> => {
      if (callStateRef.current !== 'idle') return false;
      setErrorMessage(null);

      const granted = await requestMicrophonePermission(params.isBangla);
      if (!granted) {
        setCallState('permission_denied');
        setErrorMessage(
          params.isBangla ? 'মাইক্রোফোন পারমিশন দেওয়া হয়নি।' : 'Microphone permission denied.'
        );
        return false;
      }

      try {
        // Start InCallManager BEFORE getUserMedia so Android enters MODE_IN_COMMUNICATION
        // and enables hardware Acoustic Echo Cancellation (AEC) & Noise Suppression
        InCallManager.start({ media: 'audio', ringback: '_DTMF_' });
        InCallManager.setMicrophoneMute(false);
        InCallManager.setForceSpeakerphoneOn(false);
      } catch (e) {
        // ignore if simulator
      }

      const stream = await acquireAudioStream(params.isBangla);
      if (!stream) {
        try {
          InCallManager.stopRingback();
          InCallManager.stop();
        } catch (e) {}
        return false;
      }

      const callId = `call_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const callInfo: ActiveCallInfo = {
        callId,
        peerName: params.peerName,
        peerRole: params.peerRole,
        targetId: params.targetId,
        targetType: params.targetType,
        channel: params.channel,
        orderId: params.orderId || null,
        isVideo: Boolean(params.isVideo),
        direction: 'outgoing',
      };

      setActiveCall(callInfo);
      activeCallRef.current = callInfo;
      setCallState('calling');

      await createPeerConnection(callInfo, stream);

      if (params.callerId) {
        await callSocket.connect(params.callerId);
      }

      callSocket.emit('call:initiate', {
        callId,
        targetId: params.targetId,
        targetType: params.targetType,
        targetName: params.peerName,
        channel: params.channel,
        callerId: params.callerId,
        callerType: 'customer',
        callerName: params.callerName,
        callerPhone: params.callerPhone,
        orderId: params.orderId || null,
        saleNumber: params.saleNumber || null,
        isVideo: Boolean(params.isVideo),
      });

      clearCallTimeout();
      timeoutRef.current = setTimeout(() => {
        if (callStateRef.current === 'calling' || callStateRef.current === 'ringing') {
          callSocket.emit('call:cancel', { callId });
          cleanupCall('idle');
        }
      }, CALL_TIMEOUT_MS);

      return true;
    },
    [acquireAudioStream, cleanupCall, clearCallTimeout, createPeerConnection]
  );

  // Accept Incoming Call (Web -> App / Rider -> App)
  const acceptIncomingCall = useCallback(
    async (isBangla: boolean = false) => {
      const info = activeCallRef.current;
      if (!info || info.direction !== 'incoming') return;

      const granted = await requestMicrophonePermission(isBangla);
      if (!granted) {
        callSocket.emit('call:reject', { callId: info.callId });
        cleanupCall('idle');
        return;
      }

      try {
        // Start audio communication mode BEFORE getUserMedia so Android enables hardware AEC
        InCallManager.stopRingtone();
        InCallManager.start({ media: 'audio' });
        InCallManager.setMicrophoneMute(false);
        InCallManager.setForceSpeakerphoneOn(false);
      } catch (e) {
        // ignore
      }

      const stream = await acquireAudioStream(isBangla);
      if (!stream) {
        callSocket.emit('call:reject', { callId: info.callId });
        cleanupCall('idle');
        return;
      }

      const pc = await createPeerConnection(info, stream);

      callSocket.emit('call:accept', {
        callId: info.callId,
        answererId: currentUser?.id,
        answererName: currentUser?.name || 'Customer',
      });

      setCallState('connected');

      // If WebRTC offer arrived before user tapped Accept, process it now
      if (pendingOfferRef.current) {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(pendingOfferRef.current));
          pendingOfferRef.current = null;
          await processQueuedCandidates();
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          callSocket.emit('call:webrtc-answer', {
            callId: info.callId,
            sdp: { type: answer.type, sdp: answer.sdp },
            targetId: info.targetId,
            targetType: info.targetType,
          });
        } catch (err) {
          console.log('[WebRTC] Error handling pending offer:', err);
        }
      }
    },
    [acquireAudioStream, cleanupCall, createPeerConnection, currentUser, processQueuedCandidates]
  );

  const rejectIncomingCall = useCallback(() => {
    const info = activeCallRef.current;
    if (info) {
      callSocket.emit('call:reject', { callId: info.callId });
      callSocket.emit('call:end', { callId: info.callId });
    }
    try {
      InCallManager.stopRingtone();
    } catch (e) {
      // ignore
    }
    cleanupCall('idle');
  }, [cleanupCall]);

  const endCall = useCallback(() => {
    const info = activeCallRef.current;
    if (info) {
      const eventName =
        callStateRef.current === 'calling' || callStateRef.current === 'ringing'
          ? 'call:cancel'
          : 'call:end';
      callSocket.emit(eventName, { callId: info.callId });
    }
    cleanupCall('idle');
  }, [cleanupCall]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach((track) => {
          track.enabled = !next;
        });
      }
      if (pcRef.current) {
        try {
          pcRef.current.getSenders().forEach((sender) => {
            if (sender.track && sender.track.kind === 'audio') {
              sender.track.enabled = !next;
            }
          });
        } catch (e) {
          // ignore
        }
      }
      try {
        InCallManager.setMicrophoneMute(next);
      } catch (e) {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleSpeaker = useCallback(() => {
    setIsSpeaker((prev) => {
      const next = !prev;
      try {
        InCallManager.setForceSpeakerphoneOn(next);
      } catch (e) {
        // ignore
      }
      return next;
    });
  }, []);

  const handleIncomingCallPayload = useCallback((data: CallIncomingPayload) => {
    if (!data?.callId || callStateRef.current !== 'idle') return;

    const callerType = (data.callerType || 'agent') as CallTargetType;
    const peerName =
      data.callerName ||
      (callerType === 'rider' ? 'Delivery Rider' : 'JaduBazar Support');

    const incomingInfo: ActiveCallInfo = {
      callId: data.callId,
      peerName,
      peerRole:
        callerType === 'rider' ? 'Delivery Rider' : 'Customer Support',
      targetId: data.callerId || '',
      targetType: callerType,
      channel:
        data.channel ||
        (callerType === 'rider' ? 'CUSTOMER_RIDER' : 'CUSTOMER_SUPPORT'),
      orderId: data.orderId || null,
      isVideo: Boolean(data.isVideo),
      direction: 'incoming',
    };

    setActiveCall(incomingInfo);
    activeCallRef.current = incomingInfo;
    setCallState('incoming');

    callSocket.emit('call:ringing', { callId: data.callId });

    if (AppState.currentState !== 'active') {
      displayIncomingCallNotification(peerName, {
        callId: data.callId,
        callerId: data.callerId,
        callerType,
        callerName: peerName,
        channel: incomingInfo.channel,
        orderId: data.orderId,
      }).catch(() => {});
    }

    try {
      InCallManager.startRingtone('_DEFAULT_', [0, 500, 1000], 'default', 45);
    } catch (e) {
      // ignore
    }
  }, []);

  // Register Socket.IO signaling event listeners
  useEffect(() => {
    const unsubIncoming = callSocket.on('call:incoming', handleIncomingCallPayload);

    const unsubRinging = callSocket.on('call:ringing', (data: { callId?: string }) => {
      if (activeCallRef.current && data?.callId === activeCallRef.current.callId) {
        if (callStateRef.current === 'calling') {
          setCallState('ringing');
        }
      }
    });

    const unsubAccepted = callSocket.on('call:accepted', async (data: { callId?: string }) => {
      const info = activeCallRef.current;
      const pc = pcRef.current;
      if (!info || !pc || data?.callId !== info.callId) return;

      clearCallTimeout();
      setCallState('connected');

      try {
        InCallManager.stopRingback();
        InCallManager.setSpeakerphoneOn(false);
        InCallManager.setForceSpeakerphoneOn(false);
      } catch (e) {
        // ignore
      }

      try {
        if (pc.signalingState !== 'stable') return;
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        callSocket.emit('call:webrtc-offer', {
          callId: info.callId,
          sdp: { type: offer.type, sdp: offer.sdp },
          targetId: info.targetId,
          targetType: info.targetType,
        });
      } catch (err) {
        console.log('[WebRTC] createOffer error:', err);
      }
    });

    const unsubOffer = callSocket.on(
      'call:webrtc-offer',
      async (data: { callId?: string; sdp?: any }) => {
        const info = activeCallRef.current;
        if (!info || !data?.sdp || data?.callId !== info.callId) return;

        const pc = pcRef.current;
        if (!pc) {
          // Store offer until user taps Accept and pc is created
          pendingOfferRef.current = data.sdp;
          return;
        }

        try {
          await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
          await processQueuedCandidates();
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          callSocket.emit('call:webrtc-answer', {
            callId: info.callId,
            sdp: { type: answer.type, sdp: answer.sdp },
            targetId: info.targetId,
            targetType: info.targetType,
          });
        } catch (err) {
          console.log('[WebRTC] Error handling offer:', err);
        }
      }
    );

    const unsubAnswer = callSocket.on(
      'call:webrtc-answer',
      async (data: { callId?: string; sdp?: any }) => {
        const info = activeCallRef.current;
        const pc = pcRef.current;
        if (!info || !pc || !data?.sdp || data?.callId !== info.callId) return;

        try {
          await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
          await processQueuedCandidates();
        } catch (err) {
          console.log('[WebRTC] Error handling answer:', err);
        }
      }
    );

    const unsubIce = callSocket.on(
      'call:ice-candidate',
      async (data: { callId?: string; candidate?: any }) => {
        const info = activeCallRef.current;
        if (!info || !data?.candidate || data?.callId !== info.callId) return;

        const pc = pcRef.current;
        if (!pc || !pc.remoteDescription) {
          queuedCandidatesRef.current.push(data.candidate);
          return;
        }

        try {
          await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
        } catch (err) {
          console.log('[WebRTC] addIceCandidate error:', err);
        }
      }
    );

    const handleRemoteEnd = (data?: { callId?: string; reason?: string }) => {
      if (data?.callId && activeCallRef.current && data.callId !== activeCallRef.current.callId) {
        return;
      }
      try {
        InCallManager.stopRingtone();
        InCallManager.stopRingback();
      } catch (e) {
        // ignore
      }
      cleanupCall('idle');
    };

    const unsubRejected = callSocket.on('call:rejected', handleRemoteEnd);
    const unsubCancelled = callSocket.on('call:cancelled', handleRemoteEnd);
    const unsubFailed = callSocket.on('call:failed', handleRemoteEnd);
    const unsubEnded = callSocket.on('call:ended', handleRemoteEnd);

    return () => {
      unsubIncoming();
      unsubRinging();
      unsubAccepted();
      unsubOffer();
      unsubAnswer();
      unsubIce();
      unsubRejected();
      unsubCancelled();
      unsubFailed();
      unsubEnded();
    };
  }, [cleanupCall, clearCallTimeout, handleIncomingCallPayload, processQueuedCandidates]);

  return {
    callState,
    activeCall,
    callDuration,
    isMuted,
    isSpeaker,
    errorMessage,
    startCall,
    acceptIncomingCall,
    rejectIncomingCall,
    endCall,
    toggleMute,
    toggleSpeaker,
    handleIncomingCallPayload,
  };
}
