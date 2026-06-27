/**
 * NetLearn - Lessons Database
 * Contenido educativo completo: 19 lecciones en 4 módulos
 *
 * Estructura de cada lección:
 * - id: Identificador único
 * - title: Título de la lección
 * - description: Descripción breve
 * - module: Módulo al que pertenece (para agrupación visual)
 * - locked: Estado inicial (siempre true excepto primera lección)
 * - exercises: Array de ejercicios (theory | multiple-choice | input)
 *
 * Plan de estudios:
 *   Módulo 1: Fundamentos de Infraestructura          (lecciones 1-5)
 *   Módulo 2: Conmutación y Enrutamiento              (lecciones 6-10)
 *   Módulo 3: Servicios de Red y Arquitectura Web     (lecciones 11-15)
 *   Módulo 4: Arquitectura en la Nube y Redes Modernas (lecciones 16-19)
 */

const lessons = [
    // ════════════════════════════════════════════════════════════════════════
    //  MÓDULO 1: FUNDAMENTOS DE INFRAESTRUCTURA
    // ════════════════════════════════════════════════════════════════════════
    {
        id: 1,
        title: "La Anatomía de la Red",
        description: "Nodos, enlaces y los alcances de red: PAN, LAN y WAN",
        module: "Módulo 1: Fundamentos de Infraestructura",
        locked: false,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "¿Qué es una red?",
                    text: `<p>Una <strong>red de computadoras</strong> es simplemente un conjunto de dispositivos que se comunican entre sí para <strong>compartir recursos</strong> (archivos, impresoras, una conexión a Internet) e información.</p>
                    <p>Toda red, por grande o pequeña que sea, se construye con dos piezas básicas:</p>
                    <ul>
                        <li><strong>Nodos:</strong> los dispositivos que envían, reciben o reenvían datos.</li>
                        <li><strong>Enlaces:</strong> el medio que conecta a esos nodos (un cable, fibra o el aire).</li>
                    </ul>`
                }
            },
            {
                type: "theory",
                content: {
                    title: "El Nodo: el protagonista",
                    text: `<p>Un <strong>nodo</strong> es cualquier dispositivo con una dirección de red capaz de participar en la comunicación. Se dividen en dos grandes familias:</p>
                    <ul>
                        <li><strong>Hosts (nodos finales):</strong> generan o consumen información. Ejemplos: tu laptop, un teléfono, un servidor.</li>
                        <li><strong>Dispositivos intermedios:</strong> dirigen el tráfico entre hosts. Ejemplos: switches y routers.</li>
                    </ul>
                    <p>Regla práctica: si un equipo es el <em>origen</em> o el <em>destino</em> de los datos, es un host; si solo los <em>reenvía</em>, es un dispositivo intermedio.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Cuál de los siguientes se considera un nodo final (host)?",
                options: ["Un switch", "Un router", "Un servidor web", "Un punto de acceso"],
                correctAnswer: 2,
                explanation: "Un servidor web es origen/destino de datos, por lo que es un host. Switches, routers y APs son dispositivos intermedios que reenvían tráfico."
            },
            {
                type: "theory",
                content: {
                    title: "El Enlace: el camino de los datos",
                    text: `<p>El <strong>enlace</strong> es el medio físico (o inalámbrico) por el que viajan los datos entre dos nodos.</p>
                    <ul>
                        <li><strong>Guiado (cableado):</strong> cable de cobre o fibra óptica.</li>
                        <li><strong>No guiado (inalámbrico):</strong> ondas de radio (WiFi, redes móviles).</li>
                    </ul>
                    <p>El <strong>ancho de banda</strong> mide la capacidad teórica del enlace (bits por segundo, bps), mientras que la <strong>latencia</strong> mide el retardo en llegar de un punto a otro (milisegundos).</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "El retardo que tarda un dato en viajar de origen a destino se llama:",
                options: ["Ancho de banda", "Latencia", "Throughput", "Frecuencia"],
                correctAnswer: 1,
                explanation: "La latencia es el tiempo de retardo. El ancho de banda es la capacidad del enlace, y no deben confundirse."
            },
            {
                type: "theory",
                content: {
                    title: "Alcance: PAN, LAN y WAN",
                    text: `<p>Las redes se clasifican por su <strong>extensión geográfica</strong>:</p>
                    <ul>
                        <li><strong>PAN (Personal Area Network):</strong> alcance de pocos metros. Ej.: Bluetooth entre tu teléfono y unos audífonos.</li>
                        <li><strong>LAN (Local Area Network):</strong> un edificio o campus. Es tu red de casa u oficina; típicamente Ethernet/WiFi y la administra una sola organización.</li>
                        <li><strong>WAN (Wide Area Network):</strong> grandes distancias (ciudades, países). Internet es la WAN más grande del mundo; suele apoyarse en proveedores (ISP).</li>
                    </ul>
                    <p>Existe también la <strong>MAN</strong> (Metropolitan Area Network), del tamaño de una ciudad, a medio camino entre LAN y WAN.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "La red WiFi de tu casa, que cubre solo el hogar, es un ejemplo de:",
                options: ["PAN", "LAN", "WAN", "MAN"],
                correctAnswer: 1,
                explanation: "Una red limitada a un hogar u oficina es una LAN (Local Area Network)."
            },
            {
                type: "multiple-choice",
                question: "¿Qué tipo de red describe mejor a Internet?",
                options: ["PAN", "LAN", "WAN", "PAN inalámbrica"],
                correctAnswer: 2,
                explanation: "Internet interconecta redes a escala global, por lo que es la WAN (Wide Area Network) por excelencia."
            },
            {
                type: "theory",
                content: {
                    title: "Topologías comunes",
                    text: `<p>La <strong>topología</strong> describe cómo se conectan físicamente los nodos:</p>
                    <ul>
                        <li><strong>Estrella:</strong> todos los nodos se conectan a un dispositivo central (un switch). Es la más usada en LANs hoy.</li>
                        <li><strong>Malla (mesh):</strong> múltiples caminos entre nodos; muy tolerante a fallos. Es la base de Internet.</li>
                        <li><strong>Bus / Anillo:</strong> diseños antiguos, hoy poco frecuentes.</li>
                    </ul>`
                }
            },
            {
                type: "input",
                question: "¿Qué tipo de red (3 letras) cubre un edificio u oficina y la administra una sola organización?",
                correctAnswer: "LAN",
                explanation: "LAN (Local Area Network) es la red de alcance local, como la de una oficina o un hogar."
            }
        ]
    },
    {
        id: 2,
        title: "Modelo OSI vs. TCP/IP",
        description: "Las capas de la red, y qué es una trama, un paquete y un segmento",
        module: "Módulo 1: Fundamentos de Infraestructura",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "¿Por qué dividir en capas?",
                    text: `<p>Comunicar dos equipos es complejo. Para domarlo, dividimos el problema en <strong>capas</strong>, donde cada una tiene una única responsabilidad y ofrece servicios a la capa superior.</p>
                    <p>Existen dos modelos de referencia:</p>
                    <ul>
                        <li><strong>OSI:</strong> modelo teórico de <strong>7 capas</strong>. Ideal para estudiar y diagnosticar.</li>
                        <li><strong>TCP/IP:</strong> modelo práctico de <strong>4 capas</strong>. Es el que realmente usa Internet.</li>
                    </ul>`
                }
            },
            {
                type: "theory",
                content: {
                    title: "Las 7 capas OSI",
                    text: `<p>De arriba (cercana al usuario) hacia abajo (cercana al cable):</p>
                    <ul>
                        <li><strong>7. Aplicación:</strong> la interfaz con el usuario (HTTP, DNS).</li>
                        <li><strong>6. Presentación:</strong> formato y cifrado de los datos (TLS, JPEG).</li>
                        <li><strong>5. Sesión:</strong> abre, mantiene y cierra la conversación.</li>
                        <li><strong>4. Transporte:</strong> extremo a extremo y puertos (TCP, UDP).</li>
                        <li><strong>3. Red:</strong> direccionamiento lógico y enrutamiento (IP).</li>
                        <li><strong>2. Enlace de datos:</strong> direcciones MAC en el enlace local.</li>
                        <li><strong>1. Física:</strong> bits, voltajes, luz y radio.</li>
                    </ul>
                    <p><em>Truco mnemotécnico (de 7 a 1): "Algunas Personas Sienten Temor Robando Equipos Físicos".</em></p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿En qué capa OSI opera el protocolo IP y se toman las decisiones de enrutamiento?",
                options: ["Capa 2 (Enlace)", "Capa 3 (Red)", "Capa 4 (Transporte)", "Capa 7 (Aplicación)"],
                correctAnswer: 1,
                explanation: "IP y el enrutamiento viven en la capa 3 (Red), que usa direcciones lógicas (IP) para llevar datos entre redes distintas."
            },
            {
                type: "multiple-choice",
                question: "El cifrado TLS que protege HTTPS se asocia principalmente a la capa OSI de:",
                options: ["Aplicación", "Presentación", "Sesión", "Física"],
                correctAnswer: 1,
                explanation: "La capa 6 (Presentación) se encarga del formato y cifrado de los datos; TLS encaja ahí (aunque en TCP/IP se engloba en 'Aplicación')."
            },
            {
                type: "theory",
                content: {
                    title: "El modelo TCP/IP",
                    text: `<p>El modelo real de Internet condensa OSI en <strong>4 capas</strong>:</p>
                    <ul>
                        <li><strong>Aplicación:</strong> agrupa OSI 5, 6 y 7 (HTTP, DNS, TLS).</li>
                        <li><strong>Transporte:</strong> igual que OSI 4 (TCP, UDP).</li>
                        <li><strong>Internet:</strong> igual que OSI 3 (IP).</li>
                        <li><strong>Acceso a la red:</strong> agrupa OSI 1 y 2 (Ethernet, WiFi).</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Cuántas capas tiene el modelo TCP/IP?",
                options: ["4", "5", "7", "3"],
                correctAnswer: 0,
                explanation: "TCP/IP tiene 4 capas: Aplicación, Transporte, Internet y Acceso a la red."
            },
            {
                type: "theory",
                content: {
                    title: "Encapsulación: trama, paquete y segmento",
                    text: `<p>Al bajar por las capas, cada una <strong>envuelve</strong> los datos con su propia cabecera. A esa unidad de datos (PDU) la llamamos distinto según la capa:</p>
                    <ul>
                        <li><strong>Capa 4 (Transporte):</strong> <strong>Segmento</strong> (TCP) o datagrama (UDP). Añade puertos.</li>
                        <li><strong>Capa 3 (Red):</strong> <strong>Paquete</strong>. Añade las direcciones IP de origen y destino.</li>
                        <li><strong>Capa 2 (Enlace):</strong> <strong>Trama</strong>. Añade las direcciones MAC.</li>
                        <li><strong>Capa 1 (Física):</strong> <strong>Bits</strong> que viajan por el medio.</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "La unidad de datos (PDU) de la capa 3 (Red), que lleva direcciones IP, se llama:",
                options: ["Trama", "Segmento", "Paquete", "Bit"],
                correctAnswer: 2,
                explanation: "En la capa de Red la PDU es el paquete, que transporta las direcciones IP de origen y destino."
            },
            {
                type: "multiple-choice",
                question: "Una 'trama' (frame) con direcciones MAC corresponde a la capa:",
                options: ["Capa 1 (Física)", "Capa 2 (Enlace)", "Capa 3 (Red)", "Capa 4 (Transporte)"],
                correctAnswer: 1,
                explanation: "La trama es la PDU de la capa 2 (Enlace de datos), e incluye las direcciones MAC de origen y destino."
            },
            {
                type: "input",
                question: "¿Cómo se llama la PDU de la capa de Transporte en TCP (una sola palabra)?",
                correctAnswer: "Segmento",
                explanation: "En la capa de Transporte, TCP genera segmentos (UDP genera datagramas)."
            }
        ]
    },
    {
        id: 3,
        title: "Medios Físicos",
        description: "Cobre (UTP), fibra óptica (mono/multimodo) y WiFi (802.11ax/be)",
        module: "Módulo 1: Fundamentos de Infraestructura",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "El cable de cobre (UTP)",
                    text: `<p>El medio más común en LANs es el <strong>par trenzado sin blindaje (UTP)</strong>: 4 pares de hilos de cobre trenzados. El trenzado reduce las interferencias (crosstalk).</p>
                    <p>Se clasifica por <strong>categorías</strong>, que definen su velocidad máxima:</p>
                    <ul>
                        <li><strong>Cat 5e:</strong> hasta 1 Gbps.</li>
                        <li><strong>Cat 6:</strong> hasta 10 Gbps (en tramos cortos, ~55 m).</li>
                        <li><strong>Cat 6a:</strong> 10 Gbps a 100 m.</li>
                    </ul>
                    <p>Límite clásico de Ethernet sobre cobre: <strong>100 metros</strong> por tramo.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Cuál es la longitud máxima recomendada de un tramo de cable Ethernet de cobre (UTP)?",
                options: ["10 metros", "100 metros", "550 metros", "1 kilómetro"],
                correctAnswer: 1,
                explanation: "El estándar limita los tramos de cobre UTP a 100 metros para mantener la integridad de la señal."
            },
            {
                type: "multiple-choice",
                question: "¿Para qué sirve el trenzado de los pares en un cable UTP?",
                options: ["Aumentar el grosor", "Reducir la interferencia (crosstalk)", "Conducir electricidad", "Almacenar datos"],
                correctAnswer: 1,
                explanation: "El trenzado cancela el ruido electromagnético entre pares, reduciendo la interferencia conocida como crosstalk."
            },
            {
                type: "theory",
                content: {
                    title: "La fibra óptica",
                    text: `<p>La <strong>fibra óptica</strong> transmite datos como pulsos de <strong>luz</strong> por un hilo de vidrio. Es inmune a interferencias eléctricas y alcanza distancias enormes. Hay dos tipos:</p>
                    <ul>
                        <li><strong>Multimodo (MMF):</strong> núcleo ancho, usa LED/láser barato. Distancias cortas-medias (cientos de metros), dentro de edificios o datacenters.</li>
                        <li><strong>Monomodo (SMF):</strong> núcleo muy fino, un solo haz de luz láser. Distancias largas (decenas de km), ideal para enlaces entre ciudades.</li>
                    </ul>
                    <p>Regla: <strong>monomodo = mono distancia (larga)</strong>; multimodo = tramos cortos.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "Para un enlace de fibra de 40 km entre dos ciudades, ¿qué tipo de fibra usarías?",
                options: ["Multimodo", "Monomodo", "UTP Cat 6", "Coaxial"],
                correctAnswer: 1,
                explanation: "La fibra monomodo (SMF) está diseñada para largas distancias; la multimodo se limita a tramos cortos."
            },
            {
                type: "multiple-choice",
                question: "Una ventaja clave de la fibra óptica frente al cobre es que:",
                options: ["Es más barata", "Es inmune a interferencias electromagnéticas", "Es más fácil de empalmar", "Conduce electricidad"],
                correctAnswer: 1,
                explanation: "Al transmitir luz por vidrio, la fibra es inmune a interferencias eléctricas y cubre distancias mucho mayores."
            },
            {
                type: "theory",
                content: {
                    title: "Medios inalámbricos: WiFi",
                    text: `<p>El <strong>WiFi</strong> (familia de estándares <strong>IEEE 802.11</strong>) transmite por ondas de radio en bandas de 2.4 GHz, 5 GHz y 6 GHz.</p>
                    <ul>
                        <li><strong>802.11ax (WiFi 6 / 6E):</strong> alta eficiencia en entornos saturados; añade la banda de 6 GHz (6E).</li>
                        <li><strong>802.11be (WiFi 7):</strong> la generación más reciente, con canales más anchos y mayor rendimiento.</li>
                    </ul>
                    <p>Recuerda: <strong>2.4 GHz</strong> = más alcance pero más lento e interferido; <strong>5/6 GHz</strong> = más rápido pero menor alcance.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "El estándar 802.11ax es comercialmente conocido como:",
                options: ["WiFi 4", "WiFi 5", "WiFi 6", "WiFi 7"],
                correctAnswer: 2,
                explanation: "802.11ax = WiFi 6 (y WiFi 6E al incluir la banda de 6 GHz). 802.11be es WiFi 7."
            },
            {
                type: "multiple-choice",
                question: "¿Qué banda WiFi ofrece MAYOR alcance, aunque sea más lenta y propensa a interferencias?",
                options: ["2.4 GHz", "5 GHz", "6 GHz", "60 GHz"],
                correctAnswer: 0,
                explanation: "La banda de 2.4 GHz, al ser de menor frecuencia, penetra mejor las paredes y llega más lejos, pero es más lenta y congestionada."
            },
            {
                type: "input",
                question: "¿Qué tipo de fibra (una palabra) se usa para enlaces de larga distancia?",
                correctAnswer: "Monomodo",
                explanation: "La fibra monomodo (SMF) es la indicada para largas distancias; la multimodo es para tramos cortos."
            }
        ]
    },
    {
        id: 4,
        title: "Direccionamiento IP",
        description: "Anatomía de IPv4 (clases, públicas/privadas) e introducción a IPv6",
        module: "Módulo 1: Fundamentos de Infraestructura",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "¿Qué es una dirección IP?",
                    text: `<p>Una <strong>dirección IP</strong> identifica de forma lógica a un nodo en una red. <strong>IPv4</strong> usa 32 bits, escritos como cuatro números (octetos) de 0 a 255 separados por puntos.</p>
                    <p>Ejemplo: <strong>192.168.1.10</strong></p>
                    <p>Toda IP se divide conceptualmente en dos partes, definidas por la <strong>máscara de subred</strong>:</p>
                    <ul>
                        <li><strong>Porción de red:</strong> identifica la red.</li>
                        <li><strong>Porción de host:</strong> identifica al dispositivo dentro de esa red.</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Cuántos bits tiene una dirección IPv4?",
                options: ["16 bits", "32 bits", "64 bits", "128 bits"],
                correctAnswer: 1,
                explanation: "IPv4 usa 32 bits (4 octetos de 8 bits). IPv6, en cambio, usa 128 bits."
            },
            {
                type: "multiple-choice",
                question: "¿Cuál es el valor máximo que puede tomar un octeto de una dirección IPv4?",
                options: ["127", "255", "256", "512"],
                correctAnswer: 1,
                explanation: "Cada octeto tiene 8 bits, por lo que su rango es de 0 a 255 (2^8 = 256 valores posibles)."
            },
            {
                type: "theory",
                content: {
                    title: "Clases de IPv4",
                    text: `<p>Históricamente, IPv4 se dividió en <strong>clases</strong> según el primer octeto:</p>
                    <ul>
                        <li><strong>Clase A:</strong> 1 – 126. Redes enormes.</li>
                        <li><strong>Clase B:</strong> 128 – 191. Redes medianas.</li>
                        <li><strong>Clase C:</strong> 192 – 223. Redes pequeñas.</li>
                        <li><strong>Clase D:</strong> 224 – 239. Multicast.</li>
                        <li><strong>Clase E:</strong> 240 – 255. Experimental.</li>
                    </ul>
                    <p>El rango <strong>127.x.x.x</strong> está reservado para loopback (la propia máquina). Hoy se usa más el direccionamiento sin clases (CIDR), pero las clases siguen siendo útiles para entender.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "La dirección 200.15.30.5 pertenece a la clase:",
                options: ["Clase A", "Clase B", "Clase C", "Clase D"],
                correctAnswer: 2,
                explanation: "El primer octeto es 200, que cae en el rango 192–223, correspondiente a la Clase C."
            },
            {
                type: "theory",
                content: {
                    title: "IPs privadas vs. públicas (RFC 1918)",
                    text: `<p>No todas las IPs viajan por Internet. Las <strong>IPs privadas</strong> se usan dentro de redes locales y no son enrutables en Internet. La RFC 1918 reserva:</p>
                    <ul>
                        <li><strong>10.0.0.0 – 10.255.255.255</strong> (un bloque /8)</li>
                        <li><strong>172.16.0.0 – 172.31.255.255</strong> (bloques /16)</li>
                        <li><strong>192.168.0.0 – 192.168.255.255</strong> (bloques /24)</li>
                    </ul>
                    <p>Las <strong>IPs públicas</strong> son únicas globalmente y las asigna tu ISP. El router traduce entre privadas y públicas mediante <strong>NAT</strong>.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Cuál de estas direcciones es PRIVADA (RFC 1918)?",
                options: ["8.8.8.8", "192.168.0.50", "200.1.1.1", "1.1.1.1"],
                correctAnswer: 1,
                explanation: "192.168.0.50 está en el rango privado 192.168.0.0/16. Las otras son IPs públicas."
            },
            {
                type: "theory",
                content: {
                    title: "Introducción a IPv6",
                    text: `<p>IPv4 se agotó: solo ofrece ~4.300 millones de direcciones. <strong>IPv6</strong> usa <strong>128 bits</strong>, una cantidad prácticamente infinita.</p>
                    <p>Se escribe en <strong>hexadecimal</strong>, en 8 grupos de 4 dígitos separados por dos puntos:</p>
                    <p><code>2001:0db8:85a3:0000:0000:8a2e:0370:7334</code></p>
                    <p>Se puede abreviar: los ceros a la izquierda se omiten y un grupo de ceros consecutivos se reemplaza una sola vez por <code>::</code>. El ejemplo anterior queda <code>2001:db8:85a3::8a2e:370:7334</code>.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿En qué sistema de numeración se escriben las direcciones IPv6?",
                options: ["Binario", "Decimal", "Hexadecimal", "Octal"],
                correctAnswer: 2,
                explanation: "IPv6 se representa en hexadecimal (dígitos 0-9 y a-f), en 8 grupos separados por dos puntos."
            },
            {
                type: "multiple-choice",
                question: "En IPv6, ¿qué representa el símbolo '::'?",
                options: ["El fin de la dirección", "Uno o más grupos de ceros consecutivos", "Una IP pública", "Un separador de red y host"],
                correctAnswer: 1,
                explanation: "El '::' comprime uno o más grupos de ceros consecutivos, y solo puede aparecer una vez por dirección."
            },
            {
                type: "input",
                question: "¿Cuántos bits tiene una dirección IPv6? (solo el número)",
                correctAnswer: "128",
                explanation: "IPv6 usa 128 bits, frente a los 32 bits de IPv4, lo que permite una cantidad inmensa de direcciones."
            }
        ]
    },
    {
        id: 5,
        title: "Matemática de Redes (Laboratorio)",
        description: "Subnetting, broadcast, hosts útiles y máscaras de longitud variable (VLSM)",
        module: "Módulo 1: Fundamentos de Infraestructura",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "La máscara y la notación CIDR",
                    text: `<p>La <strong>máscara de subred</strong> indica qué bits de la IP son de <strong>red</strong> (1s) y cuáles de <strong>host</strong> (0s).</p>
                    <p>La notación <strong>CIDR</strong> abrevia la máscara con una barra y el número de bits de red:</p>
                    <ul>
                        <li><strong>/24</strong> = 255.255.255.0</li>
                        <li><strong>/16</strong> = 255.255.0.0</li>
                        <li><strong>/8</strong> = 255.0.0.0</li>
                    </ul>
                    <p>Cuantos más bits de red (/mayor), más pequeñas son las subredes y menos hosts caben.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "La máscara 255.255.255.0 equivale en notación CIDR a:",
                options: ["/8", "/16", "/24", "/32"],
                correctAnswer: 2,
                explanation: "255.255.255.0 son 24 bits en 1 (tres octetos completos), es decir /24."
            },
            {
                type: "theory",
                content: {
                    title: "Fórmula de hosts útiles",
                    text: `<p>En cada subred, dos direcciones están reservadas y <strong>no se asignan a hosts</strong>:</p>
                    <ul>
                        <li>La <strong>dirección de red</strong> (todos los bits de host en 0).</li>
                        <li>La <strong>dirección de broadcast</strong> (todos los bits de host en 1).</li>
                    </ul>
                    <p>Por eso, los <strong>hosts útiles</strong> se calculan así, donde <em>h</em> = bits de host:</p>
                    <p><code>Hosts útiles = 2^h − 2</code></p>
                    <p>Ejemplo /24: tiene 8 bits de host → 2^8 − 2 = <strong>254 hosts</strong>.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Cuántos hosts útiles permite una subred /24?",
                options: ["256", "254", "255", "512"],
                correctAnswer: 1,
                explanation: "Un /24 tiene 8 bits de host: 2^8 − 2 = 254 hosts útiles (se restan red y broadcast)."
            },
            {
                type: "input",
                question: "Una subred /26 tiene 6 bits de host. ¿Cuántos hosts útiles permite? (2^6 − 2)",
                correctAnswer: "62",
                explanation: "2^6 = 64; 64 − 2 = 62 hosts útiles. Un /26 es ideal para subredes pequeñas."
            },
            {
                type: "theory",
                content: {
                    title: "Calcular red y broadcast",
                    text: `<p>Tomemos la IP <strong>192.168.1.70/26</strong>. Un /26 usa máscara 255.255.255.<strong>192</strong>, con un <strong>tamaño de bloque de 64</strong> (256 − 192).</p>
                    <p>Las subredes /26 saltan de 64 en 64 en el último octeto: <strong>0, 64, 128, 192</strong>.</p>
                    <ul>
                        <li>192.168.1.70 cae en el bloque que empieza en <strong>64</strong>.</li>
                        <li><strong>Dirección de red:</strong> 192.168.1.<strong>64</strong></li>
                        <li><strong>Broadcast:</strong> 192.168.1.<strong>127</strong> (justo antes del siguiente bloque, 128)</li>
                        <li><strong>Rango útil:</strong> .65 a .126</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "Para 192.168.1.70/26, ¿cuál es la dirección de broadcast de su subred?",
                options: ["192.168.1.63", "192.168.1.127", "192.168.1.128", "192.168.1.255"],
                correctAnswer: 1,
                explanation: "El bloque de 64 que contiene a .70 va de .64 a .127; el broadcast es la última, .127."
            },
            {
                type: "input",
                question: "Para 192.168.1.70/26, ¿cuál es la dirección de RED de su subred? (formato x.x.x.x)",
                correctAnswer: "192.168.1.64",
                explanation: "Con bloques de 64 (0, 64, 128, 192), la IP .70 pertenece a la red 192.168.1.64."
            },
            {
                type: "theory",
                content: {
                    title: "VLSM: subredes a la medida",
                    text: `<p><strong>VLSM (Variable Length Subnet Mask)</strong> permite usar máscaras de distinto tamaño dentro de la misma red, asignando a cada segmento <strong>solo las direcciones que necesita</strong>. Así se evita el desperdicio.</p>
                    <p>Ejemplo: para un enlace punto a punto entre dos routers solo hacen falta <strong>2 hosts</strong>. Una máscara <strong>/30</strong> (2 hosts útiles) es perfecta, en lugar de gastar un /24 con 254 direcciones.</p>
                    <p>Estrategia VLSM: ordena las necesidades de mayor a menor y asigna primero las subredes más grandes.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "Para un enlace punto a punto entre dos routers (solo 2 hosts), la máscara más eficiente es:",
                options: ["/24", "/28", "/30", "/16"],
                correctAnswer: 2,
                explanation: "Un /30 da exactamente 2 hosts útiles (2^2 − 2 = 2), ideal para enlaces punto a punto sin desperdiciar IPs."
            },
            {
                type: "input",
                question: "¿Qué técnica (sus siglas) permite usar máscaras de distinto tamaño para no desperdiciar IPs?",
                correctAnswer: "VLSM",
                explanation: "VLSM (Variable Length Subnet Mask) asigna a cada subred el tamaño justo que necesita."
            }
        ]
    },

    // ════════════════════════════════════════════════════════════════════════
    //  MÓDULO 2: CONMUTACIÓN Y ENRUTAMIENTO
    // ════════════════════════════════════════════════════════════════════════
    {
        id: 6,
        title: "El Cerebro del Switch",
        description: "Direcciones MAC, el proceso ARP y la tabla CAM",
        module: "Módulo 2: Conmutación y Enrutamiento",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "La dirección MAC",
                    text: `<p>La <strong>dirección MAC</strong> (Media Access Control) es el identificador físico, único y de fábrica de cada tarjeta de red. Opera en la <strong>capa 2</strong>.</p>
                    <p>Tiene 48 bits, escritos en hexadecimal: <code>00:1A:2B:3C:4D:5E</code>.</p>
                    <ul>
                        <li>La <strong>primera mitad</strong> identifica al fabricante (OUI).</li>
                        <li>La <strong>segunda mitad</strong> es el número de serie de la tarjeta.</li>
                    </ul>
                    <p>Diferencia clave: la <strong>IP</strong> (capa 3) es lógica y cambia según la red; la <strong>MAC</strong> (capa 2) es física y acompaña al dispositivo.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿En qué capa del modelo OSI opera la dirección MAC?",
                options: ["Capa 1 (Física)", "Capa 2 (Enlace)", "Capa 3 (Red)", "Capa 4 (Transporte)"],
                correctAnswer: 1,
                explanation: "La dirección MAC pertenece a la capa 2 (Enlace de datos). La IP, en cambio, es de la capa 3."
            },
            {
                type: "theory",
                content: {
                    title: "El switch y la tabla CAM",
                    text: `<p>Un <strong>switch</strong> conecta los dispositivos de una LAN y reenvía tramas de forma inteligente. Para ello mantiene la <strong>tabla CAM</strong> (también llamada tabla MAC), que asocia:</p>
                    <p><strong>Dirección MAC ⇆ Puerto físico del switch</strong></p>
                    <p>El switch <strong>aprende</strong> observando la MAC de origen de cada trama que entra por un puerto. Así sabe por qué puerto está cada equipo.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "La tabla CAM de un switch asocia direcciones MAC con:",
                options: ["Direcciones IP", "Puertos físicos del switch", "Nombres de dominio", "Números de puerto TCP"],
                correctAnswer: 1,
                explanation: "La tabla CAM relaciona cada MAC con el puerto físico por el que se alcanza ese dispositivo."
            },
            {
                type: "theory",
                content: {
                    title: "¿Y si no conoce la MAC destino?",
                    text: `<p>Cuando llega una trama cuya MAC destino <strong>no está en la tabla CAM</strong>, el switch hace <strong>flooding</strong>: la reenvía por todos los puertos excepto por el que llegó.</p>
                    <p>El equipo correcto responderá, y al ver esa respuesta el switch aprende su puerto y lo añade a la tabla. A partir de ahí, el reenvío es directo (unicast).</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "Si la MAC destino no está en la tabla CAM, el switch:",
                options: ["Descarta la trama", "La reenvía por todos los puertos menos el de origen (flooding)", "La envía al router", "La guarda hasta aprender la MAC"],
                correctAnswer: 1,
                explanation: "Ante una MAC desconocida, el switch hace flooding: reenvía por todos los puertos salvo el de entrada para localizar al destino."
            },
            {
                type: "theory",
                content: {
                    title: "ARP: de IP a MAC",
                    text: `<p>Un equipo conoce la <strong>IP</strong> de su destino, pero para armar la trama de capa 2 necesita su <strong>MAC</strong>. Ese 'traductor' es el protocolo <strong>ARP</strong> (Address Resolution Protocol).</p>
                    <p>Funciona así:</p>
                    <ul>
                        <li>El origen envía un <strong>ARP Request</strong> en broadcast: "¿Quién tiene la IP 192.168.1.5?"</li>
                        <li>El dueño responde con un <strong>ARP Reply</strong> en unicast: "Yo, y mi MAC es...".</li>
                        <li>El resultado se guarda en la <strong>caché ARP</strong> para no repetir la consulta.</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "El protocolo ARP se encarga de:",
                options: ["Traducir nombres de dominio a IP", "Resolver una IP a su dirección MAC", "Asignar IPs automáticamente", "Cifrar el tráfico"],
                correctAnswer: 1,
                explanation: "ARP resuelve una dirección IP conocida a la dirección MAC correspondiente dentro de la red local."
            },
            {
                type: "multiple-choice",
                question: "Un ARP Request se envía inicialmente como:",
                options: ["Unicast", "Broadcast", "Multicast a un router", "Mensaje cifrado"],
                correctAnswer: 1,
                explanation: "El ARP Request es un broadcast (a toda la LAN), porque aún no se sabe a qué MAC dirigirlo. La respuesta sí es unicast."
            },
            {
                type: "input",
                question: "¿Qué protocolo (siglas) traduce una dirección IP a una dirección MAC en la red local?",
                correctAnswer: "ARP",
                explanation: "ARP (Address Resolution Protocol) obtiene la MAC asociada a una IP dentro del mismo segmento de red."
            }
        ]
    },
    {
        id: 7,
        title: "Segmentación Lógica con VLANs",
        description: "VLANs, puertos de acceso vs. troncales (802.1Q)",
        module: "Módulo 2: Conmutación y Enrutamiento",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "¿Qué es una VLAN?",
                    text: `<p>Una <strong>VLAN (Virtual LAN)</strong> permite dividir un mismo switch físico en varias redes lógicas <strong>independientes</strong>, como si fueran switches separados.</p>
                    <p>Beneficios:</p>
                    <ul>
                        <li><strong>Segmentación:</strong> separa departamentos (Ventas, IT, Invitados) aunque compartan el switch.</li>
                        <li><strong>Seguridad:</strong> el tráfico de una VLAN no llega a otra sin un router/firewall.</li>
                        <li><strong>Control del broadcast:</strong> cada VLAN es su propio dominio de broadcast.</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Cuál es un beneficio principal de usar VLANs?",
                options: ["Aumentar la velocidad del cable", "Segmentar la red en dominios de broadcast separados", "Eliminar la necesidad de IPs", "Reemplazar al router"],
                correctAnswer: 1,
                explanation: "Cada VLAN es un dominio de broadcast independiente, lo que segmenta la red lógicamente y mejora seguridad y rendimiento."
            },
            {
                type: "theory",
                content: {
                    title: "Puertos de acceso",
                    text: `<p>Un <strong>puerto de acceso</strong> pertenece a <strong>una sola VLAN</strong> y conecta a un dispositivo final (PC, impresora, teléfono IP).</p>
                    <p>El dispositivo no sabe nada de VLANs: envía tramas normales y el switch las 'coloca' en la VLAN configurada en ese puerto.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "Un puerto de acceso (access port) normalmente transporta tráfico de:",
                options: ["Todas las VLANs", "Una sola VLAN", "Ninguna VLAN", "Solo la VLAN de gestión"],
                correctAnswer: 1,
                explanation: "El puerto de acceso pertenece a una única VLAN y conecta a un dispositivo final."
            },
            {
                type: "theory",
                content: {
                    title: "Puertos troncales (trunk) y 802.1Q",
                    text: `<p>Para que las VLANs viajen <strong>entre switches</strong>, se usa un <strong>puerto troncal (trunk)</strong>, capaz de transportar el tráfico de <strong>muchas VLANs</strong> por un solo cable.</p>
                    <p>Para distinguir a qué VLAN pertenece cada trama, el estándar <strong>IEEE 802.1Q</strong> inserta una <strong>etiqueta (tag)</strong> en la trama con el número (ID) de la VLAN.</p>
                    <p>Resumen: <strong>acceso</strong> = a un PC (sin etiqueta); <strong>trunk</strong> = entre switches (con etiqueta 802.1Q).</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué estándar IEEE define el etiquetado (tagging) de VLANs en enlaces troncales?",
                options: ["802.11", "802.3", "802.1Q", "802.1X"],
                correctAnswer: 2,
                explanation: "IEEE 802.1Q define la inserción de la etiqueta de VLAN en la trama Ethernet para los enlaces trunk."
            },
            {
                type: "multiple-choice",
                question: "Un puerto troncal (trunk) sirve principalmente para:",
                options: ["Conectar una sola PC", "Transportar múltiples VLANs entre switches", "Apagar una VLAN", "Asignar IPs"],
                correctAnswer: 1,
                explanation: "El trunk transporta el tráfico de varias VLANs entre switches (o hacia un router) por un mismo enlace, usando etiquetas 802.1Q."
            },
            {
                type: "theory",
                content: {
                    title: "Comunicación entre VLANs",
                    text: `<p>Por diseño, dos VLANs <strong>no se comunican entre sí</strong> en capa 2. Para que lo hagan se necesita un dispositivo de <strong>capa 3</strong>: un router o un switch multicapa (L3).</p>
                    <p>A esto se le llama <strong>enrutamiento inter-VLAN</strong>. Una técnica común es 'router on a stick': un router con un solo enlace trunk que enruta entre todas las VLANs mediante subinterfaces.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "Para que dos VLANs distintas se comuniquen se necesita:",
                options: ["Otro switch de capa 2", "Un dispositivo de capa 3 (router o switch L3)", "Un cable más largo", "Desactivar 802.1Q"],
                correctAnswer: 1,
                explanation: "El tráfico entre VLANs requiere enrutamiento (capa 3): un router o un switch multicapa."
            },
            {
                type: "input",
                question: "¿Qué tipo de puerto (una palabra) transporta varias VLANs entre switches?",
                correctAnswer: "troncal",
                explanation: "El puerto troncal (trunk) transporta múltiples VLANs etiquetadas con 802.1Q entre switches."
            }
        ]
    },
    {
        id: 8,
        title: "Resiliencia de Capa 2 (STP)",
        description: "Bucles de red y cómo el Spanning Tree Protocol los previene",
        module: "Módulo 2: Conmutación y Enrutamiento",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "El peligro de los bucles",
                    text: `<p>Para tener redundancia, conectamos switches con varios enlaces. Pero en capa 2 esto crea un <strong>bucle (loop)</strong> peligroso, porque las tramas no tienen un campo TTL que las haga 'caducar' como los paquetes IP.</p>
                    <p>Consecuencia: una trama de broadcast circula sin fin, multiplicándose. A esto se le llama <strong>tormenta de broadcast</strong> y puede tumbar la red entera en segundos.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Por qué un bucle de capa 2 es tan peligroso?",
                options: ["Consume IPs", "Las tramas no tienen TTL y circulan infinitamente (tormenta de broadcast)", "Apaga el router", "Cifra el tráfico"],
                correctAnswer: 1,
                explanation: "Las tramas Ethernet no tienen TTL, así que en un bucle se reenvían sin fin, provocando una tormenta de broadcast."
            },
            {
                type: "theory",
                content: {
                    title: "STP al rescate",
                    text: `<p>El <strong>Spanning Tree Protocol (STP, IEEE 802.1D)</strong> evita los bucles permitiendo enlaces redundantes pero <strong>bloqueando lógicamente</strong> los que sobran, dejando un único camino activo.</p>
                    <p>Si el camino principal falla, STP <strong>reactiva</strong> un enlace de respaldo automáticamente. Así obtienes redundancia <strong>sin</strong> bucles.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "El objetivo principal de STP es:",
                options: ["Acelerar la red", "Prevenir bucles dejando un solo camino activo", "Asignar VLANs", "Cifrar tramas"],
                correctAnswer: 1,
                explanation: "STP previene bucles de capa 2 bloqueando los enlaces redundantes y dejando una topología sin lazos."
            },
            {
                type: "theory",
                content: {
                    title: "El Root Bridge",
                    text: `<p>STP elige un switch como <strong>Root Bridge</strong> (puente raíz): el punto de referencia del árbol. Se elige el switch con el <strong>menor Bridge ID</strong> (prioridad + MAC).</p>
                    <p>Desde el root, cada switch calcula el camino de menor 'costo' (según el ancho de banda) y bloquea los demás para romper los bucles.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "El switch que sirve de referencia central en STP se llama:",
                options: ["Root Bridge", "Switch troncal", "Gateway", "Bridge designado"],
                correctAnswer: 0,
                explanation: "El Root Bridge (puente raíz) es el switch de referencia desde el cual STP calcula todos los caminos."
            },
            {
                type: "multiple-choice",
                question: "¿Cómo se elige el Root Bridge?",
                options: ["El de mayor IP", "El de menor Bridge ID (prioridad + MAC)", "El más nuevo", "El que tenga más puertos"],
                correctAnswer: 1,
                explanation: "Gana el switch con el menor Bridge ID, que combina la prioridad configurada y la dirección MAC."
            },
            {
                type: "theory",
                content: {
                    title: "Evolución: RSTP",
                    text: `<p>El STP clásico podía tardar <strong>30–50 segundos</strong> en converger tras un cambio. Para acelerarlo nació <strong>RSTP (Rapid Spanning Tree, 802.1w)</strong>, que converge en pocos segundos.</p>
                    <p>RSTP es hoy el estándar por defecto en la mayoría de switches modernos, manteniendo compatibilidad con STP.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "La versión 'rápida' de Spanning Tree, que converge en segundos, es:",
                options: ["STP", "RSTP (802.1w)", "VTP", "LACP"],
                correctAnswer: 1,
                explanation: "RSTP (Rapid Spanning Tree Protocol, 802.1w) reduce drásticamente el tiempo de convergencia respecto al STP original."
            },
            {
                type: "input",
                question: "¿Qué protocolo (siglas) previene los bucles de capa 2 en redes con switches?",
                correctAnswer: "STP",
                explanation: "STP (Spanning Tree Protocol) evita bucles bloqueando los enlaces redundantes."
            }
        ]
    },
    {
        id: 9,
        title: "Enrutamiento Básico",
        description: "Rutas estáticas y rutas por defecto en los routers",
        module: "Módulo 2: Conmutación y Enrutamiento",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "¿Qué hace un router?",
                    text: `<p>Un <strong>router</strong> conecta redes <strong>diferentes</strong> y decide por dónde enviar cada paquete usando su <strong>tabla de enrutamiento</strong> (capa 3).</p>
                    <p>Mientras el switch reenvía dentro de una misma LAN (por MAC), el router mueve paquetes <strong>entre</strong> LANs distintas (por IP de destino).</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "La función principal de un router es:",
                options: ["Reenviar tramas dentro de una LAN", "Conectar y enrutar paquetes entre redes diferentes", "Asignar direcciones MAC", "Crear VLANs"],
                correctAnswer: 1,
                explanation: "El router opera en capa 3 y dirige paquetes entre redes distintas según la IP de destino."
            },
            {
                type: "theory",
                content: {
                    title: "La tabla de enrutamiento",
                    text: `<p>Cada entrada de la tabla de enrutamiento dice: "para alcanzar la red <strong>X</strong>, envía el paquete al <strong>siguiente salto</strong> (next hop) o por la interfaz <strong>Y</strong>".</p>
                    <p>Las rutas pueden aprenderse de dos formas:</p>
                    <ul>
                        <li><strong>Estáticas:</strong> configuradas a mano por el administrador.</li>
                        <li><strong>Dinámicas:</strong> aprendidas automáticamente por protocolos (OSPF, BGP).</li>
                    </ul>`
                }
            },
            {
                type: "theory",
                content: {
                    title: "Rutas estáticas",
                    text: `<p>Una <strong>ruta estática</strong> la escribe el administrador manualmente. Es <strong>precisa y sin consumo de CPU/ancho de banda</strong>, pero no se adapta sola si la topología cambia.</p>
                    <p>Ideal para redes pequeñas y estables, o para forzar un camino concreto.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "Una desventaja de las rutas estáticas es que:",
                options: ["Consumen mucha CPU", "No se adaptan automáticamente a cambios en la red", "Son inseguras", "Requieren OSPF"],
                correctAnswer: 1,
                explanation: "Las rutas estáticas son eficientes, pero al ser manuales no reaccionan solas ante caídas o cambios de topología."
            },
            {
                type: "theory",
                content: {
                    title: "La ruta por defecto",
                    text: `<p>Es imposible listar todas las redes de Internet en la tabla. La <strong>ruta por defecto</strong> (default route) es el comodín "para todo lo demás, envíalo por aquí".</p>
                    <p>Se escribe como <code>0.0.0.0/0</code> y apunta al router del proveedor (gateway de salida). También se le llama <strong>Gateway of Last Resort</strong>.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Cómo se representa la ruta por defecto en IPv4?",
                options: ["127.0.0.1", "192.168.1.1", "0.0.0.0/0", "255.255.255.255"],
                correctAnswer: 2,
                explanation: "La ruta por defecto es 0.0.0.0/0: coincide con cualquier destino no listado explícitamente."
            },
            {
                type: "multiple-choice",
                question: "Cuando un destino no coincide con ninguna ruta específica, el router usa:",
                options: ["La ruta más antigua", "La ruta por defecto (0.0.0.0/0)", "Flooding", "La tabla ARP"],
                correctAnswer: 1,
                explanation: "Si ningún prefijo específico coincide, el paquete se envía por la ruta por defecto (gateway de último recurso)."
            },
            {
                type: "theory",
                content: {
                    title: "El gateway predeterminado",
                    text: `<p>Para un host (tu PC), el <strong>gateway predeterminado</strong> es la IP del router de su red. Todo el tráfico hacia <strong>otras redes</strong> (incluido Internet) se envía primero a ese gateway.</p>
                    <p>Si tu PC no tiene gateway configurado, podrá hablar con su LAN pero no salir a Internet.</p>`
                }
            },
            {
                type: "input",
                question: "¿Cuál es el prefijo CIDR de la ruta por defecto? (formato 0.0.0.0/0)",
                correctAnswer: "0.0.0.0/0",
                explanation: "0.0.0.0/0 es la ruta por defecto: el comodín para cualquier destino no especificado."
            }
        ]
    },
    {
        id: 10,
        title: "Enrutamiento Dinámico (OSPF y BGP)",
        description: "Protocolos de estado de enlace (OSPF) y una mirada a BGP",
        module: "Módulo 2: Conmutación y Enrutamiento",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "¿Por qué enrutamiento dinámico?",
                    text: `<p>En redes grandes, configurar rutas a mano es inviable. Los <strong>protocolos de enrutamiento dinámico</strong> permiten que los routers <strong>intercambien información</strong> y construyan sus tablas automáticamente, adaptándose a cambios y fallos.</p>
                    <p>Se agrupan en dos grandes familias:</p>
                    <ul>
                        <li><strong>Vector distancia:</strong> deciden por "número de saltos" (ej.: RIP).</li>
                        <li><strong>Estado de enlace:</strong> conocen el mapa completo de la red (ej.: OSPF).</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "La principal ventaja del enrutamiento dinámico sobre el estático es que:",
                options: ["Es más rápido por cable", "Se adapta automáticamente a cambios y fallos de la red", "No usa CPU", "Elimina la tabla de enrutamiento"],
                correctAnswer: 1,
                explanation: "Los protocolos dinámicos recalculan rutas solos ante cambios de topología, algo imposible con rutas estáticas."
            },
            {
                type: "theory",
                content: {
                    title: "OSPF: estado de enlace",
                    text: `<p><strong>OSPF (Open Shortest Path First)</strong> es el protocolo de <strong>estado de enlace</strong> más usado dentro de una organización (es un IGP, Interior Gateway Protocol).</p>
                    <ul>
                        <li>Cada router construye un <strong>mapa completo</strong> de la red.</li>
                        <li>Calcula el camino más corto con el algoritmo <strong>Dijkstra (SPF)</strong>.</li>
                        <li>Su métrica es el <strong>costo</strong>, basado en el ancho de banda del enlace.</li>
                        <li>Converge rápido y escala bien usando <strong>áreas</strong>.</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "OSPF calcula la mejor ruta usando el algoritmo:",
                options: ["Bellman-Ford", "Dijkstra (SPF)", "Round Robin", "Hashing"],
                correctAnswer: 1,
                explanation: "OSPF usa el algoritmo de Dijkstra (Shortest Path First) sobre su mapa de la red para hallar el camino de menor costo."
            },
            {
                type: "multiple-choice",
                question: "¿En qué se basa principalmente la métrica (costo) de OSPF?",
                options: ["El número de saltos", "El ancho de banda del enlace", "La carga de CPU", "La hora del día"],
                correctAnswer: 1,
                explanation: "OSPF calcula el costo en función del ancho de banda: a mayor ancho de banda, menor costo y ruta preferida."
            },
            {
                type: "theory",
                content: {
                    title: "BGP: el protocolo de Internet",
                    text: `<p>Mientras OSPF enruta <strong>dentro</strong> de una organización, <strong>BGP (Border Gateway Protocol)</strong> enruta <strong>entre</strong> organizaciones: es el protocolo que mantiene unido a Internet (es el EGP por excelencia).</p>
                    <ul>
                        <li>Conecta <strong>Sistemas Autónomos (AS)</strong>: grandes redes con política propia (ISPs, Google, etc.).</li>
                        <li>No elige por velocidad, sino por <strong>políticas y atributos</strong> (como el AS-Path).</li>
                        <li>Es la 'tabla de rutas' global de Internet.</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "BGP es el protocolo que se encarga de:",
                options: ["Enrutar dentro de una LAN", "Intercambiar rutas entre Sistemas Autónomos (la columna de Internet)", "Asignar IPs", "Resolver nombres"],
                correctAnswer: 1,
                explanation: "BGP intercambia rutas entre Sistemas Autónomos (AS); es el protocolo que conecta las grandes redes de Internet."
            },
            {
                type: "multiple-choice",
                question: "Una gran red con una política de enrutamiento propia (como un ISP) se denomina:",
                options: ["VLAN", "Sistema Autónomo (AS)", "Subred", "Dominio de colisión"],
                correctAnswer: 1,
                explanation: "Un Sistema Autónomo (AS) es un conjunto de redes bajo una administración y política comunes; BGP enruta entre ellos."
            },
            {
                type: "multiple-choice",
                question: "¿Cuál de estas afirmaciones es correcta?",
                options: ["OSPF es interno (IGP) y BGP es entre AS (EGP)", "Ambos son internos", "BGP usa Dijkstra por velocidad", "OSPF conecta Internet"],
                correctAnswer: 0,
                explanation: "OSPF es un IGP (enruta dentro de una organización); BGP es un EGP (enruta entre Sistemas Autónomos)."
            },
            {
                type: "input",
                question: "¿Qué protocolo (siglas) de estado de enlace usa Dijkstra y es el IGP más común?",
                correctAnswer: "OSPF",
                explanation: "OSPF (Open Shortest Path First) es el protocolo de estado de enlace más usado dentro de las organizaciones."
            }
        ]
    },

    // ════════════════════════════════════════════════════════════════════════
    //  MÓDULO 3: SERVICIOS DE RED Y ARQUITECTURA WEB
    // ════════════════════════════════════════════════════════════════════════
    {
        id: 11,
        title: "Resolución de Nombres (DNS)",
        description: "Registros (A, AAAA, CNAME, TXT), TTL y resolución recursiva",
        module: "Módulo 3: Servicios de Red y Arquitectura Web",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "El 'directorio telefónico' de Internet",
                    text: `<p>Los humanos recordamos nombres (<code>netlearn.net</code>), pero las máquinas se comunican por IP. El <strong>DNS (Domain Name System)</strong> traduce <strong>nombres de dominio → direcciones IP</strong>.</p>
                    <p>Es una base de datos <strong>jerárquica y distribuida</strong> por todo el planeta, lo que la hace rápida y resistente a fallos.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Cuál es la función principal del DNS?",
                options: ["Cifrar el tráfico web", "Traducir nombres de dominio a direcciones IP", "Asignar IPs a los hosts", "Bloquear virus"],
                correctAnswer: 1,
                explanation: "El DNS traduce nombres legibles (como netlearn.net) a las direcciones IP que usan las máquinas."
            },
            {
                type: "theory",
                content: {
                    title: "Tipos de registros DNS",
                    text: `<p>Una zona DNS contiene distintos <strong>registros</strong>:</p>
                    <ul>
                        <li><strong>A:</strong> mapea un nombre a una <strong>IPv4</strong>.</li>
                        <li><strong>AAAA:</strong> mapea un nombre a una <strong>IPv6</strong>.</li>
                        <li><strong>CNAME:</strong> alias de un nombre hacia otro nombre (canónico).</li>
                        <li><strong>MX:</strong> indica el servidor de correo del dominio.</li>
                        <li><strong>TXT:</strong> texto libre; se usa para verificación de dominio y seguridad de correo (SPF, DKIM).</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué registro DNS asocia un nombre de dominio con una dirección IPv4?",
                options: ["AAAA", "CNAME", "A", "MX"],
                correctAnswer: 2,
                explanation: "El registro A apunta a una IPv4. El registro AAAA hace lo mismo pero para IPv6."
            },
            {
                type: "multiple-choice",
                question: "Para crear un alias de 'www' que apunte al dominio principal, usarías un registro:",
                options: ["A", "TXT", "CNAME", "MX"],
                correctAnswer: 2,
                explanation: "El registro CNAME crea un alias de un nombre hacia otro nombre canónico."
            },
            {
                type: "multiple-choice",
                question: "Los registros TXT se usan habitualmente para:",
                options: ["Apuntar a una IPv6", "Verificación de dominio y seguridad de correo (SPF/DKIM)", "Definir el servidor de correo", "Crear alias"],
                correctAnswer: 1,
                explanation: "Los registros TXT guardan texto libre; son clave para verificar la propiedad del dominio y configurar SPF/DKIM."
            },
            {
                type: "theory",
                content: {
                    title: "El TTL y la caché",
                    text: `<p>Cada registro DNS tiene un <strong>TTL (Time To Live)</strong>: cuántos segundos puede guardarse en caché antes de volver a consultarlo.</p>
                    <ul>
                        <li><strong>TTL alto:</strong> menos consultas, pero los cambios tardan en propagarse.</li>
                        <li><strong>TTL bajo:</strong> cambios rápidos, pero más carga de consultas.</li>
                    </ul>
                    <p>Por eso, antes de migrar un servidor, se suele <strong>bajar el TTL</strong> con antelación.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "El TTL de un registro DNS controla:",
                options: ["El cifrado", "Cuánto tiempo se guarda en caché antes de reconsultarlo", "El número de saltos", "La prioridad del correo"],
                correctAnswer: 1,
                explanation: "El TTL define los segundos que un registro permanece válido en caché antes de pedirse de nuevo."
            },
            {
                type: "theory",
                content: {
                    title: "Resolución recursiva",
                    text: `<p>Cuando pides <code>www.netlearn.net</code>, el <strong>resolver recursivo</strong> (normalmente el de tu ISP o uno público como 8.8.8.8) hace el trabajo por ti, preguntando jerárquicamente:</p>
                    <ul>
                        <li>1. A un servidor <strong>raíz</strong> (.).</li>
                        <li>2. Al servidor del <strong>TLD</strong> (.net).</li>
                        <li>3. Al servidor <strong>autoritativo</strong> del dominio (netlearn.net), que da la IP final.</li>
                    </ul>
                    <p>El resolver guarda el resultado en caché (según el TTL) para acelerar las próximas consultas.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "En una consulta recursiva, ¿quién entrega la IP final y definitiva del dominio?",
                options: ["El servidor raíz", "El servidor del TLD", "El servidor autoritativo del dominio", "El navegador"],
                correctAnswer: 2,
                explanation: "El servidor autoritativo del dominio es el que tiene la respuesta definitiva y entrega la IP final."
            },
            {
                type: "input",
                question: "¿Qué registro DNS (una palabra de 4 letras) apunta a una dirección IPv6?",
                correctAnswer: "AAAA",
                explanation: "El registro AAAA (cuádruple A) asocia un nombre con una dirección IPv6."
            }
        ]
    },
    {
        id: 12,
        title: "Asignación Dinámica (DHCP)",
        description: "El ciclo DORA: Discover, Offer, Request, Acknowledge",
        module: "Módulo 3: Servicios de Red y Arquitectura Web",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "¿Qué resuelve el DHCP?",
                    text: `<p>Configurar la IP de cada dispositivo a mano no escala. El <strong>DHCP (Dynamic Host Configuration Protocol)</strong> automatiza la entrega de la configuración de red.</p>
                    <p>Cuando te conectas a una red, el servidor DHCP te 'presta' (en alquiler/lease):</p>
                    <ul>
                        <li>Una <strong>dirección IP</strong>.</li>
                        <li>La <strong>máscara de subred</strong>.</li>
                        <li>El <strong>gateway</strong> predeterminado.</li>
                        <li>Los <strong>servidores DNS</strong>.</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué hace principalmente el DHCP?",
                options: ["Traduce nombres a IP", "Asigna automáticamente configuración de red (IP, máscara, gateway, DNS)", "Cifra el tráfico", "Enruta paquetes"],
                correctAnswer: 1,
                explanation: "DHCP entrega de forma automática la IP y el resto de parámetros de red a los dispositivos."
            },
            {
                type: "theory",
                content: {
                    title: "El ciclo DORA",
                    text: `<p>La obtención de una IP por DHCP sigue 4 pasos, fáciles de recordar como <strong>DORA</strong>:</p>
                    <ul>
                        <li><strong>D — Discover:</strong> el cliente grita en broadcast "¿hay algún servidor DHCP?".</li>
                        <li><strong>O — Offer:</strong> el servidor responde ofreciendo una IP disponible.</li>
                        <li><strong>R — Request:</strong> el cliente pide formalmente esa IP ofrecida.</li>
                        <li><strong>A — Acknowledge:</strong> el servidor confirma y entrega el lease.</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Cuál es el orden correcto del proceso DHCP?",
                options: ["Offer, Discover, Request, Acknowledge", "Discover, Offer, Request, Acknowledge", "Request, Discover, Offer, Acknowledge", "Discover, Request, Offer, Acknowledge"],
                correctAnswer: 1,
                explanation: "El orden es DORA: Discover → Offer → Request → Acknowledge."
            },
            {
                type: "multiple-choice",
                question: "El primer mensaje del cliente (DHCP Discover) se envía como:",
                options: ["Unicast al servidor", "Broadcast (aún no tiene IP ni conoce al servidor)", "Multicast al router", "Mensaje cifrado"],
                correctAnswer: 1,
                explanation: "El cliente no tiene IP ni conoce al servidor, así que el Discover sale en broadcast a toda la red."
            },
            {
                type: "theory",
                content: {
                    title: "El concepto de 'lease'",
                    text: `<p>La IP no es para siempre: se entrega en <strong>alquiler (lease)</strong> por un tiempo determinado. Antes de que expire, el cliente intenta <strong>renovarla</strong>.</p>
                    <p>Si un dispositivo se va, su IP vuelve al <strong>pool</strong> (la bolsa de direcciones disponibles) y puede reutilizarse. Para dispositivos que necesitan IP fija (servidores, impresoras) se usan <strong>reservas DHCP</strong> ligadas a su MAC.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "El 'lease' de DHCP es:",
                options: ["Una IP permanente", "El tiempo durante el cual el cliente puede usar la IP prestada", "Un tipo de cable", "Un servidor DNS"],
                correctAnswer: 1,
                explanation: "El lease es el periodo de alquiler de la IP; al expirar, el cliente debe renovarla o la dirección vuelve al pool."
            },
            {
                type: "theory",
                content: {
                    title: "El DHCP Relay",
                    text: `<p>Como el Discover es un broadcast y los routers <strong>no reenvían broadcasts</strong> entre redes, un servidor DHCP central no recibiría las peticiones de otras subredes.</p>
                    <p>La solución es el <strong>DHCP Relay</strong> (ip helper-address): el router convierte el broadcast en unicast y lo reenvía al servidor DHCP central, permitiendo un único servidor para muchas subredes.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Por qué se necesita un 'DHCP Relay' en redes con varias subredes?",
                options: ["Para cifrar DHCP", "Porque los routers no reenvían los broadcasts de Discover entre subredes", "Para acelerar el DNS", "Para crear VLANs"],
                correctAnswer: 1,
                explanation: "Los routers no propagan broadcasts; el relay reenvía las peticiones DHCP a un servidor central de otra subred."
            },
            {
                type: "input",
                question: "Escribe el acrónimo de los 4 pasos del proceso DHCP (las 4 letras juntas).",
                correctAnswer: "DORA",
                explanation: "DORA = Discover, Offer, Request, Acknowledge."
            }
        ]
    },
    {
        id: 13,
        title: "Traducción de Direcciones (NAT)",
        description: "NAT estático, NAT dinámico y PAT (Port Address Translation)",
        module: "Módulo 3: Servicios de Red y Arquitectura Web",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "¿Por qué existe NAT?",
                    text: `<p>Hay muchas más dispositivos que IPv4 públicas. <strong>NAT (Network Address Translation)</strong> permite que muchos equipos con <strong>IPs privadas</strong> compartan una o pocas <strong>IPs públicas</strong> para salir a Internet.</p>
                    <p>El router 'traduce' la IP privada de origen por una pública al salir, y deshace la traducción al volver. Como efecto secundario, oculta la estructura interna de la red.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "El objetivo principal de NAT es:",
                options: ["Cifrar el tráfico", "Permitir que IPs privadas compartan IPs públicas para salir a Internet", "Resolver nombres", "Asignar IPs automáticamente"],
                correctAnswer: 1,
                explanation: "NAT traduce direcciones privadas a públicas, permitiendo compartir las escasas IPv4 públicas y ocultando la red interna."
            },
            {
                type: "theory",
                content: {
                    title: "NAT estático",
                    text: `<p>El <strong>NAT estático</strong> crea un mapeo <strong>1 a 1</strong> fijo: una IP privada concreta siempre se traduce a la misma IP pública.</p>
                    <p>Se usa cuando un servidor interno debe ser <strong>accesible desde fuera</strong> de forma consistente (por ejemplo, un servidor web). No ahorra IPs públicas.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "El NAT estático establece un mapeo:",
                options: ["Muchos a uno", "Uno a uno fijo entre una IP privada y una pública", "Aleatorio", "Por puertos"],
                correctAnswer: 1,
                explanation: "El NAT estático asigna de forma permanente una IP pública a una IP privada (1:1), útil para servidores accesibles desde Internet."
            },
            {
                type: "theory",
                content: {
                    title: "NAT dinámico",
                    text: `<p>El <strong>NAT dinámico</strong> usa un <strong>pool</strong> de IPs públicas y las asigna por demanda: cuando un equipo interno necesita salir, toma una IP libre del pool.</p>
                    <p>Sigue siendo un mapeo 1 a 1, pero <strong>temporal</strong>. Si el pool se agota, los siguientes equipos deben esperar.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "El NAT dinámico se diferencia del estático en que:",
                options: ["Cifra el tráfico", "Asigna IPs públicas de un pool por demanda (temporalmente)", "No traduce direcciones", "Solo funciona con IPv6"],
                correctAnswer: 1,
                explanation: "El NAT dinámico toma IPs públicas de un pool y las asigna temporalmente, en vez de un mapeo fijo como el estático."
            },
            {
                type: "theory",
                content: {
                    title: "PAT: el NAT de tu casa",
                    text: `<p>El <strong>PAT (Port Address Translation)</strong>, también llamado <strong>NAT overload</strong>, es el más usado: permite que <strong>cientos de equipos</strong> compartan <strong>una sola IP pública</strong>.</p>
                    <p>El truco está en los <strong>puertos</strong>: el router distingue cada conexión interna asignándole un número de puerto distinto. Es exactamente lo que hace tu router doméstico.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué tecnología permite que MUCHOS dispositivos compartan UNA sola IP pública, diferenciándolos por puertos?",
                options: ["NAT estático", "NAT dinámico", "PAT (NAT overload)", "DHCP"],
                correctAnswer: 2,
                explanation: "PAT (Port Address Translation) multiplexa muchas conexiones sobre una IP pública usando puertos distintos. Es el NAT típico doméstico."
            },
            {
                type: "multiple-choice",
                question: "¿Qué campo usa PAT para distinguir las distintas conexiones internas que comparten una IP pública?",
                options: ["La dirección MAC", "El número de puerto", "El TTL", "El registro DNS"],
                correctAnswer: 1,
                explanation: "PAT asigna un número de puerto único a cada conexión, lo que le permite mapear muchas sesiones sobre una sola IP pública."
            },
            {
                type: "input",
                question: "¿Qué variante de NAT (siglas) usa puertos para que muchos equipos compartan una IP pública?",
                correctAnswer: "PAT",
                explanation: "PAT (Port Address Translation), o NAT overload, usa los puertos para compartir una única IP pública entre muchos hosts."
            }
        ]
    },
    {
        id: 14,
        title: "El Tráfico de la Web",
        description: "HTTP/HTTPS, el handshake TLS y los puertos comunes (80, 443, 22, 53)",
        module: "Módulo 3: Servicios de Red y Arquitectura Web",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "HTTP: la base de la Web",
                    text: `<p><strong>HTTP (HyperText Transfer Protocol)</strong> es el protocolo de capa de aplicación que usan navegadores y servidores para intercambiar páginas web. Funciona con un modelo <strong>petición → respuesta</strong>.</p>
                    <p>El cliente envía métodos como <strong>GET</strong> (pedir un recurso) o <strong>POST</strong> (enviar datos), y el servidor responde con un <strong>código de estado</strong>:</p>
                    <ul>
                        <li><strong>200</strong> OK</li>
                        <li><strong>404</strong> No encontrado</li>
                        <li><strong>500</strong> Error del servidor</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "Un código de estado HTTP 404 significa:",
                options: ["Éxito", "Recurso no encontrado", "Error del servidor", "Redirección"],
                correctAnswer: 1,
                explanation: "El 404 indica que el recurso solicitado no existe en el servidor. El 200 es éxito y el 500 es error del servidor."
            },
            {
                type: "theory",
                content: {
                    title: "Las cabeceras (headers)",
                    text: `<p>Cada mensaje HTTP incluye <strong>cabeceras</strong>: metadatos sobre la petición o la respuesta. Algunas comunes:</p>
                    <ul>
                        <li><strong>Host:</strong> el dominio solicitado (permite varios sitios en una IP).</li>
                        <li><strong>User-Agent:</strong> identifica el navegador/cliente.</li>
                        <li><strong>Content-Type:</strong> el formato del contenido (HTML, JSON...).</li>
                        <li><strong>Authorization:</strong> credenciales o tokens.</li>
                    </ul>`
                }
            },
            {
                type: "theory",
                content: {
                    title: "HTTPS y TLS",
                    text: `<p>HTTP viaja en <strong>texto plano</strong>: cualquiera en el camino podría leerlo. <strong>HTTPS</strong> soluciona esto añadiendo <strong>TLS</strong> (Transport Layer Security), que <strong>cifra</strong> la comunicación.</p>
                    <p>TLS aporta tres garantías:</p>
                    <ul>
                        <li><strong>Confidencialidad:</strong> nadie puede leer los datos.</li>
                        <li><strong>Integridad:</strong> nadie los altera sin que se note.</li>
                        <li><strong>Autenticación:</strong> verificas que hablas con el sitio real (vía certificado).</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué protocolo añade cifrado a HTTP para convertirlo en HTTPS?",
                options: ["SSH", "TLS", "FTP", "ARP"],
                correctAnswer: 1,
                explanation: "TLS (Transport Layer Security) cifra la comunicación; HTTPS es básicamente HTTP sobre TLS."
            },
            {
                type: "theory",
                content: {
                    title: "El handshake TLS",
                    text: `<p>Antes de enviar datos cifrados, cliente y servidor negocian con el <strong>handshake TLS</strong>:</p>
                    <ul>
                        <li>1. El cliente saluda (ClientHello) proponiendo versiones y cifrados.</li>
                        <li>2. El servidor responde y envía su <strong>certificado digital</strong>.</li>
                        <li>3. El cliente <strong>verifica el certificado</strong> (que lo firme una CA de confianza).</li>
                        <li>4. Acuerdan una <strong>clave de sesión</strong> simétrica para cifrar el resto de la comunicación.</li>
                    </ul>
                    <p>Tras el handshake, todo viaja cifrado de forma eficiente.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "Durante el handshake TLS, el servidor presenta su identidad mediante:",
                options: ["Su dirección MAC", "Un certificado digital firmado por una CA", "Su número de puerto", "Un registro TXT"],
                correctAnswer: 1,
                explanation: "El servidor envía un certificado digital, firmado por una Autoridad Certificadora (CA), que el cliente valida."
            },
            {
                type: "theory",
                content: {
                    title: "Puertos comunes",
                    text: `<p>En la capa de transporte, los <strong>puertos</strong> identifican el servicio. Algunos esenciales:</p>
                    <ul>
                        <li><strong>80</strong> — HTTP</li>
                        <li><strong>443</strong> — HTTPS</li>
                        <li><strong>22</strong> — SSH (administración remota segura)</li>
                        <li><strong>53</strong> — DNS</li>
                        <li><strong>25</strong> — SMTP (envío de correo)</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué puerto usa HTTPS por defecto?",
                options: ["80", "22", "443", "53"],
                correctAnswer: 2,
                explanation: "HTTPS usa el puerto 443. El 80 es HTTP (sin cifrar), el 22 es SSH y el 53 es DNS."
            },
            {
                type: "multiple-choice",
                question: "El puerto 22 está asociado al servicio:",
                options: ["DNS", "HTTP", "SSH", "HTTPS"],
                correctAnswer: 2,
                explanation: "El puerto 22 corresponde a SSH, usado para administración remota segura."
            },
            {
                type: "input",
                question: "¿Qué número de puerto usa HTTPS por defecto?",
                correctAnswer: "443",
                explanation: "HTTPS escucha en el puerto 443; el tráfico viaja cifrado con TLS."
            }
        ]
    },
    {
        id: 15,
        title: "Alta Disponibilidad",
        description: "Balanceadores de carga y redes de entrega de contenido (CDN)",
        module: "Módulo 3: Servicios de Red y Arquitectura Web",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "El problema de un solo servidor",
                    text: `<p>Un único servidor tiene dos grandes riesgos: si se <strong>cae</strong>, todo se cae (punto único de fallo); y si llega <strong>mucho tráfico</strong>, se satura.</p>
                    <p>La <strong>alta disponibilidad (HA)</strong> busca que el servicio siga funcionando pese a fallos, mediante <strong>redundancia</strong>: varios servidores trabajando juntos.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "Un 'punto único de fallo' (single point of failure) es:",
                options: ["Un servidor muy rápido", "Un componente cuya caída tumba todo el sistema", "Un tipo de cable", "Un puerto seguro"],
                correctAnswer: 1,
                explanation: "Es un elemento sin redundancia: si falla, todo el sistema deja de funcionar. La HA busca eliminarlos."
            },
            {
                type: "theory",
                content: {
                    title: "El balanceador de carga",
                    text: `<p>Un <strong>balanceador de carga (load balancer)</strong> se coloca delante de un grupo de servidores y <strong>reparte</strong> las peticiones entrantes entre ellos.</p>
                    <p>Ventajas:</p>
                    <ul>
                        <li>Distribuye la carga y evita saturar un servidor.</li>
                        <li>Si un servidor falla, deja de enviarle tráfico (health checks).</li>
                        <li>Permite escalar añadiendo más servidores.</li>
                    </ul>
                    <p>Algoritmos típicos: <strong>Round Robin</strong>, menor número de conexiones, etc.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "La función de un balanceador de carga es:",
                options: ["Cifrar datos", "Distribuir las peticiones entre varios servidores", "Asignar IPs", "Resolver nombres DNS"],
                correctAnswer: 1,
                explanation: "El balanceador reparte el tráfico entre múltiples servidores, mejorando rendimiento y disponibilidad."
            },
            {
                type: "multiple-choice",
                question: "¿Cómo sabe un balanceador que debe dejar de enviar tráfico a un servidor caído?",
                options: ["Por su IP", "Mediante comprobaciones de salud (health checks)", "Por DNS", "No puede saberlo"],
                correctAnswer: 1,
                explanation: "El balanceador realiza health checks periódicos; si un servidor no responde, lo saca de la rotación."
            },
            {
                type: "theory",
                content: {
                    title: "La CDN",
                    text: `<p>Una <strong>CDN (Content Delivery Network)</strong> es una red de servidores distribuidos por todo el mundo que <strong>cachean</strong> contenido estático (imágenes, vídeos, CSS, JS) cerca de los usuarios.</p>
                    <p>Beneficios:</p>
                    <ul>
                        <li><strong>Velocidad:</strong> el contenido se sirve desde el nodo (edge) más cercano, reduciendo la latencia.</li>
                        <li><strong>Menos carga:</strong> alivia al servidor de origen.</li>
                        <li><strong>Resiliencia:</strong> absorbe picos y ataques (DDoS).</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "El beneficio principal de una CDN es:",
                options: ["Cifrar contraseñas", "Servir contenido desde un servidor cercano al usuario para reducir latencia", "Asignar VLANs", "Reemplazar el DNS"],
                correctAnswer: 1,
                explanation: "La CDN entrega el contenido desde el nodo geográficamente más cercano, reduciendo la latencia y la carga del origen."
            },
            {
                type: "multiple-choice",
                question: "Una CDN cachea principalmente:",
                options: ["Bases de datos transaccionales", "Contenido estático (imágenes, vídeos, CSS, JS)", "Tablas de enrutamiento", "Direcciones MAC"],
                correctAnswer: 1,
                explanation: "Las CDN almacenan en caché contenido estático cerca del usuario; el contenido dinámico suele ir al servidor de origen."
            },
            {
                type: "theory",
                content: {
                    title: "Escalado: vertical vs. horizontal",
                    text: `<p>Hay dos formas de crecer:</p>
                    <ul>
                        <li><strong>Escalado vertical:</strong> hacer más potente un solo servidor (más CPU/RAM). Tiene un límite físico.</li>
                        <li><strong>Escalado horizontal:</strong> añadir <strong>más servidores</strong> y repartir la carga (con un balanceador). Es la base de la alta disponibilidad moderna.</li>
                    </ul>`
                }
            },
            {
                type: "multiple-choice",
                question: "Añadir más servidores y repartir la carga entre ellos se llama:",
                options: ["Escalado vertical", "Escalado horizontal", "Caché", "NAT"],
                correctAnswer: 1,
                explanation: "El escalado horizontal suma más servidores (en vez de agrandar uno solo) y es la base de la alta disponibilidad."
            },
            {
                type: "input",
                question: "¿Qué siglas designan a la red de servidores distribuidos que cachea contenido cerca del usuario?",
                correctAnswer: "CDN",
                explanation: "CDN (Content Delivery Network) acerca el contenido al usuario para reducir la latencia."
            }
        ]
    },

    // ════════════════════════════════════════════════════════════════════════
    //  MÓDULO 4: ARQUITECTURA EN LA NUBE Y REDES MODERNAS
    // ════════════════════════════════════════════════════════════════════════
    {
        id: 16,
        title: "Virtualización de Redes (SDN)",
        description: "Redes Definidas por Software y la separación de planos",
        module: "Módulo 4: Arquitectura en la Nube y Redes Modernas",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "Los dos 'planos' de un dispositivo de red",
                    text: `<p>Internamente, un router o switch realiza dos trabajos distintos:</p>
                    <ul>
                        <li><strong>Plano de control (control plane):</strong> el 'cerebro' que decide <em>cómo</em> debe moverse el tráfico (construye las tablas, ejecuta OSPF/BGP).</li>
                        <li><strong>Plano de datos (data plane):</strong> los 'músculos' que <em>reenvían</em> físicamente los paquetes a gran velocidad, siguiendo lo que dictó el control.</li>
                    </ul>
                    <p>En redes tradicionales, ambos planos viven <strong>juntos</strong> en cada equipo.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "El plano que DECIDE cómo se mueve el tráfico (ejecuta los protocolos de enrutamiento) es:",
                options: ["Plano de datos", "Plano de control", "Plano físico", "Plano de gestión"],
                correctAnswer: 1,
                explanation: "El plano de control es el 'cerebro': calcula rutas y construye las tablas. El de datos solo reenvía los paquetes."
            },
            {
                type: "multiple-choice",
                question: "El reenvío físico y rápido de los paquetes lo realiza el:",
                options: ["Plano de control", "Plano de datos", "Plano de aplicación", "Plano lógico"],
                correctAnswer: 1,
                explanation: "El plano de datos (forwarding plane) mueve los paquetes a alta velocidad según las decisiones del plano de control."
            },
            {
                type: "theory",
                content: {
                    title: "¿Qué es SDN?",
                    text: `<p>La <strong>Red Definida por Software (SDN)</strong> propone una idea clave: <strong>separar el plano de control del plano de datos</strong>.</p>
                    <p>El control se <strong>centraliza</strong> en un software llamado <strong>controlador SDN</strong>, que tiene una visión global de toda la red y programa a los dispositivos (que quedan como simples reenviadores).</p>
                    <p>Es como pasar de muchos semáforos autónomos a un <strong>centro de control de tráfico</strong> único e inteligente.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "La idea central de SDN es:",
                options: ["Eliminar los routers", "Separar y centralizar el plano de control en un controlador", "Cifrar todo el tráfico", "Usar solo cables de fibra"],
                correctAnswer: 1,
                explanation: "SDN separa el plano de control del de datos y lo centraliza en un controlador con visión global de la red."
            },
            {
                type: "theory",
                content: {
                    title: "Ventajas de SDN",
                    text: `<p>Centralizar el control aporta:</p>
                    <ul>
                        <li><strong>Programabilidad:</strong> la red se configura por software y APIs, no equipo por equipo.</li>
                        <li><strong>Agilidad:</strong> cambios globales en segundos.</li>
                        <li><strong>Automatización:</strong> ideal para la nube, donde las redes se crean y destruyen dinámicamente.</li>
                    </ul>
                    <p>El controlador habla con los dispositivos mediante protocolos como <strong>OpenFlow</strong>.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "Una ventaja directa de centralizar el control en SDN es:",
                options: ["Mayor consumo eléctrico", "Configurar la red por software/APIs en vez de equipo por equipo", "Eliminar las IPs", "Reducir el ancho de banda"],
                correctAnswer: 1,
                explanation: "Con un controlador central, la red se programa de forma global vía software y APIs, ganando agilidad y automatización."
            },
            {
                type: "multiple-choice",
                question: "El componente que centraliza la inteligencia de la red en SDN se llama:",
                options: ["Switch raíz", "Controlador SDN", "Gateway", "Balanceador"],
                correctAnswer: 1,
                explanation: "El controlador SDN concentra el plano de control y programa a los dispositivos de reenvío."
            },
            {
                type: "input",
                question: "¿Qué siglas designan a las 'Redes Definidas por Software'?",
                correctAnswer: "SDN",
                explanation: "SDN (Software-Defined Networking) separa y centraliza el plano de control mediante software."
            }
        ]
    },
    {
        id: 17,
        title: "Redes en la Nube (VPCs)",
        description: "Nubes Privadas Virtuales: subredes públicas vs. privadas",
        module: "Módulo 4: Arquitectura en la Nube y Redes Modernas",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "¿Qué es una VPC?",
                    text: `<p>Una <strong>VPC (Virtual Private Cloud)</strong> es tu propia <strong>red privada y aislada</strong> dentro de un proveedor de nube (AWS, Azure, GCP). Es como tener tu datacenter, pero definido por software.</p>
                    <p>Al crearla defines un <strong>rango de IPs privadas</strong> (un bloque CIDR, p. ej. <code>10.0.0.0/16</code>) que luego divides en subredes.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "Una VPC es esencialmente:",
                options: ["Un servidor físico", "Una red privada y aislada dentro de un proveedor de nube", "Un protocolo de cifrado", "Un balanceador de carga"],
                correctAnswer: 1,
                explanation: "La VPC es tu red lógica, privada y aislada dentro de la nube, donde despliegas tus recursos."
            },
            {
                type: "theory",
                content: {
                    title: "Subred pública vs. privada",
                    text: `<p>Dentro de la VPC, las subredes se clasifican según su acceso a Internet:</p>
                    <ul>
                        <li><strong>Subred pública:</strong> tiene ruta hacia un <strong>Internet Gateway</strong>. Aquí van los recursos que deben ser accesibles desde fuera (un servidor web, un balanceador).</li>
                        <li><strong>Subred privada:</strong> <strong>sin</strong> ruta directa de entrada desde Internet. Aquí van los recursos sensibles (bases de datos, backends).</li>
                    </ul>
                    <p>Lo que hace pública a una subred no es la IP, sino su <strong>tabla de rutas</strong>.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Qué hace que una subred sea 'pública' en una VPC?",
                options: ["Tener IPs públicas aleatorias", "Tener una ruta hacia un Internet Gateway", "Estar cifrada", "Tener más hosts"],
                correctAnswer: 1,
                explanation: "Una subred es pública cuando su tabla de rutas la conecta a un Internet Gateway, permitiendo tráfico entrante/saliente con Internet."
            },
            {
                type: "multiple-choice",
                question: "¿Dónde colocarías una base de datos con información sensible?",
                options: ["En una subred pública", "En una subred privada", "Fuera de la VPC", "En el Internet Gateway"],
                correctAnswer: 1,
                explanation: "Los recursos sensibles, como una base de datos, van en subredes privadas, sin acceso directo desde Internet."
            },
            {
                type: "theory",
                content: {
                    title: "Aislamiento y seguridad",
                    text: `<p>El gran beneficio de una VPC es el <strong>aislamiento</strong>: tu red está separada de la de otros clientes del proveedor. Además controlas el tráfico con capas como:</p>
                    <ul>
                        <li><strong>Security Groups:</strong> firewall a nivel de cada recurso (instancia).</li>
                        <li><strong>Network ACLs:</strong> filtrado a nivel de subred.</li>
                    </ul>
                    <p>Un patrón típico: servidores web en subred pública que hablan con la base de datos en subred privada.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "Un 'Security Group' en una VPC actúa como:",
                options: ["Un balanceador", "Un firewall a nivel de cada recurso/instancia", "Un servidor DNS", "Una CDN"],
                correctAnswer: 1,
                explanation: "El Security Group es un firewall virtual que controla el tráfico permitido hacia y desde cada recurso de la VPC."
            },
            {
                type: "multiple-choice",
                question: "Al crear una VPC, lo primero que defines es:",
                options: ["El nombre de dominio", "Un rango de direcciones IP privadas (bloque CIDR)", "El certificado TLS", "El balanceador"],
                correctAnswer: 1,
                explanation: "Una VPC se define con un bloque CIDR de IPs privadas (p. ej. 10.0.0.0/16) que luego se divide en subredes."
            },
            {
                type: "input",
                question: "¿Qué siglas designan a la 'Nube Privada Virtual'?",
                correctAnswer: "VPC",
                explanation: "VPC (Virtual Private Cloud) es la red privada y aislada que defines dentro de un proveedor de nube."
            }
        ]
    },
    {
        id: 18,
        title: "Conectividad de Bases de Datos y Backend",
        description: "Reglas de red para aislar y proteger arquitecturas de backend",
        module: "Módulo 4: Arquitectura en la Nube y Redes Modernas",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "El patrón de tres capas",
                    text: `<p>Una aplicación moderna suele separarse en capas, cada una en su nivel de red:</p>
                    <ul>
                        <li><strong>Presentación (frontend):</strong> accesible desde Internet, en subred pública.</li>
                        <li><strong>Lógica (backend/API):</strong> procesa las peticiones; idealmente en subred privada.</li>
                        <li><strong>Datos (base de datos):</strong> lo más protegido, en subred privada, sin acceso externo.</li>
                    </ul>
                    <p>La idea: cuanto más sensible es la capa, <strong>más aislada</strong> debe estar del tráfico público.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "En una arquitectura de capas, la base de datos debería estar:",
                options: ["Expuesta a Internet para acceso rápido", "En la capa más aislada, sin acceso público directo", "En el mismo servidor que el frontend", "En una CDN"],
                correctAnswer: 1,
                explanation: "La base de datos es la capa más sensible: se ubica en la red privada, accesible solo desde el backend, nunca desde Internet."
            },
            {
                type: "theory",
                content: {
                    title: "Conectar backend y base de datos de forma segura",
                    text: `<p>Imagina un gestor de tareas: su <strong>backend</strong> (API) necesita hablar con una base de datos <strong>PostgreSQL</strong> (puerto <strong>5432</strong>) alojada en la nube.</p>
                    <p>La regla de oro es el <strong>mínimo privilegio</strong>: la base de datos solo debe aceptar conexiones <strong>desde el backend</strong>, y nada más.</p>
                    <p>Esto se logra con un <strong>Security Group</strong> en la base de datos que permita el puerto 5432 <strong>únicamente</strong> desde el Security Group del backend.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Cuál es el puerto por defecto de PostgreSQL?",
                options: ["3306", "5432", "1433", "27017"],
                correctAnswer: 1,
                explanation: "PostgreSQL escucha en el puerto 5432 (MySQL usa 3306, SQL Server 1433 y MongoDB 27017)."
            },
            {
                type: "multiple-choice",
                question: "La forma más segura de permitir que el backend acceda a la base de datos es:",
                options: ["Abrir el puerto 5432 a todo Internet (0.0.0.0/0)", "Permitir el puerto 5432 solo desde el Security Group del backend", "Desactivar el firewall", "Usar una IP pública en la base de datos"],
                correctAnswer: 1,
                explanation: "Por mínimo privilegio, la base de datos solo debe aceptar el puerto 5432 desde el origen del backend, no desde toda Internet."
            },
            {
                type: "theory",
                content: {
                    title: "Mínimo privilegio y defensa en profundidad",
                    text: `<p>Dos principios guían la seguridad de red en la nube:</p>
                    <ul>
                        <li><strong>Mínimo privilegio:</strong> abre solo los puertos imprescindibles y solo a los orígenes necesarios.</li>
                        <li><strong>Defensa en profundidad:</strong> varias capas de protección (subred privada + Security Group + credenciales + cifrado), de modo que si una falla, las otras siguen protegiendo.</li>
                    </ul>
                    <p>Exponer una base de datos a <code>0.0.0.0/0</code> es uno de los errores más graves y comunes.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "El principio de 'mínimo privilegio' aplicado a la red significa:",
                options: ["Abrir todos los puertos por si acaso", "Permitir solo los puertos y orígenes estrictamente necesarios", "Usar contraseñas cortas", "Desactivar los Security Groups"],
                correctAnswer: 1,
                explanation: "Mínimo privilegio = conceder solo el acceso imprescindible: los puertos y orígenes justos, nada más."
            },
            {
                type: "multiple-choice",
                question: "Tener subred privada + Security Group + credenciales + cifrado es un ejemplo de:",
                options: ["Punto único de fallo", "Defensa en profundidad", "Escalado vertical", "NAT estático"],
                correctAnswer: 1,
                explanation: "Apilar varias capas de seguridad independientes es 'defensa en profundidad': si una cede, las demás siguen protegiendo."
            },
            {
                type: "input",
                question: "¿En qué puerto escucha PostgreSQL por defecto? (solo el número)",
                correctAnswer: "5432",
                explanation: "PostgreSQL usa el puerto 5432 por defecto para aceptar conexiones."
            }
        ]
    },
    {
        id: 19,
        title: "Gateways y Enrutamiento Cloud",
        description: "Internet Gateways y NAT Gateways en entornos de nube",
        module: "Módulo 4: Arquitectura en la Nube y Redes Modernas",
        locked: true,
        exercises: [
            {
                type: "theory",
                content: {
                    title: "El Internet Gateway (IGW)",
                    text: `<p>El <strong>Internet Gateway (IGW)</strong> es el componente que conecta tu VPC con <strong>Internet</strong>. Sin él, la VPC está totalmente aislada del mundo exterior.</p>
                    <p>Permite tráfico <strong>bidireccional</strong>: que los recursos de las subredes públicas reciban conexiones desde Internet y respondan.</p>
                    <p>Una subred es 'pública' precisamente porque su tabla de rutas apunta a un IGW.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "¿Cuál es la función del Internet Gateway (IGW)?",
                options: ["Cifrar el tráfico", "Conectar la VPC con Internet (tráfico bidireccional)", "Asignar IPs internas", "Balancear carga"],
                correctAnswer: 1,
                explanation: "El IGW es la puerta entre la VPC e Internet; habilita el tráfico entrante y saliente de las subredes públicas."
            },
            {
                type: "theory",
                content: {
                    title: "El problema de las subredes privadas",
                    text: `<p>Los recursos en subredes <strong>privadas</strong> (como tu backend) a veces necesitan <strong>salir</strong> a Internet: descargar actualizaciones, llamar a una API externa, etc.</p>
                    <p>Pero no queremos que sean <strong>accesibles desde fuera</strong>. Necesitamos un acceso de salida que <strong>no permita</strong> la entrada de conexiones nuevas iniciadas desde Internet.</p>`
                }
            },
            {
                type: "theory",
                content: {
                    title: "El NAT Gateway",
                    text: `<p>La solución es el <strong>NAT Gateway</strong>: vive en una subred <strong>pública</strong> y permite que los recursos de las subredes <strong>privadas</strong> inicien conexiones <strong>salientes</strong> a Internet.</p>
                    <ul>
                        <li>El tráfico de salida se traduce (NAT) usando la IP del NAT Gateway.</li>
                        <li>Las respuestas de vuelta sí pasan (porque la conexión la inició el recurso interno).</li>
                        <li>Pero <strong>nadie de Internet puede iniciar</strong> una conexión hacia la subred privada.</li>
                    </ul>
                    <p>Es el equivalente en la nube al NAT/PAT de tu router doméstico.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "Un NAT Gateway permite que los recursos de subredes privadas:",
                options: ["Reciban conexiones entrantes de Internet", "Inicien conexiones SALIENTES a Internet sin ser accesibles desde fuera", "Se conviertan en públicos", "Eliminen el firewall"],
                correctAnswer: 1,
                explanation: "El NAT Gateway da salida a Internet a los recursos privados, pero impide que Internet inicie conexiones hacia ellos."
            },
            {
                type: "multiple-choice",
                question: "¿Dónde debe ubicarse el NAT Gateway para funcionar?",
                options: ["En una subred privada", "En una subred pública (con ruta al IGW)", "Fuera de la VPC", "En la base de datos"],
                correctAnswer: 1,
                explanation: "El NAT Gateway se coloca en una subred pública, ya que necesita su propia salida a Internet a través del Internet Gateway."
            },
            {
                type: "multiple-choice",
                question: "Diferencia clave entre Internet Gateway y NAT Gateway:",
                options: ["Son idénticos", "El IGW permite tráfico bidireccional; el NAT GW solo salida desde subredes privadas", "El NAT GW cifra y el IGW no", "El IGW es solo para IPv6"],
                correctAnswer: 1,
                explanation: "El IGW habilita entrada y salida (subredes públicas); el NAT Gateway solo permite salida de las subredes privadas, sin entrada."
            },
            {
                type: "theory",
                content: {
                    title: "Uniendo todo: la tabla de rutas",
                    text: `<p>El pegamento de todo esto es la <strong>tabla de rutas</strong> de cada subred:</p>
                    <ul>
                        <li><strong>Subred pública:</strong> ruta <code>0.0.0.0/0 → Internet Gateway</code>.</li>
                        <li><strong>Subred privada:</strong> ruta <code>0.0.0.0/0 → NAT Gateway</code>.</li>
                    </ul>
                    <p>Así, el mismo concepto de enrutamiento que viste en routers físicos gobierna también la red en la nube.</p>`
                }
            },
            {
                type: "multiple-choice",
                question: "En la tabla de rutas de una subred PRIVADA, ¿a dónde apunta la ruta por defecto (0.0.0.0/0) para tener salida?",
                options: ["Al Internet Gateway", "Al NAT Gateway", "A la base de datos", "A un Security Group"],
                correctAnswer: 1,
                explanation: "La subred privada enruta su 0.0.0.0/0 hacia el NAT Gateway para obtener salida a Internet sin exponerse."
            },
            {
                type: "input",
                question: "¿Qué componente (2 palabras) da SALIDA a Internet a las subredes privadas sin permitir entrada? (ej: NAT Gateway)",
                correctAnswer: "NAT Gateway",
                explanation: "El NAT Gateway permite conexiones salientes desde subredes privadas, bloqueando las entrantes iniciadas desde Internet."
            }
        ]
    }
];

// Exportar para Node (tests y generador de metadata). En el navegador, `lessons`
// queda como global porque el script se carga vía <script>.
if (typeof module !== 'undefined' && module.exports) {
    module.exports = lessons;
}
