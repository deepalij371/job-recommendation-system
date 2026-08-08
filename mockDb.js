export const mockSkills = [
  { id: 'sk_python', name: 'Python', category: 'Backend' },
  { id: 'sk_pytorch', name: 'PyTorch', category: 'AI/ML' },
  { id: 'sk_react', name: 'React', category: 'Frontend' },
  { id: 'sk_tailwindcss', name: 'TailwindCSS', category: 'Frontend' },
  { id: 'sk_nodejs', name: 'Node.js', category: 'Backend' },
  { id: 'sk_uiux', name: 'UI/UX Design', category: 'Design' },
  { id: 'sk_docker', name: 'Docker', category: 'DevOps' },
  { id: 'sk_postgresql', name: 'PostgreSQL', category: 'Database' },
  { id: 'sk_graph', name: 'Graph Databases', category: 'Database' },
  { id: 'sk_kubernetes', name: 'Kubernetes', category: 'DevOps' },
  { id: 'sk_typescript', name: 'TypeScript', category: 'Frontend' },
];

export const mockCompanies = [
  { id: 'c_wexa', name: 'Wexa AI', industry: 'Artificial Intelligence', size: '50-100' },
  { id: 'c_techcorp', name: 'TechCorp', industry: 'Enterprise Software', size: '1000+' },
  { id: 'c_healthflow', name: 'HealthFlow', industry: 'Healthcare Tech', size: '100-500' },
  { id: 'c_finstream', name: 'FinStream', industry: 'Fintech', size: '500-1000' },
];

export const mockJobs = [
  { id: 'j_ai_eng', title: 'Senior AI Research Engineer', companyId: 'c_wexa', salary: '$140k - $180k', location: 'Remote / SF', type: 'Full-time' },
  { id: 'j_frontend', title: 'Senior React Developer', companyId: 'c_wexa', salary: '$120k - $150k', location: 'Remote', type: 'Full-time' },
  { id: 'j_fullstack', title: 'Full-Stack Software Engineer', companyId: 'c_techcorp', salary: '$110k - $140k', location: 'Austin, TX', type: 'Full-time' },
  { id: 'j_data_sci', title: 'Lead Data Scientist', companyId: 'c_healthflow', salary: '$150k - $190k', location: 'Boston, MA / Hybrid', type: 'Full-time' },
  { id: 'j_devops', title: 'DevOps & Infrastructure Engineer', companyId: 'c_finstream', salary: '$130k - $160k', location: 'Remote / NYC', type: 'Full-time' },
  { id: 'j_product_des', title: 'Lead Product Designer', companyId: 'c_techcorp', salary: '$120k - $145k', location: 'San Francisco, CA', type: 'Full-time' },
];

export const mockUsers = [
  { id: 'u_alice', name: 'Alice Chen', title: 'AI Enthusiast & Developer', email: 'alice@example.com', experience: '5 years' },
  { id: 'u_bob', name: 'Bob Smith', title: 'Frontend Specialist', email: 'bob@example.com', experience: '4 years' },
  { id: 'u_charlie', name: 'Charlie Davis', title: 'Full Stack Engineer', email: 'charlie@example.com', experience: '6 years' },
  { id: 'u_diana', name: 'Diana Prince', title: 'Data Scientist & AI Practitioner', email: 'diana@example.com', experience: '8 years' },
  { id: 'u_ethan', name: 'Ethan Hunt', title: 'DevOps & Cloud Architect', email: 'ethan@example.com', experience: '7 years' },
  { id: 'u_fiona', name: 'Fiona Gallagher', title: 'Product & UI/UX Designer', email: 'fiona@example.com', experience: '3 years' },
];

export const mockHasSkills = [
  { userId: 'u_alice', skillId: 'sk_python' },
  { userId: 'u_alice', skillId: 'sk_pytorch' },
  { userId: 'u_alice', skillId: 'sk_graph' },

  { userId: 'u_bob', skillId: 'sk_react' },
  { userId: 'u_bob', skillId: 'sk_tailwindcss' },
  { userId: 'u_bob', skillId: 'sk_typescript' },

  { userId: 'u_charlie', skillId: 'sk_react' },
  { userId: 'u_charlie', skillId: 'sk_nodejs' },
  { userId: 'u_charlie', skillId: 'sk_postgresql' },
  { userId: 'u_charlie', skillId: 'sk_python' },

  { userId: 'u_diana', skillId: 'sk_python' },
  { userId: 'u_diana', skillId: 'sk_pytorch' },
  { userId: 'u_diana', skillId: 'sk_postgresql' },

  { userId: 'u_ethan', skillId: 'sk_docker' },
  { userId: 'u_ethan', skillId: 'sk_kubernetes' },
  { userId: 'u_ethan', skillId: 'sk_nodejs' },

  { userId: 'u_fiona', skillId: 'sk_uiux' },
  { userId: 'u_fiona', skillId: 'sk_tailwindcss' },
  { userId: 'u_fiona', skillId: 'sk_react' },
];

export const mockRequires = [
  { jobId: 'j_ai_eng', skillId: 'sk_python' },
  { jobId: 'j_ai_eng', skillId: 'sk_pytorch' },
  { jobId: 'j_ai_eng', skillId: 'sk_graph' },

  { jobId: 'j_frontend', skillId: 'sk_react' },
  { jobId: 'j_frontend', skillId: 'sk_tailwindcss' },
  { jobId: 'j_frontend', skillId: 'sk_typescript' },

  { jobId: 'j_fullstack', skillId: 'sk_react' },
  { jobId: 'j_fullstack', skillId: 'sk_nodejs' },
  { jobId: 'j_fullstack', skillId: 'sk_postgresql' },

  { jobId: 'j_data_sci', skillId: 'sk_python' },
  { jobId: 'j_data_sci', skillId: 'sk_pytorch' },
  { jobId: 'j_data_sci', skillId: 'sk_postgresql' },

  { jobId: 'j_devops', skillId: 'sk_docker' },
  { jobId: 'j_devops', skillId: 'sk_kubernetes' },
  { jobId: 'j_devops', skillId: 'sk_nodejs' },

  { jobId: 'j_product_des', skillId: 'sk_uiux' },
  { jobId: 'j_product_des', skillId: 'sk_tailwindcss' },
  { jobId: 'j_product_des', skillId: 'sk_react' },
];

export const mockApplied = [
  { userId: 'u_alice', jobId: 'j_fullstack' },
  { userId: 'u_bob', jobId: 'j_fullstack' },
  { userId: 'u_charlie', jobId: 'j_ai_eng' },
  { userId: 'u_diana', jobId: 'j_ai_eng' },
  { userId: 'u_ethan', jobId: 'j_fullstack' },
];
