import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { Platform } from 'react-native';
import { WS_URL } from '../config';

let client = null;
let messageCb = null;
let receiptCb = null;
let presenceCb = null;

function createWebSocket() {
  if (Platform.OS === 'web') {
    return new SockJS(WS_URL);
  }
  const wsUrl = WS_URL.replace(/^http/i, 'ws').replace(/\/+$/, '') + '/websocket';
  return new WebSocket(wsUrl);
}

export const chatService = {
  connect: (token, cb, options = {}) => {
    chatService.disconnect();
    messageCb = cb || null;
    receiptCb = options.onReceipt || null;
    presenceCb = options.onPresence || null;

    const nextClient = new Client({
      webSocketFactory: createWebSocket,
      connectHeaders: {
        Authorization: `Bearer ${token}`,
      },
      reconnectDelay: 3000,
      forceBinaryWSFrames: false,
      appendMissingNULLonIncoming: true,
      onConnect: () => {
        nextClient.subscribe('/user/queue/messages', (msg) => {
          try {
            const payload = JSON.parse(msg.body);
            if (messageCb) messageCb(payload);
          } catch (e) {
            // Ignore malformed payloads
          }
        });
        nextClient.subscribe('/user/queue/receipts', (msg) => {
          try {
            const payload = JSON.parse(msg.body);
            if (receiptCb) receiptCb(payload);
          } catch (e) {
            // Ignore malformed payloads
          }
        });
        nextClient.subscribe('/topic/presence', (msg) => {
          try {
            const payload = JSON.parse(msg.body);
            if (presenceCb) presenceCb(payload);
          } catch (e) {
            // Ignore malformed payloads
          }
        });
      },
      onStompError: (frame) => {
        console.error('STOMP error', frame.headers?.message || frame.body);
      },
    });

    client = nextClient;
    nextClient.activate();
  },
  send: (destination, body) => {
    if (client && client.connected) {
      client.publish({ destination, body: JSON.stringify(body) });
    }
  },
  sendReadReceipt: (chatRoomId) => {
    chatService.send('/app/chat.read', { chatRoomId });
  },
  sendDeliveredAck: (chatRoomId) => {
    chatService.send('/app/chat.delivered', { chatRoomId });
  },
  isConnected: () => Boolean(client && client.connected),
  disconnect: () => {
    messageCb = null;
    receiptCb = null;
    presenceCb = null;
    if (client) {
      const prev = client;
      client = null;
      prev.deactivate();
    }
  },
};
