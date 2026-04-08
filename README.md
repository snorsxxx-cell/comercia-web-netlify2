# Comercia POS Portal - versión Netlify

Esta versión está preparada para desplegarse en Netlify con:
- sitio estático
- Netlify Functions para login, registro y respaldos
- Netlify Blobs para guardar usuarios, seriales y archivos de respaldo

## Variables de entorno necesarias
Configura estas variables en Netlify > Site configuration > Environment variables:

- `SESSION_SECRET`
- `BANK_NAME`
- `BANK_BENEFICIARY`
- `BANK_ACCOUNT`
- `BANK_CLABE`
- `CARD_URL`
- `SERIALS_JSON`

Ejemplo para `SERIALS_JSON`:
```json
["COMERCIA-2026-001","COMERCIA-2026-002","COMERCIA-2026-003"]
```

## Despliegue
1. Sube esta carpeta a un repositorio o arrástrala a Netlify.
2. Netlify detectará `package.json` y ejecutará la instalación de dependencias.
3. Configura las variables de entorno.
4. Publica el sitio.

## Notas
- Los formularios de descarga y compra usan Netlify Forms.
- El login y los respaldos usan Netlify Functions.
- Los respaldos permitidos son `.db`, `.sqlite`, `.sqlite3` y `.bak`.
- El logo `assets/icons/logo.png` se mantiene apuntando a la misma ruta. Si no lo subes junto con el proyecto, solo faltará esa imagen.
