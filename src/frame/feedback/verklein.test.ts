// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { verklein } from './verklein';

function stub(
  breedte: number,
  hoogte: number,
  uitvoer: (type: string, kwaliteit?: number) => string
) {
  vi.stubGlobal(
    'createImageBitmap',
    vi.fn(() => Promise.resolve({ width: breedte, height: hoogte, close: vi.fn() }))
  );
  const tekenen = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage: tekenen,
  } as unknown as CanvasRenderingContext2D);
  const toDataURL = vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(function (
    this: HTMLCanvasElement,
    type?: string,
    kwaliteit?: number
  ) {
    return uitvoer(type ?? 'image/png', kwaliteit);
  });
  return { tekenen, toDataURL };
}

const klein = (type: string) => `data:${type};base64,QUJD`;
const groot = (type: string) => `data:${type};base64,${'A'.repeat(2_800_001)}`;

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('verklein', () => {
  it('draws a wide PNG at 1600 px and keeps it a PNG', async () => {
    const { tekenen } = stub(3200, 1000, klein);
    const bestand = new File(['x'], 'foto.png', { type: 'image/png' });

    const resultaat = await verklein(bestand);

    expect(tekenen).toHaveBeenCalledWith(expect.anything(), 0, 0, 1600, 500);
    expect(resultaat).toEqual({
      bestandsnaam: 'foto.png',
      mediatype: 'image/png',
      inhoud: 'QUJD',
      voorbeeld: klein('image/png'),
    });
  });

  it('does not enlarge a small image', async () => {
    const { tekenen } = stub(400, 300, klein);
    await verklein(new File(['x'], 'a.png', { type: 'image/png' }));
    expect(tekenen).toHaveBeenCalledWith(expect.anything(), 0, 0, 400, 300);
  });

  it('turns a WEBP into a JPEG at 0.85', async () => {
    const { toDataURL } = stub(800, 600, klein);

    const resultaat = await verklein(new File(['x'], 'a.webp', { type: 'image/webp' }));

    expect(resultaat.mediatype).toBe('image/jpeg');
    expect(toDataURL).toHaveBeenCalledWith('image/jpeg', 0.85);
  });

  it('retries an oversized PNG as JPEG, then at half size', async () => {
    const { tekenen, toDataURL } = stub(2000, 1000, (type, kwaliteit) => {
      // Too big until the image is drawn at half size.
      const halveGrootte = tekenen.mock.calls.at(-1)?.[3] === 800;
      return type === 'image/jpeg' && halveGrootte && kwaliteit === 0.85
        ? klein(type)
        : groot(type);
    });

    const resultaat = await verklein(new File(['x'], 'a.png', { type: 'image/png' }));

    expect(toDataURL.mock.calls.map(([type]) => type)).toEqual([
      'image/png',
      'image/jpeg',
      'image/jpeg',
    ]);
    expect(tekenen.mock.calls.map((c: unknown[]) => c[3] as number)).toEqual([1600, 1600, 800]);
    expect(resultaat.mediatype).toBe('image/jpeg');
    expect(resultaat.inhoud).toBe('QUJD');
  });

  it('rejects a file that is not an image', async () => {
    stub(10, 10, klein);
    await expect(verklein(new File(['x'], 'a.txt', { type: 'text/plain' }))).rejects.toThrow(
      'geen-afbeelding'
    );
  });
});
