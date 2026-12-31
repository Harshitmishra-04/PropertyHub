const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
process.env.JWT_SECRET = 'phase3-isolated-test-secret-material-32chars-minimum';
const { createApp } = require('../dist/app.js');
const { env } = require('../dist/config/env.js');

const ids = {
  owner: '11111111-1111-4111-8111-111111111111', other: '22222222-2222-4222-8222-222222222222', admin: '33333333-3333-4333-8333-333333333333',
  user: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', userProperty: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  property: '44444444-4444-4444-8444-444444444444', pending: '55555555-5555-4555-8555-555555555555', review: '66666666-6666-4666-8666-666666666666', lead: '77777777-7777-4777-8777-777777777777',
  second: '88888888-8888-4888-8888-888888888888', third: '99999999-9999-4999-8999-999999999999',
};
const user = (id, role, name) => ({ id, role, name, email: `${role}@example.test`, passwordHash: '$2b$10$abcdefghijklmnopqrstuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu' });

function fixture() {
  const users = [user(ids.owner, 'seller', 'Owner'), user(ids.other, 'seller', 'Other'), user(ids.admin, 'admin', 'Admin'), user(ids.user, 'user', 'New user')];
  const properties = [
    { id: ids.property, title: 'Approved home', approvalStatus: 'approved', sellerId: ids.owner, seller: { name: 'Owner' }, views: 0, enquiries: 0, type: 'sale', propertyType: 'Apartment', city: 'Mumbai', locality: 'Bandra', location: 'West Mumbai', price: 20000000, bedrooms: 2, bathrooms: 2, area: 1000, furnished: 'furnished', constructionStatus: 'ready', amenities: ['Parking', 'Gym'], bhk: null, createdAt: new Date('2026-01-01'), coordinates: {}, sellerInfo: {} },
    { id: ids.pending, title: 'Pending home', approvalStatus: 'pending', sellerId: ids.owner, seller: { name: 'Owner' }, views: 0, enquiries: 0, type: 'sale', propertyType: 'House', city: 'Delhi', locality: 'South', location: 'Delhi', price: 10000000, bedrooms: 3, bathrooms: 2, area: 1200, furnished: null, constructionStatus: 'ready', amenities: [], bhk: null, createdAt: new Date('2026-01-02'), coordinates: {}, sellerInfo: {} },
    { id: ids.second, title: 'Pune villa', approvalStatus: 'approved', sellerId: ids.other, seller: { name: 'Other' }, views: 0, enquiries: 0, type: 'sale', propertyType: 'Villa', city: 'Pune', locality: 'Central', location: 'Pune', price: 50000000, bedrooms: 4, bathrooms: 3, area: 2000, furnished: 'unfurnished', constructionStatus: 'under-construction', amenities: ['Garden'], bhk: 4, createdAt: new Date('2026-01-03'), coordinates: {}, sellerInfo: {} },
    { id: ids.third, title: 'Mumbai apartment two', approvalStatus: 'approved', sellerId: ids.owner, seller: { name: 'Owner' }, views: 0, enquiries: 0, type: 'sale', propertyType: 'Apartment', city: 'Mumbai', locality: 'Bandra', location: 'Mumbai', price: 20000000, bedrooms: 2, bathrooms: 2, area: 1000, furnished: 'furnished', constructionStatus: 'ready', amenities: ['Parking'], bhk: null, createdAt: new Date('2026-01-01'), coordinates: {}, sellerInfo: {} },
  ];
  const leads = []; const reviews = []; const votes = []; const favorites = []; const comparisons = []; const recent = [];
  const prisma = {
    user: {
      findUnique: async ({ where }) => users.find((row) => row.id === where.id || row.email === where.email) || null,
      create: async ({ data }) => { const row = { ...data, id: `user-${users.length}` }; users.push(row); return row; },
      findMany: async () => users,
    },
    property: {
      findUnique: async ({ where }) => properties.find((row) => row.id === where.id) || null,
      findMany: async ({ where, orderBy, skip = 0, take = properties.length }) => {
        const matches = (row, clause) => {
          if (clause.AND && !clause.AND.every((part) => matches(row, part))) return false;
          if (clause.OR && !clause.OR.some((part) => matches(row, part))) return false;
          return Object.entries(clause).every(([key, expected]) => {
            if (key === 'AND' || key === 'OR') return true;
            const actual = row[key];
            if (expected && typeof expected === 'object' && !Array.isArray(expected)) {
              if ('contains' in expected) return String(actual ?? '').toLowerCase().includes(expected.contains.toLowerCase());
              if ('in' in expected) return expected.in.includes(actual);
              if ('gte' in expected && !(actual >= expected.gte)) return false;
              if ('lte' in expected && !(actual <= expected.lte)) return false;
              if ('array_contains' in expected) return expected.array_contains.every((item) => Array.isArray(actual) && actual.includes(item));
              if ('gte' in expected || 'lte' in expected || 'in' in expected || 'contains' in expected || 'array_contains' in expected) return true;
            }
            return actual === expected;
          });
        };
        const rows = properties.filter((row) => matches(row, where));
        const order = Array.isArray(orderBy) ? orderBy : [orderBy];
        rows.sort((a, b) => { for (const item of order) { if (!item) continue; const [field, direction] = Object.entries(item)[0]; if (a[field] < b[field]) return direction === 'asc' ? -1 : 1; if (a[field] > b[field]) return direction === 'asc' ? 1 : -1; } return 0; });
        return rows.slice(skip, skip + take);
      },
      count: async ({ where = {} } = {}) => properties.filter((row) => {
        const matches = (clause) => {
          if (clause.AND && !clause.AND.every(matches)) return false;
          if (clause.OR && !clause.OR.some(matches)) return false;
          return Object.entries(clause).every(([key, expected]) => {
            if (key === 'AND' || key === 'OR') return true;
            const actual = row[key];
            if (expected && typeof expected === 'object' && !Array.isArray(expected)) {
              if ('contains' in expected) return String(actual ?? '').toLowerCase().includes(expected.contains.toLowerCase());
              if ('in' in expected) return expected.in.includes(actual);
              if ('gte' in expected && !(actual >= expected.gte)) return false;
              if ('lte' in expected && !(actual <= expected.lte)) return false;
              if ('array_contains' in expected) return expected.array_contains.every((item) => Array.isArray(actual) && actual.includes(item));
              return true;
            }
            return actual === expected;
          });
        };
        return matches(where);
      }).length,
      groupBy: async ({ by, where = {}, _avg }) => {
        const grouped = new Map();
        for (const row of properties) {
          if (where.sellerId && row.sellerId !== where.sellerId) continue;
          if (where.approvalStatus && row.approvalStatus !== where.approvalStatus) continue;
          const key = row[by[0]];
          grouped.set(key, (grouped.get(key) || 0) + 1);
        }
        return [...grouped].map(([key, count]) => {
          const rows = properties.filter((row) => row[by[0]] === key && (!where.sellerId || row.sellerId === where.sellerId));
          return { [by[0]]: key, _count: { _all: count }, ...(_avg ? { _avg: { price: rows.reduce((sum, row) => sum + row.price, 0) / rows.length } } : {}) };
        });
      },
      aggregate: async ({ where = {} } = {}) => {
        const rows = properties.filter((row) => !where.sellerId || row.sellerId === where.sellerId);
        return { _sum: { views: rows.reduce((sum, row) => sum + row.views, 0), enquiries: rows.reduce((sum, row) => sum + row.enquiries, 0) } };
      },
      create: async ({ data }) => { const row = { ...data, id: ids.userProperty, seller: { name: users.find((entry) => entry.id === data.sellerId)?.name ?? null }, createdAt: new Date() }; properties.push(row); return row; },
      update: async ({ where, data }) => { const row = properties.find((p) => p.id === where.id); if (data.views?.increment) row.views += data.views.increment; if (data.enquiries?.increment) row.enquiries += data.enquiries.increment; Object.assign(row, Object.fromEntries(Object.entries(data).filter(([key]) => key !== 'views' && key !== 'enquiries'))); return row; },
      delete: async () => ({}),
    },
    lead: {
      create: async ({ data, include }) => { const property = properties.find((p) => p.id === data.propertyId); const row = { ...data, id: ids.lead, status: 'new', property: { title: property.title, sellerId: property.sellerId } }; leads.push(row); return include ? row : row; },
      findMany: async ({ where }) => leads.filter((row) => !where.property || properties.find((property) => property.id === row.propertyId)?.sellerId === where.property.sellerId),
      count: async ({ where = {} } = {}) => leads.filter((row) => !where.sellerId || row.sellerId === where.sellerId).length,
      groupBy: async ({ by, where }) => {
        const grouped = new Map();
        for (const row of leads) {
          if (where.sellerId && row.sellerId !== where.sellerId) continue;
          if (where.property && properties.find((property) => property.id === row.propertyId)?.sellerId !== where.property.sellerId) continue;
          const key = row[by[0]];
          grouped.set(key, (grouped.get(key) || 0) + 1);
        }
        return [...grouped].map(([key, count]) => ({ [by[0]]: key, _count: { _all: count } }));
      },
      findUnique: async ({ where }) => { const row = leads.find((lead) => lead.id === where.id); if (!row) return null; const property = properties.find((entry) => entry.id === row.propertyId); return { ...row, property: { title: property.title, sellerId: property.sellerId } }; },
      update: async ({ where, data }) => Object.assign(leads.find((row) => row.id === where.id), data),
      delete: async () => ({}), deleteMany: async () => ({}),
    },
    review: {
      findMany: async ({ where }) => reviews.filter((row) => row.propertyId === where.propertyId),
      findUnique: async ({ where }) => reviews.find((row) => row.id === where.id) || null,
      create: async ({ data, include }) => { if (reviews.some((r) => r.propertyId === data.propertyId && r.userId === data.userId)) { const e = new Error('unique'); e.code = 'P2002'; throw e; } const row = { ...data, id: ids.review, helpful: 0, user: { name: 'Owner' } }; reviews.push(row); return include ? row : row; },
      update: async ({ where, data }) => { const row = reviews.find((r) => r.id === where.id); row.helpful += data.helpful.increment; return row; }, deleteMany: async () => ({}),
    },
    reviewHelpfulVote: {
      findMany: async ({ where }) => votes.filter((v) => v.userId === where.userId && where.reviewId.in.includes(v.reviewId)),
      create: async ({ data }) => { if (votes.some((v) => v.userId === data.userId && v.reviewId === data.reviewId)) { const e = new Error('unique'); e.code = 'P2002'; throw e; } votes.push(data); return data; },
    },
    favorite: {
      findMany: async ({ where }) => favorites.filter((r) => r.userId === where.userId),
      upsert: async ({ create }) => { let row = favorites.find((r) => r.userId === create.userId && r.propertyId === create.propertyId); if (!row) { row = { ...create, id: `favorite-${favorites.length}` }; favorites.push(row); } return row; },
      delete: async ({ where }) => { const i = favorites.findIndex((r) => r.userId === where.userId_propertyId.userId && r.propertyId === where.userId_propertyId.propertyId); if (i >= 0) favorites.splice(i, 1); return {}; }, deleteMany: async () => ({}),
    },
    comparison: {
      findMany: async ({ where }) => comparisons.filter((r) => r.userId === where.userId),
      upsert: async ({ create }) => { let row = comparisons.find((r) => r.userId === create.userId && r.propertyId === create.propertyId); if (!row) { row = { ...create, id: `comparison-${comparisons.length}` }; comparisons.push(row); } return row; },
      delete: async () => ({}), deleteMany: async ({ where }) => { for (let i = comparisons.length - 1; i >= 0; i--) if (comparisons[i].userId === where.userId) comparisons.splice(i, 1); return {}; },
    },
    recentlyViewed: {
      findMany: async ({ where, skip = 0, take }) => recent.filter((r) => r.userId === where.userId).slice(skip, take ? skip + take : undefined),
      upsert: async ({ where, create, update }) => { let row = recent.find((r) => r.userId === where.userId_propertyId.userId && r.propertyId === where.userId_propertyId.propertyId); if (row) Object.assign(row, update); else { row = { ...create, id: `recent-${recent.length}`, viewedAt: new Date() }; recent.push(row); } return row; },
      deleteMany: async ({ where }) => { for (let i = recent.length - 1; i >= 0; i--) if (where.id.in.includes(recent[i].id)) recent.splice(i, 1); return {}; },
    },
    $transaction: async (arg) => typeof arg === 'function' ? arg(prisma) : Promise.all(arg),
    $queryRaw: async () => [{ '?column?': 1 }],
  };
  const app = createApp({ prisma, jwtSecret: env.jwtSecret, aiApiKey: '' });
  return { app, properties, users, leads, reviews, votes, favorites, comparisons, recent };
}

