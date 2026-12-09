const RAW =
  'Ariyalur,11.14,79.08,Central;Chengalpattu,12.69,79.98,Northern;Chennai,13.08,80.27,Northern;Coimbatore,11.02,76.96,Western;Cuddalore,11.75,79.77,Central;Dharmapuri,12.13,78.16,Western;Dindigul,10.37,77.98,Southern;Erode,11.34,77.72,Western;Kallakurichi,11.74,78.96,Northern;Kancheepuram,12.83,79.70,Northern;Kanniyakumari,8.18,77.43,Southern;Karur,10.96,78.08,Central;Krishnagiri,12.52,78.21,Western;Madurai,9.93,78.12,Southern;Mayiladuthurai,11.10,79.65,Central;Nagapattinam,10.77,79.84,Central;Namakkal,11.22,78.17,Western;Nilgiris,11.41,76.70,Western;Perambalur,11.23,78.88,Central;Pudukkottai,10.38,78.82,Central;Ramanathapuram,9.37,78.83,Southern;Ranipet,12.93,79.33,Northern;Salem,11.66,78.15,Western;Sivaganga,9.85,78.48,Southern;Tenkasi,8.96,77.32,Southern;Thanjavur,10.79,79.14,Central;Theni,10.01,77.48,Southern;Thoothukudi,8.76,78.13,Southern;Tiruchirappalli,10.79,78.70,Central;Tirunelveli,8.71,77.76,Southern;Tirupathur,12.50,78.57,Northern;Tiruppur,11.11,77.34,Western;Tiruvallur,13.14,79.91,Northern;Tiruvannamalai,12.23,79.07,Northern;Tiruvarur,10.77,79.64,Central;Vellore,12.92,79.13,Northern;Viluppuram,11.94,79.49,Northern;Virudhunagar,9.58,77.96,Southern'
    .split(';')
    .map((x) => {
      const [name, lat, lon, region] = x.split(',');
      return { name, lat: +lat, lon: +lon, region };
    });

export const DISTRICTS = RAW.map((d) => d.name);

export const POPULAR_DISTRICTS = [
  'Chennai',
  'Coimbatore',
  'Madurai',
  'Tiruchirappalli',
  'Salem',
  'Tiruppur',
  'Erode',
  'Vellore',
];

export const REGION_GROUPS = ['Northern', 'Western', 'Central', 'Southern'].map((region) => ({
  region,
  districts: RAW.filter((d) => d.region === region).map((d) => d.name),
}));

export const LOCALITIES = {
  Chennai: ['Adyar', 'Anna Nagar', 'T. Nagar', 'Velachery', 'Tambaram', 'OMR', 'Mylapore', 'Porur'],
  Coimbatore: ['RS Puram', 'Gandhipuram', 'Peelamedu', 'Pollachi', 'Saravanampatti', 'Race Course', 'Saibaba Colony', 'Singanallur'],
  Madurai: ['KK Nagar', 'Anna Nagar', 'Mattuthavani', 'Tirumangalam', 'Tallakulam', 'Goripalayam'],
  Salem: ['Fairlands', 'Hasthampatti', 'Suramangalam', 'Ammapet', 'Gugai'],
  Tiruchirappalli: ['Thillai Nagar', 'Srirangam', 'Woraiyur', 'Cantonment', 'KK Nagar'],
  Tiruppur: ['Avinashi Road', 'Palladam', 'Kangeyam', 'Dharapuram Road', 'Velampalayam'],
  Erode: ['Perundurai Road', 'Bhavani', 'Gobichettipalayam', 'Brough Road'],
  Vellore: ['Katpadi', 'Sathuvachari', 'Gandhi Nagar', 'Bagayam'],
  Chengalpattu: ['Mahindra World City', 'Maraimalai Nagar', 'Guduvancheri', 'Mahabalipuram'],
  Kancheepuram: ['Sriperumbudur', 'Walajabad', 'Pillaiyarpalayam'],
  Thanjavur: ['Medical College Road', 'Kumbakonam', 'Pattukkottai'],
  Tirunelveli: ['Palayamkottai', 'Vannarpettai', 'Melapalayam'],
  Dindigul: ['Palani', 'Kodaikanal', 'Oddanchatram'],
  Hosur: ['Sipcot', 'Bagalur Road'],
  Krishnagiri: ['Hosur', 'Denkanikottai'],
};

const haversineKm = (lat1, lon1, lat2, lon2) =>
  111 * Math.hypot(lat1 - lat2, (lon1 - lon2) * Math.cos((lat1 * Math.PI) / 180));

export function nearest(lat, lon) {
  const best = [...RAW]
    .map((d) => ({ ...d, km: haversineKm(lat, lon, d.lat, d.lon) }))
    .sort((a, b) => a.km - b.km)[0];
  return best && best.km < 80 ? { district: best.name, km: Math.round(best.km) } : null;
}
