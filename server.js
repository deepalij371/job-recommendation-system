import express from 'express';
import cors from 'cors';
import { runQuery, verifyConnection } from './db.js';
import {
  mockSkills,
  mockCompanies,
  mockJobs,
  mockUsers,
  mockHasSkills,
  mockRequires,
  mockApplied,
} from './mockDb.js';

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// In-Memory Mutatable State for Demo Mode Fallback
let liveDbEnabled = false;
let demoUsers = JSON.parse(JSON.stringify(mockUsers));
let demoHasSkills = JSON.parse(JSON.stringify(mockHasSkills));
let demoApplied = JSON.parse(JSON.stringify(mockApplied));

async function updateDbStatus() {
  if (!process.env.COGNODB_URI) {
    liveDbEnabled = false;
    return { isConnected: false, error: 'COGNODB_URI is not set.' };
  }
  const status = await verifyConnection();
  liveDbEnabled = status.isConnected;
  return status;
}

// 1. Health and Connection Status Endpoint
app.get('/api/status', async (req, res) => {
  const status = await updateDbStatus();
  res.json({
    liveDbEnabled,
    connection: {
      uri: process.env.COGNODB_URI || 'not set',
      user: process.env.COGNODB_USER || 'cognodb',
      isConnected: status.isConnected,
      error: status.error,
    },
  });
});

// 2. GET Users
app.get('/api/users', async (req, res) => {
  await updateDbStatus();
  if (liveDbEnabled) {
    try {
      const result = await runQuery(`
        MATCH (u:User)
        OPTIONAL MATCH (u)-[:HAS_SKILL]->(s:Skill)
        RETURN u, collect(s) AS skills
      `);
      const users = result.records.map(record => {
        const u = record.get('u').properties;
        const skills = record.get('skills').map(s => s ? s.properties : null).filter(Boolean);
        return { ...u, skills };
      });
      return res.json(users);
    } catch (error) {
      console.error('Error fetching users from Live DB, falling back:', error.message);
    }
  }

  const users = demoUsers.map(u => {
    const skillIds = demoHasSkills.filter(hs => hs.userId === u.id).map(hs => hs.skillId);
    const skills = mockSkills.filter(s => skillIds.includes(s.id));
    return { ...u, skills };
  });
  res.json(users);
});

