/*
 * datosRoutes.js — GET /api/datos
 * Lee SQLite en tiempo real (totales calculados) y responde al frontend.
 */

const express = require("express");
const { db } = require("../config/db");
const { obtenerDatos } = require("../utils/obtenerDatos");

const router = express.Router();

router.get("/", function(req, res) {
    try {
        res.json(obtenerDatos(db));
    } catch (error) {
        res.status(500).json({ error: "Error al leer datos de la base" });
    }
});

module.exports = router;
