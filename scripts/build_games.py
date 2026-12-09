#!/usr/bin/env python3
"""Build the localized MathVoro game catalog without touching legacy game state."""
import html, json, os
from site_config import CSS_VERSION, GAME_ASSET_VERSION

ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE='https://mathvoro.com'
LANGS=['ar','en','es','fr','de','pt-BR','tr','hi','id','ja','ko','zh-CN']
PATHS={'ar':'','pt-BR':'pt'}
DIRS={'ar':'rtl',**{lang:'ltr' for lang in LANGS if lang!='ar'}}
NAMES={'ar':'العربية','en':'English','es':'Español','fr':'Français','de':'Deutsch','pt-BR':'Português (Brasil)','tr':'Türkçe','hi':'हिन्दी','id':'Bahasa Indonesia','ja':'日本語','ko':'한국어','zh-CN':'简体中文'}
SLUGS=['math-rush','math-memory','number-puzzle','logic-master','number-merge']
with open(os.path.join(ROOT,'scripts/content/site.json'),encoding='utf-8') as source:
    SITE=json.load(source)
OG_LOCALES={item['code']:item['ogLocale'] for item in SITE['languages']}
with open(os.path.join(ROOT,'scripts/content/home_strings.json'),encoding='utf-8') as source:
    HOME_STRINGS=json.load(source)
PORTAL_TEXT={lang:{key.removeprefix('portal.'):value for key,value in HOME_STRINGS[lang].items() if key.startswith('portal.')} for lang in LANGS}

def pfx(lang): return (PATHS.get(lang,lang)+'/') if lang!='ar' else ''
def page_file(lang,slug): return f'{pfx(lang)}games/{slug}.html'
def url(file): return BASE+'/'+(file[:-len('index.html')] if file.endswith('index.html') else file)

def esc(value): return html.escape(str(value),quote=True)

def rel(from_file,to_file):
    from_dir=os.path.dirname(from_file) or '.'
    r=os.path.relpath(to_file,from_dir).replace(os.sep,'/')
    if r=='index.html': return './'
    if r.endswith('/index.html'): return r[:-len('index.html')]
    return r

