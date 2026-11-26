/* eslint-disable no-script-url -- Deliberately unsafe inputs exercise rejection. */
import { assertAllowedResponseOrigin, parseAllowedHosts, resolveAllowedUrl, sanitizeHtml } from './htmlSource';

const site = 'https://tenant.sharepoint.com/sites/menu';

describe('content source boundary', () => {
  it('resolves site paths and explicitly allowed HTTPS origins', () => {
    expect(resolveAllowedUrl('/SiteAssets/menu.html', site, '')).toBe('https://tenant.sharepoint.com/SiteAssets/menu.html');
    expect(resolveAllowedUrl('https://cdn.example.com/menu', site, 'cdn.example.com')).toBe('https://cdn.example.com/menu');
  });

  it.each(['http://cdn.example.com', 'https://user:pass@cdn.example.com', 'cdn.example.com/path',
    'cdn.example.com?key=secret', 'cdn.example.com#hash', 'https:////cdn.example.com',
    'cdn.example.com\\path', 'cdn.exam\nple.com', '//cdn.example.com'])('rejects malformed allow-list entry %s', entry => {
    expect(parseAllowedHosts(entry)).toEqual([]);
  });

  it.each(['https://user:pass@tenant.sharepoint.com/menu', 'https:////tenant.sharepoint.com/menu',
    'https://tenant.sharepoint.com\\menu', 'https://tenant.share\npoint.com/menu', 'https:', 'https:/',
    'javascript:alert(1)', 'data:text/html,test', '//evil.example/menu', 'http://tenant.sharepoint.com/menu'])
  ('rejects unsafe or ambiguous source %s', path => {
    expect(() => resolveAllowedUrl(path, site, '')).toThrow();
  });

  it.each(['', 'http://cdn.example.com/menu', 'https://user:pass@tenant.sharepoint.com/menu', 'https://evil.example/menu'])
  ('rejects unverified response URL %s', url => {
    expect(() => assertAllowedResponseOrigin(url, site, 'http://cdn.example.com')).toThrow();
  });

  it('does not echo a malformed URL containing a secret', () => {
    expect(() => resolveAllowedUrl('https://[invalid/?token=secret', site, '')).toThrow('The HTML file URL is not valid.');
  });
});

describe('HTML sanitization', () => {
  it('preserves leading styles, menu markup, inline styles and siblings', () => {
    expect(sanitizeHtml('<style>.menu { color:red }</style><nav class="menu" style="color:red">Menu</nav>')).toContain('<style>');
    expect(sanitizeHtml('</div><p>Sibling</p>')).toContain('<p>Sibling</p>');
  });

  it('removes executable markup and legacy script-bearing CSS', () => {
    const clean = sanitizeHtml('<script>alert(1)</script><iframe src="https://evil.example"></iframe><img src="/image" onerror="alert(1)"><a href="javascript:alert(1)">link</a><p style="width:expression(alert(1))">text</p>');
    expect(clean).not.toMatch(/script|iframe|onerror|expression/);
    expect(clean).toContain('<img src="/image">');
  });
});
