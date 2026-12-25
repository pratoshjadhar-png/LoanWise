import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { LandingPage } from '../src/pages/LandingPage';
import { NavBar } from '../src/components/ui/NavBar';
import { AppProvider } from '../src/store/appStore';

describe('offer-first homepage journey', () => {
  it('makes X-Ray the primary path and labels the comparison as fictional', () => {
    const html = renderToStaticMarkup(
      <AppProvider>
        <MemoryRouter>
          <NavBar />
          <LandingPage />
        </MemoryRouter>
      </AppProvider>,
    );

    expect(html).toContain('Bring us the offer you already have');
    expect(html).toContain('Inspect my offer');
    expect(html).toContain('Inspect offer');
    expect(html).toContain('DOCUMENT-LED LOAN CHECK');
    expect(html).toContain('FICTIONAL SAMPLE');
    expect(html).not.toContain('RBI REPO 6.00%');
    expect((html.match(/href="\/xray"/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
});
