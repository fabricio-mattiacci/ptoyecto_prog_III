/*
 * apuestaController.js — CRUD de apuestas (capa HTTP)
 * Recibe requests, llama apuestaModel/pronosticoModel y responde al cliente.
 * El frontend lee listas y detalles vía GET /api/datos (consulta SQLite en tiempo real).
 */

const apuestaModel = require("../models/apuestaModel");
const pronosticoModel = require("../models/pronosticoModel");
const { calcularPozoBruto } = require("../utils/calcularTotales");
const { db } = require("../config/db");

async function obtenerVigentes(req, res) {
    try {
        const apuestas = await apuestaModel.obtenerVigentes();
        res.json(apuestas);
    } catch (error) {
        res.status(500).json({ error: "Error en el servidor" });
    }
}

async function obtenerCerradas(req, res) {
    try {
        const apuestas = await apuestaModel.obtenerCerradas();
        res.json(apuestas);
    } catch (error) {
        res.status(500).json({ error: "Error en el servidor" });
    }
}

/** Detalle completo: apuesta + pronósticos con SUM + filas Apuestas_personas */
async function obtenerPorApuesta(req, res) {
    try {
        const apuesta = Number(req.params.apuesta);
        const filaApuesta = await apuestaModel.obtenerPorApuesta(apuesta);
        if (!filaApuesta) {
            return res.status(404).json({ error: "Apuesta no encontrada" });
        }
        const pronosticos = await pronosticoModel.obtenerPorApuesta(apuesta);
        const apuestasPersonas = await apuestaModel.obtenerApuestasPersonas(apuesta);
        const pozoBruto = calcularPozoBruto(db, apuesta);
        res.json({ ...filaApuesta, pozoBruto, pronosticos, apuestasPersonas });
    } catch (error) {
        res.status(500).json({ error: "Error en el servidor" });
    }
}

/** Admin: crea fila en apuestas + una fila en Apuestas_detalle por cada pronóstico */
async function crear(req, res) {
    try {
        const { titulo, fechaEvento, fechaLimite, pronosticos } = req.body;

        if (!titulo || !fechaEvento || !fechaLimite || pronosticos.length !== 2) {
            return res.status(400).json({ error: "Debés cargar exactamente 2 pronósticos" });
        }

        const apuesta = await apuestaModel.crear({ titulo, fechaEvento, fechaLimite });

        for (const descripcion of pronosticos) {
            await pronosticoModel.crear({ apuesta, descripcion });
        }

        res.status(201).json({ mensaje: "Apuesta creada correctamente" });

    } catch (error) {
        res.status(500).json({ error: "Error en el servidor" });
    }
}

async function destacar(req, res) {
    try {
        await apuestaModel.destacar(req.params.apuesta);
        res.json({ mensaje: "Apuesta destacada" });
    } catch (error) {
        if (error.code === "DESTACADA_EXISTENTE") {
            return res.status(400).json({ error: error.message });
        }
        res.status(500).json({ error: "Error en el servidor" });
    }
}

async function quitarDestacada(req, res) {
    try {
        await apuestaModel.quitarDestacada(req.params.apuesta);
        res.json({ mensaje: "Apuesta ya no está destacada" });
    } catch (error) {
        res.status(500).json({ error: "Error en el servidor" });
    }
}

/** Admin elige ocurrencia ganadora → estado FIN + GAN/PER en Apuestas_personas */
async function cerrar(req, res) {
    try {
        const { ocurrenciaGanadora } = req.body;

        if (!ocurrenciaGanadora) {
            return res.status(400).json({ error: "Debés indicar la ocurrencia ganadora" });
        }

        await apuestaModel.cerrar(req.params.apuesta, ocurrenciaGanadora);
        res.json({ mensaje: "Apuesta cerrada y resultado registrado" });
    } catch (error) {
        if (error.code === "OCURRENCIA_INVALIDA") {
            return res.status(400).json({ error: error.message });
        }
        res.status(500).json({ error: "Error en el servidor" });
    }
}

module.exports = { obtenerVigentes, obtenerCerradas, obtenerPorApuesta, crear, destacar, quitarDestacada, cerrar };
