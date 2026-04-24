import express from 'express';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import nodemailer from 'nodemailer';
import multer from 'multer';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const browserDist = join(__dirname, '../browser');

const app = express();

// ── Multer: recibe archivos en memoria (no se guardan en disco) ──
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB por archivo
  fileFilter: (_req, file, cb) => {
    const permitidos = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];
    cb(null, permitidos.includes(file.mimetype));
  },
});

// ── Nodemailer: crea transporter con la config SMTP del .env ──
function crearTransporter() {
  return nodemailer.createTransport({
    host: process.env['SMTP_HOST'],
    port: Number(process.env['SMTP_PORT'] ?? 587),
    secure: process.env['SMTP_SECURE'] === 'true',
    auth: {
      user: process.env['SMTP_USER'],
      pass: process.env['SMTP_PASS'],
    },
  });
}

// ── POST /api/contacto — recibe el formulario y envía el email ──
app.post('/api/contacto', upload.array('adjuntos', 5), async (req, res) => {
  try {
    const { nombre, telefono, email, tipoTrabajo, ubicacion, fechaObjetivo, mensaje } =
      req.body as Record<string, string>;
    const archivos = req.files as Express.Multer.File[];

    const html = `
      <h2 style="color:#1a3c6b">Nueva solicitud de presupuesto</h2>
      <table cellpadding="6" style="border-collapse:collapse;font-family:sans-serif">
        <tr><td><strong>Nombre</strong></td><td>${nombre}</td></tr>
        <tr><td><strong>Teléfono</strong></td><td>${telefono}</td></tr>
        <tr><td><strong>Email</strong></td><td>${email}</td></tr>
        <tr><td><strong>Tipo de trabajo</strong></td><td>${tipoTrabajo}</td></tr>
        <tr><td><strong>Ubicación</strong></td><td>${ubicacion}</td></tr>
        <tr><td><strong>Fecha objetivo</strong></td><td>${fechaObjetivo || 'No especificada'}</td></tr>
        <tr><td><strong>Mensaje</strong></td><td>${mensaje || '—'}</td></tr>
      </table>
    `;

    await crearTransporter().sendMail({
      from: `"Web Techne Construcciones" <${process.env['SMTP_USER']}>`,
      to: process.env['CONTACT_EMAIL'],
      replyTo: email,
      subject: `Solicitud de presupuesto — ${nombre} / ${tipoTrabajo}`,
      html,
      attachments: archivos?.map((f) => ({
        filename: f.originalname,
        content: f.buffer,
        contentType: f.mimetype,
      })),
    });

    res.json({ ok: true });
  } catch (err) {
    console.error('Error al enviar email:', err);
    res.status(500).json({ ok: false });
  }
});

// ── Archivos estáticos del build de Angular ──
app.use(
  express.static(browserDist, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

// ── Fallback SPA: cualquier ruta sirve index.html ──
app.get('/**', (_req, res) => {
  res.sendFile(join(browserDist, 'index.html'));
});

// ── Arranque ──
const port = process.env['PORT'] ?? 4000;
app.listen(port, () => console.log(`Servidor en http://localhost:${port}`));

export {};