UI={
'ar':{'catalog':'ألعاب MathVoro','back':'العودة إلى المنصة','score':'النقاط','best':'أفضل نتيجة','level':'المستوى','restart':'إعادة اللعب','sound':'الصوت','muted':'صامت','easy':'مبتدئ','medium':'متقدم','hard':'خبير','how':'طريقة اللعب','similar':'ألعاب مشابهة','time':'الوقت','newBest':'رقم قياسي جديد!','play':'ابدأ اللعب','difficulty':'الصعوبة','tile':'البلاطة','moves':'الحركات','goal':'الهدف','solveFast':'حل بسرعة','round':'الجولة','correct':'الصحيح','target':'الهدف','mergeScore':'نقاط الدمج','challenge':'التحدي','choose':'اختر العدد المفقود','solution':'الحل','matches':'المطابقات','attempts':'المحاولات','hiddenCard':'بطاقة مخفية','next':'التالي','win':'أحسنت!','timeUp':'انتهى الوقت!','newBest':'أفضل نتيجة جديدة!'},
'en':{'catalog':'MathVoro Games','back':'Back to the platform','score':'Score','best':'Best','level':'Level','restart':'Play again','sound':'Sound','muted':'Muted','easy':'Rookie','medium':'Pro','hard':'Master','how':'How to play','similar':'More games','time':'Time','newBest':'New best score!','play':'Start playing','difficulty':'Difficulty','tile':'Tile','moves':'Moves','goal':'Goal','solveFast':'Solve fast','round':'Round','correct':'Correct','target':'Target','mergeScore':'Merge score','challenge':'Challenge','choose':'Choose the missing number','solution':'Solution','matches':'Matches','attempts':'Attempts','hiddenCard':'Hidden card','next':'Next','win':'Well played!','timeUp':'Time is up!'},
'es':{'catalog':'Juegos MathVoro','back':'Volver a la plataforma','score':'Puntos','best':'Mejor','level':'Nivel','restart':'Jugar de nuevo','sound':'Sonido','muted':'Silencio','easy':'Inicial','medium':'Pro','hard':'Maestro','how':'Cómo jugar','similar':'Más juegos','time':'Tiempo','newBest':'¡Nueva mejor puntuación!','play':'Empezar','difficulty':'Dificultad','tile':'Ficha','moves':'Movimientos','goal':'Objetivo','solveFast':'Resuelve rápido','round':'Ronda','correct':'Correctas','target':'Objetivo','mergeScore':'Puntos de unión','challenge':'Reto','choose':'Elige el número que falta','solution':'Solución','matches':'Parejas','attempts':'Intentos','hiddenCard':'Carta oculta','next':'Siguiente','win':'¡Muy bien!','timeUp':'¡Se acabó el tiempo!'},
'fr':{'catalog':'Jeux MathVoro','back':'Retour à la plateforme','score':'Score','best':'Record','level':'Niveau','restart':'Rejouer','sound':'Son','muted':'Muet','easy':'Débutant','medium':'Confirmé','hard':'Maître','how':'Comment jouer','similar':'Autres jeux','time':'Temps','newBest':'Nouveau record !','play':'Commencer','difficulty':'Difficulté','tile':'Tuile','moves':'Coups','goal':'Objectif','solveFast':'Réponds vite','round':'Manche','correct':'Correctes','target':'Objectif','mergeScore':'Score de fusion','challenge':'Défi','choose':'Choisis le nombre manquant','solution':'Solution','matches':'Paires','attempts':'Tentatives','hiddenCard':'Carte cachée','next':'Suivant','win':'Bien joué !','timeUp':'Temps écoulé !'},
'de':{'catalog':'MathVoro Spiele','back':'Zur Plattform','score':'Punkte','best':'Bestwert','level':'Level','restart':'Nochmal spielen','sound':'Ton','muted':'Stumm','easy':'Einsteiger','medium':'Profi','hard':'Meister','how':'So wird gespielt','similar':'Weitere Spiele','time':'Zeit','newBest':'Neuer Bestwert!','play':'Starten','difficulty':'Schwierigkeit','tile':'Stein','moves':'Züge','goal':'Ziel','solveFast':'Schnell lösen','round':'Runde','correct':'Richtig','target':'Ziel','mergeScore':'Fusionspunkte','challenge':'Herausforderung','choose':'Fehlende Zahl wählen','solution':'Lösung','matches':'Paare','attempts':'Versuche','hiddenCard':'Verdeckte Karte','next':'Weiter','win':'Gut gemacht!','timeUp':'Zeit abgelaufen!'},
'pt-BR':{'catalog':'Jogos MathVoro','back':'Voltar à plataforma','score':'Pontos','best':'Melhor','level':'Nível','restart':'Jogar novamente','sound':'Som','muted':'Silencioso','easy':'Iniciante','medium':'Pro','hard':'Mestre','how':'Como jogar','similar':'Mais jogos','time':'Tempo','newBest':'Novo recorde!','play':'Começar','difficulty':'Dificuldade','tile':'Peça','moves':'Movimentos','goal':'Objetivo','solveFast':'Resolva rápido','round':'Rodada','correct':'Certas','target':'Alvo','mergeScore':'Pontos de fusão','challenge':'Desafio','choose':'Escolha o número que falta','solution':'Solução','matches':'Pares','attempts':'Tentativas','hiddenCard':'Carta escondida','next':'Próximo','win':'Muito bem!','timeUp':'O tempo acabou!'},
' tr':{},
'tr':{'catalog':'MathVoro Oyunları','back':'Platforma dön','score':'Puan','best':'En iyi','level':'Seviye','restart':'Tekrar oyna','sound':'Ses','muted':'Sessiz','easy':'Başlangıç','medium':'Uzman','hard':'Usta','how':'Nasıl oynanır','similar':'Diğer oyunlar','time':'Süre','newBest':'Yeni rekor!','play':'Başla','difficulty':'Zorluk','tile':'Taş','moves':'Hamle','goal':'Hedef','solveFast':'Hızlı çöz','round':'Tur','correct':'Doğru','target':'Hedef','mergeScore':'Birleştirme puanı','challenge':'Meydan okuma','choose':'Eksik sayıyı seç','solution':'Çözüm','matches':'Eşleşmeler','attempts':'Denemeler','hiddenCard':'Gizli kart','next':'Sonraki','win':'Harika!','timeUp':'Süre doldu!'},
'hi':{'catalog':'MathVoro गेम्स','back':'प्लेटफ़ॉर्म पर लौटें','score':'स्कोर','best':'सर्वश्रेष्ठ','level':'स्तर','restart':'फिर खेलें','sound':'ध्वनि','muted':'म्यूट','easy':'शुरुआती','medium':'प्रो','hard':'मास्टर','how':'कैसे खेलें','similar':'अन्य गेम','time':'समय','newBest':'नया सर्वोच्च स्कोर!','play':'शुरू करें','difficulty':'कठिनाई','tile':'टाइल','moves':'चालें','goal':'लक्ष्य','solveFast':'तेज़ हल करें','round':'राउंड','correct':'सही','target':'लक्ष्य','mergeScore':'मर्ज स्कोर','challenge':'चुनौती','choose':'लुप्त संख्या चुनें','solution':'समाधान','matches':'मिलान','attempts':'प्रयास','hiddenCard':'छिपा कार्ड','next':'अगला','win':'बहुत बढ़िया!','timeUp':'समय समाप्त!'},
'id':{'catalog':'Game MathVoro','back':'Kembali ke platform','score':'Skor','best':'Terbaik','level':'Level','restart':'Main lagi','sound':'Suara','muted':'Senyap','easy':'Pemula','medium':'Pro','hard':'Master','how':'Cara bermain','similar':'Game lain','time':'Waktu','newBest':'Skor terbaik baru!','play':'Mulai bermain','difficulty':'Kesulitan','tile':'Kotak','moves':'Langkah','goal':'Target','solveFast':'Jawab cepat','round':'Ronde','correct':'Benar','target':'Target','mergeScore':'Skor gabungan','challenge':'Tantangan','choose':'Pilih angka yang hilang','solution':'Solusi','matches':'Pasangan','attempts':'Percobaan','hiddenCard':'Kartu tersembunyi','next':'Berikutnya','win':'Hebat!','timeUp':'Waktu habis!'},
'ja':{'catalog':'MathVoro ゲーム','back':'プラットフォームに戻る','score':'スコア','best':'ベスト','level':'レベル','restart':'もう一度遊ぶ','sound':'サウンド','muted':'ミュート','easy':'ビギナー','medium':'プロ','hard':'マスター','how':'遊び方','similar':'他のゲーム','time':'時間','newBest':'新記録！','play':'プレイ開始','difficulty':'難易度','tile':'タイル','moves':'手数','goal':'目標','solveFast':'早く解こう','round':'ラウンド','correct':'正解','target':'目標','mergeScore':'マージスコア','challenge':'チャレンジ','choose':'空欄の数字を選ぶ','solution':'答え','matches':'ペア','attempts':'試行','hiddenCard':'裏向きカード','next':'次へ','win':'よくできました！','timeUp':'時間切れ！'},
'ko':{'catalog':'MathVoro 게임','back':'플랫폼으로 돌아가기','score':'점수','best':'최고 점수','level':'레벨','restart':'다시 플레이','sound':'사운드','muted':'음소거','easy':'초급','medium':'프로','hard':'마스터','how':'플레이 방법','similar':'다른 게임','time':'시간','newBest':'새로운 최고 기록!','play':'시작하기','difficulty':'난이도','tile':'타일','moves':'이동','goal':'목표','solveFast':'빠르게 풀기','round':'라운드','correct':'정답','target':'목표','mergeScore':'합치기 점수','challenge':'도전','choose':'빠진 숫자를 고르세요','solution':'해답','matches':'매칭','attempts':'시도','hiddenCard':'숨겨진 카드','next':'다음','win':'잘했어요!','timeUp':'시간이 끝났습니다!'},
'zh-CN':{'catalog':'MathVoro 游戏','back':'返回平台','score':'得分','best':'最高分','level':'等级','restart':'再玩一次','sound':'声音','muted':'静音','easy':'新手','medium':'进阶','hard':'大师','how':'玩法','similar':'更多游戏','time':'时间','newBest':'新的最高分！','play':'开始游戏','difficulty':'难度','tile':'方块','moves':'步数','goal':'目标','solveFast':'快速解题','round':'回合','correct':'正确','target':'目标','mergeScore':'合并得分','challenge':'挑战','choose':'选择缺失的数字','solution':'答案','matches':'配对','attempts':'尝试次数','hiddenCard':'隐藏卡片','next':'下一题','win':'做得好！','timeUp':'时间到！'}
}

