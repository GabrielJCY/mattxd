import { db } from "@/src/lib/db";
import { validarCodigoQR } from "@/src/lib/grammars/skuGrammar";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") || "").trim();

  if (!query) {
    return NextResponse.json([]);
  }

  // Si la entrada tiene estructura de código SKU (guiones), validar primero con G_SKU
  if (query.includes("-")) {
    const validacion = validarCodigoQR(query);

    if (!validacion.valid) {
      return NextResponse.json(
        { error: validacion.error },
        { status: 400 }
      );
    }

    const resSku = await db.execute({
      sql: `
        SELECT 
          p.id_producto, 
          p.nombre, 
          MIN(m.precio) as precio_min, 
          MAX(m.precio) as precio_max
        FROM producto p
        JOIN modelo m ON p.id_producto = m.id_producto
        WHERE m.id_modelo = ?
        GROUP BY p.id_producto
        LIMIT 5
      `,
      args: [validacion.data.idModelo],
    });

    return NextResponse.json(resSku.rows);
  }

  // Búsqueda estándar por nombre de producto
  const res = await db.execute({
    sql: `
      SELECT 
        p.id_producto, 
        p.nombre, 
        MIN(m.precio) as precio_min, 
        MAX(m.precio) as precio_max
      FROM producto p
      JOIN modelo m ON p.id_producto = m.id_producto
      WHERE p.nombre LIKE ?
      GROUP BY p.id_producto
      LIMIT 5
    `,
    args: [`%${query}%`],
  });

  return NextResponse.json(res.rows);
}