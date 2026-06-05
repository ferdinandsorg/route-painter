import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import Map, {
  Layer,
  NavigationControl,
  Popup,
  Source,
  type MapLayerMouseEvent,
  type MapRef,
} from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";

import { RoutePopupCard } from "@/components/RoutePopupCard";
import { ROUTE_COLOR, ROUTE_MAX_LINE_WIDTH } from "@/lib/constants";
import {
  activitiesToFrequencySegmentGeoJSON,
  activitiesToRouteGeoJSON,
  getGeoJSONBounds,
  type RouteFeatureProperties,
} from "@/lib/geojson";
import { MAP_STYLES } from "@/lib/mapStyles";
import type { Activity, MapStyle } from "@/types";

type RouteMapProps = {
  activities: Activity[];
  sportFilter: string;
  mapStyle: MapStyle;
};

export type RouteMapHandle = {
  exportImage: () => string | null;
};

type PopupInfo = RouteFeatureProperties & {
  longitude: number;
  latitude: number;
};

export const RouteMap = forwardRef<RouteMapHandle, RouteMapProps>(
  function RouteMap({ activities, sportFilter, mapStyle }, ref) {
    const mapRef = useRef<MapRef>(null);
    const [popupInfo, setPopupInfo] = useState<PopupInfo | null>(null);
    const [cursor, setCursor] = useState<string>("");

    const filteredActivities = useMemo(
      () =>
        activities.filter((activity) => {
          if (!activity.polyline) return false;
          if (!sportFilter || sportFilter === "all") return true;
          return (
            activity.sport_type.toLowerCase() === sportFilter.toLowerCase()
          );
        }),
      [activities, sportFilter]
    );

    const selectedActivityId = popupInfo?.id ?? null;

    const segmentGeoJSON = useMemo(
      () =>
        activitiesToFrequencySegmentGeoJSON(
          filteredActivities,
          selectedActivityId
        ),
      [filteredActivities, selectedActivityId]
    );

    const routeGeoJSON = useMemo(
      () => activitiesToRouteGeoJSON(filteredActivities),
      [filteredActivities]
    );

    useImperativeHandle(ref, () => ({
      exportImage: () => {
        const canvas = mapRef.current?.getCanvas();
        if (!canvas) return null;
        return canvas.toDataURL("image/png");
      },
    }));

    useEffect(() => {
      const map = mapRef.current?.getMap();
      if (!map || !filteredActivities.length) return;

      const bounds = getGeoJSONBounds(routeGeoJSON);
      if (!bounds) return;

      map.fitBounds(bounds, { padding: 30, animate: false });
    }, [filteredActivities.length, routeGeoJSON]);

    function handleMapClick(event: MapLayerMouseEvent) {
      const feature = event.features?.[0];
      if (!feature?.properties) {
        setPopupInfo(null);
        return;
      }

      const raw = feature.properties as Record<string, unknown>;
      const properties: RouteFeatureProperties = {
        id: Number(raw.id),
        name: String(raw.name),
        sport_type: String(raw.sport_type),
        start_date: String(raw.start_date),
      };

      setPopupInfo({
        ...properties,
        longitude: event.lngLat.lng,
        latitude: event.lngLat.lat,
      });
    }

    return (
      <div className="fixed inset-0 z-0 h-dvh w-full">
        <Map
          ref={mapRef}
          initialViewState={{
            longitude: 10.447,
            latitude: 51.163,
            zoom: 5,
          }}
          mapStyle={MAP_STYLES[mapStyle]}
          style={{ width: "100%", height: "100%" }}
          cursor={cursor}
          interactiveLayerIds={["routes-hit"]}
          onClick={handleMapClick}
          onMouseEnter={(event) => {
            if (event.features?.length) setCursor("pointer");
          }}
          onMouseLeave={() => setCursor("")}
        >
          <NavigationControl position="top-left" visualizePitch={false} />

          <Source id="route-segments" type="geojson" data={segmentGeoJSON}>
            <Layer
              id="routes-frequency"
              type="line"
              paint={{
                "line-color": ROUTE_COLOR,
                "line-opacity": [
                  "case",
                  ["get", "highlighted"],
                  0.9,
                  0.45,
                ],
                "line-width": [
                  "min",
                  ROUTE_MAX_LINE_WIDTH,
                  ["max", 1, ["get", "count"]],
                ],
              }}
              layout={{
                "line-join": "round",
                "line-cap": "round",
              }}
            />
          </Source>

          <Source id="routes" type="geojson" data={routeGeoJSON}>
            <Layer
              id="routes-hit"
              type="line"
              paint={{
                "line-color": ROUTE_COLOR,
                "line-width": 10,
                "line-opacity": 0,
              }}
              layout={{
                "line-join": "round",
                "line-cap": "round",
              }}
            />
          </Source>

          {popupInfo ? (
            <Popup
              longitude={popupInfo.longitude}
              latitude={popupInfo.latitude}
              closeButton={false}
              closeOnClick={false}
              anchor="bottom"
              offset={12}
              maxWidth="none"
              onClose={() => setPopupInfo(null)}
              className="route-popup"
            >
              <RoutePopupCard
                activity={popupInfo}
                onClose={() => setPopupInfo(null)}
              />
            </Popup>
          ) : null}
        </Map>
      </div>
    );
  }
);
