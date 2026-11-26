jest.mock('@microsoft/sp-core-library', () => ({ Version: { parse: jest.fn() } }));
jest.mock('@microsoft/sp-property-pane', () => ({ PropertyPaneTextField: jest.fn() }));
jest.mock('PolMenuWebPartStrings', () => ({}), { virtual: true });
jest.mock('@microsoft/sp-webpart-base', () => ({
  BaseClientSideWebPart: class {
    public domElement = document.createElement('div');
    public properties = { htmlFilePath: '/menu', title: '', allowedHosts: '' };
    public context = { pageContext: { web: { absoluteUrl: 'https://tenant.sharepoint.com' } } };
  }
}));

import { act } from 'react';
import PolMenuWebPart from './PolMenuWebPart';

class TestWebPart extends PolMenuWebPart {
  public disposeForTest(): void { this.onDispose(); }
}

it('reuses its React root on render and disposes pending work before a fresh mount', async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const fetchMock = jest.fn().mockReturnValue(new Promise(() => { /* remains pending */ }));
  globalThis.fetch = fetchMock;
  const part = new TestWebPart();
  try {
    await act(async () => { part.render(); });
    await act(async () => { part.render(); });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const signal: AbortSignal = fetchMock.mock.calls[0][1].signal;
    act(() => part.disposeForTest());
    expect(signal.aborted).toBe(true);
    await act(async () => { part.render(); });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  } finally {
    act(() => part.disposeForTest());
  }
});
