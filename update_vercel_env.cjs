const { execSync } = require('child_process');

const vars = {
  VITE_SUPABASE_URL: 'https://swfegwimdhfnkgtgotpc.supabase.co',
  VITE_SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3ZmVnd2ltZGhmbmtndGdvdHBjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgzNjk2NTAsImV4cCI6MjA5Mzk0NTY1MH0.EgkmtLd_jhLJU13dauHSn0q8NxXAZdGiUT0Hx7CVzYc',
  NEXT_PUBLIC_SUPABASE_URL: 'https://swfegwimdhfnkgtgotpc.supabase.co',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3ZmVnd2ltZGhmbmtndGdvdHBjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgzNjk2NTAsImV4cCI6MjA5Mzk0NTY1MH0.EgkmtLd_jhLJU13dauHSn0q8NxXAZdGiUT0Hx7CVzYc'
};

const envs = ['production', 'preview', 'development'];

console.log("Starting Vercel environment variable updates...");

for (const [name, value] of Object.entries(vars)) {
  for (const env of envs) {
    const cmd = `npx vercel env add ${name} ${env} --value "${value}" --force --yes`;
    console.log(`Running: npx vercel env add ${name} ${env} ...`);
    try {
      const output = execSync(cmd, { stdio: 'pipe' }).toString();
      console.log(`Successfully set ${name} in ${env}.`);
    } catch (error) {
      console.error(`Failed to set ${name} in ${env}:`, error.message);
      if (error.stderr) console.error(error.stderr.toString());
    }
  }
}

console.log("All environment variables have been updated on Vercel.");
