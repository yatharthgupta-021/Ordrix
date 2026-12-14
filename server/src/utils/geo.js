// Chennai 18-neighborhood GPS centroids, pincodes, and Haversine utilities

const CHENNAI_CENTROIDS = [
  { name: 'Adyar', pincode: '600020', lat: 13.0012, lng: 80.2565 },
  { name: 'Kodambakkam', pincode: '600024', lat: 13.0524, lng: 80.2206 },
  { name: 'Guindy', pincode: '600032', lat: 13.0078, lng: 80.2134 },
  { name: 'Anna Nagar', pincode: '600040', lat: 13.0850, lng: 80.2101 },
  { name: 'Velachery', pincode: '600042', lat: 12.9791, lng: 80.2208 },
  { name: 'Gopalapuram', pincode: '600086', lat: 13.0488, lng: 80.2554 },
  { name: 'Besant Nagar', pincode: '600090', lat: 13.0002, lng: 80.2667 },
  { name: 'Thoraipakkam', pincode: '600097', lat: 12.9395, lng: 80.2361 },
  { name: 'T. Nagar', pincode: '600017', lat: 13.0418, lng: 80.2341 },
  { name: 'Mylapore', pincode: '600004', lat: 13.0338, lng: 80.2682 },
  { name: 'Nungambakkam', pincode: '600034', lat: 13.0604, lng: 80.2422 },
  { name: 'Alwarpet', pincode: '600018', lat: 13.0335, lng: 80.2512 },
  { name: 'Kilpauk', pincode: '600010', lat: 13.0812, lng: 80.2414 },
  { name: 'Thiruvanmiyur', pincode: '600041', lat: 12.9830, lng: 80.2594 },
  { name: 'Perungudi', pincode: '600096', lat: 12.9654, lng: 80.2461 },
  { name: 'Porur', pincode: '600116', lat: 13.0382, lng: 80.1565 },
  { name: 'Tambaram', pincode: '600045', lat: 12.9249, lng: 80.1000 },
  { name: 'Sholinganallur', pincode: '600119', lat: 12.9010, lng: 80.2279 },
];

const BY_PINCODE = new Map(CHENNAI_CENTROIDS.map((c) => [c.pincode, c]));

/**
 * Great-circle Haversine distance in meters between two GPS coordinates.
 */
function haversineMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(Number(lat2) - Number(lat1));
  const dLng = toRad(Number(lng2) - Number(lng1));
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(Number(lat1))) *
      Math.cos(toRad(Number(lat2))) *
      Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/**
 * Resolve centroid for an address pincode or neighborhood text.
 */
function getCentroid(pincode, locationText = '') {
  if (pincode && BY_PINCODE.has(String(pincode).trim())) {
    return BY_PINCODE.get(String(pincode).trim());
  }
  const lower = String(locationText || '').toLowerCase();
  const matched = CHENNAI_CENTROIDS.find((c) => lower.includes(c.name.toLowerCase()));
  return matched || CHENNAI_CENTROIDS[0];
}

/**
 * Offset a coordinate by distanceMeters along bearingRad.
 */
function offsetCoords(lat, lng, distanceMeters, bearingRad = 0.785) {
  const R = 6371000;
  const dLat = (distanceMeters * Math.cos(bearingRad)) / R;
  const dLng =
    (distanceMeters * Math.sin(bearingRad)) / (R * Math.cos((lat * Math.PI) / 180));
  return {
    lat: Number((lat + (dLat * 180) / Math.PI).toFixed(6)),
    lng: Number((lng + (dLng * 180) / Math.PI).toFixed(6)),
  };
}

module.exports = {
  CHENNAI_CENTROIDS,
  haversineMeters,
  getCentroid,
  offsetCoords,
};
