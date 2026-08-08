import assert from 'assert';
import http from 'http';
import { spawn } from 'child_process';

let serverProcess = null;

// Helper to wait
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Helper to make HTTP requests
const getJSON = (url) => {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error(`Failed to parse response from ${url}: ${data}`));
        }
      });
    }).on('error', reject);
  });
};

const postJSON = (url, payload) => {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const options = {
      hostname: parsedUrl.hostname,
      port: parsedUrl.port,
      path: parsedUrl.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error(`Failed to parse response: ${data}`));
        }
      });
    });

    req.on('error', reject);
    req.write(JSON.stringify(payload));
    req.end();
  });
};

async function runTests() {
  console.log('--- Starting Automated Integration Test Suite ---');

  // 1. Spin up the server
  console.log('Starting API server on port 5000...');
  serverProcess = spawn('node', ['server.js'], { stdio: 'inherit' });
  await sleep(2000); // Wait for server to start

  const baseUrl = 'http://localhost:5000/api';

  try {
    // 2. Verify Status Endpoint
    console.log('Testing GET /api/status...');
    const status = await getJSON(`${baseUrl}/status`);
    assert.strictEqual(typeof status.liveDbEnabled, 'boolean');
    assert.strictEqual(status.connection.user, 'cognodb');
    console.log('✓ GET /api/status passed.');

    // 3. Verify Users Endpoint
    console.log('Testing GET /api/users...');
    const users = await getJSON(`${baseUrl}/users`);
    assert.ok(Array.isArray(users));
    assert.ok(users.length > 0);
    assert.strictEqual(users[0].id, 'u_alice');
    console.log('✓ GET /api/users passed.');

    // 4. Verify Single User Details
    console.log('Testing GET /api/users/u_alice...');
    const alice = await getJSON(`${baseUrl}/users/u_alice`);
    assert.strictEqual(alice.id, 'u_alice');
    assert.ok(Array.isArray(alice.skills));
    assert.ok(alice.skills.some(s => s.id === 'sk_python'));
    console.log('✓ GET /api/users/u_alice passed.');

    // 5. Verify Skill-Based Recommendations (2-Hop matching)
    console.log('Testing GET /api/users/u_alice/recommendations/skills...');
    const recs = await getJSON(`${baseUrl}/users/u_alice/recommendations/skills`);
    assert.ok(Array.isArray(recs));
    assert.ok(recs.length > 0);
    // Alice has Python, PyTorch, and Graph. Senior AI Research Engineer needs Python, PyTorch, and Graph.
    const topMatch = recs[0];
    assert.strictEqual(topMatch.job.id, 'j_ai_eng');
    assert.strictEqual(topMatch.matchPercentage, 100);
    console.log('✓ GET /api/users/:id/recommendations/skills passed.');

    // 6. Verify Collaborative Network recommendations (4-Hop similarity matching)
    console.log('Testing GET /api/users/u_alice/recommendations/network...');
    const netRecs = await getJSON(`${baseUrl}/users/u_alice/recommendations/network`);
    assert.ok(Array.isArray(netRecs));
    console.log('✓ GET /api/users/:id/recommendations/network passed.');

    // 7. Verify Shortest Path solver
    console.log('Testing GET /api/users/u_alice/path/c_wexa...');
    const pathInfo = await getJSON(`${baseUrl}/users/u_alice/path/c_wexa`);
    assert.ok(pathInfo.found);
    assert.ok(pathInfo.path.nodes.length > 1);
    console.log('✓ GET /api/users/:id/path/:companyId passed.');

    // 8. Verify Skills update (POST)
    console.log('Testing POST /api/users/u_alice/skills (Mutations)...');
    const updateRes = await postJSON(`${baseUrl}/users/u_alice/skills`, { skillIds: ['sk_python'] });
    assert.ok(updateRes.success);

    // Check that skills got updated
    const updatedAlice = await getJSON(`${baseUrl}/users/u_alice`);
    assert.strictEqual(updatedAlice.skills.length, 1);
    assert.strictEqual(updatedAlice.skills[0].id, 'sk_python');
    console.log('✓ POST /api/users/:id/skills passed.');

    console.log('\n=============================================');
    console.log('🎉 ALL INTEGRATION TESTS PASSED SUCCESSFULLY! 🎉');
    console.log('=============================================');
    process.exit(0);

  } catch (error) {
    console.error('\n❌ TEST SUITE FAILED:', error.message);
    if (error.stack) {
      console.error(error.stack);
    }
    process.exit(1);
  } finally {
    if (serverProcess) {
      serverProcess.kill();
    }
  }
}

runTests();
