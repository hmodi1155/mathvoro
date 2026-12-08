(() => {
  'use strict';
  const themeSource = document.currentScript && document.currentScript.src;
  if (themeSource && !document.querySelector('script[data-mv-theme]')) {
    const themeLoader = document.createElement('script');
    themeLoader.src = new URL('theme.js', themeSource).href;
    themeLoader.dataset.mvTheme = '1';
    document.head.appendChild(themeLoader);
  }


  const GAME = document.body.dataset.game;
  const GAMES = ['number-puzzle', 'math-rush', 'number-merge', 'logic-master', 'math-memory'];
  if (!GAMES.includes(GAME)) return;

  const $ = (selector, root = document) => root.querySelector(selector);
  const stage = $('#gameStage');
  if (!stage) return;
  const feedback = $('#gameFeedback');
  const scoreEl = $('#gameScore');
  const bestEl = $('#gameBest');
  const levelEl = $('#gameLevel');
  const timerEl = $('#gameTimer');
  const soundBtn = $('#gameSound');
  const difficulty = $('#difficulty');
  const restartBtn = $('#restartGame');
  const copy = window.GAME_COPY || {};
  const STAGE_COUNT = 100;
  const SAVE_KEY = `mathvoro_game_progress_v2_${GAME}`;
  const BEST_KEY = `mathvoro_game_best_${GAME}`;
  const SOUND_KEY = 'mathvoro_game_sound';

  // GAME_COPY supplies the original labels; these supply every new game control
  // and hint in all twelve site locales. Numbers/formulas deliberately stay LTR.
  const UI = {
    en: {
      stage: 'Stage', stages: '100 stages', chooseStage: 'Choose a stage', completed: 'Completed',
      locked: 'Locked', current: 'Current', nextStage: 'Next stage', replay: 'Replay stage',
      retry: 'Try again', start: 'Start', cleared: 'Stage complete!', allDone: 'All 100 stages complete!',
      practice: 'Practice', practiceHint: 'Practice does not unlock stages.', mode: 'Mode',
      stageHint: 'Win to unlock the next stage. Progress is saved on this device.',
      rushHint: 'Get {goal} correct answers in {seconds} seconds. Start when you are ready.',
      rushProgress: 'Correct answers: {done} / {goal}', paused: 'Paused while this tab is hidden.',
      puzzleHint: 'Tap a tile next to the gap, swipe, or use arrow keys to put the numbers in order.',
      mergeHint: 'Merge equal tiles to reach {target}. Swipe the board or use the arrows.',
      memoryHint: 'Match every equation to its unique answer.',
      logicHint: 'Solve every number pattern. A wrong answer can be retried.',
      correctAnswer: 'Correct!', tryAgain: 'Not quite — try again.', timeUp: 'Time is up!',
      mergeOver: 'No moves left. Try this stage again.', rule: 'Rule', up: 'Up', down: 'Down',
      left: 'Left', right: 'Right', empty: 'Empty', soundUnavailable: 'Sound unavailable',
      score: 'Score', best: 'Best', time: 'Time', moves: 'Moves', target: 'Target',
      matches: 'Matches', attempts: 'Attempts', challenge: 'Challenge', choose: 'Choose the missing number',
      hiddenCard: 'Hidden card', tile: 'Tile', sound: 'Sound on', muted: 'Sound off',
      easy: 'Easy', medium: 'Medium', hard: 'Hard', practiceComplete: 'Practice complete!',
      practiceBest: 'Stage best', result: 'Result', returnStages: 'Return to stages',
      progressLabel: '{done} of 100 stages completed'
    },
    ar: {
      stage: 'المرحلة', stages: '100 مرحلة', chooseStage: 'اختر مرحلة', completed: 'مكتملة',
      locked: 'مقفلة', current: 'الحالية', nextStage: 'المرحلة التالية', replay: 'إعادة المرحلة',
      retry: 'حاول مجددًا', start: 'ابدأ', cleared: 'اكتملت المرحلة!', allDone: 'أكملت المراحل المئة!',
      practice: 'تدريب', practiceHint: 'التدريب لا يفتح مراحل جديدة.', mode: 'الوضع',
      stageHint: 'أكمل المرحلة لفتح التالية. يُحفظ تقدمك على هذا الجهاز.',
      rushHint: 'أجب عن {goal} أسئلة بشكل صحيح خلال {seconds} ثانية. ابدأ عندما تكون مستعدًا.',
      rushProgress: 'الإجابات الصحيحة: {done} / {goal}', paused: 'متوقف مؤقتًا أثناء إخفاء علامة التبويب.',
      puzzleHint: 'اضغط بلاطة بجانب الفراغ، أو اسحب، أو استخدم الأسهم لترتيب الأرقام.',
      mergeHint: 'ادمج البلاطات المتساوية للوصول إلى {target}. اسحب اللوحة أو استخدم الأسهم.',
      memoryHint: 'طابق كل عملية حسابية مع إجابتها الفريدة.', logicHint: 'أكمل كل الأنماط العددية. يمكنك إعادة محاولة الإجابة الخاطئة.',
      correctAnswer: 'صحيح!', tryAgain: 'ليست صحيحة — حاول مجددًا.', timeUp: 'انتهى الوقت!',
      mergeOver: 'لا توجد حركات أخرى. أعد محاولة المرحلة.', rule: 'القاعدة', up: 'أعلى', down: 'أسفل',
      left: 'يسار', right: 'يمين', empty: 'فارغ', soundUnavailable: 'الصوت غير متاح',
      practiceComplete: 'اكتمل التدريب!', practiceBest: 'أفضل نتيجة للمرحلة', result: 'النتيجة',
      returnStages: 'العودة إلى المراحل', progressLabel: 'اكتملت {done} مرحلة من 100'
    },
    es: {
      stage: 'Etapa', stages: '100 etapas', chooseStage: 'Elegir etapa', completed: 'Completada',
      locked: 'Bloqueada', current: 'Actual', nextStage: 'Siguiente etapa', replay: 'Repetir etapa',
      retry: 'Reintentar', start: 'Comenzar', cleared: '¡Etapa completada!', allDone: '¡Las 100 etapas completadas!',
      practice: 'Práctica', practiceHint: 'La práctica no desbloquea etapas.', mode: 'Modo',
      stageHint: 'Gana para desbloquear la siguiente etapa. El progreso se guarda en este dispositivo.',
      rushHint: 'Consigue {goal} respuestas correctas en {seconds} segundos. Empieza cuando estés listo.',
      rushProgress: 'Respuestas correctas: {done} / {goal}', paused: 'En pausa mientras esta pestaña está oculta.',
      puzzleHint: 'Toca una ficha junto al hueco, desliza o usa las flechas para ordenar los números.',
      mergeHint: 'Combina fichas iguales hasta llegar a {target}. Desliza el tablero o usa las flechas.',
      memoryHint: 'Empareja cada operación con su respuesta única.', logicHint: 'Resuelve todos los patrones. Puedes reintentar las respuestas incorrectas.',
      correctAnswer: '¡Correcto!', tryAgain: 'No es correcto. Inténtalo de nuevo.', timeUp: '¡Se acabó el tiempo!',
      mergeOver: 'Sin movimientos. Reintenta esta etapa.', rule: 'Regla', up: 'Arriba', down: 'Abajo',
      left: 'Izquierda', right: 'Derecha', empty: 'Vacío', soundUnavailable: 'Sonido no disponible',
      practiceComplete: '¡Práctica completada!', practiceBest: 'Mejor de la etapa', result: 'Resultado',
      returnStages: 'Volver a las etapas', progressLabel: '{done} de 100 etapas completadas'
    },
    fr: {
      stage: 'Étape', stages: '100 étapes', chooseStage: 'Choisir une étape', completed: 'Terminée',
      locked: 'Verrouillée', current: 'Actuelle', nextStage: 'Étape suivante', replay: 'Rejouer',
      retry: 'Réessayer', start: 'Commencer', cleared: 'Étape terminée !', allDone: 'Les 100 étapes sont terminées !',
      practice: 'Entraînement', practiceHint: 'L’entraînement ne débloque pas d’étapes.', mode: 'Mode',
      stageHint: 'Gagnez pour débloquer l’étape suivante. La progression est enregistrée sur cet appareil.',
      rushHint: 'Donnez {goal} bonnes réponses en {seconds} secondes. Commencez quand vous êtes prêt.',
      rushProgress: 'Bonnes réponses : {done} / {goal}', paused: 'En pause lorsque cet onglet est masqué.',
      puzzleHint: 'Touchez une tuile voisine du vide, balayez ou utilisez les flèches pour ranger les nombres.',
      mergeHint: 'Fusionnez les tuiles identiques pour atteindre {target}. Balayez le plateau ou utilisez les flèches.',
      memoryHint: 'Associez chaque opération à sa réponse unique.', logicHint: 'Résolvez tous les motifs. Vous pouvez réessayer après une erreur.',
      correctAnswer: 'Correct !', tryAgain: 'Pas tout à fait — réessayez.', timeUp: 'Temps écoulé !',
      mergeOver: 'Plus de mouvements. Réessayez cette étape.', rule: 'Règle', up: 'Haut', down: 'Bas',
      left: 'Gauche', right: 'Droite', empty: 'Vide', soundUnavailable: 'Son indisponible',
      practiceComplete: 'Entraînement terminé !', practiceBest: 'Record de l’étape', result: 'Résultat',
      returnStages: 'Retour aux étapes', progressLabel: '{done} étapes terminées sur 100'
    },
    de: {
      stage: 'Stufe', stages: '100 Stufen', chooseStage: 'Stufe wählen', completed: 'Abgeschlossen',
      locked: 'Gesperrt', current: 'Aktuell', nextStage: 'Nächste Stufe', replay: 'Stufe wiederholen',
      retry: 'Erneut versuchen', start: 'Starten', cleared: 'Stufe geschafft!', allDone: 'Alle 100 Stufen geschafft!',
      practice: 'Übung', practiceHint: 'Übungen schalten keine Stufen frei.', mode: 'Modus',
      stageHint: 'Gewinne, um die nächste Stufe freizuschalten. Dein Fortschritt wird auf diesem Gerät gespeichert.',
      rushHint: 'Gib {goal} richtige Antworten in {seconds} Sekunden. Starte, wenn du bereit bist.',
      rushProgress: 'Richtige Antworten: {done} / {goal}', paused: 'Pausiert, solange dieser Tab ausgeblendet ist.',
      puzzleHint: 'Tippe auf einen Stein neben der Lücke, wische oder nutze die Pfeiltasten, um die Zahlen zu ordnen.',
      mergeHint: 'Verbinde gleiche Steine bis {target}. Wische auf dem Feld oder nutze die Pfeile.',
      memoryHint: 'Ordne jeder Rechnung ihre eindeutige Antwort zu.', logicHint: 'Löse alle Zahlenmuster. Falsche Antworten kannst du erneut versuchen.',
      correctAnswer: 'Richtig!', tryAgain: 'Nicht ganz — versuche es erneut.', timeUp: 'Die Zeit ist um!',
      mergeOver: 'Keine Züge mehr. Versuche diese Stufe erneut.', rule: 'Regel', up: 'Oben', down: 'Unten',
      left: 'Links', right: 'Rechts', empty: 'Leer', soundUnavailable: 'Ton nicht verfügbar',
      practiceComplete: 'Übung abgeschlossen!', practiceBest: 'Stufenrekord', result: 'Ergebnis',
      returnStages: 'Zurück zu den Stufen', progressLabel: '{done} von 100 Stufen abgeschlossen'
    },
    'pt-BR': {
      stage: 'Fase', stages: '100 fases', chooseStage: 'Escolher fase', completed: 'Concluída',
      locked: 'Bloqueada', current: 'Atual', nextStage: 'Próxima fase', replay: 'Repetir fase',
      retry: 'Tentar novamente', start: 'Começar', cleared: 'Fase concluída!', allDone: 'Todas as 100 fases concluídas!',
      practice: 'Treino', practiceHint: 'O treino não desbloqueia fases.', mode: 'Modo',
      stageHint: 'Vença para desbloquear a próxima fase. O progresso é salvo neste dispositivo.',
      rushHint: 'Acerte {goal} respostas em {seconds} segundos. Comece quando estiver pronto.',
      rushProgress: 'Respostas corretas: {done} / {goal}', paused: 'Pausado enquanto esta aba estiver oculta.',
      puzzleHint: 'Toque em uma peça ao lado do espaço, deslize ou use as setas para ordenar os números.',
      mergeHint: 'Junte peças iguais até chegar a {target}. Deslize no tabuleiro ou use as setas.',
      memoryHint: 'Combine cada operação com sua resposta única.', logicHint: 'Resolva todos os padrões. Você pode tentar novamente após um erro.',
      correctAnswer: 'Correto!', tryAgain: 'Ainda não — tente novamente.', timeUp: 'O tempo acabou!',
      mergeOver: 'Sem movimentos. Tente esta fase novamente.', rule: 'Regra', up: 'Cima', down: 'Baixo',
      left: 'Esquerda', right: 'Direita', empty: 'Vazio', soundUnavailable: 'Som indisponível',
      practiceComplete: 'Treino concluído!', practiceBest: 'Recorde da fase', result: 'Resultado',
      returnStages: 'Voltar às fases', progressLabel: '{done} de 100 fases concluídas'
    },
    tr: {
      stage: 'Aşama', stages: '100 aşama', chooseStage: 'Aşama seç', completed: 'Tamamlandı',
      locked: 'Kilitli', current: 'Geçerli', nextStage: 'Sonraki aşama', replay: 'Aşamayı tekrarla',
      retry: 'Tekrar dene', start: 'Başla', cleared: 'Aşama tamamlandı!', allDone: '100 aşamanın tümü tamamlandı!',
      practice: 'Alıştırma', practiceHint: 'Alıştırma yeni aşamaların kilidini açmaz.', mode: 'Mod',
      stageHint: 'Sonraki aşamayı açmak için kazan. İlerlemen bu cihazda saklanır.',
      rushHint: '{seconds} saniyede {goal} doğru cevap ver. Hazır olduğunda başla.',
      rushProgress: 'Doğru cevaplar: {done} / {goal}', paused: 'Bu sekme gizliyken duraklatıldı.',
      puzzleHint: 'Sayıları sıralamak için boşluğun yanındaki taşa dokun, kaydır veya ok tuşlarını kullan.',
      mergeHint: '{target} hedefine ulaşmak için aynı taşları birleştir. Tahtada kaydır veya okları kullan.',
      memoryHint: 'Her işlemi benzersiz cevabıyla eşleştir.', logicHint: 'Tüm sayı örüntülerini çöz. Yanlış cevapları tekrar deneyebilirsin.',
      correctAnswer: 'Doğru!', tryAgain: 'Olmadı — tekrar dene.', timeUp: 'Süre doldu!',
      mergeOver: 'Hamle kalmadı. Bu aşamayı tekrar dene.', rule: 'Kural', up: 'Yukarı', down: 'Aşağı',
      left: 'Sol', right: 'Sağ', empty: 'Boş', soundUnavailable: 'Ses kullanılamıyor',
      practiceComplete: 'Alıştırma tamamlandı!', practiceBest: 'Aşama rekoru', result: 'Sonuç',
      returnStages: 'Aşamalara dön', progressLabel: '100 aşamanın {done} tanesi tamamlandı'
    },
    hi: {
      stage: 'चरण', stages: '100 चरण', chooseStage: 'चरण चुनें', completed: 'पूरा',
      locked: 'लॉक', current: 'वर्तमान', nextStage: 'अगला चरण', replay: 'चरण फिर खेलें',
      retry: 'फिर कोशिश करें', start: 'शुरू करें', cleared: 'चरण पूरा!', allDone: 'सभी 100 चरण पूरे!',
      practice: 'अभ्यास', practiceHint: 'अभ्यास से नए चरण नहीं खुलते।', mode: 'मोड',
      stageHint: 'अगला चरण खोलने के लिए जीतें। प्रगति इस डिवाइस पर सेव होती है।',
      rushHint: '{seconds} सेकंड में {goal} सही उत्तर दें। तैयार होने पर शुरू करें।',
      rushProgress: 'सही उत्तर: {done} / {goal}', paused: 'यह टैब छिपा होने पर खेल रुका है।',
      puzzleHint: 'अंकों को क्रम में लगाने के लिए खाली जगह के पास की टाइल दबाएँ, स्वाइप करें या तीर कुंजियाँ दबाएँ।',
      mergeHint: '{target} तक पहुँचने के लिए समान टाइलें जोड़ें। बोर्ड पर स्वाइप करें या तीरों का उपयोग करें।',
      memoryHint: 'हर समीकरण को उसके अनूठे उत्तर से मिलाएँ।', logicHint: 'सभी संख्या पैटर्न हल करें। गलत उत्तर पर फिर कोशिश कर सकते हैं।',
      correctAnswer: 'सही!', tryAgain: 'सही नहीं — फिर कोशिश करें।', timeUp: 'समय समाप्त!',
      mergeOver: 'कोई चाल बाकी नहीं। चरण फिर खेलें।', rule: 'नियम', up: 'ऊपर', down: 'नीचे',
      left: 'बाएँ', right: 'दाएँ', empty: 'खाली', soundUnavailable: 'ध्वनि उपलब्ध नहीं',
      practiceComplete: 'अभ्यास पूरा!', practiceBest: 'चरण का सर्वश्रेष्ठ', result: 'परिणाम',
      returnStages: 'चरणों पर लौटें', progressLabel: '100 में से {done} चरण पूरे'
    },
    id: {
      stage: 'Tahap', stages: '100 tahap', chooseStage: 'Pilih tahap', completed: 'Selesai',
      locked: 'Terkunci', current: 'Saat ini', nextStage: 'Tahap berikutnya', replay: 'Ulangi tahap',
      retry: 'Coba lagi', start: 'Mulai', cleared: 'Tahap selesai!', allDone: 'Semua 100 tahap selesai!',
      practice: 'Latihan', practiceHint: 'Latihan tidak membuka tahap baru.', mode: 'Mode',
      stageHint: 'Menang untuk membuka tahap berikutnya. Kemajuan disimpan di perangkat ini.',
      rushHint: 'Jawab {goal} soal dengan benar dalam {seconds} detik. Mulai saat siap.',
      rushProgress: 'Jawaban benar: {done} / {goal}', paused: 'Dijeda saat tab ini tersembunyi.',
      puzzleHint: 'Ketuk ubin di sebelah ruang kosong, geser, atau gunakan tombol panah untuk mengurutkan angka.',
      mergeHint: 'Gabungkan ubin yang sama hingga {target}. Geser papan atau gunakan panah.',
      memoryHint: 'Cocokkan setiap persamaan dengan jawaban uniknya.', logicHint: 'Selesaikan semua pola angka. Jawaban salah dapat dicoba lagi.',
      correctAnswer: 'Benar!', tryAgain: 'Belum tepat — coba lagi.', timeUp: 'Waktu habis!',
      mergeOver: 'Tidak ada langkah lagi. Coba tahap ini lagi.', rule: 'Aturan', up: 'Atas', down: 'Bawah',
      left: 'Kiri', right: 'Kanan', empty: 'Kosong', soundUnavailable: 'Suara tidak tersedia',
      practiceComplete: 'Latihan selesai!', practiceBest: 'Rekor tahap', result: 'Hasil',
      returnStages: 'Kembali ke tahap', progressLabel: '{done} dari 100 tahap selesai'
    },
    ja: {
      stage: 'ステージ', stages: '100ステージ', chooseStage: 'ステージを選ぶ', completed: 'クリア済み',
      locked: 'ロック中', current: '現在', nextStage: '次のステージ', replay: 'もう一度遊ぶ',
      retry: '再挑戦', start: 'スタート', cleared: 'ステージクリア！', allDone: '全100ステージクリア！',
      practice: '練習', practiceHint: '練習ではステージは解放されません。', mode: 'モード',
      stageHint: 'クリアして次のステージを解放しましょう。進み具合はこの端末に保存されます。',
      rushHint: '{seconds}秒以内に{goal}問正解しましょう。準備ができたらスタート。',
      rushProgress: '正解数：{done} / {goal}', paused: 'このタブが非表示の間は一時停止します。',
      puzzleHint: '空白の隣のタイルをタップ、スワイプ、または矢印キーで動かして数字を順番に並べましょう。',
      mergeHint: '同じ数字を合体させて{target}を目指しましょう。盤面をスワイプするか矢印を使います。',
      memoryHint: '各計算式と対応する答えを合わせましょう。答えの重複はありません。', logicHint: 'すべての数列を解きましょう。間違えても再挑戦できます。',
      correctAnswer: '正解！', tryAgain: 'もう一度考えてみましょう。', timeUp: '時間切れ！',
      mergeOver: '動かせなくなりました。このステージに再挑戦しましょう。', rule: '規則', up: '上', down: '下',
      left: '左', right: '右', empty: '空白', soundUnavailable: '音声は利用できません',
      practiceComplete: '練習完了！', practiceBest: 'ステージ最高得点', result: '結果',
      returnStages: 'ステージに戻る', progressLabel: '100ステージ中{done}クリア'
    },
    ko: {
      stage: '스테이지', stages: '100개 스테이지', chooseStage: '스테이지 선택', completed: '완료',
      locked: '잠김', current: '현재', nextStage: '다음 스테이지', replay: '다시 플레이',
      retry: '재도전', start: '시작', cleared: '스테이지 완료!', allDone: '100개 스테이지 모두 완료!',
      practice: '연습', practiceHint: '연습으로는 스테이지가 열리지 않습니다.', mode: '모드',
      stageHint: '승리하면 다음 스테이지가 열립니다. 진행 상황은 이 기기에 저장됩니다.',
      rushHint: '{seconds}초 안에 {goal}문제를 맞히세요. 준비되면 시작하세요.',
      rushProgress: '정답: {done} / {goal}', paused: '이 탭이 숨겨져 있는 동안 일시 정지됩니다.',
      puzzleHint: '빈칸 옆 타일을 누르거나 스와이프 또는 방향키로 숫자를 순서대로 놓으세요.',
      mergeHint: '같은 타일을 합쳐 {target}을 만드세요. 보드를 스와이프하거나 화살표를 누르세요.',
      memoryHint: '각 수식과 중복 없는 정답을 짝지으세요.', logicHint: '모든 숫자 패턴을 푸세요. 틀리면 다시 도전할 수 있습니다.',
      correctAnswer: '정답!', tryAgain: '다시 생각해 보세요.', timeUp: '시간 종료!',
      mergeOver: '더 이상 움직일 수 없습니다. 다시 도전하세요.', rule: '규칙', up: '위', down: '아래',
      left: '왼쪽', right: '오른쪽', empty: '빈칸', soundUnavailable: '소리를 사용할 수 없습니다',
      practiceComplete: '연습 완료!', practiceBest: '스테이지 최고 점수', result: '결과',
      returnStages: '스테이지로 돌아가기', progressLabel: '100개 중 {done}개 스테이지 완료'
    },
    'zh-CN': {
      stage: '关卡', stages: '100个关卡', chooseStage: '选择关卡', completed: '已完成',
      locked: '未解锁', current: '当前', nextStage: '下一关', replay: '重玩本关',
      retry: '再试一次', start: '开始', cleared: '闯关成功！', allDone: '100个关卡全部完成！',
      practice: '练习', practiceHint: '练习不会解锁关卡。', mode: '模式',
      stageHint: '获胜即可解锁下一关。进度保存在此设备上。',
      rushHint: '在{seconds}秒内答对{goal}题。准备好后再开始。',
      rushProgress: '答对题数：{done} / {goal}', paused: '此标签页隐藏时游戏暂停。',
      puzzleHint: '点击空格旁的数字块、滑动或使用方向键，将数字按顺序排列。',
      mergeHint: '合并相同数字，达到{target}。在棋盘上滑动或使用方向按钮。',
      memoryHint: '将每个算式与其唯一的答案配对。', logicHint: '解开所有数字规律。答错后可以重试。',
      correctAnswer: '正确！', tryAgain: '还不对，再试一次。', timeUp: '时间到！',
      mergeOver: '无法继续移动，请重试本关。', rule: '规律', up: '上', down: '下',
      left: '左', right: '右', empty: '空格', soundUnavailable: '声音不可用',
      practiceComplete: '练习完成！', practiceBest: '本关最高分', result: '结果',
      returnStages: '返回关卡', progressLabel: '已完成100关中的{done}关'
    }
  };
  // Original labels are localized here too, so a partial GAME_COPY never
  // silently changes gameplay controls back to English.
  const baseKeys = ['score', 'best', 'time', 'moves', 'target', 'matches', 'attempts', 'challenge', 'choose', 'hiddenCard', 'tile', 'sound', 'muted', 'easy', 'medium', 'hard', 'equation', 'answer'];
  const baseLabels = {
    en: ['Score', 'Best', 'Time', 'Moves', 'Target', 'Matches', 'Attempts', 'Challenge', 'Choose the missing number', 'Hidden card', 'Tile', 'Sound on', 'Sound off', 'Easy', 'Medium', 'Hard', 'Equation', 'Answer'],
    ar: ['النقاط', 'الأفضل', 'الوقت', 'الحركات', 'الهدف', 'الأزواج', 'المحاولات', 'التحدي', 'اختر العدد المفقود', 'بطاقة مخفية', 'بلاطة', 'الصوت مفعّل', 'الصوت مكتوم', 'سهل', 'متوسط', 'صعب', 'العملية', 'الإجابة'],
    es: ['Puntuación', 'Récord', 'Tiempo', 'Movimientos', 'Objetivo', 'Parejas', 'Intentos', 'Reto', 'Elige el número que falta', 'Carta oculta', 'Ficha', 'Sonido activado', 'Sonido desactivado', 'Fácil', 'Medio', 'Difícil', 'Operación', 'Respuesta'],
    fr: ['Score', 'Record', 'Temps', 'Coups', 'Objectif', 'Paires', 'Essais', 'Défi', 'Choisissez le nombre manquant', 'Carte cachée', 'Tuile', 'Son activé', 'Son désactivé', 'Facile', 'Moyen', 'Difficile', 'Opération', 'Réponse'],
    de: ['Punkte', 'Rekord', 'Zeit', 'Züge', 'Ziel', 'Paare', 'Versuche', 'Aufgabe', 'Wähle die fehlende Zahl', 'Verdeckte Karte', 'Stein', 'Ton an', 'Ton aus', 'Leicht', 'Mittel', 'Schwer', 'Rechnung', 'Antwort'],
    'pt-BR': ['Pontos', 'Recorde', 'Tempo', 'Movimentos', 'Meta', 'Pares', 'Tentativas', 'Desafio', 'Escolha o número que falta', 'Carta oculta', 'Peça', 'Som ligado', 'Som desligado', 'Fácil', 'Médio', 'Difícil', 'Operação', 'Resposta'],
    tr: ['Puan', 'Rekor', 'Süre', 'Hamle', 'Hedef', 'Eşleşmeler', 'Denemeler', 'Görev', 'Eksik sayıyı seç', 'Gizli kart', 'Taş', 'Ses açık', 'Ses kapalı', 'Kolay', 'Orta', 'Zor', 'İşlem', 'Cevap'],
    hi: ['स्कोर', 'सर्वश्रेष्ठ', 'समय', 'चालें', 'लक्ष्य', 'जोड़े', 'प्रयास', 'चुनौती', 'लापता संख्या चुनें', 'छिपा कार्ड', 'टाइल', 'ध्वनि चालू', 'ध्वनि बंद', 'आसान', 'मध्यम', 'कठिन', 'समीकरण', 'उत्तर'],
    id: ['Skor', 'Rekor', 'Waktu', 'Langkah', 'Target', 'Pasangan', 'Percobaan', 'Tantangan', 'Pilih angka yang hilang', 'Kartu tersembunyi', 'Ubin', 'Suara aktif', 'Suara mati', 'Mudah', 'Sedang', 'Sulit', 'Persamaan', 'Jawaban'],
    ja: ['得点', '最高得点', '時間', '手数', '目標', 'ペア', '試行回数', '問題', '空欄の数字を選びましょう', '伏せたカード', 'タイル', '音声オン', '音声オフ', '初級', '中級', '上級', '計算式', '答え'],
    ko: ['점수', '최고 점수', '시간', '이동', '목표', '짝', '시도', '문제', '빠진 숫자를 고르세요', '숨겨진 카드', '타일', '소리 켜짐', '소리 꺼짐', '쉬움', '보통', '어려움', '수식', '정답'],
    'zh-CN': ['分数', '最高分', '时间', '步数', '目标', '配对', '尝试次数', '题目', '选择缺少的数字', '隐藏的卡片', '数字块', '声音开启', '声音关闭', '简单', '中等', '困难', '算式', '答案']
  };
  Object.entries(baseLabels).forEach(([language, labels]) => {
    baseKeys.forEach((key, i) => { UI[language][key] = labels[i]; });
  });
  const rawLocale = (document.documentElement.lang || 'en').toLowerCase();
  const locale = rawLocale.startsWith('pt') ? 'pt-BR' : rawLocale.startsWith('zh') ? 'zh-CN' : rawLocale.split('-')[0];
  function t(key, values = {}) {
    const text = copy[key] || (UI[locale] || UI.en)[key] || UI.en[key] || key;
    return String(text).replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ''));
  }
  function h(value) {
    return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  }
  function button(label, className = 'game-action', attributes = '') {
    return `<button type="button" class="${className}" ${attributes}>${h(label)}</button>`;
  }

  // Storage may be unavailable (private browsing, quota, embedded pages) or corrupt.
  function readStorage(key) {
    try { return window.localStorage.getItem(key); } catch (_) { return null; }
  }
  function writeStorage(key, value) {
    try { window.localStorage.setItem(key, value); } catch (_) { /* In-memory play still works. */ }
  }
  function integer(value, fallback = 0, max = 1000000000) {
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? Math.min(max, Math.floor(number)) : fallback;
  }
  function readProgress() {
    let saved;
    try { saved = JSON.parse(readStorage(SAVE_KEY) || 'null'); } catch (_) { saved = null; }
    if (!saved || typeof saved !== 'object' || saved.version !== 2) saved = {};
    return {
      version: 2,
      cleared: integer(saved.cleared, 0, STAGE_COUNT),
      best: Math.max(integer(saved.best), integer(readStorage(BEST_KEY))),
      stageBest: Array.from({ length: STAGE_COUNT }, (_, i) => integer(Array.isArray(saved.stageBest) ? saved.stageBest[i] : 0))
    };
  }
  let progress = readProgress();
  function persist() {
    // Merge rather than overwrite progress made in a second tab.
    const other = readProgress();
    progress.cleared = Math.max(progress.cleared, other.cleared);
    progress.best = Math.max(progress.best, other.best);
    progress.stageBest = progress.stageBest.map((value, i) => Math.max(value, other.stageBest[i]));
    writeStorage(SAVE_KEY, JSON.stringify(progress));
    writeStorage(BEST_KEY, String(progress.best));
  }
  const highestUnlocked = () => Math.min(STAGE_COUNT, progress.cleared + 1);

  // Every restart of a stage uses the same seed, including questions, cards and
  // merge tile spawns. Practice has a separate seed and never advances progress.
  function seededRandom(seed) {
    let value = seed >>> 0;
    return () => {
      value += 0x6D2B79F5;
      let x = value;
      x = Math.imul(x ^ (x >>> 15), x | 1);
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  function stageSeed(number, practice) {
    let seed = 2166136261;
    for (const char of `${GAME}:${number}:${practice || 'stage'}:v2`) {
      seed = Math.imul(seed ^ char.charCodeAt(0), 16777619);
    }
    return seed >>> 0;
  }
  function configFor(number) {
    return {
      size: number <= 30 ? 3 : 4,
      scramble: number <= 30 ? 4 + number : 22 + Math.floor((number - 31) * 1.2),
      rushGoal: 3 + Math.floor((number - 1) / 10),
      rushSeconds: 30 + (3 + Math.floor((number - 1) / 10)) * 5,
      mergeTarget: 2 ** (4 + Math.min(7, Math.floor((number - 1) / 13))),
      logicCount: 3 + Math.floor((number - 1) / 20),
      pairs: 4 + Math.floor((number - 1) / 20)
    };
  }
  let state = {};
  let stageNumber = highestUnlocked();
  let practice = null;
  let score = 0;
  let trackedRunStartedAt = null;
  let rng = seededRandom(1);
  let runToken = 0;
  let ticker = null;
  let lastTick = null;
  let paused = Boolean(document.hidden);
  let pointer = null;
  let suppressClickUntil = 0;
  const callbacks = new Set();
  function trackAnalyticsEvent(name, params = {}) {
    if (typeof window.gtag !== 'function') return;
    window.gtag('event', name, {
      game_name: GAME,
      level: stageNumber,
      difficulty: practice || 'standard',
      ...params
    });
  }
  function startTrackedRun() {
    if (trackedRunStartedAt !== null) return;
    trackedRunStartedAt = Date.now();
    trackAnalyticsEvent('game_start');
  }
  const rand = max => Math.floor(rng() * max);
  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = rand(i + 1);
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  // A single lifecycle owns every timeout, ticker and active sound. Delays use
  // active-tab time, so even an in-progress memory reveal pauses when hidden.
  function armCallback(task) {
    task.started = performance.now();
    task.handle = window.setTimeout(() => {
      callbacks.delete(task);
      if (task.token === runToken && !state.finished && !paused) task.fn();
    }, task.remaining);
  }
  function later(fn, milliseconds) {
    const task = { fn, remaining: milliseconds, token: runToken, handle: null, started: 0 };
    callbacks.add(task);
    if (!paused) armCallback(task);
  }
  function stopTicker() {
    if (ticker !== null) window.clearInterval(ticker);
    ticker = null;
    lastTick = null;
  }
  function releasePointer() {
    const old = pointer;
    pointer = null;
    if (old) {
      try { old.capture.releasePointerCapture(old.id); } catch (_) { /* Already released. */ }
    }
  }
  function stopRun() {
    runToken++;
    stopTicker();
    for (const task of callbacks) window.clearTimeout(task.handle);
    callbacks.clear();
    releasePointer();
    stopVoices();
  }
  function pauseTimers() {
    if (paused) return;
    if (state.running && !state.finished) tickRush();
    paused = true;
    stopTicker();
    const now = performance.now();
    for (const task of callbacks) {
      window.clearTimeout(task.handle);
      task.remaining = Math.max(0, task.remaining - (now - task.started));
      task.handle = null;
    }
    releasePointer();
    stopVoices();
    updatePauseNote();
  }
  function resumeTimers() {
    if (!paused || document.hidden) return;
    paused = false;
    for (const task of callbacks) armCallback(task);
    if (state.running && !state.finished) startTicker();
    updatePauseNote();
  }

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  let audio = null;
  let sound = readStorage(SOUND_KEY) !== '0' && Boolean(AudioContextClass);
  const voices = new Set();
  function unlockAudio() {
    if (!sound || !AudioContextClass || document.hidden) return;
    try {
      if (!audio) audio = new AudioContextClass();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
    } catch (_) { audio = null; }
  }
  function stopVoices() {
    for (const voice of voices) {
      try { voice.oscillator.stop(); } catch (_) { /* Already ended. */ }
      voice.oscillator.disconnect();
      voice.gain.disconnect();
    }
    voices.clear();
  }
  function tone(kind = 'move') {
    if (!sound || !audio || audio.state !== 'running' || document.hidden) return;
    try {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const voice = { oscillator, gain };
      const now = audio.currentTime;
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(kind === 'win' ? 740 : kind === 'wrong' ? 180 : kind === 'correct' ? 580 : 330, now);
      if (kind === 'win') oscillator.frequency.exponentialRampToValueAtTime(1100, now + 0.17);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      oscillator.connect(gain);
      gain.connect(audio.destination);
      voices.add(voice);
      oscillator.onended = () => {
        voices.delete(voice);
        oscillator.disconnect();
        gain.disconnect();
      };
      oscillator.start(now);
      oscillator.stop(now + 0.2);
    } catch (_) { /* Audio must never interrupt a game. */ }
  }
  function updateSound() {
    if (!soundBtn) return;
    soundBtn.textContent = AudioContextClass ? `${sound ? '◉' : '○'} ${t(sound ? 'sound' : 'muted')}` : t('soundUnavailable');
    soundBtn.setAttribute('aria-pressed', String(sound));
    soundBtn.disabled = !AudioContextClass;
  }

  function setFeedback(text = '', type = '') {
    if (!feedback) return;
    feedback.textContent = text;
    feedback.className = `game-feedback ${type}`;
  }
  function updateStats() {
    if (scoreEl) scoreEl.textContent = String(score);
    if (bestEl) bestEl.textContent = String(Math.max(progress.best, score));
    if (levelEl) levelEl.textContent = practice ? `${t('practice')} · ${t(practice)}` : `${t('stage')} ${stageNumber} / 100`;
    if (timerEl) timerEl.textContent = GAME === 'math-rush' && state.remaining != null ? `${Math.ceil(state.remaining / 1000)}s` : '—';
  }
  function rememberBest() {
    if (score > progress.best) {
      progress.best = score;
      persist();
    }
    updateStats();
  }
  const panel = document.createElement('section');
  panel.className = 'game-stage-panel';
  panel.setAttribute('aria-label', t('stages'));
  stage.before(panel);
  function renderPanel() {
    const open = Boolean($('details', panel)?.open);
    panel.innerHTML = `<div class="stage-panel-heading"><strong>${h(practice ? t('practice') : `${t('stage')} ${stageNumber} / 100`)}</strong><span>${h(t('progressLabel', { done: progress.cleared }))}</span></div>
      <progress class="stage-progress" max="100" value="${progress.cleared}" aria-label="${h(t('progressLabel', { done: progress.cleared }))}"></progress>
      <p class="stage-help">${h(t(practice ? 'practiceHint' : 'stageHint'))}</p>
      <details class="stage-picker" ${open ? 'open' : ''}><summary>${h(t('chooseStage'))}</summary><div class="stage-grid">${Array.from({ length: STAGE_COUNT }, (_, i) => {
        const n = i + 1;
        const locked = n > highestUnlocked();
        const complete = n <= progress.cleared;
        const current = !practice && n === stageNumber;
        const label = `${t('stage')} ${n} — ${t(locked ? 'locked' : complete ? 'completed' : 'current')}`;
        return button(`${n}${locked ? ' ·' : complete ? ' ✓' : ''}`, `stage-choice${current ? ' is-current' : ''}${complete ? ' is-complete' : ''}`, `data-stage="${n}" aria-label="${h(label)}" title="${h(label)}" ${locked ? 'disabled' : ''} ${current ? 'aria-current="step"' : ''}`);
      }).join('')}</div></details>
      <p class="game-pause-note" ${paused ? '' : 'hidden'}>${h(t('paused'))}</p>`;
  }
  function updatePauseNote() {
    const note = $('.game-pause-note', panel);
    if (note) note.hidden = !paused;
  }
  function paint(html) {
    stage.innerHTML = html;
    stage.dataset.finished = String(Boolean(state.finished));
  }
  function meta(items) {
    return `<div class="game-inline-meta">${items.map(([key, value]) => `<span>${h(t(key))}: <bdi><b>${h(value)}</b></bdi></span>`).join('')}</div>`;
  }
  function finish(won, message, finalScore = score) {
    if (state.finished) return;
    if (trackedRunStartedAt !== null) {
      trackAnalyticsEvent('game_complete', {
        result: won ? 'win' : 'loss',
        score: integer(finalScore),
        duration_seconds: Math.max(0, Math.round((Date.now() - trackedRunStartedAt) / 1000))
      });
      trackedRunStartedAt = null;
    }
    state.finished = true;
    state.running = false;
    state.resolving = false;
    // finalScore is a total, never an amount to add. Completion is idempotent.
    score = integer(finalScore);
    stopRun();
    if (won && !practice && stageNumber <= highestUnlocked()) {
      progress.cleared = Math.max(progress.cleared, stageNumber);
      progress.stageBest[stageNumber - 1] = Math.max(progress.stageBest[stageNumber - 1], score);
    }
    progress.best = Math.max(progress.best, score);
    persist();
    updateStats();
    renderPanel();
    setFeedback(message, won ? 'success' : 'error');
    stage.dataset.finished = 'true';
    stage.querySelectorAll('button').forEach(element => { element.disabled = true; });
    const title = won ? t(practice ? 'practiceComplete' : stageNumber === 100 ? 'allDone' : 'cleared') : message;
    const result = document.createElement('section');
    result.className = `game-result ${won ? 'is-win' : 'is-loss'}`;
    result.setAttribute('aria-label', t('result'));
    result.innerHTML = `<h2 tabindex="-1">${h(title)}</h2><p>${h(t('score'))}: <bdi><strong>${score}</strong></bdi>${!practice && won ? ` · ${h(t('practiceBest'))}: <bdi>${progress.stageBest[stageNumber - 1]}</bdi>` : ''}</p><div class="game-result-actions">${won && !practice && stageNumber < 100 ? button(t('nextStage'), 'game-action primary', 'data-action="next"') : ''}${button(t(won ? 'replay' : 'retry'), 'game-action', 'data-action="retry"')}${practice ? button(t('returnStages'), 'game-action ghost', 'data-action="stages"') : ''}</div>`;
    stage.append(result);
    $('h2', result)?.focus({ preventScroll: true });
    tone(won ? 'win' : 'wrong');
  }
  function start(number = stageNumber, practiceLevel = practice) {
    rememberBest();
    stopRun();
    practice = ['easy', 'medium', 'hard'].includes(practiceLevel) ? practiceLevel : null;
    stageNumber = practice ? ({ easy: 10, medium: 45, hard: 85 })[practice] : Math.max(1, Math.min(highestUnlocked(), integer(number, 1, 100)));
    rng = seededRandom(stageSeed(stageNumber, practice));
    score = 0;
    state = { config: configFor(stageNumber), finished: false, resolving: false, running: false, turn: 0 };
    suppressClickUntil = 0;
    if (difficulty) difficulty.value = practice || 'stages';
    setFeedback();
    renderPanel();
    ({ 'number-puzzle': numberPuzzle, 'math-rush': mathRush, 'number-merge': numberMerge, 'logic-master': logicMaster, 'math-memory': mathMemory })[GAME]();
    updateStats();
  }

  // Sliding puzzle: generate only by legal moves from the solved board. Avoid
  // immediate reversals and prefer unseen boards, then ensure a non-solved start.
  function numberPuzzle() {
    const { size, scramble } = state.config;
    const total = size * size;
    state.tiles = Array.from({ length: total }, (_, i) => (i + 1) % total);
    state.size = size;
    state.blank = total - 1;
    state.moves = 0;
    let previous = -1;
    const visited = new Set([state.tiles.join(',')]);
    for (let step = 0; step < scramble; step++) {
      const blank = state.blank;
      const r = Math.floor(blank / size);
      const c = blank % size;
      let neighbors = [r > 0 ? blank - size : -1, r < size - 1 ? blank + size : -1, c > 0 ? blank - 1 : -1, c < size - 1 ? blank + 1 : -1].filter(i => i >= 0 && i !== previous);
      const unseen = neighbors.filter(i => {
        const tiles = state.tiles.slice();
        [tiles[i], tiles[blank]] = [tiles[blank], tiles[i]];
        return !visited.has(tiles.join(','));
      });
      if (unseen.length) neighbors = unseen;
      const next = neighbors[rand(neighbors.length)];
      [state.tiles[blank], state.tiles[next]] = [state.tiles[next], state.tiles[blank]];
      previous = blank;
      state.blank = next;
      visited.add(state.tiles.join(','));
    }
    if (puzzleSolved()) {
      const next = state.blank - 1;
      [state.tiles[next], state.tiles[state.blank]] = [state.tiles[state.blank], state.tiles[next]];
      state.blank = next;
    }
    renderPuzzle();
    setFeedback(t('puzzleHint'));
  }
  function puzzleSolved() {
    return state.tiles.every((value, i) => value === (i + 1) % state.tiles.length);
  }
  function renderPuzzle(focusIndex = null) {
    paint(`<div class="puzzle-board" dir="ltr" tabindex="0" aria-label="${h(t('puzzleHint'))}" style="--puzzle-size:${state.size}">${state.tiles.map((tile, i) => tile ? button(tile, 'puzzle-tile', `data-index="${i}" aria-label="${h(t('tile'))} ${tile}"`) : `<span class="puzzle-tile empty" aria-label="${h(t('empty'))}"></span>`).join('')}</div>${meta([['moves', state.moves], ['target', `${state.size} × ${state.size}`]])}`);
    if (focusIndex !== null) ($(`[data-index="${focusIndex}"]`, stage) || $('.puzzle-board', stage))?.focus({ preventScroll: true });
  }
  function movePuzzle(index, restoreFocus = false) {
    if (state.finished || state.resolving || paused || !Number.isInteger(index) || index < 0 || index >= state.tiles.length) return;
    const blank = state.blank;
    const size = state.size;
    if (Math.abs(Math.floor(index / size) - Math.floor(blank / size)) + Math.abs(index % size - blank % size) !== 1) return;
    [state.tiles[index], state.tiles[blank]] = [state.tiles[blank], state.tiles[index]];
    state.blank = index;
    state.moves++;
    tone();
    renderPuzzle(restoreFocus ? blank : null);
    if (puzzleSolved()) finish(true, t('cleared'), Math.max(100, 700 + stageNumber * 10 - state.moves * 4));
  }
  function puzzleDirection(direction, restoreFocus = false) {
    const blank = state.blank;
    const size = state.size;
    const r = Math.floor(blank / size);
    const c = blank % size;
    const index = { left: c < size - 1 ? blank + 1 : -1, right: c > 0 ? blank - 1 : -1, up: r < size - 1 ? blank + size : -1, down: r > 0 ? blank - size : -1 }[direction];
    if (index !== undefined) movePuzzle(index, restoreFocus);
  }

  // Rush has a finite, visible correct-answer goal. No clock runs until Start.
  function makeQuestion() {
    const max = 6 + Math.floor(stageNumber * 0.6);
    const ops = stageNumber < 20 ? ['+', '−'] : stageNumber < 45 ? ['+', '−', '×'] : ['+', '−', '×', '÷'];
    const op = ops[rand(ops.length)];
    let a = 1 + rand(max);
    let b = 1 + rand(max);
    if (op === '−' && a < b) [a, b] = [b, a];
    if (op === '×') {
      const limit = 3 + Math.floor(stageNumber / 10);
      a = 2 + rand(limit);
      b = 2 + rand(limit);
    }
    if (op === '÷') {
      const divisor = 2 + rand(3 + Math.floor(stageNumber / 12));
      const answer = 2 + rand(4 + Math.floor(stageNumber / 8));
      return { text: `${divisor * answer} ÷ ${divisor}`, answer };
    }
    return { text: `${a} ${op} ${b}`, answer: op === '+' ? a + b : op === '−' ? a - b : a * b };
  }
  function answerChoices(answer) {
    const choices = new Set([answer]);
    const distance = Math.max(5, Math.min(20, Math.floor(Math.abs(answer) / 8)));
    while (choices.size < 4) choices.add(answer + rand(distance * 2 + 1) - distance);
    return shuffle([...choices]);
  }
  function mathRush() {
    state.remaining = state.config.rushSeconds * 1000;
    state.correct = 0;
    state.mistakes = 0;
    const heading = practice ? t('practice') : `${t('stage')} ${stageNumber}`;
    paint(`<div class="game-ready"><h2>${h(heading)}</h2><p>${h(t('rushHint', { goal: state.config.rushGoal, seconds: state.config.rushSeconds }))}</p>${button(t('start'), 'game-action primary game-start', 'data-action="start"')}</div>`);
    setFeedback(t('rushProgress', { done: 0, goal: state.config.rushGoal }));
  }
  function beginRush() {
    if (state.running || state.finished || paused) return;
    startTrackedRun();
    state.running = true;
    renderRushQuestion();
    startTicker();
    tone();
  }
  function startTicker() {
    stopTicker();
    lastTick = performance.now();
    ticker = window.setInterval(tickRush, 100);
  }
  function tickRush() {
    if (!state.running || state.finished || lastTick === null) return;
    const now = performance.now();
    state.remaining = Math.max(0, state.remaining - Math.max(0, now - lastTick));
    lastTick = now;
    updateStats();
    if (state.remaining <= 0) finish(false, t('timeUp'));
  }
  function renderRushQuestion() {
    if (!state.running || state.finished) return;
    state.question = makeQuestion();
    state.turn++;
    paint(`<div class="rush-clock">${h(t('rushProgress', { done: state.correct, goal: state.config.rushGoal }))}</div><div class="rush-equation" dir="ltr">${h(state.question.text)} <span>= ?</span></div><div class="answer-grid" dir="ltr">${answerChoices(state.question.answer).map(n => button(n, 'answer-btn', `data-answer="${n}" data-turn="${state.turn}"`)).join('')}</div>`);
    updateStats();
  }
  function answerRush(value, turn) {
    if (!state.running || state.finished || state.resolving || paused || turn !== state.turn) return;
    tickRush();
    if (state.finished) return;
    state.resolving = true;
    if (value === state.question.answer) {
      score += 100;
      state.correct++;
      setFeedback(t('correctAnswer'), 'success');
      tone('correct');
    } else {
      state.mistakes++;
      score = Math.max(0, score - 25);
      setFeedback(t('tryAgain'), 'error');
      tone('wrong');
    }
    updateStats();
    if (state.correct >= state.config.rushGoal) {
      finish(true, t('cleared'), score + Math.ceil(state.remaining / 1000) * 2);
      return;
    }
    stage.querySelectorAll('[data-answer]').forEach(element => { element.disabled = true; });
    later(() => {
      state.resolving = false;
      renderRushQuestion();
    }, 180);
  }

  // Merge: a pure line transform prevents no-op moves from adding score/tiles.
  function numberMerge() {
    state.target = state.config.mergeTarget;
    state.grid = Array(16).fill(0);
    state.moves = 0;
    addMergeTile();
    addMergeTile();
    renderMerge();
    setFeedback(t('mergeHint', { target: state.target }));
  }
  function addMergeTile() {
    const empty = state.grid.map((value, i) => value ? -1 : i).filter(i => i >= 0);
    if (!empty.length) return;
    state.grid[empty[rand(empty.length)]] = rng() < 0.96 - stageNumber * 0.0006 ? 2 : 4;
  }
  function slideLine(line) {
    const values = line.filter(Boolean);
    const result = [];
    let points = 0;
    for (let i = 0; i < values.length; i++) {
      if (values[i] === values[i + 1]) {
        const merged = values[i] * 2;
        result.push(merged);
        points += merged;
        i++;
      } else result.push(values[i]);
    }
    while (result.length < 4) result.push(0);
    return { line: result, points };
  }
  function moveMerge(direction, restoreFocus = false) {
    if (state.finished || state.resolving || paused || !['left', 'right', 'up', 'down'].includes(direction)) return;
    const grid = state.grid.slice();
    let gained = 0;
    for (let i = 0; i < 4; i++) {
      const horizontal = direction === 'left' || direction === 'right';
      const reverse = direction === 'right' || direction === 'down';
      let indices = Array.from({ length: 4 }, (_, j) => horizontal ? i * 4 + j : j * 4 + i);
      if (reverse) indices.reverse();
      const result = slideLine(indices.map(index => grid[index]));
      indices.forEach((index, j) => { grid[index] = result.line[j]; });
      gained += result.points;
    }
    if (grid.every((value, i) => value === state.grid[i])) return;
    state.grid = grid;
    state.moves++;
    score += gained;
    const won = grid.some(value => value >= state.target);
    if (!won) addMergeTile();
    tone(gained ? 'correct' : 'move');
    renderMerge(restoreFocus);
    if (won) finish(true, t('cleared'), score + state.target);
    else if (!canMerge()) finish(false, t('mergeOver'));
  }
  function canMerge() {
    return state.grid.some((value, i) => !value || (i % 4 < 3 && value === state.grid[i + 1]) || (i < 12 && value === state.grid[i + 4]));
  }
  function renderMerge(restoreFocus = false) {
    paint(`<div class="merge-board" dir="ltr" tabindex="0" aria-label="${h(t('mergeHint', { target: state.target }))}">${state.grid.map(value => `<div class="merge-cell value-${value}" aria-label="${h(value || t('empty'))}">${value || ''}</div>`).join('')}</div><div class="merge-controls" dir="ltr">${[['up', '↑'], ['left', '←'], ['down', '↓'], ['right', '→']].map(([direction, icon]) => button(icon, `direction-btn direction-${direction}`, `data-dir="${direction}" aria-label="${h(t(direction))}"`)).join('')}</div>${meta([['moves', state.moves], ['target', state.target]])}`);
    if (restoreFocus) $('.merge-board', stage)?.focus({ preventScroll: true });
    updateStats();
  }

  // A progressively larger set of generated pattern families replaces the old
  // six-question bank. Each stage has a deterministic sequence of challenges.
  function makeLogicQuestion(index) {
    const tier = Math.min(6, Math.floor((stageNumber - 1) / 15));
    const type = (index + rand(tier + 1)) % (tier + 1);
    const start = 1 + rand(3 + Math.floor(stageNumber / 8));
    const step = 1 + rand(2 + Math.floor(stageNumber / 12));
    let sequence = [];
    let rule = '';
    if (type === 0) {
      sequence = Array.from({ length: 6 }, (_, i) => start + i * step);
      rule = `+ ${step}`;
    } else if (type === 1) {
      let value = start;
      for (let i = 0; i < 6; i++) {
        sequence.push(value);
        value += step + i * 2;
      }
      rule = `+ ${step}, + ${step + 2}, + ${step + 4}, …`;
    } else if (type === 2) {
      const factor = 2 + rand(2);
      sequence = Array.from({ length: 6 }, (_, i) => start * factor ** i);
      rule = `× ${factor}`;
    } else if (type === 3) {
      const subtract = 1 + rand(Math.max(1, step));
      let value = start + subtract;
      for (let i = 0; i < 6; i++) {
        sequence.push(value);
        value += i % 2 === 0 ? step + 2 : -subtract;
      }
      rule = `+ ${step + 2}, − ${subtract}, + ${step + 2}, − ${subtract}, …`;
    } else if (type === 4) {
      const first = 1 + rand(6);
      sequence = Array.from({ length: 6 }, (_, i) => (first + i) ** 2 + step);
      rule = `n² + ${step}`;
    } else if (type === 5) {
      sequence = [start, start + step];
      while (sequence.length < 6) sequence.push(sequence[sequence.length - 1] + sequence[sequence.length - 2]);
      rule = 'a + b';
    } else {
      sequence = [start];
      while (sequence.length < 6) sequence.push(sequence[sequence.length - 1] * 2 + step);
      rule = `× 2, + ${step}`;
    }
    const answer = sequence.pop();
    return { text: `${sequence.join(' · ')} · ?`, answer, choices: answerChoices(answer), rule };
  }
  function logicMaster() {
    state.index = 0;
    state.mistakes = 0;
    state.questions = Array.from({ length: state.config.logicCount }, (_, i) => makeLogicQuestion(i));
    renderLogic();
    setFeedback(t('logicHint'));
  }
  function renderLogic() {
    if (state.finished) return;
    state.turn++;
    const question = state.questions[state.index];
    paint(`<div class="logic-progress">${h(t('challenge'))} <bdi>${state.index + 1} / ${state.questions.length}</bdi></div><div class="logic-sequence" dir="ltr">${h(question.text)}</div><p class="logic-prompt">${h(t('choose'))}</p><div class="answer-grid logic-options" dir="ltr">${question.choices.map(n => button(n, 'answer-btn', `data-answer="${n}" data-turn="${state.turn}"`)).join('')}</div>`);
    updateStats();
  }
  function answerLogic(value, turn) {
    if (state.finished || state.resolving || paused || turn !== state.turn) return;
    state.resolving = true;
    stage.querySelectorAll('[data-answer]').forEach(element => { element.disabled = true; });
    const question = state.questions[state.index];
    const correct = value === question.answer;
    if (correct) {
      score += 150;
      setFeedback(`${t('correctAnswer')} ${t('rule')}: \u2066${question.rule}\u2069`, 'success');
      tone('correct');
    } else {
      state.mistakes++;
      score = Math.max(0, score - 25);
      setFeedback(t('tryAgain'), 'error');
      tone('wrong');
    }
    updateStats();
    later(() => {
      if (correct) state.index++;
      state.resolving = false;
      if (state.index >= state.questions.length) finish(true, t('cleared'));
      else renderLogic();
    }, correct ? 500 : 750);
  }

  // Result values are sampled without replacement, then an equation is built
  // for each result. No two answer cards can be mathematically interchangeable.
  function mathMemory() {
    state.matches = 0;
    state.attempts = 0;
    state.open = [];
    const results = shuffle(Array.from({ length: 10 + stageNumber }, (_, i) => i + 3)).slice(0, state.config.pairs);
    const cards = [];
    results.forEach((answer, pair) => {
      let equation;
      if (stageNumber > 55 && pair % 3 === 0) {
        const divisor = 2 + rand(7);
        equation = `${answer * divisor} ÷ ${divisor}`;
      } else if (stageNumber > 25 && pair % 2 === 0) {
        const add = 1 + rand(12);
        equation = `${answer + add} − ${add}`;
      } else {
        const add = 1 + rand(answer - 1);
        equation = `${add} + ${answer - add}`;
      }
      cards.push({ id: `${pair}-q`, pair, kind: 'equation', face: equation, open: false, matched: false });
      cards.push({ id: `${pair}-a`, pair, kind: 'answer', face: String(answer), open: false, matched: false });
    });
    state.cards = shuffle(cards);
    renderMemory();
    setFeedback(t('memoryHint'));
  }
  function renderMemory(focusId = null) {
    paint(`<div class="memory-board" dir="ltr">${state.cards.map((card, index) => {
      const shown = card.open || card.matched;
      const label = shown ? `${t(card.kind)}: ${card.face}` : `${t('hiddenCard')} ${index + 1}`;
      return button(shown ? card.face : '?', `memory-card${shown ? ' revealed' : ''}${card.matched ? ' matched' : ''}`, `data-card="${card.id}" data-card-kind="${card.kind}" aria-label="${h(label)}" aria-pressed="${shown}" ${card.matched || card.open || state.resolving ? 'disabled' : ''}`);
    }).join('')}</div>${meta([['matches', `${state.matches} / ${state.config.pairs}`], ['attempts', state.attempts]])}`);
    if (focusId !== null) {
      const focus = $(`[data-card="${focusId}"]:not(:disabled)`, stage) || $('.memory-card:not(:disabled)', stage);
      focus?.focus({ preventScroll: true });
    }
    updateStats();
  }
  function flipMemory(id, restoreFocus = false) {
    if (state.finished || state.resolving || paused || state.open.length >= 2) return;
    const card = state.cards.find(item => item.id === id);
    if (!card || card.open || card.matched) return;
    card.open = true;
    state.open.push(card);
    tone();
    if (state.open.length === 1) {
      renderMemory(restoreFocus ? id : null);
      return;
    }
    state.attempts++;
    state.resolving = true;
    const [a, b] = state.open;
    if (a.pair === b.pair) {
      a.matched = b.matched = true;
      state.matches++;
      score += 150;
      state.open = [];
      state.resolving = false;
      tone('correct');
      renderMemory(restoreFocus ? id : null);
      if (state.matches === state.config.pairs) {
        finish(true, t('cleared'), score + Math.max(0, state.config.pairs * 3 - state.attempts) * 10);
      }
    } else {
      renderMemory();
      tone('wrong');
      later(() => {
        a.open = b.open = false;
        state.open = [];
        state.resolving = false;
        renderMemory(restoreFocus ? id : null);
      }, 800);
    }
  }

  panel.addEventListener('click', event => {
    const target = event.target.closest('[data-stage]');
    if (!target || target.disabled) return;
    const number = Number(target.dataset.stage);
    if (number < 1 || number > highestUnlocked()) return;
    unlockAudio();
    const details = $('details', panel);
    if (details) details.open = false;
    start(number, null);
    startTrackedRun();
  });
  stage.addEventListener('click', event => {
    const target = event.target.closest('button');
    if (!target || !stage.contains(target) || target.disabled) return;
    unlockAudio();
    const action = target.dataset.action;
    if (action === 'start') { beginRush(); return; }
    if (action === 'retry') {
      trackAnalyticsEvent('game_replay');
      start();
      startTrackedRun();
      return;
    }
    if (action === 'next' && state.finished && !practice && stageNumber < highestUnlocked()) {
      start(stageNumber + 1, null);
      startTrackedRun();
      return;
    }
    if (action === 'stages') {
      start(highestUnlocked(), null);
      startTrackedRun();
      return;
    }
    if (performance.now() < suppressClickUntil) return;
    if (state.finished || paused) return;
    startTrackedRun();
    const keyboardClick = event.detail === 0;
    if (target.dataset.index !== undefined) movePuzzle(Number(target.dataset.index), keyboardClick);
    else if (target.dataset.dir) moveMerge(target.dataset.dir, keyboardClick);
    else if (target.dataset.card) flipMemory(target.dataset.card, keyboardClick);
    else if (target.dataset.answer !== undefined) {
      if (GAME === 'math-rush') answerRush(Number(target.dataset.answer), Number(target.dataset.turn));
      if (GAME === 'logic-master') answerLogic(Number(target.dataset.answer), Number(target.dataset.turn));
    }
  });

  // Pointer gestures live on the boards, not document/body: scrolling elsewhere
  // remains native. Capturing the original target preserves ordinary tile taps.
  stage.addEventListener('pointerdown', event => {
    const board = event.target.closest('.merge-board, .puzzle-board');
    if (!board || state.finished || paused || !event.isPrimary || event.button !== 0 || pointer) return;
    unlockAudio();
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, capture: event.target, board };
    try { event.target.setPointerCapture(event.pointerId); } catch (_) { /* Optional in older browsers. */ }
  });
  stage.addEventListener('pointermove', event => {
    if (pointer && pointer.id === event.pointerId && event.cancelable) event.preventDefault();
  }, { passive: false });
  stage.addEventListener('pointerup', event => {
    if (!pointer || pointer.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    const connected = pointer.board.isConnected;
    releasePointer();
    if (!connected || state.finished || paused || Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    suppressClickUntil = performance.now() + 350;
    const direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    startTrackedRun();
    if (GAME === 'number-merge') moveMerge(direction);
    if (GAME === 'number-puzzle') puzzleDirection(direction);
  });
  stage.addEventListener('pointercancel', releasePointer);
  stage.addEventListener('lostpointercapture', () => { pointer = null; });
  document.addEventListener('keydown', event => {
    if (!['number-merge', 'number-puzzle'].includes(GAME) || state.finished || paused || event.altKey || event.ctrlKey || event.metaKey) return;
    const active = document.activeElement;
    if (active && active !== document.body && !stage.contains(active)) return;
    if (event.target.closest('input, select, textarea, [contenteditable="true"]')) return;
    const direction = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[event.key];
    if (!direction) return;
    event.preventDefault();
    unlockAudio();
    startTrackedRun();
    if (GAME === 'number-merge') moveMerge(direction, true);
    else puzzleDirection(direction, true);
  });
  difficulty?.addEventListener('change', () => {
    unlockAudio();
    trackAnalyticsEvent('game_difficulty_change', { selected_difficulty: difficulty.value });
    start(difficulty.value === 'stages' ? highestUnlocked() : stageNumber, difficulty.value);
    startTrackedRun();
  });
  restartBtn?.addEventListener('click', () => {
    unlockAudio();
    trackAnalyticsEvent('game_replay');
    start();
    startTrackedRun();
  });
  soundBtn?.addEventListener('click', () => {
    sound = !sound;
    writeStorage(SOUND_KEY, sound ? '1' : '0');
    if (sound) { unlockAudio(); tone('correct'); }
    else stopVoices();
    updateSound();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseTimers(); else resumeTimers(); });
  window.addEventListener('pagehide', () => { rememberBest(); pauseTimers(); });
  window.addEventListener('pageshow', resumeTimers);
  window.addEventListener('storage', event => {
    if (event.key !== SAVE_KEY && event.key !== BEST_KEY) return;
    const other = readProgress();
    progress.cleared = Math.max(progress.cleared, other.cleared);
    progress.best = Math.max(progress.best, other.best);
    progress.stageBest = progress.stageBest.map((value, i) => Math.max(value, other.stageBest[i]));
    renderPanel();
    updateStats();
  });

  if (difficulty) {
    const stagesOption = document.createElement('option');
    stagesOption.value = 'stages';
    stagesOption.textContent = t('stages');
    difficulty.prepend(stagesOption);
    Array.from(difficulty.options).forEach(option => {
      if (['easy', 'medium', 'hard'].includes(option.value)) option.textContent = `${t('practice')} · ${t(option.value)}`;
    });
    difficulty.setAttribute('aria-label', t('mode'));
    const label = difficulty.closest('label');
    if (label) Array.from(label.childNodes).filter(node => node.nodeType === 3).forEach(node => { node.textContent = `${t('mode')} `; });
  }
  if (feedback) {
    feedback.setAttribute('role', 'status');
    feedback.setAttribute('aria-live', 'polite');
  }
  updateSound();
  start(stageNumber, null);
})();
