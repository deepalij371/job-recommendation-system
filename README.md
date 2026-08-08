# WEXA Connect 🚀
### Graph-Powered Job Recommendation & Relationship Discovery System

**WEXA Connect** is a high-performance, polished graph-backed career relationship application powered by **CognoDB Cloud** (speaking openCypher over Bolt protocol) and Node.js / React.

The system implements advanced career matching, peer-network collaborative filtering recommendations, and dynamic shortest-path professional network routing to connect candidate profiles to target hiring organizations in milliseconds.

---

## 💡 Why a Graph Database?
Traditional relational databases (RDBMS) struggle significantly when dealing with deeply connected data. Here is why a graph database is the superior, natural choice for **WEXA Connect**:

1. **Elimination of Join Tables (Index-Free Adjacency)**:
   - In a relational schema, to link a `User` to a `Company` via their `Skills` and `Jobs`, you need multiple heavy tables: `Users`, `User_Skills`, `Skills`, `Job_Requirements`, `Jobs`, and `Companies`.
   - To compute recommendations, an RDBMS must perform multiple recursive nested loop index scans (Joins). As the dataset grows, query latency increases exponentially.
   - CognoDB uses **Index-Free Adjacency**—each node acts as a micro-index containing direct physical pointers to its neighbors. Traversing connections is an $O(1)$ pointer chase rather than a multi-table scan, keeping queries lightning-fast.

2. **Arbitrary-Length Path Finding**:
   - Finding professional referral networks (e.g., *"How am I connected to TechCorp?"*) requires arbitrary-length paths.
   - In SQL, this requires extremely complex, verbose, and slow **Recursive Common Table Expressions (CTEs)**.
   - In Cypher, it is solved in a single clean line: `shortestPath((u:User)-[*1..5]-(c:Company))`.

3. **Dynamic Schema Flexibility**:
   - Professional attributes change fast. Graph databases allow nodes and relationships to be updated, added, or deleted instantly without planning migrations, lockouts, or modifying rigid table column schemas.

---

## 📊 Graph Data Model (Ontology)
The application is backed by a rich, multi-layered career graph:

```text
         [APPLIED_FOR]
       /---------------\
      v                 \
  (:User) ---------[HAS_SKILL]--------> (:Skill)
                            ^
                            | [REQUIRES]
                            |
  (:Company) -----[POSTS]-----> (:Job)
```

### Node Labels
* **`User`**: Job candidates (e.g., Alice Chen, Bob Smith)
* **`Skill`**: Technologies and competencies (e.g., Python, React, Graph Databases)
* **`Job`**: Active openings posted by hiring companies (e.g., Senior AI Research Engineer)
* **`Company`**: Sponsoring organizations (e.g., Wexa AI, TechCorp)

### Relationship Types
* **`User -[:HAS_SKILL]-> Skill`**: Associates a candidate with their capabilities.
* **`Job -[:REQUIRES]-> Skill`**: Specifies skills required for an opening.
* **`Company -[:POSTS]-> Job`**: Represents which company is hiring.
* **`User -[:APPLIED_FOR]-> Job`**: Tracks user applications.

---

## 🛠️ Main Cypher Queries Explained

### 1. Skill-Based Job Recommendation (2-Hop Traversal)
Calculates real-time percentage matches for any candidate by matching user skills against requirements, sorting by highest suitability.
```cypher
MATCH (u:User { id: $userId })
MATCH (j:Job)
MATCH (c:Company)-[:POSTS]->(j)
MATCH (j)-[:REQUIRES]->(s:Skill)
OPTIONAL MATCH (u)-[:HAS_SKILL]->(s)
WITH j, c, s, u, (CASE WHEN (u)-[:HAS_SKILL]->(s) THEN 1 ELSE 0 END) AS hasIt
WITH j, c, count(s) AS totalSkills, sum(hasIt) AS matchedSkillsCount,
     collect(s) AS allSkills, collect(CASE WHEN hasIt = 1 THEN s ELSE null END) AS matchedSkills
RETURN j, c, totalSkills, matchedSkillsCount, allSkills,
       [x IN matchedSkills WHERE x IS NOT NULL] AS matchedSkills,
       (case when totalSkills > 0 then (toFloat(matchedSkillsCount) / totalSkills) * 100 else 0.0 end) AS matchPercentage
ORDER BY matchPercentage DESC, j.title ASC
```

