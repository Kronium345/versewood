import { z } from 'zod';

// AGENTS.md: URLs are HTTPS in production. Development may point at a LAN backend over http.
export const urlPolicy = { allowHttp: typeof __DEV__ !== 'undefined' ? __DEV__ : false };

export const remoteUrl = z.url().refine(
  (value) => value.startsWith('https://') || (urlPolicy.allowHttp && value.startsWith('http://')),
  { message: 'URL must use HTTPS' },
);
