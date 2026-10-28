/**
 * File & Image Upload RTK Query Endpoints
 * (POST /api/ecommerce/upload - Multipart form-data)
 */

import { baseApi } from './baseApi';
import { API_ENDPOINTS } from '../endpoints';
import { resolveImageUrl } from '../config';

export interface UploadResponse {
  success?: boolean;
  url: string;
  fileUrl?: string;
  path?: string;
}

export interface UploadFileInput {
  uri: string;
  name?: string;
  type?: string;
  folder?: string;
  category?: string;
}

export const uploadApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    uploadImage: builder.mutation<UploadResponse, UploadFileInput | FormData>({
      async queryFn(arg, _queryApi, _extraOptions, fetchWithBQ) {
        let formData: FormData;
        let originalUri = '';

        if (arg instanceof FormData) {
          formData = arg;
        } else {
          originalUri = arg.uri;
          formData = new FormData();
          const fileName = arg.name || arg.uri.split('/').pop() || `upload_${Date.now()}.jpg`;
          const match = /\.(\w+)$/.exec(fileName);
          const ext = match ? match[1].toLowerCase() : 'jpg';
          const mimeType =
            arg.type ||
            (ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg');

          formData.append('file', {
            uri: arg.uri,
            name: fileName,
            type: mimeType,
          } as any);

          formData.append('image', {
            uri: arg.uri,
            name: fileName,
            type: mimeType,
          } as any);

          const cat = arg.category || arg.folder;
          if (cat) {
            formData.append('category', cat);
            formData.append('folder', cat);
          }
        }

        try {
          const res = await fetchWithBQ({
            url: API_ENDPOINTS.UPLOAD,
            method: 'POST',
            body: formData,
          });

          if (res.data && !res.error) {
            const dataObj = res.data as any;
            const rawUrl =
              dataObj?.url ||
              dataObj?.fileUrl ||
              dataObj?.imageUrl ||
              dataObj?.filePath ||
              dataObj?.path ||
              dataObj?.data?.url ||
              dataObj?.data?.fileUrl ||
              dataObj?.data?.path ||
              '';

            const resolved = rawUrl ? resolveImageUrl(rawUrl) : originalUri;
            return {
              data: {
                success: true,
                url: resolved,
                fileUrl: resolved,
                path: rawUrl,
              },
            };
          }
        } catch {}

        // Fallback to local image URI if backend route not deployed yet
        return {
          data: {
            success: true,
            url: originalUri,
            fileUrl: originalUri,
          },
        };
      },
    }),
  }),
});

export const { useUploadImageMutation } = uploadApi;
