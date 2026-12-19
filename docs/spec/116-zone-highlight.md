# 스펙: 판정 구역 지오메트리 전달 (#116 01, #126)

## 배경/목적

안내 구역 폴리곤 강조(#116)를 위해, 클릭 지점 조회가 이미 받는 `feature.geometry`를 버리지 않고 판정된 최상위 구역의 지오메트리를 `SelectedZone`까지 전달한다. 폴리곤 데이터는 폴리곤 모드에서만 받아오므로 캐시 대신 클릭 조회 응답을 쓴다. 이 서브태스크는 화면 변화가 없다(렌더는 02).

## 입력

- `findZonesAtPoint(point, typenames, { signal, onProgress })`: 클릭 좌표, 우선순위 순 typename 목록, 취소 신호, 진행 콜백.
- 각 typename의 WFS 응답(`VWorldFeatureCollection`): 클릭 지점 주변 BBOX에 걸린 feature들.

## 기대 동작

- [ ] 반환값에 `geometry`(MultiPolygon 좌표 `number[][][][]`)를 추가한다. 최상위(우선순위가 가장 높은) 구역에서 클릭 지점을 **포함하는** feature의 좌표다.
- [ ] 한 종류에 feature가 여러 개여도(BBOX에 걸렸지만 지점을 포함하지 않는 것 포함) 지점을 포함하는 feature의 좌표를 쓴다.
- [ ] `onProgress(zones, geometry)`: 최상위 구역이 확정되는 첫 호출부터 그 지오메트리를 넘기고, 이후 겹침이 추가되어도 같은 최상위 지오메트리를 넘긴다.
- [ ] `useZoneClick`이 `selectZone`에 `geometry`를 실어 보낸다(먼저 열리는 카드와 최종 결과 모두).
- [ ] `SelectedZone`에 선택적 `geometry` 필드를 추가한다.
- [ ] 기존 판정 결과(zones 순서, 겹침 목록, hasFailure)는 그대로다.

## 엣지케이스

- [ ] 구역이 없는 지점: `geometry`가 없다(`undefined`), 카드는 기존대로 열린다.
- [ ] 최상위 조회가 실패하고 하위 구역만 찾은 경우: 확정된 최상위(찾은 것 중 첫 번째)의 지오메트리를 쓴다.
- [ ] 취소/최신이 아닌 요청: 기존대로 결과를 쓰지 않는다(지오메트리도 반영하지 않는다).
- [ ] `typenames`가 비어 있으면 `geometry`가 없다.

## 범위 밖

- 강조 폴리곤 렌더와 해제(02), 숨긴 구역·대기 카드·성능 확인(03).

## 관련 이슈

#116, #126
