/*
 * obtenerDatos.js — LEE SQLite y arma el objeto que consume el frontend
 * ───────────────────────────────────────────────────────────────────
 * GET /api/datos usa esta función (sin escribir archivos).
 * marcarDatosModificados() se llama tras cada INSERT/UPDATE para el polling.
 */

const {
    calcularPozoBruto,
    calcularPozoNeto,
    sumarImporteOcurrencia
} = require("./calcularTotales");

let ultimaModificacion = new Date().toISOString();

function marcarDatosModificados() {
    ultimaModificacion = new Date().toISOString();
}

function obtenerDatos(db) {
    const apuestasRaw = db.prepare(`
        SELECT apuesta, evento, fecha_evento, fecha_cierre, prioridad, comision, estado
        FROM apuestas
        ORDER BY apuesta
    `).all();

    const apuestas = apuestasRaw.map(function(a) {
        const pozoBruto = calcularPozoBruto(db, a.apuesta);
        return Object.assign({}, a, {
            pozoBruto: pozoBruto,
            pozoNeto: calcularPozoNeto(db, a.apuesta)
        });
    });

    const detalleRaw = db.prepare(`
        SELECT apuesta, ocurrencia, descripcion
        FROM Apuestas_detalle
        ORDER BY apuesta, ocurrencia
    `).all();

    const Apuestas_detalle = detalleRaw.map(function(d) {
        const pozoNeto = calcularPozoNeto(db, d.apuesta);
        const totalApostado = sumarImporteOcurrencia(db, d.apuesta, d.ocurrencia);
        return Object.assign({}, d, {
            totalApostado: totalApostado,
            dividendo: totalApostado > 0 ? pozoNeto / totalApostado : 0
        });
    });

    return {
        actualizado: ultimaModificacion,
        personas: db.prepare(`
            SELECT persona, apellido, nombre, dni, fecha_nacimiento, mail, telefono, estado, clave
            FROM personas
            ORDER BY persona
        `).all(),
        apuestas: apuestas,
        Apuestas_detalle: Apuestas_detalle,
        Apuestas_personas: db.prepare(`
            SELECT apuesta, ocurrencia, persona, fecha, importe, resultado
            FROM Apuestas_personas
            ORDER BY apuesta, ocurrencia, persona
        `).all()
    };
}

module.exports = { obtenerDatos, marcarDatosModificados };
