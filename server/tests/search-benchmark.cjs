// Repeatable synthetic comparison; the Prisma-shaped adapter is mocked, so this is not DB timing.
const { performance } = require('node:perf_hooks');
const { PropertiesService } = require('../dist/modules/properties/service.js');
const { propertySearchQuerySchema } = require('../dist/modules/properties/validation.js');

const records = Array.from({ length: 1000 }, (_, index) => ({
  id: `property-${String(index).padStart(4, '0')}`, sellerId: null, title: `Synthetic property ${index}`,
  price: 8_000_000 + index * 10_000, location: `Block ${index % 20}, Mumbai`, city: 'Mumbai', locality: `Area ${index % 20}`,
  bedrooms: index % 5 + 1, bathrooms: index % 4 + 1, area: 800 + index, image: `https://assets.example.test/${index}.jpg`,
  type: 'sale', propertyType: 'Apartment', description: 'Synthetic benchmark description '.repeat(8), amenities: ['Parking', 'Gym'],
  images: Array.from({ length: 5 }, (_, image) => `https://assets.example.test/${index}-${image}.jpg`), coordinates: { lat: 19.1, lng: 72.8 },
  approvalStatus: 'approved', constructionStatus: 'ready', floorPlan: null, virtualTour: null, sellerInfo: { phone: '0000000000' },
  featured: false, listingPackage: 'free', views: 0, enquiries: 0, neighborhood: { schools: ['Example school'] }, furnished: 'furnished',
  parking: 1, floor: 3, totalFloors: 12, age: 2, bhk: 2, createdAt: new Date(1_700_000_000_000 + index), updatedAt: new Date(1_700_000_000_000 + index),
}));
let queryCalls = 0;
const prisma = { property: {
  findMany: async ({ skip, take, select }) => {
    queryCalls += 1;
    const page = records.slice(skip, skip + take);
    return select ? page.map((row) => Object.fromEntries(Object.keys(select).map((key) => [key, row[key]]))) : page;
  },
  count: async () => { queryCalls += 1; return records.length; },
} };

(async () => {
  const service = new PropertiesService(prisma);
  const query = propertySearchQuerySchema.parse({ page: '1', limit: '20', summary: 'true' });
  const started = performance.now();
  const result = await service.list(query, null);
  const mockedElapsedMs = performance.now() - started;
  const oldPayloadBytes = Buffer.byteLength(JSON.stringify(records));
  const newPayloadBytes = Buffer.byteLength(JSON.stringify(result));
  process.stdout.write(`${JSON.stringify({ fixtureRecords: records.length, returnedRecords: result.data.length, prismaCallCount: queryCalls, oldFullPayloadBytes: oldPayloadBytes, newPagePayloadBytes: newPayloadBytes, mockedElapsedMs: Number(mockedElapsedMs.toFixed(3)), timingNote: 'Mock adapter only; not PostgreSQL execution time' }, null, 2)}\n`);
})().catch((error) => { console.error(error); process.exitCode = 1; });
