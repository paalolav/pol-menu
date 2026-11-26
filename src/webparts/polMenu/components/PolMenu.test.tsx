import * as React from 'react';
import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import PolMenu from './PolMenu';
import { IPolMenuProps } from './IPolMenuProps';

function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let complete!: (value: T) => void;
  const promise = new Promise<T>(resolve => { complete = resolve; });
  return { promise, resolve: complete };
}

describe('PolMenu lifecycle', () => {
  let container: HTMLDivElement;
  let root: Root;
  const fetchMock = jest.fn();
  const props: IPolMenuProps = {
    htmlFilePath: '/menu.html', title: '', allowedHosts: '', pageOrigin: 'https://tenant.sharepoint.com'
  };

  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true, fetch: fetchMock });
    fetchMock.mockReset();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  async function render(next: IPolMenuProps = props): Promise<void> {
    await act(async () => { root.render(<PolMenu {...next} />); });
  }

  function response(body: string | Promise<string>, url = 'https://tenant.sharepoint.com/menu.html'): object {
    return { ok: true, status: 200, url, text: () => Promise.resolve(body) };
  }

  it('aborts superseded requests and ignores a late body even if fetch ignores cancellation', async () => {
    const oldBody = deferred<string>();
    fetchMock.mockResolvedValueOnce(response(oldBody.promise)).mockResolvedValueOnce(response('<p>New</p>'));
    await render();
    const signal: AbortSignal = fetchMock.mock.calls[0][1].signal;
    await render({ ...props, htmlFilePath: '/new.html' });
    expect(signal.aborted).toBe(true);
    await act(async () => { oldBody.resolve('<p>Stale</p>'); });
    expect(container.textContent).toBe('New');
    expect(fetchMock.mock.calls[0][1].credentials).toBe('same-origin');
  });

  it('removes old content and CSS immediately when its permission is revoked', async () => {
    fetchMock.mockResolvedValueOnce(response('<style>body{color:red}</style><p>External</p>', 'https://cdn.example.com/menu'));
    await render({ ...props, htmlFilePath: 'https://cdn.example.com/menu', allowedHosts: 'cdn.example.com' });
    expect(container.querySelector('style')).not.toBeNull();
    fetchMock.mockReturnValueOnce(new Promise(() => { /* request stays pending */ }));
    await render();
    expect(container.querySelector('style')).toBeNull();
    expect(container.textContent).not.toContain('External');
  });

  it('aborts on unmount and does not update an unmounted instance', async () => {
    const body = deferred<string>();
    fetchMock.mockResolvedValueOnce(response(body.promise));
    await render();
    const signal: AbortSignal = fetchMock.mock.calls[0][1].signal;
    act(() => root.unmount());
    expect(signal.aborted).toBe(true);
    await act(async () => { body.resolve('<p>Late</p>'); });
    expect(container.textContent).toBe('');
    root = createRoot(container);
  });

  it('does not refetch on title-only updates; clears on empty source', async () => {
    fetchMock.mockResolvedValue(response('<p>Menu</p>'));
    await render();
    await render({ ...props, title: 'Heading' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await render({ ...props, htmlFilePath: '' });
    expect(container.textContent).toBe('');
  });

  it('shows HTTP errors without rendering the error page', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 404 });
    await render();
    expect(container.textContent).toContain('HTTP 404');
  });

  it('rejects off-list redirects before reading their body', async () => {
    const text = jest.fn();
    fetchMock.mockResolvedValue({ ok: true, url: 'https://evil.example/menu', text });
    await render();
    expect(text).not.toHaveBeenCalled();
    expect(container.textContent).toContain('not an allowed source');
  });
});
