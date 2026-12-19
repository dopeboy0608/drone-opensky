import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ZoneHighlightPolygon } from '@/features/airspace/components/ZoneHighlightPolygon';

import { AIRSPACE_ZONE_CONFIGS, LAYER_STACK_ORDER } from '@/features/airspace/constants';

interface MockPolygonProps {
  path: { lat: number; lng: number }[][];
  strokeWeight: number;
  strokeOpacity: number;
  strokeColor: string;
  fillOpacity: number;
  zIndex: number;
  onClick: (
    target: unknown,
    event: { latLng: { getLat: () => number; getLng: () => number } },
  ) => void;
}

const polygonProps: MockPolygonProps[] = [];
const lastProps = () => polygonProps[polygonProps.length - 1];

vi.mock('react-kakao-maps-sdk', () => ({
  Polygon: (props: MockPolygonProps) => {
    polygonProps.push(props);
    return (
      <button
        type="button"
        data-testid="highlight-polygon"
        onClick={() =>
          props.onClick(undefined, { latLng: { getLat: () => 37, getLng: () => 127 } })
        }
      />
    );
  },
}));

const square = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
  [0, 0],
];
const hole = [
  [2, 2],
  [4, 2],
  [4, 4],
  [2, 4],
  [2, 2],
];

const colorOf = (level: string) => AIRSPACE_ZONE_CONFIGS.find((c) => c.level === level)?.color;

afterEach(() => {
  cleanup();
  polygonProps.length = 0;
});

describe('ZoneHighlightPolygon', () => {
  it('MultiPolygon의 하위 폴리곤마다 Polygon 하나를 그린다', () => {
    render(
      <ZoneHighlightPolygon
        geometry={[[square], [square, hole]]}
        zoneType="비행금지구역"
        onPointClick={vi.fn()}
      />,
    );

    expect(screen.getAllByTestId('highlight-polygon')).toHaveLength(2);
  });

  it('[lng, lat] 좌표를 {lat, lng}로 바꾸고 홀은 링으로 유지한다', () => {
    render(
      <ZoneHighlightPolygon
        geometry={[[square, hole]]}
        zoneType="비행금지구역"
        onPointClick={vi.fn()}
      />,
    );

    expect(polygonProps[0].path).toEqual([
      [
        { lat: 0, lng: 0 },
        { lat: 0, lng: 10 },
        { lat: 10, lng: 10 },
        { lat: 10, lng: 0 },
        { lat: 0, lng: 0 },
      ],
      [
        { lat: 2, lng: 2 },
        { lat: 2, lng: 4 },
        { lat: 4, lng: 4 },
        { lat: 4, lng: 2 },
        { lat: 2, lng: 2 },
      ],
    ]);
  });

  it('외곽선만 굵게 그리고 채움은 투명하며 모든 구역 폴리곤보다 위에 둔다', () => {
    render(<ZoneHighlightPolygon geometry={[[square]]} zoneType="관제권" onPointClick={vi.fn()} />);

    expect(polygonProps[0]).toMatchObject({ strokeWeight: 4, strokeOpacity: 1, fillOpacity: 0 });
    expect(polygonProps[0].zIndex).toBeGreaterThan(LAYER_STACK_ORDER.length);
  });

  it('구역 레벨 색으로 그리고, 모르는 종류는 제한 레벨 색을 쓴다', () => {
    const { rerender } = render(
      <ZoneHighlightPolygon geometry={[[square]]} zoneType="비행금지구역" onPointClick={vi.fn()} />,
    );
    expect(lastProps().strokeColor).toBe(colorOf('prohibited'));

    rerender(
      <ZoneHighlightPolygon geometry={[[square]]} zoneType="없는구역" onPointClick={vi.fn()} />,
    );
    expect(lastProps().strokeColor).toBe(colorOf('restricted'));
  });

  it('강조 위를 눌러도 클릭 좌표로 같은 조회를 한다', () => {
    const onPointClick = vi.fn();
    render(
      <ZoneHighlightPolygon
        geometry={[[square]]}
        zoneType="비행금지구역"
        onPointClick={onPointClick}
      />,
    );

    fireEvent.click(screen.getByTestId('highlight-polygon'));

    expect(onPointClick).toHaveBeenCalledWith({ lat: 37, lng: 127 });
  });

  it('같은 geometry 참조면 리렌더해도 path 참조를 유지한다', () => {
    const geometry = [[square]];
    const { rerender } = render(
      <ZoneHighlightPolygon geometry={geometry} zoneType="관제권" onPointClick={vi.fn()} />,
    );
    const firstPath = lastProps().path;

    rerender(<ZoneHighlightPolygon geometry={geometry} zoneType="관제권" onPointClick={vi.fn()} />);

    expect(lastProps().path).toBe(firstPath);
  });

  it('빈 좌표면 아무것도 그리지 않는다', () => {
    render(<ZoneHighlightPolygon geometry={[]} zoneType="관제권" onPointClick={vi.fn()} />);

    expect(screen.queryByTestId('highlight-polygon')).toBeNull();
  });
});
