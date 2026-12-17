# JaduBazar Calling System — Full Technical Analysis Report

> **Scope:** Read-only analysis across `jaduBazar/startup-mvp` (Admin ERP & Backend), `jaduBazar-Ecommerce` (Customer Storefront), and `jaduBazar-Restautant` (Restaurant Dashboard — confirmed to have **no** calling features, only KOT/order Socket.IO events). No files in the workspace were modified.

---

## 1. Executive Summary

JaduBazar’s calling system is a **custom-built, browser-to-browser (and app-to-browser) WebRTC Voice & Video Calling System** with **Socket.IO signaling**, **3-tier ICE/STUN/TURN NAT traversal**, **PostgreSQL call logging**, **silent client-side Web Audio API call mixing & chunked recording**, and **scheduled Google Cloud Storage / Google Drive archiving**.

It supports five communication channels:
- `CUSTOMER_SUPPORT` (Customer ↔ Support Agent)
- `CUSTOMER_RIDER` (Customer ↔ Delivery Rider)
- `AGENT_RIDER` (Support Agent ↔ Delivery Rider)
- `RIDER_COLLEAGUE` (Rider ↔ Rider)
- `CUSTOMER_SERVICE` (Customer ↔ Service Technician)

---

## 2. Tech Stack ("What It Is Built With")

| Layer | Technology / Library | Purpose |
| :--- | :--- | :--- |
| **Media & Transport** | Native Browser **WebRTC** (`RTCPeerConnection`, `MediaDevices.getUserMedia`) | Peer-to-peer real-time audio/video streaming (48 kHz echo-cancelled mono audio; optional 720p video) |
| **Signaling Server** | **Socket.IO** (`socket.io` v4.8.4) on Node.js `http.createServer` (default port `4001`) | Room-based call setup, offer/answer SDP exchange, ICE candidate relay, 45s timeout, disconnect cleanup |
| **Client Signaling** | `socket.io-client` v4.8.4 | Connects Admin Desk and Storefront clients to the Socket.IO gateway |
| **NAT Traversal (ICE)** | **Metered.ca** Cloud TURN, self-hosted **Coturn** (HMAC-SHA1), **OpenRelay** + Google STUN (`stun.l.google.com:19302`) | Ensures media connectivity behind symmetric NATs and corporate firewalls |
| **Audio Synthesis** | Browser **Web Audio API** (`AudioContext`, `OscillatorNode`, `GainNode`) | Zero-asset synthetic telephony ringtone (440 Hz + 480 Hz) and dial tone (350 Hz) |
| **Call Recording** | **Web Audio API** (`DynamicsCompressorNode`) + **`MediaRecorder`** (`audio/webm;codecs=opus` / `mp4` / `ogg`) | Mixes local mic + remote peer audio into balanced mono chunks uploaded every 8 seconds |
| **Database & ORM** | **PostgreSQL 16** + **Prisma** v6.19.1 (`CallLog` & `Settings` models) | Persists call lifecycle, participant references, duration, recording metadata, and cloud sync state |
| **Cloud Archiving** | `googleapis` (`google.auth.GoogleAuth`, `google.drive` v3) + GCS REST API + `node-cron` | Daily scheduled upload of local recordings to **Google Cloud Storage** or **Google Drive** |
| **Frontend Frameworks** | **Next.js 16** + **React 19** + **Tailwind CSS** | Admin Support Desk, Call History & Player, Settings UI, Customer Call Overlay & Rider Modal |

---

## 3. System Architecture & Signaling Flow