test('health endpoints expose liveness and database readiness with request IDs', async (t) => {
  const f = fixture();
  await withServer(t, f.app, async (request) => {
    const live = await request('/health/live', { headers: { 'x-request-id': 'phase5-health-check' } });
    assert.equal(live.status, 200);
    assert.equal(live.headers.get('x-request-id'), 'phase5-health-check');
    assert.deepEqual(await live.json(), { status: 'ok' });
    const ready = await request('/health/ready');
    assert.equal(ready.status, 200);
    assert.deepEqual(await ready.json(), { status: 'ready' });
  });
});

test('seller and admin dashboard endpoints return accurate aggregates and paginated results', async (t) => {
  const f = fixture();
  await withServer(t, f.app, async (request) => {
    const deniedSeller = await request('/seller/dashboard', { token: token(ids.admin) });
    assert.equal(deniedSeller.status, 403);
    const deniedAdmin = await request('/admin/dashboard', { token: token(ids.owner) });
    assert.equal(deniedAdmin.status, 403);
    assert.equal((await request('/admin/dashboard?page=0', { token: token(ids.admin) })).status, 400);

    const seller = await (await request('/seller/dashboard?page=1&limit=1', { token: token(ids.owner) })).json();
    assert.equal(seller.summary.totalListings, 3);
    assert.deepEqual(seller.summary.listingsByStatus, { pending: 1, approved: 2, rejected: 0, other: 0 });
    assert.equal(seller.listings.data.length, 1);
    assert.equal(seller.listings.pagination.total, 3);
    const nextSellerPage = await (await request('/seller/dashboard?page=2&limit=1', { token: token(ids.owner) })).json();
    assert.equal(nextSellerPage.listings.pagination.hasPreviousPage, true);

    const lead = await request('/leads', { method: 'POST', body: { propertyId: ids.property, buyerName: 'Dashboard Buyer', buyerEmail: 'dash@example.test', buyerPhone: '+1 202 555 0101' } });
    assert.equal(lead.status, 201);
    const refreshedSeller = await (await request('/seller/dashboard?limit=1', { token: token(ids.owner) })).json();
    assert.equal(refreshedSeller.summary.totalEnquiries, 1);
    assert.equal(refreshedSeller.summary.leadsByStatus.new, 1);
    assert.equal(refreshedSeller.summary.totalLeads, 1);

    const admin = await (await request('/admin/dashboard?page=1&pendingPage=1&limit=2', { token: token(ids.admin) })).json();
    assert.equal(admin.summary.totalListings, 4);
    assert.deepEqual(admin.summary.listingsByStatus, { pending: 1, approved: 3, rejected: 0, other: 0 });
    assert.equal(admin.listings.pagination.total, 4);
    assert.equal(admin.listings.data.length, 2);
    assert.equal(admin.pending.pagination.total, 1);
    assert.equal(admin.pending.data[0].approvalStatus, 'pending');
    const approvedPage = await (await request('/admin/dashboard?approvalStatus=approved&limit=2', { token: token(ids.admin) })).json();
    assert.equal(approvedPage.listings.pagination.total, 3);
    assert.ok(approvedPage.listings.data.every((property) => property.approvalStatus === 'approved'));
  });
});

