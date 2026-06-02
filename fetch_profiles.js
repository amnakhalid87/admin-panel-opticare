import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://swfegwimdhfnkgtgotpc.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3ZmVnd2ltZGhmbmtndGdvdHBjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgzNjk2NTAsImV4cCI6MjA5Mzk0NTY1MH0.EgkmtLd_jhLJU13dauHSn0q8NxXAZdGiUT0Hx7CVzYc';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function check() {
  const { data, error } = await supabase.from('profiles').select('*');
  console.log("Profiles count:", data?.length);
  console.log("Error:", error);
  if (data && data.length > 0) {
    console.log("First 5 profiles:", data.slice(0, 5));
  }
}

check();
