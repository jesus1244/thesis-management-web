# Guía Completa: Proceso de Evaluación de Tesis

## Paso 0: Crear una Tesis (Como Admin)

Como admin, puedes crear una tesis y asignártela a ti mismo como estudiante:

### Opción A: Desde la interfaz web

1. **Login como admin**
   - Ve a: `http://localhost:4200/auth`
   - Inicia sesión con tu cuenta admin

2. **Ir a Mis Tesis**
   - En el sidebar, haz clic en "Mis Tesis"
   - Verás el botón "Crear Nueva Tesis"

3. **Crear la tesis**
   - Haz clic en "Crear Nueva Tesis"
   - Llena el formulario:
     - **Título**: "Sistema de Gestión de Evaluaciones de Tesis"
     - **Asesor**: Busca y selecciona un profesor/asesor (o deja que se asigne automáticamente)
   - Haz clic en "Crear"
   - La tesis se creará con estado `draft`

4. **Subir primera versión**
   - En la tarjeta de tu tesis recién creada, haz clic en "Subir Versión"
   - Llena el formulario:
     - **Título de versión**: "Versión 1.0 - Propuesta Inicial"
     - **Abstract**: "Esta tesis propone un sistema completo para gestionar evaluaciones de tesis universitarias con múltiples evaluadores y criterios personalizables."
     - **URL del documento**: "https://docs.google.com/document/d/ejemplo123" (o cualquier URL)
   - Haz clic en "Subir"
   - La tesis cambiará automáticamente a estado `pending_prelim_review`

### Opción B: Desde el backend directamente (API)

Si prefieres crear la tesis directamente vía API:

```bash
# 1. Obtener tu user_id
# Primero necesitas saber tu user_id. Puedes verlo en el frontend después de hacer login,
# o consultando la base de datos

# 2. Crear la tesis
curl -X POST "http://localhost:8000/api/v1/theses/?student_id=TU_USER_ID" \
  -H "Authorization: Bearer TU_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Sistema de Gestión de Evaluaciones de Tesis",
    "advisor_id": "ID_DEL_ASESOR_O_NULL"
  }'

# 3. Subir una versión (esto cambia el estado a pending_prelim_review)
curl -X POST "http://localhost:8000/api/v1/theses/THESIS_ID/versions" \
  -H "Authorization: Bearer TU_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Versión 1.0 - Propuesta Inicial",
    "abstract": "Esta tesis propone un sistema completo para gestionar evaluaciones...",
    "document_url": "https://docs.google.com/document/d/ejemplo123"
  }'
```

### Opción C: Directamente en la base de datos (Rápido para testing)

```sql
-- 1. Crear la tesis
INSERT INTO theses (id, title, student_id, advisor_id, status, created_at, updated_at)
VALUES (
  gen_random_uuid(),
  'Sistema de Gestión de Evaluaciones de Tesis',
  'TU_USER_ID', -- Reemplaza con tu user_id
  NULL, -- O el ID de un asesor
  'draft',
  NOW(),
  NOW()
);

-- 2. Obtener el ID de la tesis recién creada
SELECT id, title FROM theses WHERE student_id = 'TU_USER_ID' ORDER BY created_at DESC LIMIT 1;

-- 3. Crear una versión (esto activará el trigger que cambia el estado)
INSERT INTO thesis_versions (id, thesis_id, version_number, title, abstract, document_url, uploaded_by, created_at)
VALUES (
  gen_random_uuid(),
  'THESIS_ID', -- ID de la tesis del paso anterior
  1,
  'Versión 1.0 - Propuesta Inicial',
  'Esta tesis propone un sistema completo para gestionar evaluaciones de tesis universitarias con múltiples evaluadores y criterios personalizables.',
  'https://docs.google.com/document/d/ejemplo123',
  'TU_USER_ID',
  NOW()
);

-- 4. Verificar que el estado cambió
SELECT id, title, status, current_version_id FROM theses WHERE id = 'THESIS_ID';
```

---

## Flujo Completo de Evaluación

Una vez que tienes la tesis creada con estado `pending_prelim_review`:

### 1. Login como Admin
```
URL: http://localhost:4200/auth
- Inicia sesión con tu cuenta que tiene role.admin
```

### 2. Revisión Preliminar
```
Sidebar → "Revisiones Preliminares"
```
- Verás tu tesis en la lista
- Haz clic en "Aprobar" (el botón verde)
- La tesis cambia a estado `pending_evaluation`

### 3. Asignar Evaluadores
```
Sidebar → "Asignar Evaluadores"
```
- Verás tu tesis aprobada
- Haz clic en "Asignar Evaluadores"
- En el modal:
  - Selecciona 2-3 evaluadores usando los checkboxes
  - Verás el contador "X evaluador(es) seleccionado(s)"
- Haz clic en "Asignar Evaluadores"
- La tesis cambia a estado `in_evaluation`

### 4. Logout y Login como Evaluador
```
Navbar → Icono de usuario → Logout
Login → Usar cuenta de evaluador
```

### 5. Evaluar la Tesis
```
Sidebar → "Evaluaciones" (o "Mis Evaluaciones")
```
- Verás la tesis asignada
- Haz clic en "Evaluar"
- En el modal de evaluación:
  - **Criterios**: Evalúa cada criterio según su tipo:
    - **Numéricos**: Ingresa un valor (ej: 8.5)
    - **Booleanos**: Marca el checkbox si cumple
    - **Texto**: Escribe tu evaluación
  - **Comentarios**: Opcionalmente agrega comentarios por criterio
  - **Puntuación General**: 
    - Puedes calcularla automáticamente: haz clic en "Calcular Automáticamente"
    - O ingresarla manualmente
  - **Comentarios Generales**: Escribe tu evaluación general
