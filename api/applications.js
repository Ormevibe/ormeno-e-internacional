"use strict";

const COMPANY_NAMES = {
  exi: "Expreso Internacional",
  ormeno: "Ormeño"
};
const AVAILABILITY_OPTIONS = {
  under_3: "Menos de 3 horas",
  "3_5": "De 3 a 5 horas",
  "6_10": "De 6 a 10 horas",
  over_10: "Más de 10 horas",
  variable: "Horario variable cada semana"
};
const MAX_LENGTHS = {
  username: 80,
  truckyProfile: 200,
  discord: 80,
  phone: 25,
  message: 1000
};

function respond(res, status, message) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.status(status).json({ message });
}

function getText(value) {
  return typeof value === "string" ? value.trim() : "";
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return respond(res, 405, "Este endpoint solo acepta solicitudes POST.");
  }

  const origin = getText(req.headers.origin);
  const host = getText(req.headers["x-forwarded-host"] || req.headers.host).split(",")[0].trim().toLowerCase();
  if (origin) {
    let originHost;
    try {
      originHost = new URL(origin).host.toLowerCase();
    } catch (error) {
      return respond(res, 403, "No se pudo verificar el origen de la solicitud.");
    }
    if (!host || originHost !== host) {
      return respond(res, 403, "El origen de la solicitud no está permitido.");
    }
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch (error) {
      return respond(res, 400, "El contenido de la solicitud no es válido.");
    }
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return respond(res, 400, "Completa los datos de la solicitud.");
  }
  if (getText(body.website)) {
    return respond(res, 400, "No se pudo procesar la solicitud.");
  }

  const application = {
    username: getText(body.username),
    company: getText(body.company),
    truckyProfile: getText(body.truckyProfile),
    discord: getText(body.discord),
    phone: getText(body.phone),
    availability: getText(body.availability),
    message: getText(body.message)
  };
  if (!application.username || !application.truckyProfile || !application.discord || !application.phone ||
      !Object.prototype.hasOwnProperty.call(COMPANY_NAMES, application.company) ||
      !Object.prototype.hasOwnProperty.call(AVAILABILITY_OPTIONS, application.availability) ||
      body.consent !== "accepted") {
    return respond(res, 400, "Completa los campos obligatorios y acepta el aviso de privacidad.");
  }
  if (Object.keys(MAX_LENGTHS).some((field) => application[field].length > MAX_LENGTHS[field])) {
    return respond(res, 400, "Uno o más campos superan el límite permitido.");
  }
  const phoneDigits = application.phone.replace(/\D/g, "");
  if (!/^\+?[\d\s().-]+$/.test(application.phone) || phoneDigits.length < 7 || phoneDigits.length > 15) {
    return respond(res, 400, "Escribe un número de celular válido.");
  }

  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  if (!webhookUrl) {
    console.error("Falta configurar DISCORD_WEBHOOK_URL en el entorno de Vercel.");
    return respond(res, 503, "El formulario aún no está configurado. Intenta nuevamente más tarde.");
  }

  let webhook;
  try {
    webhook = new URL(webhookUrl);
  } catch (error) {
    console.error("DISCORD_WEBHOOK_URL no contiene una URL válida.");
    return respond(res, 503, "La configuración de Discord no es válida. Intenta nuevamente más tarde.");
  }
  if (webhook.protocol !== "https:" ||
      !["discord.com", "discordapp.com"].includes(webhook.hostname) ||
      !/^\/api\/webhooks\/\d+\/[A-Za-z0-9._-]+\/?$/.test(webhook.pathname)) {
    console.error("DISCORD_WEBHOOK_URL no apunta a un webhook oficial de Discord.");
    return respond(res, 503, "La configuración de Discord no es válida. Intenta nuevamente más tarde.");
  }

  let response;
  try {
    response = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        embeds: [{
          title: "Nueva solicitud de postulación",
          color: 0x278a65,
          fields: [
            { name: "Empresa", value: COMPANY_NAMES[application.company], inline: true },
            { name: "Nombre de usuario", value: application.username, inline: true },
            { name: "Celular", value: application.phone, inline: true },
            { name: "Perfil o ID de Trucky", value: application.truckyProfile },
            { name: "Usuario de Discord", value: application.discord, inline: true },
            { name: "Disponibilidad semanal", value: AVAILABILITY_OPTIONS[application.availability], inline: true },
            { name: "Experiencia", value: application.message || "No indicada" }
          ],
          timestamp: new Date().toISOString()
        }],
        allowed_mentions: { parse: [] }
      })
    });
  } catch (error) {
    console.error("No se pudo conectar con Discord.", error);
    return respond(res, 502, "No se pudo conectar con Discord. Intenta nuevamente más tarde.");
  }

  if (!response.ok) {
    console.error(`Discord respondió HTTP ${response.status} al recibir la solicitud.`);
    return respond(res, 502, "Discord no aceptó la solicitud. Intenta nuevamente más tarde.");
  }

  return respond(res, 200, "¡Solicitud enviada! El equipo revisará tus datos y se pondrá en contacto contigo.");
};
