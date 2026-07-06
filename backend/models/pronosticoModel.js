/*
 * pronosticoModel.js — Tablas Apuestas_detalle y Apuestas_personas
 * - crear: nueva opción (ocurrencia) con MAX(ocurrencia)+1 — máximo 2 por apuesta
 * - apostar: INSERT o suma importe si la persona ya apostó esa opción
 * - obtenerPorApuesta: totales vía calcularTotales.js
 */

const { db } = require("../config/db");
const { marcarDatosModificados } = require("../utils/obtenerDatos");
const { obtenerPronosticosConTotales } = require("../utils/calcularTotales");

async function obtenerPorApuesta(apuesta) {
    return obtenerPronosticosConTotales(db, apuesta);
}

/** Agrega una fila en Apuestas_detalle (máximo 2 ocurrencias por apuesta). */
async function crear(pronostico) {
    const { apuesta, descripcion } = pronostico;
    const siguiente = db.prepare(`
        SELECT COALESCE(MAX(ocurrencia), 0) + 1 AS n
        FROM Apuestas_detalle
        WHERE apuesta = ?
    `).get(apuesta);

    if (siguiente.n > 2) {
        throw new Error("Máximo 2 ocurrencias por apuesta");
    }

    db.prepare(`
        INSERT INTO Apuestas_detalle (apuesta, ocurrencia, descripcion)
        VALUES (?, ?, ?)
    `).run(apuesta, siguiente.n, descripcion);
    marcarDatosModificados();
}

/** Comprueba si la apuesta acepta apuestas (ACT y fecha_cierre >= hoy). */
async function obtenerEstadoApuesta(apuesta, ocurrencia) {
    const filaApuesta = db.prepare(`
        SELECT estado, fecha_cierre
        FROM apuestas
        WHERE apuesta = ?
    `).get(apuesta);

    const detalle = db.prepare(`
        SELECT ocurrencia
        FROM Apuestas_detalle
        WHERE apuesta = ? AND ocurrencia = ?
    `).get(apuesta, ocurrencia);

    if (!filaApuesta || !detalle) {
        return null;
    }

    const vencida = db.prepare(`
        SELECT CASE WHEN date(?) < date('now') THEN 1 ELSE 0 END AS vencida
    `).get(filaApuesta.fecha_cierre);

    return {
        estado: filaApuesta.estado,
        fecha_cierre: filaApuesta.fecha_cierre,
        vencida: vencida.vencida
    };
}

/** Guarda cuánto apostó una persona a una ocurrencia (puede sumar si repite). */
async function apostar(apuesta, ocurrencia, persona, importe) {
    db.prepare(`
        INSERT INTO Apuestas_personas (apuesta, ocurrencia, persona, importe, fecha)
        VALUES (?, ?, ?, ?, datetime('now'))
        ON CONFLICT(apuesta, ocurrencia, persona) DO UPDATE SET
            importe = importe + excluded.importe,
            fecha = datetime('now')
    `).run(apuesta, ocurrencia, persona, importe);
    marcarDatosModificados();
}

module.exports = { obtenerPorApuesta, crear, apostar, obtenerEstadoApuesta };