```mermaid
sequenceDiagram
    participant Caller as Caller (Customer / Agent)
    participant Socket as Socket.IO Server (:4001)
    participant DB as PostgreSQL (CallLog)
    participant Receiver as Receiver (Agent / Rider / Customer)

    Caller->>Caller: getUserMedia() + getIceServers()
    Caller->>Socket: emit("call:initiate", { callId, targetId, targetType, ... })
    Socket->>DB: CallLogService.recordCallInitiated() [INITIATED]
    Socket-->>Receiver: emit("call:incoming", { callId, callerName, isVideo, ... })
    Receiver->>Socket: emit("call:ringing", { callId })
    Socket->>DB: updateCallLifecycle(RINGING)
    Socket-->>Caller: emit("call:ringing")

    Note over Socket: 45s timeout timer → if unanswered, marks MISSED

    Receiver->>Receiver: getUserMedia() + RTCPeerConnection
    Receiver->>Socket: emit("call:accept", { callId, answererId, answererName })
    Socket->>DB: updateCallLifecycle(CONNECTED)
    Socket-->>Caller: emit("call:accepted")

    Caller->>Caller: pc.createOffer() → setLocalDescription()
    Caller->>Socket: emit("call:webrtc-offer", { callId, sdp })
    Socket-->>Receiver: emit("call:webrtc-offer", { callId, sdp })

    Receiver->>Receiver: setRemoteDescription() → createAnswer()
    Receiver->>Socket: emit("call:webrtc-answer", { callId, sdp })
    Socket-->>Caller: emit("call:webrtc-answer", { callId, sdp })

    Caller<<->>Socket: call:ice-candidate (bidirectional)
    Socket<<->>Receiver: call:ice-candidate (bidirectional)

    Note over Caller,Receiver: P2P / TURN Media Connected + Optional Silent Recording

    Caller->>Socket: emit("call:end", { callId })
    Socket->>DB: updateCallLifecycle(COMPLETED, durationSeconds)
    Socket-->>Caller: emit("call:ended")
    Socket-->>Receiver: emit("call:ended")
```

