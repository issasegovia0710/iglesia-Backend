require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { createClient } = require("@supabase/supabase-js");

/* ============================
   Configuración básica
============================ */

const PORT = process.env.PORT || 4000;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const CONTENT_TABLE = process.env.SUPABASE_CONTENT_TABLE || "parish_content";
const CONTENT_ID = Number(process.env.SUPABASE_CONTENT_ID || 1);

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error("Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

/* ============================
   App Express
============================ */

const app = express();

app.use(
  cors({
    origin: "http://localhost:5173", // ajusta si usas otro puerto en Vite
    credentials: false,
  })
);

app.use(express.json({ limit: "1mb" }));

/* ============================
   Rutas API
============================ */

/**
 * GET /api/content
 * Devuelve el JSON de contenido guardado en Supabase
 */
app.get("/api/content", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from(CONTENT_TABLE)
      .select("data")
      .eq("id", CONTENT_ID)
      .single();

    if (error) {
      console.error("Error Supabase GET:", error);
      return res.status(500).json({ error: "Error leyendo contenido" });
    }

    // Si no hay data, regresamos objeto vacío
    return res.json(data?.data || {});
  } catch (err) {
    console.error("Error GET /api/content:", err);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

/**
 * PUT /api/content
 * Body: objeto JSON con la estructura de contenido
 * Guarda todo en la columna "data"
 */
app.put("/api/content", async (req, res) => {
  try {
    const newData = req.body;

    if (!newData || typeof newData !== "object") {
      return res
        .status(400)
        .json({ error: "El body debe ser un objeto JSON" });
    }

    const { data, error } = await supabase
      .from(CONTENT_TABLE)
      .upsert(
        {
          id: CONTENT_ID,
          data: newData,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      )
      .select("data")
      .single();

    if (error) {
      console.error("Error Supabase PUT:", error);
      return res.status(500).json({ error: "Error guardando contenido" });
    }

    return res.json(data.data || {});
  } catch (err) {
    console.error("Error PUT /api/content:", err);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

/* ============================
   Arrancar servidor
============================ */

app.listen(PORT, () => {
  console.log(`API parroquia escuchando en http://localhost:${PORT}`);
});
