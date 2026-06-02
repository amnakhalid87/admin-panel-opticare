import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://swfegwimdhfnkgtgotpc.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3ZmVnd2ltZGhmbmtndGdvdHBjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgzNjk2NTAsImV4cCI6MjA5Mzk0NTY1MH0.EgkmtLd_jhLJU13dauHSn0q8NxXAZdGiUT0Hx7CVzYc';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