### 2. Network-Based Recommendation (4-Hop Collaborative Filtering)
Recommends roles that other candidates with similar skill sets have applied for, helping users discover unlisted network affinity matches.
```cypher
MATCH (u1:User { id: $userId })
MATCH (u1)-[:HAS_SKILL]->(s:Skill)<-[:HAS_SKILL]-(u2:User)
WHERE u1 <> u2
WITH u1, u2, count(s) AS sharedSkillsCount, collect(s.name) AS sharedSkills
MATCH (u2)-[:APPLIED_FOR]->(j:Job)
WHERE NOT (u1)-[:APPLIED_FOR]->(j)
MATCH (c:Company)-[:POSTS]->(j)
RETURN j, c, collect({ peerName: u2.name, sharedSkills: sharedSkills }) AS peers,
       sum(sharedSkillsCount) AS recommendationScore
ORDER BY recommendationScore DESC
```

### 3. Professional Connection Path (Arbitrary Shortest Path Routing)
Discovers how a user is connected to a target company through professional links (Skills, Applications, Roles, or Postings).
```cypher
MATCH (u:User { id: $userId }), (c:Company { id: $companyId })
MATCH path = shortestPath((u)-[:HAS_SKILL|REQUIRES|POSTS|APPLIED_FOR*1..5]-(c))
RETURN path
```

---

## 🔌 Setting up CognoDB Cloud

1. **Create an Account**: Sign up at [console.cognodb.com/signup](https://console.cognodb.com/signup).
2. **Deploy Free Instance**: Create a free **c0** instance. Choose your preferred region.
3. **Copy Credentials**: Copy your Bolt Connection URI (e.g., `bolt+s://<instance-id>.databases.cognodb.cloud`) and generated password immediately.
4. **Environment Variables**: Save these details securely inside a `.env` file in the repository root directory (see instructions below).

---

## 🚀 Setup & Run Instructions

Ensure you have **Node.js 18+** installed on your system.

### 1. Install Dependencies
In the project root, run:
```bash
npm install
```

### 2. Configure Environment Variables
Create a file named `.env` in the root of the repository:
```env
COGNODB_URI=bolt+s://<instance-id>.databases.cognodb.cloud
COGNODB_PASSWORD=<your-generated-password>
COGNODB_USER=cognodb
PORT=5000
```
*(Note: If no `.env` credentials are provided, the application will automatically spin up in **Demo Mode using Mock Data** to provide a fully interactive exploration sandbox!)*

### 3. Seed CognoDB Database
Populate the remote graph instance with high-quality seed profiles and relationships:
```bash
npm run seed
```

### 4. Start the Application
Start the unified fullstack Express and React web server:
```bash
npm start
```

Open your browser and navigate to **[http://localhost:5000](http://localhost:5000)** to explore the application!

---

## ✨ Features & UX Highlights

* **Live Status Dashboard**: Real-time database reachability check with graceful fallback guidance.
* **Interactive Candidate Switcher**: Dynamic user context swapping. The entire matching algorithm, network graph, and connection solver adapt instantly to the selected candidate.
* **Dynamic Skill Connection**: Associate or dissociate skills to dynamically rewrite recommendations in real time.
* **Network-Based Match Solver**: Multi-hop collaborative filtering query visualization.
* **Path-Finding Solver**: Interactive network node routing mapped out in clean CSS and SVGs.
* **Easy Apply Actions**: Submit applications to mutate the database state instantly.
