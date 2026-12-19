import { memo, useMemo } from 'react';
import { Polygon } from 'react-kakao-maps-sdk';

import {
  AIRSPACE_ZONE_CONFIGS,
  HIGHLIGHT_Z_INDEX,
  ZONE_LEVEL_BY_LABEL,
} from '@/features/airspace/constants';

interface ZoneHighlightPolygonProps {
  // 판정된 구역의 MultiPolygon 좌표([lng, lat]). 클릭 조회 응답에서 온 것이라 폴리곤 모드가 아니어도 있다.
  geometry: number[][][][];
  zoneType: string;
  onPointClick: (point: { lat: number; lng: number }) => void;
}

const STROKE_WEIGHT = 4;
// 알 수 없는 종류는 제한 레벨 색으로 그린다(색 없이 안 보이는 것보다 낫다).
const FALLBACK_LEVEL = 'restricted';

const toLatLngPaths = (geometry: number[][][][]) =>
  geometry.map((polygon) => polygon.map((ring) => ring.map(([lng, lat]) => ({ lat, lng }))));

// 기존 AirspacePolygon의 스타일을 바꾸면 폴리곤 수만큼 setOptions가 불어 #47의 비용이 되살아난다. 그래서 선택된 구역 하나만
// 따로 위에 얹는다. 채움은 0으로 둔다: 같은 색을 한 번 더 칠하면 아래 폴리곤과 겹쳐 진해져 구역 색이 달라 보인다.
export const ZoneHighlightPolygon = memo(
  ({ geometry, zoneType, onPointClick }: ZoneHighlightPolygonProps) => {
    // Polygon은 path 참조가 바뀌면 setPath를 부르므로 geometry가 바뀔 때만 다시 만든다(#47).
    const paths = useMemo(() => toLatLngPaths(geometry), [geometry]);
    const level = ZONE_LEVEL_BY_LABEL[zoneType] ?? FALLBACK_LEVEL;
    const color = AIRSPACE_ZONE_CONFIGS.find((config) => config.level === level)?.color;

    return (
      <>
        {paths.map((path, index) => (
          <Polygon
            // 하위 폴리곤은 geometry가 바뀌면 통째로 바뀌므로 인덱스 키로 충분하다.
            // biome-ignore lint/suspicious/noArrayIndexKey: 위 이유로 안정적이다.
            key={index}
            path={path}
            strokeWeight={STROKE_WEIGHT}
            strokeColor={color}
            strokeOpacity={1}
            fillColor={color}
            fillOpacity={0}
            zIndex={HIGHLIGHT_Z_INDEX}
            // 강조 위에서 눌러도 지도 클릭과 같은 조회를 한다. 폴리곤이 클릭을 가로채 안내가 멈추는 것을 막는다.
            onClick={(_target, mouseEvent) =>
              onPointClick({ lat: mouseEvent.latLng.getLat(), lng: mouseEvent.latLng.getLng() })
            }
          />
        ))}
      </>
    );
  },
);
