import { BadRequestException } from '@nestjs/common';
import { normalizeFacebookPostUrl } from './facebook-url.util';

describe('normalizeFacebookPostUrl', () => {
  it('normalizes mobile/web/desktop Facebook post URLs to identical canonical URL and strips tracking params', () => {
    const mobile = normalizeFacebookPostUrl(
      'https://m.facebook.com/saigonpurrs/posts/123456789?fbclid=IwAR999&utm_source=share#top',
    );
    const desktop = normalizeFacebookPostUrl(
      'https://www.facebook.com/saigonpurrs/posts/123456789/?mibextid=WC7FNe',
    );
    expect(mobile.normalizedUrl).toBe('https://www.facebook.com/saigonpurrs/posts/123456789');
    expect(desktop.normalizedUrl).toBe(mobile.normalizedUrl);
  });

  it('preserves story_fbid and id for permalink.php / story.php in deterministic order', () => {
    const res = normalizeFacebookPostUrl(
      'https://web.facebook.com/permalink.php?id=1000888&story_fbid=pfbid02abc&fbclid=xyz',
    );
    expect(res.normalizedUrl).toBe(
      'https://www.facebook.com/permalink.php?id=1000888&story_fbid=pfbid02abc',
    );
  });

  it('accepts share, reel, and fb.watch URLs', () => {
    expect(normalizeFacebookPostUrl('https://facebook.com/share/p/19XyZAbc/').normalizedUrl).toBe(
      'https://www.facebook.com/share/p/19XyZAbc',
    );
    expect(normalizeFacebookPostUrl('https://fb.watch/v9AbCd12/?fbclid=111').normalizedUrl).toBe(
      'https://fb.watch/v9AbCd12',
    );
  });

  it('rejects non-HTTPS, spoofed hostnames, userinfo, custom ports, and bare profile URLs', () => {
    const invalidInputs = [
      'http://www.facebook.com/saigonpurrs/posts/123',
      'javascript:alert(1)',
      'https://facebook.com.evil.example/saigonpurrs/posts/123',
      'https://evilfacebook.com/saigonpurrs/posts/123',
      'https://user:pass@www.facebook.com/saigonpurrs/posts/123',
      'https://www.facebook.com:8443/saigonpurrs/posts/123',
      'https://www.facebook.com/',
      'https://www.facebook.com/saigonpurrs',
      'https://www.facebook.com/permalink.php?story_fbid=onlyone',
    ];

    for (const bad of invalidInputs) {
      expect(() => normalizeFacebookPostUrl(bad)).toThrow(BadRequestException);
    }
  });
});
