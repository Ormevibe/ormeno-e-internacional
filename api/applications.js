"use strict";

const APPLICATION_EMAIL = "ormeinternacionalpsv@gmail.com";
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

  const apiKey = process.env.RESEND_API_KEY;
  const sender = process.env.APPLICATION_FROM_EMAIL;
  if (!apiKey || !sender) {
    console.error("Falta configurar RESEND_API_KEY o APPLICATION_FROM_EMAIL en el entorno de Vercel.");
    return respond(res, 503, "El formulario aún no está configurado. Intenta nuevamente más tarde.");
  }

  const text = [
    "Nueva solicitud para la alianza EXI × Ormeño",
    "",
    `Empresa solicitada: ${COMPANY_NAMES[application.company]}`,
    `Nombre de usuario: ${application.username}`,
    `Perfil o ID de Trucky: ${application.truckyProfile}`,
    `Usuario de Discord: ${application.discord}`,
    `Número de celular: ${application.phone}`,
    `Disponibilidad semanal: ${AVAILABILITY_OPTIONS[application.availability]}`,
    "",
    "Experiencia:",
    application.message || "No indicada"
  ].join("\n");

  let response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: sender,
        to: [APPLICATION_EMAIL],
        subject: `Solicitud de ingreso · ${COMPANY_NAMES[application.company]}`,
        text
      })
    });
  } catch (error) {
    console.error("No se pudo conectar con el proveedor de correo.", error);
    return respond(res, 502, "No se pudo conectar con el servicio de correo. Intenta más tarde.");
  }

  if (!response.ok) {
    console.error(`El proveedor de correo respondió HTTP ${response.status}.`);
    return respond(res, 502, "El servicio de correo no aceptó la solicitud. Intenta más tarde.");
  }

  return respond(res, 200, "¡Solicitud enviada! El equipo revisará tus datos y se pondrá en contacto contigo.");
};
