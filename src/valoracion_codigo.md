--------------------------------------------------
# Revisión de Código

## 🚨 Problemas Críticos

### 1. Inyección SQL (Vulnerabilidad de Seguridad Alta)
```javascript
// ❌ PELIGROSO: Concatenación directa de parámetros
const query = "SELECT * FROM users WHERE id = " + id;

// ✅ CORRECTO: Usar consultas parametrizadas
async function getUser(id) {
  const query = "SELECT * FROM users WHERE id = ?";
  const result = await db.query(query, [id]);
  return result[0];
}
```
> Un atacante podría pasar `id = "1 OR 1=1"` y obtener **todos los usuarios**.

---

## ⚠️ Problemas Moderados

### 2. Sin validación de entrada ni manejo de errores
```javascript
// ❌ Sin validación ni manejo de errores
async function getUser(id) {
  const query = "SELECT * FROM users WHERE id = ?";
  const result = await db.query(query, [id]);
  return result[0];
}

// ✅ Con validación y manejo de errores
async function getUser(id) {
  if (!id || !Number.isInteger(Number(id)) || id <= 0) {
    throw new Error("ID de usuario inválido");
  }

  try {
    const result = await db.query(
      "SELECT * FROM users WHERE id = ?",
      [id]
    );

    if (!result || result.length === 0) {
      return null; // o throw new Error("Usuario no encontrado")
    }

    return result[0];
  } catch (error) {
    console.error(`Error al obtener usuario con id ${id}:`, error);
    throw error;
  }
}
```

### 3. Uso de `==` en lugar de `===`
```javascript
// ❌ Comparación débil (permite coerciones de tipo)
if (tipo == "vip")

// ✅ Comparación estricta
if (tipo === "vip")
```

---

## 📝 Mejoras de Calidad

### 4. Magic Numbers y escalabilidad en `calcularDescuento`
```javascript
// ❌ Difícil de mantener y escalar
function calcularDescuento(precio, tipo) {
  if (tipo == "vip") {
    return precio * 0.8;
  } else if (tipo == "regular") {
    return precio * 0.9;
  } else {
    return precio;
  }
}

// ✅ Escalable, legible y validado
const DESCUENTOS = {
  vip: 0.80,
  regular: 0.90,
};

function calcularDescuento(precio, tipo) {
  if (typeof precio !== "number" || precio < 0) {
    throw new Error("Precio inválido");
  }

  const factor = DESCUENTOS[tipo] ?? 1;
  return precio * factor;
}
```

---

## ✅ Resumen de Problemas

| # | Problema | Severidad | Categoría |
|---|----------|-----------|-----------|
| 1 | Inyección SQL | 🔴 Crítica | Seguridad |
| 2 | Sin manejo de errores | 🟠 Alta | Robustez |
| 3 | Sin validación de entradas | 🟠 Alta | Robustez |
| 4 | Uso de `==` en vez de `===` | 🟡 Media | Calidad |
| 5 | Magic numbers sin nombrar | 🟡 Media | Mantenibilidad |
| 6 | Diseño rígido de descuentos | 🟢 Baja | Escalabilidad |
--------------------------------------------------

✅ Demo 2: Enviando código con system prompt

--------------------------------------------------
## Revisión de código: Consulta de usuario y cálculo de descuento

Dos funciones cortas pero con problemas importantes: una vulnerabilidad de seguridad crítica en la consulta SQL y algunos detalles de calidad en el cálculo de descuento.

---

## 🐛 Bugs

**`getUser` no maneja el caso de usuario no encontrado.**
Si no existe el usuario, `result[0]` devuelve `undefined` silenciosamente y el código que llame a esta función podría fallar de maneras inesperadas.

```javascript
// ❌ Actual
return result[0]; // puede ser undefined

// ✅ Mejor
if (!result[0]) {
  throw new Error(`Usuario con id ${id} no encontrado`);
}
return result[0];
```

---

## 🔒 Seguridad

**SQL Injection — Severidad CRÍTICA.**
Concatenar el `id` directamente en la query permite que un atacante manipule la consulta. Por ejemplo, con `id = "1 OR 1=1"` se retornarían todos los usuarios.

```javascript
// ❌ Vulnerable
const query = "SELECT * FROM users WHERE id = " + id;

// ✅ Usar parámetros preparados SIEMPRE
const query = "SELECT * FROM users WHERE id = ?";
const result = await db.query(query, [id]);
```

> ⚠️ Tampoco hagas `SELECT *`. Selecciona solo los campos que necesitas para evitar exponer datos sensibles como contraseñas hasheadas.
> ```javascript
> const query = "SELECT id, nombre, email, rol FROM users WHERE id = ?";
> ```

---

## ⚠️ Sugerencias

**1. Usar `===` en lugar de `==`**
El operador `==` hace coerción de tipos y puede dar resultados inesperados en JavaScript.

```javascript
// ❌ Evitar
if (tipo == "vip")

// ✅ Preferir
if (tipo === "vip")
```

**2. Los descuentos como "magic numbers" son difíciles de mantener**
Si el descuento VIP cambia de 20% a 25%, tienes que buscar el `0.8` en el código.

```javascript
// ✅ Centralizar los descuentos
const DESCUENTOS = {
  vip: 0.20,
  regular: 0.10,
};

function calcularDescuento(precio, tipo) {
  const descuento = DESCUENTOS[tipo] ?? 0;
  return precio * (1 - descuento);
}
```

**3. Validar inputs en ambas funciones**

```javascript
async function getUser(id) {
  if (!id || typeof id !== "number") {
    throw new Error("ID de usuario inválido");
  }
  // ...
}

function calcularDescuento(precio, tipo) {
  if (precio < 0) throw new Error("El precio no puede ser negativo");
  // ...
}
```

---

## ✅ Bien hecho

- Buen uso de `async/await`, es más legible que callbacks o `.then()` encadenados.
- La lógica de `calcularDescuento` es clara y fácil de seguir.

---

## Calificación: 4/10

El código tiene buena intención y estructura básica, pero la SQL injection es un bloqueante que no puede llegar a producción. Una vez que corrijas la seguridad y apliques las sugerencias, esta calificación sube fácilmente a un 8. ¡Vas por buen camino! 🚀
--------------------------------------------------