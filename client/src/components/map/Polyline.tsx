import { useEffect, useMemo } from 'react';
import { useMap, useMapsLibrary } from '@vis.gl/react-google-maps';

export interface PolylineProps {
  path: google.maps.LatLngLiteral[];
  strokeColor?: string;
  strokeWeight?: number;
  strokeOpacity?: number;
  geodesic?: boolean;
  clickable?: boolean;
  draggable?: boolean;
  editable?: boolean;
  visible?: boolean;
  zIndex?: number;
}

export function Polyline({
  path,
  strokeColor = '#4285F4',
  strokeWeight = 3,
  strokeOpacity = 1.0,
  geodesic = false,
  clickable = false,
  draggable = false,
  editable = false,
  visible = true,
  zIndex = 0,
}: PolylineProps) {
  const map = useMap();
  const mapsLibrary = useMapsLibrary('maps');

  const polylineInstance = useMemo(() => {
    if (!map || !mapsLibrary) return null;

    return new google.maps.Polyline({
      map,
      path,
      strokeColor,
      strokeWeight,
      strokeOpacity,
      geodesic,
      clickable,
      draggable,
      editable,
      visible,
      zIndex,
    });
  }, [map, mapsLibrary]);

  useEffect(() => {
    if (!polylineInstance) return;

    return () => {
      polylineInstance.setMap(null);
    };
  }, [polylineInstance]);

  useEffect(() => {
    if (!polylineInstance) return;

    polylineInstance.setOptions({
      path,
      strokeColor,
      strokeWeight,
      strokeOpacity,
      geodesic,
      clickable,
      draggable,
      editable,
      visible,
      zIndex,
    });
  }, [
    polylineInstance,
    path,
    strokeColor,
    strokeWeight,
    strokeOpacity,
    geodesic,
    clickable,
    draggable,
    editable,
    visible,
    zIndex,
  ]);

  return null;
}
