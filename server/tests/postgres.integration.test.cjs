const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');
const { randomUUID } = require('node:crypto');

const testUrl = process.env.TEST_DATABASE_URL;
if (testUrl) {
  const databaseName = new URL(testUrl).pathname.replace(/^\//, '').split('?')[0];
  if (!/(?:^|[_-])test(?:$|[_-])/i.test(databaseName)) {
    throw new Error('Refusing PostgreSQL integration tests: TEST_DATABASE_URL database name must clearly end with or contain _test');
  }
}

test('PostgreSQL-backed PropertyHub workflows and search constraints', { skip: testUrl ? false : 'Set TEST_DATABASE_URL to an isolated PostgreSQL database whose name contains test' }, async (t) => {
  process.env.JWT_SECRET = 'phase5-postgres-test-secret-material-with-unique-characters';
  const { PrismaClient } = require('@prisma/client');
  const jwtSecret = process.env.JWT_SECRET;
  const prisma = new PrismaClient({ datasourceUrl: testUrl });
  const prefix = `phase5-${randomUUID()}`;
  const identities = [
    { name: 'Owner', role: 'seller', email: `${prefix}-owner@example.test` },
    { name: 'Other seller', role: 'seller', email: `${prefix}-other@example.test` },
    { name: 'Administrator', role: 'admin', email: `${prefix}-admin@example.test` },
  ];
  const propertyIds = [];
  let server;

  const cleanup = async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    const properties = propertyIds;
    if (properties.length) {
      await prisma.favorite.deleteMany({ where: { propertyId: { in: properties } } });
      await prisma.comparison.deleteMany({ where: { propertyId: { in: properties } } });
      await prisma.lead.deleteMany({ where: { propertyId: { in: properties } } });
      await prisma.review.deleteMany({ where: { propertyId: { in: properties } } });
      await prisma.property.deleteMany({ where: { id: { in: properties } } });
    }
    await prisma.user.deleteMany({ where: { email: { in: identities.map((item) => item.email) } } });
    await prisma.$disconnect();
  };
  t.after(cleanup);

  await prisma.$connect();
  const passwordHash = await bcrypt.hash('phase-five-integration-password', 4);
  const users = await Promise.all(identities.map((identity) => prisma.user.create({ data: { ...identity, passwordHash } })));
  const [owner, other, admin] = users;
  const createProperty = (overrides) => prisma.property.create({ data: {
    title: `${prefix} ${overrides.approvalStatus}`, price: 12_500_000, location: 'Bandra West', city: 'Mumbai', locality: 'Bandra',
    bedrooms: 2, bathrooms: 2, area: 1100, image: 'https://example.test/property.jpg', type: 'sale', propertyType: 'Apartment',
    description: 'Integration fixture', amenities: ['Parking', 'Gym'], images: [], coordinates: { lat: 19.06, lng: 72.83 },
    approvalStatus: 'approved', constructionStatus: 'ready', sellerInfo: { name: owner.name }, sellerId: owner.id, ...overrides,
  } });
  const approved = await createProperty({ approvalStatus: 'approved' });
  propertyIds.push(approved.id);
  const approvedSecond = await createProperty({ approvalStatus: 'approved', title: `${prefix} second approved`, price: 15_000_000 });
  propertyIds.push(approvedSecond.id);
  const pending = await createProperty({ approvalStatus: 'pending', title: `${prefix} pending`, price: 8_000_000, city: 'Pune', propertyType: 'Villa' });
  propertyIds.push(pending.id);

  const { createApp } = require('../dist/app.js');
  const app = createApp({ prisma, jwtSecret, aiApiKey: '' });
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const request = (path, { method = 'GET', token, body } = {}) => fetch(base + path, { method, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const login = async (identity) => {
    const response = await request('/auth/login', { method: 'POST', body: { email: identity.email, password: 'phase-five-integration-password' } });
    assert.equal(response.status, 200);
    return (await response.json()).token;
  };
  const ownerToken = await login(identities[0]);
  const otherToken = await login(identities[1]);
  const adminToken = await login(identities[2]);

  assert.equal((await request('/health/live')).status, 200);
  assert.equal((await request('/health/ready')).status, 200);
  const guestPage = await (await request(`/properties?city=MUM&limit=1&sort=priceAsc`)).json();
  assert.equal(guestPage.pagination.total, 2);
  assert.equal(guestPage.data[0].id, approved.id);
  const secondPage = await (await request('/properties?city=MUM&limit=1&page=2&sort=priceAsc')).json();
  assert.equal(secondPage.pagination.hasPreviousPage, true);
  assert.equal(secondPage.data[0].id, approvedSecond.id);
  assert.equal((await request(`/properties/${pending.id}`)).status, 404);
  assert.equal((await request(`/properties/${pending.id}`, { token: ownerToken })).status, 200);
  assert.equal((await request(`/properties/${pending.id}`, { method: 'PATCH', token: otherToken, body: { title: 'forbidden' } })).status, 403);
  const sellerDashboard = await (await request('/seller/dashboard?page=1&limit=1', { token: ownerToken })).json();
  assert.equal(sellerDashboard.summary.totalListings, 3);
  assert.deepEqual(sellerDashboard.summary.listingsByStatus, { pending: 1, approved: 2, rejected: 0, other: 0 });
  assert.equal(sellerDashboard.listings.pagination.total, 3);
  const adminDashboard = await (await request('/admin/dashboard?page=1&pendingPage=1&limit=1', { token: adminToken })).json();
  assert.equal(adminDashboard.summary.totalListings, 3);
  assert.equal(adminDashboard.pending.pagination.total, 1);
  assert.equal(adminDashboard.pending.data[0].id, pending.id);
  const analytics = await (await request('/admin/analytics', { token: adminToken })).json();
  assert.equal(analytics.summary.totalProperties, 3);
  assert.equal(analytics.pricesByType.find((row) => row.type === 'sale').count, 3);
  assert.equal((await request(`/admin/properties/${pending.id}/moderation`, { method: 'PATCH', token: ownerToken, body: { approvalStatus: 'approved' } })).status, 403);
  assert.equal((await request(`/admin/properties/${pending.id}/moderation`, { method: 'PATCH', token: adminToken, body: { approvalStatus: 'approved' } })).status, 200);

  const leadResponse = await request('/leads', { method: 'POST', body: { propertyId: approved.id, buyerName: 'Integration Buyer', buyerEmail: `${prefix}-buyer@example.test`, buyerPhone: '+1 202 555 0199' } });
  assert.equal(leadResponse.status, 201);
  const lead = await prisma.lead.findFirst({ where: { propertyId: approved.id } });
  assert.equal(lead.sellerId, owner.id);
  assert.equal((await prisma.property.findUnique({ where: { id: approved.id } })).enquiries, 1);
  const sellerSummaryAfterLead = await (await request('/seller/dashboard?limit=1', { token: ownerToken })).json();
  assert.equal(sellerSummaryAfterLead.summary.leadsByStatus.new, 1);
  assert.equal(sellerSummaryAfterLead.summary.totalEnquiries, 1);
  assert.equal((await request(`/properties/${approved.id}/view`, { method: 'POST' })).status, 200);
  assert.equal((await prisma.property.findUnique({ where: { id: approved.id } })).views, 1);
  assert.equal((await (await request('/leads', { token: ownerToken })).json()).length, 1);
  assert.equal((await (await request('/leads', { token: otherToken })).json()).length, 0);

  const newUserIdentity = { name: 'New property owner', email: `${prefix}-new-owner@example.test`, password: 'new-owner-integration-password' };
  const registration = await request('/auth/signup', { method: 'POST', body: newUserIdentity });
  assert.equal(registration.status, 200);
  const registered = await registration.json();
  assert.equal(registered.user.role, 'user');
  identities.push({ email: newUserIdentity.email });
  const newOwnerToken = registered.token;
  const newOwnerPropertyResponse = await request('/properties', { method: 'POST', token: newOwnerToken, body: {
    title: `${prefix} new owner listing`, price: 9_000_000, location: 'Bandra West', city: 'Mumbai', locality: 'Bandra',
    bedrooms: 2, bathrooms: 2, area: 900, image: 'https://example.test/new-owner-property.jpg', type: 'sale', propertyType: 'Apartment',
    coordinates: { lat: 19.06, lng: 72.83 }, sellerInfo: { phone: '+1 202 555 0144', type: 'owner' },
  } });
  assert.equal(newOwnerPropertyResponse.status, 201);
  const newOwnerProperty = await newOwnerPropertyResponse.json();
  propertyIds.push(newOwnerProperty.id);
  assert.equal(newOwnerProperty.sellerId, registered.user.id);
  const newOwnerDatabaseUser = await prisma.user.findUnique({ where: { id: registered.user.id } });
  assert.equal(newOwnerDatabaseUser.role, 'user');
  assert.equal((await request(`/admin/properties/${newOwnerProperty.id}/moderation`, { method: 'PATCH', token: adminToken, body: { approvalStatus: 'approved' } })).status, 200);
  const newOwnerEnquiry = await request('/leads', { method: 'POST', body: { propertyId: newOwnerProperty.id, buyerName: 'Another buyer', buyerEmail: `${prefix}-new-buyer@example.test`, buyerPhone: '+1 202 555 0145' } });
  assert.equal(newOwnerEnquiry.status, 201);
  const newOwnerLead = await prisma.lead.findFirst({ where: { propertyId: newOwnerProperty.id } });
  assert.equal(newOwnerLead.sellerId, registered.user.id);
  assert.equal((await (await request('/leads', { token: newOwnerToken })).json()).length, 1);
  assert.equal((await (await request('/leads', { token: otherToken })).json()).length, 0);
  assert.equal((await request(`/leads/${newOwnerLead.id}`, { method: 'PATCH', token: otherToken, body: { status: 'closed' } })).status, 403);
  assert.equal((await request(`/leads/${lead.id}`, { method: 'PATCH', token: ownerToken, body: { status: 'contacted' } })).status, 200);
  assert.equal((await request(`/leads/${newOwnerLead.id}`, { method: 'PATCH', token: newOwnerToken, body: { status: 'contacted' } })).status, 200);
  const newOwnerDashboard = await (await request('/seller/dashboard?limit=10', { token: newOwnerToken })).json();
  assert.equal(newOwnerDashboard.summary.totalListings, 1);
  assert.equal(newOwnerDashboard.summary.totalLeads, 1);
  assert.equal(newOwnerDashboard.summary.leadsByStatus.contacted, 1);
  assert.equal((await (await request('/leads', { token: adminToken })).json()).length, 2);
  assert.equal((await request(`/leads/${newOwnerLead.id}`, { method: 'PATCH', token: adminToken, body: { status: 'closed' } })).status, 200);
  assert.equal((await request(`/leads/${newOwnerLead.id}`, { method: 'PATCH', body: { status: 'contacted' } })).status, 401);

  const reviewBody = { rating: 5, comment: 'Excellent integration-test property' };
  const reviewResponse = await request(`/properties/${approved.id}/reviews`, { method: 'POST', token: ownerToken, body: reviewBody });
  assert.equal(reviewResponse.status, 201);
  const review = await reviewResponse.json();
  assert.equal((await request(`/properties/${approved.id}/reviews`, { method: 'POST', token: ownerToken, body: reviewBody })).status, 409);
  assert.equal((await request(`/reviews/${review.id}/helpful`, { method: 'POST', token: otherToken })).status, 200);
  assert.equal((await request(`/reviews/${review.id}/helpful`, { method: 'POST', token: otherToken })).status, 409);

  assert.equal((await request('/favorites', { method: 'POST', token: ownerToken, body: { propertyId: approved.id } })).status, 201);
  assert.equal((await prisma.favorite.count({ where: { userId: owner.id, propertyId: approved.id } })), 1);
  const collectionProperties = await (await request(`/properties?ids=${approved.id},${pending.id}&limit=2`, { token: ownerToken })).json();
  assert.deepEqual(new Set(collectionProperties.data.map((property) => property.id)), new Set([approved.id, pending.id]));
  assert.equal((await request('/comparisons', { method: 'POST', token: ownerToken, body: { propertyId: approved.id } })).status, 201);
  assert.equal(await prisma.comparison.count({ where: { userId: owner.id, propertyId: approved.id } }), 1);
  assert.equal((await request('/recently-viewed', { method: 'POST', token: ownerToken, body: { propertyId: approved.id } })).status, 201);
  assert.equal(await prisma.recentlyViewed.count({ where: { userId: owner.id, propertyId: approved.id } }), 1);

  const indexRows = await prisma.$queryRaw`SELECT indexname FROM pg_indexes WHERE schemaname = current_schema() AND tablename = 'Property' AND indexname LIKE 'Property_approvalStatus_%'`;
  assert.ok(indexRows.length >= 5, 'search indexes should exist after test migrations');
});
