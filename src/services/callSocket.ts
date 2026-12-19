import { io, Socket } from 'socket.io-client';
import { CALL_SOCKET_URL } from '../api/config';
import { storage } from '../storage/storage';

export type CallChannel =
  | 'CUSTOMER_SUPPORT'
  | 'CUSTOMER_RIDER'
  | 'AGENT_RIDER'
  | 'RIDER_COLLEAGUE'
  | 'CUSTOMER_SERVICE';

export type CallTargetType = 'agent' | 'admin' | 'rider' | 'technician' | 'service' | 'customer';

export interface CallInitiatePayload {
  callId: string;
  targetId: string;
  targetType: CallTargetType;
  channel: CallChannel;
  callerId: string;
  callerType: 'customer';
  callerName: string;
  callerPhone?: string;
  orderId?: string | null;
  saleNumber?: string | null;
  isVideo?: boolean;
}

export interface CallIncomingPayload {
  callId: string;
  callerId?: string;
  callerType?: string;
  callerName?: string;
  channel?: CallChannel;
  orderId?: string | null;
  saleNumber?: string | null;
  isVideo?: boolean;
}

export interface CallSdpPayload {
  callId: string;
  sdp: any;
  targetId?: string;
  targetType?: CallTargetType;
}

export interface CallIceCandidatePayload {
  callId: string;
  candidate: any;
  targetId?: string;
  targetType?: CallTargetType;
}

class CallSocketService {
  private socket: Socket | null = null;
  private currentUserId: string | null = null;
  private listeners: Map<string, Set<(...args: any[]) => void>> = new Map();

  public async connect(userId: string): Promise<void> {
    if (!userId || !CALL_SOCKET_URL) return;

    if (this.socket && this.currentUserId === userId) {
      if (this.socket.connected) {
        this.socket.emit('join_customer', { clientId: userId });
        return;
      }
      this.socket.connect();
      await this.waitForConnection(this.socket);
      return;
    }

    this.disconnect();
    this.currentUserId = userId;

    const token = await storage.getItem('auth_token');
    const room = `customer_${userId}`;

    const socket = io(CALL_SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500,
      reconnectionDelayMax: 15000,
      auth: {
        token: token || undefined,
        userId,
        role: 'customer',
        room,
      },
      query: {
        userId,
        role: 'customer',
        room,
      },
    });
    this.socket = socket;

    socket.on('connect', () => {
      console.log('[CallSocket] Connected:', socket.id, 'joining room:', room);
      // Required ERP socket-server.ts customer room event
      socket.emit('join_customer', { clientId: userId });
      // Support common room-join conventions on socket-server.ts
      socket.emit('join', room);
      socket.emit('join_room', { room, userId, role: 'customer' });
      socket.emit('register', { userId, role: 'customer', room });
    });

    socket.on('disconnect', (reason) => {
      console.log('[CallSocket] Disconnected:', reason);
    });

    socket.on('connect_error', (err) => {
      console.log('[CallSocket] Connect error:', err?.message || err);
    });

    // Attach any listeners registered before connect()
    this.listeners.forEach((callbacks, event) => {
      callbacks.forEach((cb) => {
        socket.on(event, cb);
      });
    });

    await this.waitForConnection(socket);
  }

  private waitForConnection(socket: Socket, timeoutMs = 5000): Promise<void> {
    if (socket.connected) return Promise.resolve();

    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        socket.off('connect', onConnect);
        resolve();
      }, timeoutMs);

      const onConnect = () => {
        clearTimeout(timer);
        resolve();
      };

      socket.once('connect', onConnect);
    });
  }

  public disconnect(): void {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
    this.currentUserId = null;
  }

  public isConnected(): boolean {
    return Boolean(this.socket?.connected);
  }

  public emit(event: string, payload?: any): void {
    if (!this.socket) {
      console.warn('[CallSocket] Cannot emit, socket not initialized:', event);
      return;
    }
    this.socket.emit(event, payload);
  }

  public on(event: string, callback: (...args: any[]) => void): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);

    if (this.socket) {
      this.socket.on(event, callback);
    }

    return () => {
      this.off(event, callback);
    };
  }

  public off(event: string, callback: (...args: any[]) => void): void {
    const set = this.listeners.get(event);
    if (set) {
      set.delete(callback);
      if (set.size === 0) {
        this.listeners.delete(event);
      }
    }
    if (this.socket) {
      this.socket.off(event, callback);
    }
  }
}

export const callSocket = new CallSocketService();