- Haz clic en "Enviar Evaluación"
- El estado de tu evaluación cambia a `submitted`

### 6. Verificar Evaluaciones (Como Admin/Coordinador)
```
Login como admin
Sidebar → "Revisiones Preliminares" o una futura vista de "Decisión Final"
```
- Verás todas las evaluaciones completadas
- Puedes decidir aprobar o rechazar la tesis basándote en las evaluaciones

---

## Verificación en la Base de Datos

Para verificar el progreso en cada paso:

```sql
-- Ver estado actual de tu tesis
SELECT 
  t.id,
  t.title,
  t.status,
  t.current_version_id,
  s.full_name as student_name
FROM theses t
LEFT JOIN users s ON t.student_id = s.id
WHERE t.student_id = 'TU_USER_ID';

-- Ver asignaciones de evaluadores
SELECT 
  ea.id,
  ea.thesis_id,
  t.title as thesis_title,
  e.full_name as evaluator_name,
  ea.assigned_at
FROM evaluator_assignments ea
JOIN theses t ON ea.thesis_id = t.id
JOIN users e ON ea.evaluator_id = e.id
WHERE ea.thesis_id = 'TU_THESIS_ID';

-- Ver evaluaciones realizadas
SELECT 
  ev.id,
  ev.overall_score,
  ev.status,
  ev.submitted_at,
  u.full_name as evaluator_name
FROM evaluations ev
JOIN evaluator_assignments ea ON ev.assignment_id = ea.id
JOIN users u ON ea.evaluator_id = u.id
WHERE ea.thesis_id = 'TU_THESIS_ID';

-- Ver respuestas por criterio
SELECT 
  er.id,
  c.name as criterion_name,
  c.type as criterion_type,
  er.score,
  er.boolean_value,
  er.text_value,
  er.comments
FROM evaluation_responses er
JOIN criteria c ON er.criterion_id = c.id
WHERE er.evaluation_id = 'TU_EVALUATION_ID';
```

---

## Crear Criterios de Evaluación (Si no existen)

Antes de poder evaluar, necesitas tener criterios activos:

```
Login como admin
Sidebar → "Criterios de Evaluación"
```

Crea algunos criterios de ejemplo:

1. **Criterio Numérico**
   - Nombre: "Calidad de Redacción"
   - Tipo: Numérico
   - Descripción: "Evalúa la claridad, coherencia y estilo de escritura"
   - Valor mínimo: 0
   - Valor máximo: 10
   - Peso: 20
   - Estado: Activo

2. **Criterio Booleano**
   - Nombre: "Cumple con Formato IEEE"
   - Tipo: Booleano
   - Descripción: "Verifica si el documento cumple con el formato IEEE requerido"
   - Estado: Activo

3. **Criterio de Texto**
   - Nombre: "Fortalezas y Debilidades"
   - Tipo: Texto
   - Descripción: "Describe las principales fortalezas y áreas de mejora de la investigación"
   - Estado: Activo

---

## Crear Usuarios Evaluadores (Si no existen)

Necesitas usuarios con rol `role.evaluator`:

### Opción A: Desde Keycloak

1. Accede a Keycloak: `http://localhost:8080` (o tu URL de Keycloak)
2. Login como admin
3. Realm: master (o el que uses)
4. Users → Add User
5. Crea usuarios: evaluador1@test.com, evaluador2@test.com
6. Role Mappings → Assign role: `role.evaluator`

### Opción B: Desde la base de datos

```sql
-- Insertar usuarios evaluadores
INSERT INTO users (id, email, full_name, created_at, updated_at)
VALUES 
  (gen_random_uuid(), 'evaluador1@test.com', 'Juan Pérez Evaluador', NOW(), NOW()),
  (gen_random_uuid(), 'evaluador2@test.com', 'María González Evaluadora', NOW(), NOW());
```

Luego asigna el rol en Keycloak o en tu sistema de autenticación.

---

## Troubleshooting

### No veo la tesis en "Revisiones Preliminares"
- Verifica que la tesis tenga estado `pending_prelim_review`
- Verifica que has subido al menos una versión

### No veo la tesis en "Asignar Evaluadores"
- Verifica que la tesis tenga estado `pending_evaluation`
- Verifica que has aprobado la revisión preliminar

### No veo la tesis en "Mis Evaluaciones" (como evaluador)
- Verifica que te hayan asignado como evaluador
- Verifica que la tesis tenga estado `in_evaluation`

### Los criterios no aparecen en el formulario de evaluación
- Verifica que existen criterios con `is_active = true`
- Ve a "Criterios de Evaluación" y crea algunos

---

## Resumen de Estados de Tesis

```
draft → pending_prelim_review → pending_evaluation → in_evaluation → approved/rejected
  ↑            ↑                      ↑                    ↑              ↑
  |            |                      |                    |              |
Crear     Subir versión         Aprobar en          Asignar           Decisión
tesis                         prelim-review      evaluadores          final
```

---

## Próximos Pasos (No Implementados Aún)

- **Decisión Final**: Componente para que el coordinador vea todas las evaluaciones y tome la decisión final
- **Vista de Detalle**: Ver todas las versiones, historia de cambios, timeline de evaluaciones
- **Notificaciones**: Emails automáticos en cada cambio de estado
- **Dashboard**: Estadísticas y métricas del proceso de evaluación