GAME_TEXT={
'ar':{
'number-puzzle':('لغز الأرقام','رتّب الأرقام وحلّ اللوحة بأقل عدد من الحركات.','حرّك البلاطات المتجاورة حتى تعود الأرقام إلى ترتيبها الصحيح.'),'math-rush':('سباق الحساب','سباق حسابي سريع. أجب عن أكبر عدد من المسائل قبل انتهاء الوقت.','اختر الإجابة الصحيحة بسرعة. كل إجابة صحيحة تزيد نقاطك ووقتك.'),'number-merge':('دمج الأرقام','ادمج الأرقام وصمّم الرقم المستهدف قبل أن تمتلئ اللوحة.','حرّك اللوحة بالأسهم. اجمع الرقمين المتساويين واصنع الرقم المستهدف.'),'logic-master':('سيد المنطق','اكتشف الأنماط وتدرّب على التفكير المنطقي في تحديات قصيرة.','أكمل النمط باختيار العدد الذي يليه. اقرأ القاعدة قبل الإجابة.'),'math-memory':('ذاكرة الرياضيات','طابق المعادلات مع نتائجها ودرب ذاكرتك الرياضية.','اقلب بطاقتين في كل مرة. طابق كل معادلة مع ناتجها.')},
'en':{
'number-puzzle':('Number Puzzle','Arrange the numbers and solve the board in as few moves as possible.','Slide neighboring tiles until every number is back in order.'),'math-rush':('Math Rush','A fast arithmetic sprint. Answer as many questions as you can before time runs out.','Choose the correct answer quickly. Correct answers add points and a little time.'),'number-merge':('Number Merge','Merge matching numbers and build the target before the board fills up.','Use the arrows. Combine equal tiles and reach the target number.'),'logic-master':('Logic Master','Spot patterns and sharpen your reasoning through short challenges.','Complete each sequence by choosing the next number.'),'math-memory':('Math Memory','Match equations with their answers and train your mathematical memory.','Flip two cards at a time. Pair each equation with its result.')},
'es':{'number-puzzle':('Rompecabezas numérico','Ordena los números y resuelve el tablero con pocos movimientos.','Desliza las fichas vecinas hasta recuperar el orden.'),'math-rush':('Carrera matemática','Una carrera de cálculo. Responde antes de que termine el tiempo.','Elige la respuesta correcta. Cada acierto suma puntos y tiempo.'),'number-merge':('Fusión numérica','Combina números iguales y alcanza el objetivo antes de llenar el tablero.','Usa las flechas para mover y combinar fichas iguales.'),'logic-master':('Maestro de lógica','Descubre patrones y entrena tu razonamiento con retos breves.','Completa cada serie eligiendo el siguiente número.'),'math-memory':('Memoria matemática','Relaciona ecuaciones con resultados y entrena tu memoria matemática.','Voltea dos cartas y forma cada pareja.')},
'fr':{'number-puzzle':('Puzzle numérique','Ordonnez les nombres avec le moins de coups possible.','Faites glisser les tuiles voisines jusqu’à retrouver l’ordre.'),'math-rush':('Course de calcul','Une course de calcul mental avant la fin du temps.','Choisissez vite la bonne réponse pour gagner des points.'),'number-merge':('Fusion numérique','Fusionnez les nombres identiques et atteignez la cible.','Utilisez les flèches pour déplacer et fusionner les tuiles.'),'logic-master':('Maître de logique','Repérez les motifs et entraînez votre logique.','Complétez chaque suite avec le nombre suivant.'),'math-memory':('Mémoire mathématique','Associez les équations à leurs résultats.','Retournez deux cartes et formez chaque paire.')},
'de':{'number-puzzle':('Zahlenpuzzle','Ordne die Zahlen mit möglichst wenigen Zügen.','Schiebe benachbarte Steine, bis alle Zahlen wieder richtig stehen.'),'math-rush':('Rechenrennen','Ein schneller Rechenlauf gegen die Zeit.','Wähle schnell die richtige Antwort und sammle Punkte.'),'number-merge':('Zahlenfusion','Führe gleiche Zahlen zusammen und erreiche das Ziel.','Nutze die Pfeile, um gleiche Steine zu verbinden.'),'logic-master':('Logikmeister','Erkenne Muster und trainiere dein logisches Denken.','Ergänze jede Zahlenfolge mit der nächsten Zahl.'),'math-memory':('Mathe-Memory','Finde die passende Lösung zu jeder Gleichung.','Drehe zwei Karten um und bilde die Paare.')},
'pt-BR':{'number-puzzle':('Quebra-cabeça numérico','Organize os números com o menor número de movimentos.','Deslize as peças vizinhas até colocar tudo em ordem.'),'math-rush':('Corrida matemática','Uma corrida de cálculo contra o relógio.','Escolha a resposta certa rapidamente para ganhar pontos.'),'number-merge':('Fusão numérica','Una números iguais e alcance o alvo antes de lotar o tabuleiro.','Use as setas para mover e unir peças iguais.'),'logic-master':('Mestre da lógica','Descubra padrões e treine seu raciocínio.','Complete cada sequência escolhendo o próximo número.'),'math-memory':('Memória matemática','Combine equações com seus resultados.','Vire duas cartas por vez e forme cada par.')},
'tr':{'number-puzzle':('Sayı Bulmacası','Sayıları en az hamlede doğru sıraya diz.','Komşu taşları kaydırarak sayıları sıraya koy.'),'math-rush':('Matematik Yarışı','Zamana karşı hızlı bir işlem yarışı.','Doğru cevabı hızlı seç; puan ve zaman kazan.'),'number-merge':('Sayı Birleştirme','Aynı sayıları birleştir ve hedefe ulaş.','Okları kullanarak eş taşları birleştir.'),'logic-master':('Mantık Ustası','Örüntüleri bul ve mantığını güçlendir.','Eksik diziyi bir sonraki sayıyı seçerek tamamla.'),'math-memory':('Matematik Hafızası','İşlemleri sonuçlarıyla eşleştir.','İki kart aç ve her çifti bul.')},
'hi':{'number-puzzle':('संख्या पहेली','कम चालों में संख्याओं को सही क्रम में लगाएँ।','पड़ोसी टाइलों को खिसकाकर संख्याएँ व्यवस्थित करें।'),'math-rush':('गणित दौड़','समय के विरुद्ध तेज़ गणना दौड़।','सही उत्तर जल्दी चुनें और अंक कमाएँ।'),'number-merge':('संख्या मिलान','समान संख्याएँ मिलाकर लक्ष्य तक पहुँचें।','तीरों से चलाएँ और समान टाइलें मिलाएँ।'),'logic-master':('तर्क मास्टर','पैटर्न पहचानें और तर्क को मजबूत करें।','अगली संख्या चुनकर हर श्रेणी पूरी करें।'),'math-memory':('गणित स्मृति','समीकरणों को उनके उत्तरों से मिलाएँ।','एक बार में दो कार्ड पलटकर जोड़े बनाएँ।')},
'id':{'number-puzzle':('Teka-teki Angka','Susun angka dengan langkah sesedikit mungkin.','Geser kotak yang berdekatan sampai semua angka berurutan.'),'math-rush':('Balap Matematika','Balapan hitung cepat melawan waktu.','Pilih jawaban benar secepatnya untuk mendapat poin.'),'number-merge':('Gabung Angka','Gabungkan angka yang sama dan capai target.','Gunakan panah untuk menggabungkan kotak yang sama.'),'logic-master':('Master Logika','Temukan pola dan latih logika dengan tantangan singkat.','Lengkapi deret dengan memilih angka berikutnya.'),'math-memory':('Memori Matematika','Cocokkan persamaan dengan hasilnya.','Balik dua kartu dan temukan setiap pasangan.')},
'ja':{'number-puzzle':('数字パズル','できるだけ少ない手数で数字を並べ替えよう。','隣り合うタイルを動かして数字を順番に戻します。'),'math-rush':('計算ラッシュ','時間内に答える計算スプリント。','正しい答えを素早く選び、得点と時間を増やします。'),'number-merge':('数字マージ','同じ数字を合体させて目標を目指そう。','矢印で動かし、同じタイルを合体させます。'),'logic-master':('ロジックマスター','パターンを見つけて論理力を鍛えよう。','次の数字を選んで数列を完成させます。'),'math-memory':('数学メモリー','式と答えを組み合わせて記憶力を鍛えよう。','2枚ずつめくり、すべてのペアを見つけます。')},
'ko':{'number-puzzle':('숫자 퍼즐','최소한의 이동으로 숫자를 순서대로 정렬하세요.','인접한 타일을 밀어 숫자를 올바른 순서로 만드세요.'),'math-rush':('수학 질주','시간 안에 최대한 많이 푸는 계산 레이스입니다.','정답을 빠르게 골라 점수와 시간을 얻으세요.'),'number-merge':('숫자 합치기','같은 숫자를 합쳐 목표 숫자를 만드세요.','화살표로 움직여 같은 타일을 합치세요.'),'logic-master':('논리 마스터','패턴을 찾아 논리력을 키워 보세요.','다음 숫자를 골라 수열을 완성하세요.'),'math-memory':('수학 메모리','수식과 답을 맞추며 수학 기억력을 훈련하세요.','카드를 두 장씩 뒤집어 모든 짝을 맞추세요.')},
'zh-CN':{'number-puzzle':('数字拼图','用尽可能少的步数排列数字。','滑动相邻方块，让所有数字恢复顺序。'),'math-rush':('数学冲刺','与时间赛跑，快速完成算术题。','快速选择正确答案，获得分数和额外时间。'),'number-merge':('数字合并','合并相同数字，完成目标数字。','使用方向键移动并合并相同方块。'),'logic-master':('逻辑大师','发现规律，训练你的逻辑思维。','选择下一个数字，完成每一道数列。'),'math-memory':('数学记忆','将算式与答案配对，训练数学记忆力。','每次翻开两张卡片，找出所有配对。')}
}

