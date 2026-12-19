import { act, renderHook } from '@testing-library/react';
import { App as AntdApp } from 'antd';
import { delay, http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import { useAirspaceMapInteraction } from '@/features/airspace/hooks/useAirspaceMapInteraction';
import { server } from '@/test/mocks/server';

import { createInitialVisibility } from '@/features/airspace/store/airspaceFilterStore';
import type { AirspaceRenderMode } from '@/features/airspace/store/airspaceRenderModeStore';

// 강조 폴리곤이 쓰는 selectedZone.geometry가 클릭 흐름의 경계 상황에서 어떻게 변하는지 확인한다(#116 03).
const WFS_URL = 'https://server-eosin-five-92.vercel.app/api/vworld-api/wfs';

const wrapper = ({ children }: { children: ReactNode }) => <AntdApp>{children}</AntdApp>;
const setup = (renderMode: AirspaceRenderMode, visibility = createInitialVisibility()) =>
  renderHook(
    (props: { renderMode: AirspaceRenderMode; visibility: Record<string, boolean> }) =>
      useAirspaceMapInteraction(props),
    { initialProps: { renderMode, visibility }, wrapper },
  );

const squareAround = (center: number) => [
  [
    [
      [center - 5, center - 5],
      [center + 5, center - 5],
      [center + 5, center + 5],
      [center - 5, center + 5],
      [center - 5, center - 5],
    ],
  ],
];
const hitAround = (center: number, delayMs = 0) =>
  http.get(WFS_URL, async () => {
    if (delayMs > 0) {
      await delay(delayMs);
    }
    return HttpResponse.json({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {},
          geometry: { type: 'MultiPolygon', coordinates: squareAround(center) },
        },
      ],
    });
  });
const emptyResponse = http.get(WFS_URL, () =>
  HttpResponse.json({ type: 'FeatureCollection', features: [] }),
);

describe('selectedZone.geometry 경계 상황 (#116)', () => {
  it.each(['polygon', 'wms'] as const)(
    '%s 모드에서 클릭이 확정되면 클릭 지점을 포함한 구역의 지오메트리가 실린다',
    async (mode) => {
      server.use(hitAround(5));
      const { result } = setup(mode);

      await act(() => result.current.handlePointClick({ lat: 5, lng: 5 }));

      expect(result.current.selectedZone?.geometry).toEqual(squareAround(5));
    },
  );

  it('범례에서 숨긴 구역도 안내와 함께 지오메트리를 유지해 강조된다', async () => {
    server.use(hitAround(5));
    const { result, rerender } = setup('polygon');
    await act(() => result.current.handlePointClick({ lat: 5, lng: 5 }));

    rerender({
      renderMode: 'polygon',
      visibility: { ...createInitialVisibility(), lt_c_aisprhc: false },
    });

    expect(result.current.isSelectedZoneHidden).toBe(true);
    expect(result.current.selectedZone?.geometry).toEqual(squareAround(5));
  });

  it('구역 확정 전 대기 카드에는 지오메트리가 없어 이전 강조가 바로 사라진다', async () => {
    server.use(hitAround(5));
    const { result } = setup('wms');
    await act(() => result.current.handlePointClick({ lat: 5, lng: 5 }));
    expect(result.current.selectedZone?.geometry).toBeDefined();

    server.use(hitAround(50, 60));
    let click: Promise<void> = Promise.resolve();
    act(() => {
      click = result.current.handlePointClick({ lat: 50, lng: 50 });
    });

    expect(result.current.selectedZone?.isPending).toBe(true);
    expect(result.current.selectedZone?.geometry).toBeUndefined();

    await act(() => click);

    expect(result.current.selectedZone?.geometry).toEqual(squareAround(50));
  });

  it('구역이 없는 지점이면 지오메트리가 없다', async () => {
    server.use(emptyResponse);
    const { result } = setup('polygon');

    await act(() => result.current.handlePointClick({ lat: 5, lng: 5 }));

    expect(result.current.selectedZone?.geometry).toBeUndefined();
  });

  it('카드를 닫으면 강조도 사라진다', async () => {
    server.use(hitAround(5));
    const { result } = setup('polygon');
    await act(() => result.current.handlePointClick({ lat: 5, lng: 5 }));

    act(() => result.current.clearZone());

    expect(result.current.selectedZone).toBeNull();
  });

  it('표시 방식을 바꾸면 강조도 사라진다', async () => {
    server.use(hitAround(5));
    const { result, rerender } = setup('polygon');
    await act(() => result.current.handlePointClick({ lat: 5, lng: 5 }));

    rerender({ renderMode: 'wms', visibility: createInitialVisibility() });

    expect(result.current.selectedZone).toBeNull();
  });

  it('연속 클릭에서 늦게 도착한 이전 응답의 지오메트리는 반영하지 않는다', async () => {
    server.use(hitAround(5, 120));
    const { result } = setup('wms');
    let first: Promise<void> = Promise.resolve();
    act(() => {
      first = result.current.handlePointClick({ lat: 5, lng: 5 });
    });

    server.use(hitAround(50));
    await act(() => result.current.handlePointClick({ lat: 50, lng: 50 }));
    await act(() => first);

    expect(result.current.selectedZone?.geometry).toEqual(squareAround(50));
  });
});
