/*
 * calcularTotales.js — SUM(importe) EN SQL (sin JOIN)
 * ───────────────────────────────────────────────────
 * Como el ejemplo del profe con MAX, pero usando SUM para:
 * - Pozo bruto de una apuesta (suma de todos los importes).
 * - Total apostado por cada ocurrencia (opción).
 * - Dividendo = pozoNeto / totalApostado en esa opción.
 *
 * Parámetro apuesta = valor de la columna apuesta en la base (ej: 1003).
 */

/** Suma todos los importes de Apuestas_personas para una apuesta. */
function calcularPozoBruto(db, apuesta) {
    const fila = db.prepare(`
        SELECT IFNULL(SUM(importe), 0) AS total
        FROM Apuestas_personas
        WHERE apuesta = ?
    `).get(apuesta);

    return fila.total || 0;
}

/** Pozo bruto menos el % de comisión de la tabla apuestas. */
function calcularPozoNeto(db, apuesta) {
    const filaApuesta = db.prepare(`
        SELECT comision FROM apuestas WHERE apuesta = ?
    `).get(apuesta);

    const pozoBruto = calcularPozoBruto(db, apuesta);
    const comision = filaApuesta ? filaApuesta.comision : 10;
    return pozoBruto - (pozoBruto * comision / 100);
}

/** Suma importes solo de una ocurrencia (una opción del pronóstico). */
function sumarImporteOcurrencia(db, apuesta, ocurrencia) {
    const fila = db.prepare(`
        SELECT IFNULL(SUM(importe), 0) AS total
        FROM Apuestas_personas
        WHERE apuesta = ? AND ocurrencia = ?
    `).get(apuesta, ocurrencia);

    return fila.total || 0;
}

/** Lista opciones de una apuesta con totalApostado y dividendo calculados. */
function obtenerPronosticosConTotales(db, apuesta) {
    const pozoNeto = calcularPozoNeto(db, apuesta);

    const detalles = db.prepare(`
        SELECT apuesta, ocurrencia, descripcion
        FROM Apuestas_detalle
        WHERE apuesta = ?
        ORDER BY ocurrencia
    `).all(apuesta);

    return detalles.map(function(d) {
        const totalApostado = sumarImporteOcurrencia(db, apuesta, d.ocurrencia);
        return {
            ocurrencia: d.ocurrencia,
            apuesta: d.apuesta,
            descripcion: d.descripcion,
            totalApostado: totalApostado,
            dividendo: totalApostado > 0 ? pozoNeto / totalApostado : 0
        };
    });
}

module.exports = {
    calcularPozoBruto,
    calcularPozoNeto,
    sumarImporteOcurrencia,
    obtenerPronosticosConTotales
};