# Avoid a typo silently creating a missing locale.
UI.pop(' tr',None)

def page(lang,slug):
    """Render an indexable game page; the engine owns all interactive stage state."""
    ui=UI[lang]
    t=PORTAL_TEXT[lang]
    name,summary,_=GAME_TEXT[lang][slug]
    genre=t['genre.'+slug]
    how=t['control.'+slug]
    title=f'{name} — {t["stages100"]} | MathVoro'
    desc=f'{summary} {t["seoFeatures"]}'
    out=page_file(lang,slug)
    home_file=f'{pfx(lang)}index.html'
    home=rel(out,home_file)
    home_url=url(home_file)
    canonical=url(out)
    catalog_url=home_url+'#games'
    alts=''.join(f'<link rel="alternate" hreflang="{code}" href="{esc(url(page_file(code,slug)))}">' for code in LANGS)
    alts+=f'<link rel="alternate" hreflang="x-default" href="{esc(url(page_file("en",slug)))}">'
    og_alts=''.join(f'<meta property="og:locale:alternate" content="{OG_LOCALES[code]}">' for code in LANGS if code!=lang)
    similar=''.join(
        f'<a class="game-similar-card" href="{esc(rel(out,page_file(lang,other)))}">'
        f'<span class="game-mini-icon icon-{other}" aria-hidden="true"></span>'
        f'<strong>{esc(GAME_TEXT[lang][other][0])}</strong>'
        f'<small>{esc(t["genre."+other])} · {esc(t["stages100"])}</small></a>'
        for other in SLUGS if other!=slug
    )
    copy={**ui,'game':name,**{key:t[key] for key in (
        'stage','completed','nextStage','replayStage','progressSaved','stages100','touch'
    )}}
    jsonld={
        '@context':'https://schema.org',
        '@graph':[
            {
                '@type':['VideoGame','WebApplication'],
                '@id':canonical+'#game',
                'name':name,'url':canonical,'description':desc,
                'applicationCategory':'GameApplication',
                'gamePlatform':'Web browser','genre':genre,
                'operatingSystem':'Any device with a supported web browser',
                'inLanguage':lang,'isAccessibleForFree':True,
                'image':BASE+'/assets/og-mathvoro.png',
                'offers':{'@type':'Offer','price':'0','priceCurrency':'USD'},
                'publisher':{'@type':'Organization','name':'MathVoro','url':BASE+'/'},
                'featureList':[t['stages100'],t['touch'],t['saved']],
                'browserRequirements':t['scriptNote']
            },
            {
                '@type':'BreadcrumbList','@id':canonical+'#breadcrumb',
                'itemListElement':[
                    {'@type':'ListItem','position':1,'name':'MathVoro','item':home_url},
                    {'@type':'ListItem','position':2,'name':ui['catalog'],'item':catalog_url},
                    {'@type':'ListItem','position':3,'name':name,'item':canonical}
                ]
            }
        ]
    }
    css=rel(out,'style.css')+f'?v={CSS_VERSION}'
    mobile=rel(out,'game-mobile.css')+f'?v={GAME_ASSET_VERSION}'
    engine=rel(out,'game-engine.js')+f'?v={GAME_ASSET_VERSION}'
    icon=rel(out,'assets/mv-mark.svg')
    apple=rel(out,'assets/favicon-192.png')
    return f'''<!doctype html>
<html lang="{lang}" dir="{DIRS[lang]}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title><meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{esc(canonical)}">{alts}
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="website"><meta property="og:site_name" content="MathVoro">
<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{esc(canonical)}"><meta property="og:image" content="{BASE}/assets/og-mathvoro.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="{esc(name)} — MathVoro">
<meta property="og:locale" content="{OG_LOCALES[lang]}">{og_alts}
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(desc)}"><meta name="twitter:image" content="{BASE}/assets/og-mathvoro.png">
<link rel="icon" href="{icon}" type="image/svg+xml"><link rel="apple-touch-icon" href="{apple}"><link rel="stylesheet" href="{css}"><link rel="stylesheet" href="{mobile}">
<script type="application/ld+json">{json.dumps(jsonld,ensure_ascii=False)}</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-RD1XVSEEF1"></script>
<script>
window.dataLayer = window.dataLayer || [];
function gtag(){{window.dataLayer.push(arguments);}}
gtag('js', new Date());
gtag('config', 'G-RD1XVSEEF1', {{ send_page_view: false }});
</script>
</head>
<body class="game-page" data-game="{slug}">
<a class="mv-skip-link" href="#gameConsole">{esc(t['skip'])}</a>
<header class="game-site-header"><a class="game-brand" href="{home}"><img src="{icon}" alt="" width="38" height="38"><span><b>MathVoro</b><small>{esc(t['kicker'])}</small></span></a><a class="game-back" href="{home}#games">{esc(ui['back'])}</a></header>
<main class="game-page-main">
<nav class="game-breadcrumb" aria-label="{esc(t['breadcrumb'])}"><a href="{home}">MathVoro</a><span aria-hidden="true">/</span><a href="{home}#games">{esc(ui['catalog'])}</a><span aria-hidden="true">/</span><span aria-current="page">{esc(name)}</span></nav>
<section class="game-page-hero" aria-labelledby="gameHeading"><div><p class="portal-kicker">{esc(genre)}</p><h1 id="gameHeading">{esc(name)}</h1><p class="game-lead">{esc(summary)}</p><div class="game-hero-badges"><span>{esc(t['stages100'])}</span><span>{esc(t['touch'])}</span><span>{esc(t['saved'])}</span></div></div><div class="game-hero-emblem icon-{slug}" aria-hidden="true"></div></section>
<section class="game-console" id="gameConsole" aria-label="{esc(name)}" tabindex="-1">
<div class="game-console-top"><div class="game-console-title"><span class="game-console-dot" aria-hidden="true"></span><strong>{esc(name)}</strong></div><div class="game-console-actions"><label for="difficulty">{esc(ui['difficulty'])}<select id="difficulty"><option value="easy">{esc(ui['easy'])}</option><option value="medium">{esc(ui['medium'])}</option><option value="hard">{esc(ui['hard'])}</option></select></label><button id="gameSound" class="game-action ghost" type="button" aria-pressed="true">{esc(ui['sound'])}</button><button id="restartGame" class="game-action" type="button">{esc(ui['restart'])}</button></div></div>
<div class="game-stats"><div><span>{esc(ui['score'])}</span><strong id="gameScore">0</strong></div><div><span>{esc(ui['best'])}</span><strong id="gameBest">0</strong></div><div><span>{esc(t['stage'])}</span><strong id="gameLevel">1 / 100</strong></div><div><span>{esc(ui['time'])}</span><strong id="gameTimer">—</strong></div></div>
<div id="gameStage" class="game-stage"><p>{esc(t['loading'])}</p></div><p id="gameFeedback" class="game-feedback" role="status" aria-live="polite" aria-atomic="true"></p>
<noscript><p>{esc(t['scriptNote'])}</p></noscript></section>
<section class="game-info-grid"><article class="game-info-card" aria-labelledby="gameHow"><p class="portal-kicker">01 / {esc(ui['how'])}</p><h2 id="gameHow">{esc(ui['how'])}</h2><p>{esc(how)}</p><p>{esc(t['stagesHelp'])}</p><p class="game-storage-note">{esc(t['storageNote'])}</p></article><article class="game-info-card" aria-labelledby="gameSimilar"><p class="portal-kicker">02 / {esc(ui['similar'])}</p><h2 id="gameSimilar">{esc(ui['similar'])}</h2><div class="game-similar-grid">{similar}</div></article></section>
</main>
<footer class="game-footer"><span>© 2026 MathVoro</span><a href="{home}#games">{esc(ui['back'])}</a></footer>
<script>window.GAME_COPY={json.dumps(copy,ensure_ascii=False)};</script><script src="{engine}" defer></script>
</body></html>'''


def main():
    for lang in LANGS:
        for slug in SLUGS:
            out=os.path.join(ROOT,page_file(lang,slug))
            os.makedirs(os.path.dirname(out),exist_ok=True)
            with open(out,'w',encoding='utf-8') as target:
                target.write(page(lang,slug)+'\n')
    print(f'generated {len(LANGS)*len(SLUGS)} localized game pages')


if __name__=='__main__':
    main()