test('admin analytics use complete server aggregates and enforce admin access', async (t) => {
  const f = fixture();
  await withServer(t, f.app, async (request) => {
    assert.equal((await request('/admin/analytics', { token: token(ids.owner) })).status, 403);
    const response = await (await request('/admin/analytics', { token: token(ids.admin) })).json();
    assert.equal(response.summary.totalProperties, 4);
    assert.equal(response.summary.approvedProperties, 3);
    assert.equal(response.summary.pendingProperties, 1);
    assert.equal(response.propertyTypes.reduce((sum, row) => sum + row.count, 0), 4);
    assert.equal(response.pricesByType.find((row) => row.type === 'sale').count, 4);
    assert.equal(response.pricesByType.find((row) => row.type === 'sale').averagePrice, 25000000);
    assert.ok(response.topLocations.length <= 5);
  });
});

async function withServer(t, app, run) {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const request = (path, { method = 'GET', token, body, headers = {} } = {}) => fetch(base + path, { method, headers: { ...headers, ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  await run(request);
}
const token = (id) => jwt.sign({ sub: id }, env.jwtSecret, { expiresIn: '1h' });

test('auth endpoints issue JWTs and reject bad credentials; protected route enforces authentication', async (t) => {
  const f = fixture();
  const passwordHash = await bcrypt.hash('correct-horse-battery', 4);
  f.users[0].passwordHash = passwordHash;
  await withServer(t, f.app, async (request) => {
    const login = await request('/auth/login', { method: 'POST', body: { email: f.users[0].email, password: 'correct-horse-battery' } });
    assert.equal(login.status, 200); assert.ok((await login.json()).token);
    assert.equal((await request('/auth/login', { method: 'POST', body: { email: f.users[0].email, password: 'incorrect' } })).status, 400);
    assert.equal((await request('/auth/me')).status, 401);
    assert.equal((await request('/auth/me', { token: token(ids.owner) })).status, 200);
  });
});

test('properties enforce visibility, owner edits and admin-only pending moderation', async (t) => {
  const f = fixture();
  await withServer(t, f.app, async (request) => {
    const listResponse = await (await request('/properties')).json(); assert.equal(listResponse.data.length, 3); assert.equal(listResponse.pagination.limit, 20); assert.equal(listResponse.pagination.total, 3); assert.equal(listResponse.pagination.totalPages, 1);
    assert.equal((await request(`/properties/${ids.pending}`)).status, 404);
    assert.equal((await request(`/properties/${ids.pending}`, { token: token(ids.owner) })).status, 200);
    const adminListings = await (await request('/properties', { token: token(ids.admin) })).json(); assert.equal(adminListings.pagination.total, 4);
    assert.equal((await request(`/properties/${ids.pending}`, { method: 'PATCH', token: token(ids.other), body: { title: 'Stolen' } })).status, 403);
    assert.equal((await request(`/admin/properties/${ids.pending}/moderation`, { method: 'PATCH', token: token(ids.owner), body: { approvalStatus: 'approved' } })).status, 403);
    assert.equal((await request(`/admin/properties/${ids.pending}/moderation`, { method: 'PATCH', token: token(ids.admin), body: { approvalStatus: 'approved' } })).status, 200);
  });
});

test('property pagination validates bounds, handles empty pages, combines filters, and uses stable allowlisted sorting', async (t) => {
  const f = fixture();
  await withServer(t, f.app, async (request) => {
    assert.equal((await request('/properties?page=0')).status, 400);
    assert.equal((await request('/properties?limit=-1')).status, 400);
    assert.equal((await request('/properties?limit=101')).status, 400);
    assert.equal((await request('/properties?sort=dropTable')).status, 400);
    const maximum = await (await request('/properties?limit=100')).json(); assert.equal(maximum.pagination.limit, 100);
    const empty = await (await request('/properties?q=nowhere')).json(); assert.equal(empty.data.length, 0); assert.equal(empty.pagination.total, 0); assert.equal(empty.pagination.totalPages, 0); assert.equal(empty.pagination.hasNextPage, false);
    const combined = await (await request('/properties?type=sale&city=mUm&minPrice=0&maxPrice=20000000&minBedrooms=2&maxBedrooms=2&minBathrooms=2&minArea=1000&maxArea=1000&propertyTypes=Apartment&furnished=furnished&constructionStatus=ready&amenities=Parking&sort=priceAsc')).json();
    assert.equal(combined.pagination.total, 2); assert.ok(combined.data.every((row) => row.price === 20000000));
    const decimalBounds = await (await request('/properties?minPrice=19999999.5&maxPrice=20000000.5')).json(); assert.equal(decimalBounds.pagination.total, 2);
    const first = await (await request('/properties?page=1&limit=1&sort=priceAsc')).json();
    const second = await (await request('/properties?page=2&limit=1&sort=priceAsc')).json();
    assert.equal(first.data.length, 1); assert.equal(second.data.length, 1); assert.equal(first.data[0].id, ids.property); assert.equal(second.data[0].id, ids.third);
    const zero = await (await request('/properties?minPrice=0&maxPrice=0')).json(); assert.equal(zero.pagination.total, 0);
    const owner = await (await request('/properties?approvalStatus=pending', { token: token(ids.owner) })).json(); assert.equal(owner.pagination.total, 1);
    const guest = await (await request('/properties?approvalStatus=pending')).json(); assert.equal(guest.pagination.total, 0);
    const guestCollection = await (await request(`/properties?ids=${ids.property},${ids.pending}&limit=2`)).json();
    assert.deepEqual(guestCollection.data.map((property) => property.id), [ids.property]);
    const ownerCollection = await (await request(`/properties?ids=${ids.property},${ids.pending}&limit=2`, { token: token(ids.owner) })).json();
    assert.equal(ownerCollection.pagination.total, 2);
    assert.equal((await request('/properties?ids=not-a-uuid')).status, 400);
  });
});

test('lead intake derives seller and seller listing is scoped', async (t) => {
  const f = fixture();
  await withServer(t, f.app, async (request) => {
    const response = await request('/leads', { method: 'POST', body: { propertyId: ids.property, buyerName: 'Buyer Name', buyerEmail: 'buyer@example.test', buyerPhone: '+1 202 555 0100' } });
    assert.equal(response.status, 201); assert.equal(f.leads[0].sellerId, ids.owner); assert.equal(f.properties[0].enquiries, 1);
    const otherSellerLeads = await (await request('/leads', { token: token(ids.other) })).json();
    const ownerLeads = await (await request('/leads', { token: token(ids.owner) })).json();
    assert.equal(otherSellerLeads.length, 0); assert.equal(ownerLeads.length, 1);
    assert.equal((await request(`/leads/${f.leads[0].id}`, { method: 'PATCH', token: token(ids.owner), body: { status: 'contacted' } })).status, 200);
    assert.equal((await request(`/leads/${f.leads[0].id}`, { method: 'PATCH', token: token(ids.other), body: { status: 'closed' } })).status, 403);
  });
});

test('default user owns and manages leads only for their property while admin retains access', async (t) => {
  const f = fixture();
  const propertyInput = {
    title: 'New user listing', price: 5000000, location: 'Mumbai', city: 'Mumbai', locality: 'Andheri',
    bedrooms: 2, bathrooms: 1, area: 700, image: 'https://example.test/new-home.jpg', type: 'sale',
    propertyType: 'Apartment', coordinates: { lat: 19.1, lng: 72.8 }, sellerInfo: { phone: '+91 9876543210', type: 'owner' },
  };
  await withServer(t, f.app, async (request) => {
    assert.equal((await request('/leads')).status, 401);
    const created = await request('/properties', { method: 'POST', token: token(ids.user), body: propertyInput });
    assert.equal(created.status, 201);
    const property = await created.json();
    assert.equal(property.sellerId, ids.user);
    assert.equal(f.users.find((entry) => entry.id === ids.user).role, 'user');
    assert.equal((await request(`/admin/properties/${property.id}/moderation`, { method: 'PATCH', token: token(ids.admin), body: { approvalStatus: 'approved' } })).status, 200);

    const enquiry = await request('/leads', { method: 'POST', body: { propertyId: property.id, buyerName: 'New buyer', buyerEmail: 'new-buyer@example.test', buyerPhone: '+1 202 555 0199' } });
    assert.equal(enquiry.status, 201);
    const leadId = f.leads.at(-1).id;
    assert.equal((await (await request('/leads', { token: token(ids.user) })).json()).length, 1);
    const dashboard = await (await request('/seller/dashboard?limit=10', { token: token(ids.user) })).json();
    assert.equal(dashboard.summary.totalListings, 1);
    assert.equal(dashboard.summary.totalLeads, 1);
    assert.equal(dashboard.summary.leadsByStatus.new, 1);
    assert.equal((await request('/leads', { token: token(ids.other) })).status, 200);
    assert.deepEqual(await (await request('/leads', { token: token(ids.other) })).json(), []);
    assert.equal((await request(`/leads/${leadId}`, { method: 'PATCH', token: token(ids.other), body: { status: 'closed' } })).status, 403);
    assert.equal((await request(`/leads/${leadId}`, { method: 'PATCH', token: token(ids.user), body: { status: 'contacted' } })).status, 200);
    assert.equal((await request('/leads', { token: token(ids.admin) })).status, 200);
    assert.equal((await (await request('/leads', { token: token(ids.admin) })).json()).length, 1);
    assert.equal((await request(`/leads/${leadId}`, { method: 'PATCH', token: token(ids.admin), body: { status: 'closed' } })).status, 200);
  });
});

test('review uniqueness, helpful vote uniqueness, collections, recent views and AI validation work', async (t) => {
  const f = fixture();
  await withServer(t, f.app, async (request) => {
    const review = await request(`/properties/${ids.property}/reviews`, { method: 'POST', token: token(ids.owner), body: { rating: 5, comment: 'A lovely place' } });
    assert.equal(review.status, 201); const reviewId = (await review.json()).id;
    assert.equal((await request(`/properties/${ids.property}/reviews`, { method: 'POST', token: token(ids.owner), body: { rating: 4, comment: 'Another review' } })).status, 409);
    assert.equal((await request(`/reviews/${reviewId}/helpful`, { method: 'POST', token: token(ids.other) })).status, 200);
    assert.equal((await request(`/reviews/${reviewId}/helpful`, { method: 'POST', token: token(ids.other) })).status, 409);
    assert.equal((await request('/favorites', { method: 'POST', token: token(ids.owner), body: { propertyId: ids.property } })).status, 201);
    assert.equal((await (await request('/favorites', { token: token(ids.owner) })).json()).length, 1);
    assert.equal((await request('/comparisons', { method: 'POST', token: token(ids.owner), body: { propertyId: ids.property } })).status, 201);
    assert.equal((await request('/comparisons', { method: 'DELETE', token: token(ids.owner) })).status, 204);
    assert.equal((await request('/recently-viewed', { method: 'POST', token: token(ids.owner), body: { propertyId: ids.property } })).status, 201);
    assert.equal((await (await request('/recently-viewed', { token: token(ids.owner) })).json()).length, 1);
    assert.equal((await request('/ai/chat', { method: 'POST', body: { messages: [] } })).status, 400);
    assert.equal((await request('/ai/chat', { method: 'POST', body: { messages: [{ role: 'user', content: 'Find suitable homes' }] } })).status, 503);
  });
});
