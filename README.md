# 🌐 NetLearn - Plataforma Educativa de Redes

[![Estado](https://img.shields.io/badge/Estado-Activo-success)](https://github.com)
[![Licencia](https://img.shields.io/badge/Licencia-MIT-blue)](LICENSE)
[![Vanilla JS](https://img.shields.io/badge/JavaScript-Vanilla-yellow)](https://developer.mozilla.org/es/docs/Web/JavaScript)

> **Una experiencia de aprendizaje gamificada tipo Duolingo para dominar conceptos de redes de computadoras**

NetLearn es una aplicación web educativa interactiva que transforma el aprendizaje de redes en una experiencia envolvente mediante mecánicas de juego, progresión visual y contenido estructurado en módulos.

---

## ✨ Características Principales

### 🎮 Gamificación Completa
- **Sistema de Puntos**: Gana 10 puntos por respuesta correcta, 5 por intento
- **Sistema de Vidas**: 5 vidas máximo con regeneración automática cada 30 minutos
- **Racha Diaria**: Mantén tu racha conectándote diariamente
- **Progresión Visual**: Roadmap interactivo tipo mapa de videojuego

### 📚 Contenido Educativo
- **4 Módulos Completos**: Fundamentos, Protocolos, Seguridad y Redes Avanzadas
- **15 Lecciones Estructuradas**: Con progresión lógica y desbloqueo secuencial
- **150+ Ejercicios**: Theory, Multiple Choice e Input con validación inteligente
- **Test de Nivel Inicial**: 25 preguntas para personalizar tu experiencia

### 🔒 Sistema de Usuarios
- Multi-usuario simulado con LocalStorage
- Autenticación con email/usuario y contraseña
- Validación robusta de formularios
- Persistencia de progreso automática
- Recuperación de contraseña (UI)

### 💅 Diseño Moderno
- **UI Profesional**: Inspirada en Duolingo con diseño propio
- **Glassmorphism**: Efectos de vidrio en overlays
- **Animaciones Fluidas**: Transiciones CSS optimizadas
- **Responsive**: Adaptado para móvil, tablet y desktop
- **Accesibilidad**: Navegación por teclado y feedback visual
- **Modo Oscuro**: Tema nativo con selector integrado y persistente

---

## � Changelog (Mejoras Recientes)

### Versión 1.1 - Mejoras de Calidad y Accesibilidad

#### 🐛 Correcciones de Bugs
- **[CRÍTICO]** Corregido bug de vida infinita en reintentos de ejercicios
  - Los ejercicios fallidos y re-encolados ya deducen vida correctamente
  - Agregada validación `if (!exercise.isRetry)` antes de deducir vida

#### 🔐 Validaciones Mejoradas
- **Validación de Email**: Implementado regex `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`
- **Validación de Contraseña**: Mínimo 6 caracteres requeridos
- **Validación de Nombre**: Mínimo 3 caracteres requeridos
- Validaciones aplicadas tanto en frontend (app.js) como en capa de datos (db.js)

#### ♿ Accesibilidad (WCAG AA)
- **ARIA Labels**: Agregados atributos `aria-label` y `aria-labelledby` en elementos interactivos
- **Roles Semánticos**: Implementados `role="dialog"`, `role="form"`, `role="status"`, etc.
- **Navegación por Teclado**: Soporte mejorado con `tabindex` y event listeners `onkeypress`
- **Live Regions**: Atributos `aria-live` para anuncios dinámicos (vidas, puntos, carga)
- **Mejora de Contraste**: Ajustados colores de texto para cumplir ratio 4.5:1 WCAG AA
  - `.stat-label`: #6b7280 → #4b5563  
  - `.lesson-description`: #64748b → #475569
  - `.lesson-card.locked .lesson-title`: #94a3b8 → #64748b

#### 📚 Documentación
- **JSDoc**: Agregados comentarios de documentación a funciones principales:
  - `checkAnswer()`, `startLesson()`, `exitLesson()`, `renderExercise()`
  - `submitLogin()`, `submitRegister()`, `renderLessonList()`
  - `registerUser()`, `loginUser()`, `updateStreak()`, `addPoints()`
- **README Completo**: Documentación exhaustiva con estructura, features, instalación
- **Comentarios Inline**: Mejoras de legibilidad en código crítico

#### 🗂️ Modularización
- **lessons.js**: Extraída base de datos de lecciones a archivo separado (~1500 líneas)
  - Mejora significativa de mantenibilidad
  - Reducción de tamaño de app.js de 2742 → ~1300 líneas
- **Limpieza**: Eliminados archivos duplicados (login.html)
- **Estructura Clara**: Separación de responsabilidades (UI, Lógica, Datos)

#### 🔧 Optimizaciones
- **Reducción de Deuda Técnica**: IDs duplicados corregidos (progress-bar unificado)
- **Validación Consistente**: Lógica de validación coherente entre capas
- **Feedback Visual**: Mejoras en clases de error y transiciones
#### 🔔 Sistema de Notificaciones (Verificado al 100%)
- **16 Notificaciones SweetAlert2**: Todas verificadas y funcionando correctamente
- **Notificaciones de Autenticación**:
  - ✅ Error de login (credenciales incorrectas)
  - ✅ Campos faltantes en login (feedback visual)
  - ✅ Validación de registro (nombre, email, contraseña)
  - ✅ Registro exitoso
  - ✅ Error de registro (usuario/email duplicado)
  - ✅ Recuperación de contraseña
  
- **Notificaciones de Juego**:
  - ✅ Sin vidas (al iniciar lección)
  - ✅ Sin vidas (durante lección)
  - ✅ Feedback inline correcto/incorrecto con explicación
  - ✅ Pantalla de lección completada (con estadísticas)
  - ✅ Regeneración de vida (animación visual)
  
- **Notificaciones de Navegación**:
  - ✅ Salir de lección (confirmación)
  - ✅ Salir de lección desde perfil
  - ✅ Cerrar sesión
  - ✅ Resetear contraseña (desde perfil)
  
- **Mensajes Mejorados**:
  - Textos más claros y específicos
  - Colores consistentes (#049FD9 para confirmar, #ef4444 para acciones destructivas)
  - Iconos apropiados (success, error, warning, question)
  - Botones descriptivos ("Continuar aprendiendo" en lugar de "Cancelar")

#### 🎨 Animaciones Agregadas
- **shake**: Para errores y pérdida de vida
- **lifeRegenPulse**: Para regeneración de vida con efecto de brillo verde

### Versión 1.3 - Monetización, Perfil y Estabilidad (Actual)

#### 💎 Sistema de Suscripción Pro
- **Modal Premium**: Nuevo diseño de modal de ventas con glassmorphism, animaciones de corona flotante y gradientes dorados.
- **Planes de Precios**: Opciones Mensual, Semestral y Anual con cálculo de descuentos visuales.
- **Checkout Integrado**: Formulario de pago simulado con validación de métodos de pago y código promocional.
- **Gestión de Suscripción**: Opción para cancelar la suscripción Pro directamente desde el perfil del usuario.
- **UI Premium**: Badges dorados, tarjetas de lecciones bloqueadas con efecto "shimmer" y nodos de roadmap exclusivos para usuarios Pro.

#### 👤 Gestión de Perfil Avanzada
- **Edición de Perfil**: Nueva funcionalidad para modificar el Nombre y Correo Electrónico desde el dashboard.
- **Sincronización Segura**: Lógica de base de datos (`updateUserProfile`) reescrita para prevenir duplicación de cuentas o pérdida de progreso al cambiar el correo electrónico.
- **Rediseño Móvil**: La vista de perfil fue completamente reestructurada para dispositivos móviles, utilizando tarjetas de estadísticas de ancho completo y botones apilados para mejor usabilidad táctil.

#### 🐛 Correcciones Críticas y Estabilidad
- **Bug de Login Resuelto**: Solucionado un error de sintaxis crítico (template literal no escapado) que bloqueaba el inicio de sesión.
- **Bug de Base de Datos (Crash)**: Añadidas validaciones de seguridad en `db.js` para evitar caídas del sistema (`Cannot read properties of null`) al interactuar con cuentas antiguas sin correo electrónico registrado.
- **Consistencia Visual**: Corregido el renderizado del borde de los nodos de lección en el modo oscuro para eliminar el aspecto opaco.

### Versión 1.2 - Modo Oscuro y Robustez

#### 🌙 Modo Oscuro Nativo
- **Implementación**: Variables CSS (`--bg-color`, `--text-color`) para cambio instantáneo sin parpadeos.
- **Persistencia**: Recuerda tu preferencia automáticamente.
- **Diseño**: Adaptación completa de componentes (tarjetas, inputs, badges) para legibilidad en entornos oscuros.

#### 🛡️ Seguridad de Datos
- **Safeguard de Progreso**: El sistema bloquea automáticamente intentos de sobrescribir tu progreso con datos vacíos (por ejemplo, tras un error de carga).
- **Backup de Sesión en Tests**: Las pruebas automatizadas ya no interfieren con tu sesión activa.

#### 🔧 Suite de Depuración (`debug_suite.js`)
- Herramienta integrada para verificar la salud del sistema en tiempo real.
- **Comandos**: `NetLearnDebug.runAll()` ejecuta pruebas de:
  - Consistencia de Login (Simulación de mayúsculas/minúsculas)
  - Aislamiento de Estado (Deep Copy de lecciones)
  - Deducción de Vidas
  - Persistencia de Datos (Safeguard)

#### ⚡ Mejoras de UX
- **Contador de Ejercicios**: Muestra "Repaso" en lugar de números confusos durante reintentos.
- **Timer de Regeneración**: Cuenta regresiva visible para la próxima vida.
- **Botón de Tema**: Switch circular discreto y elegante en el header.

---

## �🚀 Inicio Rápido

### Requisitos Previos
- Navegador moderno (Chrome, Firefox, Safari, Edge)
- Servidor local (opcional para desarrollo)

### Instalación

1. **Clonar el repositorio**
   ```bash
   git clone https://github.com/tuusuario/netlearn.git
   cd netlearn
   ```

2. **Abrir en navegador**
   - **Opción A**: Doble click en `index.html`
   - **Opción B**: Usar servidor local
     ```bash
     # Python 3
     python -m http.server 8000
     
     # Node.js (con http-server)
     npx http-server
     ```

3. **Acceder**
   ```
   http://localhost:8000
   ```

---

## 📁 Estructura del Proyecto

```
netlearn/
├── index.html              # Página principal
├── app.js                  # Lógica principal de la aplicación (~1300 líneas)
├── lessons.js              # Base de datos de lecciones (extraído)
├── db.js                   # Sistema de persistencia LocalStorage
├── debug_suite.js          # Suite de pruebas automatizadas (NUEVO)
├── styles.css              # Estilos completos con diseño modular
├── login.css               # Estilos específicos de login (legacy)
├── login.html              # Template de login (no usado)
├── site.webmanifest        # Manifest para PWA
├── README.md              # Documentación (este archivo)
└── assets/
    └── img/
        ├── favicon.ico
        ├── favicon.svg
        ├── favicon-96x96.png
        ├── apple-touch-icon.png
        └── netlearn-sin-fondo.png
```

---

## 🎯 Módulos de Contenido

### Módulo 1: Fundamentos de Redes
1. **Introducción al Modelo OSI** - Las 7 capas explicadas
2. **Direcciones IP y Subredes** - IPv4, clases, máscaras
3. **Protocolos TCP vs UDP** - Diferencias y casos de uso
4. **Dispositivos de Red** - Hub, Switch, Router

### Módulo 2: Protocolos de Red
5. **Protocolo IP y Enrutamiento** - Tablas, gateways, ARP
6. **DNS** - Sistema de nombres de dominio
7. **HTTP y HTTPS** - Protocolo web y seguridad
8. **Correo Electrónico** - SMTP, POP3, IMAP

### Módulo 3: Seguridad de Redes
9. **Fundamentos de Seguridad** - CIA, Firewall, NAT
10. **VPN y Túneles** - Protocolos VPN, tipos
11. **Criptografía Básica** - Simétrico, asimétrico, hashing

### Módulo 4: Redes Avanzadas
12. **IPv6** - Nueva generación de IPs
13. **VLAN y Segmentación** - Redes virtuales
14. **QoS** - Calidad de servicio
15. **Redes Inalámbricas** - WiFi, estándares, seguridad

---

## 🛠️ Tecnologías Utilizadas

| Tecnología | Versión | Uso |
|------------|---------|-----|
| HTML5 | - | Estructura |
| CSS3 | - | Estilos y animaciones |
| JavaScript | ES6+ | Lógica (Vanilla) |
| LocalStorage | - | Persistencia de datos |
| Font Awesome | 6.5.1 | Iconografía |
| Google Fonts | - | Tipografías (Inter, Poppins, JetBrains Mono) |
| SweetAlert2 | 11.x | Alertas modales |

**Sin dependencias de frameworks** - 100% Vanilla JavaScript

---

## 🎨 Paleta de Colores

```css
/* Colores Principales */  
--primary-blue: #049FD9;
--dark-blue: #1E3A8A;
--success-green: #10B981;
--error-red: #EF4444;
--warning-orange: #F59E0B;

/* Colores de Módulos */
--module-1: linear-gradient(135deg, #049FD9, #1E3A8A);
--module-2: linear-gradient(135deg, #F59E0B, #EA580C);
--module-3: linear-gradient(135deg, #DC2626, #991B1B);
--module-4: linear-gradient(135deg, #374151, #1F2937);
```

---

## ⌨️ Atajos de Teclado

Durante una lección:
- `Esc` - Salir de la lección (con confirmación)
- `←` - Ejercicio anterior
- `→` - Comprobar respuesta / Continuar
- `Enter` - Enviar respuesta (en inputs)

---

## 🐛 Bugs Conocidos (Corregidos en v1.1)

- ✅ **Vida infinita en reintentos**: Ahora solo se descuenta vida en el primer intento
- ✅ **IDs duplicados**: progress-bar unificado a progress-fill
- ✅ **Validaciones débiles**: Email y contraseña validados con regex
- ⚠️ **Landscape mobile**: Puede tener scroll horizontal en placement test

---

## 🔮 Roadmap Futuro

### Próximas Funcionalidades
- [ ] Sistema de achievements/badges
- [ ] Gráficos de progreso con Chart.js
- [x] Modo oscuro (Implementado v1.2)
- [ ] Exportar/importar progreso
- [ ] Compartir resultados en RRSS
- [ ] Tabla de líderes simulada
- [ ] Ejercicios drag & drop
- [ ] Audio para términos técnicos
- [ ] Tests cronometrados
- [ ] Certificado de finalización

### Backend (Futuro)
- [ ] API REST con Node.js/Express
- [ ] Base de datos (MongoDB/PostgreSQL)
- [ ] Autenticación JWT
- [ ] Cloud sync de progreso
- [ ] Analytics de uso
- [ ] Panel de administración

---

## 🤝 Contribuciones

Las contribuciones son bienvenidas. Por favor:

1. Fork el proyecto
2. Crea tu Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add: Amazing Feature'`)
4. Push a la Branch (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

### Guía de Estilo
- Usar ES6+ (const/let, arrow functions, template literals)
- Comentarios en español para funciones principales
- Nombres de variables en camelCase
- Indentación: 4 espacios

---

## 📊 Métricas

| Métrica | Valor |
|---------|-------|
| **Líneas de código** | ~4,500 |
| **Lecciones** | 15 |
| **Ejercicios** | 150+ |
| **Preguntas Placement Test** | 25 |
| **Peso total** | ~350KB |
| **Tiempo de carga** | <500ms |

---

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para más detalles.

---

## 👨‍💻 Autor

**Tu Nombre**
- GitHub: [@tuusuario](https://github.com/tuusuario)
- Email: tu@email.com

---

## 🙏 Agradecimientos

- Inspiración UI/UX: [Duolingo](https://duolingo.com)
- Iconos: [Font Awesome](https://fontawesome.com)
- Componentes UI: [UIverse.io](https://uiverse.io)
- Tipografías: [Google Fonts](https://fonts.google.com)

---

## 📱 Contacto y Soporte

¿Encontraste un bug? ¿Tienes una sugerencia?
- Abre un [Issue](https://github.com/tuusuario/netlearn/issues)
- Contáctame en [tu@email.com](mailto:tu@email.com)

---

<div align="center">

### ⭐ Si te gustó el proyecto, dale una estrella ⭐

**Hecho con ❤️ y mucho ☕**

</div>
