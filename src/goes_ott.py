#!/usr/bin/env python3
"""Decodificador del formato OTT (encabezado «OTA») de transmisiones GOES, portado de PARSE_OTT de Tide Tool v10
(NOAA/PTWC, Tide.tcl; referencia sugerida por Gilberto en «Decodificacion_GOES_Huitiupan_Penitas», 22-dic-2026).

Trama: tras «OTA» + 1 carácter, cada carácter da 6 bits (ord-64); grupos de 4 caracteres = 24 bits = 3 bytes en orden
little-endian. Bytes 0-3: segundos desde 2000-01-01 00:00 UTC (hora de la última muestra). Después, por cada canal:
2 bytes intervalo de muestreo (min), 2 bytes número de muestras, y las muestras int16 little-endian con signo.
Las unidades/escala de cada canal NO vienen en la trama: se validan contra datos oficiales.
"""
from datetime import datetime, timedelta, timezone

EPOCA = datetime(2000, 1, 1, tzinfo=timezone.utc)


def bytes_ott(cuerpo):
    v = [(ord(c) - 64) & 63 for c in cuerpo]
    out = []
    for k in range(0, len(v) - len(v) % 4, 4):
        n = v[k] | (v[k + 1] << 6) | (v[k + 2] << 12) | (v[k + 3] << 18)   # c3c2c1c0 -> 24 bits
        out += [n & 0xFF, (n >> 8) & 0xFF, (n >> 16) & 0xFF]
    return out


def decodificar(ext):
    """Devuelve {'ultima_utc': datetime, 'canales': [{'canal', 'intervalo_min', 'muestras': [(t, valor_crudo)]}]} o None."""
    i = ext.find('OTA')
    if i < 0:
        return None
    b = bytes_ott(ext[i + 4:])
    if len(b) < 8:
        return None
    seg = b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] << 24)
    ultima = EPOCA + timedelta(seconds=seg)
    canales, k, n = [], 4, 0
    while k + 3 < len(b) - 1:
        intervalo = (b[k] | (b[k + 1] << 8)) & 0x7FFF
        nm = (b[k + 2] | (b[k + 3] << 8)) & 0x7FFF
        k += 4
        if nm == 0 or nm > 500 or intervalo == 0 or intervalo > 1440:
            break
        vals = []
        for j in range(nm):
            if k + 1 >= len(b):
                break
            x = b[k] | (b[k + 1] << 8)
            if x >= 32768:
                x -= 65536
            vals.append(x)
            k += 2
        t0 = ultima - timedelta(minutes=intervalo * (nm - 1))
        canales.append({'canal': n, 'intervalo_min': intervalo, 'muestras': [(t0 + timedelta(minutes=intervalo * j), v) for j, v in enumerate(vals)]})
        n += 1
    return {'ultima_utc': ultima, 'canales': canales}
