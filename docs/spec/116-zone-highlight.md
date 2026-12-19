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

---

# 스펙: 강조 폴리곤 렌더와 해제 (#116 02, #127)

## 배경/목적

01이 `SelectedZone.geometry`에 실어 둔 최상위 구역 지오메트리를 폴리곤/WMS 두 모드에서 같은 강조 폴리곤으로 그린다. 기존 `AirspacePolygon`은 건드리지 않고(#47), 선택될 때만 강조용 폴리곤을 마운트한다.

## 입력

- `ZoneHighlightPolygon` props: `geometry`(MultiPolygon 좌표 `[lng, lat]`), `zoneType`(한글 라벨, 레벨 색 결정), `onPointClick`(강조 위에서 눌러도 같은 조회를 하도록).
- `MapView`는 `selectedZone.geometry`가 있을 때만 렌더한다.

## 기대 동작

- [ ] MultiPolygon의 하위 폴리곤마다 Kakao `Polygon` 하나를 그린다(링 배열 = 외곽 + 홀).
- [ ] 좌표는 `[lng, lat]` → `{ lat, lng }`로 바꾼다.
- [ ] 외곽선만 굵게(strokeWeight 4, strokeOpacity 1) 그리고 채움 투명도는 0이다(기존 폴리곤의 채움과 겹쳐 진해지지 않게). 색은 구역 레벨 색을 쓴다.
- [ ] zIndex는 모든 구역 폴리곤(종류별 1~12)보다 위다.
- [ ] 강조 위를 눌러도 같은 지점 조회를 하도록 `onPointClick`에 클릭 좌표를 넘긴다.
- [ ] 같은 `geometry` 참조면 `path`를 다시 만들지 않는다(`useMemo`).
- [ ] `selectedZone.geometry`가 없으면(대기 카드, 구역 없음, 닫힘) 아무것도 렌더하지 않는다. 카드 닫기·표시 방식 전환은 기존 `clearZone`으로 `selectedZone`이 비워져 자동 해제된다.
- [ ] 새 클릭이 오면 대기 카드로 바뀌어 이전 강조가 사라지고, 새 구역이 확정되면 새 강조가 나온다.

## 엣지케이스

- [ ] 알 수 없는 `zoneType`이면 회색(제한 레벨 색)으로 그린다.
- [ ] 빈 좌표(`[]`)면 폴리곤을 그리지 않는다.

## 범위 밖

- 다른 공역 폴리곤을 흐리게 하기, 숨긴 구역·성능 확인(03).

## 관련 이슈

#116, #127

---

# 스펙: 강조 엣지케이스 확인 (#116 03, #128)

코드 변경 없이 클릭 흐름(`useAirspaceMapInteraction`)에서 `selectedZone.geometry`가 경계 상황마다 기대대로 변하는지 테스트로 고정한다.

- [x] 두 모드 모두 확정되면 클릭 지점을 포함한 구역의 지오메트리가 실린다.
- [x] 범례에서 숨긴 구역도 안내(`isSelectedZoneHidden`)와 함께 지오메트리를 유지해 강조된다.
- [x] 구역 확정 전 대기 카드에는 지오메트리가 없어 이전 강조가 바로 사라지고, 확정되면 새 강조가 나온다.
- [x] 구역이 없는 지점은 지오메트리가 없다.
- [x] 카드 닫기, 표시 방식 전환은 강조도 해제한다.
- [x] 연속 클릭에서 늦게 도착한 이전 응답의 지오메트리는 반영하지 않는다.

성능: `ZoneHighlightPolygon`의 좌표 변환은 선택될 때 한 번만 일어나며, 점 20만 개(국립공원급보다 큼)에서도 약 50ms다(Node 측정). 브라우저에서 Kakao `Polygon` 생성·그리기 비용은 측정하지 못했다.
