/**
 * scripts/send-announcement.js — Envía el correo de anuncio de NetLearn
 * ─────────────────────────────────────────────────────────────────────────────
 * Anuncio: NetLearn ahora es 100% GRATIS + adelanto de 2 módulos nuevos.
 *
 * Usa las credenciales de Gmail de functions/.env (GMAIL_USER / GMAIL_APP_PASSWORD),
 * el mismo transporte que el resto de correos del proyecto (nodemailer).
 *
 * Uso:
 *   # 1) Vista previa: envíate el correo a ti mismo para revisarlo
 *   node scripts/send-announcement.js --to=tucorreo@gmail.com
 *
 *   # 2) Difusión real a TODOS los usuarios (respeta user.emailNotifications)
 *   node scripts/send-announcement.js --all
 *
 *   # Difundir contra los emuladores (usuarios de prueba) en vez de producción:
 *   node scripts/send-announcement.js --all --emulator
 *
 *   # Simulación: lista a quién se enviaría sin mandar nada
 *   node scripts/send-announcement.js --all --dry-run
 * ─────────────────────────────────────────────────────────────────────────────
 */

const path = require('path');
const FN = (m) => require(path.join(__dirname, '..', 'functions', 'node_modules', m));

// Cargar credenciales desde functions/.env
FN('dotenv').config({ path: path.join(__dirname, '..', 'functions', '.env') });

const nodemailer = FN('nodemailer');

// ── Args ──────────────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const getArg = (name) => {
    const hit = args.find((a) => a.startsWith(`--${name}=`));
    return hit ? hit.split('=').slice(1).join('=') : undefined;
};
const has = (name) => args.includes(`--${name}`);

const toAddress = getArg('to');
const broadcast = has('all');
const useEmulator = has('emulator');
const dryRun = has('dry-run');

const SITE_URL = process.env.FRONTEND_URL || 'https://netlearn.net';

// ── Plantilla del correo ────────────────────────────────────────────────────
const SUBJECT = '🎉 NetLearn ahora es 100% gratis (y vienen 2 módulos nuevos)';

