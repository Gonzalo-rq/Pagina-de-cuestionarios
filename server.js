const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const RESPUESTAS_FILE = path.join(__dirname, "respuestas.json");

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Inicializar archivo de respuestas si no existe
if (!fs.existsSync(RESPUESTAS_FILE)) {
  fs.writeFileSync(RESPUESTAS_FILE, JSON.stringify([], null, 2), "utf-8");
}

// POST /api/respuestas — Guardar una nueva respuesta
app.post("/api/respuestas", (req, res) => {
  try {
    const nuevaRespuesta = req.body;

    // Validar que tenga datos
    if (
      !nuevaRespuesta ||
      !nuevaRespuesta.mascotas ||
      nuevaRespuesta.mascotas.length === 0
    ) {
      return res.status(400).json({ error: "Datos de mascotas requeridos" });
    }

    // Agregar timestamp
    nuevaRespuesta.fecha_registro = new Date().toISOString();

    // Leer respuestas existentes
    let respuestas = [];
    try {
      const data = fs.readFileSync(RESPUESTAS_FILE, "utf-8");
      respuestas = JSON.parse(data);
    } catch (err) {
      respuestas = [];
    }

    // Agregar nueva respuesta
    respuestas.push(nuevaRespuesta);

    // Guardar al archivo
    fs.writeFileSync(
      RESPUESTAS_FILE,
      JSON.stringify(respuestas, null, 2),
      "utf-8",
    );

    console.log(
      `✅ Nueva respuesta guardada. Total: ${respuestas.length} registros.`,
    );

    res.status(201).json({
      mensaje: "¡Respuesta guardada exitosamente!",
      total_registros: respuestas.length,
    });
  } catch (error) {
    console.error("❌ Error al guardar respuesta:", error);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});

// GET /api/respuestas — Obtener todas las respuestas (opcional, para consultar)
app.get("/api/respuestas", (req, res) => {
  try {
    const data = fs.readFileSync(RESPUESTAS_FILE, "utf-8");
    const respuestas = JSON.parse(data);
    res.json(respuestas);
  } catch (error) {
    res.json([]);
  }
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`\n🐾 Servidor del Cuestionario de Mascotas corriendo en:`);
  console.log(`   http://localhost:${PORT}\n`);
  console.log(`📁 Las respuestas se guardan en: ${RESPUESTAS_FILE}\n`);
});
