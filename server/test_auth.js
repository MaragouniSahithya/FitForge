/**
 * FitForge Auth Route Test Script
 * Run: node test_auth.js
 * Requires: server running on port 5000 with a real MONGO_URI
 *
 * This script tests:
 *  1. POST /api/auth/register  — success
 *  2. POST /api/auth/register  — duplicate email
 *  3. POST /api/auth/register  — missing fields
 *  4. POST /api/auth/login     — success
 *  5. POST /api/auth/login     — wrong password
 *  6. POST /api/auth/login     — non-existent user
 */

const BASE = 'http://localhost:5000/api/auth';
const TEST_USER = {
  name: 'Test User',
  email: `testuser_${Date.now()}@fitforge.com`,
  password: 'password123',
};

async function req(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  return { status: res.status, data };
}

function pass(label, status, data) {
  console.log(`\n✅ PASS: ${label}`);
  console.log(`   Status: ${status}`);
  console.log(`   Token:  ${data.token ? data.token.substring(0, 30) + '...' : 'n/a'}`);
  if (data.user) console.log(`   User:   ${JSON.stringify(data.user)}`);
  if (data.message) console.log(`   Msg:    ${data.message}`);
}

function fail(label, status, data, expected) {
  console.log(`\n❌ FAIL: ${label}`);
  console.log(`   Expected status ${expected}, got ${status}`);
  console.log(`   Response: ${JSON.stringify(data)}`);
}

async function runTests() {
  console.log('=== FitForge Auth Route Tests ===\n');
  let savedToken = null;

  // 1. Register success
  {
    const { status, data } = await req('/register', TEST_USER);
    if (status === 201 && data.token) {
      pass('Register — success', status, data);
      savedToken = data.token;
    } else {
      fail('Register — success', status, data, 201);
    }
  }

  // 2. Register — duplicate email
  {
    const { status, data } = await req('/register', TEST_USER);
    if (status === 409) {
      pass('Register — duplicate email (409)', status, data);
    } else {
      fail('Register — duplicate email', status, data, 409);
    }
  }

  // 3. Register — missing fields
  {
    const { status, data } = await req('/register', { email: 'bad@x.com' });
    if (status === 400) {
      pass('Register — missing fields (400)', status, data);
    } else {
      fail('Register — missing fields', status, data, 400);
    }
  }

  // 4. Login — success
  {
    const { status, data } = await req('/login', {
      email: TEST_USER.email,
      password: TEST_USER.password,
    });
    if (status === 200 && data.token) {
      pass('Login — success', status, data);
    } else {
      fail('Login — success', status, data, 200);
    }
  }

  // 5. Login — wrong password
  {
    const { status, data } = await req('/login', {
      email: TEST_USER.email,
      password: 'wrongpassword',
    });
    if (status === 401) {
      pass('Login — wrong password (401)', status, data);
    } else {
      fail('Login — wrong password', status, data, 401);
    }
  }

  // 6. Login — non-existent user
  {
    const { status, data } = await req('/login', {
      email: 'nobody@fitforge.com',
      password: 'anything',
    });
    if (status === 401) {
      pass('Login — non-existent user (401)', status, data);
    } else {
      fail('Login — non-existent user', status, data, 401);
    }
  }

  console.log('\n=== Tests Complete ===');
}

runTests().catch(console.error);
