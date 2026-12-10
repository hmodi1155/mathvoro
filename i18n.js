(() => {
  'use strict';
  const themeSource = document.currentScript && document.currentScript.src;
  if (themeSource && !document.querySelector('script[data-mv-theme]')) {
    const themeLoader = document.createElement('script');
    themeLoader.src = new URL('theme.js', themeSource).href;
    themeLoader.dataset.mvTheme = '1';
    document.head.appendChild(themeLoader);
  }

  // MathVoro Google Analytics 4
  if (!window.__mathvoroAnalyticsLoaded) {
    window.__mathvoroAnalyticsLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', 'G-RD1XVSEEF1');
    const gaScript = document.createElement('script');
    gaScript.async = true;
    gaScript.src = 'https://www.googletagmanager.com/gtag/js?id=G-RD1XVSEEF1';
    document.head.appendChild(gaScript);
  }

  const langs = ['en', 'es'];
  const dict = {
  "الدليل": [
    "Guide",
    "Guía"
  ],
  "الأسئلة الشائعة": [
    "Frequently asked questions",
    "Preguntas frecuentes"
  ],
  "من نحن": [
    "About",
    "Acerca de"
  ],
  "لغز رياضي جديد كل يوم": [
    "A new math puzzle every day",
    "Un nuevo reto matemático cada día"
  ],
  "فكّر. احسب. اكسر الشفرة.": [
    "Think. Calculate. Crack the cipher.",
    "Piensa. Calcula. Descifra el código."
  ],
  "ست خانات، ست محاولات، ومعادلة واحدة تنتظر أن تكتشفها.": [
    "Six tiles, six attempts, one equation to discover.",
    "Seis casillas, seis intentos y una ecuación por descubrir."
  ],
  "السلسلة": [
    "Streak",
    "Racha"
  ],
  "نسبة الفوز": [
    "Win rate",
    "Tasa de victorias"
  ],
  "اليومي": [
    "Daily",
    "Diario"
  ],
  "العباقرة": [
    "Genius",
    "Genios"
  ],
  "5 خانات": [
    "5 tiles",
    "5 casillas"
  ],
  "8 خانات": [
    "8 tiles",
    "8 casillas"
  ],
  "السريع": [
    "Quick",
    "Rápido"
  ],
  "60 ثانية": [
    "60 seconds",
    "60 segundos"
  ],
  "لعب حر": [
    "Free play",
    "Juego libre"
  ],
  "إرسال": [
    "Enter",
    "Enviar"
  ],
  "جولة جديدة": [
    "New round",
    "Nueva ronda"
  ],
  "نافس اللاعبين واجمع الانتصارات": [
    "Compete with players and collect wins",
    "Compite y consigue victorias"
  ],
  "تحديث": [
    "Refresh",
    "Actualizar"
  ],
  "اليوم": [
    "Today",
    "Hoy"
  ],
  "الأسبوع": [
    "Week",
    "Semana"
  ],
  "الإجمالي": [
    "All time",
    "Total"
  ],
  "ملف اللاعب": [
    "Player profile",
    "Perfil del jugador"
  ],
  "انتصاراتك على هذا الجهاز": [
    "Your wins on this device",
    "Tus victorias en este dispositivo"
  ],
  "تعديل الاسم": [
    "Edit name",
    "Editar nombre"
  ],
  "شارك النتيجة": [
    "Share result",
    "Compartir resultado"
  ],
  "تحدي صديق": [
    "Challenge a friend",
    "Retar a un amigo"
  ],
  "أحسنت! لقد كسرت الشفرة.": [
    "Excellent! You cracked the code.",
    "¡Muy bien! Descifraste el código."
  ],
  "محاولة رائعة!": [
    "Great effort!",
    "¡Buen intento!"
  ],
  "المعادلة الصحيحة هي": [
    "The correct equation is",
    "La ecuación correcta es"
  ],
  "المحاولات": [
    "Attempts",
    "Intentos"
  ],
  "الجولات": [
    "Games",
    "Partidas"
  ],
  "تمت مشاركة نتيجتك.": [
    "Your result was shared.",
    "Tu resultado se compartió."
  ],
  "انتهى التحدي السريع!": [
    "Quick challenge finished!",
    "¡Reto rápido terminado!"
  ],
  "ألغاز محلولة": [
    "Solved puzzles",
    "Acertijos resueltos"
  ],
  "ألغاز لم تُحل": [
    "Unsolved puzzles",
    "Acertijos sin resolver"
  ],
  "العب مرة أخرى": [
    "Play again",
    "Jugar de nuevo"
  ],
  "العودة لليومي": [
    "Back to daily",
    "Volver al diario"
  ],
  "انتهى الوقت": [
    "Time is up",
    "Se acabó el tiempo"
  ],
  "لا توجد نتائج مسجلة حتى الآن.": [
    "No results have been recorded yet.",
    "Todavía no hay resultados registrados."
  ],
  "لا توجد تحديات محلولة مسجلة حتى الآن.": [
    "No completed challenges recorded yet.",
    "Aún no hay retos completados."
  ],
  "أكثر اللاعبين حلًّا للتحديات": [
    "Top challenge solvers",
    "Los jugadores que más retos resuelven"
  ],
  "اللاعب": [
    "Player",
    "Jugador"
  ],
  "مساحة إعلانية": [
    "Ad space",
    "Espacio publicitario"
  ],
  "مساعدة": [
    "Help",
    "Ayuda"
  ],
  "إحصاءات": [
    "Statistics",
    "Estadísticas"
  ],
  "لاعب": [
    "Player",
    "Jugador"
  ],
  "رمز اللاعب:": [
    "Player ID:",
    "ID del jugador:"
  ],
  "سيظهر رمز اللاعب بعد تسجيل أول فوز": [
    "Your player ID appears after your first win",
    "Tu ID aparecerá después de tu primera victoria"
  ],
  "النقاط": [
    "Points",
    "Puntos"
  ],
  "الانتصارات": [
    "Wins",
    "Victorias"
  ],
  "متوسط المحاولات": [
    "Average attempts",
    "Intentos promedio"
  ],
  "متوسط الوقت": [
    "Average time",
    "Tiempo promedio"
  ],
  "انتهت مهلة الاتصال بعد 10 ثوانٍ": [
    "Connection timed out after 10 seconds",
    "La conexión agotó el tiempo tras 10 segundos"
  ],
  "لم تسجل اسمك بعد": [
    "You haven't registered a name yet",
    "Aún no has registrado un nombre"
  ],
  "مزامنة فوز اليوم": [
    "Sync today's win",
    "Sincronizar victoria de hoy"
  ],
  "تُحتسب الانتصارات عند حل اللغز اليومي أو لغز العباقرة، مرة واحدة لكل وضع في اليوم.": [
    "Wins count when you solve the Daily or Genius puzzle, once per mode each day.",
    "Las victorias cuentan al resolver el reto Diario o Genios, una vez por modo al día."
  ],
  "فكرة صغيرة. تمرين يومي. عقل أكثر يقظة.": [
    "A small idea. A daily workout. A sharper mind.",
    "Una pequeña idea. Un ejercicio diario. Una mente más despierta."
  ],
  "سياسة الخصوصية": [
    "Privacy policy",
    "Política de privacidad"
  ],
  "شروط الاستخدام": [
    "Terms of use",
    "Términos de uso"
  ],
  "اتصل بنا": [
    "Contact us",
    "Contáctanos"
  ],
  "موافق": [
    "Accept",
    "Aceptar"
  ],
  "نستخدم التخزين المحلي لحفظ تقدمك وتحسين التجربة.": [
    "We use local storage to save your progress and improve your experience.",
    "Usamos el almacenamiento local para guardar tu progreso y mejorar tu experiencia."
  ],
  "اعرف المزيد": [
    "Learn more",
    "Más información"
  ],
  "أكمل المعادلة: 5 خانات.": [
    "Complete the equation: 5 tiles.",
    "Completa la ecuación: 5 casillas."
  ],
  "أكمل المعادلة: 8 خانات.": [
    "Complete the equation: 8 tiles.",
    "Completa la ecuación: 8 casillas."
  ],
  "هذه ليست معادلة صحيحة. جرّب ترتيبًا آخر.": [
    "That is not a valid equation. Try another arrangement.",
    "Esa no es una ecuación válida. Prueba otro orden."
  ],
  "اكتب اسم اللاعب الجديد (من 2 إلى 20 حرفًا):": [
    "Enter the new player name (2–20 characters):",
    "Escribe el nuevo nombre del jugador (2–20 caracteres):"
  ],
  "الاسم يجب أن يكون حرفين على الأقل.": [
    "Name must be at least two characters.",
    "El nombre debe tener al menos dos caracteres."
  ],
  "اكتب البريد الإلكتروني لصديقك:": [
    "Enter your friend's email address:",
    "Escribe el correo electrónico de tu amigo:"
  ],
  "البريد الإلكتروني غير صحيح.": [
    "Invalid email address.",
    "Correo electrónico no válido."
  ],
  "الأخضر صحيح في مكانه، الكهرماني موجود بمكان آخر، والرمادي غير موجود.": [
    "Green is correct and in place, amber is elsewhere, and gray is absent.",
    "Verde está en su sitio, ámbar está en otro lugar y gris no aparece."
  ],
  "جارٍ تحميل منافسة التحديات...": [
    "Loading challenge race...",
    "Cargando retos..."
  ],
  "أحسنت! حصلت على 10 نقاط في هذا التحدي.": [
    "Well done! You earned 10 points in this challenge.",
    "¡Bien hecho! Has ganado 10 puntos en este reto."
  ],
  "قواعد اللعبة وطريقة اللعب": [
    "Game rules and how to play",
    "Reglas del juego y cómo jugar"
  ],
  "في MathVoro تحاول اكتشاف معادلة رياضية صحيحة خلال ست محاولات. كل خانة تمثّل رقمًا أو رمزًا، ويجب أن يطابق تخمينك طول الوضع المختار وأن يحتوي على علامة مساواة واحدة.": [
    "In MathVoro, discover a valid equation in six attempts. Each tile is a digit or symbol. Your guess must match the selected mode length and contain exactly one equals sign.",
    "En MathVoro, descubre una ecuación válida en seis intentos. Cada casilla representa un número o símbolo. Tu intento debe tener la longitud del modo elegido y exactamente un signo igual."
  ],
  "الأخضر": [
    "Green",
    "Verde"
  ],
  "الرمز صحيح وفي مكانه الصحيح.": [
    "The symbol is correct and in the right position.",
    "El símbolo es correcto y está en la posición adecuada."
  ],
  "الكهرماني": [
    "Amber",
    "Ámbar"
  ],
  "الرمز موجود، لكن في مكان مختلف.": [
    "The symbol is present, but in a different position.",
    "El símbolo está, pero en otra posición."
  ],
  "الرمز غير موجود في الشفرة.": [
    "The symbol is not in the solution.",
    "El símbolo no está en la solución."
  ],
  "استراتيجيات ذكية لحل اللغز بأقل محاولات": [
    "Smart strategies to solve the puzzle in fewer attempts",
    "Estrategias inteligentes para resolver el reto con menos intentos"
  ],
  "ابدأ بتخمين متوازن يختبر أرقامًا متنوعة وعلامة عملية مختلفة. راقب الألوان لا الكلمات فقط: استبعد الرموز الرمادية، وثبّت الخانات الخضراء، ثم حرّك الرموز الكهرمانية. تذكّر أن الضرب والقسمة يُحسبان قبل الجمع والطرح.": [
    "Start with a balanced guess using varied digits and an operation. Read the colors as clues: eliminate gray symbols, keep green tiles fixed, and move amber symbols. Remember that multiplication and division come before addition and subtraction.",
    "Empieza con un intento equilibrado que pruebe distintos números y una operación. Usa los colores como pistas: descarta los símbolos grises, conserva los verdes y mueve los ámbar. Recuerda que la multiplicación y la división van antes que la suma y la resta."
  ],
  "«أفضل تخمين ليس الأكثر تعقيدًا، بل الأكثر معلومات.»": [
    "“The best guess is not the most complex, but the most informative.”",
    "«La mejor apuesta no es la más compleja, sino la que aporta más información»."
  ],
  "فوائد ألغاز الرياضيات اليومية": [
    "Benefits of daily math puzzles",
    "Beneficios de los retos matemáticos diarios"
  ],
  "تمنحك الدقائق القليلة من الحساب الذهني تمرينًا خفيفًا للذاكرة العاملة والانتباه والمرونة المعرفية. ومع تكرار اللعب، تتطور قدرتك على تقدير النتائج واكتشاف الأنماط دون ورقة أو آلة حاسبة.": [
    "A few minutes of mental arithmetic gently exercise working memory, attention and cognitive flexibility. With practice, you can estimate results and spot patterns without paper or a calculator.",
    "Unos minutos de cálculo mental ejercitan la memoria de trabajo, la atención y la flexibilidad cognitiva. Con la práctica, mejorarás al estimar resultados y detectar patrones sin papel ni calculadora."
  ],
  "هل اللغز نفسه للجميع؟": [
    "Does everyone get the same puzzle?",
    "¿Todos reciben el mismo reto?"
  ],
  "نعم، اللغز اليومي موحّد وحتمي حسب التاريخ، بينما يتيح اللعب الحر جولات إضافية.": [
    "Yes. The daily puzzle is the same for everyone on a given date. Free Play offers additional rounds.",
    "Sí. El reto diario es igual para todos en una fecha determinada. El modo libre ofrece rondas adicionales."
  ],
  "هل يمكنني استخدام لوحة المفاتيح؟": [
    "Can I use my keyboard?",
    "¿Puedo usar el teclado?"
  ],
  "نعم. اكتب الأرقام والرموز مباشرة، واضغط Enter للإرسال وBackspace للحذف.": [
    "Yes. Type numbers and symbols directly. Press Enter to submit and Backspace to delete.",
    "Sí. Escribe números y símbolos directamente. Pulsa Enter para enviar y Retroceso para borrar."
  ],
  "لماذا رُفض تخميني؟": [
    "Why was my guess rejected?",
    "¿Por qué se rechazó mi intento?"
  ],
  "يجب أن يكون بطول الوضع، وأن يحتوي على مساواة واحدة، وأن تكون المعادلة صحيحة رياضيًا.": [
    "It must match the mode length, contain one equals sign and be mathematically valid.",
    "Debe tener la longitud del modo, un signo igual y ser matemáticamente válido."
  ],
  "هل تحفظون نتائجي؟": [
    "Do you save my results?",
    "¿Guardan mis resultados?"
  ],
  "هل اللعبة مجانية؟": [
    "Is the game free?",
    "¿El juego es gratis?"
  ],
  "نعم، MathVoro مجانية للعب على الهاتف والحاسوب.": [
    "Yes. MathVoro is free to play on phones and computers.",
    "Sí. MathVoro es gratis en teléfonos y ordenadores."
  ],
  "العودة للعبة": [
    "Back to game",
    "Volver al juego"
  ],
  "مهمتنا": [
    "Our mission",
    "Nuestra misión"
  ],
  "قيمنا": [
    "Our values",
    "Nuestros valores"
  ],
  "منصة تعليمية وترفيهية مستقلة تحوّل الحساب الذهني إلى عادة يومية ممتعة. نؤمن أن التعلّم لا يحتاج إلى شاشة مزدحمة؛ أحيانًا يكفي لغز صغير، وفضول كبير، ودقائق من التركيز.": [
    "MathVoro is an independent educational and entertainment platform that turns mental arithmetic into an enjoyable daily habit. Learning does not need a crowded screen; sometimes a small puzzle, curiosity and a few focused minutes are enough.",
    "MathVoro es una plataforma educativa y recreativa independiente que convierte el cálculo mental en un hábito diario divertido. Aprender no requiere una pantalla saturada; a veces bastan un pequeño reto, curiosidad y unos minutos de concentración."
  ],
  "نصمم ألغازًا مجانية وواضحة تساعد اللاعبين على ممارسة التفكير المنطقي واكتشاف الأنماط، مع تجربة عربية أصيلة ودعم كامل للإنجليزية.": [
    "We create free, clear puzzles that help players practice logical thinking and discover patterns, with an authentic Arabic experience and full English support.",
    "Creamos retos gratuitos y claros que ayudan a practicar el razonamiento lógico y descubrir patrones, con una experiencia árabe auténtica y compatibilidad completa con inglés."
  ],
  "البساطة، الخصوصية، وإتاحة المعرفة للجميع. لا نطلب إنشاء حساب، ونحفظ تقدمك محليًا على جهازك.": [
    "Simplicity, privacy and access to knowledge for everyone. No account is required, and your progress is saved locally on your device.",
    "Sencillez, privacidad y conocimiento para todos. No pedimos crear una cuenta y guardamos tu progreso localmente en tu dispositivo."
  ],
  "آخر تحديث: 3 ديسمبر 2026": [
    "Last updated: December 3, 2026",
    "Última actualización: 3 de diciembre de 2026"
  ],
  "المعلومات التي نحتفظ بها": [
    "Information we retain",
    "Información que conservamos"
  ],
  "لا يتطلب الموقع حسابًا ولا يجمع اسمك أو بريدك أو نتائجك على خادم. تُحفظ تفضيلات اللغة وإحصاءات اللعب في localStorage على جهازك ويمكن حذفها عبر إعدادات المتصفح.": [
    "The site does not require an account or collect your name, email or results on a server. Language preferences and game statistics are stored in localStorage on your device and can be deleted through your browser settings.",
    "El sitio no requiere una cuenta ni recopila tu nombre, correo o resultados en un servidor. Las preferencias de idioma y estadísticas se guardan en localStorage en tu dispositivo y puedes eliminarlas desde la configuración del navegador."
  ],
  "ملفات تعريف الارتباط والإعلانات": [
    "Cookies and advertising",
    "Cookies y publicidad"
  ],
  "قد نستخدم ملفات تعريف الارتباط الأساسية لحفظ تفضيلاتك. إذا عُرضت إعلانات من Google أو شركاء آخرين، فقد يستخدم مزودو الإعلانات ملفات تعريف ارتباط مثل Google DoubleClick DART لتقديم إعلانات ذات صلة وقياس الأداء وفق سياساتهم. يمكنك إدارة الإعلانات المخصصة عبر إعدادات إعلانات Google أو تعطيل ملفات الارتباط من متصفحك.": [
    "We may use essential cookies to save your preferences. If ads from Google or other partners are displayed, advertising providers may use cookies such as Google DoubleClick DART to show relevant ads and measure performance under their policies. You can manage personalized ads through Google Ads Settings or disable cookies in your browser.",
    "Podemos usar cookies esenciales para guardar tus preferencias. Si se muestran anuncios de Google u otros socios, los proveedores pueden usar cookies como Google DoubleClick DART para mostrar anuncios relevantes y medir el rendimiento según sus políticas. Puedes gestionar la publicidad personalizada en la configuración de anuncios de Google o desactivar las cookies en tu navegador."
  ],
  "حقوقك": [
    "Your rights",
    "Tus derechos"
  ],
  "يمكنك رفض ملفات الارتباط غير الأساسية، حذف بيانات localStorage، وطلب توضيح حول البيانات عبر صفحة اتصل بنا. لا نبيع بيانات شخصية ولا نشاركها لأغراض تسويقية مباشرة.": [
    "You can reject non-essential cookies, delete localStorage data and ask questions about data through the Contact page. We do not sell personal data or share it for direct marketing.",
    "Puedes rechazar cookies no esenciales, eliminar los datos de localStorage y consultar dudas sobre datos mediante la página de contacto. No vendemos datos personales ni los compartimos para marketing directo."
  ],
  "روابط خارجية": [
    "External links",
    "Enlaces externos"
  ],
  "قد يحتوي الموقع على روابط خارجية. نحن غير مسؤولين عن ممارسات الخصوصية في المواقع الأخرى.": [
    "The site may contain external links. We are not responsible for the privacy practices of other websites.",
    "El sitio puede contener enlaces externos. No somos responsables de las prácticas de privacidad de otros sitios."
  ],
  "باستخدام MathVoro، توافق على استخدام اللعبة لأغراض شخصية وتعليمية وترفيهية مشروعة. اللعبة مجانية وقد تتغير الألغاز أو الميزات لتحسين التجربة.": [
    "By using MathVoro, you agree to use the game for lawful personal, educational and entertainment purposes. The game is free, and puzzles or features may change to improve the experience.",
    "Al usar MathVoro, aceptas utilizar el juego con fines personales, educativos y recreativos legítimos. El juego es gratuito y los retos o funciones pueden cambiar para mejorar la experiencia."
  ],
  "الاستخدام المقبول": [
    "Acceptable use",
    "Uso aceptable"
  ],
  "لا يجوز تعطيل الموقع أو محاولة الوصول غير المصرح به إلى أنظمته أو استخدامه لنشر محتوى ضار. جميع عناصر العلامة والمحتوى مملوكة للمنصة أو مستخدمة بإذن.": [
    "You may not disrupt the site, attempt unauthorized access to its systems or use it to distribute harmful content. Brand and content elements belong to the platform or are used with permission.",
    "No puedes interrumpir el sitio, intentar acceder sin autorización a sus sistemas ni utilizarlo para difundir contenido dañino. Los elementos de marca y contenido pertenecen a la plataforma o se utilizan con permiso."
  ],
  "إخلاء المسؤولية": [
    "Disclaimer",
    "Exención de responsabilidad"
  ],
  "تُقدّم اللعبة كما هي دون ضمان توفر دائم أو خلو كامل من الأخطاء. الألغاز للترفيه والتدريب الذهني وليست بديلًا عن التعليم المتخصص.": [
    "The game is provided as is, without a guarantee of continuous availability or complete freedom from errors. Puzzles are for entertainment and mental practice, not a substitute for specialized education.",
    "El juego se ofrece tal cual, sin garantía de disponibilidad continua ni ausencia total de errores. Los retos son para entretenimiento y práctica mental, no sustituyen la educación especializada."
  ],
  "التعديلات": [
    "Changes",
    "Modificaciones"
  ],
  "قد نحدّث هذه الشروط عند الحاجة، ويُعد استمرارك في استخدام الموقع قبولًا للنسخة المحدثة.": [
    "We may update these terms when necessary. Continued use of the site means you accept the updated version.",
    "Podemos actualizar estos términos cuando sea necesario. Si sigues usando el sitio, aceptas la versión actualizada."
  ],
  "للاقتراحات أو الإبلاغ عن مشكلة، أرسل ملاحظتك عبر صفحة Issues في مستودع MathVoro على GitHub.": [
    "For suggestions or to report a problem, send your feedback through the Issues page in the MathVoro GitHub repository.",
    "Para sugerencias o informar de un problema, envía tus comentarios mediante la página Issues del repositorio de MathVoro en GitHub."
  ],
  "إرسال ملاحظة أو الإبلاغ عن مشكلة": [
    "Send feedback or report a problem",
    "Enviar comentario o informar de un problema"
  ],
  "الخصوصية": [
    "Privacy",
    "Privacidad"
  ],
  "الشروط": [
    "Terms",
    "Términos"
  ],
  "فكرة صغيرة. تمرين يومي.": [
    "A small idea. A daily workout.",
    "Una pequeña idea. Un ejercicio diario."
  ],
  "لعبة MathVoro": [
    "MathVoro game",
    "Juego MathVoro"
  ],
  "تم نسخ النتيجة بالمربعات الملونة. الصقها في رسالتك أو منشورك.": [
    "The colored result grid was copied. Paste it into your message or post.",
    "Se copió la cuadrícula de colores. Pégala en tu mensaje o publicación."
  ],
  "تم نسخ النتيجة بالمربعات الملونة.": [
    "The colored result grid was copied.",
    "Se copió la cuadrícula de colores."
  ],
  "تعذرت المشاركة أو عملية النسخ. حاول مرة أخرى.": [
    "Sharing or copying failed. Please try again.",
    "No se pudo compartir o copiar. Inténtalo de nuevo."
  ],
  "تحدي MathVoro": [
    "MathVoro challenge",
    "Reto MathVoro"
  ],
  "تعذر حفظ النسخة الاحتياطية": [
    "Could not save the backup",
    "No se pudo guardar la copia de seguridad"
  ],
  "تعذر فتح التخزين الاحتياطي": [
    "Could not open backup storage",
    "No se pudo abrir el almacenamiento de respaldo"
  ],
  "تعذر تسجيل الفوز:": [
    "Could not record the win:",
    "No se pudo registrar la victoria:"
  ],
  "لم نعثر على فوز يومي محفوظ لهذا اليوم على هذا المتصفح.": [
    "No saved daily win for today was found in this browser.",
    "No se encontró una victoria diaria guardada hoy en este navegador."
  ],
  "تعذر تحميل مكتبة الاتصال. حدّث الصفحة أو جرّب بعد قليل.": [
    "Could not load the connection library. Refresh or try again later.",
    "No se pudo cargar la biblioteca de conexión. Actualiza o inténtalo más tarde."
  ],
  "تعذر تحميل دالة الاتصال": [
    "Could not load the connection function",
    "No se pudo cargar la función de conexión"
  ],
  "تحقق من اتصال قاعدة البيانات": [
    "Check the database connection",
    "Comprueba la conexión a la base de datos"
  ],
  "خطأ غير معروف": [
    "Unknown error",
    "Error desconocido"
  ],
  "⚡ السريع": [
    "⚡ Quick",
    "⚡ Rápido"
  ],
  "الرمادي": [
    "Gray",
    "Gris"
  ],
  "01 / الدليل": [
    "01 / GUIDE",
    "01 / GUÍA"
  ],
  "02 / الاستراتيجية": [
    "02 / STRATEGY",
    "02 / ESTRATEGIA"
  ],
  "03 / الفائدة": [
    "03 / BENEFITS",
    "03 / BENEFICIOS"
  ],
  "كيف ألعب؟": [
    "How do I play?",
    "¿Cómo juego?"
  ],
  "خمّن معادلة صحيحة في ست محاولات.": [
    "Guess a valid equation in six attempts.",
    "Adivina una ecuación válida en seis intentos."
  ],
  "نعم، اللعبة مجانية بالكامل.": [
    "Yes, the game is completely free.",
    "Sí, el juego es completamente gratuito."
  ],
  "MathVoro منصة تعليمية وترفيهية مستقلة تحوّل الحساب الذهني إلى عادة يومية ممتعة. نؤمن أن التعلّم لا يحتاج إلى شاشة مزدحمة؛ أحيانًا يكفي لغز صغير، وفضول كبير، ودقائق من التركيز.": [
    "MathVoro is an independent educational and entertainment platform that turns mental arithmetic into an enjoyable daily habit. Learning does not need a crowded screen; sometimes a small puzzle, curiosity and a few focused minutes are enough.",
    "MathVoro es una plataforma educativa y recreativa independiente que convierte el cálculo mental en un hábito diario divertido. Aprender no requiere una pantalla saturada; a veces bastan un pequeño reto, curiosidad y unos minutos de concentración."
  ],
  "تعذر استعادة جلسة اللاعب الحالية. لم ننشئ حسابًا جديدًا حتى لا يتغير رمزك.": [
    "Could not restore the current player session. No new account was created, so your ID stays unchanged.",
    "No se pudo restaurar la sesión actual. No creamos una cuenta nueva para mantener tu ID."
  ],
  "بيانات جلسة اللاعب غير مكتملة. لم ننشئ حسابًا جديدًا حتى لا يتغير رمزك.": [
    "Player session data is incomplete. No new account was created, so your ID stays unchanged.",
    "Los datos de sesión están incompletos. No creamos una cuenta nueva para mantener tu ID."
  ],
  "تعذر استعادة جلسة اللاعب من النسخة الاحتياطية.": [
    "Could not restore the player session from backup.",
    "No se pudo restaurar la sesión del jugador desde la copia de seguridad."
  ],
  "تم تحديث اسم اللاعب بنجاح.": [
    "Player name updated successfully.",
    "El nombre del jugador se actualizó correctamente."
  ],
  "تعذر تحديث الاسم: ": [
    "Could not update name: ",
    "No se pudo actualizar el nombre: "
  ],
  "تعذر استرجاع ملف اللاعب: ": [
    "Could not retrieve player profile: ",
    "No se pudo recuperar el perfil del jugador: "
  ],
  "تعذر قراءة ملف اللاعب من قاعدة البيانات (HTTP ": [
    "Could not read player profile from database (HTTP ",
    "No se pudo leer el perfil del jugador de la base de datos (HTTP "
  ],
  "تعذر تسجيل الفوز: ": [
    "Could not record win: ",
    "No se pudo registrar la victoria: "
  ],
  "نتائج اليوم": [
    "Today's results",
    "Resultados de hoy"
  ],
  "النتائج الأسبوعية": [
    "Weekly results",
    "Resultados semanales"
  ],
  "النتائج الإجمالية": [
    "All-time results",
    "Resultados totales"
  ],
  "نقاط": [
    "points",
    "puntos"
  ],
  "أكمل المعادلة: ": [
    "Complete the equation: ",
    "Completa la ecuación: "
  ],
  "جارٍ تحميل ": [
    "Loading ",
    "Cargando "
  ],
  "حفظ الاسم: ": [
    "Saving name: ",
    "Guardando nombre: "
  ],
  "حفظ الفوز: ": [
    "Saving win: ",
    "Guardando victoria: "
  ],
  "مهلة": [
    "Timeout",
    "Tiempo agotado"
  ],
  "د": [
    "min",
    "min"
  ],
  "ث": [
    "sec",
    "s"
  ],
  "تقدمك ومهامك اليومية وسجل آخر جولاتك": [
    "Your progress, daily tasks, and recent rounds",
    "Tu progreso, tareas diarias y partidas recientes"
  ],
  "100 XP للمستوى التالي": [
    "100 XP to the next level",
    "100 XP para el siguiente nivel"
  ],
  "أنجز المهام لتحصل على نجوم مجانية": [
    "Complete tasks to earn free stars",
    "Completa tareas para ganar estrellas gratis"
  ],
  "سجل نتائجك الأخيرة على هذا الجهاز": [
    "Your latest results on this device",
    "Tus últimos resultados en este dispositivo"
  ],
  "مثال": [
    "Example",
    "Ejemplo"
  ],
  "المستوى التالي": [
    "Next level",
    "Siguiente nivel"
  ],
  "نقاط الخبرة": [
    "Experience points",
    "Puntos de experiencia"
  ],
  "رحلتك في MathVoro": [
    "Your MathVoro journey",
    "Tu recorrido en MathVoro"
  ],
  "أوجد الخطأ": [
    "Spot the Flaw",
    "Encuentra el error"
  ],
  "افحص المعادلة وحدد موضع الخطأ.": [
    "Inspect the equation and find the flawed part.",
    "Revisa la ecuación y encuentra el error."
  ],
  "المحاولات المتبقية": [
    "Attempts left",
    "Intentos restantes"
  ],
  "أفضل سلسلة": [
    "Best streak",
    "Mejor racha"
  ],
  "اختر الرمز أو العدد المشتبه فيه.": [
    "Select the digit or operator you suspect.",
    "Selecciona el número o signo sospechoso."
  ],
  "اختر التصحيح.": [
    "Choose the correction.",
    "Elige la corrección."
  ],
  "المعادلة صحيحة": [
    "Equation is correct",
    "La ecuación es correcta"
  ],
  "تحقق من الإجابة": [
    "Check answer",
    "Comprobar respuesta"
  ],
  "اختر خانة في المعادلة.": [
    "Select a tile in the equation.",
    "Selecciona una casilla de la ecuación."
  ],
  "اختر بديلًا للخانة المحددة.": [
    "Choose a replacement for the selected tile.",
    "Elige un reemplazo para la casilla seleccionada."
  ],
  "الإجابة غير مكتملة.": [
    "Your answer is incomplete.",
    "La respuesta está incompleta."
  ],
  "هذا الموضع ليس الخطأ. ابحث عن موضع آخر.": [
    "That is not the flawed spot. Check another part.",
    "Ese no es el lugar del error. Revisa otra parte."
  ],
  "هذا البديل لا يصحح المعادلة. حاول مرة أخرى.": [
    "That replacement does not fix the equation. Try again.",
    "Ese reemplazo no corrige la ecuación. Inténtalo de nuevo."
  ],
  "هناك خطأ في المعادلة؛ افحص الرموز والأعداد.": [
    "There is a flaw in the equation; check its symbols and numbers.",
    "Hay un error en la ecuación; revisa los signos y números."
  ],
  "أحسنت! اكتشفت الخطأ.": [
    "Great job! You found the flaw.",
    "¡Muy bien! Encontraste el error."
  ],
  "لا يوجد خطأ، إجابتك صحيحة.": [
    "There is no flaw. Correct!",
    "No hay ningún error. ¡Correcto!"
  ],
  "انتهت المحاولات.": [
    "No attempts left.",
    "No quedan intentos."
  ],
  "الحل الصحيح:": [
    "Correct equation:",
    "Ecuación correcta:"
  ],
  "الشرح:": [
    "Explanation:",
    "Explicación:"
  ],
  "يجب تنفيذ الضرب والقسمة قبل الجمع والطرح.": [
    "Multiply and divide before adding or subtracting.",
    "Multiplica y divide antes de sumar o restar."
  ],
  "رمز العملية المحدد هو سبب عدم تساوي الطرفين.": [
    "The selected operator is why the two sides do not match.",
    "El signo seleccionado hace que los dos lados no coincidan."
  ],
  "هذا العدد أو الناتج لا يحقق المساواة.": [
    "This number or result does not make the equation true.",
    "Este número o resultado no hace verdadera la igualdad."
  ],
  "الطرفان متساويان بعد تطبيق ترتيب العمليات.": [
    "Both sides are equal when evaluated using the correct order of operations.",
    "Ambos lados son iguales al aplicar el orden correcto de las operaciones."
  ],
  "وصلت إلى المستوى": [
    "You reached level",
    "Has alcanzado el nivel"
  ],
  "معادلة رياضية": [
    "Math equation",
    "Ecuación matemática"
  ],
  "العربية": [
    "Arabic",
    "Árabe"
  ],
  "أتحداك تحل نفس لغز MathVoro!": [
    "I challenge you to solve the same MathVoro puzzle!",
    "¡Te reto a resolver el mismo acertijo de MathVoro!"
  ],
  "افتح الرابط وابدأ اللعب:": [
    "Open the link and start playing:",
    "Abre el enlace y empieza a jugar:"
  ],
  "نجاح": [
    "Success",
    "¡Logrado!"
  ],
  "اكتملت الجولة": [
    "Round complete",
    "Ronda completada"
  ],
  "Copied!": [
    "Copied!",
    "¡Copiado!"
  ],
  "Share Result": [
    "Share Result",
    "Compartir resultado"
  ],
  "Copy failed. Please try again.": [
    "Copy failed. Please try again.",
    "No se pudo copiar. Inténtalo de nuevo."
  ],
  "Result copied to clipboard!": [
    "Result copied to clipboard!",
    "¡Resultado copiado al portapapeles!"
  ]
};

  function tr(s, l) {
    const lang = l === 'es' ? 'es' : 'en';
    const ix = lang === 'es' ? 1 : 0;
    const dynamic = [
      [/^حللت (\d+) ألغاز خلال 60 ثانية\.$/, {
        en: n => 'You solved ' + n + ' puzzles in 60 seconds.',
        es: n => 'Resolviste ' + n + ' acertijos en 60 segundos.'
      }],
      [/^المحاولة (\d+) من 6$/, {
        en: n => 'Attempt ' + n + ' of 6',
        es: n => 'Intento ' + n + ' de 6'
      }],
      [/^الوقت: (\d+) ث$/, {
        en: n => 'Time: ' + n + 's',
        es: n => 'Tiempo: ' + n + ' s'
      }],
      [/^أكمل المعادلة: (\d+) خانات\.$/, {
        en: n => 'Complete the equation: ' + n + ' tiles.',
        es: n => 'Completa la ecuación: ' + n + ' casillas.'
      }]
    ];
    for (const [re, translations] of dynamic) {
      const m = String(s).match(re);
      if (m && translations[lang]) return translations[lang](m[1]);
    }
    for (const [k, v] of Object.entries(dict)) {
      if (k.endsWith(' ') && String(s).startsWith(k)) return (v[ix] || k) + String(s).slice(k.length);
    }
    const entry = dict[s];
    return entry ? (entry[ix] || entry[0] || s) : s;
  }

  function translateNestedText(root, l) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      const p = n.parentElement;
      if (!p || p.children.length === 0 || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(p.tagName)) continue;
      if (n.__mvBase === undefined) n.__mvBase = n.nodeValue;
      const raw = n.__mvBase, trim = raw.trim();
      if (trim) {
        const translated = tr(trim, l);
        if (translated !== trim) n.nodeValue = raw.replace(trim, translated);
      }
    }
  }

  function apply(l) {
    const lang = l === 'es' ? 'es' : 'en';
    document.documentElement.lang = lang;
    document.documentElement.dir = 'ltr';
    document.querySelectorAll('body *').forEach(el => {
      if (el.children.length === 0) {
        if (!el.dataset.baseText) el.dataset.baseText = el.textContent;
        const raw = el.dataset.baseText, src = raw.trim();
        if (src) {
          const translated = tr(src, lang);
          if (translated !== src) el.textContent = raw.replace(src, translated);
        }
      }
      for (const a of ['placeholder', 'title', 'aria-label']) {
        if (el.hasAttribute(a)) {
          const k = 'data-mv-base-' + a;
          if (!el.hasAttribute(k)) el.setAttribute(k, el.getAttribute(a));
          const translated = tr(el.getAttribute(k), lang);
          if (translated !== el.getAttribute(k)) el.setAttribute(a, translated);
        }
      }
    });
    translateNestedText(document.body, lang);
    const dateEl = document.getElementById('modeDate');
    if (dateEl) {
      dateEl.textContent = new Intl.DateTimeFormat(lang, {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
      }).format(new Date());
    }
    const syncLanguageSelect = () => {
      document.querySelectorAll('#languageSelect,select.language-select').forEach(select => {
        select.value = lang;
        Array.from(select.options).forEach(option => {
          option.selected = option.value === lang;
          if (option.value === lang) option.setAttribute('selected', 'selected');
          else option.removeAttribute('selected');
        });
      });
    };
    window.mathvoroLanguage = lang;
    syncLanguageSelect();
    requestAnimationFrame(syncLanguageSelect);
    setTimeout(syncLanguageSelect, 0);
    try { localStorage.setItem('mathvoro_language', lang); } catch {}
    if (window.mathvoroRefreshLocalizedUI) window.mathvoroRefreshLocalizedUI();
  }

  const mo = new MutationObserver(rs => {
    const l = window.mathvoroLanguage || 'en';
    for (const r of rs) {
      for (const n of r.addedNodes) {
        if (n.nodeType === Node.TEXT_NODE) {
          const raw = n.nodeValue, src = raw.trim(), parent = n.parentElement;
          if (src && parent && parent.children.length > 0) {
            if (n.__mvBase === undefined) n.__mvBase = raw;
            const base = n.__mvBase, trim = base.trim(), translated = tr(trim, l);
            if (trim && translated !== trim) n.nodeValue = base.replace(trim, translated);
          } else if (src && parent) {
            const old = parent.dataset.baseText;
            if (!old || src !== tr(old, l)) parent.dataset.baseText = src;
            const base = parent.dataset.baseText, translated = tr(base, l);
            if (translated !== src) n.nodeValue = raw.replace(src, translated);
          }
        } else if (n.nodeType === Node.ELEMENT_NODE) {
          for (const e of [n, ...(n.querySelectorAll ? n.querySelectorAll('*') : [])]) {
            if (e.children.length === 0) {
              const src = e.textContent.trim();
              if (src) {
                if (!e.dataset.baseText) e.dataset.baseText = src;
                const translated = tr(e.dataset.baseText, l);
                if (translated !== src) e.textContent = translated;
              }
            }
          }
          translateNestedText(n, l);
        }
      }
    }
  });
  mo.observe(document.body, { childList: true, subtree: true });

  const getPageParts = () => {
    const parts = location.pathname.split('/').filter(Boolean);
    const repoIndex = parts.indexOf('mathvoro');
    return {
      base: repoIndex >= 0 ? parts.slice(0, repoIndex + 1) : [],
      page: repoIndex >= 0 ? parts.slice(repoIndex + 1) : parts.slice()
    };
  };
  const currentPathLang = () => {
    const { page } = getPageParts();
    return page[0] === 'es' ? 'es' : 'en';
  };
  const localizedUrl = locale => {
    const { base, page } = getPageParts();
    if (page[0] === 'es' || page[0] === 'en') page.shift();
    const directory = location.pathname.endsWith('/') || page.length === 0;
    const url = new URL(location.href);
    const folder = locale === 'es' ? 'es' : '';
    const joined = [...base, ...(folder ? [folder] : []), ...page].join('/');
    url.pathname = '/' + joined + (directory && joined ? '/' : '');
    return url;
  };

  const sel = document.getElementById('languageSelect');
  const saved = currentPathLang();
  window.mathvoroSetLanguage = apply;
  window.mathvoroTranslate = tr;
  apply(saved);

  if (sel) {
    sel.addEventListener('change', () => {
      const next = sel.value;
      if (!langs.includes(next)) return;
      const destination = localizedUrl(next);
      if (destination.pathname !== location.pathname) {
        try { localStorage.setItem('mathvoro_language', next); } catch {}
        location.assign(destination.href);
      } else {
        apply(next);
      }
    });
  }

  const forceLanguageSelect = () => {
    const current = currentPathLang();
    window.mathvoroLanguage = current;
    document.documentElement.lang = current;
    document.documentElement.dir = 'ltr';
    document.querySelectorAll('#languageSelect,select.language-select').forEach(select => {
      select.value = current;
    });
  };
  window.addEventListener('pageshow', () => {
    const current = currentPathLang();
    apply(current);
    forceLanguageSelect();
  });
  window.addEventListener('focus', forceLanguageSelect);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) forceLanguageSelect(); });
})();
