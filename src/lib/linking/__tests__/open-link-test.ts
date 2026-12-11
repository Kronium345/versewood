import { redirectSystemPath } from '../open-link';

describe('redirectSystemPath (plan 05)', () => {
  const go = (path: string) => redirectSystemPath({ path, initial: true });

  test('sends the app link and versewood://open to Home', () => {
    expect(go('https://versewood.expo.app/open')).toBe('/');
    expect(go('https://versewood.expo.app/open/anything?x=1')).toBe('/');
    expect(go('/open')).toBe('/');
    expect(go('versewood://open')).toBe('/');
  });

  test('leaves every other link alone', () => {
    expect(go('/support')).toBe('/support');
    expect(go('/delete-account')).toBe('/delete-account');
    expect(go('versewood://story/peace-in-the-storm')).toBe('versewood://story/peace-in-the-storm');
    expect(go('/opener')).toBe('/opener');
  });
});
