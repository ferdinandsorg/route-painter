const decodeCache = new Map<string, [number, number][]>();

export function decodePolyline(str: string, precision = 5): [number, number][] {
  const cached = decodeCache.get(str);
  if (cached) return cached;

  let index = 0;
  let lat = 0;
  let lng = 0;
  const coordinates: [number, number][] = [];
  const factor = Math.pow(10, precision);

  while (index < str.length) {
    let shift = 0;
    let result = 0;
    let byte: number;

    do {
      byte = str.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    const latitudeChange = result & 1 ? ~(result >> 1) : result >> 1;
    shift = 0;
    result = 0;

    do {
      byte = str.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    const longitudeChange = result & 1 ? ~(result >> 1) : result >> 1;
    lat += latitudeChange;
    lng += longitudeChange;
    coordinates.push([lat / factor, lng / factor]);
  }

  decodeCache.set(str, coordinates);
  return coordinates;
}

export function simplifyCoords(
  coords: [number, number][],
  maxPoints = 500
): [number, number][] {
  if (coords.length <= maxPoints) return coords;

  const step = Math.ceil(coords.length / maxPoints);
  return coords.filter(
    (_, index) => index % step === 0 || index === coords.length - 1
  );
}
