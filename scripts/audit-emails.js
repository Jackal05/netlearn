/**
 * scripts/audit-emails.js — Audita la calidad de los correos en producción
 * ─────────────────────────────────────────────────────────────────────────────
 * SOLO LECTURA: clasifica los correos de los usuarios (formato inválido, typo de
 * dominio común, dominio desechable) y genera un reporte. No borra ni modifica
 * nada — la limpieza la decides tú a partir del reporte.
 *
 * Requiere credenciales de admin (igual que send-announcement.js):
 *   functions/serviceAccountKey.json  (autodetectado, gitignored)  ·  o --key=ruta
 *
 * Uso:
 *   node scripts/audit-emails.js            # producción
 *   node scripts/audit-emails.js --emulator # contra los emuladores
 * ─────────────────────────────────────────────────────────────────────────────
 */

const path = require('path');
const fs = require('fs');
const FN = (m) => require(path.join(__dirname, '..', 'functions', 'node_modules', m));

const args = process.argv.slice(2);
const has = (n) => args.includes(`--${n}`);
const getArg = (n) => { const h = args.find(a => a.startsWith(`--${n}=`)); return h ? h.split('=').slice(1).join('=') : undefined; };
const useEmulator = has('emulator');

// Mismas listas que auth.js (validación del registro).
const DISPOSABLE_EMAIL_DOMAINS = new Set([
    'dolofan.com', 'him6.com', 'mailinator.com', 'guerrillamail.com',
    'tempmail.com', 'temp-mail.org', '10minutemail.com', 'yopmail.com',
    'trashmail.com', 'sharklasers.com', 'getnada.com', 'maildrop.cc',
    'dispostable.com', 'fakeinbox.com', 'throwawaymail.com', 'mohmal.com'
]);
const COMMON_DOMAIN_TYPOS = {
    'gmail.con': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.cm': 'gmail.com',
    'gmail.om': 'gmail.com', 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com',
    'gnail.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmail.comm': 'gmail.com',
    'hotmail.con': 'hotmail.com', 'hotmial.com': 'hotmail.com', 'hotmai.com': 'hotmail.com',
    'hotmal.com': 'hotmail.com', 'outlook.con': 'outlook.com', 'outlok.com': 'outlook.com',
    'outloo.com': 'outlook.com', 'yahoo.con': 'yahoo.com', 'yaho.com': 'yahoo.com',
    'yahooo.com': 'yahoo.com', 'icloud.con': 'icloud.com', 'iclod.com': 'icloud.com'
};

function classify(email) {
    const v = (email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return { tag: 'INVÁLIDO', note: 'formato no válido' };
    const domain = v.split('@')[1];
    if (COMMON_DOMAIN_TYPOS[domain]) return { tag: 'TYPO', note: `¿${domain} → ${COMMON_DOMAIN_TYPOS[domain]}?` };
    if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) return { tag: 'DESECHABLE', note: domain };
    return { tag: 'OK', note: '' };
}

async function main() {
    const admin = FN('firebase-admin');
    if (useEmulator) {
        process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
        admin.initializeApp({ projectId: 'netlearn-net-f0a15' });
    } else {
        const keyPath = getArg('key') || process.env.GOOGLE_APPLICATION_CREDENTIALS
            || path.join(__dirname, '..', 'functions', 'serviceAccountKey.json');
        if (!fs.existsSync(keyPath)) {
            console.error(`❌ No se encontró la clave de cuenta de servicio en ${keyPath}\n   Genera una en Firebase Console o usa --emulator.`);
            process.exit(1);
        }
        admin.initializeApp({ credential: admin.credential.cert(require(path.resolve(keyPath))), projectId: 'netlearn-net-f0a15' });
        console.log(`🔐 Usando clave: ${keyPath}`);
    }

    const db = admin.firestore();
    console.log(`\nLeyendo usuarios${useEmulator ? ' (EMULADOR)' : ' (PRODUCCIÓN)'}...\n`);
    const snap = await db.collection('users').get();

    const buckets = { 'INVÁLIDO': [], 'TYPO': [], 'DESECHABLE': [], 'OK': [], 'SIN_EMAIL': [] };
    snap.forEach(doc => {
        const email = doc.data().user?.email;
        if (!email) { buckets['SIN_EMAIL'].push(doc.id); return; }
        const { tag, note } = classify(email);
        buckets[tag].push(note ? `${email}  (${note})` : email);
    });

    for (const tag of ['INVÁLIDO', 'TYPO', 'DESECHABLE', 'SIN_EMAIL']) {
        const list = buckets[tag];
        console.log(`── ${tag} (${list.length}) ──`);
        list.forEach(e => console.log(`   ${e}`));
        if (list.length === 0) console.log('   (ninguno)');
        console.log('');
    }
    console.log(`✅ Correos OK: ${buckets['OK'].length} · Total usuarios: ${snap.size}`);
    console.log('\nNota: este reporte es solo lectura. Revisa y decide qué hacer con cada caso.');
}

main().catch(e => { console.error(e); process.exit(1); });