### Room Routing (`getCallTargetRoom`)
Defined in [socket-server.ts](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/startup-mvp/lib/support/socket-server.ts#L27-L32):
- `agent` / `admin` → `"admin_support"`
- `rider` → `"rider_" + targetId`
- `technician` / `service` → `"technician_" + targetId`
- `customer` (default) → `"customer_" + targetId`

### Lifecycle & Cleanup
- **Server Boot:** Initialized automatically via Next.js [instrumentation.ts](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/startup-mvp/instrumentation.ts#L18-L35) or standalone via [start-support-socket.js](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/startup-mvp/scripts/start-support-socket.js).
- **45-Second Timeout:** Unanswered calls in `calling` or `ringing` state are automatically terminated after `45000 ms`, emitting `call:failed` to caller, `call:cancelled` to target, and updating `CallLog.status` to `MISSED`.
- **Disconnect Safety:** On socket `disconnect`, any active call in `global.__activeWebRTCCalls` tied to `callerSocketId`, `answererSocketId`, or `targetSocketId` is closed, `call:ended` is emitted to both rooms, and `CallLog` is finalized as `COMPLETED` (if answered) or `CANCELLED`.

---

## 4. Key Subsystems

### 4.1 Client WebRTC Hook (`useWebRTCCall`)
Located in [useWebRTCCall.ts](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/startup-mvp/lib/webrtc/useWebRTCCall.ts) (Admin) and [useWebRTCCall.ts](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar-Ecommerce/src/lib/webrtc/useWebRTCCall.ts) (Ecommerce — identical except for a `cleanupCall` hook dependency):
- **State Machine:** `"idle" | "requesting_permission" | "permission_denied" | "calling" | "ringing" | "connected" | "ended"`.
- **Media Constraints:** Requests 48 kHz mono audio with `echoCancellation`, `noiseSuppression`, and `autoGainControl` (with automatic fallback to `{ audio: true }` on `OverconstrainedError`), and `1280x720` video when `isVideo` is true.
- **Early ICE Buffering:** Candidates arriving before `remoteDescription` is set are queued in `queuedCandidatesRef` and flushed via `processQueuedCandidates()` once SDP is applied.
- **Synthetic Audio Feedback:** [CallSoundPlayer](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/startup-mvp/lib/webrtc/call-sound.ts) generates dual-tone ringing (440 Hz + 480 Hz) and dial tones (350 Hz) using `AudioContext` without external MP3 files.

### 4.2 3-Tier ICE / TURN Configuration
Endpoint: [ice-servers/route.ts](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/startup-mvp/app/api/support/webrtc/ice-servers/route.ts)
1. **Tier 1 — Metered.ca Cloud TURN:** Used when `TURN_PROVIDER=metered` with `METERED_API_KEY` & `METERED_SUBDOMAIN`; cached in memory for 30 minutes.
2. **Tier 2 — Self-Hosted Coturn:** Uses `TURN_SERVER_DOMAIN` & `TURN_SECRET` to generate 24-hour ephemeral HMAC-SHA1 credentials across UDP `3478`, TCP `3478`, and TLS `5349`.
3. **Tier 3 — OpenRelay + Google STUN Fallback:** Guarantees connectivity even when no TURN environment variables are configured.

### 4.3 Silent Call Recording & Cloud Sync
1. **Policy Check:** Before recording starts, [CallAudioRecorder](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/startup-mvp/lib/webrtc/call-audio-recorder.ts) queries `GET /api/support/calls/policy?channel=...` to respect ERP settings (`enableRecording`, per-channel toggles, and `audioQuality`: `hd` = 48 kbps, `standard` = 32 kbps).
2. **Dual-Stream Mixing:** Uses `AudioContext` (48 kHz) with `DynamicsCompressorNode` (threshold `-24 dB`, ratio `6:1`) mixing `localStream` (gain `1.0`) and `remoteStream` (gain `1.15`).
3. **Chunked Upload:** `MediaRecorder` emits blobs every `8000 ms` to `POST /api/support/calls/[id]/recording`, stored temporarily under `call-recordings/.chunks/<callId>/` by [call-recording-storage.ts](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/startup-mvp/lib/support/call-recording-storage.ts) and concatenated on `finalize=true` (also triggered on `beforeunload` / `pagehide` with `keepalive: true`).
4. **Duplicate Protection:** [recording/route.ts](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/startup-mvp/app/api/support/calls/%5Bid%5D/recording/route.ts#L71-L77) ignores a second upload if `recordingStatus === "AVAILABLE"` already exists.
5. **Streaming Playback:** `GET /api/support/calls/[id]/recording` supports HTTP `206 Partial Content` range requests from local disk or proxies from GCS / Google Drive, gated by RBAC (`Admin`, `SuperAdmin`, or `sales.support` view/manage permission).
6. **Scheduled Cloud Sync:** [call-cloud-scheduler.ts](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/startup-mvp/lib/support/call-cloud-scheduler.ts) runs a daily `node-cron` job (`Asia/Dhaka` timezone, default `02:00`) calling `syncPendingCallRecordings()` in [call-cloud-sync.ts](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/startup-mvp/lib/support/call-cloud-sync.ts) to upload recordings to GCS or Google Drive (with optional local deletion after sync).

---

## 5. Database Schema & API Surface

### Database Models (`prisma/schema.prisma`)
- **`CallLog`** ([schema.prisma](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/startup-mvp/prisma/schema.prisma#L3008-L3057)): Tracks `callSessionId` (unique), `channel`, `callType` (`VOICE` | `VIDEO`), caller/receiver IDs/types/names, `orderId`, `saleNumber`, `clientId`, `riderId`, `agentId`, `status`, timestamps (`initiatedAt`, `answeredAt`, `endedAt`), `durationSeconds`, recording fields (`recordingEnabled`, `recordingStatus`, `storageProvider`, `recordingKey`, `recordingMimeType`, `recordingSizeBytes`), and cloud sync fields (`cloudSynced`, `cloudProvider`, `cloudObjectKey`, `cloudFileId`, `cloudSyncedAt`, `cloudSyncError`, `localDeletedAfterSync`).
- **`Settings`**: Stores `call_recording_settings` (`CALL_SUPPORT` category) validated by [callSettingsSchema](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/startup-mvp/app/(dashboard)/dashboard/settings/_actions/call-settings.types.ts).

### Key API Endpoints
| Endpoint | Purpose |
| :--- | :--- |
| `GET /api/support/webrtc/ice-servers` | Returns 3-tier STUN/TURN ICE server list |
| `GET /api/support/calls/policy` | Returns recording policy & audio quality for a channel |
| `POST /api/support/calls/[id]/recording` | Receives chunked or single-file call audio uploads |
| `GET /api/support/calls/[id]/recording` | RBAC-protected HTTP 206 audio streaming / download |
| `GET /api/admin/support/calls` | Paginated & filterable call history for Admin Support Desk |
| `POST /api/ecommerce/support/call` | REST handshake / `CallLog` creation for customer support calls |
| `POST /api/ecommerce/orders/[id]/rider/call` | Customer-to-rider call handshake + masked phone info |
| `POST /api/rider/jobs/[id]/call` | Rider-to-customer call initiation (logs + emits `call:incoming`) |
| `POST /api/customer/support/request-callback` | Callback request endpoint |

---

## 6. UI Components

- **Admin ERP (`jaduBazar/startup-mvp`):**
  - [SupportDeskComponent.tsx](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/startup-mvp/app/(dashboard)/dashboard/sales/support/_components/SupportDeskComponent.tsx): Integrates `useWebRTCCall` with `recordingConfig: { enabled: true }`, voice/video call initiation, incoming call banner, and `CallHistoryPanel` tab.
  - [CallHistoryPanel.tsx](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/startup-mvp/app/(dashboard)/dashboard/sales/support/_components/CallHistoryPanel.tsx) & [CallRecordingPlayer.tsx](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/startup-mvp/app/(dashboard)/dashboard/sales/support/_components/CallRecordingPlayer.tsx): Filterable call logs with inline HTML5 audio player and download links.
  - [OrderCallHistoryCard.tsx](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/startup-mvp/app/(dashboard)/dashboard/sales/ecommerce/%5Bid%5D/_components/OrderCallHistoryCard.tsx): Displays call logs and recordings linked to a specific e-commerce order.
  - [CallRecordingSettings.tsx](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/startup-mvp/app/(dashboard)/dashboard/settings/_components/CallRecordingSettings.tsx): Admin configuration UI for recording toggles, audio quality, GCS/Google Drive credentials, and daily sync schedule.
- **Customer Storefront (`jaduBazar-Ecommerce`):**
  - [customer-support/page.tsx](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar-Ecommerce/src/app/account/customer-support/page.tsx) + [CallOverlay.tsx](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar-Ecommerce/src/components/support/CallOverlay.tsx): Customer-to-support calling UI (uses `useWebRTCCall` without `recordingConfig`; recording is handled by the Admin side).
  - [RiderCallModal.tsx](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar-Ecommerce/src/components/shared/RiderCallModal.tsx): Customer-to-rider calling modal with `recordingConfig: { enabled: true }` and REST fallback if the socket is disconnected.

---

## 7. Notable Observations & Potential Gaps (For Future Review)

1. **In-Memory Socket State (`__activeWebRTCCalls`):** Active call sessions are stored in a Node.js `Map` in [socket-server.ts](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/startup-mvp/lib/support/socket-server.ts#L16). If the Socket.IO server scales to multiple instances or restarts mid-call, in-memory call state is lost (not backed by Redis).
2. **Hardcoded Rider Phone Fallback:** In [ecommerce/orders/[id]/rider/call/route.ts](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/startup-mvp/app/api/ecommerce/orders/%5Bid%5D/rider/call/route.ts#L70), `phone` is hardcoded to `"+8801712345678"` even when a real `deliveryJob.rider` record is matched from Prisma.
3. **Callback Request Endpoint Is a Stub:** [request-callback/route.ts](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/startup-mvp/app/api/customer/support/request-callback/route.ts) returns a randomly generated `CB-XXXXX` ticket ID without persisting to PostgreSQL or notifying support agents.
4. **Rider Call Endpoint STUN-Only:** [rider/jobs/[id]/call/route.ts](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/startup-mvp/app/api/rider/jobs/%5Bid%5D/call/route.ts#L82-L85) returns only Google STUN servers instead of querying the 3-tier TURN/ICE configuration.
5. **Default Credentials in `docker-compose.yml`:** [docker-compose.yml](file:///d:/Laptop/D/JOB/Jadu%20Bazar/jaduBazar/docker-compose.yml#L66-L68) includes fallback `METERED_API_KEY` and JWT/API secrets directly in the compose file defaults.
