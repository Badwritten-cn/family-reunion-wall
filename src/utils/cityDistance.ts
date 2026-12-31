export interface CityCoord {
  name: string;
  lat: number;
  lng: number;
}

const CITY_COORDS: Record<string, [number, number]> = {
  北京: [39.9042, 116.4074],
  上海: [31.2304, 121.4737],
  广州: [23.1291, 113.2644],
  深圳: [22.5431, 114.0579],
  杭州: [30.2741, 120.1551],
  成都: [30.5728, 104.0668],
  重庆: [29.563, 106.5516],
  武汉: [30.5928, 114.3055],
  西安: [34.3416, 108.9398],
  南京: [32.0603, 118.7969],
  苏州: [31.2989, 120.5853],
  天津: [39.3434, 117.3616],
  郑州: [34.7466, 113.6254],
  长沙: [28.2282, 112.9388],
  青岛: [36.0671, 120.3826],
  济南: [36.6512, 117.1201],
  厦门: [24.4798, 118.0894],
  福州: [26.0745, 119.2965],
  合肥: [31.8206, 117.2272],
  南昌: [28.6829, 115.8582],
  太原: [37.8706, 112.5489],
  石家庄: [38.0428, 114.5149],
  沈阳: [41.8057, 123.4315],
  大连: [38.914, 121.6147],
  长春: [43.8171, 125.3235],
  哈尔滨: [45.8038, 126.535],
  昆明: [24.8801, 102.8329],
  贵阳: [26.647, 106.6302],
  南宁: [22.817, 108.3665],
  海口: [20.044, 110.1999],
  三亚: [18.2528, 109.512],
  兰州: [36.0611, 103.8343],
  乌鲁木齐: [43.8256, 87.6168],
  拉萨: [29.6525, 91.1721],
  呼和浩特: [40.8414, 111.7519],
  银川: [38.4872, 106.2309],
  西宁: [36.6171, 101.7782],
  无锡: [31.4912, 120.3119],
  宁波: [29.8683, 121.544],
  温州: [27.9938, 120.6994],
  佛山: [23.0215, 113.1214],
  东莞: [23.0207, 113.7518],
  珠海: [22.271, 113.5767],
  香港: [22.3193, 114.1694],
  澳门: [22.1987, 113.5439],
  台北: [25.033, 121.5654],
  东京: [35.6762, 139.6503],
  大阪: [34.6937, 135.5023],
  首尔: [37.5665, 126.978],
  新加坡: [1.3521, 103.8198],
  曼谷: [13.7563, 100.5018],
  悉尼: [-33.8688, 151.2093],
  墨尔本: [-37.8136, 144.9631],
  伦敦: [51.5072, -0.1276],
  巴黎: [48.8566, 2.3522],
  纽约: [40.7128, -74.006],
  洛杉矶: [34.0522, -118.2437],
  旧金山: [37.7749, -122.4194],
  温哥华: [49.2827, -123.1207],
  多伦多: [43.6532, -79.3832],
  海外: [35.6762, 139.6503],
};

export const HOMETOWN_PRESETS = [
  '成都',
  '武汉',
  '西安',
  '郑州',
  '长沙',
  '南京',
  '杭州',
  '北京',
  '上海',
  '广州',
  '沈阳',
  '重庆',
];

function findCoords(cityName: string): [number, number] | null {
  const clean = cityName.trim().replace(/[市区县省]$/, '');
  if (CITY_COORDS[clean]) return CITY_COORDS[clean];
  for (const key of Object.keys(CITY_COORDS)) {
    if (clean.includes(key) || key.includes(clean)) return CITY_COORDS[key];
  }
  return null;
}

export function calcCityDistanceKm(cityA: string, cityB: string): number | null {
  const a = findCoords(cityA);
  const b = findCoords(cityB);
  if (!a || !b) return null;
  if (a[0] === b[0] && a[1] === b[1]) return 0;

  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * sinLng * sinLng;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h))));
}

export interface CityDistanceSummary {
  hometown: string;
  entries: { city: string; count: number; distanceKm: number | null; isHome: boolean }[];
  totalKm: number;
  farthest: { city: string; distanceKm: number } | null;
}

export function summarizeFamilyDistances(
  cities: string[],
  hometown: string
): CityDistanceSummary {
  const counts = new Map<string, number>();
  for (const c of cities) {
    const clean = c.trim() || '老家';
    counts.set(clean, (counts.get(clean) || 0) + 1);
  }

  let totalKm = 0;
  let farthest: { city: string; distanceKm: number } | null = null;
  const entries = Array.from(counts.entries()).map(([city, count]) => {
    const isHome = city === '老家' || city.includes(hometown) || hometown.includes(city);
    const distanceKm = isHome ? 0 : calcCityDistanceKm(city, hometown);
    if (distanceKm && distanceKm > 0) {
      totalKm += distanceKm;
      if (!farthest || distanceKm > farthest.distanceKm) {
        farthest = { city, distanceKm };
      }
    }
    return { city, count, distanceKm, isHome };
  });

  entries.sort((a, b) => (b.distanceKm ?? -1) - (a.distanceKm ?? -1));
  return { hometown, entries, totalKm, farthest };
}
