// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from '../src/App';
import { areaLabel, canonicalArea, hasPoint, safeLink } from '../src/api';

const listing = {
  source_url:'https://example.org/listing/1', area:'Bole', property_type:'apartment',
  bedrooms:2, bathrooms:1, price_amount:25000, currency:'ETB', photo_url:null
};
const other = { ...listing, source_url:'https://example.org/listing/2', area:'Ayat', property_type:'house', price_amount:40000 };
beforeEach(() => {
  localStorage.clear(); sessionStorage.clear();
  window.location.hash = '#/home';
  window.scrollTo = vi.fn();
  window.matchMedia = vi.fn().mockReturnValue({ matches:true, addEventListener:vi.fn(), removeEventListener:vi.fn() });
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({
    ok:true, json:async () => ({ listings:[listing,other], areas:[], sources:[] })
  })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
function guest() { sessionStorage.setItem('mb-guest','yes'); render(<App/>); }

describe('rental frontend', () => {
  it('shows live group counts and all original links on a property', async () => {
    const grouped = {...listing, advert_count:2, adverts:[
      {source_url:listing.source_url,source:'Source A',price_amount:25000,currency:'ETB'},
      {source_url:other.source_url,source:'Source B',price_amount:26000,currency:'ETB'}
    ]};
    vi.stubGlobal('fetch',vi.fn(async (url:string) => ({ok:true,json:async () =>
      url.endsWith('stats') ? {collected:3,advert_links:2,properties:1,comparable_properties:1,example:null}
        : {listings:[grouped]}})));
    guest();
    await screen.findByText('Estimated property groups');
    await screen.findByText('2 similar adverts');
    fireEvent.click(screen.getByRole('button',{name:/Open property details/}));
    await screen.findByRole('heading',{name:'Similar adverts'});
    expect(screen.getByRole('link',{name:/Source A/}).getAttribute('href')).toBe(listing.source_url);
    expect(screen.getByRole('link',{name:/Source B/}).getAttribute('href')).toBe(other.source_url);
  });
  it('opens authentication from the entrance and carries the temporary preference into guest browsing', async () => {
    render(<App/>);
    fireEvent.click(screen.getAllByRole('button',{name:'House'})[0]);
    await screen.findByRole('button',{name:/Continue without an account/});
    fireEvent.click(screen.getByRole('button',{name:/Continue without an account/}));
    await screen.findByText('Rental listings');
    await screen.findByText(/^1 results/);
    expect(screen.getByLabelText('Property type')).toHaveProperty('value','house');
  });
  it('filters, opens details, saves a property and keeps its source link separate', async () => {
    guest();
    await screen.findByText(/^2 results/);
    fireEvent.change(screen.getByPlaceholderText('Enter an area, such as Bole'), {target:{value:'Bole'}});
    fireEvent.change(screen.getByLabelText('Min price (ETB)'), {target:{value:'20000'}});
    fireEvent.click(screen.getByRole('button',{name:'Apply filters'}));
    await screen.findByText(/^1 results/);
    const source = screen.getByRole('link',{name:'View info'});
    expect(source.getAttribute('href')).toBe(listing.source_url);
    fireEvent.click(screen.getByRole('button',{name:/Open property details/}));
    await screen.findByRole('heading',{name:'2 Bedrooms · Apartment · Bole'});
    fireEvent.click(screen.getByRole('button',{name:'Save property'}));
    expect(JSON.parse(localStorage.getItem('mb-favorites') || '[]')).toContain(listing.source_url);
    fireEvent.click(screen.getByText('Account'));
    fireEvent.click(screen.getByRole('button',{name:'Favorites'}));
    await screen.findByRole('heading',{name:'Saved properties'});
    expect(screen.getByRole('link',{name:'View info'}).getAttribute('href')).toBe(listing.source_url);
  });
  it('persists language and theme choices', async () => {
    guest();
    fireEvent.click(screen.getByRole('button',{name:'Theme'}));
    expect(document.documentElement.dataset.theme).toBe('dark');
    fireEvent.click(screen.getByRole('button',{name:'Language'}));
    await screen.findByText('የሚስማማዎትን ቤት');
    expect(localStorage.getItem('mb-lang')).toBe('am');
    expect(localStorage.getItem('mb-theme')).toBe('dark');
  });
  it('validates registration and reports missing account services honestly', async () => {
    window.location.hash = '#/register'; render(<App/>);
    fireEvent.change(screen.getByLabelText('Full name'), {target:{value:'Test User'}});
    fireEvent.change(screen.getByLabelText('Email'), {target:{value:'test@example.org'}});
    fireEvent.change(screen.getByLabelText('Password'), {target:{value:'longpassword'}});
    fireEvent.change(screen.getByLabelText('Confirm password'), {target:{value:'different'}});
    fireEvent.click(screen.getAllByRole('button',{name:'Create account'}).at(-1)!);
    await screen.findByText('Passwords do not match.');
    fireEvent.change(screen.getByLabelText('Confirm password'), {target:{value:'longpassword'}});
    fireEvent.click(screen.getAllByRole('button',{name:'Create account'}).at(-1)!);
    await screen.findByText(/Account access is not connected yet/);
  });
  it('shows a recoverable error when the listing service fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    guest();
    await screen.findByText('We couldn’t load listings. Please try again.');
    expect(screen.getByRole('button',{name:'Try again'})).toBeTruthy();
  });
  it('changes the property type and resets search filters from the homepage', async () => {
    guest(); await screen.findByText(/^2 results/);
    fireEvent.change(screen.getByLabelText('Property type'),{target:{value:'house'}});
    fireEvent.click(screen.getByRole('button',{name:'Apply filters'}));
    await screen.findByText(/^1 results/);
    expect(screen.getByRole('button',{name:/Open property details: 2 Bedrooms · House/})).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'Reset'}));
    await screen.findByText(/^2 results/);
  });
  it('requests a rent comparison and displays the returned evidence', async () => {
    const fetchMock = vi.fn(async (url: string) => ({
      ok:true, json:async () => url.includes('benchmarks?')
        ? {status:'ok',median:30000,p25:25000,p75:35000,count:8,classification:'within',
          examples:[{source_url:listing.source_url,price_amount:25000,currency:'ETB',source_code:'source'}]}
        : {listings:[listing,other]}
    }));
    vi.stubGlobal('fetch',fetchMock);
    guest(); fireEvent.click(within(screen.getByRole('navigation',{name:'Menu'})).getByRole('button',{name:'Rent checker'}));
    await screen.findByRole('button',{name:'Live data'});
    fireEvent.click(screen.getByRole('button',{name:'Live data'}));
    await screen.findByRole('heading',{name:'Rent checker'});
    fireEvent.change(screen.getByLabelText('Location'),{target:{value:'Bole'}});
    fireEvent.change(screen.getByLabelText('Asking price (ETB)'),{target:{value:'30000'}});
    fireEvent.click(screen.getByRole('button',{name:'Check rent'}));
    await screen.findByRole('heading',{name:'Within typical range'});
    expect(screen.getByRole('link',{name:/25,000 ETB/}).getAttribute('href')).toBe(listing.source_url);
    expect(fetchMock.mock.calls.some(([url]) => url.includes('asking_price=30000'))).toBe(true);
  });
  it('opens separate policy pages and source information', async () => {
    guest(); await screen.findByText(/^2 results/);
    fireEvent.click(screen.getByRole('button',{name:'Privacy Policy'}));
    await screen.findByRole('heading',{name:'Privacy Policy'});
    fireEvent.click(screen.getByRole('button',{name:'Cookie Policy'}));
    await screen.findByRole('heading',{name:'Cookie Policy'});
    fireEvent.click(screen.getByText('Market'));
    fireEvent.click(screen.getByRole('button',{name:'Data sources'}));
    await screen.findByRole('heading',{name:'Data sources'});
  });
  it.each([
    ['checker','Is this monthly rent within the typical range?'],
    ['dashboard','Addis Ababa Rental Market Overview'],
    ['areas','Areas & Rent Trends'],
    ['sources','Sources & Data Coverage']
  ])('restores the original %s screen', async (route,heading) => {
    window.location.hash = '#/' + route; guest();
    expect(screen.getByRole('button',{name:'Live data'}).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button',{name:'Example data'}));
    await screen.findByRole('heading',{name:heading});
    fireEvent.click(screen.getByRole('button',{name:'Live data'}));
    expect(screen.getByRole('button',{name:'Live data'}).getAttribute('aria-pressed')).toBe('true');
  });
  it('only uses supplied coordinates and translates known area names', () => {
    expect(hasPoint(listing)).toBe(false);
    expect(hasPoint({...listing,latitude:9,longitude:38})).toBe(true);
    expect(safeLink(listing.source_url)).toBe(listing.source_url);
    expect(canonicalArea('ቦሌ')).toBe('Bole');
    expect(areaLabel('Bole','am')).toBe('ቦሌ');
  });
});