// 3. GET User Profile details
app.get('/api/users/:id', async (req, res) => {
  const userId = req.params.id;
  await updateDbStatus();

  if (liveDbEnabled) {
    try {
      const result = await runQuery(`
        MATCH (u:User { id: $userId })
        OPTIONAL MATCH (u)-[:HAS_SKILL]->(s:Skill)
        OPTIONAL MATCH (u)-[:APPLIED_FOR]->(j:Job)
        RETURN u, collect(DISTINCT s) AS skills, collect(DISTINCT j.id) AS appliedJobIds
      `, { userId });

      if (result.records.length > 0) {
        const record = result.records[0];
        const user = record.get('u').properties;
        const skills = record.get('skills').map(s => s ? s.properties : null).filter(Boolean);
        const appliedJobIds = record.get('appliedJobIds');
        return res.json({ ...user, skills, appliedJobIds });
      } else {
        return res.status(404).json({ error: 'User not found' });
      }
    } catch (error) {
      console.error('Live DB query error, falling back:', error.message);
    }
  }

  const user = demoUsers.find(u => u.id === userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const skillIds = demoHasSkills.filter(hs => hs.userId === userId).map(hs => hs.skillId);
  const skills = mockSkills.filter(s => skillIds.includes(s.id));
  const appliedJobIds = demoApplied.filter(a => a.userId === userId).map(a => a.jobId);

  res.json({ ...user, skills, appliedJobIds });
});

// 4. POST Update User Skills
app.post('/api/users/:id/skills', async (req, res) => {
  const userId = req.params.id;
  const { skillIds } = req.body;

  if (!Array.isArray(skillIds)) {
    return res.status(400).json({ error: 'skillIds must be an array' });
  }

  await updateDbStatus();

  if (liveDbEnabled) {
    try {
      await runQuery(`
        MATCH (u:User { id: $userId })
        OPTIONAL MATCH (u)-[r:HAS_SKILL]->()
        DELETE r
      `, { userId });

      for (const skillId of skillIds) {
        await runQuery(`
          MATCH (u:User { id: $userId }), (s:Skill { id: $skillId })
          CREATE (u)-[:HAS_SKILL]->(s)
        `, { userId, skillId });
      }

      return res.json({ success: true, message: 'Skills updated successfully in CognoDB!' });
    } catch (error) {
      console.error('Error updating live skills, trying fallback:', error.message);
    }
  }

  demoHasSkills = demoHasSkills.filter(hs => hs.userId !== userId);
  skillIds.forEach(skillId => {
    demoHasSkills.push({ userId, skillId });
  });

  res.json({ success: true, message: 'Skills updated successfully (Demo Mode/Mock Store)' });
});

// 5. GET Jobs list
app.get('/api/jobs', async (req, res) => {
  await updateDbStatus();

  if (liveDbEnabled) {
    try {
      const result = await runQuery(`
        MATCH (j:Job)
        MATCH (c:Company)-[:POSTS]->(j)
        OPTIONAL MATCH (j)-[:REQUIRES]->(s:Skill)
        RETURN j, c, collect(s) AS requiredSkills
      `);

      const jobs = result.records.map(record => {
        const j = record.get('j').properties;
        const c = record.get('c').properties;
        const requiredSkills = record.get('requiredSkills').map(s => s ? s.properties : null).filter(Boolean);
        return { ...j, company: c, requiredSkills };
      });
      return res.json(jobs);
    } catch (error) {
      console.error('Error fetching jobs, falling back:', error.message);
    }
  }

  const jobs = mockJobs.map(j => {
    const company = mockCompanies.find(c => c.id === j.companyId);
    const reqSkills = mockRequires.filter(r => r.jobId === j.id).map(r => r.skillId);
    const requiredSkills = mockSkills.filter(s => reqSkills.includes(s.id));
    return { ...j, company, requiredSkills };
  });
  res.json(jobs);
});

// 6. POST Apply for job
app.post('/api/jobs/:id/apply', async (req, res) => {
  const jobId = req.params.id;
  const { userId } = req.body;

  if (!userId) return res.status(400).json({ error: 'userId is required' });

  await updateDbStatus();

  if (liveDbEnabled) {
    try {
      await runQuery(`
        MATCH (u:User { id: $userId }), (j:Job { id: $jobId })
        MERGE (u)-[:APPLIED_FOR]->(j)
      `, { userId, jobId });
      return res.json({ success: true, message: 'Applied successfully in CognoDB!' });
    } catch (error) {
      console.error('Error applying in live DB, using fallback:', error.message);
    }
  }

  const alreadyApplied = demoApplied.some(a => a.userId === userId && a.jobId === jobId);
  if (!alreadyApplied) {
    demoApplied.push({ userId, jobId });
  }
  res.json({ success: true, message: 'Applied successfully (Demo Mode/Mock Store)' });
});

// 7. GET Skill-based recommendations
app.get('/api/users/:id/recommendations/skills', async (req, res) => {
  const userId = req.params.id;
  await updateDbStatus();

  if (liveDbEnabled) {
    try {
      const result = await runQuery(`
        MATCH (u:User { id: $userId })
        MATCH (j:Job)
        MATCH (c:Company)-[:POSTS]->(j)
        MATCH (j)-[:REQUIRES]->(s:Skill)
        OPTIONAL MATCH (u)-[:HAS_SKILL]->(s)
        WITH j, c, s, u, (CASE WHEN (u)-[:HAS_SKILL]->(s) THEN 1 ELSE 0 END) AS hasIt
        WITH j, c, count(s) AS totalSkills, sum(hasIt) AS matchedSkillsCount, collect(s) AS allSkills, collect(CASE WHEN hasIt = 1 THEN s ELSE null END) AS matchedSkills
        RETURN j, c, totalSkills, matchedSkillsCount, allSkills, [x IN matchedSkills WHERE x IS NOT NULL] AS matchedSkills,
               (case when totalSkills > 0 then (toFloat(matchedSkillsCount) / totalSkills) * 100 else 0.0 end) AS matchPercentage
        ORDER BY matchPercentage DESC, j.title ASC
      `, { userId });

      const recommendations = result.records.map(record => {
        const j = record.get('j').properties;
        const c = record.get('c').properties;
        const totalSkills = record.get('totalSkills').toNumber ? record.get('totalSkills').toNumber() : record.get('totalSkills');
        const matchedSkillsCount = record.get('matchedSkillsCount').toNumber ? record.get('matchedSkillsCount').toNumber() : record.get('matchedSkillsCount');
        const allSkills = record.get('allSkills').map(s => s.properties);
        const matchedSkills = record.get('matchedSkills').map(s => s.properties);
        const matchPercentage = record.get('matchPercentage');

        const missingSkills = allSkills.filter(as => !matchedSkills.some(ms => ms.id === as.id));

        return {
          job: { ...j, company: c },
          totalSkills,
          matchedSkillsCount,
          matchedSkills,
          missingSkills,
          matchPercentage: Math.round(matchPercentage),
        };
      });

      return res.json(recommendations);
    } catch (error) {
      console.error('Error fetching live skill recommendations, falling back:', error.message);
    }
  }

  const userSkillIds = demoHasSkills.filter(hs => hs.userId === userId).map(hs => hs.skillId);

  const recommendations = mockJobs.map(j => {
    const company = mockCompanies.find(c => c.id === j.companyId);
    const reqSkillIds = mockRequires.filter(r => r.jobId === j.id).map(r => r.skillId);
    const requiredSkills = mockSkills.filter(s => reqSkillIds.includes(s.id));

    const matchedSkills = requiredSkills.filter(s => userSkillIds.includes(s.id));
    const missingSkills = requiredSkills.filter(s => !userSkillIds.includes(s.id));

    const totalSkills = requiredSkills.length;
    const matchedSkillsCount = matchedSkills.length;
    const matchPercentage = totalSkills > 0 ? Math.round((matchedSkillsCount / totalSkills) * 100) : 0;

    return {
      job: { ...j, company },
      totalSkills,
      matchedSkillsCount,
      matchedSkills,
      missingSkills,
      matchPercentage,
    };
  }).sort((a, b) => b.matchPercentage - a.matchPercentage || a.job.title.localeCompare(b.job.title));

  res.json(recommendations);
});

// 8. GET Network-based recommendations
app.get('/api/users/:id/recommendations/network', async (req, res) => {
  const userId = req.params.id;
  await updateDbStatus();

  if (liveDbEnabled) {
    try {
      const result = await runQuery(`
        MATCH (u1:User { id: $userId })
        MATCH (u1)-[:HAS_SKILL]->(s:Skill)<-[:HAS_SKILL]-(u2:User)
        WHERE u1 <> u2
        WITH u1, u2, count(s) AS sharedSkillsCount, collect(s.name) AS sharedSkills
        MATCH (u2)-[:APPLIED_FOR]->(j:Job)
        WHERE NOT (u1)-[:APPLIED_FOR]->(j)
        MATCH (c:Company)-[:POSTS]->(j)
        RETURN j, c, collect({ peerName: u2.name, sharedSkills: sharedSkills }) AS peers, sum(sharedSkillsCount) AS recommendationScore
        ORDER BY recommendationScore DESC
      `, { userId });

      const recommendations = result.records.map(record => {
        const j = record.get('j').properties;
        const c = record.get('c').properties;
        const peers = record.get('peers');
        const recommendationScore = record.get('recommendationScore').toNumber ? record.get('recommendationScore').toNumber() : record.get('recommendationScore');

        return {
          job: { ...j, company: c },
          peers,
          recommendationScore,
        };
      });

      return res.json(recommendations);
    } catch (error) {
      console.error('Error fetching network recommendations, falling back:', error.message);
    }
  }

  const userSkillIds = demoHasSkills.filter(hs => hs.userId === userId).map(hs => hs.skillId);
  const userAppliedJobIds = demoApplied.filter(a => a.userId === userId).map(a => a.jobId);

  const peersMap = {};
  demoUsers.forEach(peer => {
    if (peer.id === userId) return;
    const peerSkillIds = demoHasSkills.filter(hs => hs.userId === peer.id).map(hs => hs.skillId);
    const sharedSkillIds = peerSkillIds.filter(id => userSkillIds.includes(id));

    if (sharedSkillIds.length > 0) {
      const sharedSkills = mockSkills.filter(s => sharedSkillIds.includes(s.id)).map(s => s.name);
      peersMap[peer.id] = {
        peerName: peer.name,
        sharedSkills,
        sharedCount: sharedSkillIds.length,
      };
    }
  });

  const recommendedJobs = {};
  demoApplied.forEach(app => {
    if (peersMap[app.userId]) {
      const { jobId, userId: peerId } = app;
      if (userAppliedJobIds.includes(jobId)) return;

      const peerInfo = peersMap[peerId];
      if (!recommendedJobs[jobId]) {
        recommendedJobs[jobId] = {
          job: mockJobs.find(jb => jb.id === jobId),
          peers: [],
          recommendationScore: 0,
        };
      }
      recommendedJobs[jobId].peers.push({
        peerName: peerInfo.peerName,
        sharedSkills: peerInfo.sharedSkills,
      });
      recommendedJobs[jobId].recommendationScore += peerInfo.sharedCount;
    }
  });

  const results = Object.values(recommendedJobs).map(item => {
    const company = mockCompanies.find(c => c.id === item.job.companyId);
    return {
      job: { ...item.job, company },
      peers: item.peers,
      recommendationScore: item.recommendationScore,
    };
  }).sort((a, b) => b.recommendationScore - a.recommendationScore);

  res.json(results);
});

// 9. GET Connection pathfinding
app.get('/api/users/:id/path/:companyId', async (req, res) => {
  const userId = req.params.id;
  const companyId = req.params.companyId;
  await updateDbStatus();

  if (liveDbEnabled) {
    try {
      const result = await runQuery(`
        MATCH (u:User { id: $userId }), (c:Company { id: $companyId })
        MATCH path = shortestPath((u)-[:HAS_SKILL|REQUIRES|POSTS|APPLIED_FOR*1..5]-(c))
        RETURN path
      `, { userId, companyId });

      if (result.records.length > 0) {
        const record = result.records[0];
        const path = record.get('path');

        const nodes = [];
        const edges = [];

        path.segments.forEach((segment, idx) => {
          if (idx === 0) {
            nodes.push({
              id: segment.start.properties.id,
              label: segment.start.labels[0],
              name: segment.start.properties.name || segment.start.properties.title,
            });
          }
          nodes.push({
            id: segment.end.properties.id,
            label: segment.end.labels[0],
            name: segment.end.properties.name || segment.end.properties.title,
          });
          edges.push({
            type: segment.relationship.type,
            from: segment.start.properties.id,
            to: segment.end.properties.id,
          });
        });

        return res.json({ found: true, path: { nodes, edges } });
      } else {
        return res.json({ found: false, message: 'No connection path found.' });
      }
    } catch (error) {
      console.error('Error finding path in live DB, using fallback:', error.message);
    }
  }

  const user = demoUsers.find(u => u.id === userId);
  const company = mockCompanies.find(c => c.id === companyId);
  if (!user || !company) return res.status(404).json({ error: 'User or Company not found' });

  const nodesMap = {};
  const adj = {};

  const addNode = (id, label, name) => {
    nodesMap[id] = { id, label, name };
    if (!adj[id]) adj[id] = [];
  };

  const addEdge = (u, v, type) => {
    if (!adj[u]) adj[u] = [];
    if (!adj[v]) adj[v] = [];
    adj[u].push({ neighbor: v, type });
    adj[v].push({ neighbor: u, type });
  };

  demoUsers.forEach(u => addNode(u.id, 'User', u.name));
  mockCompanies.forEach(c => addNode(c.id, 'Company', c.name));
  mockJobs.forEach(j => {
    addNode(j.id, 'Job', j.title);
    addEdge(j.companyId, j.id, 'POSTS');
  });
  mockSkills.forEach(s => addNode(s.id, 'Skill', s.name));

  demoHasSkills.forEach(hs => addEdge(hs.userId, hs.skillId, 'HAS_SKILL'));
  mockRequires.forEach(req => addEdge(req.jobId, req.skillId, 'REQUIRES'));
  demoApplied.forEach(app => addEdge(app.userId, app.jobId, 'APPLIED_FOR'));

  const queue = [[userId]];
  const visited = new Set([userId]);
  let foundPath = null;

  while (queue.length > 0) {
    const currentPath = queue.shift();
    const lastNode = currentPath[currentPath.length - 1];

    if (lastNode === companyId) {
      foundPath = currentPath;
      break;
    }

    const neighbors = adj[lastNode] || [];
    for (const edge of neighbors) {
      if (!visited.has(edge.neighbor)) {
        visited.add(edge.neighbor);
        queue.push([...currentPath, edge.neighbor]);
      }
    }
  }

  if (foundPath) {
    const nodes = foundPath.map(id => nodesMap[id]);
    const edges = [];
    for (let i = 0; i < foundPath.length - 1; i++) {
      const from = foundPath[i];
      const to = foundPath[i + 1];
      const edgeInfo = adj[from].find(e => e.neighbor === to);
      edges.push({
        type: edgeInfo.type,
        from,
        to,
      });
    }
    res.json({ found: true, path: { nodes, edges } });
  } else {
    res.json({ found: false, message: 'No connection path found.' });
  }
});

// 10. GET All Skills
app.get('/api/skills', (req, res) => {
  res.json(mockSkills);
});

// 11. GET All Companies
app.get('/api/companies', (req, res) => {
  res.json(mockCompanies);
});

// Static files server for single-page application
app.use(express.static('public'));

app.listen(port, () => {
  console.log(`Backend Server running on port ${port}`);
});
export default app;
