import { runQuery, closeDriver, verifyConnection } from './db.js';
import {
  mockSkills,
  mockCompanies,
  mockJobs,
  mockUsers,
  mockHasSkills,
  mockRequires,
  mockApplied,
} from './mockDb.js';

async function seed() {
  console.log('Starting CognoDB Database seeding...');

  const connection = await verifyConnection();
  if (!connection.isConnected) {
    console.error('Error: Could not connect to CognoDB for seeding.');
    console.error('Details:', connection.error);
    process.exit(1);
  }

  console.log('Successfully connected to CognoDB. Clearing existing graph...');

  await runQuery('MATCH (n) DETACH DELETE n');
  console.log('Database cleared.');

  console.log('Seeding Skills...');
  for (const skill of mockSkills) {
    await runQuery(
      `
      CREATE (s:Skill { id: $id, name: $name, category: $category })
      `,
      skill
    );
  }

  console.log('Seeding Companies...');
  for (const company of mockCompanies) {
    await runQuery(
      `
      CREATE (c:Company { id: $id, name: $name, industry: $industry, size: $size })
      `,
      company
    );
  }

  console.log('Seeding Jobs and Company relationships...');
  for (const job of mockJobs) {
    await runQuery(
      `
      CREATE (j:Job { id: $id, title: $title, salary: $salary, location: $location, type: $type })
      `,
      job
    );

    await runQuery(
      `
      MATCH (c:Company { id: $companyId }), (j:Job { id: $jobId })
      CREATE (c)-[:POSTS]->(j)
      `,
      { companyId: job.companyId, jobId: job.id }
    );
  }

  console.log('Seeding Users...');
  for (const user of mockUsers) {
    await runQuery(
      `
      CREATE (u:User { id: $id, name: $name, title: $title, email: $email, experience: $experience })
      `,
      user
    );
  }

  console.log('Seeding HAS_SKILL relationships...');
  for (const hasSkill of mockHasSkills) {
    await runQuery(
      `
      MATCH (u:User { id: $userId }), (s:Skill { id: $skillId })
      CREATE (u)-[:HAS_SKILL]->(s)
      `,
      hasSkill
    );
  }

  console.log('Seeding REQUIRES relationships...');
  for (const req of mockRequires) {
    await runQuery(
      `
      MATCH (j:Job { id: $jobId }), (s:Skill { id: $skillId })
      CREATE (j)-[:REQUIRES]->(s)
      `,
      req
    );
  }

  console.log('Seeding APPLIED_FOR relationships...');
  for (const app of mockApplied) {
    await runQuery(
      `
      MATCH (u:User { id: $userId }), (j:Job { id: $jobId })
      CREATE (u)-[:APPLIED_FOR]->(j)
      `,
      app
    );
  }

  console.log('Database seeding successfully completed!');
}

seed()
  .catch((err) => {
    console.error('Fatal error during seeding:', err);
    process.exit(1);
  })
  .finally(async () => {
    await closeDriver();
  });
