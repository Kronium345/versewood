import { DEV_API_URL, FIXTURES, PROD_API_URL, resolveApiUrl, type ApiUrlInput } from '../config';

const base: ApiUrlInput = { envUrl: undefined, dev: true, platform: 'ios', isDevice: true, hostUri: '192.168.1.20:8081' };

test('release builds use the Render URL by default and never rewrite', () => {
  expect(resolveApiUrl({ ...base, dev: false })).toBe(PROD_API_URL);
  expect(resolveApiUrl({ ...base, dev: false, envUrl: 'https://api.example.org/' })).toBe('https://api.example.org');
});

test('development defaults to the local backend', () => {
  expect(resolveApiUrl({ ...base, platform: 'web' })).toBe(DEV_API_URL);
});

test('a phone reaches the PC through the LAN IP Metro is served from', () => {
  expect(resolveApiUrl({ ...base, envUrl: 'http://localhost:3000' })).toBe('http://192.168.1.20:3000');
  expect(resolveApiUrl({ ...base, platform: 'android', envUrl: 'http://127.0.0.1:3000' })).toBe('http://192.168.1.20:3000');
});

test('the Android emulator uses 10.0.2.2', () => {
  expect(resolveApiUrl({ ...base, platform: 'android', isDevice: false })).toBe('http://10.0.2.2:3000');
});

test('a dev build can point at Render without being rewritten', () => {
  expect(resolveApiUrl({ ...base, envUrl: PROD_API_URL })).toBe(PROD_API_URL);
});

test('`fixtures` selects the sample adapter', () => {
  expect(resolveApiUrl({ ...base, envUrl: 'fixtures' })).toBe(FIXTURES);
});

test('without a Metro host, localhost is left as is', () => {
  expect(resolveApiUrl({ ...base, hostUri: null })).toBe(DEV_API_URL);
});
