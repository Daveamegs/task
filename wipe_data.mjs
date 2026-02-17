import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadEnv() {
    try {
        const envPath = path.resolve(__dirname, '.env.local');
        if (!fs.existsSync(envPath)) return {};
        const envContent = fs.readFileSync(envPath, 'utf-8');
        const env = {};
        envContent.split('\n').forEach(line => {
            const match = line.match(/^([^=]+)=(.*)$/);
            if (match) env[match[1].trim()] = match[2].trim().replace(/^["']|["']$/g, '');
        });
        return env;
    } catch (error) { return {}; }
}

const env = loadEnv();
const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false }
});

async function main() {
    console.log('--- Wiping Data ---');

    // Order matters: Delete children first
    const tables = [
        'audit_logs',
        'reports',
        'payments',
        'invoices',
        'task_assignments',
        'tasks',
        'user_roles',
        // 'profiles' // We'll let user deletion handle profiles or delete explicitly if needed
    ];

    for (const table of tables) {
        console.log(`Deleting all rows from ${table}...`);
        const { error } = await supabase.from(table).delete().neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all (UUID != nil)
        // Actually, simple way to delete all is usually .neq('id', '00000000...').
        // If table doesn't have 'id' (user_roles), we use another condition.

        if (table === 'user_roles') {
            // composite key. delete all where user_id is not null
            const { error: urErr } = await supabase.from(table).delete().neq('user_id', '00000000-0000-0000-0000-000000000000');
            if (urErr) console.error(`  Failed: ${urErr.message}`);
            else console.log('  Deleted.');
        } else {
            if (error) console.error(`  Failed: ${error.message}`);
            else console.log('  Deleted.');
        }
    }
}

main();