function buildAnnouncementHtml(name) {
    const hi = name ? `Hola ${name},` : 'Hola,';
    return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NetLearn ahora es gratis</title>
</head>
<body style="margin:0;padding:0;background:#f4f7fa;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f7fa;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

          <!-- Header -->
          <tr>
            <td style="background:#1B3B5F;padding:32px 40px;text-align:center;">
              <div style="color:#ffffff;font-size:26px;font-weight:800;letter-spacing:-0.5px;">NetLearn</div>
              <div style="color:rgba(255,255,255,0.70);font-size:12px;margin-top:4px;letter-spacing:1.5px;text-transform:uppercase;">Conecta con el Conocimiento</div>
            </td>
          </tr>

          <!-- Hero -->
          <tr>
            <td style="padding:44px 40px 8px;text-align:center;">
              <span style="display:inline-block;background:#e8f5fd;color:#049FD9;font-size:12px;font-weight:800;letter-spacing:1.5px;text-transform:uppercase;padding:8px 16px;border-radius:30px;">
                Ahora 100% gratis
              </span>
              <h1 style="margin:24px 0 14px;font-size:30px;line-height:1.25;font-weight:800;color:#1B3B5F;">
                Todo NetLearn,<br>gratis para siempre
              </h1>
              <p style="margin:0 auto;max-width:400px;font-size:16px;color:#475569;line-height:1.65;">
                ${hi} eliminamos el plan Pro. <strong style="color:#1B3B5F;">Todas las lecciones están desbloqueadas</strong> para que sigas aprendiendo redes sin límites ni pagos.
              </p>
            </td>
          </tr>

          <!-- CTA -->
          <tr>
            <td style="padding:32px 40px 8px;text-align:center;">
              <a href="${SITE_URL}" style="display:inline-block;background:#049FD9;color:#ffffff;text-decoration:none;font-size:16px;font-weight:700;padding:16px 44px;border-radius:10px;letter-spacing:0.3px;">
                Empieza a aprender &nbsp;&rarr;
              </a>
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td style="padding:36px 40px 0;">
              <hr style="border:none;border-top:1px solid #eef2f6;margin:0;">
            </td>
          </tr>

          <!-- Coming soon -->
          <tr>
            <td style="padding:32px 40px 44px;text-align:center;">
              <span style="display:inline-block;background:#fff7ed;color:#f59e0b;font-size:11px;font-weight:800;letter-spacing:1.5px;text-transform:uppercase;padding:6px 14px;border-radius:30px;">
                Próximamente
              </span>
              <h2 style="margin:18px 0 10px;font-size:22px;font-weight:800;color:#1B3B5F;">
                2 módulos nuevos en camino
              </h2>
              <p style="margin:0 auto;max-width:400px;font-size:15px;color:#475569;line-height:1.65;">
                Estamos preparando dos módulos completamente nuevos para llevar tus conocimientos aún más lejos. Mantente atento: te avisaremos en cuanto estén listos.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f8fafc;padding:22px 40px;text-align:center;border-top:1px solid #eef2f6;">
              <p style="margin:0 0 6px;font-size:12px;color:#94a3b8;line-height:1.6;">
                &copy; ${new Date().getFullYear()} <strong>NetLearn</strong> &middot; Desarrollado por
                <a href="https://lama-it-solutions-portafolio.netlify.app/" style="color:#049FD9;text-decoration:none;">Lama IT Solutions</a><br>
                <a href="${SITE_URL}" style="color:#049FD9;text-decoration:none;">netlearn.net</a>
              </p>
              <p style="margin:0;font-size:11px;color:#cbd5e1;">
                Recibes este correo porque tienes una cuenta en NetLearn.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildAnnouncementText(name) {
    const hi = name ? `Hola ${name},` : 'Hola,';
    return `${hi}

¡NetLearn ahora es 100% GRATIS!

Eliminamos el plan Pro: todas las lecciones están desbloqueadas para que sigas aprendiendo redes sin límites ni pagos.

Empieza a aprender: ${SITE_URL}

PRÓXIMAMENTE: 2 módulos nuevos
Estamos preparando dos módulos completamente nuevos. Te avisaremos en cuanto estén listos.

— El equipo de NetLearn
${SITE_URL}`;
}

// ── Envío ───────────────────────────────────────────────────────────────────
async function main() {
    if (!toAddress && !broadcast) {
        console.log(`\nUso:
  Vista previa:  node scripts/send-announcement.js --to=tucorreo@gmail.com
  Difusión:      node scripts/send-announcement.js --all
  Simulación:    node scripts/send-announcement.js --all --dry-run
  Emuladores:    node scripts/send-announcement.js --all --emulator\n`);
        process.exit(1);
    }

    if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
        console.error('❌ Falta GMAIL_USER / GMAIL_APP_PASSWORD en functions/.env');
        process.exit(1);
    }

    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
    });

    const sendOne = async (email, name) => {
        if (dryRun) { console.log(`   [dry-run] → ${email}`); return; }
        await transporter.sendMail({
            from: `"NetLearn" <${process.env.GMAIL_USER}>`,
            to: email,
            subject: SUBJECT,
            html: buildAnnouncementHtml(name),
            text: buildAnnouncementText(name),
        });
        console.log(`   📧 enviado → ${email}`);
    };

    // ── Modo 1: vista previa a un solo correo ──
    if (toAddress) {
        console.log(`\nEnviando vista previa a ${toAddress}...`);
        await sendOne(toAddress, null);
        console.log('✅ Vista previa enviada.\n');
        return;
    }

    // ── Modo 2: difusión a todos los usuarios ──
    if (useEmulator) {
        process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
    }
    const admin = FN('firebase-admin');
    // Credenciales: clave de cuenta de servicio. Orden de búsqueda:
    //   1) --key=ruta/al/serviceAccount.json
    //   2) GOOGLE_APPLICATION_CREDENTIALS (env)
    //   3) functions/serviceAccountKey.json (convención, gitignored)
    const fs = require('fs');
    const keyPath = getArg('key')
        || process.env.GOOGLE_APPLICATION_CREDENTIALS
        || path.join(__dirname, '..', 'functions', 'serviceAccountKey.json');

    if (!useEmulator && fs.existsSync(keyPath)) {
        admin.initializeApp({
            credential: admin.credential.cert(require(path.resolve(keyPath))),
            projectId: 'netlearn-net-f0a15',
        });
        console.log(`🔐 Usando clave de cuenta de servicio: ${keyPath}`);
    } else {
        admin.initializeApp({ projectId: 'netlearn-net-f0a15' });
    }
    const db = admin.firestore();

    console.log(`\nLeyendo usuarios de Firestore${useEmulator ? ' (EMULADOR)' : ' (PRODUCCIÓN)'}...`);
    const snap = await db.collection('users').get();

    let sent = 0, skipped = 0, failed = 0;
    for (const doc of snap.docs) {
        const data = doc.data();
        const email = data.user?.email;
        const name = data.user?.name || null;

        if (!email) { skipped++; continue; }
        if (data.user?.emailNotifications === false) { skipped++; continue; }

        try {
            await sendOne(email, name);
            sent++;
        } catch (e) {
            console.error(`   ⚠️  error → ${email}: ${e.message}`);
            failed++;
        }
    }

    console.log(`\n✅ Difusión completada. Enviados: ${sent} · Omitidos: ${skipped} · Fallidos: ${failed}\n`);
}

main().catch((e) => { console.error(e); process.exit(1); });
