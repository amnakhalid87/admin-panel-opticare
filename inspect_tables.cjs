const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://swfegwimdhfnkgtgotpc.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3ZmVnd2ltZGhmbmtndGdvdHBjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgzNjk2NTAsImV4cCI6MjA5Mzk0NTY1MH0.EgkmtLd_jhLJU13dauHSn0q8NxXAZdGiUT0Hx7CVzYc';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function inspect() {
  console.log('--- Inspecting database objects via REST ---');
  
  // Try querying pg_proc or routines
  const { data: routines, error: routinesError } = await supabase
    .from('pg_proc')
    .select('*')
    .limit(5);
  console.log('pg_proc access:', routinesError ? routinesError.message : routines);

  // Try executing a guess RPC to see if it exists
  const testRpcs = ['approve_discharge', 'approve_discharge_request', 'discharge_patient', 'process_discharge'];
  for (const rpc of testRpcs) {
    const { error } = await supabase.rpc(rpc, { admission_id: 'test' });
    console.log(`RPC ${rpc} error:`, error ? error.message : 'No error (exists!)');
  }
}

inspect();
