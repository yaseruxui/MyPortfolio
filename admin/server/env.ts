export const env = {
    adminPassword: () => process.env.ADMIN_PASSWORD ?? '',
    githubToken: () => process.env.GITHUB_TOKEN ?? '',
    githubRepo: () => process.env.GITHUB_REPO || 'yaseruxui/MyPortfolio',
    githubBranch: () => process.env.GITHUB_BRANCH || 'main',
    siteUrl: () => (process.env.SITE_URL || 'https://yaser.design').replace(/\/$/, ''),
    /** true only under `vite dev` (set by the dev-api plugin) */
    isLocalDev: () => process.env.ADMIN_LOCAL_DEV === '1',
};

/** Paths inside the repository. */
export const PORTFOLIO_DIR = 'portfolio';
export const PROJECTS_JSON = `${PORTFOLIO_DIR}/src/content/projects.json`;
export const PUBLIC_DIR = `${PORTFOLIO_DIR}/public`;
