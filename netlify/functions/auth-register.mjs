import { getStore } from "@netlify/blobs";
import crypto from "node:crypto";

const USERS_STORE = "comercia-users";
const SERIALS_STORE = "comercia-serials";

function json(statusCode, body) {
  return new Response(JSON.stringify(body), {
    status: statusCode,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

function normalizeSerial(value) {
  return String(value || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
}

function base32FromHex(hex) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  let output = "";

  for (let i = 0; i < hex.length; i++) {
    bits += parseInt(hex[i], 16).toString(2).padStart(4, "0");
  }

  for (let i = 0; i + 5 <= bits.length; i += 5) {
    const chunk = bits.substring(i, i + 5);
    output += chars[parseInt(chunk, 2)];
  }

  return output;
}

function parseSerial(serial) {
  const clean = normalizeSerial(serial);
  const match = clean.match(
    /^([A-Z0-9]+)-(SRV|ADD)-(\d+)C-(\d+)Y-(\d{4})-([A-Z2-7]{5})-([A-Z2-7]{5})$/
  );

  if (!match) return null;

  return {
    raw: clean,
    producto: match[1],
    tipo: match[2],
    cajas: match[3],
    anios: match[4],
    anioEmision: match[5],
    firma1: match[6],
    firma2: match[7],
    firmaCompleta: `${match[6]}${match[7]}`
  };
}

function validateSerial(serial, secret) {
  const parsed = parseSerial(serial);
  if (!parsed) {
    return { valid: false, reason: "Formato de serial inválido." };
  }

  if (!secret) {
    return { valid: false, reason: "Falta configurar SERIAL_SECRET en Netlify." };
  }

  const baseFirma = `${parsed.producto}|${parsed.tipo}|${parsed.cajas}|${parsed.anios}|${parsed.anioEmision}|${secret}`;
  const hashHex = crypto.createHash("sha256").update(baseFirma, "utf8").digest("hex");
  const firmaEsperada = base32FromHex(hashHex).substring(0, 10).toUpperCase();

  if (firmaEsperada !== parsed.firmaCompleta) {
    return { valid: false, reason: "El serial no es válido." };
  }

  return {
    valid: true,
    parsed
  };
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export default async (request) => {
  if (request.method !== "POST") {
    return json(405, { ok: false, message: "Método no permitido." });
  }

  try {
    const body = await request.json();

    const email = String(body?.email || "").trim().toLowerCase();
    const username = String(body?.username || "").trim().toLowerCase();
    const serial = normalizeSerial(body?.serial || "");
    const password = String(body?.password || "");
    const businessName = String(body?.businessName || "").trim();
    const businessType = String(body?.businessType || "").trim();

    if (!email || !username || !serial || !password) {
      return json(400, {
        ok: false,
        message: "Correo, usuario, serial y contraseña son obligatorios."
      });
    }

    if (password.length < 6) {
      return json(400, {
        ok: false,
        message: "La contraseña debe tener al menos 6 caracteres."
      });
    }

    const validation = validateSerial(serial, process.env.SERIAL_SECRET);

    if (!validation.valid) {
      return json(400, {
        ok: false,
        message: validation.reason
      });
    }

    const usersStore = getStore(USERS_STORE);
    const serialsStore = getStore(SERIALS_STORE);

    const emailKey = `email:${email}`;
    const usernameKey = `username:${username}`;
    const serialKey = `serial:${serial}`;

    const existingByEmail = await usersStore.get(emailKey, { type: "json" });
    if (existingByEmail) {
      return json(409, { ok: false, message: "Ese correo ya está registrado." });
    }

    const existingByUsername = await usersStore.get(usernameKey, { type: "json" });
    if (existingByUsername) {
      return json(409, { ok: false, message: "Ese usuario ya está en uso." });
    }

    const serialAssigned = await serialsStore.get(serialKey, { type: "json" });
    if (serialAssigned) {
      return json(409, { ok: false, message: "Ese serial ya fue utilizado." });
    }

    const userId = crypto.randomUUID();
    const passwordHash = hashPassword(password);

    const parsed = validation.parsed;

    const userRecord = {
      id: userId,
      email,
      username,
      passwordHash,
      serial,
      businessName,
      businessType,
      createdAt: new Date().toISOString(),
      license: {
        producto: parsed.producto,
        tipo: parsed.tipo,
        cajas: Number(parsed.cajas),
        anios: Number(parsed.anios),
        anioEmision: Number(parsed.anioEmision)
      }
    };

    await usersStore.set(emailKey, JSON.stringify(userRecord));
    await usersStore.set(usernameKey, JSON.stringify({
      id: userId,
      email,
      username
    }));

    await usersStore.set(`id:${userId}`, JSON.stringify(userRecord));

    await serialsStore.set(serialKey, JSON.stringify({
      userId,
      email,
      username,
      serial,
      assignedAt: new Date().toISOString()
    }));

    return json(200, {
      ok: true,
      message: "Cuenta creada correctamente.",
      user: {
        id: userId,
        email,
        username,
        businessName,
        businessType,
        license: userRecord.license
      }
    });
  } catch (error) {
    return json(500, {
      ok: false,
      message: "Error interno al registrar la cuenta.",
      detail: error?.message || "Error desconocido"
    });
  }
};

export const config = {
  path: "/api/auth/register"
};