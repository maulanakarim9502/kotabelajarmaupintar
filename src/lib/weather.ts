export interface WeatherTheme {
  name: string;
  icon: string;
  sky: string;
  fog: string;
  light: string;
  hemiSky: string;
  hemiGround: string;
  tz: string;
}

export function getRegionalWeather(): WeatherTheme {
  const hour = new Date().getHours();
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Lokal';
  if (hour >= 5 && hour < 10) {
    return { name: 'Pagi Sejuk', icon: '☀️', sky: '#bae6fd', fog: '#bae6fd', light: '#ffedd5', hemiSky: '#e0f2fe', hemiGround: '#365314', tz };
  } else if (hour >= 10 && hour < 15) {
    return { name: 'Siang Cerah', icon: '☀️', sky: '#9ad5f5', fog: '#9ad5f5', light: '#fff2d6', hemiSky: '#dff3ff', hemiGround: '#4b6b3a', tz };
  } else if (hour >= 15 && hour < 18) {
    return { name: 'Sore Golden', icon: '🌅', sky: '#fdba74', fog: '#fdba74', light: '#fed7aa', hemiSky: '#ffedd5', hemiGround: '#422006', tz };
  } else {
    return { name: 'Malam Bintang', icon: '🌙', sky: '#0f172a', fog: '#0f172a', light: '#93c5fd', hemiSky: '#1e293b', hemiGround: '#020617', tz };
  }
}
