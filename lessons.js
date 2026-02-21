/**
 * NetLearn - Lessons Database
 * Contenido educativo completo: 15 lecciones en 4 módulos
 * 
 * Estructura de cada lección:
 * - id: Identificador único
 * - title: Título de la lección
 * - description: Descripción breve
 * - module: Módulo al que pertenece (para agrupación visual)
 * - locked: Estado inicial (siempre true excepto primera lección)
 * - exercises: Array de ejercicios (theory | multiple-choice | input)
 */

const lessons = [
    // ========== MÓDULO 1: FUNDAMENTOS DE REDES ==========
    {
        id: 1,
        title: "Introducción al Modelo OSI",
        description: "Aprende las 7 capas del modelo OSI y su función",
        module: "Módulo 1: Fundamentos",
        locked: false,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "El Modelo OSI: El Pastel de Capas",
                    text: `<p>Las redes son complejas, así que las dividimos en 7 capas, como un pastel.</p>
                    <p>Cada capa tiene un trabajo y no se preocupa del resto. Imagina enviar un pedido de Amazon:</p>
                    <ul>
                        <li><strong>Capa 7 (Aplicación):</strong> Tú haciendo click en "Comprar".</li>
                        <li><strong>Capa 4 (Transporte):</strong> La caja donde va el producto.</li>
                        <li><strong>Capa 1 (Física):</strong> El camión que lleva la caja por la carretera.</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué capa gestiona el formato y cifrado de los datos?",
                options: ["Aplicación", "Presentación", "Sesión", "Transporte"],
                correctAnswer: 1,
                explanation: "La capa de Presentación (capa 6) prepara los datos para que puedan ser utilizados por la capa de aplicación, incluyendo cifrado."
            },
            {
                type: "theory",
                content: {
                    title: "Capa 4: Transporte",
                    text: `<p>Bajando en el modelo, llegamos al corazón de la comunicación:</p>
                    <p><strong>4. Transporte:</strong> Se encarga de que los datos lleguen de un extremo a otro.</p>
                    <ul>
                        <li>Define CÓMO se envían los datos (fiable o rápido).</li>
                        <li>Usa puertos para dirigir datos a la aplicación correcta.</li>
                        <li>Protocolos principales: <strong>TCP</strong> (Fiable) y <strong>UDP</strong> (Rápido).</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué protocolo opera en la capa de Transporte?",
                options: ["HTTP", "IP", "TCP", "Ethernet"],
                correctAnswer: 2,
                explanation: "TCP (Transmission Control Protocol) es uno de los protocolos principales de la capa 4."
            },
            {
                type: "theory",
                content: {
                    title: "Capa 3: Red",
                    text: `<p>Esta capa es fundamental para conectar el mundo:</p>
                    <p><strong>3. Red:</strong> Se encarga del <strong>Enrutamiento</strong> y direccionamiento lógico.</p>
                    <ul>
                        <li>Determina la mejor ruta para los datos.</li>
                        <li>Usa <strong>Direcciones IP</strong> para identificar dispositivos globales.</li>
                        <li>El dispositivo estrella aquí es el <strong>Router</strong>.</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué capa se encarga del enrutamiento de paquetes usando IPs?",
                options: ["Aplicación", "Transporte", "Red", "Física"],
                correctAnswer: 2,
                explanation: "La capa de Red (capa 3) utiliza direcciones IP para enrutar paquetes a través de diferentes redes."
            },
            {
                type: "theory",
                content: {
                    title: "Capa 2: Enlace de Datos",
                    text: `<p>Ya estamos cerca del hardware:</p>
                    <p><strong>2. Enlace de Datos:</strong> Mueve los datos entre dispositivos <strong>directamente conectados</strong>.</p>
                    <ul>
                        <li>Usa <strong>Direcciones MAC</strong> (físicas).</li>
                        <li>Detecta errores en el cable o medio.</li>
                        <li>Tecnologías: Ethernet (cable), WiFi.</li>
                        <li>El <strong>Switch</strong> opera aquí.</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿En qué capa operan Ethernet y WiFi?",
                options: ["Capa 1", "Capa 2", "Capa 3", "Capa 4"],
                correctAnswer: 1,
                explanation: "Ethernet y WiFi son tecnologías de la capa de Enlace de Datos (Capa 2)."
            },
            {
                type: "theory",
                content: {
                    title: "Capa 1: Física",
                    text: `<p>La base de todo:</p>
                    <p><strong>1. Física:</strong> Es el medio real de transmisión.</p>
                    <ul>
                        <li>Cables, fibra óptica, ondas de radio.</li>
                        <li>Transmite <strong>Bits</strong> (0s y 1s).</li>
                        <li>No entiende de direcciones ni contenido, solo envía señales.</li>
                    </ul>
                    <p><em>Truco: "Amigos (A) Presentes (P) Son (S) Tan (T) Nobles (N) En (E) Fiestas (F)"</em></p>`
                }
            },
            {
                type: "input",
                question: "¿Qué capa del modelo OSI transmite bits puros por el medio físico?",
                correctAnswer: "Física",
                explanation: "La capa Física (capa 1) se encarga de transmitir la señal cruda (bits) por el cable o aire."
            }
        ]
    },
    {
        id: 2,
        title: "Direcciones IP y Subredes",
        description: "Comprende las direcciones IPv4 y el concepto de subredes",
        module: "Módulo 1: Fundamentos",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "¿Qué es una dirección IP?",
                    text: `<p>Si Internet fuera el mundo real, la **IP** sería tu dirección postal.</p>
                    <ul>
                        <li>Sin ella, el cartero (el router) no sabe dónde dejar el paquete.</li>
                        <li><strong>IPv4:</strong> Es el sistema clásico (ej: <code>192.168.1.50</code>). Son 4 números separados por puntos.</li>
                        <li>Como somos muchos en el mundo, estas direcciones se están agotando.</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Cuántos bits tiene una dirección IPv4?",
                options: ["16 bits", "32 bits", "64 bits", "128 bits"],
                correctAnswer: 1,
                explanation: "IPv4 utiliza 32 bits, lo que permite aproximadamente 4.3 mil millones de direcciones."
            },
            {
                type: "theory",
                content: {
                    title: "Clases de IPs: Tamaños de Terreno",
                    text: `<p>Antiguamente, repartíamos las IPs por tamaños de organización:</p>
                    <ul>
                        <li><strong>Clase A:</strong> Para gigantes (Gobiernos, multinacionales). Todo el mundo cabe ahí.</li>
                        <li><strong>Clase B:</strong> Universidades y empresas grandes.</li>
                        <li><strong>Clase C:</strong> Pequeñas redes (como tu casa o el bar de la esquina). Empiezan por <strong>192</strong>.</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Cuál es el primer número (octeto) de una IP Clase C?",
                options: ["1-126", "128-191", "192-223", "224-239"],
                correctAnswer: 2,
                explanation: "Las redes Clase C, usadas comúnmente en LANs pequeñas, comienzan con 192 a 223."
            },
            {
                type: "theory",
                content: {
                    title: "Direcciones Privadas (RFC 1918)",
                    text: `<p>No todas las IPs funcionan en Internet. Algunas son solo para uso local (privadas):</p>
                    <ul>
                        <li><strong>10.x.x.x:</strong> Redes grandes privadas.</li>
                        <li><strong>172.16.x.x - 172.31.x.x:</strong> Redes medianas.</li>
                        <li><strong>192.168.x.x:</strong> La más común en hogares y oficinas pequeñas.</li>
                    </ul>
                    <p>Estas IPs no son enrutables en Internet (necesitan NAT).</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Cuál de estas es una dirección IP privada comúnmente usada en casa?",
                options: ["8.8.8.8", "192.168.1.1", "1.1.1.1", "172.50.1.1"],
                correctAnswer: 1,
                explanation: "192.168.1.1 pertenece al rango privado de Clase C, estándar en routers domésticos."
            },
            {
                type: "theory",
                content: {
                    title: "Máscara de Subred: El Código Postal",
                    text: `<p>La máscara define "qué parte es la calle" y "qué parte es el número de casa".</p>
                    <p>En una máscara <strong>/24</strong> (255.255.255.0):</p>
                    <ul>
                        <li>Los primeros 3 números (192.168.1) son la <strong>Calle</strong> (todos los vecinos la comparten).</li>
                        <li>El último número (.50) es tu <strong>Casa</strong> (única para ti).</li>
                    </ul>`
                }
            },
            {
                type: "input",
                question: "¿Cuál es la máscara de subred por defecto para una red Clase C? (Formato: x.x.x.x)",
                correctAnswer: "255.255.255.0",
                explanation: "255.255.255.0 indica que los primeros 3 octetos son la red, típico de Clase C (/24)."
            },
            {
                type: "theory",
                content: {
                    title: "IPs Especiales: Loopback y Broadcast",
                    text: `<p>Hay IPs reservadas con funciones únicas:</p>
                    <ul>
                        <li><strong>Loopback (localhost):</strong> <code>127.0.0.1</code>. Es tu propio ordenador. "Yo mismo".</li>
                        <li><strong>Broadcast:</strong> La última IP de una red (ej: 192.168.1.255). Envía datos a TODOS en la red.</li>
                    </ul>`
                }
            },
            {
                type: "input",
                question: "¿Cuál es la IP de loopback o localhost?",
                correctAnswer: "127.0.0.1",
                explanation: "127.0.0.1 es la dirección reservada para que un equipo se comunique consigo mismo."
            }
        ]
    },
    {
        id: 3,
        title: "Protocolos TCP vs UDP",
        description: "Diferencias entre los protocolos de la capa de transporte",
        module: "Módulo 1: Fundamentos",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "TCP vs UDP: La Carta y la Postal",
                    text: `<p>Para enviar datos, podemos elegir dos formas (protocolos):</p>
                    <ul>
                        <li><strong>TCP:</strong> Es como una <strong>Carta Certificada</strong>. Es más lento, pero te aseguras de que llegó y te firman el recibido (ACK).</li>
                        <li><strong>UDP:</strong> Es como enviar una <strong>Postal</strong>. La echas al buzón y te olvidas. Es rapidísimo, pero si se pierde, se

 perdió.</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Cuáles son los dos protocolos principales de la capa de transporte?",
                options: ["IP y MAC", "TCP y UDP", "HTTP y DNS", "FTP y SSH"],
                correctAnswer: 1,
                explanation: "TCP y UDP son los protocolos fundamentales que gestionan la transmisión de datos en la capa 4."
            },
            {
                type: "theory",
                content: {
                    title: "TCP: El Confiable (Protocolo de Control de Transmisión)",
                    text: `<p>TCP prioriza la <strong>Fiabilidad</strong>.</p>
                    <ul>
                        <li><strong>Orientado a conexión:</strong> "Llama" antes de hablar.</li>
                        <li><strong>Garantiza entrega:</strong> Si se pierde un paquete, lo reenvía.</li>
                        <li><strong>Ordenado:</strong> Los datos llegan en orden exacto.</li>
                        <li>Uso: Navegar web (HTTP), Email (SMTP), Archivos (FTP).</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Cuál es la principal ventaja de TCP?",
                options: ["Es más rápido", "Garantiza la entrega de datos", "Usa menos recursos", "No requiere handshake"],
                correctAnswer: 1,
                explanation: "TCP garantiza que todos los paquetes lleguen correctamente y en el orden adecuado."
            },
            {
                type: "theory",
                content: {
                    title: "UDP: El Rápido (Protocolo de Datagramas de Usuario)",
                    text: `<p>UDP prioriza la <strong>Velocidad</strong>.</p>
                    <ul>
                        <li><strong>Sin conexión:</strong> Simplemente "lanza" los datos.</li>
                        <li><strong>No garantiza entrega:</strong> Si se pierde algo, mala suerte.</li>
                        <li><strong>Baja latencia:</strong> Menos burocracia = más rapidez.</li>
                        <li>Uso: Streaming, Juegos online, VoIP, DNS.</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué protocolo es más apropiado para streaming de video en vivo?",
                options: ["TCP", "UDP", "ICMP", "FTP"],
                correctAnswer: 1,
                explanation: "UDP es ideal para streaming porque es rápido y perder algunos cuadros es mejor que detener el video para retransmitir."
            },
            {
                type: "theory",
                content: {
                    title: "El Saludo de TCP (Three-Way Handshake)",
                    text: `<p>Antes de enviar datos, TCP establece una conexión formal en 3 pasos:</p>
                    <ol>
                        <li><strong>SYN:</strong> Cliente dice "¿Hola? Quiero conectar".</li>
                        <li><strong>SYN-ACK:</strong> Servidor dice "Te escucho (ACK) y también quiero conectar (SYN)".</li>
                        <li><strong>ACK:</strong> Cliente dice "Entendido, conexión establecida".</li>
                    </ol>
                    <p>Solo después de esto se envían datos reales.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Cuántos pasos tiene el handshake de TCP?",
                options: ["1 paso", "2 pasos", "3 pasos", "4 pasos"],
                correctAnswer: 2,
                explanation: "El TCP three-way handshake consta de 3 pasos: SYN, SYN-ACK, ACK, estableciendo una conexión fiable."
            },
            {
                type: "theory",
                content: {
                    title: "Puertos: Las puertas de las aplicaciones",
                    text: `<p>Tanto TCP como UDP usan <strong>puertos</strong> para saber a qué aplicación entregar los datos en el destino.</p>
                    <ul>
                        <li><strong>80/443:</strong> Web (HTTP/HTTPS) - TCP</li>
                        <li><strong>53:</strong> DNS - UDP (principalmente)</li>
                        <li><strong>25:</strong> Email (SMTP) - TCP</li>
                        <li>Hay 65,535 puertos posibles.</li>
                    </ul>`
                }
            },
            {
                type: "input",
                question: "¿Qué puerto estándar utiliza el protocolo HTTP?",
                correctAnswer: "80",
                explanation: "El puerto 80 es el estándar para tráfico web no cifrado (HTTP)."
            }
        ]
    },
    {
        id: 4,
        title: "Dispositivos de Red",
        description: "Hub, Switch, Router y sus diferencias fundamentales",
        module: "Módulo 1: Fundamentos",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "Introducción a Dispositivos de Red",
                    text: `<p>Para montar una red, necesitamos hardware específico. Los tres dispositivos clásicos son el <strong>Hub</strong>, el <strong>Switch</strong> y el <strong>Router</strong>.</p>
                    <p>Aunque por fuera se parecen (cajas con luces y puertos), funcionan de manera MUY diferente.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Cuáles son los tres dispositivos de red principales mencionados?",
                options: ["Monitor, Teclado, Mouse", "Hub, Switch, Router", "Cable, WiFi, Bluetooth", "Windows, Linux, Mac"],
                correctAnswer: 1,
                explanation: "Hub, Switch y Router son los bloques fundamentales de la infraestructura de red."
            },
            {
                type: "theory",
                content: {
                    title: "El Hub: El Megáfono",
                    text: `<p>El <strong>Hub</strong> es un dispositivo antiguo y "tonto".</p>
                    <p>Imagina a alguien con un megáfono en una fiesta: Cuando habla, <strong>TODOS</strong> le escuchan, quiera o no.</p>
                    <p>Esto genera mucho ruido (tráfico innecesario) y choques de conversaciones (colisiones). Ya casi no se usan.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué dispositivo envía los datos entrantes a TODOS los puertos sin distinción?",
                options: ["Switch", "Router", "Hub", "Firewall"],
                correctAnswer: 2,
                explanation: "El Hub es un repetidor multipuerto que inunda todos los puertos con los datos recibidos, sin inteligencia."
            },
            {
                type: "theory",
                content: {
                    title: "El Switch: El Cartero Inteligente",
                    text: `<p>El <strong>Switch</strong> es listo. Se aprende los nombres de todos (direcciones MAC).</p>
                    <p>Cuando llega una carta para "Juan", se la entrega <strong>SOLO</strong> a Juan, sin molestar a los demás.</p>
                    <p>Es discreto, eficiente y rápido. Es el rey de la red local (LAN).</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué dirección utiliza un Switch para tomar decisiones de envío?",
                options: ["Dirección IP", "Dirección MAC", "Puerto TCP", "URL"],
                correctAnswer: 1,
                explanation: "El Switch opera en capa 2 y utiliza direcciones MAC físicas para dirigir las tramas al puerto correcto."
            },
            {
                type: "theory",
                content: {
                    title: "El Router (Enrutador): El Líder Global",
                    text: `<p>El <strong>Router</strong> conecta redes diferentes (Capa 3).</p>
                    <ul>
                        <li><strong>Función:</strong> Conecta tu LAN (casa) con Internet (WAN).</li>
                        <li><strong>Direccionamiento:</strong> Usa direcciones <strong>IP</strong>.</li>
                        <li><strong>Aislamiento:</strong> No deja pasar "ruido" (broadcasts) de una red a otra.</li>
                        <li>Es la puerta de salida a Internet.</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué dispositivo se usa para conectar dos redes diferentes (ej: tu casa e Internet)?",
                options: ["Hub", "Switch", "Router", "Repetidor"],
                correctAnswer: 2,
                explanation: "El Router es el encargado de enrutar tráfico entre redes lógicas distintas usando direcciones IP."
            },
            {
                type: "theory",
                content: {
                    title: "Resumen y Dominios",
                    text: `<p>Un concepto clave es el <strong>Dominio de Colisión</strong> (donde los paquetes pueden chocar) y <strong>Dominio de Broadcast</strong> (hasta donde llega un grito a todos).</p>
                    <ul>
                        <li><strong>Hub:</strong> 1 Dominio de colisión gigante (caos).</li>
                        <li><strong>Switch:</strong> Separa colisiones (orden), pero 1 Dominio de Broadcast (todos se escuchan).</li>
                        <li><strong>Router:</strong> Separa TODO. Los broadcasts no atraviesan un router.</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué dispositivo separa dominios de broadcast?",
                options: ["Hub", "Switch", "Router", "Cable"],
                correctAnswer: 2,
                explanation: "Los Routers bloquean las transmisiones de broadcast, confinando el tráfico de difusión a la red local."
            }
        ]
    },

    // ========== MÓDULO 2: PROTOCOLOS DE RED ==========
    {
        id: 5,
        title: "Protocolo IP y Enrutamiento",
        description: "Direccionamiento IP avanzado y tablas de enrutamiento",
        module: "Módulo 2: Protocolos",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "Protocolo IP y Enrutamiento",
                    text: `<p>El protocolo IP (Internet Protocol) es fundamental para la comunicación en redes.</p>
                    <p><strong>Funciones del protocolo IP:</strong></p>
                    <ul>
                        <li>Direccionamiento de dispositivos</li>
                        <li>Fragmentación de paquetes</li>
                        <li>Enrutamiento entre redes</li>
                        <li>Sin garantía de entrega (best-effort)</li>
                    </ul>
                    <p><strong>Protocolo ARP (Address Resolution Protocol):</strong></p>
                    <ul>
                        <li>Traduce direcciones IP a direcciones MAC</li>
                        <li>Opera en la capa de enlace</li>
                        <li>Mantiene una tabla ARP en cache</li>
                    </ul>
                    <p><strong>Tabla de enrutamiento:</strong></p>
                    <ul>
                        <li>Contiene rutas a diferentes redes</li>
                        <li>Incluye red destino, gateway y métrica</li>
                        <li>Puede ser estática o dinámica</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué protocolo traduce direcciones IP a direcciones MAC?",
                options: ["DHCP", "DNS", "ARP", "ICMP"],
                correctAnswer: 2,
                explanation: "ARP (Address Resolution Protocol) traduce direcciones IP a direcciones MAC en la red local."
            },
            {
                type: "multiple-choice",
                question: "¿Qué información NO se encuentra típicamente en una tabla de enrutamiento?",
                options: ["Red destino", "Gateway", "Dirección MAC", "Métrica"],
                correctAnswer: 2,
                explanation: "Las tablas de enrutamiento contienen información de capa 3 (IP), no direcciones MAC (capa 2)."
            },
            {
                type: "input",
                question: "¿Cuál es la dirección IP de loopback en IPv4?",
                correctAnswer: "127.0.0.1",
                explanation: "127.0.0.1 es la dirección de loopback que apunta al propio dispositivo."
            }
        ]
    },
    {
        id: 6,
        title: "DNS - Sistema de Nombres de Dominio",
        description: "Funcionamiento del DNS y jerarquía de nombres",
        module: "Módulo 2: Protocolos",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "Sistema de Nombres de Dominio (DNS)",
                    text: `<p>DNS traduce nombres de dominio legibles (como google.com) a direcciones IP.</p>
                    <p><strong>Jerarquía DNS:</strong></p>
                    <ul>
                        <li><strong>Root servers:</strong> Nivel superior (.)</li>
                        <li><strong>TLD servers:</strong> Dominios de nivel superior (.com, .org, .es)</li>
                        <li><strong>Authoritative servers:</strong> Servidores específicos del dominio</li>
                    </ul>
                    <p><strong>Tipos de registros DNS:</strong></p>
                    <ul>
                        <li><strong>A:</strong> Dirección IPv4</li>
                        <li><strong>AAAA:</strong> Dirección IPv6</li>
                        <li><strong>CNAME:</strong> Alias de otro dominio</li>
                        <li><strong>MX:</strong> Servidor de correo</li>
                        <li><strong>TXT:</strong> Texto arbitrario</li>
                        <li><strong>NS:</strong> Servidor de nombres</li>
                    </ul>
                    <p><strong>Proceso de resolución:</strong> Cliente → DNS Resolver → Root → TLD → Authoritative → Respuesta</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué tipo de registro DNS se usa para direcciones IPv4?",
                options: ["AAAA", "A", "CNAME", "MX"],
                correctAnswer: 1,
                explanation: "El registro tipo A (Address) se usa para mapear nombres de dominio a direcciones IPv4."
            },
            {
                type: "multiple-choice",
                question: "¿Qué registro DNS especifica el servidor de correo de un dominio?",
                options: ["A", "CNAME", "MX", "TXT"],
                correctAnswer: 2,
                explanation: "El registro MX (Mail eXchange) especifica los servidores de correo para un dominio."
            },
            {
                type: "multiple-choice",
                question: "¿En qué puerto opera el servicio DNS por defecto?",
                options: ["Puerto 80", "Puerto 443", "Puerto 53", "Puerto 25"],
                correctAnswer: 2,
                explanation: "DNS opera en el puerto 53, usando tanto UDP como TCP."
            }
        ]
    },
    {
        id: 7,
        title: "HTTP y HTTPS",
        description: "Protocolos de transferencia de hipertexto",
        module: "Módulo 2: Protocolos",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "HTTP y HTTPS",
                    text: `<p>HTTP (HyperText Transfer Protocol) es el protocolo base de la web.</p>
                    <p><strong>Métodos HTTP principales:</strong></p>
                    <ul>
                        <li><strong>GET:</strong> Solicitar datos</li>
                        <li><strong>POST:</strong> Enviar datos</li>
                        <li><strong>PUT:</strong> Actualizar recurso completo</li>
                        <li><strong>DELETE:</strong> Eliminar recurso</li>
                        <li><strong>PATCH:</strong> Actualización parcial</li>
                    </ul>
                    <p><strong>Códigos de estado HTTP:</strong></p>
                    <ul>
                        <li><strong>2xx:</strong> Éxito (200 OK, 201 Created)</li>
                        <li><strong>3xx:</strong> Redirección (301 Moved, 302 Found)</li>
                        <li><strong>4xx:</strong> Error del cliente (404 Not Found, 403 Forbidden)</li>
                        <li><strong>5xx:</strong> Error del servidor (500 Internal Error, 503 Unavailable)</li>
                    </ul>
                    <p><strong>HTTPS = HTTP + SSL/TLS:</strong></p>
                    <ul>
                        <li>Cifrado de datos en tránsito</li>
                        <li>Autenticación del servidor</li>
                        <li>Integridad de los datos</li>
                        <li>Usa certificados digitales</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué código de estado HTTP indica que un recurso no fue encontrado?",
                options: ["200", "301", "404", "500"],
                correctAnswer: 2,
                explanation: "El código 404 (Not Found) indica que el recurso solicitado no existe en el servidor."
            },
            {
                type: "multiple-choice",
                question: "¿Qué método HTTP se usa típicamente para enviar un formulario?",
                options: ["GET", "POST", "PUT", "DELETE"],
                correctAnswer: 1,
                explanation: "POST se usa para enviar datos al servidor, como formularios o archivos."
            },
            {
                type: "multiple-choice",
                question: "¿Qué protocolo usa HTTPS para cifrar la comunicación?",
                options: ["SSH", "SSL/TLS", "IPSec", "VPN"],
                correctAnswer: 1,
                explanation: "HTTPS usa SSL/TLS para cifrar la comunicación entre cliente y servidor."
            }
        ]
    },
    {
        id: 8,
        title: "Protocolos de Correo Electrónico",
        description: "SMTP, POP3 e IMAP explicados",
        module: "Módulo 2: Protocolos",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "Protocolos de Email",
                    text: `<p>El correo electrónico usa diferentes protocolos para enviar y recibir mensajes.</p>
                    <p><strong>SMTP (Simple Mail Transfer Protocol):</strong></p>
                    <ul>
                        <li>Puerto 25 (sin cifrado) o 587 (con STARTTLS)</li>
                        <li>Usado para ENVIAR correos</li>
                        <li>Comunicación entre servidores de correo</li>
                        <li>Requiere autenticación</li>
                    </ul>
                    <p><strong>POP3 (Post Office Protocol v3):</strong></p>
                    <ul>
                        <li>Puerto 110 (sin cifrado) o 995 (SSL)</li>
                        <li>Usado para RECIBIR correos</li>
                        <li>Descarga y elimina del servidor</li>
                        <li>No sincroniza entre dispositivos</li>
                    </ul>
                    <p><strong>IMAP (Internet Message Access Protocol):</strong></p>
                    <ul>
                        <li>Puerto 143 (sin cifrado) o 993 (SSL)</li>
                        <li>Usado para RECIBIR correos</li>
                        <li>Mantiene correos en el servidor</li>
                        <li>Sincroniza entre múltiples dispositivos</li>
                        <li>Permite carpetas y organización</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué protocolo se usa para ENVIAR correos electrónicos?",
                options: ["POP3", "IMAP", "SMTP", "HTTP"],
                correctAnswer: 2,
                explanation: "SMTP (Simple Mail Transfer Protocol) se usa para enviar correos electrónicos."
            },
            {
                type: "multiple-choice",
                question: "¿Cuál es la principal ventaja de IMAP sobre POP3?",
                options: ["Es más rápido", "Sincroniza entre dispositivos", "Usa menos ancho de banda", "Es más seguro"],
                correctAnswer: 1,
                explanation: "IMAP mantiene los correos en el servidor y sincroniza entre múltiples dispositivos."
            },
            {
                type: "input",
                question: "¿En qué puerto opera SMTP con cifrado STARTTLS?",
                correctAnswer: "587",
                explanation: "SMTP usa el puerto 587 para envío de correo con cifrado STARTTLS."
            }
        ]
    },

    // ========== MÓDULO 3: SEGURIDAD DE REDES ==========
    {
        id: 9,
        title: "Fundamentos de Seguridad",
        description: "Amenazas comunes, Firewall y NAT",
        module: "Módulo 3: Seguridad",
        locked: true,
        requiresPro: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "Seguridad en Redes",
                    text: `<p>La seguridad de redes protege la integridad, confidencialidad y disponibilidad de los datos.</p>
                    <p><strong>Amenazas comunes:</strong></p>
                    <ul>
                        <li><strong>Malware:</strong> Virus, troyanos, ransomware</li>
                        <li><strong>Phishing:</strong> Engaño para robar credenciales</li>
                        <li><strong>DDoS:</strong> Ataque de denegación de servicio</li>
                        <li><strong>Man-in-the-Middle:</strong> Interceptación de comunicaciones</li>
                        <li><strong>SQL Injection:</strong> Ataque a bases de datos</li>
                    </ul>
                    <p><strong>Firewall:</strong></p>
                    <ul>
                        <li>Filtra tráfico entrante y saliente</li>
                        <li>Basado en reglas (IP, puerto, protocolo)</li>
                        <li>Puede ser hardware o software</li>
                        <li>Stateful vs Stateless</li>
                    </ul>
                    <p><strong>NAT (Network Address Translation):</strong></p>
                    <ul>
                        <li>Traduce IPs privadas a públicas</li>
                        <li>Permite múltiples dispositivos con una IP pública</li>
                        <li>Añade capa de seguridad (oculta IPs internas)</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué es un ataque DDoS?",
                options: ["Robo de contraseñas", "Denegación de servicio distribuida", "Virus informático", "Cifrado de archivos"],
                correctAnswer: 1,
                explanation: "DDoS (Distributed Denial of Service) sobrecarga un servidor con tráfico desde múltiples fuentes."
            },
            {
                type: "multiple-choice",
                question: "¿Cuál es la función principal de un Firewall?",
                options: ["Cifrar datos", "Filtrar tráfico de red", "Asignar direcciones IP", "Acelerar la conexión"],
                correctAnswer: 1,
                explanation: "El Firewall filtra el tráfico de red según reglas de seguridad predefinidas."
            },
            {
                type: "multiple-choice",
                question: "¿Qué permite NAT en una red doméstica?",
                options: ["Cifrado de datos", "Múltiples dispositivos con una IP pública", "Mayor velocidad", "Mejor WiFi"],
                correctAnswer: 1,
                explanation: "NAT permite que múltiples dispositivos con IPs privadas compartan una única IP pública."
            }
        ]
    },
    {
        id: 10,
        title: "VPN y Túneles",
        description: "Redes privadas virtuales y protocolos VPN",
        module: "Módulo 3: Seguridad",
        locked: true,
        requiresPro: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "VPN - Virtual Private Network",
                    text: `<p>Una VPN crea una conexión segura y cifrada sobre una red pública (como Internet).</p>
                    <p><strong>Beneficios de VPN:</strong></p>
                    <ul>
                        <li>Cifrado de tráfico end-to-end</li>
                        <li>Oculta tu dirección IP real</li>
                        <li>Acceso seguro a redes corporativas</li>
                        <li>Bypass de restricciones geográficas</li>
                        <li>Protección en WiFi públicas</li>
                    </ul>
                    <p><strong>Protocolos VPN comunes:</strong></p>
                    <ul>
                        <li><strong>OpenVPN:</strong> Open source, muy seguro, configurable</li>
                        <li><strong>WireGuard:</strong> Moderno, rápido, código simple</li>
                        <li><strong>IPSec:</strong> Suite de protocolos, muy usado en empresas</li>
                        <li><strong>L2TP/IPSec:</strong> Combinación de protocolos</li>
                        <li><strong>PPTP:</strong> Antiguo, rápido pero inseguro (obsoleto)</li>
                    </ul>
                    <p><strong>Tipos de VPN:</strong></p>
                    <ul>
                        <li><strong>Site-to-Site:</strong> Conecta redes completas</li>
                        <li><strong>Remote Access:</strong> Usuario individual a red corporativa</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Cuál es el principal propósito de una VPN?",
                options: ["Aumentar velocidad", "Crear conexión segura y cifrada", "Bloquear publicidad", "Ahorrar datos"],
                correctAnswer: 1,
                explanation: "Una VPN crea un túnel cifrado y seguro para proteger la comunicación sobre redes públicas."
            },
            {
                type: "multiple-choice",
                question: "¿Qué protocolo VPN es considerado obsoleto e inseguro?",
                options: ["OpenVPN", "WireGuard", "PPTP", "IPSec"],
                correctAnswer: 2,
                explanation: "PPTP es un protocolo antiguo con vulnerabilidades de seguridad conocidas."
            },
            {
                type: "multiple-choice",
                question: "¿Qué tipo de VPN conecta dos redes completas?",
                options: ["Remote Access", "Site-to-Site", "Personal VPN", "Mobile VPN"],
                correctAnswer: 1,
                explanation: "Site-to-Site VPN conecta dos redes completas, típicamente entre oficinas de una empresa."
            }
        ]
    },
    {
        id: 11,
        title: "Criptografía Básica",
        description: "Cifrado simétrico, asimétrico y hashing",
        module: "Módulo 3: Seguridad",
        locked: true,
        requiresPro: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "Fundamentos de Criptografía",
                    text: `<p>La criptografía protege la información mediante técnicas de cifrado.</p>
                    <p><strong>Cifrado Simétrico:</strong></p>
                    <ul>
                        <li>Usa la MISMA clave para cifrar y descifrar</li>
                        <li>Rápido y eficiente</li>
                        <li>Problema: distribución segura de la clave</li>
                        <li>Ejemplos: AES, DES, 3DES, ChaCha20</li>
                    </ul>
                    <p><strong>Cifrado Asimétrico (Clave Pública):</strong></p>
                    <ul>
                        <li>Usa un PAR de claves: pública y privada</li>
                        <li>Clave pública: cifra (puede compartirse)</li>
                        <li>Clave privada: descifra (debe mantenerse secreta)</li>
                        <li>Más lento que simétrico</li>
                        <li>Ejemplos: RSA, ECC, DSA</li>
                    </ul>
                    <p><strong>Hashing (Funciones Hash):</strong></p>
                    <ul>
                        <li>Convierte datos en un valor de tamaño fijo</li>
                        <li>Unidireccional (no se puede revertir)</li>
                        <li>Mismo input = mismo hash siempre</li>
                        <li>Usado para verificar integridad</li>
                        <li>Ejemplos: SHA-256, SHA-3, MD5 (obsoleto)</li>
                    </ul>
                    <p><strong>Certificados Digitales:</strong> Combinan criptografía asimétrica con autoridades certificadoras (CA) para verificar identidad.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué tipo de cifrado usa la misma clave para cifrar y descifrar?",
                options: ["Asimétrico", "Simétrico", "Hashing", "Híbrido"],
                correctAnswer: 1,
                explanation: "El cifrado simétrico usa la misma clave para ambas operaciones, siendo rápido pero con desafíos de distribución."
            },
            {
                type: "multiple-choice",
                question: "¿Cuál es una característica de las funciones hash?",
                options: ["Son reversibles", "Usan dos claves", "Son unidireccionales", "Cifran archivos"],
                correctAnswer: 2,
                explanation: "Las funciones hash son unidireccionales: no se puede obtener el dato original desde el hash."
            },
            {
                type: "multiple-choice",
                question: "¿Qué algoritmo de cifrado asimétrico es más común?",
                options: ["AES", "RSA", "SHA-256", "DES"],
                correctAnswer: 1,
                explanation: "RSA es el algoritmo de cifrado asimétrico más ampliamente usado para clave pública."
            }
        ]
    },

    // ========== MÓDULO 4: REDES AVANZADAS ==========
    {
        id: 12,
        title: "IPv6 - Nueva Generación",
        description: "El futuro del direccionamiento IP",
        module: "Módulo 4: Avanzado",
        locked: true,
        requiresPro: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "IPv6 - Internet Protocol version 6",
                    text: `<p>IPv6 es la nueva versión del protocolo IP diseñada para reemplazar IPv4.</p>
                    <p><strong>¿Por qué IPv6?</strong></p>
                    <ul>
                        <li>IPv4 tiene ~4.3 mil millones de direcciones (agotadas)</li>
                        <li>IPv6 tiene 340 undecillones de direcciones (prácticamente infinitas)</li>
                        <li>Mejor seguridad integrada (IPSec obligatorio)</li>
                        <li>Autoconfiguración más simple</li>
                        <li>Mejor soporte para móviles</li>
                    </ul>
                    <p><strong>Formato de direcciones IPv6:</strong></p>
                    <ul>
                        <li>128 bits (vs 32 bits en IPv4)</li>
                        <li>8 grupos de 4 dígitos hexadecimales</li>
                        <li>Ejemplo: 2001:0db8:85a3:0000:0000:8a2e:0370:7334</li>
                        <li>Se pueden omitir ceros: 2001:db8:85a3::8a2e:370:7334</li>
                    </ul>
                    <p><strong>Tipos de direcciones IPv6:</strong></p>
                    <ul>
                        <li><strong>Unicast:</strong> Un único destino</li>
                        <li><strong>Multicast:</strong> Múltiples destinos</li>
                        <li><strong>Anycast:</strong> El más cercano de un grupo</li>
                        <li>No hay broadcast en IPv6</li>
                    </ul>
                    <p><strong>Migración:</strong> Dual Stack (IPv4 + IPv6), Tunneling, Translation</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Cuántos bits tiene una dirección IPv6?",
                options: ["32 bits", "64 bits", "128 bits", "256 bits"],
                correctAnswer: 2,
                explanation: "IPv6 usa direcciones de 128 bits, proporcionando un espacio de direcciones masivo."
            },
            {
                type: "multiple-choice",
                question: "¿Qué tipo de dirección NO existe en IPv6?",
                options: ["Unicast", "Multicast", "Broadcast", "Anycast"],
                correctAnswer: 2,
                explanation: "IPv6 eliminó el broadcast, usando multicast en su lugar para mayor eficiencia."
            },
            {
                type: "input",
                question: "¿Cuál es la dirección de loopback en IPv6? (forma corta)",
                correctAnswer: "::1",
                explanation: "::1 es la dirección de loopback en IPv6 (equivalente a 127.0.0.1 en IPv4)."
            }
        ]
    },
    {
        id: 13,
        title: "VLAN y Segmentación",
        description: "Redes virtuales y segmentación lógica",
        module: "Módulo 4: Avanzado",
        locked: true,
        requiresPro: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "VLAN - Virtual Local Area Network",
                    text: `<p>Una VLAN es una red lógica dentro de una red física, creada mediante switches.</p>
                    <p><strong>Beneficios de las VLANs:</strong></p>
                    <ul>
                        <li><strong>Seguridad:</strong> Aislamiento de tráfico entre departamentos</li>
                        <li><strong>Rendimiento:</strong> Reduce dominios de broadcast</li>
                        <li><strong>Flexibilidad:</strong> Reorganización sin cambios físicos</li>
                        <li><strong>Gestión:</strong> Administración simplificada</li>
                        <li><strong>Costos:</strong> Menos hardware necesario</li>
                    </ul>
                    <p><strong>Tipos de VLANs:</strong></p>
                    <ul>
                        <li><strong>VLAN de datos:</strong> Tráfico de usuarios</li>
                        <li><strong>VLAN de voz:</strong> Tráfico VoIP (prioridad)</li>
                        <li><strong>VLAN de gestión:</strong> Administración de switches</li>
                        <li><strong>VLAN nativa:</strong> Tráfico sin etiquetar</li>
                    </ul>
                    <p><strong>Protocolo 802.1Q:</strong></p>
                    <ul>
                        <li>Estándar IEEE para etiquetado VLAN</li>
                        <li>Añade tag de 4 bytes a las tramas Ethernet</li>
                        <li>Permite hasta 4096 VLANs (IDs 0-4095)</li>
                    </ul>
                    <p><strong>Trunk vs Access:</strong> Puertos trunk llevan múltiples VLANs, access solo una.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Cuál NO es un beneficio de usar VLANs?",
                options: ["Mayor seguridad", "Reducción de broadcast", "Aumento de velocidad de Internet", "Mejor organización"],
                correctAnswer: 2,
                explanation: "VLANs no aumentan la velocidad de Internet, pero mejoran el rendimiento de la red local."
            },
            {
                type: "multiple-choice",
                question: "¿Qué protocolo se usa para etiquetar VLANs?",
                options: ["802.11", "802.1Q", "802.3", "802.1X"],
                correctAnswer: 1,
                explanation: "El estándar IEEE 802.1Q define el etiquetado de VLANs en redes Ethernet."
            },
            {
                type: "multiple-choice",
                question: "¿Qué tipo de puerto de switch lleva tráfico de múltiples VLANs?",
                options: ["Access", "Trunk", "Hybrid", "Mirror"],
                correctAnswer: 1,
                explanation: "Los puertos trunk transportan tráfico de múltiples VLANs usando etiquetas 802.1Q."
            }
        ]
    },
    {
        id: 14,
        title: "QoS - Calidad de Servicio",
        description: "Priorización de tráfico en redes",
        module: "Módulo 4: Avanzado",
        locked: true,
        requiresPro: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "QoS - Quality of Service",
                    text: `<p>QoS es un conjunto de técnicas para gestionar el ancho de banda y priorizar tráfico crítico.</p>
                    <p><strong>¿Por qué QoS?</strong></p>
                    <ul>
                        <li>Ancho de banda limitado</li>
                        <li>Aplicaciones con diferentes requisitos</li>
                        <li>Evitar congestión y pérdida de paquetes</li>
                        <li>Garantizar experiencia de usuario</li>
                    </ul>
                    <p><strong>Parámetros de QoS:</strong></p>
                    <ul>
                        <li><strong>Bandwidth:</strong> Ancho de banda garantizado</li>
                        <li><strong>Latency:</strong> Retraso en la transmisión</li>
                        <li><strong>Jitter:</strong> Variación en la latencia</li>
                        <li><strong>Packet Loss:</strong> Pérdida de paquetes</li>
                    </ul>
                    <p><strong>Técnicas de QoS:</strong></p>
                    <ul>
                        <li><strong>Classification:</strong> Identificar tipos de tráfico</li>
                        <li><strong>Marking:</strong> Etiquetar paquetes (DSCP, CoS)</li>
                        <li><strong>Queuing:</strong> Colas de prioridad</li>
                        <li><strong>Policing:</strong> Limitar tráfico excesivo</li>
                        <li><strong>Shaping:</strong> Suavizar ráfagas de tráfico</li>
                    </ul>
                    <p><strong>Aplicaciones críticas:</strong> VoIP, videoconferencia, aplicaciones en tiempo real</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué aplicación se beneficia MÁS de QoS?",
                options: ["Descarga de archivos", "Videoconferencia", "Email", "Navegación web"],
                correctAnswer: 1,
                explanation: "La videoconferencia es sensible a latencia y jitter, por lo que se beneficia enormemente de QoS."
            },
            {
                type: "multiple-choice",
                question: "¿Qué parámetro de QoS mide la variación en el retraso?",
                options: ["Bandwidth", "Latency", "Jitter", "Throughput"],
                correctAnswer: 2,
                explanation: "Jitter es la variación en la latencia, crítico para aplicaciones de tiempo real como VoIP."
            },
            {
                type: "multiple-choice",
                question: "¿Qué técnica de QoS identifica el tipo de tráfico?",
                options: ["Marking", "Classification", "Queuing", "Shaping"],
                correctAnswer: 1,
                explanation: "Classification es el proceso de identificar y categorizar diferentes tipos de tráfico de red."
            }
        ]
    },
    {
        id: 15,
        title: "Redes Inalámbricas",
        description: "WiFi, estándares y seguridad inalámbrica",
        module: "Módulo 4: Avanzado",
        locked: true,
        requiresPro: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "Redes WiFi",
                    text: `<p>Las redes inalámbricas usan ondas de radio para transmitir datos sin cables.</p>
                    <p><strong>Estándares WiFi (802.11):</strong></p>
                    <ul>
                        <li><strong>802.11b:</strong> 11 Mbps, 2.4 GHz (obsoleto)</li>
                        <li><strong>802.11g:</strong> 54 Mbps, 2.4 GHz (obsoleto)</li>
                        <li><strong>802.11n (WiFi 4):</strong> 600 Mbps, 2.4/5 GHz</li>
                        <li><strong>802.11ac (WiFi 5):</strong> 3.5 Gbps, 5 GHz</li>
                        <li><strong>802.11ax (WiFi 6):</strong> 9.6 Gbps, 2.4/5/6 GHz</li>
                        <li><strong>802.11be (WiFi 7):</strong> 46 Gbps, 2.4/5/6 GHz (nuevo)</li>
                    </ul>
                    <p><strong>Seguridad WiFi:</strong></p>
                    <ul>
                        <li><strong>WEP:</strong> Obsoleto, muy inseguro</li>
                        <li><strong>WPA:</strong> Mejor que WEP, pero vulnerable</li>
                        <li><strong>WPA2:</strong> Estándar actual, usa AES</li>
                        <li><strong>WPA3:</strong> Más reciente, mayor seguridad</li>
                    </ul>
                    <p><strong>Bandas de frecuencia:</strong></p>
                    <ul>
                        <li><strong>2.4 GHz:</strong> Mayor alcance, más interferencia, más lento</li>
                        <li><strong>5 GHz:</strong> Menor alcance, menos interferencia, más rápido</li>
                        <li><strong>6 GHz:</strong> WiFi 6E, menos congestión, muy rápido</li>
                    </ul>
                    <p><strong>Componentes:</strong> Access Point (AP), SSID, canales, roaming</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué estándar WiFi es también conocido como WiFi 6?",
                options: ["802.11n", "802.11ac", "802.11ax", "802.11be"],
                correctAnswer: 2,
                explanation: "802.11ax es el estándar WiFi 6, ofreciendo hasta 9.6 Gbps de velocidad teórica."
            },
            {
                type: "multiple-choice",
                question: "¿Qué protocolo de seguridad WiFi es el MÁS seguro actualmente?",
                options: ["WEP", "WPA", "WPA2", "WPA3"],
                correctAnswer: 3,
                explanation: "WPA3 es el protocolo de seguridad WiFi más reciente y seguro, con mejor cifrado y protección."
            },
            {
                type: "multiple-choice",
                question: "¿Qué banda de frecuencia WiFi ofrece mayor alcance?",
                options: ["2.4 GHz", "5 GHz", "6 GHz", "Todas iguales"],
                correctAnswer: 0,
                explanation: "La banda de 2.4 GHz tiene mayor alcance debido a su menor frecuencia, aunque es más lenta."
            }
        ]
    }
];
