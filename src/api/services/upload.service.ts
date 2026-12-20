/**
 * File & Image Upload Service
 * Supports POST /api/ecommerce/upload (Multipart form-data)
 */

import { Platform } from 'react-native';
import { API_ENDPOINTS } from '../endpoints';
import { apiRequest } from '../client';
import { resolveImageUrl } from '../config';

export interface UploadResult {
  success: boolean;
  uploaded?: boolean;
  url: string;
  path?: string;
  filename?: string;
}

export interface UploadOptions {
  uri: string;
  name?: string;
  type?: string;
  folder?: string;
}

export const uploadService = {
  /**
   * Upload an image or file using multipart/form-data to POST /api/ecommerce/upload
   * Gracefully returns local URI preview if backend upload endpoint is temporarily offline.
   */
  async uploadFile(options: UploadOptions | string): Promise<UploadResult> {
    const fileUri = typeof options === 'string' ? options : options.uri;
    const isDataOrBlobUri = fileUri.startsWith('data:') || fileUri.startsWith('blob:');
    const rawTail = !isDataOrBlobUri ? fileUri.split('/').pop()?.split('?')[0] : '';
    const fileName =
      (typeof options !== 'string' && options.name) ||
      (rawTail && rawTail.length <= 120 ? rawTail : '') ||
      `upload_${Date.now()}.jpg`;

    const match = /\.(\w+)$/.exec(fileName);
    const ext = match ? match[1].toLowerCase() : 'jpg';
    const mimeType =
      (typeof options !== 'string' && options.type) ||
      (ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg');

    const folder = typeof options !== 'string' ? options.folder : undefined;

    const formData = new FormData();
    if (Platform.OS === 'web') {
      const blobRes = await fetch(fileUri);
      const blob = await blobRes.blob();
      formData.append('file', blob, fileName);
      formData.append('image', blob, fileName);
    } else {
      // React Native FormData format:
      formData.append('file', {
        uri: fileUri,
        name: fileName,
        type: mimeType,
      } as any);

      formData.append('image', {
        uri: fileUri,
        name: fileName,
        type: mimeType,
      } as any);
    }

    if (folder) {
      formData.append('folder', folder);
      formData.append('category', folder);
    } else {
      formData.append('category', 'prescriptions');
    }

    try {
      const res = await apiRequest<any>(API_ENDPOINTS.UPLOAD, {
        method: 'POST',
        body: formData,
        requiresAuth: true,
      });

      const rawUrl =
        res?.url ||
        res?.fileUrl ||
        res?.imageUrl ||
        res?.filePath ||
        res?.path ||
        res?.data?.url ||
        res?.data?.fileUrl ||
        res?.data?.path ||
        '';

      const finalUrl = rawUrl ? resolveImageUrl(rawUrl) : fileUri;

      return {
        success: true,
        uploaded: Boolean(rawUrl),
        url: finalUrl,
        path: rawUrl || res?.path,
        filename: fileName,
      };
    } catch (err) {
      console.warn('[uploadService] Server upload fallback to local URI preview:', err);
      // Fallback: Retain local file URI / Base64 preview
      return {
        success: false,
        uploaded: false,
        url: fileUri,
        filename: fileName,
      };
    }
  },
};
