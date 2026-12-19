import { App as AntdApp } from 'antd';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MapView } from '@/features/map/components/MapView';
import { useCurrentCenter } from '@/features/map/hooks/useCurrentCenter';
import { useAirspaceMapInteraction } from '@/features/airspace/hooks/useAirspaceMapInteraction';
import { installKakaoMapsMock, uninstallKakaoMapsMock } from '@/test/mocks/kakaoMaps';

import type { SelectedZone } from '@/features/airspace/types';

vi.mock('react-kakao-maps-sdk', () => ({
  useKakaoLoader: () => [false, undefined],
  Map: ({ children }: { children?: React.ReactNode }) => <div data-testid="map">{children}</div>,
  MapMarker: () => null,
}));
vi.mock('@/features/map/hooks/useCurrentCenter');
vi.mock('@/features/airspace/hooks/useAirspaceMapInteraction');
vi.mock('@/features/airspace/queries/useAirspaceZoneQueries', () => ({
  useAirspaceZoneQueries: () => ({ results: [], refreshStaleZones: vi.fn() }),
}));
vi.mock('@/features/airspace/components/AirspacePolygonLayer', () => ({
  AirspacePolygonLayer: () => null,
}));
vi.mock('@/features/airspace/components/AirspaceZoneOverlay', () => ({
  AirspaceZoneOverlay: () => null,
}));
vi.mock('@/features/airspace/components/AirspaceLegend', () => ({ AirspaceLegend: () => null }));
vi.mock('@/features/airspace/components/AirspaceFilterPanel', () => ({
  AirspaceFilterPanel: () => null,
}));
vi.mock('@/features/map/components/AddressSearch', () => ({ AddressSearch: () => null }));
vi.mock('@/features/airspace/components/ZoneHighlightPolygon', () => ({
  ZoneHighlightPolygon: ({ zoneType }: { zoneType: string }) => (
    <div data-testid="zone-highlight" data-zone-type={zoneType} />
  ),
}));

const GEOMETRY = [
  [
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
    ],
  ],
];

const mockSelectedZone = (selectedZone: SelectedZone | null) => {
  vi.mocked(useAirspaceMapInteraction).mockReturnValue({
    visibleZoneTypes: new Set<string>(),
    selectedZone,
    isSelectedZoneHidden: false,
    clearZone: vi.fn(),
    handlePointClick: vi.fn(),
  });
};

const renderMapView = () =>
  render(
    <AntdApp>
      <MapView />
    </AntdApp>,
  );

describe('MapView 판정 구역 강조 연결 (#116)', () => {
  beforeEach(() => {
    installKakaoMapsMock();
    vi.mocked(useCurrentCenter).mockReturnValue({
      position: { lat: 37.3, lng: 127.1 },
      hasLocation: true,
      hasResolvedInitial: true,
      refetchLocation: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
    uninstallKakaoMapsMock();
  });

  it('판정된 구역의 지오메트리가 있으면 강조 폴리곤을 그린다', () => {
    mockSelectedZone({
      position: { lat: 37, lng: 127 },
      zoneType: '비행금지구역',
      geometry: GEOMETRY,
    });

    renderMapView();

    expect(screen.getByTestId('zone-highlight')).toHaveAttribute('data-zone-type', '비행금지구역');
  });

  it.each([
    ['선택이 없으면', null],
    [
      '구역 확정 전 대기 카드면',
      { position: { lat: 37, lng: 127 }, zoneType: null, isPending: true },
    ],
    ['구역이 없는 지점이면', { position: { lat: 37, lng: 127 }, zoneType: null }],
  ] as const)('%s 강조하지 않는다', (_name, selectedZone) => {
    mockSelectedZone(selectedZone as SelectedZone | null);

    renderMapView();

    expect(screen.queryByTestId('zone-highlight')).toBeNull();
  });
});
